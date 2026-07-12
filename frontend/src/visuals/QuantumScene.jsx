import React, { useMemo, useState, useEffect, useCallback } from "react";
import { SIMULATION_STEPS } from "../simulation/simulationSteps.js";

// Color definitions for nodes and visual markers
const COLORS = {
  active: "#2ffcff",       // Cyan glow for active execution elements
  completed: "#6ee7b7",    // Emerald green for completed nodes
  inactive: "#334155",     // Slate for inactive/upcoming nodes
  noise: "#c084fc",        // Light purple for noise
  eavesdrop: "#ff315e",    // Hot pink for eavesdropping
  crc: "#ffd166",          // Yellow for CRC tampering
};

// Map simulation steps to our 7 Protocol Execution Graph (PEG) nodes
const PEG_NODES = [
  { id: "init", label: "Init Specs", code: "M-01", stepRange: [0, 0], description: "Loads specs and runs pre-execution validation." },
  { id: "key", label: "Key Gen", code: "M-02", stepRange: [1, 2], description: "Prepares random key bits and basis selections." },
  { id: "encode", label: "Encoding", code: "M-03", stepRange: [3, 4], description: "Maps key bits onto physical quantum polarization states." },
  { id: "channel", label: "Q-Channel", code: "M-04", stepRange: [5, 6], description: "Transmits states through fiber with active interference." },
  { id: "verify", label: "Verification", code: "M-05", stepRange: [7, 8], description: "Sifts matching bases and estimates observed channel QBER." },
  { id: "analyze", label: "QDAE Analyser", code: "M-06", stepRange: [9, 9], description: "Computes session trust score and advisory recommendations." },
  { id: "result", label: "Deliver Key", code: "M-07", stepRange: [10, 10], description: "Releases final cryptographic key or aborts transmission." },
];

function getActiveNodeIndex(activeStepId) {
  const stepIdx = SIMULATION_STEPS.findIndex((s) => s.id === activeStepId);
  if (stepIdx === -1) return 0;
  return PEG_NODES.findIndex((node) => stepIdx >= node.stepRange[0] && stepIdx <= node.stepRange[1]);
}

