import React, { useState } from "react";
import { X, Shield, Clock, AlertTriangle, CheckCircle, BarChart2, BookOpen, ThumbsUp, RefreshCw, Eye } from "lucide-react";

export default function ExperimentDetailsModal({ report, onClose, onReplay }) {
  const [activeTab, setActiveTab] = useState("summary");
  const [roundFilter, setRoundFilter] = useState("all"); // "all" | "kept" | "discarded"

  if (!report || !report.sections) return null;

  const {
    executive_summary: summary,
    protocol_details: details,
    standard_metrics: metrics,
    attack_timeline: timeline,
    explanation,
    recommendation,
    future_improvements: improvements,
  } = report.sections;

  // Filter per-round decisions
  const filteredDecisions = (explanation?.decisions || []).filter((d) => {
    if (roundFilter === "kept") return d.action.includes("KEPT") || d.action.includes("USED");
    if (roundFilter === "discarded") return d.action.includes("DISCARDED");
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="relative flex h-[85vh] w-full max-w-4xl flex-col rounded-2xl border border-white/10 bg-[#070b19] shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-cyanline">
              Experiment Report
            </span>
            <h3 className="font-display text-base font-bold text-white">
              {summary?.experiment_name || "Detail View"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/5 bg-black/20 px-6 py-2 overflow-x-auto gap-2">
          {[
            { id: "summary", label: "Executive Summary", icon: Shield },
            { id: "metrics", label: "Protocol Metrics", icon: BarChart2 },
            { id: "explanation", label: "Protocol Tutor", icon: BookOpen },
            { id: "timeline", label: "State Timeline", icon: Clock },
            { id: "recommendation", label: "Recommendation", icon: ThumbsUp },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded px-3 py-1.5 text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-cyanline/10 text-cyanline border border-cyanline/35"
                    : "text-slate-400 hover:text-white border border-transparent"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          
          {/* TAB 1: SUMMARY */}
          {activeTab === "summary" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-white/5 bg-white/[0.01] p-4 text-center">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">Security Score</span>
                  <div className="font-display mt-1 text-3xl font-black text-white">{metrics?.security_score}</div>
                  <span className={`text-[10px] font-bold ${summary?.threat_level === "LOW" ? "text-emerald-400" : "text-danger"}`}>
                    {summary?.threat_level} THREAT
                  </span>
                </div>
                <div className="rounded-xl border border-white/5 bg-white/[0.01] p-4 text-center">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">Quantum Bit Error Rate</span>
                  <div className="font-display mt-1 text-3xl font-black text-cyanline">
                    {(metrics?.qber * 100).toFixed(1)}%
                  </div>
                  <span className="text-[10px] text-slate-400">Limit: {(explanation?.qber_threshold * 100).toFixed(1)}%</span>
                </div>
                <div className="rounded-xl border border-white/5 bg-white/[0.01] p-4 text-center">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">Channel Stability</span>
                  <div className="font-display mt-1 text-3xl font-black text-violetline">
                    {metrics?.trust_score}%
                  </div>
                  <span className="text-[10px] text-slate-400">Coherence Engine</span>
                </div>
              </div>

              {/* Status Banner */}
              <div className={`flex items-center gap-3 rounded-xl border p-4 ${
                summary?.outcome === "SECURE"
                  ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-400"
                  : "border-danger/30 bg-danger/5 text-danger"
              }`}>
                {summary?.outcome === "SECURE" ? (
                  <CheckCircle className="h-5 w-5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                )}
                <div>
                  <h4 className="font-bold text-sm uppercase">Outcome: {summary?.outcome}</h4>
                  <p className="text-xs text-slate-300 mt-1">{explanation?.security_impact}</p>
                </div>
              </div>

              {/* Protocol Spec Overview */}
              <div className="rounded-xl border border-white/5 bg-white/[0.01] p-5">
                <h4 className="font-display text-xs font-bold uppercase tracking-widest text-cyanline mb-2">
                  Protocol Definition: {details?.name}
                </h4>
                <p className="text-xs leading-relaxed text-slate-400">{details?.description}</p>
              </div>

              {/* Replay action */}
              <div className="flex items-center justify-between border-t border-white/5 pt-4">
                <span className="text-xs text-slate-500">Replay the execution timeline in the interactive workspace</span>
                <button
                  onClick={() => {
                    onReplay(summary.experiment_id);
                    onClose();
                  }}
                  className="flex items-center gap-2 rounded-md bg-cyanline px-4 py-2 text-xs font-bold text-slate-950 shadow-neon hover:scale-[1.01] transition-transform"
                >
                  <Eye className="h-3.5 w-3.5" /> Replay in Simulator
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: METRICS */}
          {activeTab === "metrics" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {[
                  { label: "Key Generation Rate", value: `${(metrics?.key_generation_rate * 100).toFixed(1)}%`, desc: "Key bits produced per pulse" },
                  { label: "Discard Rate", value: `${(metrics?.discard_rate * 100).toFixed(1)}%`, desc: "Bits discarded in reconciliation" },
                  { label: "Basis Match Rate", value: `${(metrics?.basis_match_rate * 100).toFixed(1)}%`, desc: "Fraction of matching bases" },
                  { label: "Raw Transmitted Bits", value: metrics?.raw_bits, desc: "Total Qubits sent" },
                  { label: "Sifted Bits", value: metrics?.sifted_bits, desc: "Bits remaining after sifting" },
                  { label: "Final Key Bits", value: metrics?.final_key_bits, desc: "Bits generated for AES key" },
                  { label: "Execution Speed", value: `${metrics?.execution_time_ms} ms`, desc: "Lifecycle execution duration" },
                  { label: "Classical Overhead", value: `${metrics?.communication_overhead} bits/q`, desc: "Classical communication cost" },
                  { label: "Noise Resilience", value: `${(metrics?.noise_resilience * 100).toFixed(0)}%`, desc: "Performance under interference" },
                ].map((item, idx) => (
                  <div key={idx} className="rounded-xl border border-white/5 bg-white/[0.01] p-4">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">{item.label}</span>
                    <div className="font-display mt-1 text-xl font-bold text-white">{item.value}</div>
                    <p className="text-[9px] text-slate-500 mt-1">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: EXPLANATION (TUTOR) */}
          {activeTab === "explanation" && (
            <div className="space-y-6">
              <div className="rounded-xl border border-cyanline/20 bg-cyanline/5 p-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-cyanline">Quantum Tutor Context</span>
                <p className="text-xs leading-relaxed text-slate-300 mt-1">{explanation?.protocol_note}</p>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Round-by-Round Decision Ledger</span>
                <div className="flex rounded-md border border-white/10 p-0.5 bg-black/20 text-[10px] font-bold">
                  {["all", "kept", "discarded"].map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setRoundFilter(filter)}
                      className={`rounded px-2.5 py-1 uppercase transition-all ${
                        roundFilter === filter ? "bg-cyanline/10 text-cyanline" : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto rounded-lg border border-white/5 divide-y divide-white/5">
                {filteredDecisions.length === 0 ? (
                  <p className="p-4 text-center text-xs italic text-slate-500">No matching rounds found.</p>
                ) : (
                  filteredDecisions.map((round) => (
                    <div key={round.round} className="flex gap-4 p-3.5 items-start hover:bg-white/[0.01] transition-colors">
                      <span className="font-mono text-[10px] font-bold text-slate-600 shrink-0">R-{String(round.round).padStart(2, "0")}</span>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`rounded-sm px-1.5 py-0.5 text-[9px] font-bold ${
                            round.action.includes("KEPT") || round.action.includes("USED")
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-white/5 text-slate-400"
                          }`}>
                            {round.action}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {round.sender_basis !== undefined && (
                              `Bases: A:${round.sender_basis} | B:${round.receiver_basis}  `
                            )}
                            {round.original_bit !== undefined && (
                              `Bits: Transmitted:${round.original_bit} | Measured:${round.measured_bit}`
                            )}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-300">{round.reason}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: TIMELINE */}
          {activeTab === "timeline" && (
            <div className="space-y-6">
              <div className="relative border-l-2 border-cyanline/20 ml-4 pl-6 space-y-6 py-2">
                {timeline?.map((step, idx) => (
                  <div key={idx} className="relative">
                    {/* Glowing node point */}
                    <div className="absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#070b19] bg-cyanline shadow-neon" />
                    <div>
                      <div className="flex items-center gap-3">
                        <h4 className="font-display text-sm font-bold text-white uppercase">{step.state}</h4>
                        <span className="text-[10px] font-mono text-slate-600">
                          {new Date(step.entered_at).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{step.notes || "Transitioned successfully"}</p>
                      <span className="text-[10px] font-bold text-cyanline mt-1 block">
                        Duration: {step.duration_ms.toFixed(1)} ms
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: RECOMMENDATION */}
          {activeTab === "recommendation" && (
            <div className="space-y-6">
              <div className="rounded-xl border border-cyanline/20 bg-cyanline/5 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-cyanline/20 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-cyanline">
                      Optimized Protocol Suggestion
                    </span>
                    <h3 className="font-display text-lg font-bold text-white mt-1">
                      {recommendation?.protocol_name}
                    </h3>
                  </div>
                  <div className="rounded bg-cyanline/15 border border-cyanline/30 px-3 py-1.5 text-center">
                    <span className="text-[9px] uppercase font-bold text-cyanline block">Confidence</span>
                    <span className="font-display text-base font-black text-cyanline">
                      {(recommendation?.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  {recommendation?.reason}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="rounded-lg border border-white/5 bg-black/20 p-3">
                    <span className="text-[9px] font-bold uppercase text-slate-500">Security Tradeoff</span>
                    <p className="text-xs text-slate-400 mt-1">{recommendation?.tradeoff}</p>
                  </div>
                  <div className="rounded-lg border border-white/5 bg-black/20 p-3">
                    <span className="text-[9px] font-bold uppercase text-slate-500">Alternative Protocol</span>
                    <p className="text-xs text-slate-400 mt-1 uppercase font-semibold text-white">
                      {recommendation?.alternative}
                    </p>
                  </div>
                </div>
              </div>

              {/* Improvements Checklist */}
              {improvements && improvements.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-white/[0.01] p-5 space-y-3">
                  <h4 className="font-display text-xs font-bold uppercase tracking-widest text-white">
                    Protocol Actionable Optimization Checklist
                  </h4>
                  <div className="space-y-2">
                    {improvements.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-3 rounded bg-black/20 p-3 border border-white/5">
                        <span className={`rounded px-1.5 py-0.5 text-[8px] font-black uppercase ${
                          item.priority === "HIGH" ? "bg-danger/10 text-danger" : "bg-amber-500/10 text-amber-400"
                        }`}>
                          {item.priority}
                        </span>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400">{item.area} Improvement</span>
                          <p className="text-xs text-slate-300 mt-0.5">{item.suggestion}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="border-t border-white/10 bg-black/40 px-6 py-4 text-center">
          <span className="text-[10px] uppercase font-mono text-slate-600 tracking-wider">
            Examiner Viva Note: {report?.sections?.explanation?.examiner_note || "N/A"}
          </span>
        </div>

      </div>
    </div>
  );
}
