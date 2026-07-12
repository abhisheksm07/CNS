import React, { useMemo, useRef, useState, useEffect, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars, Sparkles, Text, OrbitControls } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import { SIMULATION_STEPS } from "../simulation/simulationSteps.js";

// Color definitions for nodes and visual markers
const COLORS = {
  active: "#2ffcff",     // Cyan glow for active execution elements
  completed: "#6ee7b7",  // Emerald green for completed nodes
  inactive: "#334155",   // Dark slate for inactive/upcoming nodes
  noise: "#9a5cff",      // Violet for noise/decoherence disturbance
  eavesdrop: "#ff315e",  // Hot pink for interception/adversary activity
  crc: "#ffd166",        // Yellow for classical payload tampering
  key: "#2ffcff",        // Cyan for key data
  ciphertext: "#f97316", // Orange for encrypted data payload
  metrics: "#22c55e",    // Green for verified metrics
};

// Map simulation steps to our 7 Protocol Execution Graph (PEG) nodes
const PEG_NODES = [
  { id: "init", label: "Init Specs", x: -3.5, stepRange: [0, 0] },
  { id: "key", label: "Key Gen", x: -2.3, stepRange: [1, 2] },
  { id: "encode", label: "Encoding", x: -1.1, stepRange: [3, 4] },
  { id: "channel", label: "Channel Node", x: 0.1, stepRange: [5, 6] },
  { id: "verify", label: "Verification", x: 1.3, stepRange: [7, 8] },
  { id: "analyze", label: "QDAE Analysis", x: 2.5, stepRange: [9, 9] },
  { id: "result", label: "Deliver Result", x: 3.7, stepRange: [10, 10] },
];

function getActiveNodeIndex(activeStepId) {
  const stepIdx = SIMULATION_STEPS.findIndex((s) => s.id === activeStepId);
  if (stepIdx === -1) return 0;
  return PEG_NODES.findIndex((node) => stepIdx >= node.stepRange[0] && stepIdx <= node.stepRange[1]);
}

// 🎥 Cinematic Camera Tracking component — interpolates position based on active FSM step
function InteractiveCamera({ activeNodeIdx }) {
  useFrame(({ camera }) => {
    let targetX = 0;
    let targetY = 1.8;
    let targetZ = 5.2;

    const node = PEG_NODES[activeNodeIdx];
    if (node) {
      targetX = node.x;
      targetY = 1.4;
      targetZ = 2.8;
    }

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.05);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.05);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.05);
  });
  return null;
}

// ────────── PEG GRAPH COMPONENTS ─────────────────────────────────────────────

