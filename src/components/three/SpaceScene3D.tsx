import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

/**
 * Real 3D (Three.js) space scenes for the declarative engine.
 * Everything is driven by useCurrentFrame() -> fully deterministic renders.
 */

export type SpaceShot =
  | "galaxy-zoom"
  | "devour"
  | "city"
  | "lighthouse"
  | "spoon-drop"
  | "chunk-ride"
  | "orbit-top"
  | "spider"
  | "compress"
  | "gravity-well"
  | "collapse"
  | "black-hole"
  | "earth"
  // legacy shots (first cut of the video)
  | "spin"
  | "spoon"
  | "stream"
  | "widow"
  | "mass";

// ---------- deterministic helpers ----------
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const glowTextureCache: Record<string, THREE.Texture> = {};
export const makeGlowTexture = (inner: string, outer: string, key: string) => {
  if (glowTextureCache[key]) return glowTextureCache[key];
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.18, inner);
  grad.addColorStop(0.45, outer);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowTextureCache[key] = tex;
  return tex;
};

let starSurfaceTex: THREE.Texture | null = null;
const makeStarSurface = () => {
  if (starSurfaceTex) return starSurfaceTex;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  g.fillStyle = "#ff7a2e";
  g.fillRect(0, 0, 512, 256);
  const rnd = mulberry32(77);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 512;
    const y = rnd() * 256;
    const r = 2 + rnd() * 14;
    const hot = rnd() > 0.5;
    g.fillStyle = hot ? `rgba(255,214,120,${0.15 + rnd() * 0.3})` : `rgba(150,30,10,${0.15 + rnd() * 0.35})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  starSurfaceTex = new THREE.CanvasTexture(c);
  starSurfaceTex.colorSpace = THREE.SRGBColorSpace;
  return starSurfaceTex;
};

export const Glow: React.FC<{
  position?: [number, number, number];
  size: number;
  color: string;
  opacity?: number;
  tex: THREE.Texture;
}> = ({ position = [0, 0, 0], size, color, opacity = 1, tex }) => (
  <sprite position={position} scale={[size, size, size]}>
    <spriteMaterial
      map={tex}
      color={color}
      transparent
      opacity={opacity}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
    />
  </sprite>
);

// ---------- starfield ----------
const Starfield: React.FC<{ t: number }> = ({ t }) => {
  const geo = useMemo(() => {
    const rnd = mulberry32(2026);
    const n = 3200;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1;
      const th = rnd() * Math.PI * 2;
      const r = 140 + rnd() * 80;
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = r * s * Math.cos(th);
      pos[i * 3 + 1] = r * u;
      pos[i * 3 + 2] = r * s * Math.sin(th);
      const tint = rnd();
      const b = 0.55 + rnd() * 0.45;
      col[i * 3] = b * (tint > 0.8 ? 1 : 0.8);
      col[i * 3 + 1] = b * 0.88;
      col[i * 3 + 2] = b * (tint < 0.3 ? 0.75 : 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  return (
    <points geometry={geo} rotation={[0.2, t * 0.01, 0]}>
      <pointsMaterial size={1.6} sizeAttenuation={false} vertexColors transparent opacity={0.95} depthWrite={false} />
    </points>
  );
};

const Nebula: React.FC<{ warm?: boolean }> = ({ warm }) => {
  const tA = makeGlowTexture("rgba(255,255,255,0.55)", "rgba(255,255,255,0.12)", "neb");
  return (
    <group>
      <Glow tex={tA} position={[-60, 30, -120]} size={170} color={warm ? "#6b1d3a" : "#1b2f7a"} opacity={0.55} />
      <Glow tex={tA} position={[70, -40, -130]} size={190} color={warm ? "#7a2a10" : "#4a1b6e"} opacity={0.45} />
      <Glow tex={tA} position={[0, 80, -150]} size={150} color="#0d4a6b" opacity={0.35} />
    </group>
  );
};

// ---------- neutron star (pulsar) ----------
const Pulsar: React.FC<{
  t: number;
  spinSpeed: number;
  scale?: number;
  beamOpacity?: number;
  glowBoost?: number;
}> = ({ t, spinSpeed, scale = 1, beamOpacity = 1, glowBoost = 1 }) => {
  const glowTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(120,190,255,0.35)", "pulsar");
  const beamGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.9, 9, 40, 1, true);
    g.translate(0, -4.5, 0); // apex at origin, opens downward
    return g;
  }, []);
  const coreGeo = useMemo(() => new THREE.ConeGeometry(0.28, 9, 24, 1, true).translate(0, -4.5, 0), []);
  const spin = t * spinSpeed;
  return (
    <group scale={[scale, scale, scale]}>
      <mesh>
        <sphereGeometry args={[0.5, 48, 48]} />
        <meshStandardMaterial color="#e8f4ff" emissive="#9fd4ff" emissiveIntensity={2.2} roughness={0.3} />
      </mesh>
      <Glow tex={glowTex} size={3.2 * glowBoost} color="#bfe6ff" opacity={0.95} />
      <Glow tex={glowTex} size={8 * glowBoost} color="#3f8cff" opacity={0.45} />
      <group rotation={[0, spin, 0]}>
        <group rotation={[0, 0, 0.42]}>
          {[1, -1].map((dir) => (
            <group key={dir} rotation={[dir > 0 ? Math.PI : 0, 0, 0]}>
              <mesh geometry={beamGeo}>
                <meshBasicMaterial
                  color="#6fc8ff"
                  transparent
                  opacity={0.18 * beamOpacity}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh geometry={coreGeo}>
                <meshBasicMaterial
                  color="#e6f7ff"
                  transparent
                  opacity={0.32 * beamOpacity}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};

// ---------- companion star ----------
const Companion: React.FC<{ radius: number; t: number; stretch: number; dim?: number }> = ({
  radius,
  t,
  stretch,
  dim = 1,
}) => {
  // Reference (Keck/UC Berkeley 2022): the side facing the pulsar is heated to ~6,200 K
  // (hotter than the Sun), the far side stays ~3,000 K. The pulsar wind ablates the
  // companion, blowing a comet-like tail away from the pulsar, with a shock front between them.
  const tex = makeStarSurface();
  const glowTex = makeGlowTexture("rgba(255,200,140,1)", "rgba(255,90,30,0.35)", "comp");
  const dotTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,255,255,0.25)", "dot");

  // heated hemisphere (pulsar is at -x): vertex-coloured additive cap that does not rotate
  const heatGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(radius * 1.01, 48, 48);
    const n = g.attributes.normal as THREE.BufferAttribute;
    const col = new Float32Array(n.count * 3);
    const hot = new THREE.Color("#fff1c4");
    for (let i = 0; i < n.count; i++) {
      const k = Math.pow(Math.max(0, -n.getX(i)), 1.6);
      col[i * 3] = hot.r * k;
      col[i * 3 + 1] = hot.g * k;
      col[i * 3 + 2] = hot.b * k;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [radius]);

  // evaporation tail streaming away from the pulsar, swept back by the orbit
  const tailGeo = useMemo(() => {
    const rnd = mulberry32(31);
    const N = 900;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const cA = new THREE.Color("#ffb070");
    const cB = new THREE.Color("#7a3cff");
    const tmp = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const a = rnd();
      const b = rnd();
      const c = rnd();
      const d = rnd();
      const u = (a + t * (0.12 + b * 0.06)) % 1;
      const ang = (c - 0.5) * Math.PI * 0.9;
      const r0 = radius * (1 + u * 3.2);
      const sweep = u * u * radius * 3.5;
      const spread = 0.15 + u * radius * 1.2;
      pos[i * 3] = Math.cos(ang) * r0 * 0.9;
      pos[i * 3 + 1] = (d - 0.5) * spread;
      pos[i * 3 + 2] = Math.sin(ang) * r0 * 0.7 - sweep;
      const fade = (1 - u) * (1 - u);
      tmp.copy(cA).lerp(cB, u);
      col[i * 3] = tmp.r * fade;
      col[i * 3 + 1] = tmp.g * fade;
      col[i * 3 + 2] = tmp.b * fade;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [t, radius]);

  return (
    <group>
      {/* stretched toward the pulsar (which sits at -x direction from here) */}
      <group scale={[1 + stretch, 1, 1]}>
        <mesh rotation={[0, t * 0.15, 0]}>
          <sphereGeometry args={[radius, 48, 48]} />
          <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#8a1e0a" emissiveIntensity={0.55 * dim} color="#ffffff" />
        </mesh>
        <mesh geometry={heatGeo}>
          <meshBasicMaterial vertexColors transparent opacity={0.85 * dim} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
      <Glow tex={glowTex} position={[-radius * 0.5, 0, 0]} size={radius * 4.5} color="#ffb070" opacity={0.45 * dim} />
      {/* intrabinary shock front, facing the pulsar */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <sphereGeometry args={[radius * 1.75, 48, 16, 0, Math.PI * 2, 0, 0.95]} />
        <meshBasicMaterial color="#9fb8ff" transparent opacity={0.035 * dim} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <points geometry={tailGeo}>
        <pointsMaterial map={dotTex} size={0.09} vertexColors transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
    </group>
  );
};

// ---------- accretion stream + disk (particles) ----------
// gas stream from the companion's inner side curving into the pulsar's disk
const streamCurve = (companionPos: THREE.Vector3, companionRadius: number, diskRadius: number) =>
  new THREE.QuadraticBezierCurve3(
    companionPos.clone().add(new THREE.Vector3(-companionRadius * 1.05, 0, 0)),
    new THREE.Vector3(companionPos.x * 0.45, 0, diskRadius * 1.6),
    new THREE.Vector3(0, 0, diskRadius * 0.95),
  );

const AccretionFlow: React.FC<{
  t: number;
  companionPos: THREE.Vector3;
  companionRadius: number;
  diskRadius: number;
  warm: number; // 0 = blue-white, 1 = orange (black hole)
  streamOn?: boolean;
  diskTilt?: number;
  doppler?: number; // >0 brightens the approaching side (NASA black hole visualisations)
}> = ({ t, companionPos, companionRadius, diskRadius, warm, streamOn = true, diskTilt = 0.18, doppler = 0 }) => {
  const N_STREAM = streamOn ? 900 : 0;
  const N_DISK = 2200;
  const seeds = useMemo(() => {
    const rnd = mulberry32(99);
    return Array.from({ length: N_STREAM + N_DISK }, () => [rnd(), rnd(), rnd(), rnd()]);
  }, [N_STREAM]);

  const geo = useMemo(() => {
    const total = N_STREAM + N_DISK;
    const pos = new Float32Array(total * 3);
    const col = new Float32Array(total * 3);
    const cHot = new THREE.Color("#dff3ff").lerp(new THREE.Color("#ffd27a"), warm);
    const cMid = new THREE.Color("#58a8ff").lerp(new THREE.Color("#ff6a1a"), warm);
    const cStream = new THREE.Color("#ff9a4a");
    const tmp = new THREE.Color();
    // stream: from companion L1 point curving into disk edge
    const curve = streamCurve(companionPos, companionRadius, diskRadius);
    const p = new THREE.Vector3();
    for (let i = 0; i < N_STREAM; i++) {
      const [a, b, c, d] = seeds[i];
      const u = (a + t * (0.25 + b * 0.1)) % 1;
      curve.getPoint(u, p);
      const spread = 0.06 + u * 0.12;
      pos[i * 3] = p.x + (c - 0.5) * spread;
      pos[i * 3 + 1] = p.y + (d - 0.5) * spread;
      pos[i * 3 + 2] = p.z + (b - 0.5) * spread;
      tmp.copy(cStream).lerp(cMid, u * 0.7);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }
    for (let j = 0; j < N_DISK; j++) {
      const i = N_STREAM + j;
      const [a, b, c, d] = seeds[i];
      const r = 0.7 + Math.pow(a, 0.8) * (diskRadius - 0.7);
      const omega = 1.6 / Math.pow(r, 1.5);
      const ang = b * Math.PI * 2 + t * omega * 2.2;
      const y = (c - 0.5) * 0.05 * r;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y * Math.cos(diskTilt) - z * Math.sin(diskTilt);
      pos[i * 3 + 2] = y * Math.sin(diskTilt) + z * Math.cos(diskTilt);
      const k = (r - 0.7) / (diskRadius - 0.7);
      tmp.copy(cHot).lerp(cMid, k);
      const br = (0.6 + d * 0.4) * Math.max(0.25, 1 + doppler * (-x / r));
      col[i * 3] = tmp.r * br;
      col[i * 3 + 1] = tmp.g * br;
      col[i * 3 + 2] = tmp.b * br;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [t, seeds, companionPos, companionRadius, diskRadius, warm, N_STREAM, diskTilt, doppler]);

  const dotTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,255,255,0.25)", "dot");
  return (
    <points geometry={geo}>
      <pointsMaterial map={dotTex} size={0.085} vertexColors transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
};

// ---------- low-poly city (scale reference) ----------
const City: React.FC = () => {
  const mesh = useMemo(() => {
    const rnd = mulberry32(5);
    const count = 900;
    const geom = new THREE.BoxGeometry(1, 1, 1);
    geom.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7, flatShading: true });
    const inst = new THREE.InstancedMesh(geom, mat, count);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    let k = 0;
    for (let i = 0; i < count * 3 && k < count; i++) {
      const x = (rnd() - 0.5) * 10;
      const z = (rnd() - 0.5) * 10;
      const d = Math.hypot(x, z);
      if (d > 4.8) continue;
      const h = 0.08 + Math.pow(rnd(), 3) * (1.1 - d * 0.18);
      const w = 0.12 + rnd() * 0.16;
      m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(w, Math.max(0.05, h), w));
      inst.setMatrixAt(k, m);
      c.setHSL(0.6, 0.15, 0.28 + rnd() * 0.25);
      inst.setColorAt(k, c);
      k++;
    }
    inst.count = k;
    return inst;
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[5.2, 64]} />
        <meshStandardMaterial color="#1a2236" roughness={0.9} />
      </mesh>
      <primitive object={mesh} />
    </group>
  );
};

// ---------- teaspoon ----------
const Spoon: React.FC = () => {
  const bowl = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    g.scale(1, 0.38, 1.45);
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={bowl}>
        <meshStandardMaterial color="#d9dde6" metalness={0.55} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.12, -3.1]} rotation={[0.12, 0, 0]}>
        <boxGeometry args={[0.32, 0.08, 3.6]} />
        <meshStandardMaterial color="#d9dde6" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.34, -5.0]} rotation={[0.12, 0, 0]}>
        <boxGeometry args={[0.62, 0.08, 0.9]} />
        <meshStandardMaterial color="#d9dde6" metalness={0.55} roughness={0.28} />
      </mesh>
    </group>
  );
};

// ---------- spacetime grid with several wells (heaviest one in front) ----------
const WELLS: [number, number, number][] = [
  // x, z, relative mass
  [0, 0, 1],
  [-8, -7, 0.38],
  [8.5, -8, 0.32],
  [-2.5, -15, 0.26],
];
const wellY = (x: number, z: number, mainDepth: number) => {
  let y = 0;
  for (const [wx, wz, k] of WELLS) {
    const r2 = (x - wx) ** 2 + (z - wz) ** 2;
    y -= (mainDepth * k) / (1 + (r2 * 0.12) / Math.max(0.3, k));
  }
  return y;
};

const GravityWell: React.FC<{ depth: number; t: number }> = ({ depth, t }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(50, 50, 100, 100);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, wellY(p.getX(i), p.getZ(i), depth));
    return g;
  }, [depth]);
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial color="#3a7bff" wireframe transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {WELLS.map(([wx, wz, k], i) => {
        const s = i === 0 ? 1.6 : 0.75;
        return (
          <group key={i} position={[wx, wellY(wx, wz, depth) + 0.5 * s * 0.9, wz]} scale={[s, s, s]}>
            <Pulsar t={t + i} spinSpeed={i === 0 ? 6 : 3} beamOpacity={i === 0 ? 0.5 : 0.25} glowBoost={i === 0 ? 1 : 0.6 + k} />
          </group>
        );
      })}
    </group>
  );
};

// ---------- black hole (NASA-style: lensed disk image above/below the shadow + photon ring) ----------
const BlackHole: React.FC<{ size: number; t: number; opacity?: number }> = ({ size, t, opacity = 1 }) => {
  const glowTex = makeGlowTexture("rgba(255,210,150,1)", "rgba(255,110,30,0.35)", "bh");
  const dotTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,255,255,0.25)", "dot");
  const haloGeo = useMemo(() => {
    const rnd = mulberry32(808);
    const N = 2200;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const hot = new THREE.Color("#ffe3b0");
    const warm = new THREE.Color("#ff7a20");
    const tmp = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const a = rnd() * Math.PI * 2 + t * 0.35;
      const r = 0.66 + Math.pow(rnd(), 1.6) * 0.75;
      // the far side of the disk is bent over the top and under the bottom
      const w = Math.pow(Math.abs(Math.sin(a)), 0.7) * Math.max(0.2, 1 + 0.45 * -Math.cos(a));
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(a) * r * 0.92;
      pos[i * 3 + 2] = -0.05;
      tmp.copy(hot).lerp(warm, (r - 0.66) / 0.75);
      col[i * 3] = tmp.r * w;
      col[i * 3 + 1] = tmp.g * w;
      col[i * 3 + 2] = tmp.b * w;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [t]);
  return (
    <group scale={[size, size, size]}>
      <points geometry={haloGeo}>
        <pointsMaterial map={dotTex} size={0.06} vertexColors transparent opacity={0.9 * opacity} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
      <mesh renderOrder={10}>
        <sphereGeometry args={[0.6, 48, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={opacity} />
      </mesh>
      <mesh rotation={[0.12, 0, 0]}>
        <torusGeometry args={[0.64, 0.016, 16, 160]} />
        <meshBasicMaterial color="#fff0d0" transparent opacity={0.95 * opacity} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation={[0.12, 0, 0]}>
        <torusGeometry args={[0.69, 0.007, 12, 160]} />
        <meshBasicMaterial color="#ffc27a" transparent opacity={0.45 * opacity} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <Glow tex={glowTex} size={4.2} color="#ff8a3a" opacity={0.3 * opacity} />
    </group>
  );
};

// ---------- galaxy (spiral, 4 arms) ----------
const GALAXY_TARGET = new THREE.Vector3(14, 0.3, 6);
const Galaxy: React.FC<{ t: number; markerOpacity: number }> = ({ t, markerOpacity }) => {
  const dotTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,255,255,0.25)", "dot");
  const glowTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,255,255,0.3)", "gal");
  const geo = useMemo(() => {
    const rnd = mulberry32(404);
    const N = 18000;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const core = new THREE.Color("#ffe2a8");
    const arm = new THREE.Color("#9cc4ff");
    const pink = new THREE.Color("#ff7ab8");
    const tmp = new THREE.Color();
    for (let i = 0; i < N; i++) {
      let x: number;
      let y: number;
      let z: number;
      if (i < N * 0.2) {
        const r = Math.pow(rnd(), 2) * 6;
        const th = rnd() * Math.PI * 2;
        const ph = (rnd() - 0.5) * Math.PI;
        x = r * Math.cos(th) * Math.cos(ph);
        z = r * Math.sin(th) * Math.cos(ph);
        y = r * Math.sin(ph) * 0.45;
        tmp.copy(core);
      } else {
        const armI = i % 4;
        const r = 4 + Math.pow(rnd(), 0.8) * 36;
        const th = (armI * Math.PI) / 2 + Math.log(r) * 2.2 + (rnd() - 0.5) * 0.5;
        x = r * Math.cos(th) + (rnd() - 0.5) * 1.8;
        z = r * Math.sin(th) + (rnd() - 0.5) * 1.8;
        y = (rnd() - 0.5) * 0.8;
        tmp.copy(arm).lerp(core, Math.max(0, 1 - r / 14));
        if (rnd() < 0.04) tmp.copy(pink);
      }
      const b = 0.45 + rnd() * 0.55;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      col[i * 3] = tmp.r * b;
      col[i * 3 + 1] = tmp.g * b;
      col[i * 3 + 2] = tmp.b * b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const pulse = 1 + 0.25 * Math.sin(t * 6);
  return (
    <group rotation={[0, t * 0.04, 0]}>
      <points geometry={geo}>
        <pointsMaterial map={dotTex} size={0.42} vertexColors transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
      <Glow tex={glowTex} size={26} color="#ffd9a0" opacity={0.55} />
      {markerOpacity > 0.01 ? (
        <group position={GALAXY_TARGET.toArray()}>
          <Glow tex={glowTex} size={0.5} color="#9fd4ff" opacity={markerOpacity} />
          <Glow tex={glowTex} position={[0.25, 0, 0]} size={0.35} color="#ff8a3a" opacity={markerOpacity} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[pulse, pulse, pulse]}>
            <ringGeometry args={[0.55, 0.6, 64]} />
            <meshBasicMaterial color="#ff4d6d" transparent opacity={0.8 * markerOpacity} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

// ---------- terrain + falling spoon impact ----------
const Terrain: React.FC<{ crater: number }> = ({ crater }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(40, 40, 140, 140);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      let y = 0.35 * Math.sin(x * 0.7) * Math.cos(z * 0.6) + 0.18 * Math.sin(x * 1.9 + z * 1.3) + 0.08 * Math.sin(x * 4.1 - z * 3.3);
      const r = Math.hypot(x, z);
      const R = 3.2;
      if (r < R) y -= crater * 2.2 * (1 - (r / R) ** 2);
      else if (r < R * 1.6) y += crater * 0.6 * Math.sin(((r - R) / (0.6 * R)) * Math.PI);
      p.setY(i, y);
    }
    g.computeVertexNormals();
    return g;
  }, [crater]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color="#6b5a4a" roughness={0.95} flatShading />
    </mesh>
  );
};

const Dust: React.FC<{ tau: number }> = ({ tau }) => {
  const dotTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,255,255,0.25)", "dot");
  const geo = useMemo(() => {
    const rnd = mulberry32(17);
    const N = 1600;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const fade = Math.exp(-Math.max(0, tau) * 0.7);
    for (let i = 0; i < N; i++) {
      const a = rnd() * Math.PI * 2;
      const s = 2 + rnd() * 7;
      const up = 2 + rnd() * 8;
      const tt = Math.max(0, tau);
      pos[i * 3] = Math.cos(a) * (0.5 + s * tt);
      pos[i * 3 + 1] = Math.max(0.05, 0.4 + up * tt - 4.9 * tt * tt);
      pos[i * 3 + 2] = Math.sin(a) * (0.5 + s * tt);
      const b = (0.5 + rnd() * 0.5) * fade;
      col[i * 3] = 0.85 * b;
      col[i * 3 + 1] = 0.7 * b;
      col[i * 3 + 2] = 0.55 * b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [tau]);
  if (tau <= 0) return null;
  return (
    <points geometry={geo}>
      <pointsMaterial map={dotTex} size={0.18} vertexColors transparent opacity={0.9} depthWrite={false} />
    </points>
  );
};

// ---------- black widow spider (glossy black, red hourglass on the belly, tangled web) ----------
const legMat = new THREE.MeshStandardMaterial({ color: "#060606", roughness: 0.25, metalness: 0.35, side: THREE.DoubleSide });
const LegSeg: React.FC<{ len: number }> = ({ len }) => (
  <mesh position={[len / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={legMat}>
    <cylinderGeometry args={[0.04, 0.06, len, 6]} />
  </mesh>
);
const Leg: React.FC<{ side: 1 | -1; i: number; t: number }> = ({ side, i, t }) => {
  const a = 1.05 - i * 0.62 + Math.sin(t * 3.2 + i * 1.7) * 0.06;
  const l1 = i === 0 ? 1.9 : 1.5;
  const l2 = i === 0 ? 2.1 : 1.6;
  return (
    <group scale={[side, 1, 1]}>
      <group rotation={[0, -0.25, a]}>
        <LegSeg len={l1} />
        <group position={[l1, 0, 0]} rotation={[0, 0, i < 2 ? 0.5 : -0.75]}>
          <LegSeg len={l2} />
          <group position={[l2, 0, 0]} rotation={[0, 0, i < 2 ? 0.35 : -0.35]}>
            <LegSeg len={0.9} />
          </group>
        </group>
      </group>
    </group>
  );
};

const Spider: React.FC<{ t: number }> = ({ t }) => (
  <group rotation={[0, Math.sin(t * 0.6) * 0.12, Math.sin(t * 0.9) * 0.04]}>
    {/* abdomen, belly toward the camera */}
    <mesh position={[0, -0.75, 0]} scale={[1, 1.2, 0.95]}>
      <sphereGeometry args={[1, 48, 48]} />
      <meshPhysicalMaterial color="#16161c" emissive="#0d0f1a" roughness={0.12} metalness={0.3} clearcoat={1} clearcoatRoughness={0.05} />
    </mesh>
    <Glow tex={makeGlowTexture("rgba(255,255,255,1)", "rgba(200,230,255,0.35)", "flash")} position={[0, -0.4, -1.8]} size={6.5} color="#3a6aff" opacity={0.75} />
    {/* red hourglass */}
    <group position={[0, -0.75, 0.93]} scale={[1, 1, 0.35]}>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.24, 0.4, 24]} />
        <meshStandardMaterial color="#e0001b" emissive="#b00014" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <coneGeometry args={[0.24, 0.4, 24]} />
        <meshStandardMaterial color="#e0001b" emissive="#b00014" emissiveIntensity={0.9} />
      </mesh>
    </group>
    {/* cephalothorax + legs */}
    <mesh position={[0, 0.62, 0]} scale={[1, 1.1, 0.8]}>
      <sphereGeometry args={[0.46, 32, 32]} />
      <meshPhysicalMaterial color="#16161c" roughness={0.15} metalness={0.3} clearcoat={1} />
    </mesh>
    <group position={[0, 0.62, 0]}>
      {[0, 1, 2, 3].map((i) => (
        <React.Fragment key={i}>
          <Leg side={1} i={i} t={t} />
          <Leg side={-1} i={i} t={t + 0.5} />
        </React.Fragment>
      ))}
    </group>
  </group>
);

const Web: React.FC = () => {
  const geo = useMemo(() => {
    const rnd = mulberry32(61);
    const P: THREE.Vector3[] = [];
    for (let i = 0; i < 150; i++) P.push(new THREE.Vector3((rnd() - 0.5) * 16, (rnd() - 0.5) * 20, -0.6 - rnd() * 2.5));
    const pts: number[] = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i];
      const b = P[(i * 7 + 3) % P.length];
      const c = P[Math.floor(rnd() * P.length)];
      pts.push(a.x, a.y, a.z, b.x, b.y, b.z, a.x, a.y, a.z, c.x, c.y, c.z);
    }
    // threads the spider hangs from
    for (let k = 0; k < 10; k++) {
      const e = P[k * 13];
      pts.push(0, 0.6, -0.4, e.x, e.y, e.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#bcd7ff" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
    </lineSegments>
  );
};

// ---------- Earth ----------
let earthTex: THREE.Texture | null = null;
let cloudTex: THREE.Texture | null = null;
const makeEarth = () => {
  if (earthTex && cloudTex) return { earthTex, cloudTex };
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const sea = g.createLinearGradient(0, 0, 0, 512);
  sea.addColorStop(0, "#0b2f6e");
  sea.addColorStop(0.5, "#0e4fa8");
  sea.addColorStop(1, "#0b2f6e");
  g.fillStyle = sea;
  g.fillRect(0, 0, 1024, 512);
  const rnd = mulberry32(3);
  for (let k = 0; k < 9; k++) {
    const cx = rnd() * 1024;
    const cy = 120 + rnd() * 270;
    for (let j = 0; j < 70; j++) {
      g.fillStyle = rnd() > 0.35 ? "#2f6d33" : "#8a7449";
      g.beginPath();
      g.arc(cx + (rnd() - 0.5) * 180, cy + (rnd() - 0.5) * 110, 8 + rnd() * 30, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = "#e9f1f7";
  g.fillRect(0, 0, 1024, 34);
  g.fillRect(0, 478, 1024, 34);
  earthTex = new THREE.CanvasTexture(c);
  earthTex.colorSpace = THREE.SRGBColorSpace;
  const c2 = document.createElement("canvas");
  c2.width = 1024;
  c2.height = 512;
  const g2 = c2.getContext("2d") as CanvasRenderingContext2D;
  for (let j = 0; j < 700; j++) {
    g2.fillStyle = `rgba(255,255,255,${0.12 + rnd() * 0.2})`;
    g2.beginPath();
    g2.ellipse(rnd() * 1024, 60 + rnd() * 390, 10 + rnd() * 40, 4 + rnd() * 12, 0, 0, Math.PI * 2);
    g2.fill();
  }
  cloudTex = new THREE.CanvasTexture(c2);
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  return { earthTex, cloudTex };
};

const Earth: React.FC<{ t: number }> = ({ t }) => {
  const { earthTex: et, cloudTex: ct } = makeEarth();
  return (
    <group>
      <mesh rotation={[-1.15, t * 0.05, 0.3]}>
        <sphereGeometry args={[3, 96, 96]} />
        <meshStandardMaterial map={et} roughness={0.8} />
      </mesh>
      <mesh rotation={[-1.15, t * 0.07, 0.3]}>
        <sphereGeometry args={[3.03, 96, 96]} />
        <meshStandardMaterial map={ct} transparent depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[3.22, 64, 64]} />
        <meshBasicMaterial color="#4aa3ff" transparent opacity={0.16} blending={THREE.AdditiveBlending} side={THREE.BackSide} depthWrite={false} />
      </mesh>
    </group>
  );
};

// ---------- particles converging to a point (compression / implosion) ----------
const Implosion: React.FC<{ t: number; radius: number; colorA: string; colorB: string; strength: number }> = ({
  t,
  radius,
  colorA,
  colorB,
  strength,
}) => {
  const dotTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,255,255,0.25)", "dot");
  const geo = useMemo(() => {
    const rnd = mulberry32(919);
    const N = 900;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const A = new THREE.Color(colorA);
    const B = new THREE.Color(colorB);
    const tmp = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const u = (rnd() + t * (0.5 + rnd() * 0.3)) % 1;
      const r = radius * (1 - u);
      const th = rnd() * Math.PI * 2;
      const ph = Math.acos(2 * rnd() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph) * 0.6;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      tmp.copy(A).lerp(B, u);
      const b = u * strength;
      col[i * 3] = tmp.r * b;
      col[i * 3 + 1] = tmp.g * b;
      col[i * 3 + 2] = tmp.b * b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [t, radius, colorA, colorB, strength]);
  return (
    <points geometry={geo}>
      <pointsMaterial map={dotTex} size={0.12} vertexColors transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
};

const ShockRing: React.FC<{ scale: number; opacity: number; color: string }> = ({ scale, opacity, color }) =>
  opacity > 0.01 ? (
    <mesh rotation={[Math.PI / 2 - 0.2, 0, 0]} scale={[scale, scale, scale]}>
      <torusGeometry args={[1, 0.035, 12, 128]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  ) : null;

// ---------- binary system (orbiting) ----------
const COMPANION = new THREE.Vector3(5.2, 0, 0);
const Binary: React.FC<{ t: number; orbit: number; stretch?: number; dim?: number; spin?: number }> = ({
  t,
  orbit,
  stretch = 0.22,
  dim = 1,
  spin = 9,
}) => (
  <group rotation={[0, orbit, 0]}>
    <pointLight position={[0, 0, 0]} color="#fff2d0" intensity={60} distance={30} />
    <pointLight position={COMPANION.toArray()} color="#ff8a4a" intensity={20} distance={30} />
    <Pulsar t={t} spinSpeed={spin} />
    <group position={COMPANION.toArray()}>
      <Companion radius={1.3} t={t} stretch={stretch} dim={dim} />
    </group>
    <AccretionFlow t={t} companionPos={COMPANION} companionRadius={1.3 * 1.22} diskRadius={1.8} warm={0} />
  </group>
);

// ---------- camera ----------
export const CameraRig: React.FC<{ pos: THREE.Vector3; look: THREE.Vector3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  camera.position.copy(pos);
  camera.fov = fov;
  camera.near = 0.05;
  camera.far = 1000;
  camera.lookAt(look);
  camera.updateProjectionMatrix();
  return null;
};

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface ShotDef {
  from: THREE.Vector3;
  to: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

const SHOTS: Record<SpaceShot, ShotDef> = {
  "galaxy-zoom": { from: v(0, 62, 48), to: v(0, 0, 0), look: v(0, 0, 0), fov: 50 },
  devour: { from: v(2.5, 3.5, 22), to: v(2.0, 2.2, 13), look: v(2.4, 0, 0), fov: 50 },
  city: { from: v(0, 7, 24), to: v(4, 5, 19), look: v(0, 4.2, 0), fov: 50 },
  lighthouse: { from: v(0.6, 0.2, 14), to: v(0, 0, 11.5), look: v(0, 0, 0), fov: 45 },
  "spoon-drop": { from: v(6, 4, 9), to: v(4.5, 3.0, 7), look: v(0, 1.2, 0), fov: 50 },
  "chunk-ride": { from: v(0, 0, 0), to: v(0, 0, 0), look: v(0, 0, 0), fov: 60 },
  "orbit-top": { from: v(0, 30, 4), to: v(0, 23, 8), look: v(0, 0, 0), fov: 50 },
  spider: { from: v(0, -0.5, 14), to: v(0.3, -0.4, 10.5), look: v(0, -0.3, 0), fov: 45 },
  compress: { from: v(0, 2.5, 13), to: v(0, 1.2, 9), look: v(0, 0, 0), fov: 50 },
  "gravity-well": { from: v(0, 8, 17), to: v(0, 5, 12.5), look: v(0, -2.5, -3), fov: 50 },
  collapse: { from: v(0, 2.2, 8), to: v(0, 1.6, 5.6), look: v(0, 0, 0), fov: 50 },
  "black-hole": { from: v(-1.2, 1.6, 10), to: v(0.8, 0.9, 7.5), look: v(0, -0.2, 0), fov: 48 },
  earth: { from: v(0, 0.3, 7), to: v(0.4, 0.1, 5.8), look: v(0, 1.4, -20), fov: 50 },
  // legacy
  spin: { from: v(0, 0.6, 5.2), to: v(0.4, 0.3, 3.6), look: v(0, 0, 0), fov: 55 },
  spoon: { from: v(5.5, 4.2, 4.5), to: v(4.2, 3.0, 3.4), look: v(0, -0.1, -1.4), fov: 45 },
  stream: { from: v(2.6, 5.5, 11), to: v(2.4, 3.2, 8.5), look: v(2.2, 0, 0.6), fov: 50 },
  widow: { from: v(-3.5, -1.2, 9), to: v(-1.5, -0.6, 7.2), look: v(2.6, 0, 0), fov: 50 },
  mass: { from: v(0, 1.4, 7), to: v(0, 0.8, 5.2), look: v(0, 0.3, 0), fov: 50 },
};

const clamp01 = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const LIGHTHOUSE_TILT = 1.15; // spin axis leaned so one beam sweeps straight across the lens

export const SpaceScene3D: React.FC<{ shot: SpaceShot; durationInFrames?: number }> = ({ shot, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames: compDuration } = useVideoConfig();
  const dur = Math.max(1, durationInFrames ?? compDuration);
  const durSec = dur / fps;
  const t = frame / fps;
  const lin = Math.min(1, Math.max(0, frame / dur));
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp01, easing: Easing.inOut(Easing.sin) });
  const def = SHOTS[shot];
  const glowTex = makeGlowTexture("rgba(255,255,255,1)", "rgba(200,230,255,0.35)", "flash");

  let camPos = def.from.clone().lerp(def.to, p);
  let camLook = def.look.clone();

  // --- per-shot camera paths ---
  if (shot === "galaxy-zoom") {
    const g = t * 0.04;
    const tw = new THREE.Vector3(
      GALAXY_TARGET.x * Math.cos(g) + GALAXY_TARGET.z * Math.sin(g),
      GALAXY_TARGET.y,
      -GALAXY_TARGET.x * Math.sin(g) + GALAXY_TARGET.z * Math.cos(g),
    );
    const k = interpolate(lin, [0, 1], [0, 1], { ...clamp01, easing: Easing.inOut(Easing.cubic) });
    camPos = def.from.clone().lerp(tw.clone().add(v(3.5, 6.5, 11)), k);
    camLook = new THREE.Vector3(0, 0, 0).lerp(tw, k);
  }
  const ride = streamCurve(COMPANION, 1.3 * 1.22, 1.8);
  const rideU = 0.06 + lin * 0.78;
  if (shot === "chunk-ride") {
    camPos = ride.getPoint(rideU).add(v(0, 0.45, 0.75));
    camLook = ride.getPoint(Math.min(1, rideU + 0.25)).lerp(v(0, 0, 0), 0.35);
  }
  const IMPACT = 0.36;
  const tau = (lin - IMPACT) * durSec;
  if (shot === "spoon-drop" && tau > 0) {
    const shake = 0.3 * Math.exp(-tau * 4);
    camPos.add(v(Math.sin(t * 55) * shake, Math.cos(t * 47) * shake, 0));
  }

  // --- lighthouse flash when a beam crosses the lens ---
  const lhSpin = t * 5.5;
  let flash = 0;
  if (shot === "lighthouse") {
    const dir = new THREE.Vector3(0, 1, 0)
      .applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.42)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), lhSpin)
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), LIGHTHOUSE_TILT);
    flash = Math.pow(Math.max(0, dir.dot(camPos.clone().normalize())), 60);
  }

  // --- compress (2 Suns -> one neutron star) ---
  const sep = interpolate(lin, [0, 0.68], [4.4, 0], { ...clamp01, easing: Easing.in(Easing.quad) });
  const sunScale = interpolate(lin, [0, 0.7], [1, 0.02], { ...clamp01, easing: Easing.in(Easing.quad) });
  const sunAng = t * 1.4 + lin * 7;
  const bornScale = interpolate(lin, [0.68, 0.8], [0, 1], clamp01);
  const bornFlash = interpolate(lin, [0.62, 0.7, 0.95], [0, 1, 0], clamp01);

  // --- collapse timeline ---
  const tremble = shot === "collapse" ? 1 + Math.sin(t * 40) * 0.05 * interpolate(lin, [0, 0.4], [0, 1], clamp01) : 1;
  const colPulsar = interpolate(lin, [0, 0.4, 0.55], [1, 1.2, 0], clamp01) * tremble;
  const colBH = interpolate(lin, [0.52, 0.85], [0, 1], { ...clamp01, easing: Easing.out(Easing.cubic) });
  const colFlash = interpolate(lin, [0.5, 0.55, 0.66], [0, 1, 0], clamp01);
  const colRing = interpolate(lin, [0.55, 1], [0.6, 11], clamp01);
  const colRingOp = interpolate(lin, [0.55, 0.62, 1], [0, 0.45, 0], clamp01);

  const warmBg = ["spider", "black-hole", "collapse", "compress"].includes(shot);

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: "#01020a" }} gl={{ antialias: true }}>
      <CameraRig pos={camPos} look={camLook} fov={def.fov} />
      <ambientLight intensity={0.25} />
      <Starfield t={t} />
      {shot !== "galaxy-zoom" ? <Nebula warm={warmBg} /> : null}

      {shot === "galaxy-zoom" ? <Galaxy t={t} markerOpacity={interpolate(lin, [0.45, 0.7], [0, 1], clamp01)} /> : null}

      {shot === "devour" || shot === "stream" || shot === "widow" ? (
        <Binary t={t} orbit={0.35 * t - 0.25} stretch={shot === "widow" ? 0.35 : 0.22} dim={shot === "widow" ? 0.8 : 1} />
      ) : null}

      {shot === "chunk-ride" ? (
        <>
          <Binary t={t} orbit={0} />
          <Glow tex={glowTex} position={ride.getPoint(Math.min(1, rideU + 0.06)).toArray()} size={0.9} color="#ffb070" opacity={0.95} />
          <Glow tex={glowTex} position={ride.getPoint(Math.min(1, rideU + 0.06)).toArray()} size={2.4} color="#ff6a2a" opacity={0.35} />
        </>
      ) : null}

      {shot === "orbit-top" ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[5.15, 5.25, 160]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <Binary t={t} orbit={1.15 * t} spin={12} />
        </>
      ) : null}

      {shot === "city" ? (
        <>
          <pointLight position={[0, interpolate(lin, [0, 1], [12, 9]), 0]} color="#9fd4ff" intensity={140} distance={40} />
          <directionalLight position={[-6, 8, 6]} intensity={0.6} color="#8090c0" />
          <City />
          <group position={[0, interpolate(lin, [0, 1], [12, 9]), 0]} scale={[9.6, 9.6, 9.6]}>
            <Pulsar t={t} spinSpeed={2} beamOpacity={0.35} glowBoost={0.42} />
          </group>
        </>
      ) : null}

      {shot === "lighthouse" ? (
        <>
          <group rotation={[LIGHTHOUSE_TILT, 0, 0]} scale={[1.2, 1.2, 1.2]}>
            <Pulsar t={lhSpin / 5.5} spinSpeed={5.5} />
          </group>
          {[0, 1, 2, 3].map((k) => {
            const ph = (t * 0.9 + k / 4) % 1;
            return (
              <mesh key={k} scale={[1 + ph * 9, 1 + ph * 9, 1]}>
                <torusGeometry args={[1, 0.012, 8, 128]} />
                <meshBasicMaterial color="#7fd0ff" transparent opacity={(1 - ph) * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            );
          })}
          <Glow tex={glowTex} size={4 + flash * 40} color="#e8f7ff" opacity={Math.min(1, 0.25 + flash * 1.2)} />
        </>
      ) : null}

      {shot === "spoon-drop" ? (
        <>
          <directionalLight position={[5, 8, 4]} intensity={2.2} color="#fff1dd" />
          <directionalLight position={[-6, 3, -4]} intensity={0.6} color="#7fa0ff" />
          <Terrain crater={interpolate(tau, [0, 0.35], [0, 1], clamp01)} />
          <group
            position={[0, lin < IMPACT ? 7.5 - 7.1 * (lin / IMPACT) ** 2 : 0.4 - interpolate(tau, [0, 1.5], [0, 1.6], clamp01), 0]}
            rotation={[0.15, 0.6, 0.1]}
            scale={[0.8, 0.8, 0.8]}
          >
            <pointLight position={[0, 0.6, 0]} color="#7fc4ff" intensity={8} distance={8} />
            <Spoon />
            <group position={[0, -0.05, 0]} scale={[0.42, 0.42, 0.42]}>
              <Pulsar t={t} spinSpeed={3} beamOpacity={0} glowBoost={0.6} />
            </group>
          </group>
          <Dust tau={tau} />
          <Glow tex={glowTex} position={[0, 0.5, 0]} size={interpolate(tau, [0, 0.15, 0.6], [0, 9, 2], clamp01)} color="#ffd9a0" opacity={interpolate(tau, [0, 0.1, 0.6], [0, 1, 0], clamp01)} />
        </>
      ) : null}

      {shot === "spider" ? (
        <>
          <pointLight position={[-4, 3, 6]} color="#9fc8ff" intensity={70} distance={30} />
          <pointLight position={[4, -2, 4]} color="#ff9a6a" intensity={35} distance={30} />
          <directionalLight position={[0, 4, 8]} intensity={0.9} />
          <pointLight position={[2.5, 3, 4]} color="#ffffff" intensity={45} distance={20} />
          <pointLight position={[0, 1, -3]} color="#7fb8ff" intensity={60} distance={12} />
          <Web />
          <Spider t={t} />
          <group position={[-5, 7, -32]}>
            <Pulsar t={t} spinSpeed={6} glowBoost={1.4} />
            <Glow tex={glowTex} position={[3.5, 0, 0]} size={3} color="#ff7a3a" opacity={0.8} />
          </group>
        </>
      ) : null}

      {shot === "compress" ? (
        <>
          {sunScale > 0.03
            ? [1, -1].map((s) => (
                <group key={s} position={[s * sep * Math.cos(sunAng), 0, s * sep * Math.sin(sunAng)]} scale={[sunScale, sunScale, sunScale]}>
                  <mesh rotation={[0, t * 0.3, 0]}>
                    <sphereGeometry args={[1.7, 48, 48]} />
                    <meshStandardMaterial map={makeStarSurface()} emissiveMap={makeStarSurface()} emissive="#ffb020" emissiveIntensity={1.3} color="#ffe08a" />
                  </mesh>
                  <Glow tex={glowTex} size={7} color="#ffcf6a" opacity={0.55} />
                </group>
              ))
            : null}
          {lin < 0.75 ? <Implosion t={t} radius={7} colorA="#ffd27a" colorB="#9fd4ff" strength={1} /> : null}
          {bornScale > 0.01 ? (
            <group scale={[bornScale * 1.3, bornScale * 1.3, bornScale * 1.3]}>
              <Pulsar t={t} spinSpeed={12} />
            </group>
          ) : null}
          <Glow tex={glowTex} size={2 + bornFlash * 30} color="#ffffff" opacity={bornFlash} />
          <ShockRing scale={interpolate(lin, [0.7, 1], [0.5, 9], clamp01)} opacity={interpolate(lin, [0.7, 0.75, 1], [0, 0.8, 0], clamp01)} color="#9fd4ff" />
        </>
      ) : null}

      {shot === "gravity-well" ? <GravityWell depth={interpolate(lin, [0, 1], [4, 7])} t={t} /> : null}

      {shot === "collapse" ? (
        <>
          {colPulsar > 0.05 ? (
            <group scale={[colPulsar, colPulsar, colPulsar]}>
              <Pulsar t={t} spinSpeed={10} glowBoost={1 + lin} />
            </group>
          ) : null}
          {lin > 0.12 && lin < 0.6 ? <Implosion t={t} radius={4} colorA="#9fd4ff" colorB="#ffffff" strength={interpolate(lin, [0.12, 0.3], [0, 1.2], clamp01)} /> : null}
          {colBH > 0.01 ? <BlackHole size={colBH} t={t} /> : null}
          <Glow tex={glowTex} size={2 + colFlash * 8} color="#ffffff" opacity={colFlash * 0.7} />
          <ShockRing scale={colRing} opacity={colRingOp} color="#ffb070" />
          <AccretionFlow
            t={t}
            companionPos={COMPANION}
            companionRadius={1}
            diskRadius={2.4}
            warm={interpolate(lin, [0.4, 0.8], [0, 1], clamp01)}
            streamOn={false}
            diskTilt={0.25}
            doppler={interpolate(lin, [0.5, 0.9], [0, 0.6], clamp01)}
          />
        </>
      ) : null}

      {shot === "black-hole" ? (
        <>
          <BlackHole size={1.25} t={t} />
          <AccretionFlow t={t} companionPos={COMPANION} companionRadius={1} diskRadius={3.2} warm={1} streamOn={false} diskTilt={0.22} doppler={0.6} />
        </>
      ) : null}

      {shot === "earth" ? (
        <>
          <directionalLight position={[6, 3, 3]} intensity={2.4} color="#fff4e6" />
          <group position={[0, -3.55, 0]}>
            <Earth t={t} />
          </group>
          <group position={[-3, 9, -45]}>
            <Pulsar t={t} spinSpeed={5} glowBoost={1.6} />
            <Glow tex={glowTex} position={[3, 0, 0]} size={2.5} color="#ff7a3a" opacity={0.7} />
          </group>
        </>
      ) : null}

      {/* legacy shots */}
      {shot === "spin" ? (
        <>
          <pointLight position={[0, 0, 0]} color="#8cc8ff" intensity={20} />
          <group rotation={[0.25, 0, 0]}>
            <Pulsar t={t} spinSpeed={30} />
          </group>
        </>
      ) : null}
      {shot === "spoon" ? (
        <>
          <directionalLight position={[4, 6, 5]} intensity={2.6} color="#ffffff" />
          <group rotation={[0, t * 0.12, 0]}>
            <Spoon />
            <group position={[0, -0.05, 0]} scale={[0.42, 0.42, 0.42]}>
              <Pulsar t={t} spinSpeed={3} beamOpacity={0} glowBoost={0.6} />
            </group>
          </group>
        </>
      ) : null}
      {shot === "mass" ? (
        <>
          <group scale={[1.6, 1.6, 1.6]}>
            <Pulsar t={t} spinSpeed={8} />
          </group>
          <AccretionFlow t={t} companionPos={COMPANION} companionRadius={1} diskRadius={2.6} warm={0} streamOn={false} diskTilt={0.35} />
        </>
      ) : null}
    </ThreeCanvas>
  );
};
