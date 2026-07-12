import React, { useEffect, useState } from "react";
import { Shield, HelpCircle, AlertCircle, Info, Layers, Cpu, Award } from "lucide-react";

export default function ProtocolExplorer({ apiBase, onSelectProtocol }) {
  const [protocols, setProtocols] = useState([]);
  const [compareData, setCompareData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      fetch(`${apiBase}/api/protocols`).then((r) => r.json()),
      fetch(`${apiBase}/api/protocols/compare`).then((r) => r.json()),
    ])
      .then(([protoList, compTable]) => {
        setProtocols(protoList);
        setCompareData(compTable);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load protocols:", err);
        setError("Could not retrieve protocol modules from backend.");
        setLoading(false);
      });
  }, [apiBase]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-cyanline border-t-transparent"></div>
        <span className="ml-3 text-sm text-slate-400">Loading Protocol Specifications...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-center">
        <AlertCircle className="mx-auto mb-2 h-8 w-8 text-danger" />
        <p className="text-sm font-bold text-white">{error}</p>
        <p className="mt-1 text-xs text-slate-400">Ensure the backend server is running and accessible.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6 overflow-y-auto max-h-[calc(100vh-120px)]">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Quantum-Inspired Protocol Explorer</h2>
        <p className="text-sm text-slate-400">
          Review specifications, advantages, and security models of registered protocol execution modules.
        </p>
      </div>

      {/* Grid of Protocol Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {protocols.map((proto) => (
          <div
            key={proto.id}
            className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-6 transition-all hover:border-cyanline/50 hover:bg-white/[0.04]"
          >
            {/* Ambient background glow */}
            <div className="absolute -right-12 -top-12 h-24 w-24 rounded-full bg-cyanline/10 blur-xl transition-all group-hover:bg-cyanline/20" />

            <div>
              <div className="flex items-start justify-between border-b border-white/5 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-cyanline">
                    {proto.year} • {proto.inventors.join(", ")}
                  </span>
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-cyanline transition-colors">
                    {proto.name}
                  </h3>
                </div>
                <span className="rounded bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-slate-300">
                  {proto.security_model}
                </span>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-300">
                {proto.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4">
                {/* Advantages */}
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Advantages
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-[11px] text-slate-400">
                    {proto.advantages.slice(0, 3).map((adv, idx) => (
                      <li key={idx} className="flex items-start gap-1">
                        <span className="text-emerald-400">•</span>
                        <span>{adv}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Limitations */}
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-danger">
                    Limitations
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-[11px] text-slate-400">
                    {proto.limitations.slice(0, 3).map((lim, idx) => (
                      <li key={idx} className="flex items-start gap-1">
                        <span className="text-danger">•</span>
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Tag section */}
              <div className="mt-6 flex flex-wrap gap-1.5">
                {proto.best_for.map((tag, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-cyanline/5 border border-cyanline/25 px-2.5 py-0.5 text-[9px] font-medium text-cyanline"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={() => onSelectProtocol(proto.id)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-md border border-cyanline/30 bg-cyanline/5 py-2 text-xs font-semibold text-cyanline transition-all hover:bg-cyanline hover:text-slate-950"
            >
              <Cpu className="h-3.5 w-3.5" /> Initialize Experiment Builder
            </button>
          </div>
        ))}
      </div>

      {/* Security Properties Matrix */}
      {compareData && (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <div className="mb-4 flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyanline" />
            <h3 className="font-display text-sm font-bold uppercase tracking-widest text-white">
              Qualitative Comparison Matrix
            </h3>
          </div>
          <div className="overflow-x-auto rounded-lg border border-white/5">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03]">
                  <th className="p-3 text-slate-400">Protocol</th>
                  <th className="p-3 text-slate-400">Passive Resistance</th>
                  <th className="p-3 text-slate-400">Noise Tolerance</th>
                  <th className="p-3 text-slate-400">Basis Complexity</th>
                  <th className="p-3 text-slate-400">Key Efficiency</th>
                  <th className="p-3 text-slate-400">Educational Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {Object.entries(compareData).map(([id, props]) => (
                  <tr key={id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="p-3 font-semibold text-white">{props.name}</td>
                    <td className="p-3">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          props.passive_attack_resistance === "High"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {props.passive_attack_resistance}
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          props.noise_tolerance === "High"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : props.noise_tolerance === "Medium"
                            ? "bg-amber-500/10 text-amber-400"
                            : "bg-danger/10 text-danger"
                        }`}
                      >
                        {props.noise_tolerance}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">{props.basis_complexity}</td>
                    <td className="p-3">
                      <span
                        className={`font-semibold ${
                          props.key_efficiency === "High"
                            ? "text-emerald-400"
                            : props.key_efficiency === "Medium"
                            ? "text-slate-300"
                            : "text-slate-500"
                        }`}
                      >
                        {props.key_efficiency}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">{props.educational_complexity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
