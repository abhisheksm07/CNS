"""
Protocol State Machine — Phase 2 of the Protocol Execution Framework.

Defines the canonical 7-state FSM that every Protocol Execution Module
must traverse. The Execution Engine drives state transitions; modules
may not skip or reorder states.
"""
from enum import Enum


class ProtocolState(str, Enum):
    IDLE           = "IDLE"
    INITIALIZED    = "INITIALIZED"
    KEY_GENERATION = "KEY_GENERATION"
    ENCODING       = "ENCODING"
    TRANSMISSION   = "TRANSMISSION"
    VERIFICATION   = "VERIFICATION"
    COMPLETED      = "COMPLETED"
    ABORTED        = "ABORTED"


# Valid state transitions — enforced by the base class
VALID_TRANSITIONS: dict[ProtocolState, set[ProtocolState]] = {
    ProtocolState.IDLE:           {ProtocolState.INITIALIZED},
    ProtocolState.INITIALIZED:    {ProtocolState.KEY_GENERATION},
    ProtocolState.KEY_GENERATION: {ProtocolState.ENCODING},
    ProtocolState.ENCODING:       {ProtocolState.TRANSMISSION},
    ProtocolState.TRANSMISSION:   {ProtocolState.VERIFICATION, ProtocolState.ABORTED},
    ProtocolState.VERIFICATION:   {ProtocolState.COMPLETED, ProtocolState.ABORTED},
    ProtocolState.COMPLETED:      set(),
    ProtocolState.ABORTED:        set(),
}


class InvalidStateTransitionError(Exception):
    """Raised when a protocol attempts an illegal state transition."""
    pass