function PEGLinkBus() {
  return (
    <group>
      {/* Central linking bus line */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0.1, 0, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 7.8, 16]} />
        <meshStandardMaterial color="#334155" emissive="#1e293b" transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

function PEGNode({ id, label, x, index, activeNodeIdx }) {
  const ringRef = useRef();
  const particlesRef = useRef();

  const isActive = index === activeNodeIdx;
  const isCompleted = index < activeNodeIdx;
  const color = isActive ? COLORS.active : isCompleted ? COLORS.completed : COLORS.inactive;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      ringRef.current.rotation.x = t * (isActive ? 1.5 : 0.2);
      ringRef.current.rotation.y = t * (isActive ? 0.8 : 0.1);
    }
    if (particlesRef.current && isActive) {
      particlesRef.current.rotation.z = -t * 2.5;
    }
  });

  return (
    <group position={[x, 0, 0]}>
      {/* Dynamic 3D holographic node frame */}
      <mesh ref={ringRef}>
        <torusGeometry args={[0.4, 0.012, 16, 64]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isActive ? 2.2 : 0.4} transparent opacity={0.8} />
      </mesh>
      
      {/* Node status shield */}
      <mesh>
        <circleGeometry args={[0.28]} />
        <meshStandardMaterial color={color} transparent opacity={0.06} side={THREE.DoubleSide} />
      </mesh>

      {/* Orbiting execution state particles */}
      {isActive && (
        <group ref={particlesRef}>
          {Array.from({ length: 3 }).map((_, idx) => {
            const angle = (idx * Math.PI * 2) / 3;
            return (
              <mesh key={idx} position={[Math.cos(angle) * 0.4, Math.sin(angle) * 0.4, 0]}>
                <sphereGeometry args={[0.04, 8, 8]} />
                <meshStandardMaterial color={COLORS.active} emissive={COLORS.active} emissiveIntensity={3} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Embedded labels in 3D */}
      <Text position={[0, -0.6, 0.1]} fontSize={0.12} color="#94a3b8" anchorX="center">
        {label}
      </Text>
    </group>
  );
}

// ────────── DATA FLOW & QUBIT COLLAPSE ───────────────────────────────────────

function DataObjectFlow({ activeNodeIdx, progress, isIdle, protocolId, manipulation }) {
  const keyRef = useRef();
  const cipherRef = useRef();
  const qubitRef = useRef();

  useFrame(({ clock }) => {
    if (isIdle) return;
    const t = clock.getElapsedTime();

    // 1. Key flow (flows between key and encoding nodes)
    if (keyRef.current) {
      if (activeNodeIdx === 1) {
        keyRef.current.position.x = -2.3 + progress * 0.012; // animate x from -2.3 to -1.1
        keyRef.current.scale.setScalar(1 + Math.sin(t * 8) * 0.15);
      } else {
        keyRef.current.position.x = -999; // hide
      }
    }

    // 2. Qubit flow & collapse (flows between encoding and verification)
    if (qubitRef.current) {
      if (activeNodeIdx >= 2 && activeNodeIdx <= 4) {
        const xPos = -1.1 + (activeNodeIdx - 2) * 1.2 + progress * 0.012;
        qubitRef.current.position.x = xPos;
        
        // Attacker collapse visualization
        if (manipulation === "eavesdrop" && xPos > 0.0) {
          qubitRef.current.scale.setScalar(0.55); // collapsed size
          qubitRef.current.position.y = Math.sin(t * 12) * 0.02; // slight glitch wobble
        } else if (manipulation === "quantum-noise") {
          // noise wobble
          qubitRef.current.position.y = Math.sin(t * 15) * 0.14;
          qubitRef.current.scale.setScalar(1.0);
        } else {
          qubitRef.current.scale.setScalar(1.0);
          qubitRef.current.position.y = 0;
        }
      } else {
        qubitRef.current.position.x = -999;
      }
    }

    // 3. Ciphertext payload flow (flows towards result node)
    if (cipherRef.current) {
      if (activeNodeIdx >= 4 && activeNodeIdx <= 6) {
        cipherRef.current.position.x = 1.3 + (activeNodeIdx - 4) * 1.2 + progress * 0.012;
        cipherRef.current.scale.setScalar(1 + Math.sin(t * 6) * 0.1);
      } else {
        cipherRef.current.position.x = -999;
      }
    }
  });

  return (
    <group>
      {/* Key data flow (Cyan) */}
      <mesh ref={keyRef} position={[-999, 0, 0.1]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color={COLORS.key} emissive={COLORS.key} emissiveIntensity={2.5} />
      </mesh>

      {/* Qubit data flow (Purple/Collapse) */}
      <group ref={qubitRef} position={[-999, 0, 0.1]}>
        <mesh>
          <icosahedronGeometry args={[0.12, 1]} />
          <meshStandardMaterial
            color={manipulation === "eavesdrop" ? COLORS.eavesdrop : COLORS.noise}
            emissive={manipulation === "eavesdrop" ? COLORS.eavesdrop : COLORS.noise}
            emissiveIntensity={2.2}
          />
        </mesh>
        <Text position={[0, 0.22, 0]} fontSize={0.08} color="#ffffff" anchorX="center">
          {protocolId === "e91" ? "EPR" : "QUBIT"}
        </Text>
      </group>

      {/* Encrypted payload payload flow (Orange) */}
      <mesh ref={cipherRef} position={[-999, 0, 0.1]}>
        <octahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color={COLORS.ciphertext} emissive={COLORS.ciphertext} emissiveIntensity={2.5} />
      </mesh>
    </group>
  );
}

// ────────── DYNAMIC PROTOCOL SIGNATURES ───────────

function ProtocolSignatureVisualizer({ protocolId, activeNodeIdx, result }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.z = clock.getElapsedTime() * 0.65;
    }
  });

  // Only show custom signatures during transmission (channel node)
  if (activeNodeIdx !== 3) return null;

  return (
    <group ref={groupRef} position={[0.1, 0, 0]}>
      {/* BB84: Two rotating basis rings (Blue & Purple) */}
      {protocolId === "bb84" && (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.55, 0.008, 8, 48]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, Math.PI / 4, 0]}>
            <torusGeometry args={[0.65, 0.008, 8, 48]} />
            <meshStandardMaterial color={COLORS.noise} emissive={COLORS.noise} emissiveIntensity={1.2} />
          </mesh>
        </group>
      )}

      {/* B92: Conclusive and Inconclusive State sectors */}
      {protocolId === "b92" && (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.46, 32, 1, 0, Math.PI]} />
            <meshStandardMaterial color={COLORS.completed} emissive={COLORS.completed} emissiveIntensity={1.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.46, 32, 1, Math.PI, Math.PI]} />
            <meshStandardMaterial color={COLORS.inactive} transparent opacity={0.35} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* E91: Entangled Pairs connected with Bell correlation laser beam */}
      {protocolId === "e91" && (
        <group>
          {/* Entangled Node A */}
          <mesh position={[-0.45, 0, 0]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial color={COLORS.active} emissive={COLORS.active} emissiveIntensity={2} />
          </mesh>
          {/* Entangled Node B */}
          <mesh position={[0.45, 0, 0]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial color={COLORS.active} emissive={COLORS.active} emissiveIntensity={2} />
          </mesh>
          {/* Entangled laser connector link */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.006, 0.006, 0.9, 8]} />
            <meshStandardMaterial color={COLORS.active} emissive={COLORS.active} emissiveIntensity={3} />
          </mesh>
        </group>
      )}

      {/* Six-State: Three overlapping basis rings (Blue, Purple, Green) */}
      {protocolId === "sixstate" && (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.55, 0.006, 8, 48]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" />
          </mesh>
          <mesh rotation={[Math.PI / 2, Math.PI / 4, 0]}>
            <torusGeometry args={[0.62, 0.006, 8, 48]} />
            <meshStandardMaterial color={COLORS.noise} emissive={COLORS.noise} />
          </mesh>
          <mesh rotation={[Math.PI / 2, -Math.PI / 4, 0]}>
            <torusGeometry args={[0.69, 0.006, 8, 48]} />
            <meshStandardMaterial color={COLORS.metrics} emissive={COLORS.metrics} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// ────────── DISTURBANCE HEATMAP LAYER ────────────────────────────────────────

function DisturbanceHeatmap({ manipulation }) {
  const lineRef = useRef();

  useFrame(({ clock }) => {
    if (!lineRef.current) return;
    const t = clock.getElapsedTime();
    if (manipulation === "quantum-noise" || manipulation === "eavesdrop") {
      lineRef.current.position.y = Math.sin(t * 12) * 0.06;
      lineRef.current.scale.y = 1 + Math.sin(t * 8) * 0.05;
    } else {
      lineRef.current.position.y = 0;
      lineRef.current.scale.y = 1;
    }
  });

  if (manipulation === "none") return null;

  const color = manipulation === "eavesdrop" ? COLORS.eavesdrop : manipulation === "crc-tamper" ? COLORS.crc : COLORS.noise;

  return (
    <group position={[0.1, 0, -0.05]}>
      {/* Outer disturbance field envelope */}
      <mesh ref={lineRef}>
        <cylinderGeometry args={[0.6, 0.6, 1.8, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.8} transparent opacity={0.16} wireframe />
      </mesh>

      <Text position={[0, 0.82, 0.2]} fontSize={0.1} color={color} font="monospace">
        {manipulation === "eavesdrop" ? "ATTACKER INTERCEPT ACTIVE" : manipulation === "crc-tamper" ? "CRC PAYLOAD CORRUPTED" : "NOISE FIELD ACTIVE"}
      </Text>
    </group>
  );
}

// ────────── MAIN QUANTUMSCENE REDESIGN ───────────────────────────────────────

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
  const containerRef = useRef(null);

  const activeNodeIdx = getActiveNodeIndex(activeStepId);
  const activeNode = PEG_NODES[activeNodeIdx] || PEG_NODES[0];

  const toggleFullscreen = useCallback(() => {
    if (!isFullscreen) {
      containerRef.current?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }, [isFullscreen]);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Standard metrics
  const displayedMetrics = useMemo(() => {
    if (result && result.metrics) {
      return result.metrics;
    }
    return { qber: 0, trust_score: 100, key_generation_rate: 0.5 };
  }, [result]);

  return (
    <div ref={containerRef} className="rounded-lg bg-black/25 flex flex-col relative overflow-hidden">
      
      {/* Canvas Viewport */}
      <div className={isFullscreen ? "relative h-screen w-screen" : "relative h-[48vh] w-full min-h-[420px]"}>
        <Canvas camera={{ position: [0, 1.8, 5.2], fov: 52 }}>
          <color attach="background" args={["#030510"]} />
          <ambientLight intensity={0.28} />
          <pointLight position={[0, 4, 3]} intensity={8} color={COLORS.active} />
          
          <Stars radius={25} depth={15} count={1200} factor={2} saturation={0.5} fade speed={1} />
          <Sparkles count={40} scale={[7, 1.8, 1.8]} size={1.8} speed={0.4} color={COLORS.active} opacity={0.6} />

          <Float speed={isIdle ? 0.3 : 1.2} rotationIntensity={isIdle ? 0.1 : 0.35} floatIntensity={isIdle ? 0.15 : 0.45}>
            
            {/* PEG Link Wires */}
            <PEGLinkBus />

            {/* PEG Graph Nodes */}
            {PEG_NODES.map((node, index) => (
              <PEGNode
                key={node.id}
                id={node.id}
                label={node.label}
                x={node.x}
                index={index}
                activeNodeIdx={activeNodeIdx}
              />
            ))}

            {/* Live Data Object Flow */}
            <DataObjectFlow
              activeNodeIdx={activeNodeIdx}
              progress={progress}
              isIdle={isIdle}
              protocolId={result?.metrics?.mode || "bb84"}
              manipulation={manipulation}
            />

            {/* Dynamic Protocol Signature Visualizer */}
            <ProtocolSignatureVisualizer
              protocolId={result?.metrics?.mode || "bb84"}
              activeNodeIdx={activeNodeIdx}
              result={result}
            />

            {/* Disturbance Heatmap */}
            <DisturbanceHeatmap manipulation={manipulation} />

            {/* 3D Floating Metrics (Layer 8) */}
            {!isIdle && (
              <group position={[activeNode.x, 0.85, 0.2]}>
                <Text fontSize={0.11} color="#34d399" font="monospace">
                  {`QBER: ${(displayedMetrics.qber * 100).toFixed(0)}%`}
                </Text>
                <Text fontSize={0.11} color="#60a5fa" font="monospace" position={[0, -0.16, 0]}>
                  {`Trust: ${(displayedMetrics.trust_score || 100).toFixed(0)}%`}
                </Text>
              </group>
            )}

            {/* Cinematic Camera Control */}
            <InteractiveCamera activeNodeIdx={activeNodeIdx} />

          </Float>

          <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 3} />
        </Canvas>

        {/* 📋 Experiment HUD Overlay (Layer 12) */}
        <div className="absolute top-4 left-4 p-3 border border-white/10 rounded-lg bg-black/45 backdrop-blur-md max-w-xs text-[10px] space-y-1.5 pointer-events-none">
          <p className="font-bold text-white uppercase tracking-wider">Experiment Metadata</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-slate-400">
            <span>Experiment:</span> <span className="text-white font-mono">{result?.experiment_id?.substring(0, 8) || "EXP-PEF"}</span>
            <span>Protocol Module:</span> <span className="text-cyanline uppercase font-mono">{result?.metrics?.mode || "bb84"}</span>
            <span>Scenario preset:</span> <span className="text-white capitalize">{activeStepId === "intercept" ? "manipulation" : "normal"}</span>
            <span>Active FSM Step:</span> <span className="text-white font-semibold">{activeNode.label}</span>
          </div>
        </div>

        {/* Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "View fullscreen"}
          title={isFullscreen ? "Exit fullscreen" : "View fullscreen"}
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded border border-cyanline/30 bg-black/50 text-cyanline backdrop-blur-sm transition hover:border-cyanline hover:bg-cyanline/10 hover:shadow-neon"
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
      </div>

      {/* 🛣️ Live Timeline & Interactive Step Controls (Layer 11) */}
      <div className="border-t border-white/10 bg-[#070a16] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400">
          <span>Protocol Execution Graph (PEG) Timeline</span>
          <span className="text-cyanline">Step {activeNodeIdx + 1} of 7 — {activeNode.label}</span>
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
                    ? "border-cyanline bg-cyanline/15 text-white scale-[1.01] shadow-neon z-10"
                    : completed
                    ? "border-emerald-500/25 bg-emerald-500/5 text-slate-300 hover:border-emerald-500/50"
                    : "border-white/5 bg-black/25 text-slate-500 hover:border-white/20 hover:text-slate-400 disabled:opacity-50"
                }`}
              >
                <span className="font-mono text-[9px] text-slate-500">M-0{index + 1}</span>
                <span className="font-bold mt-0.5 truncate uppercase">{node.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
