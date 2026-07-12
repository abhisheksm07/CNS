import React, { useMemo, useRef, useState, useEffect, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Sparkles, Text, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { SIMULATION_STEPS } from "../simulation/simulationSteps.js";

// Color definitions for nodes and visual markers
const COLORS = {
  active: "#2ffcff",       // Cyan glow for active execution elements
  completed: "#6ee7b7",    // Emerald green for completed nodes
  inactive: "#1e293b",     // Dark slate for inactive/upcoming nodes
  noise: "#c084fc",        // Light purple for noise
  eavesdrop: "#ff315e",    // Hot pink for eavesdropping
  crc: "#ffd166",          // Yellow for CRC tampering
  trace: "#1e293b",        // Dark circuit trace color
};

// Map simulation steps to our 7 Protocol Execution Graph (PEG) nodes on the 3D motherboard
const PEG_NODES = [
  { id: "init", label: "Init Specs", x: -2.6, y: 1.2, stepRange: [0, 0], description: "Loads specs and runs pre-execution validation." },
  { id: "key", label: "Key Gen", x: -2.6, y: 0.0, stepRange: [1, 2], description: "Prepares random key bits and basis selections." },
  { id: "encode", label: "Encoding", x: -2.6, y: -1.2, stepRange: [3, 4], description: "Maps key bits onto physical quantum polarization states." },
  { id: "channel", label: "Channel Node", x: 0.0, y: 0.0, stepRange: [5, 6], description: "Transmits states through fiber with active interference." },
  { id: "verify", label: "Verification", x: 2.6, y: -1.2, stepRange: [7, 8], description: "Sifts matching bases and estimates observed channel QBER." },
  { id: "analyze", label: "QDAE Analysis", x: 2.6, y: 0.0, stepRange: [9, 9], description: "Computes session trust score and advisory recommendations." },
  { id: "result", label: "Deliver Result", x: 2.6, y: 1.2, stepRange: [10, 10], description: "Releases final cryptographic key or aborts transmission." },
];

function getActiveNodeIndex(activeStepId) {
  const stepIdx = SIMULATION_STEPS.findIndex((s) => s.id === activeStepId);
  if (stepIdx === -1) return 0;
  return PEG_NODES.findIndex((node) => stepIdx >= node.stepRange[0] && stepIdx <= node.stepRange[1]);
}

// ────────── 3D CIRCUIT MOTHERBOARD COMPONENTS ─────────────────────────────────

function CircuitBoard() {
  return (
    <group position={[0, 0, -0.22]}>
      {/* Motherboard physical slab */}
      <mesh>
        <boxGeometry args={[7.4, 4.2, 0.05]} />
        <meshStandardMaterial color="#050814" roughness={0.7} metalness={0.7} />
      </mesh>
      
      {/* Decorative gold circuitry grid lines */}
      <mesh position={[0, 0, 0.026]}>
        <boxGeometry args={[7.2, 4.0, 0.005]} />
        <meshStandardMaterial color="#b59410" wireframe transparent opacity={0.08} />
      </mesh>
    </group>
  );
}

function CircuitTraces({ activeNodeIdx }) {
  // Wires routing segments (Init -> Key -> Encode -> Channel -> Verify -> QDAE -> Result)
  const traces = useMemo(() => [
    { start: [-2.6, 1.2, 0], end: [-2.6, 0.0, 0], activeIdx: 1 },
    { start: [-2.6, 0.0, 0], end: [-2.6, -1.2, 0], activeIdx: 2 },
    { start: [-2.6, -1.2, 0], end: [0.0, -1.2, 0], activeIdx: 3 },
    { start: [0.0, -1.2, 0], end: [0.0, 0.0, 0], activeIdx: 3 },
    { start: [0.0, 0.0, 0], end: [0.0, -1.2, 0], activeIdx: 4 },
    { start: [0.0, -1.2, 0], end: [2.6, -1.2, 0], activeIdx: 4 },
    { start: [2.6, -1.2, 0], end: [2.6, 0.0, 0], activeIdx: 5 },
    { start: [2.6, 0.0, 0], end: [2.6, 1.2, 0], activeIdx: 6 },
  ], []);

  return (
    <group position={[0, 0, -0.16]}>
      {traces.map((t, idx) => {
        const isActive = activeNodeIdx >= t.activeIdx;
        const color = isActive ? COLORS.active : COLORS.trace;
        
        const dx = t.end[0] - t.start[0];
        const dy = t.end[1] - t.start[1];
        const dist = Math.sqrt(dx * dx + dy * dy);
        const cx = (t.start[0] + t.end[0]) / 2;
        const cy = (t.start[1] + t.end[1]) / 2;
        const angle = Math.atan2(dy, dx);

        return (
          <group key={idx} position={[cx, cy, 0]} rotation={[0, 0, angle]}>
            <mesh>
              <cylinderGeometry args={[0.01, 0.01, dist, 8]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isActive ? 2.5 : 0.1}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ────────── FLOWING DATA trace PACKET ───────────

function DataTracePacket({ activeNodeIdx, progress, isIdle }) {
  const packetRef = useRef();

  useFrame(() => {
    if (isIdle || !packetRef.current) {
      if (packetRef.current) packetRef.current.position.set(-999, -999, 0);
      return;
    }

    let startX = -2.6, startY = 1.2;
    let endX = -2.6, endY = 1.2;
    const p = progress / 100;

    if (activeNodeIdx === 0) {
      startX = -2.6; startY = 1.2;
      endX = -2.6; endY = 1.2;
    } else if (activeNodeIdx === 1) {
      startX = -2.6; startY = 1.2;
      endX = -2.6; endY = 0.0;
    } else if (activeNodeIdx === 2) {
      startX = -2.6; startY = 0.0;
      endX = -2.6; endY = -1.2;
    } else if (activeNodeIdx === 3) {
      if (p < 0.5) {
        const subP = p * 2;
        packetRef.current.position.set(-2.6 + 2.6 * subP, -1.2, 0.05);
        return;
      } else {
        const subP = (p - 0.5) * 2;
        packetRef.current.position.set(0.0, -1.2 + 1.2 * subP, 0.05);
        return;
      }
    } else if (activeNodeIdx === 4) {
      if (p < 0.5) {
        const subP = p * 2;
        packetRef.current.position.set(0.0, 0.0 - 1.2 * subP, 0.05);
        return;
      } else {
        const subP = (p - 0.5) * 2;
        packetRef.current.position.set(0.0 + 2.6 * subP, -1.2, 0.05);
        return;
      }
    } else if (activeNodeIdx === 5) {
      startX = 2.6; startY = -1.2;
      endX = 2.6; endY = 0.0;
    } else if (activeNodeIdx === 6) {
      startX = 2.6; startY = 0.0;
      endX = 2.6; endY = 1.2;
    }

    const currentX = startX + (endX - startX) * p;
    const currentY = startY + (endY - startY) * p;
    packetRef.current.position.set(currentX, currentY, 0.05);
  });

  return (
    <mesh ref={packetRef} position={[-999, -999, 0.05]}>
      <sphereGeometry args={[0.06, 16, 16]} />
      <meshStandardMaterial color={COLORS.active} emissive={COLORS.active} emissiveIntensity={3.0} />
    </mesh>
  );
}

// ────────── HOLOGRAPHIC PROCESSING MODULE CARD ─────────────────────────────────

function ProcessingCard({ label, x, y, active, completed, children }) {
  const borderRef = useRef();
  
  useFrame(({ clock }) => {
    if (borderRef.current) {
      borderRef.current.material.emissiveIntensity = active
        ? 1.5 + Math.sin(clock.getElapsedTime() * 6) * 0.3
        : completed
        ? 0.5
        : 0.15;
    }
  });

  const borderColor = active ? COLORS.active : completed ? COLORS.completed : COLORS.inactive;

  return (
    <group position={[x, y, 0]}>
      {/* Translucent physical card base */}
      <mesh>
        <planeGeometry args={[0.96, 0.86]} />
        <meshStandardMaterial color="#080e22" transparent opacity={0.78} roughness={0.4} metalness={0.8} />
      </mesh>

      {/* Wireframe border outline */}
      <mesh ref={borderRef}>
        <planeGeometry args={[0.96, 0.86]} />
        <meshStandardMaterial color={borderColor} emissive={borderColor} emissiveIntensity={0.5} wireframe />
      </mesh>

      {/* Embedded visuals */}
      <group position={[0, 0.1, 0]}>
        {children}
      </group>

      {/* Module Title label */}
      <Text position={[0, -0.32, 0.03]} fontSize={0.072} color={active ? "#ffffff" : "#64748b"} font="monospace">
        {label}
      </Text>
    </group>
  );
}

// ────────── MODULE SUB-VISUALIZERS ───────────────────────────────────────────

function SpecMatrix({ active }) {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (groupRef.current && active) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.5;
    }
  });
  return (
    <group ref={groupRef}>
      <mesh>
        <planeGeometry args={[0.28, 0.28]} />
        <meshStandardMaterial color={active ? COLORS.active : COLORS.inactive} wireframe transparent opacity={0.25} />
      </mesh>
      {active && (
        <Sparkles count={8} scale={[0.25, 0.25, 0.25]} size={1.2} speed={0.4} color={COLORS.active} />
      )}
    </group>
  );
}

function BinaryStream() {
  const charRef = useRef();
  useFrame(({ clock }) => {
    if (charRef.current) {
      const t = clock.getElapsedTime();
      charRef.current.position.y = 0.18 - ((t * 0.35) % 0.35);
      charRef.current.text = Math.sin(t * 8) > 0 ? "1" : "0";
    }
  });
  return (
    <group>
      <Text position={[-0.12, 0.08, 0.02]} fontSize={0.065} color="#334155">01</Text>
      <Text position={[0.12, -0.08, 0.02]} fontSize={0.065} color="#334155">10</Text>
      <Text ref={charRef} position={[0, 0, 0.02]} fontSize={0.11} color={COLORS.active} />
    </group>
  );
}

function PolarizationPlate({ active }) {
  const meshRef = useRef();
  useFrame(({ clock }) => {
    if (meshRef.current && active) {
      meshRef.current.rotation.z = clock.getElapsedTime() * 1.5;
    }
  });
  return (
    <group>
      <mesh ref={meshRef}>
        <torusGeometry args={[0.15, 0.008, 8, 32]} />
        <meshStandardMaterial color={active ? COLORS.active : COLORS.inactive} emissive={active ? COLORS.active : "#000000"} emissiveIntensity={1.5} />
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.28, 0.006, 0.006]} />
          <meshStandardMaterial color={active ? COLORS.active : COLORS.inactive} />
        </mesh>
        <mesh rotation={[0, 0, -Math.PI / 4]}>
          <boxGeometry args={[0.28, 0.006, 0.006]} />
          <meshStandardMaterial color={active ? COLORS.active : COLORS.inactive} />
        </mesh>
      </mesh>
    </group>
  );
}

function ChannelCore({ manipulation, active }) {
  const glowRef = useRef();
  useFrame(({ clock }) => {
    if (glowRef.current) {
      glowRef.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 5) * 0.08);
    }
  });

  const color = !active ? COLORS.inactive : manipulation === "eavesdrop" ? COLORS.eavesdrop : manipulation === "crc-tamper" ? COLORS.crc : manipulation === "quantum-noise" ? COLORS.noise : COLORS.active;

  return (
    <group>
      {manipulation === "none" ? (
        <mesh ref={glowRef}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 2.5 : 0.2} transparent opacity={active ? 0.8 : 0.3} />
        </mesh>
      ) : (
        <group>
          {manipulation === "eavesdrop" && (
            <group>
              <mesh ref={glowRef}>
                <sphereGeometry args={[0.13, 16, 16]} />
                <meshStandardMaterial color={COLORS.eavesdrop} emissive={COLORS.eavesdrop} emissiveIntensity={2.5} />
              </mesh>
              <mesh>
                <torusGeometry args={[0.18, 0.008, 8, 24]} />
                <meshStandardMaterial color={COLORS.eavesdrop} emissive={COLORS.eavesdrop} />
              </mesh>
            </group>
          )}
          {manipulation === "quantum-noise" && (
            <group ref={glowRef}>
              <icosahedronGeometry args={[0.11, 1]} />
              <meshStandardMaterial color={COLORS.noise} emissive={COLORS.noise} emissiveIntensity={2.2} wireframe />
            </group>
          )}
          {manipulation === "crc-tamper" && (
            <group ref={glowRef}>
              <octahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color={COLORS.crc} emissive={COLORS.crc} emissiveIntensity={2.2} />
            </group>
          )}
        </group>
      )}
    </group>
  );
}

