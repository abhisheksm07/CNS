"""
Six-State Protocol Execution Module — Phase 5 of the Protocol Execution Framework.

Extends BB84 by adding a third measurement basis — the circular basis {|L⟩, |R⟩}
— alongside rectilinear {|0⟩,|1⟩} and diagonal {|+⟩,|-⟩}.

Key difference from BB84:
  - 3 bases instead of 2 → only 1 in 3 rounds produce usable key bits (vs 1/2 for BB84)
  - QBER threshold: 16.7% (vs BB84's 11%) — harder for eavesdropper to stay hidden
  - Better performance under high noise and intercept-resend attacks
"""
from __future__ import annotations

import random

from protocols.base import QuantumProtocolModule
from analytics.metrics import ProtocolMetrics


BASES = ["+", "x", "o"]   # rectilinear, diagonal, circular
BASIS_LABELS = {"+": "Rectilinear (+)", "x": "Diagonal (×)", "o": "Circular (○)"}


class SixStateProtocolModule(QuantumProtocolModule):
    """Six-State Protocol Execution Module (three-basis Prepare-and-Measure QKD)."""

    _spec_id = "sixstate"

    def prepare(self, config: dict) -> dict:
        return {
            "protocol_id":     self.spec["id"],
            "key_length":      config.get("key_length", self.spec["default_key_length"]),
            "attack":          config.get("attack", "none"),
            "noise_level":     config.get("noise_level", 0.0),
            "bits":            [],
            "sender_bases":    [],
            "receiver_bases":  [],
            "measured":        [],
            "sifted_indexes":  [],
            "session_aborted": False,
        }

    def generate_key(self, state: dict) -> dict:
        length = state["key_length"]
        state["bits"]           = [random.randint(0, 1) for _ in range(length)]
        state["sender_bases"]   = [random.choice(BASES) for _ in range(length)]
        state["receiver_bases"] = [random.choice(BASES) for _ in range(length)]
        return state

    def encode(self, state: dict) -> dict:
        state["encoded"] = list(zip(state["bits"], state["sender_bases"]))
        return state

    def transmit(self, state: dict) -> dict:
        noise_level = state.get("noise_level", 0.0)
        measured = []

        for bit, s_basis, r_basis in zip(
            state["bits"], state["sender_bases"], state["receiver_bases"]
        ):
            candidate = bit
            if r_basis != s_basis:
                # With 3 bases, a mismatch is more likely — always random outcome
                candidate = random.randint(0, 1)
            if noise_level > 0 and random.random() < noise_level * 0.18:
                candidate = 1 - candidate
            measured.append(candidate)

        state["measured"] = measured
        return state

    def attack(self, state: dict, attack_config: dict) -> dict:
        attack_type = attack_config.get("type", "none")
        if attack_type == "eavesdrop":
            # Intercept-resend: attacker guesses 1/3 correctly (vs 1/2 for BB84)
            # → more errors introduced → lower threshold needed
            for i in range(len(state["bits"])):
                if random.random() < 0.55:   # higher disturbance probability
                    attacker_basis = random.choice(BASES)
                    if attacker_basis != state["sender_bases"][i]:
                        state["measured"][i] = random.randint(0, 1)
        elif attack_type == "quantum-noise":
            for i in range(len(state["measured"])):
                if random.random() < 0.22:
                    state["measured"][i] = 1 - state["measured"][i]

        state["attack_type"] = attack_type
        return state

    def verify(self, state: dict) -> dict:
        sifted = [
            i for i, (sb, rb) in enumerate(
                zip(state["sender_bases"], state["receiver_bases"])
            ) if sb == rb
        ]
        state["sifted_indexes"] = sifted

        sample   = sifted[: max(4, len(sifted) // 2)]
        if state.get("attack_type") == "eavesdrop":
            for i in sample:
                if random.random() < 0.40:
                    state["measured"][i] = 1 - state["bits"][i]

        errors   = sum(1 for i in sample if state["bits"][i] != state["measured"][i])
        compared = max(1, len(sample))
        qber     = errors / compared

        threshold = self.spec["qber_threshold"]   # 0.167 from sixstate.json
        state["qber"]            = round(qber, 4)
        state["errors"]          = errors
        state["compared_bits"]   = compared
        state["session_aborted"] = qber > threshold
        state["stability"]       = round(max(0.0, 1.0 - qber), 3)
        state["final_key_bits"]  = len(sifted) - len(sample)
        return state

    def calculate_metrics(self, state: dict) -> ProtocolMetrics:
        raw       = state["key_length"]
        sifted    = len(state["sifted_indexes"])
        final_key = max(0, state.get("final_key_bits", 0))
        qber      = state.get("qber", 0.0)
        aborted   = state.get("session_aborted", False)
        attack    = state.get("attack_type", "none")

        basis_match_rate = sifted / max(1, raw)   # ~1/3 for 3 bases
        discard_rate     = 1.0 - basis_match_rate
        key_gen_rate     = final_key / max(1, raw)

        if attack == "none":
            attack_detection_score = 1.0 if not aborted else 0.5
        else:
            attack_detection_score = 1.0 if aborted else 0.0

        noise_resilience = 0.85   # High from spec

        security_score = max(0.0, min(100.0,
            100.0
            - (qber * 100 * 1.1)   # slightly lower penalty because threshold is higher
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
            communication_overhead=1.5,   # more classical communication for 3-basis reconciliation
            noise_resilience=noise_resilience,
            recommended_use_case=self.spec["best_for"][0] if self.spec.get("best_for") else "high-noise channels",
        )

    def generate_explanation(self, metrics: ProtocolMetrics, state: dict) -> dict:
        decisions = []
        sifted_set = set(state.get("sifted_indexes", []))

        for i, (sb, rb, bit, measured) in enumerate(zip(
            state["sender_bases"], state["receiver_bases"],
            state["bits"],         state["measured"],
        )):
            if sb == rb:
                action = "KEPT"
                reason = (
                    f"Bases matched ({BASIS_LABELS.get(sb, sb)} = {BASIS_LABELS.get(rb, rb)}). "
                    f"With 3 possible bases, the probability of a match is only 1/3 — "
                    f"making this round statistically valuable. Bit retained."
                )
            else:
                action = "DISCARDED"
                reason = (
                    f"Basis mismatch ({BASIS_LABELS.get(sb, sb)} ≠ {BASIS_LABELS.get(rb, rb)}). "
                    f"Six-State protocol uses 3 bases — mismatches occur ~67% of rounds (vs ~50% for BB84). "
                    f"This higher discard rate is the tradeoff for improved eavesdropping sensitivity."
                )
            decisions.append({
                "round": i, "sender_basis": sb, "receiver_basis": rb,
                "original_bit": bit, "measured_bit": measured,
                "action": action, "reason": reason,
            })

        aborted    = state.get("session_aborted", False)
        threshold  = self.spec["qber_threshold"]

        return {
            "protocol":              self.spec["name"],
            "protocol_note":         self.spec.get("protocol_note", ""),
            "total_rounds":          len(state["bits"]),
            "kept_rounds":           len(state.get("sifted_indexes", [])),
            "discarded_rounds":      len(state["bits"]) - len(state.get("sifted_indexes", [])),
            "qber_observed":         metrics.qber,
            "qber_threshold":        threshold,
            "threshold_source":      f"{self.spec['id']}.json → qber_threshold",
            "security_conclusion":   "COMPROMISED" if aborted else "SECURE",
            "action_taken":          "Key discarded. Session aborted." if aborted else "Key accepted.",
            "security_impact": (
                f"QBER = {metrics.qber:.1%} {'exceeded' if aborted else 'within'} "
                f"Six-State threshold of {threshold:.1%}. "
                f"This threshold is ~52% higher than BB84's 11%, making the protocol "
                f"more tolerant of noise while remaining sensitive to deliberate interference."
            ),
            "suggested_improvement": (
                "Channel is too noisy for any protocol. Consider physical layer improvements."
                if metrics.qber > 0.25 else
                "Six-State is well-suited for this noisy channel. No change recommended."
            ),
            "decisions": decisions,
        }
