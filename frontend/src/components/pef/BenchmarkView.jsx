import React, { useEffect, useState } from "react";
import { Play, BarChart2, Shield, Zap, Info, Award, HelpCircle, CheckCircle2 } from "lucide-react";

export default function BenchmarkView({ apiBase, socket }) {
  const [scenarios, setScenarios] = useState([]);
  const [selectedScenario, setSelectedScenario] = useState("");
  const [selectedProtocols, setSelectedProtocols] = useState(["bb84", "b92", "e91", "sixstate"]);
  const [runs, setRuns] = useState(5);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);

  useEffect(() => {
    fetch(`${apiBase}/api/benchmark/scenarios`)
      .then((r) => r.json())
      .then((data) => {
        setScenarios(data);
        if (data.length > 0) setSelectedScenario(data[0].scenario_id);
      })
      .catch((err) => console.error("Failed to load scenarios:", err));
  }, [apiBase]);

  useEffect(() => {
    if (!socket) return;

    socket.on("benchmark:complete", (data) => {
      setReport(data);
      setLoading(false);
    });

    return () => {
      socket.off("benchmark:complete");
    };
  }, [socket]);

  const handleRun = async () => {
    setLoading(true);
    setReport(null);
    try {
      await fetch(`${apiBase}/api/benchmark`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario_id: selectedScenario,
          protocol_ids: selectedProtocols,
          runs: parseInt(runs),
        }),
      });
    } catch (err) {
      console.error("Failed to run benchmark:", err);
      setLoading(false);
    }
  };

  const toggleProtocol = (pid) => {
    setSelectedProtocols((prev) => {
      if (prev.includes(pid)) {
        if (prev.length === 1) return prev; // must select at least one
        return prev.filter((p) => p !== pid);
      }
      return [...prev, pid];
    });
  };

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-120px)] text-xs">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Unified Benchmarking Suite</h2>
        <p className="text-sm text-slate-400">
          Run standard experimental scenarios across multiple protocols under identical conditions.
        </p>
      </div>

      {/* Input panel */}
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Preset Selector */}
          <div>
            <label className="block text-slate-400 mb-1.5 uppercase font-bold">Benchmark Scenario</label>
            <select
              value={selectedScenario}
              onChange={(e) => setSelectedScenario(e.target.value)}
              className="w-full rounded border border-white/15 bg-[#080d1f] p-2.5 text-white outline-none text-xs"
            >
              {scenarios.map((s) => (
                <option key={s.scenario_id} value={s.scenario_id}>
                  {s.name}
                </option>
              ))}
            </select>
            {selectedScenario && (
              <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                {scenarios.find((s) => s.scenario_id === selectedScenario)?.description}
              </p>
            )}
          </div>

          {/* Protocols selection */}
          <div>
            <label className="block text-slate-400 mb-1.5 uppercase font-bold">Include Modules</label>
            <div className="space-y-2 mt-1">
              {["bb84", "b92", "e91", "sixstate"].map((pid) => (
                <label key={pid} className="flex items-center gap-2 text-white cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={selectedProtocols.includes(pid)}
                    onChange={() => toggleProtocol(pid)}
                    className="accent-cyanline"
                  />
                  <span className="uppercase font-mono">{pid}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Runs configuration */}
          <div className="space-y-4">
            <div>
              <label className="flex justify-between text-slate-400 mb-1.5 uppercase font-bold">
                <span>Iterations per Protocol</span>
                <span className="text-cyanline font-mono">{runs} runs</span>
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={runs}
                onChange={(e) => setRuns(e.target.value)}
                className="w-full accent-cyanline cursor-ew-resize bg-white/5"
              />
            </div>

            <button
              onClick={handleRun}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded bg-cyanline py-3 font-bold text-slate-950 shadow-neon hover:scale-[1.01] transition-transform disabled:opacity-50 text-xs"
            >
              <Play className="h-4 w-4" /> {loading ? "Benchmarking..." : "Launch Comparative Run"}
            </button>
          </div>
        </div>
      </div>

      {/* Loading animation */}
      {loading && (
        <div className="rounded-xl border border-cyanline/20 bg-cyanline/5 p-8 text-center space-y-4">
          <div className="relative mx-auto h-12 w-12 flex items-center justify-center">
            <div className="absolute inset-0 animate-ping rounded-full bg-cyanline/25" />
            <Zap className="h-6 w-6 text-cyanline animate-pulse" />
          </div>
          <div>
            <h4 className="font-bold text-white uppercase tracking-wider">Iterating Quantum Key Generation</h4>
            <p className="text-slate-400 mt-1">Averaging protocol telemetry across {runs} consecutive runs...</p>
          </div>
        </div>
      )}

      {/* Benchmark Report */}
      {report && (
        <div className="space-y-6 animate-fadeIn">
          {/* Winner Card */}
          <div className="rounded-xl border border-cyanline/20 bg-cyanline/5 p-6 flex gap-4 items-center">
            <div className="rounded-full bg-cyanline/15 border border-cyanline/30 p-3 shrink-0">
              <Award className="h-6 w-6 text-cyanline" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-cyanline">
                Benchmark Winner
              </span>
              <h3 className="font-display text-base font-bold text-white mt-0.5">
                Protocol Champion: {report.winner.toUpperCase()}
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{report.winner_reason}</p>
            </div>
          </div>

          {/* Results Table */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-white mb-4">
              Quantitative Performance Matrix
            </h3>
            <div className="overflow-x-auto rounded-lg border border-white/5">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03] text-slate-400 font-bold">
                    <th className="p-3">Protocol</th>
                    <th className="p-3 text-center">Avg QBER</th>
                    <th className="p-3 text-center">Key Efficiency</th>
                    <th className="p-3 text-center">Security Score</th>
                    <th className="p-3 text-center">Avg Time (ms)</th>
                    <th className="p-3 text-center">Detection Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {report.results.map((res) => (
                    <tr key={res.protocol_id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="p-3 font-semibold text-white uppercase font-mono">{res.protocol_id}</td>
                      <td className="p-3 text-center font-mono">{(res.avg_qber * 100).toFixed(1)}%</td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <span className="w-8 text-right font-mono">{(res.avg_key_efficiency * 100).toFixed(0)}%</span>
                          <div className="h-1.5 w-16 bg-white/5 rounded-full overflow-hidden shrink-0">
                            <div className="h-full bg-violetline" style={{ width: `${res.avg_key_efficiency * 100}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <span className="w-8 text-right font-mono font-bold text-white">{res.avg_security_score.toFixed(0)}</span>
                          <div className="h-1.5 w-16 bg-white/5 rounded-full overflow-hidden shrink-0">
                            <div className="h-full bg-cyanline" style={{ width: `${res.avg_security_score}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center font-mono">{res.avg_execution_time_ms.toFixed(1)} ms</td>
                      <td className="p-3 text-center">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          res.attack_detection_rate > 0.8
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : res.attack_detection_rate > 0.4
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            : "bg-white/5 text-slate-500"
                        }`}>
                          {(res.attack_detection_rate * 100).toFixed(0)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
