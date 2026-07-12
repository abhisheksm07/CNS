import React, { useEffect, useState } from "react";
import { Zap, Beaker, RotateCcw, Download, Eye, Trash2, CheckCircle, AlertTriangle, Layers, Plus, List } from "lucide-react";

export default function ExperimentLab({ apiBase, onReplayExperiment, onViewReport }) {
  const [protocols, setProtocols] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [compareResult, setCompareResult] = useState(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [name, setName] = useState("Exp-Alpha");
  const [selectedProtocol, setSelectedProtocol] = useState("bb84");
  const [selectedScenario, setSelectedScenario] = useState("clean");
  const [noiseLevel, setNoiseLevel] = useState(0.0);
  const [attack, setAttack] = useState("none");
  const [keyLength, setKeyLength] = useState(48);
  const [message, setMessage] = useState("Vault unlock passcode seed alpha.");

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchData();
  }, [apiBase]);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      fetch(`${apiBase}/api/protocols`).then((r) => r.json()),
      fetch(`${apiBase}/api/benchmark/scenarios`).then((r) => r.json()),
      fetch(`${apiBase}/api/experiments`).then((r) => r.json()),
    ])
      .then(([protoList, scenarioList, expHistory]) => {
        setProtocols(protoList);
        setScenarios(scenarioList);
        setHistory(expHistory);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load lab data:", err);
        setLoading(false);
      });
  };

  // Pre-populate fields based on scenario
  const handleScenarioChange = (scenarioId) => {
    setSelectedScenario(scenarioId);
    if (scenarioId === "custom") return;

    const scen = scenarios.find((s) => s.scenario_id === scenarioId);
    if (scen) {
      setNoiseLevel(scen.noise_level);
      setAttack(scen.attack);
    }
  };

  const handleRun = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(`${apiBase}/api/experiments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          protocol_id: selectedProtocol,
          scenario_id: selectedScenario,
          message,
          attack,
          noise_level: parseFloat(noiseLevel),
          key_length: parseInt(keyLength),
        }),
      });
      const result = await response.json();
      fetchData(); // Reload history
      setName(`Exp-${Math.random().toString(36).substring(7).toUpperCase()}`);
    } catch (err) {
      console.error("Failed to execute experiment:", err);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this experiment?")) return;
    try {
      await fetch(`${apiBase}/api/experiments/${id}`, { method: "DELETE" });
      setHistory((prev) => prev.filter((h) => h.experiment_id !== id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCompare = async () => {
    if (selectedIds.size < 2) return;
    try {
      const response = await fetch(`${apiBase}/api/experiments/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ experiment_ids: Array.from(selectedIds) }),
      });
      const data = await response.json();
      setCompareResult(data);
    } catch (err) {
      console.error("Comparison failed:", err);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-cyanline border-t-transparent"></div>
        <span className="ml-3 text-sm text-slate-400">Initializing Lab Workbench...</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-3 max-h-[calc(100vh-120px)] overflow-y-auto">
      
      {/* Col 1: Experiment Builder */}
      <div className="lg:col-span-1 space-y-6">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <Beaker className="h-4 w-4 text-cyanline" />
            <h3 className="font-display text-sm font-bold uppercase tracking-widest text-white">
              Experiment Builder
            </h3>
          </div>

          <form onSubmit={handleRun} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1.5 uppercase font-semibold">Experiment Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded border border-white/15 bg-black/40 p-2.5 text-white outline-none focus:border-cyanline"
                required
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 uppercase font-semibold">Protocol Module</label>
              <select
                value={selectedProtocol}
                onChange={(e) => setSelectedProtocol(e.target.value)}
                className="w-full rounded border border-white/15 bg-[#080d1f] p-2.5 text-white outline-none"
              >
                {protocols.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 uppercase font-semibold">Scenario Preset</label>
              <select
                value={selectedScenario}
                onChange={(e) => handleScenarioChange(e.target.value)}
                className="w-full rounded border border-white/15 bg-[#080d1f] p-2.5 text-white outline-none"
              >
                {scenarios.map((s) => (
                  <option key={s.scenario_id} value={s.scenario_id}>{s.name}</option>
                ))}
                <option value="custom">Custom Configuration</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1.5 uppercase font-semibold">Attack</label>
                <select
                  value={attack}
                  onChange={(e) => {
                    setAttack(e.target.value);
                    setSelectedScenario("custom");
                  }}
                  className="w-full rounded border border-white/15 bg-[#080d1f] p-2.5 text-white outline-none"
                >
                  <option value="none">None</option>
                  <option value="eavesdrop">Eavesdropping</option>
                  <option value="quantum-noise">Quantum Noise</option>
                  <option value="crc-tamper">CRC Tamper</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5 uppercase font-semibold">Key Length</label>
                <select
                  value={keyLength}
                  onChange={(e) => setKeyLength(e.target.value)}
                  className="w-full rounded border border-white/15 bg-[#080d1f] p-2.5 text-white outline-none"
                >
                  <option value="16">16 bits</option>
                  <option value="32">32 bits</option>
                  <option value="48">48 bits</option>
                  <option value="64">64 bits</option>
                  <option value="128">128 bits</option>
                </select>
              </div>
            </div>

            <div>
              <label className="flex justify-between text-slate-400 mb-1.5 uppercase font-semibold">
                <span>Environmental Noise</span>
                <span className="text-cyanline font-mono">{(noiseLevel * 100).toFixed(0)}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={noiseLevel}
                onChange={(e) => {
                  setNoiseLevel(e.target.value);
                  setSelectedScenario("custom");
                }}
                className="w-full accent-cyanline cursor-ew-resize bg-white/5"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 uppercase font-semibold">Classical Payload</label>
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded border border-white/15 bg-black/40 p-2.5 text-white outline-none focus:border-cyanline"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded bg-cyanline py-3 font-bold text-slate-950 shadow-neon hover:scale-[1.01] transition-transform disabled:opacity-50"
            >
              <Zap className="h-4 w-4" /> {busy ? "Executing..." : "Execute Experiment"}
            </button>
          </form>
        </div>
      </div>

      {/* Col 2 & 3: Experiment History */}
      <div className="lg:col-span-2 space-y-6">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center gap-2">
              <List className="h-4 w-4 text-cyanline" />
              <h3 className="font-display text-sm font-bold uppercase tracking-widest text-white">
                Experiment Repository
              </h3>
            </div>

            {selectedIds.size >= 2 && (
              <button
                onClick={handleCompare}
                className="rounded border border-cyanline/35 bg-cyanline/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-cyanline hover:bg-cyanline hover:text-slate-950 transition-all"
              >
                Compare Selected ({selectedIds.size})
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-lg border border-white/5 max-h-[350px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03] text-slate-400">
                  <th className="p-3 w-8"></th>
                  <th className="p-3">Experiment</th>
                  <th className="p-3">Protocol</th>
                  <th className="p-3">Scenario</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-500 italic">
                      No experiments stored. Create and run one to begin.
                    </td>
                  </tr>
                ) : (
                  history.map((exp) => (
                    <tr key={exp.experiment_id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(exp.experiment_id)}
                          onChange={() => toggleSelect(exp.experiment_id)}
                          className="accent-cyanline"
                        />
                      </td>
                      <td className="p-3">
                        <div>
                          <p className="font-semibold text-white">{exp.name}</p>
                          <p className="text-[9px] text-slate-500 font-mono mt-0.5">
                            {new Date(exp.created_at).toLocaleString()}
                          </p>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-mono text-slate-300">
                          {exp.protocol_id.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-3 text-slate-400 capitalize">{exp.scenario_id}</td>
                      <td className="p-3">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                            exp.status === "completed"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : exp.status === "aborted"
                              ? "bg-danger/10 text-danger border border-danger/20"
                              : "bg-white/5 text-slate-400"
                          }`}
                        >
                          {exp.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5">
                        <button
                          onClick={() => onViewReport(exp.experiment_id)}
                          className="rounded border border-white/10 p-1 text-slate-400 hover:text-cyanline transition-colors"
                          title="View Report"
                        >
                          <Beaker className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onReplayExperiment(exp.experiment_id)}
                          className="rounded border border-white/10 p-1 text-slate-400 hover:text-cyanline transition-colors"
                          title="Replay Execution"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <a
                          href={`${apiBase}/api/experiments/${exp.experiment_id}/export?fmt=json`}
                          className="inline-block rounded border border-white/10 p-1 text-slate-400 hover:text-cyanline transition-colors"
                          title="Export JSON"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          onClick={() => handleDelete(exp.experiment_id)}
                          className="rounded border border-white/10 p-1 text-slate-400 hover:text-danger transition-colors"
                          title="Delete Experiment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Comparative Results Area */}
          {compareResult && (
            <div className="rounded-xl border border-white/5 bg-black/40 p-5 mt-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                <Layers className="h-4 w-4 text-cyanline" />
                <h4 className="font-display text-xs font-bold uppercase tracking-widest text-white">
                  Comparative Analysis Report
                </h4>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4 text-center">
                <div className="rounded border border-white/5 bg-white/[0.01] p-3">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Best Security Score</span>
                  <span className="font-display text-sm font-bold text-white uppercase mt-1 inline-block">
                    {history.find((h) => h.experiment_id === compareResult.best_security)?.name || "N/A"}
                  </span>
                </div>
                <div className="rounded border border-white/5 bg-white/[0.01] p-3">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Lowest QBER</span>
                  <span className="font-display text-sm font-bold text-cyanline uppercase mt-1 inline-block">
                    {history.find((h) => h.experiment_id === compareResult.best_qber)?.name || "N/A"}
                  </span>
                </div>
                <div className="rounded border border-white/5 bg-white/[0.01] p-3">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Highest Key Rate</span>
                  <span className="font-display text-sm font-bold text-violetline uppercase mt-1 inline-block">
                    {history.find((h) => h.experiment_id === compareResult.best_key_rate)?.name || "N/A"}
                  </span>
                </div>
                <div className="rounded border border-white/5 bg-white/[0.01] p-3">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Fastest Execution</span>
                  <span className="font-display text-sm font-bold text-white uppercase mt-1 inline-block">
                    {history.find((h) => h.experiment_id === compareResult.best_speed)?.name || "N/A"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
