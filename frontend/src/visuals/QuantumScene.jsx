import React, { useMemo, useRef, useState, useEffect, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Stars, Sparkles, Text, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { SIMULATION_STEPS } from "../simulation/simulationSteps.js";

// Color definitions for nodes and visual markers
const COLORS = {
  active: "#2ffcff",       // Cyan glow for active execution elements
  completed: "#6ee7b7",    // Emerald green for completed nodes
  inactive: "#334155",     // Slate for inactive/upcoming nodes
  noise: "#c084fc",        // Light purple for noise
  eavesdrop: "#ff315e",    // Hot pink for eavesdropping
  crc: "#ffd166",          // Yellow for CRC tampering
  trace: "#475569",        // Brighter slate trace color for visibility
};

// Map simulation steps to our 7 Protocol Execution Graph (PEG) nodes aligned linearly at Z = 0
const PEG_NODES = [
  { id: "init", label: "M-01: Init Specs", x: -3.3, y: 0.0, z: 0.0, stepRange: [0, 0], description: "Loads specs and runs pre-execution validation." },
  { id: "key", label: "M-02: Key Gen", x: -2.2, y: 0.0, z: 0.0, stepRange: [1, 2], description: "Prepares random key bits and basis selections." },
  { id: "encode", label: "M-03: Encoding", x: -1.1, y: 0.0, z: 0.0, stepRange: [3, 4], description: "Maps key bits onto physical quantum polarization states." },
  { id: "channel", label: "M-04: Q-Channel", x: 0.0, y: 0.0, z: 0.0, stepRange: [5, 6], description: "Transmits states through fiber with active interference." },
  { id: "verify", label: "M-05: Verification", x: 1.1, y: 0.0, z: 0.0, stepRange: [7, 8], description: "Sifts matching bases and estimates observed channel QBER." },
  { id: "analyze", label: "M-06: QDAE Analyser", x: 2.2, y: 0.0, z: 0.0, stepRange: [9, 9], description: "Computes session trust score and advisory recommendations." },
  { id: "result", label: "M-07: Deliver Key", x: 3.3, y: 0.0, z: 0.0, stepRange: [10, 10], description: "Releases final cryptographic key or aborts transmission." },
];

function getActiveNodeIndex(activeStepId) {
  const stepIdx = SIMULATION_STEPS.findIndex((s) => s.id === activeStepId);
  if (stepIdx === -1) return 0;
  return PEG_NODES.findIndex((node) => stepIdx >= node.stepRange[0] && stepIdx <= node.stepRange[1]);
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

// ────────── CINEMATIC CAMERA DIRECTOR ────────────────────────────────────────

function CameraManager({ activeNode, isIdle }) {
  const { camera, controls } = useThree();
  const lastInteractionTime = useRef(0);
  const currentTarget = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    const handleInteract = () => {
      lastInteractionTime.current = Date.now();
    };
    window.addEventListener("mousedown", handleInteract);
    window.addEventListener("wheel", handleInteract);
    window.addEventListener("touchstart", handleInteract);
    return () => {
      window.removeEventListener("mousedown", handleInteract);
      window.removeEventListener("wheel", handleInteract);
      window.removeEventListener("touchstart", handleInteract);
    };
  }, []);

  useFrame(() => {
    // If the user manually panned/zoomed within the last 5 seconds, suspend auto-tracking
    if (Date.now() - lastInteractionTime.current < 5000) return;

    const targetPos = new THREE.Vector3(0, 0.4, 4.2); // Wide Overview
    const targetLook = new THREE.Vector3(0, 0, 0);

    if (!isIdle && activeNode) {
      // Cinematic zoom: close-up tracking the active node coordinates
      targetPos.set(activeNode.x, activeNode.y + 0.16, activeNode.z + 1.35);
      targetLook.set(activeNode.x, activeNode.y, activeNode.z);
    }

    // Smoothly interpolate position
    camera.position.lerp(targetPos, 0.05);

    // Smoothly interpolate target direction
    if (controls) {
      controls.target.lerp(targetLook, 0.05);
      controls.update();
    } else {
      currentTarget.current.lerp(targetLook, 0.05);
      camera.lookAt(currentTarget.current);
    }
  });

  return null;
}

// ────────── DYNAMIC SPORTLIGHT TRACKER ───────────────────────────────────────

