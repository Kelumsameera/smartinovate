"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Decorative WebGL backdrop: a slowly drifting field of connected nodes,
 * suggesting networks and connected devices. Purely ornamental (aria-hidden by parent).
 * DPR is capped, and rendering stops while the hero is off-screen.
 */
const COUNT = 90;
const LINK = 1.25;

function Field() {
  const group = useRef(null);
  const { points, lines } = useMemo(() => {
    const rand = mulberry32(7);
    const pos = [];
    for (let i = 0; i < COUNT; i++) pos.push(new THREE.Vector3((rand() - 0.5) * 12, (rand() - 0.5) * 6, (rand() - 0.5) * 4));
    const seg = [];
    for (let i = 0; i < COUNT; i++)
      for (let j = i + 1; j < COUNT; j++)
        if (pos[i].distanceTo(pos[j]) < LINK) seg.push(pos[i], pos[j]);
    return {
      points: new THREE.BufferGeometry().setFromPoints(pos),
      lines: new THREE.BufferGeometry().setFromPoints(seg),
    };
  }, []);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    g.rotation.y += delta * 0.03;
    g.rotation.x = Math.sin(state.clock.elapsedTime * 0.15) * 0.08;
  });

  return (
    <group ref={group}>
      <points geometry={points}>
        <pointsMaterial color="#5eead4" size={0.06} sizeAttenuation transparent opacity={0.9} />
      </points>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color="#38bdf8" transparent opacity={0.18} />
      </lineSegments>
    </group>
  );
}

export default function HeroCanvas({ paused = false }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={paused ? "never" : "always"}
      camera={{ position: [0, 0, 7], fov: 50 }}
      gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}
    >
      <Field />
    </Canvas>
  );
}

// Small seeded PRNG so the layout is identical on every load.
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