function SiftingGrid({ active }) {
  const pulseRef = useRef();
  useFrame(({ clock }) => {
    if (pulseRef.current && active) {
      pulseRef.current.material.opacity = 0.35 + Math.sin(clock.getElapsedTime() * 8) * 0.15;
    }
  });
  return (
    <group>
      <mesh>
        <planeGeometry args={[0.26, 0.26]} />
        <meshStandardMaterial color={active ? COLORS.completed : COLORS.inactive} wireframe transparent opacity={0.25} />
      </mesh>
      {active && (
        <mesh ref={pulseRef}>
          <circleGeometry args={[0.07]} />
          <meshStandardMaterial color={COLORS.completed} emissive={COLORS.completed} transparent opacity={0.5} />
        </mesh>
      )}
    </group>
  );
}

function LiveMetricsColumns({ active, result }) {
  const qberRef = useRef();
  const trustRef = useRef();

  const displayedMetrics = useMemo(() => {
    if (result && result.metrics) return result.metrics;
    return { qber: 0.03, trust_score: 98 };
  }, [result]);

  useFrame(() => {
    if (!active) {
      if (qberRef.current) qberRef.current.scale.y = 0.1;
      if (trustRef.current) trustRef.current.scale.y = 0.1;
      return;
    }

    const targetQberHeight = Math.max(0.1, displayedMetrics.qber * 2.2); 
    const targetTrustHeight = Math.max(0.1, (displayedMetrics.trust_score / 100) * 0.42);

    if (qberRef.current) {
      qberRef.current.scale.y = THREE.MathUtils.lerp(qberRef.current.scale.y, targetQberHeight, 0.08);
      qberRef.current.position.y = -0.2 + (qberRef.current.scale.y / 2);
    }
    if (trustRef.current) {
      trustRef.current.scale.y = THREE.MathUtils.lerp(trustRef.current.scale.y, targetTrustHeight, 0.08);
      trustRef.current.position.y = -0.2 + (trustRef.current.scale.y / 2);
    }
  });

  return (
    <group>
      {/* QBER Bar */}
      <mesh ref={qberRef} position={[-0.09, -0.2, 0.02]} scale={[1, 0.1, 1]}>
        <boxGeometry args={[0.05, 1, 0.05]} />
        <meshStandardMaterial color="#ff315e" emissive="#ff315e" emissiveIntensity={active ? 1.5 : 0.1} />
      </mesh>
      <Text position={[-0.09, -0.25, 0.03]} fontSize={0.05} color="#94a3b8">QBER</Text>

      {/* Trust Bar */}
      <mesh ref={trustRef} position={[0.09, -0.2, 0.02]} scale={[1, 0.1, 1]}>
        <boxGeometry args={[0.05, 1, 0.05]} />
        <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={active ? 1.5 : 0.1} />
      </mesh>
      <Text position={[0.09, -0.25, 0.03]} fontSize={0.05} color="#94a3b8">TRST</Text>
    </group>
  );
}

