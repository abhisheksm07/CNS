import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";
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

function getLiveActionText(nodeId, protocolId, manipulation) {
  switch (nodeId) {
    case "init":
      return "Reading specification configuration profiles... Checking environment variables.";
    case "key":
      return "Fluctuating high-entropy seed bits. Generating 256-bit raw random key sequence.";
    case "encode":
      return "Polarizing key bits using rectilinear (+) and diagonal (×) polarization filters.";
    case "channel":
      return manipulation !== "none"
        ? `ALERT: Intercepted via ${manipulation.toUpperCase()}! Photon spin collapse triggered.`
        : "Transmitting qubits through glass waveguide. Spin vectors stable.";
    case "verify":
      return "Comparing Alice & Bob basis choices. Discarding mismatches classically.";
    case "analyze":
      return "Calculating QBER from sample comparison. Running vulnerability scan.";
    case "result":
      return "AES key generation complete. Encrypting transmission payload.";
    default:
      return "Processing...";
  }
}

function getCompletedActionText(nodeId, protocolId) {
  switch (nodeId) {
    case "init":
      return "Validated protocol specifications successfully.";
    case "key":
      return "Generated 256 bits of high-entropy key seeds.";
    case "encode":
      return "Polarized qubits successfully dispatched to fiber.";
    case "channel":
      return "Qubits reached receiver node safely.";
    case "verify":
      return "Bases compared. Sifted key length is 64 bits.";
    case "analyze":
      return "QBER threshold check complete. Metrics calculated.";
    case "result":
      return "Key delivered. Classical message payload encrypted.";
    default:
      return "Completed.";
  }
}

