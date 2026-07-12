"""
Protocol Base Class — Phase 2 of the Protocol Execution Framework.

All Protocol Execution Modules must subclass QuantumProtocolModule and
implement every lifecycle method. The base class enforces the State Machine
and records the state log used by the Replay Engine.
"""
from __future__ import annotations

import time
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from .states import ProtocolState, VALID_TRANSITIONS, InvalidStateTransitionError

if TYPE_CHECKING:
    from analytics.metrics import ProtocolMetrics


@dataclass
class StateEntry:
    """A single entry in the protocol's state log."""
    state: str
    entered_at: str       # ISO timestamp
    duration_ms: float = 0.0
    notes: str = ""


class QuantumProtocolModule(ABC):
    """
    Abstract base class for all Protocol Execution Modules.

    Subclasses receive the full protocol specification dict at construction.
    All threshold values, basis counts, and behavioral constants must be
    read from self.spec — never hardcoded in subclass logic.

    Lifecycle (enforced by ExecutionEngine):
        IDLE → INITIALIZED → KEY_GENERATION → ENCODING
             → TRANSMISSION → VERIFICATION → COMPLETED
                                           ↘ ABORTED
    """

    # Subclasses declare their spec ID so the registry can load it automatically
    _spec_id: str = ""

    def __init__(self, spec: dict) -> None:
        self.spec = spec
        self._state = ProtocolState.IDLE
        self._state_log: list[StateEntry] = []
        self._state_enter_time: float = time.perf_counter()

    # ── State Machine (final — not overrideable) ─────────────────────────────

    @property
    def state(self) -> ProtocolState:
        return self._state

    def transition(self, new_state: ProtocolState, notes: str = "") -> None:
        """
        Advance the state machine to new_state.
        Raises InvalidStateTransitionError if the transition is not allowed.
        """
        allowed = VALID_TRANSITIONS.get(self._state, set())
        if new_state not in allowed:
            raise InvalidStateTransitionError(
                f"Protocol '{self.spec.get('id', '?')}': "
                f"cannot transition {self._state} → {new_state}. "
                f"Allowed: {[s.value for s in allowed]}"
            )
        # Record duration of the state we are leaving
        duration_ms = (time.perf_counter() - self._state_enter_time) * 1000
        if self._state_log:
            self._state_log[-1].duration_ms = round(duration_ms, 2)

        self._state = new_state
        self._state_enter_time = time.perf_counter()
        from datetime import datetime, UTC
        self._state_log.append(StateEntry(
            state=new_state.value,
            entered_at=datetime.now(UTC).isoformat(timespec="milliseconds"),
            notes=notes,
        ))

    def get_state_log(self) -> list[dict]:
        """Return the state log as a list of dicts (JSON-serializable)."""
        from dataclasses import asdict
        return [asdict(e) for e in self._state_log]

    # ── Lifecycle Methods (must implement) ───────────────────────────────────

    @abstractmethod
    def prepare(self, config: dict) -> dict:
        """
        INITIALIZED → KEY_GENERATION gate.
        Validate config, initialize internal state. Return state dict.
        """

    @abstractmethod
    def generate_key(self, state: dict) -> dict:
        """
        KEY_GENERATION phase.
        Produce raw quantum bits and basis choices. Return updated state.
        """

    @abstractmethod
    def encode(self, state: dict) -> dict:
        """
        ENCODING phase.
        Apply protocol-specific encoding to the generated key material.
        """

    @abstractmethod
    def transmit(self, state: dict) -> dict:
        """
        TRANSMISSION phase.
        Simulate quantum channel transmission. Apply channel noise.
        """

    @abstractmethod
    def attack(self, state: dict, attack_config: dict) -> dict:
        """
        TRANSMISSION phase (attack window).
        Simulate an active adversary. attack_config["type"] is one of
        the protocol's supported_attacks or "none".
        """

    @abstractmethod
    def verify(self, state: dict) -> dict:
        """
        VERIFICATION phase.
        Perform basis reconciliation and error rate calculation.
        Set state["session_aborted"] = True if QBER exceeds threshold.
        """

    @abstractmethod
    def calculate_metrics(self, state: dict) -> "ProtocolMetrics":
        """
        Called after VERIFICATION.
        Compute and return a fully populated ProtocolMetrics dataclass.
        """

    @abstractmethod
    def generate_explanation(self, metrics: "ProtocolMetrics", state: dict) -> dict:
        """
        Called after calculate_metrics.
        Return a structured explanation dict with per-round decisions.
        """