function LockStatus({ active, secure }) {
  const padlockRef = useRef();
  useFrame(({ clock }) => {
    if (padlockRef.current && active) {
      padlockRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 2.5) * 0.2;
    }
  });

  const color = !active ? COLORS.inactive : secure ? COLORS.completed : COLORS.eavesdrop;

  return (
    <group ref={padlockRef}>
      {/* Shackle */}
      <mesh position={[0, 0.06, 0.02]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.06, 0.016, 8, 16, Math.PI]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 1.5 : 0.2} />
      </mesh>
      {/* Body */}
      <mesh position={[0, -0.04, 0.02]}>
        <boxGeometry args={[0.15, 0.12, 0.06]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 1.2 : 0.1} />
      </mesh>
    </group>
  );
}

// ────────── CENTRAL EXECUTION CONTROLLER CORE ───────────────────────────────

function ExecutionCore({ active }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.getElapsedTime() * 0.8;
      ref.current.rotation.x = clock.getElapsedTime() * 0.35;
    }
  });

  const color = active ? COLORS.active : COLORS.inactive;

  return (
    <group position={[0.0, 1.4, 0]}>
      <mesh ref={ref}>
        <icosahedronGeometry args={[0.18, 1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 3.0 : 0.3} wireframe />
      </mesh>
      <mesh rotation={[Math.PI / 2.2, 0, 0]}>
        <torusGeometry args={[0.26, 0.01, 8, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 1.8 : 0.1} />
      </mesh>
      <Text position={[0, 0.38, 0.05]} fontSize={0.11} color="#ffffff" font="monospace">
        EXECUTION CORE
      </Text>
    </group>
  );
}

// ────────── DYNAMIC PROTOCOL SIGNATURES ───────────

function ProtocolSignatureVisualizer({ protocolId, activeNodeIdx }) {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.z = clock.getElapsedTime() * 0.65;
    }
  });

  if (activeNodeIdx !== 3) return null;

  return (
    <group ref={groupRef} position={[0, 0, 0.05]}>
      {protocolId === "bb84" && (
        <group scale={0.42}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.52, 0.012, 8, 48]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, Math.PI / 4, 0]}>
            <torusGeometry args={[0.52, 0.012, 8, 48]} />
            <meshStandardMaterial color={COLORS.noise} emissive={COLORS.noise} emissiveIntensity={1.2} />
          </mesh>
        </group>
      )}

      {protocolId === "b92" && (
        <group scale={0.42}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.52, 32, 1, 0, Math.PI]} />
            <meshStandardMaterial color={COLORS.completed} emissive={COLORS.completed} emissiveIntensity={1.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.52, 32, 1, Math.PI, Math.PI]} />
            <meshStandardMaterial color={COLORS.inactive} transparent opacity={0.35} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {protocolId === "e91" && (
        <group scale={0.42}>
          <mesh position={[-0.32, 0, 0]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial color={COLORS.active} emissive={COLORS.active} emissiveIntensity={2} />
          </mesh>
          <mesh position={[0.32, 0, 0]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial color={COLORS.active} emissive={COLORS.active} emissiveIntensity={2} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.008, 0.008, 0.64, 8]} />
            <meshStandardMaterial color={COLORS.active} emissive={COLORS.active} emissiveIntensity={3} />
          </mesh>
        </group>
      )}

      {protocolId === "sixstate" && (
        <group scale={0.42}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.52, 0.01, 8, 48]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" />
          </mesh>
          <mesh rotation={[Math.PI / 2, Math.PI / 4, 0]}>
            <torusGeometry args={[0.52, 0.01, 8, 48]} />
            <meshStandardMaterial color={COLORS.noise} emissive={COLORS.noise} />
          </mesh>
          <mesh rotation={[Math.PI / 2, -Math.PI / 4, 0]}>
            <torusGeometry args={[0.52, 0.01, 8, 48]} />
            <meshStandardMaterial color="#10b981" emissive="#10b981" />
          </mesh>
        </group>
      )}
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
  const protocolId = result?.metrics?.mode || "bb84";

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

  return (
    <div ref={containerRef} className="rounded-lg bg-black/25 flex flex-col relative overflow-hidden">
      
      {/* Canvas Viewport */}
      <div className={isFullscreen ? "relative h-screen w-screen" : "relative h-[48vh] w-full min-h-[420px]"}>
        <Canvas camera={{ position: [0, 0, 4.4], fov: 52 }}>
          <color attach="background" args={["#030510"]} />
          <ambientLight intensity={0.28} />
          <pointLight position={[0, 4, 3]} intensity={8} color={COLORS.active} />
          
          <Stars radius={25} depth={15} count={800} factor={2} saturation={0.5} fade speed={1} />
          <Sparkles count={30} scale={[6, 1.8, 1.8]} size={1.8} speed={0.4} color={COLORS.active} opacity={0.6} />

          {/* 💻 Motherboard Circuit & Processing cards */}
          <CircuitBoard />
          <CircuitTraces activeNodeIdx={activeNodeIdx} />
          
          {/* Dataflow Packet */}
          <DataTracePacket activeNodeIdx={activeNodeIdx} progress={progress} isIdle={isIdle} />

          {/* Central Execution Controller Core */}
          <ExecutionCore active={!isIdle} />

          {/* M-01: Init Specs Node */}
          <ProcessingCard
            label="M-01: Init Specs"
            x={-2.6}
            y={1.2}
            active={activeNodeIdx === 0}
            completed={activeNodeIdx > 0}
          >
            <SpecMatrix active={activeNodeIdx === 0} />
          </ProcessingCard>

          {/* M-02: Key Gen Node */}
          <ProcessingCard
            label="M-02: Key Gen"
            x={-2.6}
            y={0.0}
            active={activeNodeIdx === 1}
            completed={activeNodeIdx > 1}
          >
            {activeNodeIdx >= 1 ? <BinaryStream /> : <Text fontSize={0.06} color="#475569">STANDBY</Text>}
          </ProcessingCard>

          {/* M-03: Encoding Node */}
          <ProcessingCard
            label="M-03: Encoding"
            x={-2.6}
            y={-1.2}
            active={activeNodeIdx === 2}
            completed={activeNodeIdx > 2}
          >
            <PolarizationPlate active={activeNodeIdx === 2} />
          </ProcessingCard>

          {/* M-04: Q-Channel Node */}
          <ProcessingCard
            label="M-04: Q-Channel"
            x={0.0}
            y={0.0}
            active={activeNodeIdx === 3}
            completed={activeNodeIdx > 3}
          >
            <ChannelCore manipulation={manipulation} active={activeNodeIdx === 3} />
            <ProtocolSignatureVisualizer protocolId={protocolId} activeNodeIdx={activeNodeIdx} />
          </ProcessingCard>

          {/* M-05: Verification Node */}
          <ProcessingCard
            label="M-05: Verification"
            x={2.6}
            y={-1.2}
            active={activeNodeIdx === 4}
            completed={activeNodeIdx > 4}
          >
            <SiftingGrid active={activeNodeIdx === 4} />
          </ProcessingCard>

          {/* M-06: QDAE Analysis Node */}
          <ProcessingCard
            label="M-06: QDAE Analyser"
            x={2.6}
            y={0.0}
            active={activeNodeIdx === 5}
            completed={activeNodeIdx > 5}
          >
            <LiveMetricsColumns active={activeNodeIdx >= 5} result={result} />
          </ProcessingCard>

          {/* M-07: Deliver Key Node */}
          <ProcessingCard
            label="M-07: Deliver Key"
            x={2.6}
            y={1.2}
            active={activeNodeIdx === 6}
            completed={activeNodeIdx > 6}
          >
            <LockStatus active={activeNodeIdx >= 6} secure={result?.metrics?.secure} />
          </ProcessingCard>

          <OrbitControls enableZoom={true} enablePan={false} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 3} />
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
