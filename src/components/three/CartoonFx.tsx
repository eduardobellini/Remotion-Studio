import React from "react";
import * as THREE from "three";
import { mulberry32 } from "./SpaceScene3D";
import { V3 } from "./BusScene3D";

/**
 * Cartoon comedy kit (VIRAL_PLAYBOOK 10.15): hops, squash & stretch, dust puffs, dizzy stars, impact shake.
 * Everything is a pure function of `t` (seconds in the scene). Matching sounds: scripts/cartoon-sfx.mjs.
 */

/** height of an arc that starts at `at` and lasts `dur` */
export const hop = (t: number, at: number, dur: number, h: number): number => {
  const u = (t - at) / dur;
  return u > 0 && u < 1 ? Math.sin(u * Math.PI) * h : 0;
};

/** rubbery squash after an impact at `at`: scale for the character's outer group */
export const squash = (t: number, at: number, amount = 0.4): V3 => {
  const d = t - at;
  if (d < 0) return [1, 1, 1];
  const k = Math.exp(-8 * d) * Math.cos(d * 24) * amount;
  return [1 + k * 0.5, 1 - k, 1 + k * 0.5];
};

/** vertical camera shake after an impact */
export const shake = (t: number, at: number, amp = 0.07): number => {
  const d = t - at;
  return d < 0 ? 0 : Math.exp(-9 * d) * Math.sin(d * 55) * amp;
};

const Puff: React.FC<{ p: V3; r: number; o: number }> = ({ p, r, o }) => (
  <mesh position={p}>
    <sphereGeometry args={[r, 12, 10]} />
    <meshStandardMaterial color="#fffaf0" transparent opacity={o} roughness={1} depthWrite={false} />
  </mesh>
);

/** ring of dust thrown out by a fall */
export const DustRing: React.FC<{ t: number; at: number; c: V3; n?: number; r?: number }> = ({ t, at, c, n = 12, r = 0.9 }) => {
  const u = (t - at) / 0.6;
  if (u <= 0 || u >= 1) return null;
  const e = 1 - (1 - u) ** 3;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const rnd = mulberry32(i * 13 + 5);
        const a = (i / n) * Math.PI * 2 + rnd() * 0.4;
        const rr = r * (0.35 + e * (0.6 + rnd() * 0.4));
        return <Puff key={i} p={[c[0] + Math.cos(a) * rr, c[1] + 0.06 + e * 0.22 * rnd(), c[2] + Math.sin(a) * rr]} r={0.07 + e * 0.1} o={0.85 * (1 - u)} />;
      })}
    </group>
  );
};

/** little clouds left behind by running feet; `pos(time)` is the runner's path */
export const RunDust: React.FC<{ t: number; until?: number; pos: (time: number) => V3 }> = ({ t, until = 99, pos }) => (
  <group>
    {Array.from({ length: 5 }).map((_, j) => {
      const k = Math.floor(t / 0.11) - j;
      const born = k * 0.11;
      const u = (t - born) / 0.5;
      if (k < 0 || born > until || u >= 1) return null;
      const [x, y, z] = pos(born);
      return <Puff key={k} p={[x + (k % 2 ? 0.16 : -0.16), y + 0.08 + u * 0.22, z]} r={0.06 + u * 0.12} o={0.75 * (1 - u)} />;
    })}
  </group>
);

const starShape = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.45 : 1;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
})();

/** dizzy stars circling in the horizontal plane (for someone lying on their back, seen from above) */
export const DizzyStars: React.FC<{ t: number; c: V3; r?: number; size?: number; n?: number; upright?: boolean }> = ({ t, c, r = 0.5, size = 0.1, n = 5, upright = false }) => (
  <group position={c}>
    {Array.from({ length: n }).map((_, i) => {
      const a = (i / n) * Math.PI * 2 + t * 3.6;
      return (
        <mesh key={i} position={[Math.cos(a) * r, 0.04 * Math.sin(t * 9 + i), Math.sin(a) * r * 0.72]} rotation={[upright ? 0 : -Math.PI / 2, 0, t * 4 + i]} scale={[size, size, size]}>
          <extrudeGeometry args={[starShape, { depth: 0.3, bevelEnabled: false }]} />
          <meshStandardMaterial color="#ffd60a" emissive="#ffb700" emissiveIntensity={0.6} roughness={0.35} />
        </mesh>
      );
    })}
  </group>
);
