"""
Report Generator — Phase 11 of the Protocol Execution Framework.

Generates structured 8-section reports from stored experiment data.
Reports can be serialized as JSON or CSV.

Sections:
  1. Executive Summary
  2. Protocol Details
  3. Standard Metrics
  4. Attack Timeline
  5. Explanation (per-round decisions)
  6. Benchmark Comparison (if available)
  7. Recommendation
  8. Future Improvements
"""
from __future__ import annotations

import csv
import io
import json
from datetime import datetime, UTC
from pathlib import Path

from experiments.storage import ExperimentStorage
from analytics.explainability import ExplainabilityEngine
from analytics.recommendation import RecommendationEngine, RecommendationInput
from protocols.specifications import SpecificationLoader


def _now() -> str:
    return datetime.now(UTC).isoformat(timespec="milliseconds")


class ReportGenerator:
    """
    Generates a structured 8-section report from any stored experiment.
    Does NOT re-execute the protocol — reads from stored Result entity.
    """

    SECTIONS = [
        "executive_summary",
        "protocol_details",
        "standard_metrics",
        "attack_timeline",
        "explanation",
        "benchmark_comparison",
        "recommendation",
        "future_improvements",
    ]

    @staticmethod
    def generate(experiment_id: str, fmt: str = "json") -> dict | bytes:
        """
        Generate a full report for a stored experiment.

        Args:
            experiment_id: The experiment to generate a report for.
            fmt:           "json" | "csv"

        Returns:
            dict for JSON, bytes for CSV.
        """
        meta      = ExperimentStorage.load_experiment(experiment_id)
        execution = ExperimentStorage.load_execution(experiment_id)
        result    = ExperimentStorage.load_result(experiment_id)

        if not result:
            raise ValueError(
                f"Experiment '{experiment_id}' has no stored Result. "
                "Execute the experiment first."
            )

        protocol_id   = meta["protocol_id"]
        protocol_name = result["metrics"].get("protocol_name", protocol_id)
        metrics       = result["metrics"]
        aborted       = execution.get("aborted", False) if execution else False

        # Load spec for protocol details section
        try:
            spec = SpecificationLoader.load(protocol_id)
        except FileNotFoundError:
            spec = {"id": protocol_id, "name": protocol_name}

        # Section 1: Executive Summary
        executive_summary = {
            "experiment_id":    experiment_id,
            "experiment_name":  meta.get("name", experiment_id[:8]),
            "protocol":         protocol_name,
            "scenario":         meta.get("scenario_id", "unknown"),
            "attack":           meta.get("config", {}).get("attack", "none"),
            "outcome":          "ABORTED" if aborted else "SECURE",
            "trust_score":      metrics.get("trust_score", 0),
            "security_score":   metrics.get("security_score", 0),
            "threat_level":     ReportGenerator._threat_level(metrics.get("security_score", 0)),
            "generated_at":     _now(),
            "tags":             meta.get("tags", []),
        }

        # Section 2: Protocol Details (from spec)
        protocol_details = {
            **spec,
            "registered": True,
        }

        # Section 3: Standard Metrics (full ProtocolMetrics dict)
        standard_metrics = metrics

        # Section 4: Attack Timeline (state log with durations)
        attack_timeline = []
        if execution:
            for entry in execution.get("state_log", []):
                attack_timeline.append({
                    "state":       entry["state"],
                    "entered_at":  entry["entered_at"],
                    "duration_ms": entry.get("duration_ms", 0),
                    "notes":       entry.get("notes", ""),
                })

        # Section 5: Explanation (enriched per-round decisions)
        raw_expl = result.get("explanation", {})
        enriched = ExplainabilityEngine.explain(
            protocol_id, protocol_name, raw_expl, spec
        )
        explanation = enriched.to_dict()

        # Section 6: Benchmark Comparison (placeholder — populated if run as benchmark)
        benchmark_comparison = None  # populated by BenchmarkRunner when relevant

        # Section 7: Recommendation
        cfg = meta.get("config", {})
        rec_input = RecommendationInput(
            noise_level=float(cfg.get("noise_level", 0.0)),
            attack_type=cfg.get("attack", "none"),
            security_priority="high" if aborted else "balanced",
            observed_qber=float(metrics.get("qber", 0.0)),
        )
        recommendation = RecommendationEngine.recommend(rec_input).to_dict()

        # Section 8: Future Improvements
        future_improvements = ReportGenerator._suggest_improvements(metrics, spec, aborted)

        report_dict = {
            "report_id":            None,   # filled by ReportGenerator.save()
            "experiment_id":        experiment_id,
            "generated_at":         _now(),
            "sections": {
                "executive_summary":     executive_summary,
                "protocol_details":      protocol_details,
                "standard_metrics":      standard_metrics,
                "attack_timeline":       attack_timeline,
                "explanation":           explanation,
                "benchmark_comparison":  benchmark_comparison,
                "recommendation":        recommendation,
                "future_improvements":   future_improvements,
            },
        }

        if fmt == "csv":
            return ReportGenerator._to_csv(report_dict)
        return report_dict

    @staticmethod
    def save(experiment_id: str) -> dict:
        """Generate and persist Report entity to storage."""
        import uuid
        from experiments.storage import Report

        report_dict = ReportGenerator.generate(experiment_id, fmt="json")
        report_id   = str(uuid.uuid4())
        report_dict["report_id"] = report_id

        report = Report(
            report_id=report_id,
            experiment_id=experiment_id,
            sections=report_dict["sections"],
            generated_at=report_dict["generated_at"],
        )
        ExperimentStorage.save_report(report)
        return report_dict

    # ── Helpers ───────────────────────────────────────────────────────────────

    @staticmethod
    def _threat_level(score: float) -> str:
        if score >= 85:   return "LOW"
        if score >= 60:   return "ELEVATED"
        if score >= 35:   return "HIGH"
        return "CRITICAL"

    @staticmethod
    def _suggest_improvements(metrics: dict, spec: dict, aborted: bool) -> list[dict]:
        suggestions = []

        if aborted:
            suggestions.append({
                "priority": "HIGH",
                "area":     "Security",
                "suggestion": (
                    f"Channel was compromised. Consider switching to "
                    f"Six-State Protocol for improved eavesdropping sensitivity, "
                    f"or E91 for entanglement-based detection (Bell inequality test)."
                ),
            })

        qber = metrics.get("qber", 0.0)
        if qber > 0.05 and not aborted:
            suggestions.append({
                "priority": "MEDIUM",
                "area":     "Channel Quality",
                "suggestion": (
                    f"QBER of {qber:.1%} indicates elevated channel noise. "
                    f"Consider physical layer improvements or switching to "
                    f"Six-State Protocol which tolerates up to 16.7% QBER."
                ),
            })

        key_rate = metrics.get("key_generation_rate", 0.5)
        if key_rate < 0.3:
            suggestions.append({
                "priority": "LOW",
                "area":     "Key Efficiency",
                "suggestion": (
                    f"Key generation rate of {key_rate:.1%} is below optimal. "
                    f"Consider B92 for higher raw key efficiency on clean channels, "
                    f"or increase key_length to amortise the fixed discard overhead."
                ),
            })

        if metrics.get("communication_overhead", 1.0) > 1.5:
            suggestions.append({
                "priority": "LOW",
                "area":     "Communication Cost",
                "suggestion": (
                    "High classical communication overhead detected. "
                    "B92 reduces classical post-processing by using fewer basis states."
                ),
            })

        if not suggestions:
            suggestions.append({
                "priority": "INFO",
                "area":     "General",
                "suggestion": "Protocol executed optimally. No immediate improvements required.",
            })

        return suggestions

    @staticmethod
    def _to_csv(report: dict) -> bytes:
        """Flatten the standard_metrics section to CSV."""
        metrics = report.get("sections", {}).get("standard_metrics", {})
        buf = io.StringIO()
        if metrics:
            writer = csv.DictWriter(buf, fieldnames=list(metrics.keys()))
            writer.writeheader()
            writer.writerow(metrics)
        return buf.getvalue().encode("utf-8")
