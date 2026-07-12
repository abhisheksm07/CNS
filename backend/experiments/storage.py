"""
Experiment Storage — Phase 8 of the Protocol Execution Framework.

JSON-backed file store. Each experiment is a directory:
  experiments/data/{experiment_id}/
    meta.json       → Experiment entity
    execution.json  → Execution entity
    result.json     → Result entity
    report.json     → Report entity (generated on demand)
"""
from __future__ import annotations

import json
import uuid
from dataclasses import dataclass, asdict, field
from datetime import datetime, UTC
from pathlib import Path

_DATA_DIR = Path(__file__).resolve().parent / "data"
_DATA_DIR.mkdir(parents=True, exist_ok=True)


def _now() -> str:
    return datetime.now(UTC).isoformat(timespec="milliseconds")


# ── The 4 Entities ────────────────────────────────────────────────────────────

@dataclass
class Experiment:
    """Intent — what you want to run. Created before execution."""
    experiment_id: str
    name:          str
    protocol_id:   str
    scenario_id:   str
    config:        dict              # ExecutionConfig serialized
    created_at:    str
    tags:          list[str] = field(default_factory=list)
    status:        str = "pending"  # "pending" | "running" | "completed" | "aborted"

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class Execution:
    """One run of the protocol — timestamps + state log."""
    execution_id:  str
    experiment_id: str
    started_at:    str
    completed_at:  str
    state_log:     list[dict]   # [{state, entered_at, duration_ms, notes}]
    aborted:       bool
    duration_ms:   float

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class Result:
    """Raw output from one execution."""
    result_id:     str
    execution_id:  str
    experiment_id: str
    metrics:       dict          # ProtocolMetrics.to_dict()
    transmission:  dict          # AES crypto output
    quantum_state: dict          # protocol-specific raw state subset
    analytics:     dict          # QDAE output
    explanation:   dict          # per-round decisions
    created_at:    str

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class Report:
    """Generated analysis — created from a Result on demand."""
    report_id:     str
    experiment_id: str
    sections:      dict   # 8-section structure
    generated_at:  str

    def to_dict(self) -> dict:
        return asdict(self)


# ── Storage Layer ─────────────────────────────────────────────────────────────

class ExperimentStorage:
    """
    Thin JSON-backed persistence layer.
    Each experiment_id gets its own subdirectory.
    """

    @staticmethod
    def _exp_dir(experiment_id: str) -> Path:
        d = _DATA_DIR / experiment_id
        d.mkdir(parents=True, exist_ok=True)
        return d

    @staticmethod
    def save_experiment(exp: Experiment) -> None:
        path = ExperimentStorage._exp_dir(exp.experiment_id) / "meta.json"
        path.write_text(json.dumps(exp.to_dict(), indent=2), encoding="utf-8")

    @staticmethod
    def save_execution(exe: Execution) -> None:
        path = ExperimentStorage._exp_dir(exe.experiment_id) / "execution.json"
        path.write_text(json.dumps(exe.to_dict(), indent=2), encoding="utf-8")

    @staticmethod
    def save_result(res: Result) -> None:
        path = ExperimentStorage._exp_dir(res.experiment_id) / "result.json"
        path.write_text(json.dumps(res.to_dict(), indent=2), encoding="utf-8")

    @staticmethod
    def save_report(rep: Report) -> None:
        path = ExperimentStorage._exp_dir(rep.experiment_id) / "report.json"
        path.write_text(json.dumps(rep.to_dict(), indent=2), encoding="utf-8")

    @staticmethod
    def load_experiment(experiment_id: str) -> dict:
        path = ExperimentStorage._exp_dir(experiment_id) / "meta.json"
        if not path.exists():
            raise FileNotFoundError(f"Experiment '{experiment_id}' not found.")
        return json.loads(path.read_text(encoding="utf-8"))

    @staticmethod
    def load_execution(experiment_id: str) -> dict | None:
        path = ExperimentStorage._exp_dir(experiment_id) / "execution.json"
        return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None

    @staticmethod
    def load_result(experiment_id: str) -> dict | None:
        path = ExperimentStorage._exp_dir(experiment_id) / "result.json"
        return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None

    @staticmethod
    def load_report(experiment_id: str) -> dict | None:
        path = ExperimentStorage._exp_dir(experiment_id) / "report.json"
        return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None

    @staticmethod
    def list_all() -> list[dict]:
        """Return all experiment metadata dicts, sorted newest first."""
        experiments = []
        for d in sorted(_DATA_DIR.iterdir(), reverse=True):
            meta_path = d / "meta.json"
            if d.is_dir() and meta_path.exists():
                experiments.append(json.loads(meta_path.read_text(encoding="utf-8")))
        return experiments

    @staticmethod
    def update_status(experiment_id: str, status: str) -> None:
        meta = ExperimentStorage.load_experiment(experiment_id)
        meta["status"] = status
        path = ExperimentStorage._exp_dir(experiment_id) / "meta.json"
        path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    @staticmethod
    def delete(experiment_id: str) -> None:
        import shutil
        d = _DATA_DIR / experiment_id
        if d.exists():
            shutil.rmtree(d)