export default function QuantumScene({
  activeStepId = "compose",
  progress = 0,
  manipulation = "none",
  currentStepTitle = "Message Composition",
  isIdle = true,
  state = "stable",
  result,
  finalized = false,
  onStepClick
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [entropySeed, setEntropySeed] = useState(99.8);

  const activeNodeIdx = getActiveNodeIndex(activeStepId);
  const activeNode = PEG_NODES[activeNodeIdx] || PEG_NODES[0];
  const protocolId = result?.metrics?.mode || "bb84";

  // Simulate active entropy seed fluctuation
  useEffect(() => {
    if (isIdle || activeNodeIdx !== 1) return;
    const interval = setInterval(() => {
      setEntropySeed(98.5 + Math.random() * 1.4);
    }, 150);
    return () => clearInterval(interval);
  }, [isIdle, activeNodeIdx]);

  // Handle safe metric extraction
  const displayedMetrics = useMemo(() => {
    const m = (result && result.metrics) ? result.metrics : {};
    return {
      qber: typeof m.qber === "number" ? m.qber : (typeof m.errorRate === "number" ? m.errorRate / 100 : 0.04),
      trust_score: typeof m.trust_score === "number" ? m.trust_score : (typeof m.quantumStability === "number" ? m.quantumStability : 95),
      key_generation_rate: typeof m.key_generation_rate === "number" ? m.key_generation_rate : (typeof m.keyRate === "number" ? m.keyRate : 0.45)
    };
  }, [result]);

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
  }, []);

  return (
    <div className={`rounded-xl border border-white/10 bg-[#060814] flex flex-col relative overflow-hidden transition-all duration-300 ${
      isFullscreen ? "fixed inset-0 z-50 h-screen w-screen" : "h-[48vh] w-full min-h-[420px]"
    }`}>
      
      {/* 📋 Modern Header Bar (aligned to avoid absolute badge at top-left) */}
      <div className="flex flex-wrap items-center justify-between border-b border-white/5 bg-slate-950/80 px-4 py-2 text-[9px] gap-2">
        {/* Left spacer to clear the parent's absolute badge (usually left-4 top-4) */}
        <div className="w-36 h-6 flex-shrink-0" />

        {/* Experiment Parameters details */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-400 font-mono">
          <div>
            <span>EXPID:</span> <span className="text-white ml-1 font-bold">{result?.experiment_id?.substring(0, 8) || "EXP-PEF"}</span>
          </div>
          <div>
            <span>PROT:</span> <span className="text-cyan-400 font-bold ml-1 uppercase">{protocolId}</span>
          </div>
          <div>
            <span>ACTIVE:</span> <span className="text-white font-bold ml-1">{activeNode.label}</span>
          </div>
        </div>

        {/* Right side indicator */}
        <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[8px] text-slate-500">
          <div className={`w-1.5 h-1.5 rounded-full ${isIdle ? "bg-slate-600" : "bg-cyan-400 animate-ping"}`} />
          <span>{isIdle ? "STANDBY" : "EXECUTING"}</span>
        </div>
      </div>

      {/* 2D Flow Map Viewport */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 relative overflow-x-auto select-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-950/20 via-black to-black">
        
        {/* Background Grid Accent */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293708_1px,transparent_1px),linear-gradient(to_bottom,#1f293708_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        {/* Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded border border-white/10 bg-black/50 text-cyan-400 backdrop-blur-sm transition hover:border-cyan-400 hover:bg-cyan-400/10 z-10"
        >
          {isFullscreen ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 9L4 4m0 0h5m-5 0v5M15 9l5-5m0 0h-5m5 0v5M9 15l-5 5m0 0h5m-5 0v-5M15 15l5 5m0 0h-5m5 0v-5" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5M20 8V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5M20 16v4m0 0h-4m4 0l-5-5" />
            </svg>
          )}
        </button>

        {/* [2D FLOW MAP LAYOUT] */}
        <div className="flex items-center justify-between w-full max-w-6xl gap-2 mt-8 z-10">
          {PEG_NODES.map((node, index) => {
            const isActive = index === activeNodeIdx;
            const isCompleted = index < activeNodeIdx;
            const nextNode = PEG_NODES[index + 1];

            return (
              <React.Fragment key={node.id}>
                {/* 📦 Module Card */}
                <div 
                  className={`w-[130px] min-w-[130px] h-[210px] rounded-xl border p-3 flex flex-col justify-between transition-all duration-300 relative ${
                    isActive
                      ? "border-cyan-400 bg-slate-900/90 shadow-[0_0_20px_rgba(47,252,255,0.25)] scale-[1.03]"
                      : isCompleted
                      ? "border-emerald-500/40 bg-slate-950/70"
                      : "border-slate-800 bg-slate-950/20 opacity-55"
                  }`}
                >
                  {/* Glowing header bar */}
                  <div className={`absolute top-0 left-4 right-4 h-[2px] rounded-full ${
                    isActive ? "bg-cyan-400 shadow-[0_0_8px_#2ffcff]" : isCompleted ? "bg-emerald-400" : "bg-slate-800"
                  }`} />

                  {/* Header info */}
                  <div className="mt-1">
                    <span className="text-[8px] font-mono text-slate-500 block">{node.code}</span>
                    <span className={`text-[10px] font-bold tracking-wide uppercase block truncate ${
                      isActive ? "text-cyan-400" : "text-white"
                    }`}>{node.label}</span>
                  </div>

                  {/* 📊 LCD Inset Content Panel (Guaranteed readability via dark backing) */}
                  <div className="flex-1 bg-black/80 rounded-lg p-2 my-2.5 flex flex-col justify-center border border-white/5 relative overflow-hidden min-h-[92px]">
                    
                    {/* M-01 Content */}
                    {node.id === "init" && (
                      <div className="text-[9px] font-mono space-y-1 text-white">
                        <div className="flex justify-between text-cyan-400 border-b border-white/5 pb-1">
                          <span>SPEC:</span> <span className="font-bold">{protocolId.toUpperCase()}</span>
                        </div>
                        <div className="flex justify-between mt-1"><span>BASES:</span> <span>{protocolId === "sixstate" ? "3" : "2"}</span></div>
                        <div className="flex justify-between"><span>LIMIT:</span> <span className="text-rose-400">{protocolId === "sixstate" ? "16.7%" : "11.0%"}</span></div>
                        <div className="flex justify-between"><span>PACKET:</span> <span>256b</span></div>
                      </div>
                    )}

                    {/* M-02 Content */}
                    {node.id === "key" && (
                      <div className="flex flex-col items-center justify-center space-y-1 text-white">
                        <div className="relative w-8 h-8 rounded-full border border-cyan-500/20 flex items-center justify-center">
                          <div className={`absolute inset-0 rounded-full border border-dashed border-cyan-400 ${isActive ? "animate-spin" : ""}`} />
                          <span className="text-[7.5px] font-mono font-bold text-cyan-400">
                            {isActive ? `${entropySeed.toFixed(1)}%` : "99.8%"}
                          </span>
                        </div>
                        <span className="text-[7px] text-slate-400 uppercase tracking-wider text-center block w-full truncate">
                          Entropy Gen
                        </span>
                      </div>
                    )}

                    {/* M-03 Content */}
                    {node.id === "encode" && (
                      <div className="flex flex-col items-center justify-center space-y-1.5 text-white">
                        <div className="relative w-8 h-8 rounded-full border border-slate-800 flex items-center justify-center">
                          <svg className={`w-6 h-6 text-violet-400 ${isActive ? "animate-pulse" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="12" y1="4" x2="12" y2="20" />
                            <line x1="4" y1="12" x2="20" y2="12" />
                            <line x1="6.34" y1="6.34" x2="17.66" y2="17.66" />
                          </svg>
                        </div>
                        <span className="text-[7px] text-violet-400 uppercase tracking-wider text-center block truncate w-full">
                          Bit ➔ Polarization
                        </span>
                      </div>
                    )}

                    {/* M-04 Content */}
                    {node.id === "channel" && (
                      <div className="flex flex-col items-center justify-center space-y-1 text-white w-full">
                        <div className={`w-full h-7 rounded border border-white/5 bg-slate-950/95 relative overflow-hidden flex items-center justify-around ${
                          manipulation !== "none" && isActive ? "border-rose-500/40" : ""
                        }`}>
                          {isActive && (
                            <div className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-ping" />
                              <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                            </div>
                          )}
                          {manipulation === "eavesdrop" && isActive && (
                            <div className="absolute inset-y-0 right-3 w-1.5 bg-rose-500 shadow-[0_0_8px_#ff315e]" title="Eve Interceptor" />
                          )}
                        </div>
                        <span className={`text-[7px] uppercase font-bold tracking-wider text-center block truncate w-full ${
                          manipulation !== "none" && isActive ? "text-rose-400" : "text-slate-400"
                        }`}>
                          {manipulation === "none" ? "Quantum Fiber" : manipulation}
                        </span>
                      </div>
                    )}

                    {/* M-05 Content */}
                    {node.id === "verify" && (
                      <div className="text-[7.5px] font-mono space-y-1 text-white">
                        <div className="flex justify-between"><span>Alice:</span> <span className="text-cyan-400 font-bold">+ × + ×</span></div>
                        <div className="flex justify-between"><span>Bob:</span> <span className="text-cyan-400 font-bold">+ + × ×</span></div>
                        <div className="text-center text-[7px] text-emerald-400 mt-1 bg-emerald-950/40 rounded border border-emerald-900/30 py-0.5">
                          SIFT MATCH: 50%
                        </div>
                      </div>
                    )}

                    {/* M-06 Content */}
                    {node.id === "analyze" && (
                      <div className="space-y-1 w-full text-[7.5px] font-mono text-white">
                        <div>
                          <div className="flex justify-between text-[7px] text-slate-400"><span>QBER</span> <span className="text-rose-400 font-bold">{isActive || isCompleted ? `${(displayedMetrics.qber * 100).toFixed(0)}%` : "0%"}</span></div>
                          <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                            <div className="h-full bg-rose-500 transition-all duration-500" style={{ width: isActive || isCompleted ? `${displayedMetrics.qber * 100}%` : "0%" }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-[7px] text-slate-400"><span>TRUST</span> <span className="text-emerald-400 font-bold">{isActive || isCompleted ? `${displayedMetrics.trust_score.toFixed(0)}%` : "100%"}</span></div>
                          <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: isActive || isCompleted ? `${displayedMetrics.trust_score}%` : "100%" }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-[7px] text-slate-400"><span>RATE</span> <span className="text-sky-400 font-bold">{isActive || isCompleted ? (displayedMetrics.key_generation_rate || 0.45).toFixed(2) : "0.00"}</span></div>
                          <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                            <div className="h-full bg-sky-500 transition-all duration-500" style={{ width: isActive || isCompleted ? `${(displayedMetrics.key_generation_rate || 0.45) * 100}%` : "0%" }} />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* M-07 Content */}
                    {node.id === "result" && (
                      <div className="flex flex-col items-center justify-center space-y-1.5 text-white">
                        <div className={`w-7 h-7 rounded-full border flex items-center justify-center transition-all ${
                          finalized 
                            ? (result?.metrics?.secure ? "border-emerald-500 bg-emerald-950/30 text-emerald-400" : "border-rose-500 bg-rose-950/30 text-rose-400") 
                            : "border-slate-800 text-slate-600"
                        }`}>
                          {finalized && result?.metrics?.secure ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M2.166 4.9L10 1.154 17.834 4.9a2 2 0 011.166 1.8v3.285a9.016 9.016 0 01-5.051 8.126l-3.41 1.637a1 1 0 01-.878 0l-3.41-1.637A9.016 9.016 0 011 9.985V6.7a2 2 0 011.166-1.8zM13.707 8.707a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                        <span className={`text-[7px] uppercase font-bold tracking-wider text-center block truncate w-full ${
                          finalized ? (result?.metrics?.secure ? "text-emerald-400" : "text-rose-400") : "text-slate-500"
                        }`}>
                          {finalized ? (result?.metrics?.secure ? "Key Released" : "Aborted") : "Secure Session"}
                        </span>
                      </div>
                    )}

                  </div>

                  {/* Lower status string */}
                  <span className="text-[7.5px] font-mono text-slate-500 block truncate text-center">
                    {isActive ? "Executing..." : isCompleted ? "Completed" : "Queued"}
                  </span>
                </div>

                {/* ⚡ Connector Line (Flex-grow element drawn between modules) */}
                {nextNode && (
                  <div className="flex-1 h-[2px] min-w-[20px] bg-slate-800 relative">
                    {isActive && (
                      <>
                        {/* Glowing progress line */}
                        <div 
                          className="absolute top-0 left-0 h-full bg-cyan-400 shadow-[0_0_8px_#2ffcff]" 
                          style={{ width: `${progress}%` }} 
                        />
                        {/* Flowing packet ball */}
                        <div 
                          className="absolute w-3 h-3 rounded-full bg-cyan-300 shadow-[0_0_10px_#2ffcff] -top-[5px] -ml-1.5 transition-all duration-100 ease-linear"
                          style={{ left: `${progress}%` }}
                        />
                      </>
                    )}
                    {isCompleted && (
                      <div className="absolute inset-0 bg-emerald-500/50" />
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 🛣️ Live Timeline & Interactive Step Controls (Layer 11) */}
      <div className="border-t border-white/10 bg-[#070a16] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400">
          <span>Protocol Execution Graph (PEG) Timeline</span>
          <span className="text-cyan-400">Step {activeNodeIdx + 1} of 7 — {activeNode.label}</span>
        </div>

        {/* Dynamic Nodes timeline list */}
        <div className="grid grid-cols-4 md:grid-cols-7 gap-2">
          {PEG_NODES.map((node, index) => {
            const active = index === activeNodeIdx;
            const completed = index < activeNodeIdx;

            return (
              <button
                key={node.id}
                disabled={isIdle}
                onClick={() => onStepClick?.(node.stepRange[0])}
                className={`flex flex-col p-2.5 rounded text-left border transition-all text-[10px] ${
                  active
                    ? "border-cyan-400 bg-cyan-400/15 text-white scale-[1.01] shadow-[0_0_10px_rgba(47,252,255,0.2)] z-10"
                    : completed
                    ? "border-emerald-500/25 bg-emerald-500/5 text-slate-300 hover:border-emerald-500/50"
                    : "border-white/5 bg-black/25 text-slate-500 hover:border-white/20 hover:text-slate-400 disabled:opacity-50"
                }`}
              >
                <span className="font-mono text-[9px] text-slate-500">{node.code}</span>
                <span className="font-bold mt-0.5 truncate uppercase">{node.label}</span>
                <p className={`text-[9px] mt-1 leading-normal ${
                  active ? "text-slate-200" : "text-slate-500"
                }`}>
                  {node.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