function getPacketColor(activeNodeIdx) {
  if (activeNodeIdx === 0) return "#3b82f6"; // Blue (Execution signal)
  if (activeNodeIdx === 1) return COLORS.active; // Cyan (Key bits)
  if (activeNodeIdx === 2) return "#a78bfa"; // Violet (Encoded states)
  if (activeNodeIdx === 3) return "#a78bfa"; // Violet (Qubits transmission)
  if (activeNodeIdx === 4) return "#a78bfa"; // Violet (Measured qubits)
  if (activeNodeIdx === 5) return "#10b981"; // Green (Metrics telemetry)
  return "#f59e0b"; // Gold/Orange (Final release / AES ciphertext payload)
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
  const [entropySeed, setEntropySeed] = useState(99.8);
  const [binaryStreamText, setBinaryStreamText] = useState("101101");
  const scrollContainerRef = useRef(null);

  const activeNodeIdx = getActiveNodeIndex(activeStepId);
  const activeNode = PEG_NODES[activeNodeIdx] || PEG_NODES[0];
  const protocolId = result?.metrics?.mode || "bb84";

  // Auto-scroll the viewport container to center focus on the active executing module
  useEffect(() => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const activeCard = container.querySelector(`[data-node-index="${activeNodeIdx}"]`);
      if (activeCard) {
        const containerWidth = container.clientWidth;
        const cardOffsetLeft = activeCard.offsetLeft;
        const cardWidth = activeCard.clientWidth;
        
        container.scrollTo({
          left: cardOffsetLeft - (containerWidth / 2) + (cardWidth / 2),
          behavior: "smooth"
        });
      }
    }
  }, [activeNodeIdx]);

  // Simulate active entropy seed and raw bit streaming fluctuation
  useEffect(() => {
    if (isIdle || activeNodeIdx !== 1) return;
    const interval = setInterval(() => {
      setEntropySeed(98.5 + Math.random() * 1.4);
      const bits = Array.from({ length: 6 }, () => (Math.random() > 0.5 ? "1" : "0")).join("");
      setBinaryStreamText(bits);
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

  // Diagnostics metadata generation based on active module
  const diagnosticsData = useMemo(() => {
    switch (activeNode.id) {
      case "init":
        return {
          title: "Specification Loading & Validation",
          operation: "Validation Check: bases ∈ {2, 3}, qber_threshold < 0.25",
          log: `Loading firmware profile for ${protocolId.toUpperCase()} protocol. Checking pre-execution environment parameters. Socket verified. Ready.`,
          threatLevel: "STABLE",
          parameters: [
            { label: "Protocol", value: protocolId.toUpperCase() },
            { label: "Bases count", value: protocolId === "sixstate" ? "3" : "2" },
            { label: "QBER Limit", value: protocolId === "sixstate" ? "16.7%" : "11.0%" }
          ]
        };
      case "key":
        return {
          title: "Entropy Sifting & Quantum Key Generation",
          operation: "Key Length (N) = 256 bits, Basis Selection: s_i ∈ {+, ×}",
          log: "Generating high-entropy raw random bit string via silicon random source. Selecting random bases sequence for state mapping.",
          threatLevel: "STABLE",
          parameters: [
            { label: "Raw length", value: "256 bits" },
            { label: "Entropy", value: `${entropySeed.toFixed(2)}%` },
            { label: "Bases map", value: "Random (50% probability)" }
          ]
        };
      case "encode":
        return {
          title: "State Mapping & Qubit Polarization",
          operation: "|ψ⟩ = cos(θ)|0⟩ + sin(θ)|1⟩, θ ∈ {0°, 90°, 45°, 135°}",
          log: "Applying polarization operators to classical bits. Rectilinear (+) and Diagonal (×) mapping complete. Dispatching to fiber waveguide.",
          threatLevel: "STABLE",
          parameters: [
            { label: "State 0 (+)", value: "|0⟩" },
            { label: "State 1 (+)", value: "|90°⟩" },
            { label: "State 1 (×)", value: "|135°⟩" }
          ]
        };
      case "channel":
        const hasInterception = manipulation !== "none";
        return {
          title: "Waveguide Transmission & Medium Disruption",
          operation: "H_channel |ψ_in⟩ ➔ |ψ_out⟩ = H_noise |ψ_in⟩",
          log: hasInterception 
            ? `WARNING: Medium alteration detected! Preset ${manipulation.toUpperCase()} active. Photon spin collapse occurring.`
            : "Photons traveling through fiber conduit. Quantum channel signal stable. No active interception detected.",
          threatLevel: hasInterception ? "DANGER" : "STABLE",
          parameters: [
            { label: "Channel status", value: hasInterception ? "Interrupted" : "Clear" },
            { label: "Interference type", value: manipulation },
            { label: "Medium", value: "Optical Waveguide" }
          ]
        };
      case "verify":
        return {
          title: "Bases Sifting & Classical Comparison",
          operation: "Sifted Key = {a_i | basis(a_i) == basis(b_i)}",
          log: "Alice and Bob comparing basis choices classically. Mismatched bases are discarded (~50% sifting rate expected). Retaining sifting matrix.",
          threatLevel: "STABLE",
          parameters: [
            { label: "Raw key checked", value: "128 bits" },
            { label: "Matching bases", value: "64 bits" },
            { label: "Sifting rate", value: "50%" }
          ]
        };
      case "analyze":
        const highQber = displayedMetrics.qber > 0.11;
        return {
          title: "QDAE Intelligence Telemetry Analysis",
          operation: "QBER = N_error / N_compare, Trust = f(QBER, Eve)",
          log: highQber 
            ? `ALERT: QBER is ${(displayedMetrics.qber * 100).toFixed(1)}% which exceeds the threshold! Intrusion detection flag raised.`
            : `QBER checked at ${(displayedMetrics.qber * 100).toFixed(1)}%. Below protocol thresholds. Key integrity validated.`,
          threatLevel: highQber ? "DANGER" : "STABLE",
          parameters: [
            { label: "Calculated QBER", value: `${(displayedMetrics.qber * 100).toFixed(1)}%` },
            { label: "Trust Score", value: `${displayedMetrics.trust_score.toFixed(0)}%` },
            { label: "Key Rate", value: (displayedMetrics.key_generation_rate || 0.45).toFixed(2) }
          ]
        };
      case "result":
        const secureSession = result?.metrics?.secure;
        return {
          title: "Cryptographic Key Delivery & AES Encrypt",
          operation: secureSession ? "AES_Key = KDF(Sifted_Key) ➔ Encrypt(Payload)" : "Purge_Keys() ➔ Abort_Session()",
          log: secureSession
            ? "Session secure! Cryptographic keys successfully delivered and loaded into AES-256 GCM engine."
            : "Session compromised! Key security compromised by eavesdropper. Session aborted and keys purged.",
          threatLevel: secureSession ? "STABLE" : "DANGER",
          parameters: [
            { label: "Session status", value: secureSession ? "Secure" : "Compromised" },
            { label: "Action taken", value: secureSession ? "Key Released" : "purged / Aborted" },
            { label: "Payload encryption", value: secureSession ? "Active (AES)" : "Blocked" }
          ]
        };
      default:
        return {
          title: "System Standby",
          operation: "Idle State",
          log: "Waiting to initialize protocol execution simulation.",
          threatLevel: "STABLE",
          parameters: []
        };
    }
  }, [activeNode.id, protocolId, entropySeed, manipulation, displayedMetrics, result]);

  return (
    <div className="rounded-xl border border-white/10 bg-[#060814] flex flex-col relative overflow-hidden transition-all duration-300 h-[76vh] w-full min-h-[720px]">
      
      {/* 📋 Modern Header Bar */}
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
            <span>ACTIVE:</span> <span className="text-white font-bold ml-1">{activeNode.code}: {activeNode.label}</span>
          </div>
        </div>

        {/* Right side indicator */}
        <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[8px] text-slate-500">
          <div className={`w-1.5 h-1.5 rounded-full ${isIdle ? "bg-slate-600" : "bg-cyan-400 animate-ping"}`} />
          <span>{isIdle ? "STANDBY" : "EXECUTING"}</span>
        </div>
      </div>

      {/* 2D Flow Map Viewport - Expanded vertical height to support sub-cards */}
      <div 
        ref={scrollContainerRef}
        className="flex-1 flex items-center p-6 relative overflow-x-auto select-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-950/20 via-black to-black border-b border-white/5 min-h-[410px] scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent"
      >
        
        {/* Background Grid Accent */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293708_1px,transparent_1px),linear-gradient(to_bottom,#1f293708_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        {/* [2D FLOW MAP LAYOUT] */}
        <div className="flex items-center justify-between w-full max-w-7xl gap-4 mt-2 z-10 px-10">
          {PEG_NODES.map((node, index) => {
            const isActive = index === activeNodeIdx;
            const isCompleted = index < activeNodeIdx;
            const nextNode = PEG_NODES[index + 1];

            return (
              <React.Fragment key={node.id}>
                {/* Vertical Column wrapping card + sub-status text box */}
                <div data-node-index={index} className="relative flex flex-col items-center pb-24 flex-shrink-0">
                  
                  {/* 📦 Module Card (w-152 h-260 to accommodate the height) */}
                  <div 
                    className={`w-[152px] min-w-[152px] h-[260px] rounded-xl border p-3.5 flex flex-col justify-between transition-all duration-500 relative ${
                      isActive
                        ? "border-cyan-400 border-2 bg-slate-900/95 shadow-[0_0_30px_rgba(47,252,255,0.45)] scale-[1.06] z-10"
                        : isCompleted
                        ? "border-emerald-500/40 bg-slate-950/70"
                        : "border-slate-800 bg-slate-950/20 opacity-55"
                    }`}
                  >
                    {/* Blinking ACTIVE Processing Tag Badge at top */}
                    {isActive && (
                      <span className="absolute -top-2.5 left-1/2 transform -translate-x-1/2 bg-cyan-500 text-black text-[7.5px] font-black uppercase px-2 py-0.5 rounded-full shadow-[0_0_8px_#2ffcff] animate-pulse whitespace-nowrap">
                        PROCESSING
                      </span>
                    )}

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

                    {/* 📊 LCD Inset Content Panel */}
                    <div className="flex-1 bg-black/80 rounded-lg p-2.5 my-3.5 flex flex-col justify-center border border-white/5 relative overflow-hidden min-h-[142px]">
                      
                      {/* M-01 Content */}
                      {node.id === "init" && (
                        <div className="text-[9px] font-mono space-y-1.5 text-white">
                          <div className="flex justify-between text-cyan-400 border-b border-white/5 pb-1 font-bold">
                            <span>SPEC:</span> <span>{protocolId.toUpperCase()}</span>
                          </div>
                          <div className="flex justify-between mt-1"><span>BASES:</span> <span className="text-slate-300">{protocolId === "sixstate" ? "3" : "2"}</span></div>
                          <div className="flex justify-between"><span>LIMIT:</span> <span className="text-rose-400">{protocolId === "sixstate" ? "16.7%" : "11.0%"}</span></div>
                          <div className="flex justify-between"><span>PACKET:</span> <span className="text-slate-300">256b</span></div>
                          <div className="flex justify-between border-t border-white/5 pt-1 text-[8px] text-emerald-400">
                            <span>ENV CHECK:</span> <span className="font-bold">OK</span>
                          </div>
                        </div>
                      )}

                      {/* M-02 Content */}
                      {node.id === "key" && (
                        <div className="flex flex-col items-center justify-center space-y-2 text-white">
                          <div className="relative w-10 h-10 rounded-full border border-cyan-500/20 flex items-center justify-center">
                            <div className={`absolute inset-0 rounded-full border border-dashed border-cyan-400 ${isActive ? "animate-spin" : ""}`} />
                            <span className="text-[8px] font-mono font-bold text-cyan-400">
                              {isActive ? `${entropySeed.toFixed(1)}%` : "99.8%"}
                            </span>
                          </div>
                          <div className="text-center w-full">
                            <span className="text-[7.5px] text-slate-400 uppercase tracking-wider block border-t border-white/5 pt-1 mt-1">Raw Bits</span>
                            <span className="text-[8px] font-mono text-cyan-300 tracking-widest block truncate mt-0.5">
                              {isActive ? binaryStreamText : "101101"}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* M-03 Content */}
                      {node.id === "encode" && (
                        <div className="flex flex-col items-center justify-center space-y-2.5 text-white">
                          <div className="relative w-10 h-10 rounded-full border border-slate-800 flex items-center justify-center bg-slate-950/40">
                            <svg className={`w-7 h-7 text-violet-400 ${isActive ? "animate-pulse" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <line x1="12" y1="4" x2="12" y2="20" />
                              <line x1="4" y1="12" x2="20" y2="12" />
                              <line x1="6.34" y1="6.34" x2="17.66" y2="17.66" />
                            </svg>
                          </div>
                          <div className="text-center font-mono text-[7.5px] text-violet-300 w-full border-t border-white/5 pt-1">
                            <div>BASIS: {isActive ? "×" : "+"}</div>
                            <div className="mt-0.5 text-slate-400">STATE: {isActive ? "|135°⟩" : "|90°⟩"}</div>
                          </div>
                        </div>
                      )}

                      {/* M-04 Content */}
                      {node.id === "channel" && (
                        <div className="flex flex-col items-center justify-center space-y-2 text-white w-full">
                          <div className={`w-full h-8 rounded border border-white/5 bg-slate-950/95 relative overflow-hidden flex items-center justify-around ${
                            manipulation !== "none" && isActive ? "border-rose-500/40" : ""
                        }`}>
                            {isActive && (
                              <div className="flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-ping" />
                                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                              </div>
                            )}
                            {manipulation === "eavesdrop" && isActive && (
                              <div className="absolute inset-y-0 right-4 w-1.5 bg-rose-500 shadow-[0_0_8px_#ff315e]" title="Eve Interceptor" />
                            )}
                          </div>
                          <div className="text-center font-mono text-[7px] text-slate-400 w-full border-t border-white/5 pt-1.5">
                            <div className={`truncate uppercase font-bold ${manipulation !== "none" && isActive ? "text-rose-400" : "text-slate-300"}`}>
                              {manipulation === "none" ? "Quantum Fiber" : manipulation}
                            </div>
                            <div className="text-[6.5px] mt-0.5">Medium Loss: 0.18dB</div>
                          </div>
                        </div>
                      )}

                      {/* M-05 Content */}
                      {node.id === "verify" && (
                        <div className="text-[7.5px] font-mono space-y-1.5 text-white">
                          <div className="flex justify-between border-b border-white/5 pb-1">
                            <span>Sift Check:</span>
                            <span className="text-emerald-400 font-bold font-sans">✓ ✗ ✓ ✗</span>
                          </div>
                          <div className="flex justify-between mt-1"><span>Alice bases:</span> <span className="text-cyan-400 font-bold">+ × + ×</span></div>
                          <div className="flex justify-between"><span>Bob bases:</span> <span className="text-cyan-400 font-bold">+ + × ×</span></div>
                          <div className="text-center text-[7px] text-emerald-400 mt-1 bg-emerald-950/40 rounded border border-emerald-900/30 py-0.5">
                            SIFT MATCH: 50%
                          </div>
                        </div>
                      )}

                      {/* M-06 Content */}
                      {node.id === "analyze" && (
                        <div className="space-y-2 w-full text-[7.5px] font-mono text-white">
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
                        <div className="flex flex-col items-center justify-center space-y-2 text-white">
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
                            finalized 
                              ? (result?.metrics?.secure ? "border-emerald-500 bg-emerald-950/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.2)]" : "border-rose-500 bg-rose-950/30 text-rose-400 shadow-[0_0_8px_rgba(239,68,68,0.2)]") 
                              : "border-slate-800 text-slate-600"
                          }`}>
                            {finalized && result?.metrics?.secure ? (
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M2.166 4.9L10 1.154 17.834 4.9a2 2 0 011.166 1.8v3.285a9.016 9.016 0 01-5.051 8.126l-3.41 1.637a1 1 0 01-.878 0l-3.41-1.637A9.016 9.016 0 011 9.985V6.7a2 2 0 011.166-1.8zM13.707 8.707a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                          <div className="text-center font-mono text-[7px] w-full border-t border-white/5 pt-1">
                            <span className={`uppercase font-bold block ${
                              finalized ? (result?.metrics?.secure ? "text-emerald-400" : "text-rose-400") : "text-slate-500"
                            }`}>
                              {finalized ? (result?.metrics?.secure ? "Released" : "Aborted") : "Secure Session"}
                            </span>
                            {finalized && result?.metrics?.secure && (
                              <span className="text-[6px] text-slate-400 truncate block mt-0.5">HASH: 0x9A3B</span>
                            )}
                          </div>
                        </div>
                      )}

                    </div>

                    {/* Lower status string */}
                    <span className="text-[7.5px] font-mono text-slate-500 block truncate text-center">
                      {isActive ? "Executing..." : isCompleted ? "Completed" : "Queued"}
                    </span>
                  </div>

                  {/* 📝 Live Sub-card Status Text (Renders directly BELOW the card) */}
                  <div className={`absolute bottom-0 w-[152px] h-[82px] rounded-lg p-2.5 text-[9px] border transition-all duration-500 font-mono flex flex-col justify-between ${
                    isActive 
                      ? "border-cyan-500 bg-cyan-950/40 text-cyan-200 shadow-[0_0_15px_rgba(47,252,255,0.2)] animate-pulse"
                      : isCompleted
                      ? "border-emerald-500/20 bg-slate-950/60 text-emerald-400"
                      : "border-slate-900 bg-slate-950/10 text-slate-600"
                  }`}>
                    <div className="font-bold border-b border-white/5 pb-1 flex justify-between text-[8px]">
                      <span>{node.code} LOG</span>
                      <span className={isActive ? "text-cyan-400 animate-pulse" : isCompleted ? "text-emerald-400" : "text-slate-600"}>
                        {isActive ? "ACTIVE" : isCompleted ? "SUCCESS" : "WAITING"}
                      </span>
                    </div>
                    <p className="leading-snug text-[8px] flex-1 flex items-center mt-1">
                      {isActive 
                        ? getLiveActionText(node.id, protocolId, manipulation)
                        : isCompleted 
                        ? getCompletedActionText(node.id, protocolId) 
                        : "Awaiting execution sequence..."}
                    </p>
                  </div>

                </div>

                {/* ⚡ Connector Line (Vertically centered relative to cards) */}
                {nextNode && (
                  <div className="flex-grow h-[2px] min-w-[20px] bg-slate-800 relative -mt-24">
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

      {/* 📋 Modern Diagnostics & Operations Console */}
      <div className="bg-[#03050c] border-b border-white/5 p-4 flex flex-col md:flex-row gap-4 text-[10px] min-h-[145px]">
        {/* Column 1: Active State & Summary */}
        <div className="flex-1 flex flex-col justify-between space-y-2 border-r border-white/5 pr-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono text-[8px]">{activeNode.code}</span>
              <h4 className="text-white font-bold tracking-wide uppercase text-[11px]">{diagnosticsData.title}</h4>
            </div>
            <p className="text-slate-400 mt-2 text-[10px] leading-relaxed font-sans">{diagnosticsData.log}</p>
          </div>
          <div className="flex items-center gap-2 text-[9px] font-mono text-slate-500">
            <span>Threat Level Assessment:</span>
            <span className={`font-bold uppercase ${
              diagnosticsData.threatLevel === "DANGER" ? "text-rose-500 animate-pulse" : "text-emerald-400"
            }`}>{diagnosticsData.threatLevel}</span>
          </div>
        </div>

        {/* Column 2: Operation & Math Formulas */}
        <div className="flex-1 flex flex-col justify-between space-y-2 border-r border-white/5 pr-4">
          <div>
            <span className="text-slate-500 uppercase font-bold tracking-wider text-[8px]">Operation / Mathematical Formulation</span>
            <div className="bg-black/45 rounded p-2.5 border border-white/5 font-mono text-slate-200 text-[10px] mt-2 select-text overflow-x-auto whitespace-nowrap">
              {diagnosticsData.operation}
            </div>
          </div>
          <p className="text-slate-500 text-[9px] leading-relaxed">
            Every step represents a physical process or logic execution state within Q-SecCom's state machine.
          </p>
        </div>

        {/* Column 3: Live Registers / Parameters list */}
        <div className="w-full md:w-[220px] flex flex-col justify-between">
          <div>
            <span className="text-slate-500 uppercase font-bold tracking-wider text-[8px]">Hardware Registers</span>
            <div className="space-y-1.5 mt-2">
              {diagnosticsData.parameters.map((p, i) => (
                <div key={i} className="flex justify-between border-b border-white/5 pb-1 font-mono text-[9.5px]">
                  <span className="text-slate-400">{p.label}:</span>
                  <span className="text-white font-bold">{p.value}</span>
                </div>
              ))}
            </div>
          </div>
          <span className="text-slate-500 text-[8px] text-right font-mono block w-full mt-2">
            REF: PEG_PROTOCOL_INTELLIGENCE_ENGINE
          </span>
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
