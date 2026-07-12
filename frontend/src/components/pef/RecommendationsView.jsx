import React, { useState } from "react";
import { Sparkles, HelpCircle, ThumbsUp, AlertTriangle, ShieldCheck, Cpu } from "lucide-react";

export default function RecommendationsView({ apiBase }) {
  const [noiseLevel, setNoiseLevel] = useState(0.0);
  const [attackType, setAttackType] = useState("none");
  const [securityPriority, setSecurityPriority] = useState("balanced");
  const [observedQber, setObservedQber] = useState(0.0);

  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState(null);

  const handleQuery = async (e) => {
    e.preventDefault();
    setLoading(true);
    setRecommendation(null);
    try {
      const response = await fetch(`${apiBase}/api/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noise_level: parseFloat(noiseLevel),
          attack_type: attackType,
          security_priority: securityPriority,
          observed_qber: parseFloat(observedQber),
        }),
      });
      const data = await response.json();
      setRecommendation(data);
    } catch (err) {
      console.error("Failed to query recommendations:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 grid grid-cols-1 gap-6 lg:grid-cols-3 max-h-[calc(100vh-120px)] overflow-y-auto text-xs">
      {/* Sidebar Form */}
      <div className="lg:col-span-1 space-y-6">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <Sparkles className="h-4 w-4 text-cyanline" />
            <h3 className="font-display text-sm font-bold uppercase tracking-widest text-white">
              Adaptive Intelligence Input
            </h3>
          </div>

          <form onSubmit={handleQuery} className="space-y-4">
            <div>
              <label className="flex justify-between text-slate-400 mb-1.5 uppercase font-bold">
                <span>Estimated Noise Level</span>
                <span className="text-cyanline font-mono">{(noiseLevel * 100).toFixed(0)}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={noiseLevel}
                onChange={(e) => setNoiseLevel(e.target.value)}
                className="w-full accent-cyanline cursor-ew-resize bg-white/5"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 uppercase font-bold">Adversary Activity</label>
              <select
                value={attackType}
                onChange={(e) => setAttackType(e.target.value)}
                className="w-full rounded border border-white/15 bg-[#080d1f] p-2.5 text-white outline-none"
              >
                <option value="none">None (Clean Channel)</option>
                <option value="eavesdrop">Active Eavesdropping (MITM)</option>
                <option value="quantum-noise">Quantum Jamming (Jammer / DoS)</option>
                <option value="crc-tamper">Payload Manipulation</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 uppercase font-bold">Security Priority</label>
              <select
                value={securityPriority}
                onChange={(e) => setSecurityPriority(e.target.value)}
                className="w-full rounded border border-white/15 bg-[#080d1f] p-2.5 text-white outline-none"
              >
                <option value="high">High Security Focus (Max Disturbance Sensitivity)</option>
                <option value="balanced">Balanced Compromise</option>
                <option value="performance">Performance Focus (Max Key Generation Efficiency)</option>
              </select>
            </div>

            <div>
              <label className="flex justify-between text-slate-400 mb-1.5 uppercase font-bold">
                <span>Observed Channel QBER</span>
                <span className="text-cyanline font-mono">{(observedQber * 100).toFixed(1)}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="0.5"
                step="0.01"
                value={observedQber}
                onChange={(e) => setObservedQber(e.target.value)}
                className="w-full accent-cyanline cursor-ew-resize bg-white/5"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded bg-cyanline py-3 font-bold text-slate-950 shadow-neon hover:scale-[1.01] transition-transform disabled:opacity-50"
            >
              <Cpu className="h-4 w-4" /> {loading ? "Analyzing..." : "Generate Recommendation"}
            </button>
          </form>
        </div>
      </div>

      {/* Main recommendation display */}
      <div className="lg:col-span-2 space-y-6">
        {loading && (
          <div className="flex h-64 items-center justify-center rounded-xl border border-white/10 bg-white/[0.01]">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-cyanline border-t-transparent"></div>
            <span className="ml-3 text-sm text-slate-400">Consulting Protocol Knowledge Base...</span>
          </div>
        )}

        {!loading && !recommendation && (
          <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-white/5 bg-white/[0.01] p-6 text-center text-slate-500">
            <Sparkles className="mb-2 h-8 w-8 text-slate-600" />
            <p className="text-xs">Configure the channel variables on the left and click generate to query the QDAE Advisory Engine.</p>
          </div>
        )}

        {recommendation && (
          <div className="rounded-xl border border-cyanline/25 bg-cyanline/5 p-6 space-y-6 animate-fadeIn">
            
            {/* Header / Suggestion */}
            <div className="flex items-center justify-between border-b border-cyanline/20 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-cyanline">
                  Recommended Configuration
                </span>
                <h3 className="font-display text-lg font-bold text-white mt-1 uppercase">
                  {recommendation.protocol_name}
                </h3>
              </div>
              <div className="rounded bg-cyanline/15 border border-cyanline/35 px-4 py-2 text-center">
                <span className="text-[9px] uppercase font-bold text-cyanline block">Confidence</span>
                <span className="font-display text-base font-black text-cyanline">
                  {(recommendation.confidence * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Explanation Reason */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Advisory Reasoning
              </h4>
              <p className="text-xs leading-relaxed text-slate-300">
                {recommendation.reason}
              </p>
            </div>

            {/* Tradeoff & Alternative Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="rounded-lg border border-white/5 bg-black/25 p-3.5">
                <span className="text-[9px] font-bold uppercase text-slate-500 block">Performance Tradeoff</span>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{recommendation.tradeoff}</p>
              </div>

              <div className="rounded-lg border border-white/5 bg-black/25 p-3.5">
                <span className="text-[9px] font-bold uppercase text-slate-500 block">Expected Improvement</span>
                <span className="font-display text-lg font-black text-cyanline mt-1 inline-block">
                  {recommendation.expected_improvement > 0 ? `+${recommendation.expected_improvement}%` : "Baseline"}
                </span>
                <p className="text-[9px] text-slate-500 mt-0.5">vs BB84 Default</p>
              </div>

              <div className="rounded-lg border border-white/5 bg-black/25 p-3.5">
                <span className="text-[9px] font-bold uppercase text-slate-500 block">Secondary Alternative</span>
                <span className="font-display text-[11px] uppercase font-semibold text-slate-300 mt-1 inline-block">
                  {recommendation.alternative}
                </span>
                <p className="text-[9px] text-slate-500 mt-0.5">Second-best compromise</p>
              </div>
            </div>

            <div className="border-t border-cyanline/20 pt-4 flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span>Source: {recommendation.knowledge_source}</span>
              <div className="flex items-center gap-1.5 text-cyanline">
                <ShieldCheck className="h-3.5 w-3.5" /> Checked against QDAE heuristics
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