function DynamicActiveLight({ activeNode, isIdle }) {
  const lightRef = useRef();

  useFrame(() => {
    if (lightRef.current) {
      let targetX = 0;
      let targetZ = 2.0;
      let targetIntensity = 12.0;

      if (!isIdle && activeNode) {
        targetX = activeNode.x;
        targetZ = activeNode.z + 1.2;
        targetIntensity = 32.0; // Dynamic spotlight focus during processing
      }

      lightRef.current.position.x = THREE.MathUtils.lerp(lightRef.current.position.x, targetX, 0.06);
      lightRef.current.position.z = THREE.MathUtils.lerp(lightRef.current.position.z, targetZ, 0.06);
      lightRef.current.intensity = THREE.MathUtils.lerp(lightRef.current.intensity, targetIntensity, 0.06);
    }
  });

  return (
    <spotLight
      ref={lightRef}
      position={[0, 4, 2]}
      intensity={12}
      angle={0.52}
      penumbra={0.9}
      color="#ffffff"
    />
  );
}

// ────────── 3D SCENIC SCAFFOLD CAGE ──────────────────────────────────────────

function CircuitScaffolding() {
  return (
    <group>
      {/* Bounding box grid cage to anchor the space layout */}
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[7.8, 2.0, 1.4]} />
        <meshStandardMaterial color="#0f172a" wireframe transparent opacity={0.06} />
      </mesh>
    </group>
  );
}

// ────────── 3D CYLINDER CONNECTOR FOR SPATIAL DATA BUS ───────────────────────

