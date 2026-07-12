"""
Benchmark Framework — Phase 7 of the Protocol Execution Framework.

Scenario-first comparative evaluation: instead of comparing protocols directly,
a Scenario is the primary input. Every protocol runs under identical conditions
defined by the scenario, enabling objective, reproducible comparison.

Built-in scenarios:
  clean        - ideal channel, no attack
  high_noise   - high environmental noise, no attack
  mitm         - man-in-the-middle eavesdropping, clean channel
  packet_loss  - lossy channel, no attack
  worst_case   - high noise + active eavesdropping
"""
from __future__ import annotations

import time
from dataclasses import dataclass, asdict, field
from statistics import mean, stdev
from datetime import datetime, UTC

from execution.engine import ExecutionEngine, ExecutionConfig, ExecutionResult
from analytics.metrics import ProtocolMetrics
from protocols.registry import ProtocolModuleRegistry
from protocols.specifications import SpecificationLoader


def _now() -> str:
    return datetime.now(UTC).isoformat(timespec="milliseconds")


# ── Scenario ──────────────────────────────────────────────────────────────────

@dataclass
class BenchmarkScenario:
    scenario_id:    str
    name:           str
    description:    str
    noise_level:    float    # 0.0 – 1.0
    attack:         str      # "none" | "eavesdrop" | "quantum-noise" | "crc-tamper"
    packet_loss:    float    # 0.0 – 1.0  (informational; affects trust scoring)

    def to_dict(self) -> dict:
        return asdict(self)


# ── Built-in Scenarios ────────────────────────────────────────────────────────

BUILT_IN_SCENARIOS: dict[str, BenchmarkScenario] = {
    "clean": BenchmarkScenario(
        scenario_id="clean",
        name="Clean Channel",
        description="Ideal communication environment. No noise, no active attack. "
                    "Establishes baseline performance for every protocol.",
        noise_level=0.0,
        attack="none",
        packet_loss=0.0,
    ),
    "high_noise": BenchmarkScenario(
        scenario_id="high_noise",
        name="High Noise Channel",
        description="Heavy environmental noise simulating a degraded physical medium. "
                    "Tests each protocol's noise resilience and false-alarm rate.",
        noise_level=0.7,
        attack="none",
        packet_loss=0.1,
    ),
    "mitm": BenchmarkScenario(
        scenario_id="mitm",
        name="Man-in-the-Middle",
        description="Active eavesdropping via intercept-resend attack. "
                    "Tests each protocol's ability to detect a passive adversary.",
        noise_level=0.0,
        attack="eavesdrop",
        packet_loss=0.0,
    ),
    "packet_loss": BenchmarkScenario(
        scenario_id="packet_loss",
        name="Packet Loss Channel",
        description="Moderately noisy channel simulating lossy network conditions. "
                    "Evaluates key efficiency under suboptimal transmission.",
        noise_level=0.3,
        attack="none",
        packet_loss=0.4,
    ),
    "worst_case": BenchmarkScenario(
        scenario_id="worst_case",
        name="Worst-Case Scenario",
        description="Maximum adversarial environment: high noise combined with active "
                    "eavesdropping. Only the most resilient protocols survive.",
        noise_level=0.8,
        attack="eavesdrop",
        packet_loss=0.3,
    ),
}


# ── Per-protocol benchmark result (averaged over N runs) ─────────────────────

@dataclass
class BenchmarkResult:
    protocol_id:            str
    protocol_name:          str
    runs:                   int

    # Averaged metrics
    avg_qber:               float
    avg_key_efficiency:     float       # key_generation_rate averaged
    avg_security_score:     float
    avg_trust_score:        float
    avg_execution_time_ms:  float
    avg_noise_resilience:   float
    avg_communication_overhead: float

    # Reliability stats
    std_qber:               float       # std deviation across runs
    attack_detection_rate:  float       # fraction of runs where attack was detected

    # Qualitative (from spec JSON)
    security_properties:    dict
    recommended_use_case:   str

    # Per-run raw data (for detailed analysis)
    raw_runs:               list[dict] = field(default_factory=list)

    def to_dict(self) -> dict:
        d = asdict(self)
        d.pop("raw_runs", None)   # omit raw runs from summary output
        return d

    @classmethod
    def from_runs(
        cls,
        protocol_id: str,
        protocol_name: str,
        results: list[ExecutionResult],
        spec: dict,
    ) -> "BenchmarkResult":
        qbers          = [r.metrics["qber"] for r in results]
        key_effs       = [r.metrics["key_generation_rate"] for r in results]
        sec_scores     = [r.metrics["security_score"] for r in results]
        trust_scores   = [r.metrics["trust_score"] for r in results]
        exec_times     = [r.metrics["execution_time_ms"] for r in results]
        noise_res      = [r.metrics["noise_resilience"] for r in results]
        comm_overhead  = [r.metrics["communication_overhead"] for r in results]
        detected_count = sum(1 for r in results if r.aborted)

        return cls(
            protocol_id=protocol_id,
            protocol_name=protocol_name,
            runs=len(results),
            avg_qber=round(mean(qbers), 4),
            avg_key_efficiency=round(mean(key_effs), 3),
            avg_security_score=round(mean(sec_scores), 1),
            avg_trust_score=round(mean(trust_scores), 1),
            avg_execution_time_ms=round(mean(exec_times), 2),
            avg_noise_resilience=round(mean(noise_res), 3),
            avg_communication_overhead=round(mean(comm_overhead), 2),
            std_qber=round(stdev(qbers) if len(qbers) > 1 else 0.0, 4),
            attack_detection_rate=round(detected_count / max(1, len(results)), 2),
            security_properties=spec.get("security_properties", {}),
            recommended_use_case=spec.get("best_for", ["general purpose"])[0],
            raw_runs=[asdict(r) for r in results],
        )


