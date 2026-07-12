"""
Experiment Replay Engine — Phase 8 of the Protocol Execution Framework.

Re-emits a stored experiment's state_log via Socket.IO at configurable speed.
The frontend's existing animation loop is driven by these re-emitted events
identically to a live execution — exactly like Wireshark capture replay.
"""
from __future__ import annotations

import time
from typing import TYPE_CHECKING

from experiments.storage import ExperimentStorage

if TYPE_CHECKING:
    pass


class ExperimentReplayer:
    """
    Replays a stored experiment by re-emitting its state_log
    as Socket.IO events at the configured playback speed.
    """

    @staticmethod
    def replay(
        experiment_id: str,
        socketio,
        speed: float = 1.0,
        room: str | None = None,
    ) -> None:
        """
        Re-emit all state transitions from a stored experiment.

        Args:
            experiment_id: The experiment to replay.
            socketio:      The Flask-SocketIO instance.
            speed:         Playback multiplier (1.0 = real-time, 2.0 = 2× faster).
            room:          Optional Socket.IO room to emit to.
        """
        execution = ExperimentStorage.load_execution(experiment_id)
        result    = ExperimentStorage.load_result(experiment_id)
        meta      = ExperimentStorage.load_experiment(experiment_id)

        if not execution or not result:
            raise ValueError(f"Experiment '{experiment_id}' has not been executed yet.")

        state_log = execution["state_log"]

        # Emit replay:start event
        emit_kwargs = {"room": room} if room else {}
        socketio.emit("replay:start", {
            "experiment_id": experiment_id,
            "protocol_id":   meta["protocol_id"],
            "total_states":  len(state_log),
            "speed":         speed,
        }, **emit_kwargs)

        for i, entry in enumerate(state_log):
            # Re-emit state transition
            socketio.emit("protocol:state", {
                "experiment_id": experiment_id,
                "state":         entry["state"],
                "entered_at":    entry["entered_at"],
                "duration_ms":   entry.get("duration_ms", 0),
                "notes":         entry.get("notes", ""),
                "step_index":    i,
                "total_steps":   len(state_log),
                "is_replay":     True,
            }, **emit_kwargs)

            # Pause between states (scaled by speed)
            delay = (entry.get("duration_ms", 300) / 1000) / speed
            delay = max(0.1, min(delay, 2.0))   # clamp: 100ms – 2s
            time.sleep(delay)

        # Emit final metrics + explanation at end of replay
        socketio.emit("protocol:metrics", {
            "experiment_id": experiment_id,
            "metrics":       result["metrics"],
            "is_replay":     True,
        }, **emit_kwargs)

        socketio.emit("protocol:analysis", {
            "experiment_id": experiment_id,
            "analytics":     result["analytics"],
            "explanation":   result["explanation"],
            "is_replay":     True,
        }, **emit_kwargs)

        socketio.emit("replay:complete", {
            "experiment_id": experiment_id,
            "aborted":       execution["aborted"],
        }, **emit_kwargs)

        print(f"[REPLAY] Experiment {experiment_id[:8]} replayed ({len(state_log)} states, {speed}× speed)")
