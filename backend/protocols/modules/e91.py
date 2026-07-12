"""
E91 Protocol Execution Module — Phase 5 of the Protocol Execution Framework.

Implements the Ekert 1991 entanglement-based QKD protocol.
Security is guaranteed by the CHSH Bell inequality — not just QBER.

Simulation approach:
  - Alice and Bob each receive one qubit from an entangled EPR pair.
  - Each measures in a randomly chosen angle from their own set.
  - Correlations are computed and tested against the CHSH inequality.
  - |S| > 2 confirms entanglement is intact (no eavesdropping).
  - |S| ≤ 2 indicates entanglement has been broken (eavesdropping detected).
"""
from __future__ import annotations

import math
import random

from protocols.base import QuantumProtocolModule
from analytics.metrics import ProtocolMetrics


# Alice's measurement angles (in radians)
ALICE_ANGLES = [0, math.pi / 4, math.pi / 2]
# Bob's measurement angles
BOB_ANGLES   = [math.pi / 4, math.pi / 2, 3 * math.pi / 4]


def _correlated_bit(alice_angle: float, bob_angle: float, eavesdropped: bool) -> tuple[int, int]:
    """
    Simulate measurement of an entangled EPR pair.
    Returns (alice_bit, bob_bit).
    Entangled pairs are perfectly anti-correlated when angles match.
    """
    if eavesdropped:
        # Eavesdropping breaks entanglement: pairs become classically correlated
        decoherence = random.random()
        if decoherence < 0.5:
            a = random.randint(0, 1)
            b = random.randint(0, 1)
            return a, b

    # Quantum mechanical prediction: P(same) = sin²((a-b)/2)
    angle_diff  = alice_angle - bob_angle
    prob_same   = math.sin(angle_diff / 2) ** 2
    alice_bit   = random.randint(0, 1)
    bob_bit     = alice_bit if random.random() > prob_same else 1 - alice_bit
    return alice_bit, bob_bit


def _chsh_parameter(correlations: dict) -> float:
    """
    Compute the CHSH parameter S from measurement correlations.
    S = E(a0,b0) - E(a0,b2) + E(a2,b0) + E(a2,b2)
    For maximally entangled pairs: |S| = 2√2 ≈ 2.83
    Classical limit: |S| ≤ 2
    """
    def E(a_idx, b_idx):
        key = (a_idx, b_idx)
        if key not in correlations or correlations[key]["total"] == 0:
            return 0.0
        same  = correlations[key]["same"]
        total = correlations[key]["total"]
        return (same / total) * 2 - 1   # normalize to [-1, 1]

    S = E(0, 0) - E(0, 2) + E(2, 0) + E(2, 2)
    return round(S, 4)


