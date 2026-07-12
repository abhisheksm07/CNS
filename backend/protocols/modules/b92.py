"""
B92 Protocol Execution Module — Phase 5 of the Protocol Execution Framework.

Implements the Bennett 1992 protocol using two non-orthogonal quantum states.
  - Bit 0 is encoded as |0⟩ (rectilinear basis)
  - Bit 1 is encoded as |+⟩ (diagonal basis)

Because these states are non-orthogonal, Bob cannot always distinguish them
unambiguously. Inconclusive measurements are discarded, which reduces the
effective key rate but simplifies the photon source requirements.
"""
from __future__ import annotations

import random

from protocols.base import QuantumProtocolModule
from analytics.metrics import ProtocolMetrics


class B92ProtocolModule(QuantumProtocolModule):
    """B92 Protocol Execution Module (non-orthogonal states, single basis)."""

    _spec_id = "b92"

    def prepare(self, config: dict) -> dict:
        return {
            "protocol_id":     self.spec["id"],
            "key_length":      config.get("key_length", self.spec["default_key_length"]),
            "attack":          config.get("attack", "none"),
            "noise_level":     config.get("noise_level", 0.0),
            "bits":            [],
            "measured":        [],
            "conclusive":      [],   # indexes where Bob got a conclusive outcome
            "session_aborted": False,
        }

    def generate_key(self, state: dict) -> dict:
        state["bits"] = [random.randint(0, 1) for _ in range(state["key_length"])]
        return state

    def encode(self, state: dict) -> dict:
        # Bit 0 → |0⟩, Bit 1 → |+⟩ (diagonal)
        state["encoded_states"] = ["|0⟩" if b == 0 else "|+⟩" for b in state["bits"]]
        return state

    def transmit(self, state: dict) -> dict:
        """
        Bob measures in a randomly chosen basis.
        If his measurement basis is conjugate to the encoded state,
        he gets a conclusive outcome. Otherwise the result is inconclusive.
        """
        measured = []
        conclusive = []
        noise_level = state.get("noise_level", 0.0)

        for i, bit in enumerate(state["bits"]):
            # Bob randomly picks rectilinear or diagonal
            bob_basis = random.choice(["+", "x"])
            if bit == 0:
                # Encoded as |0⟩: conclusive only if Bob measures in diagonal basis
                if bob_basis == "x":
                    outcome = 0  # Bob can rule out bit=1
                    conclusive.append(i)
                else:
                    outcome = -1  # inconclusive
            else:
                # Encoded as |+⟩: conclusive only if Bob measures in rectilinear basis
                if bob_basis == "+":
                    outcome = 1  # Bob can rule out bit=0
                    conclusive.append(i)
                else:
                    outcome = -1  # inconclusive

            # Channel noise
            if outcome != -1 and noise_level > 0 and random.random() < noise_level * 0.15:
                outcome = 1 - outcome

            measured.append(outcome)

        state["measured"]    = measured
        state["conclusive"]  = conclusive
        return state

    def attack(self, state: dict, attack_config: dict) -> dict:
        attack_type = attack_config.get("type", "none")
        if attack_type == "eavesdrop":
            # Intercept-resend: attacker must guess the basis, introducing errors
            for i in state["conclusive"]:
                if random.random() < 0.35:
                    state["measured"][i] = 1 - state["measured"][i]
        state["attack_type"] = attack_type
        return state

    def verify(self, state: dict) -> dict:
        conclusive = state["conclusive"]
        sample     = conclusive[: max(4, len(conclusive) // 3)]

        errors   = sum(1 for i in sample if state["measured"][i] != state["bits"][i])
        compared = max(1, len(sample))
        qber     = errors / compared

        threshold = self.spec["qber_threshold"]
        state["qber"]             = round(qber, 4)
        state["errors"]           = errors
        state["compared_bits"]    = compared
        state["session_aborted"]  = qber > threshold
        state["stability"]        = round(max(0.0, 1.0 - qber), 3)
        state["final_key_bits"]   = len(conclusive) - len(sample)
        return state

    def calculate_metrics(self, state: dict) -> ProtocolMetrics:
        raw       = state["key_length"]
        sifted    = len(state["conclusive"])
        final_key = max(0, state.get("final_key_bits", 0))
        qber      = state.get("qber", 0.0)
        aborted   = state.get("session_aborted", False)
        attack    = state.get("attack_type", "none")

        basis_match_rate = sifted / max(1, raw)  # "conclusive rate" in B92
        discard_rate     = 1.0 - basis_match_rate
        key_gen_rate     = final_key / max(1, raw)

        if attack == "none":
            attack_detection_score = 1.0 if not aborted else 0.5
        else:
            attack_detection_score = 1.0 if aborted else 0.0

        noise_map        = {"Low": 0.3, "Medium": 0.55, "High": 0.85}
        noise_tolerance  = self.spec["security_properties"].get("noise_tolerance", "Low")
        noise_resilience = noise_map.get(noise_tolerance, 0.3)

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
            communication_overhead=0.7,   # B92 requires less classical communication
            noise_resilience=noise_resilience,
            recommended_use_case=self.spec["best_for"][0] if self.spec.get("best_for") else "clean channels",
        )

    def generate_explanation(self, metrics: ProtocolMetrics, state: dict) -> dict:
        decisions = []
        conclusive_set = set(state.get("conclusive", []))

        for i, (bit, measured) in enumerate(zip(state["bits"], state["measured"])):
            encoded = state["encoded_states"][i]
            if i in conclusive_set:
                action = "KEPT"
                reason = (
                    f"Bit {bit} encoded as {encoded}. Bob's measurement basis was conjugate "
                    f"to the encoded state — outcome is conclusive. Bit retained for key."
                )
            else:
                action = "DISCARDED"
                reason = (
                    f"Bit {bit} encoded as {encoded}. Bob's measurement basis was NOT conjugate "
                    f"— outcome is inconclusive (cannot distinguish |0⟩ from |+⟩). "
                    f"Bit discarded per '{self.spec['discard_policy']}' policy."
                )
            decisions.append({
                "round": i, "encoded_state": encoded, "measured_bit": measured,
                "action": action, "reason": reason,
            })

        aborted       = state.get("session_aborted", False)
        conclusion    = "COMPROMISED" if aborted else "SECURE"
        action_taken  = "Key discarded. Session aborted." if aborted else "Key accepted."
        qber_threshold = self.spec["qber_threshold"]

        return {
            "protocol":              self.spec["name"],
            "protocol_note":         self.spec.get("protocol_note", ""),
            "total_rounds":          len(state["bits"]),
            "kept_rounds":           len(state.get("conclusive", [])),
            "discarded_rounds":      len(state["bits"]) - len(state.get("conclusive", [])),
            "qber_observed":         metrics.qber,
            "qber_threshold":        qber_threshold,
            "threshold_source":      f"{self.spec['id']}.json → qber_threshold",
            "security_conclusion":   conclusion,
            "action_taken":          action_taken,
            "security_impact":       (
                f"QBER = {metrics.qber:.1%} {'exceeded' if aborted else 'within'} "
                f"threshold {qber_threshold:.1%}."
            ),
            "suggested_improvement": (
                "B92 is highly sensitive to noise. Consider BB84 or Six-State for noisy channels."
                if state.get("noise_level", 0) > 0.3
                else "B92 is efficient for this clean channel condition."
            ),
            "decisions": decisions,
        }
