"""
Recommendation Engine — Phase 10 of the Protocol Execution Framework.

Queries the Knowledge Base to recommend the best-fit protocol for a given
set of channel conditions and security goals.

Returns a structured Recommendation with:
  - recommended_protocol
  - confidence (%)
  - reason (human-readable)
  - expected_improvement (% over the default BB84)
  - alternative protocol
  - tradeoff explanation
  - knowledge_source (for transparency)
"""
from __future__ import annotations

import json
from dataclasses import dataclass, asdict
from pathlib import Path

_KB_DIR = Path(__file__).resolve().parent.parent / "knowledge" / "profiles"


@dataclass
class RecommendationInput:
    noise_level:       float    # 0.0 – 1.0
    attack_type:       str      # "none" | "eavesdrop" | "quantum-noise" | "crc-tamper"
    security_priority: str      # "high" | "balanced" | "performance"
    observed_qber:     float = 0.0    # from a recent execution (optional)
    latency_ms:        float = 0.0    # round-trip time (informational)

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class Recommendation:
    recommended_protocol: str       # e.g. "sixstate"
    protocol_name:        str       # e.g. "Six-State Protocol"
    confidence:           float     # 0.0 – 1.0 (display as %)
    reason:               str       # detailed human-readable explanation
    expected_improvement: float     # % improvement over BB84 baseline (signed)
    alternative:          str       # second-best protocol_id
    tradeoff:             str       # what you give up by using this protocol
    knowledge_source:     str       # "knowledge/profiles/protocol_profiles.json"

    def to_dict(self) -> dict:
        return asdict(self)


class KnowledgeBase:
    _profiles_cache: dict | None = None
    _attacks_cache: dict | None = None

    @classmethod
    def load_protocol_profiles(cls) -> dict:
        if cls._profiles_cache is None:
            path = _KB_DIR / "protocol_profiles.json"
            cls._profiles_cache = json.loads(path.read_text(encoding="utf-8"))
        return cls._profiles_cache

    @classmethod
    def load_attack_profiles(cls) -> dict:
        if cls._attacks_cache is None:
            path = _KB_DIR / "attack_profiles.json"
            cls._attacks_cache = json.loads(path.read_text(encoding="utf-8"))
        return cls._attacks_cache


class RecommendationEngine:
    """
    Scores all registered protocols against channel conditions and
    returns an explainable, confidence-scored Recommendation.
    """

    @staticmethod
    def recommend(inp: RecommendationInput) -> Recommendation:
        profiles    = KnowledgeBase.load_protocol_profiles()
        attack_prof = KnowledgeBase.load_attack_profiles()
        from protocols.specifications import SpecificationLoader

        scores: dict[str, float] = {}

        for pid, profile in profiles.items():
            score = 0.0

            # 1. Noise tolerance (high noise → prefer noise-tolerant protocols)
            noise_weight = inp.noise_level  # 0–1
            score += profile["noise_score_weight"] * noise_weight * 40

            # 2. Attack detection (active attack → prefer high-detection protocols)
            attack_weight = 0.0 if inp.attack_type == "none" else \
                            0.8 if inp.attack_type == "eavesdrop" else 0.4
            score += profile["attack_detection_score"] * attack_weight * 40

            # 3. Key efficiency (performance priority)
            if inp.security_priority == "performance":
                score += profile["avg_key_efficiency"] * 20
            elif inp.security_priority == "balanced":
                score += profile["avg_key_efficiency"] * 10
                score += profile["security_weight"] * 10
            else:  # "high"
                score += profile["security_weight"] * 20

            # 4. Observed QBER penalty: if QBER is already high, low-threshold protocols
            #    are less suitable
            spec = SpecificationLoader.load(pid)
            if inp.observed_qber > spec.get("qber_threshold", 0.11):
                score -= 15  # penalise if this protocol would have already triggered abort

            scores[pid] = round(score, 2)

        # Sort by score descending
        ranked = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        best_id, best_score = ranked[0]
        alt_id              = ranked[1][0] if len(ranked) > 1 else best_id

        best_spec    = SpecificationLoader.load(best_id)
        best_profile = profiles[best_id]
        bb84_score   = scores.get("bb84", 1.0)
        improvement  = round(
            ((best_score - bb84_score) / max(0.1, bb84_score)) * 100, 1
        ) if best_id != "bb84" else 0.0

        # Confidence: how far ahead is the winner vs runner-up?
        runner_score = ranked[1][1] if len(ranked) > 1 else 0.0
        margin       = best_score - runner_score
        confidence   = round(min(0.99, 0.6 + (margin / max(0.1, best_score)) * 0.4), 2)

        reason = RecommendationEngine._build_reason(
            best_id, best_spec, best_profile, inp, improvement
        )

        # Tradeoff: the primary limitation of the recommended protocol
        limitations  = best_spec.get("limitations", ["No known tradeoffs."])
        tradeoff     = limitations[0]

        return Recommendation(
            recommended_protocol=best_id,
            protocol_name=best_spec["name"],
            confidence=confidence,
            reason=reason,
            expected_improvement=improvement,
            alternative=alt_id,
            tradeoff=tradeoff,
            knowledge_source="knowledge/profiles/protocol_profiles.json",
        )

    @staticmethod
    def _build_reason(
        pid: str,
        spec: dict,
        profile: dict,
        inp: RecommendationInput,
        improvement: float,
    ) -> str:
        parts = []

        if inp.noise_level > 0.5:
            parts.append(
                f"High channel noise (level: {inp.noise_level:.0%}) detected. "
                f"{spec['name']} has a noise tolerance rating of "
                f"'{spec['security_properties'].get('noise_tolerance', 'High')}', "
                f"making it better suited than lower-tolerance protocols."
            )

        if inp.attack_type == "eavesdrop":
            parts.append(
                f"Active eavesdropping attack detected. {spec['name']}'s attack "
                f"detection score is {profile['attack_detection_score']:.0%} — "
                f"one of the highest among registered protocols."
            )
        elif inp.attack_type == "quantum-noise":
            parts.append(
                f"Quantum noise interference detected. {spec['name']}'s noise "
                f"resilience score of {profile['noise_tolerance_score']:.0%} gives "
                f"it strong performance under degraded channel conditions."
            )

        if inp.security_priority == "high":
            parts.append(
                f"With a 'high security' priority, protocols with maximum "
                f"attack detection capability are preferred over key efficiency."
            )
        elif inp.security_priority == "performance":
            parts.append(
                f"With a 'performance' priority, {spec['name']}'s key efficiency "
                f"of ~{profile['avg_key_efficiency']:.0%} makes it the best choice "
                f"for maximizing usable key output."
            )

        if improvement > 0:
            parts.append(
                f"Expected improvement over BB84 baseline: +{improvement:.1f}% "
                f"in composite security score under these conditions."
            )

        if not parts:
            parts.append(
                f"{spec['name']} is the best-fit protocol for the current channel "
                f"conditions based on the Knowledge Base profile."
            )

        return " ".join(parts)

    @staticmethod
    def recommend_from_dict(data: dict) -> Recommendation:
        """Convenience wrapper for API route usage."""
        inp = RecommendationInput(
            noise_level=float(data.get("noise_level", 0.0)),
            attack_type=data.get("attack_type", "none"),
            security_priority=data.get("security_priority", "balanced"),
            observed_qber=float(data.get("observed_qber", 0.0)),
            latency_ms=float(data.get("latency_ms", 0.0)),
        )
        return RecommendationEngine.recommend(inp)
