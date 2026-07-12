"""
Standard Metrics Framework — Phase 3 of the Protocol Execution Framework.

Every Protocol Execution Module must return a fully populated ProtocolMetrics
dataclass from its calculate_metrics() method. No protocol-specific fields
are permitted in the analytics layer.
"""
from dataclasses import dataclass, asdict


@dataclass
class ProtocolMetrics:
    """
    Standardized metrics returned by every Protocol Execution Module.

    All fields are required. Modules must compute every field — there
    are no optional metrics. This ensures the benchmark and explainability
    engines can compare protocols without special-casing.
    """

    # Identity
    protocol_name: str              # e.g. "BB84 Protocol"
    protocol_id: str                # e.g. "bb84"

    # Quantum channel metrics
    qber: float                     # Quantum Bit Error Rate (0.0 – 1.0)
    basis_match_rate: float         # fraction of rounds where sender/receiver bases agreed
    discard_rate: float             # fraction of bits discarded after basis reconciliation

    # Key generation metrics
    key_generation_rate: float      # secure bits per raw transmitted bit
    raw_bits: int                   # total bits transmitted
    sifted_bits: int                # bits remaining after basis reconciliation
    final_key_bits: int             # bits available for use as key material

    # Security metrics
    attack_detected: bool           # True if QBER exceeded protocol threshold
    attack_detection_score: float   # 0–1, reliability of detection for this run
    security_score: float           # composite 0–100 (weighted combination)
    trust_score: float              # from QDAE TrustEngine (0–100)

    # Performance metrics
    execution_time_ms: float        # wall-clock time for full protocol lifecycle

    # Communication overhead
    communication_overhead: float   # classical bits required per quantum bit (basis reconciliation)

    # Resilience
    noise_resilience: float         # 0–1, estimated performance under noise_level=0.5

    # Human-readable summary
    recommended_use_case: str       # e.g. "Best for clean, low-noise channels"

    def to_dict(self) -> dict:
        return asdict(self)

    @property
    def threat_level(self) -> str:
        """Map security_score to a human-readable threat level."""
        if self.security_score >= 85:
            return "LOW"
        elif self.security_score >= 60:
            return "ELEVATED"
        elif self.security_score >= 35:
            return "HIGH"
        return "CRITICAL"


class SecurityPropertyTable:
    """
    Builds a qualitative security property comparison table for all
    registered protocols directly from their specification JSON files.
    No hardcoded values — all data comes from specifications/*.json.
    """

    @staticmethod
    def build(protocol_ids: list[str]) -> dict:
        """
        Returns a dict keyed by protocol_id, containing the
        security_properties sub-object from each protocol's specification.

        Example output:
        {
          "bb84": {
            "passive_attack_resistance": "High",
            "noise_tolerance": "Medium",
            ...
          },
          "sixstate": { ... }
        }
        """
        from protocols.specifications import SpecificationLoader
        table = {}
        for pid in protocol_ids:
            spec = SpecificationLoader.load(pid)
            table[pid] = {
                "name": spec["name"],
                "year": spec["year"],
                "security_model": spec["security_model"],
                **spec.get("security_properties", {}),
            }
        return table