# ── Benchmark Report ──────────────────────────────────────────────────────────

@dataclass
class BenchmarkReport:
    scenario:               BenchmarkScenario
    results:                list[BenchmarkResult]
    property_table:         dict    # SecurityPropertyTable for all protocols
    winner:                 str     # protocol_id with highest avg_security_score
    winner_reason:          str
    generated_at:           str
    total_duration_ms:      float

    def to_dict(self) -> dict:
        return {
            "scenario":          self.scenario.to_dict(),
            "results":           [r.to_dict() for r in self.results],
            "property_table":    self.property_table,
            "winner":            self.winner,
            "winner_reason":     self.winner_reason,
            "generated_at":      self.generated_at,
            "total_duration_ms": self.total_duration_ms,
        }


# ── Benchmark Runner ──────────────────────────────────────────────────────────

class BenchmarkRunner:
    """
    Runs every specified protocol under identical scenario conditions
    and returns a structured BenchmarkReport.
    """

    @staticmethod
    def get_scenario(scenario_id: str) -> BenchmarkScenario:
        if scenario_id not in BUILT_IN_SCENARIOS:
            raise KeyError(
                f"Unknown scenario '{scenario_id}'. "
                f"Available: {list(BUILT_IN_SCENARIOS.keys())}"
            )
        return BUILT_IN_SCENARIOS[scenario_id]

    @staticmethod
    def run(
        scenario_id: str,
        protocol_ids: list[str] | None = None,
        runs: int = 5,
        key_length: int = 48,
        message: str = "Benchmark payload.",
    ) -> BenchmarkReport:
        """
        Run all (or specified) protocols under the given scenario.

        Args:
            scenario_id:   One of the built-in scenario IDs.
            protocol_ids:  Protocols to benchmark. Defaults to all registered.
            runs:          Number of independent runs per protocol (averaged).
            key_length:    Key length for each execution.
            message:       Message payload for the crypto simulation.

        Returns:
            BenchmarkReport with per-protocol averaged metrics.
        """
        t0 = time.perf_counter()

        scenario = BenchmarkRunner.get_scenario(scenario_id)
        if protocol_ids is None:
            protocol_ids = ProtocolModuleRegistry.list_ids()

        protocol_results: list[BenchmarkResult] = []

        for pid in protocol_ids:
            spec        = SpecificationLoader.load(pid)
            run_outputs = []

            for run_idx in range(runs):
                config = ExecutionConfig(
                    protocol_id=pid,
                    message=message,
                    attack=scenario.attack,
                    noise_level=scenario.noise_level,
                    key_length=key_length,
                    scenario_id=scenario_id,
                )
                result = ExecutionEngine.run(config)
                run_outputs.append(result)
                print(
                    f"[BENCHMARK] {pid.upper()} run {run_idx + 1}/{runs} "
                    f"— QBER: {result.metrics['qber']:.1%} "
                    f"| {'ABORTED' if result.aborted else 'SECURE'}"
                )

            br = BenchmarkResult.from_runs(pid, spec["name"], run_outputs, spec)
            protocol_results.append(br)

        # Determine winner by highest average security score
        winner = max(protocol_results, key=lambda r: r.avg_security_score)
        winner_spec = SpecificationLoader.load(winner.protocol_id)

        winner_reason = (
            f"{winner.protocol_name} achieved the highest average security score "
            f"({winner.avg_security_score:.1f}/100) under the '{scenario.name}' scenario. "
            f"With an average QBER of {winner.avg_qber:.1%} and attack detection rate of "
            f"{winner.attack_detection_rate:.0%}, it is best suited for: "
            f"{winner_spec.get('best_for', ['this scenario'])[0]}."
        )

        from analytics.metrics import SecurityPropertyTable
        property_table = SecurityPropertyTable.build(protocol_ids)

        total_ms = (time.perf_counter() - t0) * 1000

        return BenchmarkReport(
            scenario=scenario,
            results=protocol_results,
            property_table=property_table,
            winner=winner.protocol_id,
            winner_reason=winner_reason,
            generated_at=_now(),
            total_duration_ms=round(total_ms, 2),
        )

    @staticmethod
    def list_scenarios() -> list[dict]:
        return [s.to_dict() for s in BUILT_IN_SCENARIOS.values()]
