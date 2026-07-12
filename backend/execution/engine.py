"""
Protocol Execution Engine — Phase 6 of the Protocol Execution Framework.

The single authoritative entry point for running any registered protocol.
Drives the protocol module through the canonical State Machine lifecycle,
collects ProtocolMetrics, invokes QDAE analytics, and returns a complete
ExecutionResult.

Old app.py simulation functions remain untouched and continue to work.
This engine is used by new routes (/api/execute, /api/benchmark, /api/experiments).
"""
from __future__ import annotations

import time
import uuid
from dataclasses import dataclass, asdict, field
from datetime import datetime, UTC

from protocols.registry import ProtocolModuleRegistry
from protocols.specifications import SpecificationLoader
from protocols.states import ProtocolState
from protocols.validator import ProtocolValidator, ProtocolValidationError
from analytics.metrics import ProtocolMetrics


def _now() -> str:
    return datetime.now(UTC).isoformat(timespec="milliseconds")


# ── Input / Output dataclasses ────────────────────────────────────────────────

@dataclass
class ExecutionConfig:
    protocol_id:   str
    message:       str   = "Quantum secure pulse."
    attack:        str   = "none"        # "none" | "eavesdrop" | "quantum-noise" | "crc-tamper"
    noise_level:   float = 0.0           # 0.0 – 1.0
    key_length:    int   = 48
    scenario_id:   str   = "clean"
    experiment_id: str   = ""

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class ExecutionResult:
    execution_id:   str
    experiment_id:  str
    protocol_id:    str
    config:         dict
    metrics:        dict                 # ProtocolMetrics.to_dict()
    state_log:      list[dict]           # per-state timestamps (for replay)
    explanation:    dict                 # per-round decisions + security conclusion
    analytics:      dict                 # QDAE output (trust score, threat inference)
    transmission:   dict                 # AES crypto output (for Trace Analysis UI)
    started_at:     str
    completed_at:   str
    duration_ms:    float
    aborted:        bool

    def to_dict(self) -> dict:
        return asdict(self)


# ── Engine ────────────────────────────────────────────────────────────────────

class ExecutionEngine:
    """
    Drives any registered Protocol Execution Module through the full
    canonical lifecycle and returns a structured ExecutionResult.
    """

    @staticmethod
    def run(config: ExecutionConfig) -> ExecutionResult:
        """
        Execute a protocol run.

        Steps:
          1. Load specification from JSON.
          2. Instantiate + validate the module.
          3. Drive through the 7-state FSM.
          4. Collect ProtocolMetrics.
          5. Run QDAE analytics (trust + threat inference).
          6. Run AES crypto simulation for Trace Analysis.
          7. Generate per-round explanation.
          8. Return ExecutionResult.
        """
        started_at    = _now()
        t_start       = time.perf_counter()
        execution_id  = str(uuid.uuid4())

        # 1. Load spec
        spec = SpecificationLoader.load(config.protocol_id)

        # 2. Instantiate + validate
        ModuleClass = ProtocolModuleRegistry.get(config.protocol_id)
        module      = ModuleClass(spec)
        ProtocolValidator.validate_or_raise(module)

        # 3a. INITIALIZED
        module.transition(ProtocolState.INITIALIZED)
        state = module.prepare(config.to_dict())

        # 3b. KEY_GENERATION
        module.transition(ProtocolState.KEY_GENERATION)
        state = module.generate_key(state)

        # 3c. ENCODING
        module.transition(ProtocolState.ENCODING)
        state = module.encode(state)

        # 3d. TRANSMISSION
        module.transition(ProtocolState.TRANSMISSION)
        state = module.transmit(state)
        state = module.attack(state, {"type": config.attack})

        # 3e. VERIFICATION
        module.transition(ProtocolState.VERIFICATION)
        state = module.verify(state)

        # 3f. COMPLETED or ABORTED
        aborted = state.get("session_aborted", False)
        module.transition(
            ProtocolState.ABORTED if aborted else ProtocolState.COMPLETED,
            notes="QBER exceeded threshold" if aborted else "Session verified successfully",
        )

        # 4. Metrics
        metrics = module.calculate_metrics(state)

        # Fill execution_time_ms now that we know it
        duration_ms         = (time.perf_counter() - t_start) * 1000
        metrics.execution_time_ms = round(duration_ms, 2)

        # 5. QDAE analytics (import here to avoid circular import at module level)
        analytics = ExecutionEngine._run_qdae(config, metrics, state)

        # 6. AES crypto simulation (for Trace Analysis in existing UI)
        transmission = ExecutionEngine._run_crypto(config, state, analytics)

        # 7. Explanation
        explanation = module.generate_explanation(metrics, state)

        completed_at = _now()

        return ExecutionResult(
            execution_id=execution_id,
            experiment_id=config.experiment_id or "",
            protocol_id=config.protocol_id,
            config=config.to_dict(),
            metrics=metrics.to_dict(),
            state_log=module.get_state_log(),
            explanation=explanation,
            analytics=analytics,
            transmission=transmission,
            started_at=started_at,
            completed_at=completed_at,
            duration_ms=round(duration_ms, 2),
            aborted=aborted,
        )

    # ── Private helpers ───────────────────────────────────────────────────────

    @staticmethod
    def _run_qdae(config: ExecutionConfig, metrics: ProtocolMetrics, state: dict) -> dict:
        """Run the existing QDAE intelligence layer."""
        try:
            from quantum.disturbance_engine import QDAE
            from crypto.entropy_analysis import calculate_shannon_entropy, analyze_entropy_drift

            # Build a minimal transmission dict compatible with QDAE
            tx = {
                "crcValid":    not metrics.attack_detected,
                "intercepted": config.attack == "eavesdrop",
                "decrypted":   config.message,
            }
            q = {
                "error_rate": metrics.qber,
                "stability":  metrics.trust_score / 100,
                "detected":   metrics.attack_detected,
            }
            noise_level = config.noise_level if config.attack == "quantum-noise" else 0.0
            analytics = QDAE.analyze(f"pef-{config.protocol_id}", tx, q, noise_level=noise_level)
            # Enrich with standardized metrics
            analytics["protocol_metrics"] = metrics.to_dict()
            return analytics
        except Exception as exc:
            return {
                "error":            str(exc),
                "trust_score":      metrics.security_score,
                "threat":           {"type": "COMPROMISED" if metrics.attack_detected else "NORMAL"},
                "protocol_metrics": metrics.to_dict(),
            }

    @staticmethod
    def _run_crypto(config: ExecutionConfig, state: dict, analytics: dict) -> dict:
        """Run AES-256 + DH crypto simulation for the Trace Analysis UI panel."""
        try:
            from crypto.secure_channel import simulate_secure_transmission
            tamper_crc = config.attack == "crc-tamper"
            intercept  = config.attack == "eavesdrop"
            tx = simulate_secure_transmission(
                config.message,
                tamper_crc=tamper_crc,
                intercept=intercept,
                reveal_decrypted=True,
            )
            return tx
        except Exception as exc:
            return {"error": str(exc), "original": config.message}
