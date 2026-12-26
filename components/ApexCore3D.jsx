"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function ApexChiefHumanoid({ externalState, handCoords }) {
  const groupRef = useRef();
  const linesRef = useRef();
  const dustRef = useRef();
  const coreFaceRef = useRef();

  const { contourLines, dustPos, dustCol, faceCorePos, faceCoreCol, veinsLines } = useMemo(() => {
    const cLines = [];
    const dPos = [], dCol = [];
    const fPos = [], fCol = [];
    const vLines = [];

    const ciano = new THREE.Color("#00d8ff");
    const blu = new THREE.Color("#0066ff");
    const oro = new THREE.Color("#ff9900");
    const ambra = new THREE.Color("#ff5500");

    // 1. Anelli topografici orizzontali del busto, collo e testa (stile scanner 3D)
    const rings = 58;
    const segs = 64;
    for (let r = 0; r < rings; r++) {
      const t = r / (rings - 1); // 0 = base petto, 1 = cima testa
      const y = -1.65 + t * 2.85;
      let rx = 0.5, rz = 0.35;

      if (t < 0.36) {
        // Spalle e torace
        const st = t / 0.36;
        rx = 1.38 - Math.pow(st, 1.8) * 0.96;
        rz = 0.56 - Math.pow(st, 1.8) * 0.24;
      } else if (t < 0.48) {
        // Collo
        const nt = (t - 0.36) / 0.12;
        rx = 0.42 - Math.sin(nt * Math.PI) * 0.04;
        rz = 0.32;
      } else {
        // Testa liscia anatomica
        const ht = (t - 0.48) / 0.52;
        const angle = (ht - 0.5) * Math.PI;
        const jaw = ht < 0.45 ? 0.72 + (ht / 0.45) * 0.28 : 1.0;
        rx = Math.cos(angle) * 0.66 * jaw;
        rz = Math.cos(angle) * 0.74 * jaw;
      }

      for (let s = 0; s < segs; s++) {
        const a1 = (s / segs) * Math.PI * 2;
        const a2 = ((s + 1) / segs) * Math.PI * 2;
        cLines.push(
          Math.cos(a1) * rx, y, Math.sin(a1) * rz,
          Math.cos(a2) * rx, y, Math.sin(a2) * rz
        );
      }
    }

    // 2. Pulviscolo luminoso ciano che evapora sopra la testa e sulle spalle
    for (let i = 0; i < 1400; i++) {
      const topBias = Math.random() > 0.35;
      if (topBias) {
        const a = Math.random() * Math.PI * 2;
        const rad = Math.random() * 0.72;
        const y = 0.85 + Math.random() * 0.75;
        dPos.push(Math.cos(a) * rad, y, Math.sin(a) * rad * 0.8);
      } else {
        const side = Math.random() > 0.5 ? 1 : -1;
        const x = side * (0.45 + Math.random() * 1.1);
        const y = -0.65 - Math.random() * 1.0;
        const z = (Math.random() - 0.5) * 0.7;
        dPos.push(x, y, z);
      }
      const c = Math.random() > 0.3 ? ciano : blu;
      dCol.push(c.r, c.g, c.b);
    }

    // 3. Nucleo energetico arancione/oro al centro del volto
    for (let i = 0; i < 950; i++) {
      const r = Math.pow(Math.random(), 0.65) * 0.48;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const x = r * Math.sin(phi) * Math.cos(theta) * 0.88;
      const y = r * Math.cos(phi) * 1.05 + 0.46;
      const z = 0.42 + Math.abs(r * Math.sin(phi) * Math.sin(theta)) * 0.38;
      fPos.push(x, y, z);
      const mix = r < 0.22 ? oro : ambra;
      fCol.push(mix.r, mix.g, mix.b);
    }

    // 4. Venature energetiche dorate che scendono lungo il collo
    const branches = [
      [0, 0.05, 0.36, 0, -0.55, 0.35, -0.25, -1.15, 0.42],
      [0, -0.55, 0.35, 0.28, -1.18, 0.42, 0.45, -1.45, 0.46],
      [-0.08, -0.35, 0.35, -0.18, -0.85, 0.38, -0.42, -1.35, 0.44],
      [0.08, -0.4, 0.35, 0.15, -0.9, 0.38, 0.05, -1.4, 0.45]
    ];
    branches.forEach((b) => {
      vLines.push(b[0], b[1], b[2], b[3], b[4], b[5], b[3], b[4], b[5], b[6], b[7], b[8]);
    });

    return {
      contourLines: new Float32Array(cLines),
      dustPos: new Float32Array(dPos),
      dustCol: new Float32Array(dCol),
      faceCorePos: new Float32Array(fPos),
      faceCoreCol: new Float32Array(fCol),
      veinsLines: new Float32Array(vLines)
    };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      if (handCoords.active) {
        groupRef.current.position.x += (handCoords.x * 0.8 - groupRef.current.position.x) * 0.1;
        groupRef.current.rotation.y += (handCoords.x * 0.85 - groupRef.current.rotation.y) * 0.1;
      } else {
        groupRef.current.position.x += (0 - groupRef.current.position.x) * 0.06;
        groupRef.current.rotation.y = Math.sin(t * 0.5) * 0.18;
      }
      groupRef.current.position.y = Math.sin(t * 1.2) * 0.03;
    }

    if (coreFaceRef.current) {
      const pulse =
        externalState === "speaking" ? 1 + Math.sin(t * 14) * 0.16 :
        externalState === "thinking" ? 1 + Math.sin(t * 7) * 0.1 :
        1 + Math.sin(t * 2) * 0.04;
      coreFaceRef.current.scale.set(pulse, pulse, pulse);
    }

    if (dustRef.current) {
      dustRef.current.rotation.y = t * 0.08;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Linee topografiche ciano del busto e della testa */}
      <lineSegments ref={linesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={contourLines.length / 3} array={contourLines} itemSize={3} />
        </bufferGeometry>
        <lineBasicMaterial color="#00d8ff" transparent opacity={0.34} blending={THREE.AdditiveBlending} />
      </lineSegments>

      {/* Pulviscolo luminoso attorno alla testa e alle spalle */}
      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={dustPos.length / 3} array={dustPos} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={dustCol.length / 3} array={dustCol} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.024} vertexColors transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>

      {/* Nucleo energetico arancione/oro nel volto */}
      <points ref={coreFaceRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={faceCorePos.length / 3} array={faceCorePos} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={faceCoreCol.length / 3} array={faceCoreCol} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.038} vertexColors transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>

      {/* Venature energetiche dorate sul collo */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={veinsLines.length / 3} array={veinsLines} itemSize={3} />
        </bufferGeometry>
        <lineBasicMaterial color="#ff9900" transparent opacity={0.85} blending={THREE.AdditiveBlending} />
      </lineSegments>
    </group>
  );
}

export default function ApexCore3D({ state = "idle", phase = "idle" }) {
  const [liveState, setLiveState] = useState(state || phase || "idle");
  const [handCoords, setHandCoords] = useState({ active: false, x: 0, y: 0 });
  useEffect(() => {
    const onState = (e) => { if (e?.detail) setLiveState(e.detail); };
    const onHand = (e) => { if (e?.detail) setHandCoords(e.detail); };
    window.addEventListener("apex-state-change", onState);
    window.addEventListener("apex-hand-move", onHand);
    return () => { window.removeEventListener("apex-state-change", onState); window.removeEventListener("apex-hand-move", onHand); };
  }, []);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.05, 3.8], fov: 44 }} gl={{ antialias: false, powerPreference: "high-performance" }}>
        <ApexChiefHumanoid externalState={liveState} handCoords={handCoords} />
      </Canvas>
    </div>
  );
}