class E91ProtocolModule(QuantumProtocolModule):
    """E91 Protocol Execution Module (entanglement-based, Bell inequality test)."""

    _spec_id = "e91"

    def prepare(self, config: dict) -> dict:
        return {
            "protocol_id":     self.spec["id"],
            "key_length":      config.get("key_length", self.spec["default_key_length"]),
            "attack":          config.get("attack", "none"),
            "noise_level":     config.get("noise_level", 0.0),
            "alice_bits":      [],
            "bob_bits":        [],
            "alice_angles":    [],
            "bob_angles":      [],
            "key_indexes":     [],   # rounds where both chose matching angles
            "correlations":    {},   # (alice_angle_idx, bob_angle_idx) → {same, total}
            "chsh_s":          0.0,
            "session_aborted": False,
        }

    def generate_key(self, state: dict) -> dict:
        """Generate EPR pair measurements for each round."""
        length     = state["key_length"]
        eavesdrop  = state.get("attack", "none") == "eavesdrop"

        alice_bits, bob_bits = [], []
        alice_angle_choices, bob_angle_choices = [], []
        correlations: dict = {}

        for _ in range(length):
            a_idx = random.randint(0, 2)
            b_idx = random.randint(0, 2)
            a_angle = ALICE_ANGLES[a_idx]
            b_angle = BOB_ANGLES[b_idx]

            a_bit, b_bit = _correlated_bit(a_angle, b_angle, eavesdrop)

            alice_bits.append(a_bit)
            bob_bits.append(b_bit)
            alice_angle_choices.append(a_idx)
            bob_angle_choices.append(b_idx)

            # Accumulate correlations for CHSH test
            key = (a_idx, b_idx)
            if key not in correlations:
                correlations[key] = {"same": 0, "total": 0}
            correlations[key]["total"] += 1
            if a_bit == b_bit:
                correlations[key]["same"] += 1

        state["alice_bits"]    = alice_bits
        state["bob_bits"]      = bob_bits
        state["alice_angles"]  = alice_angle_choices
        state["bob_angles"]    = bob_angle_choices
        state["correlations"]  = correlations

        # Key bits: rounds where Alice used angle 0 or 2 AND Bob used angle 0 or 2
        state["key_indexes"] = [
            i for i in range(length)
            if alice_angle_choices[i] in (0, 2) and bob_angle_choices[i] in (0, 2)
        ]
        return state

    def encode(self, state: dict) -> dict:
        """Encoding is implicit in the EPR pair generation."""
        state["encoded"] = "EPR_PAIRS"
        return state

    def transmit(self, state: dict) -> dict:
        """Quantum channel transmission (noise already applied in generate_key)."""
        return state

    def attack(self, state: dict, attack_config: dict) -> dict:
        """E91 attack detection is handled via CHSH in verify(). No separate hook needed."""
        state["attack_type"] = attack_config.get("type", "none")
        return state

    def verify(self, state: dict) -> dict:
        """
        Compute CHSH parameter S. If |S| ≤ bell_inequality_threshold, eavesdropping detected.
        """
        chsh_s    = _chsh_parameter(state["correlations"])
        threshold = self.spec.get("bell_inequality_threshold", 2.0)

        # QBER on key bits
        key_idx = state["key_indexes"]
        sample  = key_idx[: max(4, len(key_idx) // 3)]
        errors  = sum(
            1 for i in sample
            if state["alice_bits"][i] != (1 - state["bob_bits"][i])  # E91: anti-correlated
        )
        compared = max(1, len(sample))
        qber     = errors / compared

        state["chsh_s"]          = chsh_s
        state["qber"]            = round(qber, 4)
        state["errors"]          = errors
        state["compared_bits"]   = compared
        state["stability"]       = round(max(0.0, 1.0 - qber), 3)
        # E91 session abort on Bell inequality violation
        state["session_aborted"] = abs(chsh_s) <= threshold
        state["final_key_bits"]  = max(0, len(key_idx) - len(sample))
        return state

    def calculate_metrics(self, state: dict) -> ProtocolMetrics:
        raw       = state["key_length"]
        sifted    = len(state["key_indexes"])
        final_key = max(0, state.get("final_key_bits", 0))
        qber      = state.get("qber", 0.0)
        aborted   = state.get("session_aborted", False)
        attack    = state.get("attack_type", "none")

        basis_match_rate = sifted / max(1, raw)
        discard_rate     = 1.0 - basis_match_rate
        key_gen_rate     = final_key / max(1, raw)

        if attack == "none":
            attack_detection_score = 1.0 if not aborted else 0.5
        else:
            attack_detection_score = 1.0 if aborted else 0.0

        noise_map        = {"Low": 0.3, "Medium": 0.55, "High": 0.85}
        noise_tolerance  = self.spec["security_properties"].get("noise_tolerance", "High")
        noise_resilience = noise_map.get(noise_tolerance, 0.8)

        security_score = max(0.0, min(100.0,
            100.0
            - (qber * 100 * 1.3)
            - (20.0 if aborted else 0.0)
        ))

        return ProtocolMetrics(
            protocol_name=self.spec["name"],
            protocol_id=self.spec["id"],
            qber=qber,
            basis_match_rate=round(basis_match_rate, 3),
            discard_rate=round(discard_rate, 3),
            key_generation_rate=round(key_gen_rate, 3),
            raw_bits=raw,
            sifted_bits=sifted,
            final_key_bits=final_key,
            attack_detected=aborted,
            attack_detection_score=round(attack_detection_score, 2),
            security_score=round(security_score, 1),
            trust_score=round(security_score, 1),
            execution_time_ms=0.0,
            communication_overhead=2.0,   # E91 requires more classical post-processing
            noise_resilience=noise_resilience,
            recommended_use_case=self.spec["best_for"][0] if self.spec.get("best_for") else "high security",
        )

    def generate_explanation(self, metrics: ProtocolMetrics, state: dict) -> dict:
        chsh_s     = state.get("chsh_s", 0.0)
        threshold  = self.spec.get("bell_inequality_threshold", 2.0)
        aborted    = state.get("session_aborted", False)
        max_chsh   = round(2 * math.sqrt(2), 3)  # 2.828

        decisions = []
        for i, (a_idx, b_idx, a_bit, b_bit) in enumerate(zip(
            state["alice_angles"], state["bob_angles"],
            state["alice_bits"],   state["bob_bits"],
        )):
            if i in set(state.get("key_indexes", [])):
                action = "USED FOR BELL TEST + KEY"
                reason = (
                    f"Alice angle index {a_idx}, Bob angle index {b_idx}. "
                    f"Matching angle subset — bits contribute to both key and CHSH test."
                )
            else:
                action = "BELL TEST ONLY"
                reason = (
                    f"Alice angle index {a_idx}, Bob angle index {b_idx}. "
                    f"Non-matching angle subset — bits used only for CHSH inequality check."
                )
            decisions.append({
                "round": i, "alice_angle_index": a_idx, "bob_angle_index": b_idx,
                "alice_bit": a_bit, "bob_bit": b_bit, "action": action, "reason": reason,
            })

        return {
            "protocol":            self.spec["name"],
            "protocol_note":       self.spec.get("protocol_note", ""),
            "total_rounds":        len(state["alice_bits"]),
            "kept_rounds":         len(state.get("key_indexes", [])),
            "discarded_rounds":    len(state["alice_bits"]) - len(state.get("key_indexes", [])),
            "qber_observed":       metrics.qber,
            "qber_threshold":      self.spec["qber_threshold"],
            "chsh_s_value":        chsh_s,
            "chsh_threshold":      threshold,
            "chsh_max_quantum":    max_chsh,
            "threshold_source":    f"{self.spec['id']}.json → bell_inequality_threshold",
            "security_conclusion": "COMPROMISED" if aborted else "SECURE",
            "action_taken":        "Session aborted (Bell inequality violated)." if aborted
                                   else "Key accepted (Bell inequality confirmed entanglement).",
            "security_impact": (
                f"|S| = {chsh_s} {'≤' if aborted else '>'} {threshold}. "
                f"{'Entanglement broken — eavesdropping detected.' if aborted else f'Entanglement confirmed. Quantum mechanics predicts |S| ≤ {max_chsh}.'}"
            ),
            "suggested_improvement": (
                "E91 detected Bell inequality violation. Channel has been compromised at the quantum layer."
                if aborted else
                "E91 confirmed entanglement. This is the strongest security guarantee available."
            ),
            "decisions": decisions,
        }