function Connector3D({ start, end, active, color }) {
  const meshRef = useRef();

  useEffect(() => {
    if (meshRef.current) {
      const vStart = new THREE.Vector3(...start);
      const vEnd = new THREE.Vector3(...end);
      const direction = new THREE.Vector3().subVectors(vEnd, vStart);
      const length = direction.length();
      
      const up = new THREE.Vector3(0, 1, 0);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(up, direction.clone().normalize());
      
      meshRef.current.position.copy(vStart.clone().add(direction.clone().multiplyScalar(0.5)));
      meshRef.current.quaternion.copy(quaternion);
      meshRef.current.scale.set(1, length, 1);
    }
  }, [start, end]);

  return (
    <mesh ref={meshRef}>
      <cylinderGeometry args={[0.038, 0.038, 1, 8]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={active ? 2.5 : 0.35}
        roughness={0.2}
        metalness={0.8}
      />
    </mesh>
  );
}

function CircuitTraces({ activeNodeIdx }) {
  // Routes data flows sequentially in 3D: M-01 -> M-02 -> M-03 -> M-04 -> M-05 -> M-06 -> M-07
  const traces = useMemo(() => [
    { start: [-3.3, 0.0, 0.0], end: [-2.2, 0.0, 0.0], activeIdx: 1 },
    { start: [-2.2, 0.0, 0.0], end: [-1.1, 0.0, 0.0], activeIdx: 2 },
    { start: [-1.1, 0.0, 0.0], end: [0.0, 0.0, 0.0], activeIdx: 3 },
    { start: [0.0, 0.0, 0.0], end: [1.1, 0.0, 0.0], activeIdx: 4 },
    { start: [1.1, 0.0, 0.0], end: [2.2, 0.0, 0.0], activeIdx: 5 },
    { start: [2.2, 0.0, 0.0], end: [3.3, 0.0, 0.0], activeIdx: 6 },
  ], []);

  return (
    <group>
      {traces.map((t, idx) => {
        const isActive = activeNodeIdx >= t.activeIdx;
        const color = isActive ? getPacketColor(t.activeIdx) : COLORS.trace;
        return (
          <Connector3D
            key={idx}
            start={t.start}
            end={t.end}
            active={isActive}
            color={color}
          />
        );
      })}
    </group>
  );
}

// ────────── FLOWING DATA TRACE PACKET ───────────

function DataTracePacket({ activeNodeIdx, progress, isIdle }) {
  const packetRef = useRef();

  useFrame(() => {
    if (isIdle || !packetRef.current) {
      if (packetRef.current) packetRef.current.position.set(-999, -999, 0);
      return;
    }

    const startNode = PEG_NODES[activeNodeIdx === 0 ? 0 : activeNodeIdx - 1];
    const endNode = PEG_NODES[activeNodeIdx];
    
    // In step 0, flow from Execution Core to InitSpecs
    const startX = activeNodeIdx === 0 ? 0.0 : startNode.x;
    const startY = activeNodeIdx === 0 ? 1.25 : startNode.y;
    const startZ = activeNodeIdx === 0 ? -0.16 : startNode.z;

    const endX = endNode.x;
    const endY = endNode.y;
    const endZ = endNode.z;

    const p = progress / 100;
    const currentX = startX + (endX - startX) * p;
    const currentY = startY + (endY - startY) * p;
    const currentZ = startZ + (endZ - startZ) * p;

    packetRef.current.position.set(currentX, currentY, currentZ);
  });

  const packetColor = getPacketColor(activeNodeIdx);

  return (
    <mesh ref={packetRef} position={[-999, -999, 0]}>
      <sphereGeometry args={[0.09, 16, 16]} />
      <meshStandardMaterial color={packetColor} emissive={packetColor} emissiveIntensity={3.5} roughness={0.1} />
    </mesh>
  );
}

// ────────── SOLID 3D CHIP SOCKETS (COMPUTE MODULE MODULES) ───────────────────

function ProcessingChip({ label, x, y, z, active, completed, children }) {
  const capRef = useRef();
  
  useFrame(({ clock }) => {
    if (capRef.current) {
      capRef.current.material.emissiveIntensity = active
        ? 1.5 + Math.sin(clock.getElapsedTime() * 6) * 0.4
        : completed
        ? 0.5
        : 0.1;
    }
  });

  const activeColor = active ? COLORS.active : completed ? COLORS.completed : COLORS.inactive;

  return (
    <group position={[x, y, z]}>
      {/* Solid 3D Wafer Block - Bright Metallic Silver Plate */}
      <mesh>
        <boxGeometry args={[1.08, 0.94, 0.16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.1} metalness={0.9} />
      </mesh>

      {/* Dark LCD screen inset in the center of the silver plate for contrast */}
      <mesh position={[0, 0, 0.082]}>
        <planeGeometry args={[0.98, 0.84]} />
        <meshStandardMaterial color="#020617" roughness={0.1} metalness={0.9} />
      </mesh>

      {/* Glowing 3D socket outline cover */}
      <mesh position={[0, 0, 0.084]}>
        <boxGeometry args={[1.04, 0.9, 0.01]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.9} wireframe />
      </mesh>

      {/* Glowing chip cap indicator */}
      <mesh ref={capRef} position={[0, 0.45, 0]}>
        <boxGeometry args={[0.82, 0.04, 0.08]} />
        <meshStandardMaterial color={activeColor} emissive={activeColor} emissiveIntensity={0.5} roughness={0.2} />
      </mesh>

      {/* Internal solid components */}
      <group position={[0, 0.08, 0.09]}>
        {children}
      </group>

      {/* 3D Floating Title label - Bold bright white */}
      <Text position={[0, -0.36, 0.1]} fontSize={0.07} color={active ? "#ffffff" : "#94a3b8"}>
        {label}
      </Text>
    </group>
  );
}

// ────────── SOLID 3D SUB-MODULE PROCESSING COMPONENTS ────────────────────────

function SpecMatrix({ active, protocolId }) {
  const loadBar = useRef();

  useFrame(({ clock }) => {
    if (loadBar.current && active) {
      loadBar.current.scale.y = 0.1 + (Math.sin(clock.getElapsedTime() * 5) + 1) * 0.45;
    } else if (loadBar.current) {
      loadBar.current.scale.y = 0.1;
    }
  });

  const qberLimit = protocolId === "sixstate" ? "16.7%" : protocolId === "b92" ? "25%" : "11.0%";
  const basisCount = protocolId === "sixstate" ? "3" : protocolId === "b92" ? "1" : "2";

  return (
    <group position={[0, -0.04, 0]}>
      {/* 3D memory bank loading cylinder */}
      <mesh ref={loadBar} position={[-0.26, 0.06, 0.04]} scale={[1, 0.1, 1]}>
        <cylinderGeometry args={[0.022, 0.022, 0.28, 8]} />
        <meshStandardMaterial color={active ? COLORS.active : COLORS.inactive} emissive={active ? COLORS.active : "#000000"} />
      </mesh>
      
      <group position={[0.05, 0.0, 0.08]}>
        <Text fontSize={0.052} color="#ffffff" position={[0, 0.14, 0]}>
          {`LDR: ${protocolId.toUpperCase()}.JSON`}
        </Text>
        <Text fontSize={0.046} color={active ? COLORS.active : "#ffffff"} position={[0, 0.06, 0]}>
          {`BASES: ${basisCount}`}
        </Text>
        <Text fontSize={0.046} color={active ? COLORS.active : "#ffffff"} position={[0, -0.02, 0]}>
          {`QBER THR: ${qberLimit}`}
        </Text>
        <Text fontSize={0.046} color={active ? COLORS.active : "#ffffff"} position={[0, -0.1, 0]}>
          PACKET: 256b
        </Text>
      </group>
    </group>
  );
}

function BinaryStream({ active }) {
  const [entropy, setEntropy] = useState(99.8);
  const gridRef = useRef();

  useFrame(({ clock }) => {
    if (!active) return;
    setEntropy(98.5 + Math.sin(clock.getElapsedTime() * 10) * 1.3);
    if (gridRef.current) {
      gridRef.current.rotation.z = clock.getElapsedTime() * 0.5;
    }
  });

  return (
    <group position={[0, -0.02, 0]}>
      {/* 3D Entropy grid matrix */}
      <mesh ref={gridRef} position={[0, 0.1, 0]}>
        <ringGeometry args={[0.08, 0.12, 6]} />
        <meshStandardMaterial color={active ? COLORS.active : COLORS.inactive} wireframe />
      </mesh>

      <group position={[0, -0.1, 0.08]}>
        <Text fontSize={0.045} color={active ? COLORS.active : "#ffffff"} position={[0, 0.1, 0]}>
          {`ENTROPY: ${active ? entropy.toFixed(2) : "0.00"}%`}
        </Text>
        <Text fontSize={0.046} color={active ? "#38bdf8" : "#ffffff"} position={[0, 0.02, 0]}>
          Alice: 1 0 1 1 0 1
        </Text>
        <Text fontSize={0.046} color={active ? "#38bdf8" : "#ffffff"} position={[0, -0.06, 0]}>
          Bob:   1 0 1 1 0 1
        </Text>
      </group>
    </group>
  );
}

// Basis Polarization Plate
function PolarizationPlate({ active }) {
  const vectorRef = useRef();
  
  useFrame(({ clock }) => {
    if (vectorRef.current && active) {
      vectorRef.current.rotation.z = Math.floor(clock.getElapsedTime() * 2) * (Math.PI / 4);
    }
  });

  return (
    <group position={[0, -0.02, 0]}>
      {/* 3D Basis mapping vector arrow */}
      <group position={[0, 0.08, 0]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 0.02, 24]} />
          <meshStandardMaterial color="#020617" roughness={0.8} />
        </mesh>
        <mesh ref={vectorRef} position={[0, 0, 0.012]}>
          <boxGeometry args={[0.018, 0.16, 0.01]} />
          <meshStandardMaterial color={active ? COLORS.active : COLORS.inactive} emissive={active ? COLORS.active : "#000000"} />
        </mesh>
      </group>
      
      <group position={[0, -0.12, 0.08]}>
        <Text fontSize={0.045} color={active ? "#a78bfa" : "#ffffff"} position={[0, 0.06, 0]}>
          Bit: 1 ➔ Basis: × ➔ |↗⟩
        </Text>
        <Text fontSize={0.045} color={active ? "#a78bfa" : "#ffffff"} position={[0, 0.0, 0]}>
          Bit: 0 ➔ Basis: + ➔ |0⟩
        </Text>
      </group>
    </group>
  );
}

function ChannelCore({ manipulation, active }) {
  const qubitRef = useRef();
  const cloneRef = useRef();
  const splitterRef = useRef();

  const isEavesdropped = active && manipulation === "eavesdrop";

  useFrame(({ clock }) => {
    if (!active) {
      if (qubitRef.current) qubitRef.current.position.set(-999, 0, 0);
      if (cloneRef.current) cloneRef.current.position.set(-999, 0, 0);
      return;
    }

    const t = clock.getElapsedTime();
    const x = -0.34 + ((t * 0.45) % 0.68);
    
    if (qubitRef.current) {
      qubitRef.current.position.x = x;
      qubitRef.current.position.y = manipulation === "quantum-noise" ? Math.sin(t * 20) * 0.06 : 0;
      
      if (isEavesdropped && x >= 0) {
        qubitRef.current.rotation.z = Math.PI / 4;
      } else {
        qubitRef.current.rotation.z = 0;
      }
    }

    if (cloneRef.current) {
      if (isEavesdropped && x >= 0) {
        cloneRef.current.position.set(x * 0.5, 0.08 + x * 0.15, 0.04);
      } else {
        cloneRef.current.position.set(-999, 0, 0);
      }
    }

    if (splitterRef.current) {
      const targetY = isEavesdropped ? 0.08 : 0.45;
      splitterRef.current.position.y = THREE.MathUtils.lerp(splitterRef.current.position.y, targetY, 0.08);
    }
  });

  return (
    <group position={[0, 0.02, 0]}>
      {/* 3D semi-transparent glass waveguide conduit */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0.02]}>
        <cylinderGeometry args={[0.07, 0.07, 0.76, 16]} />
        <meshStandardMaterial color="#111827" transparent opacity={0.4} roughness={0.1} metalness={0.9} />
      </mesh>

      {/* 3D Beam Splitter (slides into conduit under active interception) */}
      <group ref={splitterRef} position={[0, 0.45, 0.06]}>
        <mesh>
          <boxGeometry args={[0.15, 0.15, 0.1]} />
          <meshStandardMaterial color={COLORS.eavesdrop} roughness={0.2} metalness={0.8} />
        </mesh>
        <Text position={[0, 0.12, 0]} fontSize={0.038} color={COLORS.eavesdrop}>3D BEAM SPLITTER</Text>
      </group>

      {manipulation === "quantum-noise" && active && (
        <Text position={[0, 0.12, 0.08]} fontSize={0.038} color={COLORS.noise}>NOISE DISTURBANCE</Text>
      )}

      {manipulation === "crc-tamper" && active && (
        <Text position={[0, 0.12, 0.08]} fontSize={0.038} color={COLORS.crc}>CRC ALTERATION</Text>
      )}

      {/* Traveling Qubits inside conduit */}
      <group ref={qubitRef} position={[-999, 0, 0.04]}>
        <mesh>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshStandardMaterial color={isEavesdropped ? COLORS.eavesdrop : COLORS.active} emissive={isEavesdropped ? COLORS.eavesdrop : COLORS.active} />
        </mesh>
        {/* Spin vector */}
        <mesh position={[0, 0, 0.04]}>
          <cylinderGeometry args={[0.008, 0.008, 0.1, 8]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>

      {/* Diverted Split clone photon */}
      <group ref={cloneRef} position={[-999, 0, 0.04]}>
        <mesh>
          <sphereGeometry args={[0.035, 16, 16]} />
          <meshStandardMaterial color={COLORS.eavesdrop} emissive={COLORS.eavesdrop} />
        </mesh>
      </group>
    </group>
  );
}

function SiftingGrid({ active }) {
  return (
    <group position={[0, 0.02, 0]}>
      {/* 3D Sifting Indicator lights */}
      <group position={[0, 0.1, 0.04]}>
        <mesh position={[-0.24, 0, 0]}>
          <boxGeometry args={[0.08, 0.06, 0.04]} />
          <meshStandardMaterial color={active ? COLORS.completed : COLORS.inactive} emissive={active ? COLORS.completed : "#000000"} />
        </mesh>
        <mesh position={[-0.08, 0, 0]}>
          <boxGeometry args={[0.08, 0.06, 0.04]} />
          <meshStandardMaterial color={active ? "#ef4444" : COLORS.inactive} emissive={active ? "#ef4444" : "#000000"} />
        </mesh>
        <mesh position={[0.08, 0, 0]}>
          <boxGeometry args={[0.08, 0.06, 0.04]} />
          <meshStandardMaterial color={active ? "#ef4444" : COLORS.inactive} emissive={active ? "#ef4444" : "#000000"} />
        </mesh>
        <mesh position={[0.24, 0, 0]}>
          <boxGeometry args={[0.08, 0.06, 0.04]} />
          <meshStandardMaterial color={active ? COLORS.completed : COLORS.inactive} emissive={active ? COLORS.completed : "#000000"} />
        </mesh>
      </group>

      <group position={[0, -0.06, 0.08]}>
        <Text fontSize={0.044} color="#ffffff" position={[0, 0.05, 0]}>SIFTING MATRIX</Text>
        <Text fontSize={0.046} color={active ? COLORS.active : "#ffffff"} position={[0, 0.0, 0]}>
          Alice: + × + ×
        </Text>
        <Text fontSize={0.046} color={active ? COLORS.active : "#ffffff"} position={[0, -0.05, 0]}>
          Bob:   + + × ×
        </Text>
      </group>
      
      <group position={[0, -0.2, 0.08]}>
        <Text fontSize={0.042} color={active ? COLORS.completed : "#ffffff"}>
          COMPARED: 128 | MATCHED: 64
        </Text>
      </group>
    </group>
  );
}

function LiveMetricsColumns({ active, result }) {
  const qberRef = useRef();
  const trustRef = useRef();
  const rateRef = useRef();

  const displayedMetrics = useMemo(() => {
    // If result has metrics, use them, but fallback safely to prevent crashing
    const m = (result && result.metrics) ? result.metrics : {};
    return {
      qber: typeof m.qber === "number" ? m.qber : (typeof m.errorRate === "number" ? m.errorRate / 100 : 0.04),
      trust_score: typeof m.trust_score === "number" ? m.trust_score : (typeof m.quantumStability === "number" ? m.quantumStability : 95),
      key_generation_rate: typeof m.key_generation_rate === "number" ? m.key_generation_rate : (typeof m.keyRate === "number" ? m.keyRate : 0.45)
    };
  }, [result]);

  useFrame(() => {
    if (!active) {
      if (qberRef.current) qberRef.current.scale.y = 0.1;
      if (trustRef.current) trustRef.current.scale.y = 0.1;
      if (rateRef.current) rateRef.current.scale.y = 0.1;
      return;
    }

    const targetQberHeight = Math.max(0.1, displayedMetrics.qber * 2.2); 
    const targetTrustHeight = Math.max(0.1, (displayedMetrics.trust_score / 100) * 0.42);
    const targetRateHeight = Math.max(0.1, (displayedMetrics.key_generation_rate || 0.4) * 0.42);

    if (qberRef.current) {
      qberRef.current.scale.y = THREE.MathUtils.lerp(qberRef.current.scale.y, targetQberHeight, 0.08);
      qberRef.current.position.y = -0.18 + (qberRef.current.scale.y / 2);
    }
    if (trustRef.current) {
      trustRef.current.scale.y = THREE.MathUtils.lerp(trustRef.current.scale.y, targetTrustHeight, 0.08);
      trustRef.current.position.y = -0.18 + (trustRef.current.scale.y / 2);
    }
    if (rateRef.current) {
      rateRef.current.scale.y = THREE.MathUtils.lerp(rateRef.current.scale.y, targetRateHeight, 0.08);
      rateRef.current.position.y = -0.18 + (rateRef.current.scale.y / 2);
    }
  });

  return (
    <group position={[0, -0.02, 0]}>
      {/* QBER Column */}
      <mesh ref={qberRef} position={[-0.15, -0.18, 0.04]} scale={[1, 0.1, 1]}>
        <boxGeometry args={[0.06, 1, 0.06]} />
        <meshStandardMaterial color="#ff315e" emissive="#ff315e" emissiveIntensity={active ? 1.5 : 0.1} roughness={0.3} metalness={0.7} />
      </mesh>
      <Text position={[-0.15, 0.08, 0.1]} fontSize={0.044} color="#ff315e">
        {active ? `${(displayedMetrics.qber * 100).toFixed(0)}%` : "0%"}
      </Text>
      <Text position={[-0.15, -0.23, 0.1]} fontSize={0.046} color="#ffffff">QBER</Text>

      {/* Trust Column */}
      <mesh ref={trustRef} position={[0, -0.18, 0.04]} scale={[1, 0.1, 1]}>
        <boxGeometry args={[0.06, 1, 0.06]} />
        <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={active ? 1.5 : 0.1} roughness={0.3} metalness={0.7} />
      </mesh>
      <Text position={[0, 0.08, 0.1]} fontSize={0.044} color="#10b981">
        {active ? `${displayedMetrics.trust_score.toFixed(0)}%` : "100%"}
      </Text>
      <Text position={[0, -0.23, 0.1]} fontSize={0.046} color="#ffffff">TRST</Text>

      {/* Key Rate Column */}
      <mesh ref={rateRef} position={[0.15, -0.18, 0.04]} scale={[1, 0.1, 1]}>
        <boxGeometry args={[0.06, 1, 0.06]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={active ? 1.5 : 0.1} roughness={0.3} metalness={0.7} />
      </mesh>
      <Text position={[0.15, 0.08, 0.1]} fontSize={0.044} color="#38bdf8">
        {active ? (displayedMetrics.key_generation_rate || 0.45).toFixed(2) : "0.0"}
      </Text>
      <Text position={[0.15, -0.23, 0.1]} fontSize={0.046} color="#ffffff">RATE</Text>
    </group>
  );
}

function LockStatus({ active, secure, finalized }) {
  const coreRef = useRef();
  const domeRef = useRef();

  useFrame(({ clock }) => {
    if (coreRef.current && active) {
      coreRef.current.rotation.y = clock.getElapsedTime() * 1.5;
    }
    if (domeRef.current && finalized) {
      domeRef.current.material.opacity = 0.22 + Math.sin(clock.getElapsedTime() * 5) * 0.06;
    }
  });

  const isSecure = secure;
  const isFinal = finalized;
  const statusColor = !isFinal ? COLORS.inactive : isSecure ? COLORS.completed : COLORS.eavesdrop;

  return (
    <group position={[0, -0.02, 0]}>
      {/* 3D Cryptographic key hub die */}
      <mesh ref={coreRef} position={[0, 0.04, 0.04]}>
        <cylinderGeometry args={[0.08, 0.08, 0.12, 6]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={isFinal ? 1.5 : 0.2} metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Holographic Shield Dome */}
      {isFinal && (
        <mesh ref={domeRef} position={[0, 0.04, 0.04]}>
          <sphereGeometry args={[0.22, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={statusColor} transparent opacity={0.25} wireframe />
        </mesh>
      )}
      
      <group position={[0, -0.16, 0.1]}>
        <Text fontSize={0.044} color={isFinal ? (isSecure ? COLORS.completed : COLORS.eavesdrop) : "#ffffff"}>
          {isFinal ? (isSecure ? "SESSION SECURE" : "SESSION ABORTED") : "WAITING RESULT"}
        </Text>
      </group>
    </group>
  );
}

// ────────── CENTRAL 3D EXECUTION CONTROLLER TOWER ──────────────────────────────

function ExecutionCore({ active, activeNodeIdx, protocolId }) {
  const laserRef = useRef();

  const activeNode = PEG_NODES[activeNodeIdx] || PEG_NODES[0];
  const vStart = useMemo(() => new THREE.Vector3(0.0, 1.25, -0.16), []);

  useFrame(({ clock }) => {
    if (laserRef.current && active) {
      laserRef.current.material.opacity = 0.45 + Math.sin(clock.getElapsedTime() * 8) * 0.25;
      
      const vEnd = new THREE.Vector3(activeNode.x, activeNode.y, activeNode.z);
      const direction = new THREE.Vector3().subVectors(vEnd, vStart);
      const length = direction.length();
      
      const up = new THREE.Vector3(0, 1, 0);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(up, direction.clone().normalize());
      
      laserRef.current.position.copy(vStart.clone().add(direction.clone().multiplyScalar(0.5)));
      laserRef.current.quaternion.copy(quaternion);
      laserRef.current.scale.set(1, length, 1);
    }
  });

  return (
    <group>
      {/* 3D Controller Main Tower Body */}
      <group position={[0.0, 1.25, -0.16]}>
        <mesh>
          <boxGeometry args={[1.6, 0.54, 0.16]} />
          <meshStandardMaterial color="#0c1126" roughness={0.4} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.082]}>
          <boxGeometry args={[1.56, 0.5, 0.01]} />
          <meshStandardMaterial color={active ? COLORS.active : COLORS.inactive} wireframe />
        </mesh>

        <group position={[0, 0, 0.09]}>
          <Text position={[0, 0.14, 0]} fontSize={0.065} color="#94a3b8">
            [Q-SECCOM EXECUTION CONTROL]
          </Text>
          <Text position={[0, 0.01, 0]} fontSize={0.068} color="#ffffff">
            {`ENGINE: ${active ? "RUNNING" : "STANDBY"}`}
          </Text>
          <Text position={[0, -0.12, 0]} fontSize={0.064} color={active ? COLORS.active : "#475569"}>
            {`ACTIVE MODULE: ${protocolId.toUpperCase()}`}
          </Text>
        </group>
      </group>

      {/* Solid 3D Laser Beam Conduit in 3D */}
      {active && (
        <mesh ref={laserRef}>
          <cylinderGeometry args={[0.014, 0.014, 1, 8]} />
          <meshStandardMaterial
            color={COLORS.active}
            emissive={COLORS.active}
            emissiveIntensity={3.0}
            transparent
            opacity={0.65}
          />
        </mesh>
      )}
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
    <group ref={groupRef} position={[0, 0.02, 0.12]}>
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
        <Canvas camera={{ position: [0, 0.4, 4.2], fov: 52 }}>
          <color attach="background" args={["#060814"]} />
          <ambientLight intensity={0.88} />
          <pointLight position={[-2, 3, 2]} intensity={18} color="#ffffff" />
          <pointLight position={[2, 3, 2]} intensity={18} color={COLORS.active} />
          <directionalLight position={[0, 5, 4]} intensity={2.5} color="#ffffff" />
          
          {/* Dynamic follow-light and cinematic camera director */}
          <DynamicActiveLight activeNode={activeNode} isIdle={isIdle} />
          <CameraManager activeNode={activeNode} isIdle={isIdle} />

          <Stars radius={25} depth={15} count={800} factor={2} saturation={0.5} fade speed={1} />
          <Sparkles count={30} scale={[6, 1.8, 1.8]} size={1.8} speed={0.4} color={COLORS.active} opacity={0.6} />

          {/* 💻 Solid 3D Scaffolding Scaffold Frame & Circuit buses */}
          <CircuitScaffolding />
          <CircuitTraces activeNodeIdx={activeNodeIdx} />
          
          {/* Dataflow Packet */}
          <DataTracePacket activeNodeIdx={activeNodeIdx} progress={progress} isIdle={isIdle} />

          {/* Central Execution Controller Core */}
          <ExecutionCore active={!isIdle} activeNodeIdx={activeNodeIdx} protocolId={protocolId} />

          {/* M-01: Init Specs Node */}
          <ProcessingChip
            label="M-01: Init Specs"
            x={-3.3}
            y={0.0}
            z={0.0}
            active={activeNodeIdx === 0}
            completed={activeNodeIdx > 0}
          >
            <SpecMatrix active={activeNodeIdx === 0} protocolId={protocolId} />
          </ProcessingChip>

          {/* M-02: Key Gen Node */}
          <ProcessingChip
            label="M-02: Key Gen"
            x={-2.2}
            y={0.0}
            z={0.0}
            active={activeNodeIdx === 1}
            completed={activeNodeIdx > 1}
          >
            <BinaryStream active={activeNodeIdx === 1} />
          </ProcessingChip>

          {/* M-03: Encoding Node */}
          <ProcessingChip
            label="M-03: Encoding"
            x={-1.1}
            y={0.0}
            z={0.0}
            active={activeNodeIdx === 2}
            completed={activeNodeIdx > 2}
          >
            <PolarizationPlate active={activeNodeIdx === 2} />
          </ProcessingChip>

          {/* M-04: Q-Channel Node */}
          <ProcessingChip
            label="M-04: Q-Channel"
            x={0.0}
            y={0.0}
            z={0.0}
            active={activeNodeIdx === 3}
            completed={activeNodeIdx > 3}
          >
            <ChannelCore manipulation={manipulation} active={activeNodeIdx === 3} />
            <ProtocolSignatureVisualizer protocolId={protocolId} activeNodeIdx={activeNodeIdx} />
          </ProcessingChip>

          {/* M-05: Verification Node */}
          <ProcessingChip
            label="M-05: Verification"
            x={1.1}
            y={0.0}
            z={0.0}
            active={activeNodeIdx === 4}
            completed={activeNodeIdx > 4}
          >
            <SiftingGrid active={activeNodeIdx === 4} />
          </ProcessingChip>

          {/* M-06: QDAE Analysis Node */}
          <ProcessingChip
            label="M-06: QDAE Analyser"
            x={2.2}
            y={0.0}
            z={0.0}
            active={activeNodeIdx === 5}
            completed={activeNodeIdx > 5}
          >
            <LiveMetricsColumns active={activeNodeIdx >= 5} result={result} />
          </ProcessingChip>

          {/* M-07: Deliver Key Node */}
          <ProcessingChip
            label="M-07: Deliver Key"
            x={3.3}
            y={0.0}
            z={0.0}
            active={activeNodeIdx === 6}
            completed={activeNodeIdx > 6}
          >
            <LockStatus active={activeNodeIdx >= 6} secure={result?.metrics?.secure} finalized={finalized} />
          </ProcessingChip>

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
