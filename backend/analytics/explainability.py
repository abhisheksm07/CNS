"""
Explainability Engine — Phase 9 of the Protocol Execution Framework.

Provides a centralised post-processing layer over the per-round explanation
dicts produced by each Protocol Execution Module's generate_explanation().

The engine:
  1. Enriches raw explanation dicts with cross-protocol context.
  2. Builds a structured Explanation object suitable for the frontend's
     Trace Analysis panel.
  3. Explains protocol DECISIONS, not just attack outcomes — acting as
     a protocol tutor for users unfamiliar with QKD internals.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict


@dataclass
class ProtocolDecisionSummary:
    """Aggregated decision statistics from a protocol execution."""
    total_rounds:      int
    kept_rounds:       int
    discarded_rounds:  int
    keep_rate:         float     # kept / total
    discard_rate:      float     # discarded / total
    qber_observed:     float
    qber_threshold:    float
    threshold_source:  str
    attack_detected:   bool
    security_conclusion: str     # "SECURE" | "COMPROMISED" | "ABORTED"
    action_taken:      str
    security_impact:   str
    suggested_improvement: str
    protocol_note:     str


@dataclass
class EnrichedExplanation:
    """
    Full explanation enriched with cross-protocol context.
    Returned by ExplainabilityEngine.explain().
    """
    protocol_id:       str
    protocol_name:     str
    summary:           ProtocolDecisionSummary
    decisions:         list[dict]         # per-round decision dicts from the module
    protocol_context:  str                # "Why does this protocol work this way?"
    examiner_note:     str                # one-line answer for a hostile viva question
    raw:               dict               # original explanation dict from the module

    def to_dict(self) -> dict:
        return asdict(self)


# Protocol-specific context strings (loaded from spec if available,
# otherwise these defaults are used as fallback)
_PROTOCOL_CONTEXT: dict[str, str] = {
    "bb84": (
        "BB84 uses two incompatible measurement bases. An eavesdropper must guess "
        "which basis to measure in — and guesses wrong 50% of the time. Each wrong "
        "guess disturbs the qubit, introducing detectable errors (QBER). "
        "Basis reconciliation discards ~50% of bits; the remaining sifted bits form the key."
    ),
    "b92": (
        "B92 uses only two non-orthogonal states (|0⟩ and |+⟩). Bob cannot always "
        "distinguish them — inconclusive measurements are discarded. This simplifies "
        "the hardware but reduces key rate. An eavesdropper disturbing the states "
        "causes conclusive measurements to become erroneous, raising the QBER."
    ),
    "e91": (
        "E91 exploits quantum entanglement (EPR pairs). Alice and Bob each measure "
        "one qubit from each entangled pair. Security is verified via the CHSH Bell "
        "inequality: |S| > 2 confirms entanglement is intact. Any eavesdropping "
        "breaks the entanglement, reducing |S| to ≤ 2 — which triggers session abort."
    ),
    "sixstate": (
        "Six-State extends BB84 with a third measurement basis (circular polarization). "
        "With three bases, an eavesdropper guesses correctly only 1/3 of the time "
        "(vs 1/2 for BB84), introducing more errors per intercept attempt. "
        "The QBER threshold is consequently higher (16.7% vs 11%), and key efficiency "
        "is lower (~33% vs ~50%), but disturbance sensitivity is significantly improved."
    ),
}

_EXAMINER_NOTES: dict[str, str] = {
    "bb84": (
        "BB84's security follows from the no-cloning theorem: an eavesdropper cannot "
        "copy an unknown quantum state without disturbing it, making interception statistically detectable."
    ),
    "b92": (
        "B92 trades key efficiency for simplicity: fewer quantum states means simpler optics, "
        "but higher sensitivity to channel noise makes it unsuitable for adversarial environments."
    ),
    "e91": (
        "E91's security does not rely on computational hardness but on the violation of "
        "Bell's inequality — a fundamental law of quantum mechanics, not a cryptographic assumption."
    ),
    "sixstate": (
        "Six-State achieves a higher detection threshold by reducing the eavesdropper's "
        "information gain per intercepted photon, at the cost of a lower sifting efficiency."
    ),
}


class ExplainabilityEngine:
    """
    Post-processes the raw explanation dict from a Protocol Execution Module
    and returns a fully enriched EnrichedExplanation.
    """

    @staticmethod
    def explain(
        protocol_id: str,
        protocol_name: str,
        raw_explanation: dict,
        spec: dict | None = None,
    ) -> EnrichedExplanation:
        """
        Enrich a raw per-round explanation dict.

        Args:
            protocol_id:      e.g. "bb84"
            protocol_name:    e.g. "BB84 Protocol"
            raw_explanation:  Dict returned by module.generate_explanation()
            spec:             Optional spec dict for additional context

        Returns:
            EnrichedExplanation ready for JSON serialization.
        """
        total      = raw_explanation.get("total_rounds", 0)
        kept       = raw_explanation.get("kept_rounds", 0)
        discarded  = raw_explanation.get("discarded_rounds", total - kept)
        keep_rate  = round(kept / max(1, total), 3)
        discard_rate = round(discarded / max(1, total), 3)

        summary = ProtocolDecisionSummary(
            total_rounds=total,
            kept_rounds=kept,
            discarded_rounds=discarded,
            keep_rate=keep_rate,
            discard_rate=discard_rate,
            qber_observed=raw_explanation.get("qber_observed", 0.0),
            qber_threshold=raw_explanation.get("qber_threshold", 0.11),
            threshold_source=raw_explanation.get("threshold_source", f"{protocol_id}.json → qber_threshold"),
            attack_detected=raw_explanation.get("security_conclusion") in ("COMPROMISED", "ABORTED"),
            security_conclusion=raw_explanation.get("security_conclusion", "UNKNOWN"),
            action_taken=raw_explanation.get("action_taken", ""),
            security_impact=raw_explanation.get("security_impact", ""),
            suggested_improvement=raw_explanation.get("suggested_improvement", ""),
            protocol_note=raw_explanation.get("protocol_note", ""),
        )

        protocol_context = (
            spec.get("protocol_note", "") if spec
            else _PROTOCOL_CONTEXT.get(protocol_id, "")
        )
        examiner_note = _EXAMINER_NOTES.get(protocol_id, "")

        return EnrichedExplanation(
            protocol_id=protocol_id,
            protocol_name=protocol_name,
            summary=summary,
            decisions=raw_explanation.get("decisions", []),
            protocol_context=protocol_context,
            examiner_note=examiner_note,
            raw=raw_explanation,
        )

    @staticmethod
    def explain_from_result(result_dict: dict) -> dict:
        """
        Convenience method: takes a stored Result dict and returns
        an enriched explanation dict.
        """
        from protocols.specifications import SpecificationLoader
        protocol_id   = result_dict.get("metrics", {}).get("protocol_id", "bb84")
        protocol_name = result_dict.get("metrics", {}).get("protocol_name", "")
        raw_expl      = result_dict.get("explanation", {})
        try:
            spec = SpecificationLoader.load(protocol_id)
        except Exception:
            spec = {}
        enriched = ExplainabilityEngine.explain(protocol_id, protocol_name, raw_expl, spec)
        return enriched.to_dict()
