"""
Experiment Manager — Phase 8 of the Protocol Execution Framework.

Orchestrates the full experiment lifecycle:
  Create → Execute → Store → Replay → Compare → Export

The four separate entities (Experiment, Execution, Result, Report) are
created independently, allowing experiments to be defined without being
run, and reports to be regenerated without re-executing.
"""
from __future__ import annotations

import csv
import io
import json
import uuid
from datetime import datetime, UTC
from typing import Any

from execution.engine import ExecutionEngine, ExecutionConfig, ExecutionResult
from experiments.storage import (
    ExperimentStorage,
    Experiment, Execution, Result, Report,
)


def _now() -> str:
    return datetime.now(UTC).isoformat(timespec="milliseconds")


class ExperimentManager:
    """
    High-level facade for the experiment lifecycle.
    All persistence is delegated to ExperimentStorage.
    """

    # ── Create ────────────────────────────────────────────────────────────────

    @staticmethod
    def create(
        name: str,
        protocol_id: str,
        scenario_id: str,
        config: dict,
        tags: list[str] | None = None,
    ) -> Experiment:
        """
        Create an Experiment entity (intent only — does NOT execute).
        Returns the persisted Experiment.
        """
        experiment_id = str(uuid.uuid4())
        exp = Experiment(
            experiment_id=experiment_id,
            name=name,
            protocol_id=protocol_id,
            scenario_id=scenario_id,
            config=config,
            created_at=_now(),
            tags=tags or [],
            status="pending",
        )
        ExperimentStorage.save_experiment(exp)
        print(f"[EXPERIMENT] Created: {name} ({experiment_id[:8]}) — protocol: {protocol_id}")
        return exp

    # ── Execute ───────────────────────────────────────────────────────────────

    @staticmethod
    def execute(experiment_id: str) -> tuple[Execution, Result]:
        """
        Load an Experiment, run the ExecutionEngine, persist Execution + Result.
        Returns (Execution, Result).
        """
        meta = ExperimentStorage.load_experiment(experiment_id)
        ExperimentStorage.update_status(experiment_id, "running")

        cfg_dict = meta["config"]
        config = ExecutionConfig(
            protocol_id=meta["protocol_id"],
            message=cfg_dict.get("message", "Experiment payload."),
            attack=cfg_dict.get("attack", "none"),
            noise_level=float(cfg_dict.get("noise_level", 0.0)),
            key_length=int(cfg_dict.get("key_length", 48)),
            scenario_id=meta["scenario_id"],
            experiment_id=experiment_id,
        )

        engine_result: ExecutionResult = ExecutionEngine.run(config)

        # Build Execution entity
        execution = Execution(
            execution_id=engine_result.execution_id,
            experiment_id=experiment_id,
            started_at=engine_result.started_at,
            completed_at=engine_result.completed_at,
            state_log=engine_result.state_log,
            aborted=engine_result.aborted,
            duration_ms=engine_result.duration_ms,
        )

        # Build Result entity — store safe subset of quantum state
        quantum_state = {
            "qber":           engine_result.metrics.get("qber", 0),
            "basis_match_rate": engine_result.metrics.get("basis_match_rate", 0),
            "attack_detected": engine_result.metrics.get("attack_detected", False),
        }
        result = Result(
            result_id=str(uuid.uuid4()),
            execution_id=engine_result.execution_id,
            experiment_id=experiment_id,
            metrics=engine_result.metrics,
            transmission=engine_result.transmission,
            quantum_state=quantum_state,
            analytics=engine_result.analytics,
            explanation=engine_result.explanation,
            created_at=_now(),
        )

        ExperimentStorage.save_execution(execution)
        ExperimentStorage.save_result(result)
        ExperimentStorage.update_status(
            experiment_id, "aborted" if engine_result.aborted else "completed"
        )

        print(
            f"[EXPERIMENT] Executed: {experiment_id[:8]} "
            f"— {meta['protocol_id'].upper()} "
            f"| QBER: {engine_result.metrics.get('qber', 0):.1%} "
            f"| {'ABORTED' if engine_result.aborted else 'SECURE'}"
        )
        return execution, result

    # ── Create + Execute (convenience) ───────────────────────────────────────

    @staticmethod
    def create_and_execute(
        name: str,
        protocol_id: str,
        scenario_id: str,
        config: dict,
        tags: list[str] | None = None,
    ) -> tuple[Experiment, Execution, Result]:
        """Create an experiment and immediately execute it."""
        exp = ExperimentManager.create(name, protocol_id, scenario_id, config, tags)
        exe, res = ExperimentManager.execute(exp.experiment_id)
        return exp, exe, res

    # ── Read ──────────────────────────────────────────────────────────────────

    @staticmethod
    def get(experiment_id: str) -> dict:
        """Return all 4 entities for an experiment (what's available)."""
        return {
            "experiment": ExperimentStorage.load_experiment(experiment_id),
            "execution":  ExperimentStorage.load_execution(experiment_id),
            "result":     ExperimentStorage.load_result(experiment_id),
            "report":     ExperimentStorage.load_report(experiment_id),
        }

    @staticmethod
    def list_all() -> list[dict]:
        return ExperimentStorage.list_all()

    # ── Compare ───────────────────────────────────────────────────────────────

    @staticmethod
    def compare(experiment_ids: list[str]) -> dict:
        """
        Load Results for N experiments and compute differential metrics.
        Returns a side-by-side comparison dict.
        """
        comparison = []
        for eid in experiment_ids:
            meta   = ExperimentStorage.load_experiment(eid)
            result = ExperimentStorage.load_result(eid)
            if not result:
                continue
            comparison.append({
                "experiment_id": eid,
                "name":          meta.get("name", eid[:8]),
                "protocol_id":   meta.get("protocol_id"),
                "scenario_id":   meta.get("scenario_id"),
                "status":        meta.get("status"),
                "metrics":       result["metrics"],
                "aborted":       ExperimentStorage.load_execution(eid).get("aborted", False)
                                 if ExperimentStorage.load_execution(eid) else None,
            })

        if not comparison:
            return {"error": "No executed experiments found in the provided IDs."}

        # Differential: find best in each metric
        def best(key: str, lower_is_better: bool = False) -> str:
            vals = [(c["experiment_id"], c["metrics"].get(key, 0)) for c in comparison]
            return min(vals, key=lambda x: x[1])[0] if lower_is_better \
                   else max(vals, key=lambda x: x[1])[0]

        return {
            "experiments":    comparison,
            "best_security":  best("security_score"),
            "best_qber":      best("qber", lower_is_better=True),
            "best_key_rate":  best("key_generation_rate"),
            "best_speed":     best("execution_time_ms", lower_is_better=True),
        }

    # ── Export ────────────────────────────────────────────────────────────────

    @staticmethod
    def export(experiment_id: str, fmt: str = "json") -> bytes:
        """
        Serialize the full experiment (all 4 entities) as JSON or CSV.
        """
        data = ExperimentManager.get(experiment_id)

        if fmt == "json":
            return json.dumps(data, indent=2).encode("utf-8")

        elif fmt == "csv":
            result = data.get("result")
            if not result:
                return b"No result available for this experiment."
            metrics = result.get("metrics", {})
            buf = io.StringIO()
            writer = csv.DictWriter(buf, fieldnames=list(metrics.keys()))
            writer.writeheader()
            writer.writerow(metrics)
            return buf.getvalue().encode("utf-8")

        return json.dumps({"error": f"Unknown format '{fmt}'"}).encode("utf-8")

    # ── Delete ────────────────────────────────────────────────────────────────

    @staticmethod
    def delete(experiment_id: str) -> None:
        ExperimentStorage.delete(experiment_id)
        print(f"[EXPERIMENT] Deleted: {experiment_id[:8]}")
