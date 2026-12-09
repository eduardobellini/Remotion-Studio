import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CameraRig, Glow, makeGlowTexture, mulberry32 } from "./SpaceScene3D";

/**
 * "O último ônibus" — clay-style (massinha) 3D story set.
 * Bus interior + exterior at night in the rain, two fixed characters
 * (Seu Antônio and Lara) with swappable facial expressions and lip flaps.
 * Fully deterministic: everything derives from useCurrentFrame().
 */

export type BusShot =
  | "bus-ext-rain"
  | "driver-close"
  | "dash-clock"
  | "empty-seat"
  | "door-open"
  | "lara-seat"
  | "driver-gentle"
  | "lara-close"
  | "two-shot"
  | "lara-name"
  | "driver-shock"
  | "badge"
  | "bus-stop"
  | "backpack"
  | "drawing"
  | "hug"
  | "bus-end";

export type Face =
  | "neutral"
  | "tired"
  | "sad"
  | "surprised"
  | "gentle"
  | "shock"
  | "cry"
  | "smile-cry"
  | "shy"
  | "hopeful"
  | "happy";

export interface TalkWindow {
  who: string;
  startSec: number;
  endSec: number;
}

export type V3 = [number, number, number];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- caches
const gcache: Record<string, THREE.BufferGeometry> = {};
const rboxGeo = (w: number, h: number, d: number, r = 0.06) => {
  const k = `rb${w}|${h}|${d}|${r}`;
  if (!gcache[k]) {
    const rr = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
    gcache[k] = new RoundedBoxGeometry(w, h, d, 3, rr);
  }
  return gcache[k];
};

let bumpTex: THREE.Texture | null = null;
const getBump = () => {
  if (bumpTex) return bumpTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 256, 256);
  const rnd = mulberry32(77);
  for (let i = 0; i < 900; i++) {
    const s = Math.floor(100 + rnd() * 60);
    g.fillStyle = `rgba(${s},${s},${s},0.18)`;
    g.beginPath();
    g.ellipse(rnd() * 256, rnd() * 256, 2 + rnd() * 9, 2 + rnd() * 6, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  bumpTex = new THREE.CanvasTexture(c);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  return bumpTex;
};

const mcache: Record<string, THREE.Material> = {};
export const clay = (color: string, emissive = "#000000", ei = 0, rough = 0.8) => {
  const k = `${color}|${emissive}|${ei}|${rough}`;
  if (!mcache[k]) {
    mcache[k] = new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      metalness: 0,
      bumpMap: getBump(),
      bumpScale: 1.2,
      emissive: new THREE.Color(emissive),
      emissiveIntensity: ei,
    });
  }
  return mcache[k];
};

const tcache: Record<string, THREE.Texture> = {};
export const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (tcache[key]) return tcache[key];
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d") as CanvasRenderingContext2D);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  tcache[key] = t;
  return t;
};

const ledTex = (key: string, text: string, color = "#ffb733", bg = "#0b0904", w = 512, h = 128, font = 74) =>
  canvasTex(key, w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = color;
    g.shadowColor = color;
    g.shadowBlur = 18;
    g.font = `bold ${font}px Consolas, 'Courier New', monospace`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 4);
  });

const badgeTex = () =>
  canvasTex("badge", 256, 112, (g) => {
    g.fillStyle = "#f7f4ea";
    g.fillRect(0, 0, 256, 112);
    g.fillStyle = "#2f62b0";
    g.fillRect(0, 0, 256, 26);
    g.fillStyle = "#ffffff";
    g.font = "bold 18px Arial";
    g.textAlign = "center";
    g.fillText("MOTORISTA", 128, 20);
    g.fillStyle = "#14213d";
    g.font = "bold 46px Arial";
    g.fillText("ANTÔNIO", 128, 80);
  });

const rainDropTex = () =>
  canvasTex("drops", 512, 256, (g) => {
    g.clearRect(0, 0, 512, 256);
    const rnd = mulberry32(19);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * 512;
      const y = rnd() * 256;
      const r = 1.5 + rnd() * 4.5;
      g.fillStyle = "rgba(190,215,255,0.35)";
      g.beginPath();
      g.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.beginPath();
      g.arc(x - r * 0.25, y - r * 0.3, r * 0.3, 0, Math.PI * 2);
      g.fill();
      if (rnd() < 0.25) {
        g.strokeStyle = "rgba(180,210,255,0.25)";
        g.lineWidth = r * 0.7;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rnd() - 0.5) * 6, y + 20 + rnd() * 50);
        g.stroke();
      }
    }
  });

const bokehTex = (key: string) =>
  canvasTex(key, 1024, 256, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#050a1c");
    grad.addColorStop(0.6, "#0d1a3d");
    grad.addColorStop(1, "#081026");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 256);
    const rnd = mulberry32(key.length * 31 + 5);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 1024;
      const y = 60 + rnd() * 170;
      const r = 8 + rnd() * 30;
      const warm = rnd() < 0.65;
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, warm ? "rgba(255,190,110,0.85)" : "rgba(170,210,255,0.8)");
      rg.addColorStop(0.6, warm ? "rgba(255,150,60,0.25)" : "rgba(120,170,255,0.2)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  });

const buildingTex = () =>
  canvasTex("bldg", 128, 256, (g) => {
    g.fillStyle = "#121a2e";
    g.fillRect(0, 0, 128, 256);
    const rnd = mulberry32(8);
    for (let y = 10; y < 250; y += 22) {
      for (let x = 8; x < 120; x += 22) {
        const on = rnd() < 0.35;
        g.fillStyle = on ? (rnd() < 0.7 ? "#ffcf7a" : "#9fc4ff") : "#1c2640";
        g.fillRect(x, y, 12, 14);
      }
    }
  });

const stopSignTex = () =>
  canvasTex("stop", 512, 256, (g) => {
    g.fillStyle = "#1f4fa8";
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 10;
    g.strokeRect(12, 12, 488, 232);
    g.fillStyle = "#ffffff";
    g.fillRect(40, 60, 120, 80);
    g.fillStyle = "#1f4fa8";
    g.fillRect(52, 72, 30, 28);
    g.fillRect(92, 72, 30, 28);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(70, 150, 14, 0, Math.PI * 2);
    g.arc(132, 150, 14, 0, Math.PI * 2);
    g.fill();
    g.font = "bold 64px Arial";
    g.textAlign = "left";
    g.fillText("PONTO", 190, 110);
    g.fillText("FINAL", 190, 185);
  });

const drawingTex = () =>
  canvasTex("drawing", 1024, 768, (g) => {
    g.fillStyle = "#fbf6e8";
    g.fillRect(0, 0, 1024, 768);
    // notebook lines
    g.strokeStyle = "rgba(120,160,220,0.35)";
    g.lineWidth = 3;
    for (let y = 80; y < 768; y += 56) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
    }
    const crayon = (color: string, w: number) => {
      g.strokeStyle = color;
      g.fillStyle = color;
      g.lineWidth = w;
      g.lineCap = "round";
      g.lineJoin = "round";
    };
    // bus
    crayon("#f2b51f", 10);
    g.fillRect(470, 300, 460, 220);
    crayon("#c47a08", 8);
    g.strokeRect(470, 300, 460, 220);
    crayon("#7fc4ff", 6);
    for (let i = 0; i < 4; i++) g.fillRect(500 + i * 105, 330, 80, 70);
    crayon("#2b2b2b", 8);
    g.beginPath();
    g.arc(560, 530, 38, 0, Math.PI * 2);
    g.arc(840, 530, 38, 0, Math.PI * 2);
    g.fill();
    // stick grandpa with blue shirt + mustache
    crayon("#2b2b2b", 8);
    g.beginPath();
    g.arc(260, 250, 60, 0, Math.PI * 2);
    g.stroke();
    crayon("#8a8a8a", 12);
    g.beginPath();
    g.moveTo(220, 275);
    g.quadraticCurveTo(260, 255, 300, 275);
    g.stroke();
    crayon("#2b2b2b", 8);
    g.beginPath();
    g.arc(238, 238, 6, 0, Math.PI * 2);
    g.arc(282, 238, 6, 0, Math.PI * 2);
    g.fill();
    crayon("#2f62b0", 14);
    g.beginPath();
    g.moveTo(260, 310);
    g.lineTo(260, 470);
    g.moveTo(260, 350);
    g.lineTo(190, 420);
    g.moveTo(260, 350);
    g.lineTo(340, 400);
    g.stroke();
    crayon("#2b2b2b", 8);
    g.beginPath();
    g.moveTo(260, 470);
    g.lineTo(215, 580);
    g.moveTo(260, 470);
    g.lineTo(305, 580);
    g.stroke();
    // heart
    crayon("#ff5f8a", 6);
    g.beginPath();
    g.moveTo(400, 200);
    g.bezierCurveTo(380, 170, 340, 190, 400, 240);
    g.bezierCurveTo(460, 190, 420, 170, 400, 200);
    g.fill();
    // moon + rain lines
    crayon("#ffd35a", 6);
    g.beginPath();
    g.arc(880, 120, 45, 0, Math.PI * 2);
    g.fill();
    crayon("#7fa8e8", 5);
    for (let i = 0; i < 14; i++) {
      const x = 80 + i * 66;
      g.beginPath();
      g.moveTo(x, 60);
      g.lineTo(x - 12, 110);
      g.stroke();
    }
    crayon("#555", 5);
    g.beginPath();
    g.moveTo(60, 620);
    g.lineTo(980, 620);
    g.stroke();
  });

const voTex = () =>
  canvasTex("vo", 512, 256, (g) => {
    g.clearRect(0, 0, 512, 256);
    g.fillStyle = "#e2262f";
    g.font = "bold 190px 'Comic Sans MS', 'Segoe Print', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("VÔ", 256, 140);
  });

// ---------------------------------------------------------------- primitives
export const RB: React.FC<{ s: V3; r?: number; c?: string; m?: THREE.Material; p?: V3; rot?: V3 }> = ({ s, r = 0.06, c = "#ffffff", m, p, rot }) => (
  <mesh geometry={rboxGeo(s[0], s[1], s[2], r)} material={m ?? clay(c)} position={p} rotation={rot} />
);

export const Ball: React.FC<{ r: number; c?: string; m?: THREE.Material; p?: V3; s?: V3; rot?: V3 }> = ({ r, c = "#ffffff", m, p, s, rot }) => (
  <mesh position={p} scale={s} rotation={rot} material={m ?? clay(c)}>
    <sphereGeometry args={[r, 32, 24]} />
  </mesh>
);

export const Cap: React.FC<{ r: number; len: number; c: string; p?: V3; rot?: V3 }> = ({ r, len, c, p, rot }) => (
  <mesh position={p} rotation={rot} material={clay(c)}>
    <capsuleGeometry args={[r, len, 6, 16]} />
  </mesh>
);

// ---------------------------------------------------------------- faces
interface FaceP {
  brow: number;
  browY: number;
  eye: number;
  pupil: number;
  mouth: "flat" | "smile" | "frown" | "o" | "open";
  open: number;
  tears: boolean;
  lookY: number;
}
const FACES: Record<Face, FaceP> = {
  neutral: { brow: 0, browY: 0, eye: 1, pupil: 1, mouth: "flat", open: 0, tears: false, lookY: 0 },
  tired: { brow: 0.28, browY: -0.015, eye: 0.55, pupil: 1, mouth: "frown", open: 0, tears: false, lookY: -0.01 },
  sad: { brow: 0.42, browY: 0, eye: 0.8, pupil: 1, mouth: "frown", open: 0, tears: false, lookY: -0.01 },
  surprised: { brow: 0.1, browY: 0.045, eye: 1.3, pupil: 0.9, mouth: "o", open: 0.45, tears: false, lookY: 0 },
  gentle: { brow: 0.15, browY: 0.01, eye: 0.75, pupil: 1, mouth: "smile", open: 0, tears: false, lookY: 0 },
  shock: { brow: 0.05, browY: 0.07, eye: 1.5, pupil: 0.55, mouth: "open", open: 0.75, tears: false, lookY: 0 },
  cry: { brow: 0.55, browY: 0.01, eye: 0.6, pupil: 1, mouth: "frown", open: 0, tears: true, lookY: -0.01 },
  "smile-cry": { brow: 0.38, browY: 0.01, eye: 0.5, pupil: 1, mouth: "smile", open: 0, tears: true, lookY: 0 },
  shy: { brow: 0.15, browY: 0, eye: 0.9, pupil: 1, mouth: "smile", open: 0, tears: false, lookY: -0.012 },
  hopeful: { brow: 0.12, browY: 0.03, eye: 1.1, pupil: 1.05, mouth: "smile", open: 0, tears: false, lookY: 0.005 },
  happy: { brow: 0.05, browY: 0.02, eye: 0.6, pupil: 1, mouth: "smile", open: 0, tears: false, lookY: 0 },
};

export type HeadKind = "old" | "kid" | "grandma" | "man" | "woman";
export const Head: React.FC<{ kind: HeadKind; face: Face; talk: number; blink: number; t: number; skinColor?: string; hairColor?: string }> = ({
  kind,
  face,
  talk,
  blink,
  t,
  skinColor,
  hairColor,
}) => {
  const f = FACES[face] ?? FACES.neutral;
  // "old" eyes (small, with bags) for elders; big shiny eyes for kids/young women; man in between
  const old = kind === "old" || kind === "grandma";
  const R = kind === "old" ? 0.3 : kind === "grandma" ? 0.29 : kind === "man" ? 0.28 : kind === "woman" ? 0.265 : 0.27;
  const skin = skinColor ?? (old ? "#e2a77e" : "#c98b5e");
  const hair = hairColor ?? (kind === "old" ? "#c8c8c4" : kind === "grandma" ? "#f1efe9" : "#3b2418");
  const zf = (x: number, y: number) => Math.sqrt(Math.max(0, R * R - x * x - y * y));
  const ex = old ? 0.1 : 0.105;
  const ey = old ? 0.05 : 0.03;
  const er = old ? 0.052 : kind === "man" ? 0.06 : 0.075;
  const eyeY = Math.max(0.07, f.eye * (1 - blink));
  const my = kind === "old" ? -0.165 : old ? -0.15 : kind === "man" ? -0.14 : -0.12;
  const talkOpen = talk > 0.02 ? 0.15 + talk * 0.85 : 0;
  const open = Math.max(f.mouth === "open" || f.mouth === "o" ? f.open : 0, talkOpen);
  const pupilC = "#1d1410";
  return (
    <group>
      <Ball r={R} c={skin} />
      {/* ears */}
      <Ball r={0.065} c={skin} p={[-R + 0.01, 0, 0]} s={[0.55, 1, 0.8]} />
      <Ball r={0.065} c={skin} p={[R - 0.01, 0, 0]} s={[0.55, 1, 0.8]} />
      {/* hair */}
      {kind === "old" || kind === "man" ? (
        <>
          <mesh position={[0, 0.035, -0.05]} rotation={[kind === "man" ? -0.42 : -0.5, 0, 0]} material={clay(hair)}>
            <sphereGeometry args={[R * 1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI * (kind === "man" ? 0.4 : 0.42)]} />
          </mesh>
          <Ball r={R * 0.98} c={hair} p={[0, 0.0, -0.06]} s={[1.03, 0.9, 0.9]} />
        </>
      ) : kind === "grandma" ? (
        <>
          <mesh position={[0, 0.03, -0.04]} rotation={[-0.42, 0, 0]} material={clay(hair)}>
            <sphereGeometry args={[R * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
          </mesh>
          <Ball r={R * 1.0} c={hair} p={[0, 0.01, -0.06]} s={[1.04, 0.95, 0.92]} />
          {/* bun */}
          <Ball r={0.115} c={hair} p={[0, 0.2, -0.22]} />
          <mesh position={[0, 0.16, -0.17]} rotation={[0.9, 0, 0]} material={clay("#c94f6d")}>
            <torusGeometry args={[0.085, 0.018, 8, 24]} />
          </mesh>
        </>
      ) : kind === "woman" ? (
        <>
          <mesh position={[0, 0.03, -0.035]} rotation={[-0.35, 0, 0]} material={clay(hair)}>
            <sphereGeometry args={[R * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
          </mesh>
          <Ball r={R * 1.0} c={hair} p={[0, 0.0, -0.06]} />
          <Cap r={0.08} len={0.3} c={hair} p={[0, -0.12, -0.27]} rot={[0.25, 0, 0]} />
        </>
      ) : (
        <>
          <mesh position={[0, 0.03, -0.035]} rotation={[-0.35, 0, 0]} material={clay(hair)}>
            <sphereGeometry args={[R * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
          </mesh>
          <Ball r={R * 1.0} c={hair} p={[0, 0.0, -0.06]} />
          {[-1, 1].map((sd) => (
            <group key={sd}>
              {[0, 1, 2, 3, 4].map((k) => (
                <Ball key={k} r={0.055 - k * 0.004} c={hair} p={[sd * (0.21 + k * 0.012), -0.08 - k * 0.085, -0.1 + k * 0.012]} />
              ))}
              <Ball r={0.035} c="#ff5fa2" p={[sd * 0.27, -0.5, -0.05]} />
            </group>
          ))}
        </>
      )}
      {/* eyes */}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * ex, ey, zf(ex, ey) - er * 0.35]}>
          <Ball r={er} c="#fbfbf6" s={[1, eyeY, 0.55]} />
          <Ball r={er * 0.55 * f.pupil} c={pupilC} p={[0, f.lookY * 2, er * 0.42]} s={[1, eyeY, 0.5]} />
          {!old ? <Ball r={er * (kind === "man" ? 0.12 : 0.16)} c="#ffffff" m={clay("#ffffff", "#ffffff", 0.6)} p={[er * 0.18, er * 0.22 * eyeY, er * 0.62]} /> : null}
          {old ? <Ball r={er * 1.05} c="#cf9470" p={[0, -er * 0.9, -0.005]} s={[1.1, 0.4, 0.5]} /> : null}
        </group>
      ))}
      {/* brows */}
      {[-1, 1].map((sd) => {
        const bx = old ? 0.105 : 0.11;
        const by = (old ? 0.135 : 0.13) + f.browY;
        return <RB key={sd} s={[old ? 0.12 : 0.1, old ? 0.034 : 0.024, 0.03]} r={0.012} c={hair} p={[sd * bx, by, zf(bx, by) + 0.008]} rot={[0, 0, -sd * f.brow]} />;
      })}
      {/* nose */}
      <Ball r={kind === "old" ? 0.06 : kind === "grandma" || kind === "man" ? 0.05 : 0.045} c={skinColor ? `#${new THREE.Color(skin).multiplyScalar(0.9).getHexString()}` : old ? "#d98d66" : "#bd7b50"} p={[0, -0.03, zf(0, -0.03) + (old ? 0.02 : 0.01)]} s={[1, 0.9, 0.9]} />
      {/* cheeks */}
      {kind !== "old" && kind !== "man"
        ? [-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.15, -0.065, zf(0.15, -0.065) - 0.005]} scale={[1, 0.7, 0.3]}>
              <sphereGeometry args={[0.045, 16, 12]} />
              <meshStandardMaterial color="#ff7a8c" transparent opacity={0.5} roughness={0.9} />
            </mesh>
          ))
        : null}
      {/* mouth */}
      {open > 0.02 ? (
        <Ball r={0.05} c="#5a1c1c" p={[0, my - 0.005, zf(0, my) - 0.006]} s={[f.mouth === "o" ? 0.75 : 1.1, 0.25 + open * 0.95, 0.35]} />
      ) : f.mouth === "smile" ? (
        <mesh position={[0, my + 0.025, zf(0, my) + 0.004]} rotation={[0, 0, Math.PI]} material={clay("#5a1c1c")}>
          <torusGeometry args={[old ? 0.05 : 0.05, 0.012, 8, 20, Math.PI]} />
        </mesh>
      ) : f.mouth === "frown" ? (
        <mesh position={[0, my - 0.028, zf(0, my) + 0.004]} material={clay("#5a1c1c")}>
          <torusGeometry args={[0.042, 0.011, 8, 20, Math.PI]} />
        </mesh>
      ) : (
        <RB s={[0.08, 0.016, 0.012]} r={0.006} c="#5a1c1c" p={[0, my, zf(0, my) + 0.004]} />
      )}
      {/* mustache */}
      {kind === "old"
        ? [-1, 1].map((sd) => (
            <Ball key={sd} r={1} c="#e2e2de" p={[sd * 0.066, -0.098, zf(0.066, -0.098) + 0.022]} s={[0.115, 0.048, 0.05]} rot={[0, 0, sd * -0.32]} />
          ))
        : null}
      {/* round glasses (grandma) */}
      {kind === "grandma" ? (
        <group>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * ex, ey, zf(ex, ey) + 0.02]} material={clay("#7a4a2a", "#000", 0, 0.4)}>
              <torusGeometry args={[er * 1.45, 0.008, 8, 28]} />
            </mesh>
          ))}
          <RB s={[0.06, 0.012, 0.012]} r={0.005} c="#7a4a2a" p={[0, ey + 0.01, zf(0, ey) + 0.03]} />
        </group>
      ) : null}
      {/* tears */}
      {f.tears
        ? [-1, 1].map((sd) => {
            const ph = ((t * 0.55 + (sd > 0 ? 0.4 : 0)) % 1) * 0.2;
            return (
              <mesh key={sd} position={[sd * (ex + 0.01), ey - 0.06 - ph, zf(ex, ey - 0.06 - ph) + 0.012]}>
                <sphereGeometry args={[0.019, 12, 10]} />
                <meshStandardMaterial color="#9fd6ff" emissive="#4aa0ff" emissiveIntensity={0.35} transparent opacity={0.85} roughness={0.1} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

// ---------------------------------------------------------------- characters
export type ArmPose = { sx: number; sz: number; ex: number };
export const Arm: React.FC<{ side: number; pose: ArmPose; sleeve: string; skin: string; upper: number; lower: number; r: number; at: V3 }> = ({
  side,
  pose,
  sleeve,
  skin,
  upper,
  lower,
  r,
  at,
}) => (
  <group position={at} rotation={[pose.sx, 0, side * pose.sz]}>
    <Cap r={r} len={upper} c={sleeve} p={[0, -upper / 2, 0]} />
    <group position={[0, -upper, 0]} rotation={[pose.ex, 0, 0]}>
      <Cap r={r * 0.82} len={lower} c={skin} p={[0, -lower / 2, 0]} />
      <Ball r={r * 1.05} c={skin} p={[0, -lower - r * 0.6, 0]} />
    </group>
  </group>
);

const Antonio: React.FC<{
  t: number;
  face: Face;
  talk: number;
  pose: "drive" | "hug" | "hold" | "rest";
  headYaw?: number;
  headPitch?: number;
}> = ({ t, face, talk, pose, headYaw = 0, headPitch = 0 }) => {
  const skin = "#e2a77e";
  const shirt = "#2f62b0";
  const pants = "#1f2b45";
  const breath = 1 + Math.sin(t * 1.6) * 0.012;
  const blinkPh = (t + 0.7) % 3.3;
  const blink = blinkPh < 0.13 ? 1 - Math.abs(blinkPh - 0.065) / 0.065 : 0;
  const arms: Record<string, ArmPose> = {
    drive: { sx: -1.05, sz: 0.18, ex: -0.55 },
    hug: { sx: -1.35, sz: 0.62, ex: -1.25 },
    hold: { sx: -1.15, sz: 0.25, ex: -0.75 },
    rest: { sx: -0.35, sz: 0.1, ex: -0.9 },
  };
  const ap = arms[pose];
  return (
    <group>
      {/* legs (seated) */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <RB s={[0.21, 0.19, 0.52]} r={0.08} c={pants} p={[sd * 0.12, 0.64, 0.2]} />
          <RB s={[0.18, 0.5, 0.18]} r={0.07} c={pants} p={[sd * 0.12, 0.32, 0.44]} />
          <RB s={[0.19, 0.11, 0.3]} r={0.05} c="#1a1a1a" p={[sd * 0.12, 0.055, 0.52]} />
        </group>
      ))}
      {/* torso */}
      <group position={[0, 0.99, 0.02]} scale={[1, breath, 1]}>
        <RB s={[0.62, 0.68, 0.38]} r={0.16} c={shirt} />
        <RB s={[0.5, 0.2, 0.3]} r={0.09} c={shirt} p={[0, -0.28, 0.06]} />
        {/* collar */}
        <RB s={[0.12, 0.08, 0.04]} r={0.02} c="#dfe8f5" p={[-0.06, 0.3, 0.17]} rot={[0, 0, 0.5]} />
        <RB s={[0.12, 0.08, 0.04]} r={0.02} c="#dfe8f5" p={[0.06, 0.3, 0.17]} rot={[0, 0, -0.5]} />
        {/* badge */}
        <group position={[0.15, 0.13, 0.19]}>
          <RB s={[0.17, 0.08, 0.02]} r={0.008} c="#f7f4ea" />
          <mesh position={[0, 0, 0.0115]}>
            <planeGeometry args={[0.16, 0.07]} />
            <meshStandardMaterial map={badgeTex()} roughness={0.6} />
          </mesh>
        </group>
        {/* pen in pocket */}
        <RB s={[0.02, 0.09, 0.02]} r={0.008} c="#d33" p={[-0.17, 0.17, 0.19]} />
      </group>
      {/* neck + head */}
      <mesh position={[0, 1.38, 0.02]} material={clay(skin)}>
        <cylinderGeometry args={[0.085, 0.095, 0.14, 16]} />
      </mesh>
      <group position={[0, 1.62, 0.04]} rotation={[headPitch, headYaw, 0]}>
        <Head kind="old" face={face} talk={talk} blink={blink} t={t} />
      </group>
      {/* arms */}
      {[-1, 1].map((sd) => (
        <Arm key={sd} side={sd} pose={ap} sleeve={shirt} skin={skin} upper={0.26} lower={0.24} r={0.075} at={[sd * 0.34, 1.2, 0.02]} />
      ))}
    </group>
  );
};

const Lara: React.FC<{
  t: number;
  face: Face;
  talk: number;
  pose: "stand" | "walk" | "sit" | "sit-pack" | "hug";
  headYaw?: number;
  headPitch?: number;
  packOpen?: number;
}> = ({ t, face, talk, pose, headYaw = 0, headPitch = 0, packOpen = 0 }) => {
  const skin = "#c98b5e";
  const coat = "#f2c230";
  const jeans = "#33467a";
  const sitting = pose === "sit" || pose === "sit-pack";
  const walk = pose === "walk" ? Math.sin(t * 9) : 0;
  const bob = pose === "walk" ? Math.abs(Math.sin(t * 9)) * 0.03 : 0;
  const breath = 1 + Math.sin(t * 2.1) * 0.015;
  const blinkPh = (t + 1.9) % 2.7;
  const blink = blinkPh < 0.12 ? 1 - Math.abs(blinkPh - 0.06) / 0.06 : 0;
  const hipY = sitting ? 0.56 : 0.5;
  const armPose: ArmPose =
    pose === "sit-pack"
      ? { sx: -0.9, sz: 0.15, ex: -0.5 }
      : pose === "hug"
        ? { sx: -1.4, sz: 0.55, ex: -0.9 }
        : pose === "walk"
          ? { sx: walk * 0.4, sz: 0.12, ex: -0.2 }
          : { sx: -0.15, sz: 0.12, ex: -0.3 };
  const packOnBack = pose !== "sit-pack";
  return (
    <group position={[0, bob, 0]}>
      {/* legs */}
      {[-1, 1].map((sd) =>
        sitting ? (
          <group key={sd}>
            <RB s={[0.14, 0.14, 0.34]} r={0.06} c={jeans} p={[sd * 0.08, hipY, 0.14]} />
            <RB s={[0.12, 0.28, 0.13]} r={0.05} c={jeans} p={[sd * 0.08, hipY - 0.17, 0.29]} />
            <RB s={[0.14, 0.09, 0.2]} r={0.04} c="#d9314a" p={[sd * 0.08, hipY - 0.33, 0.32]} />
          </group>
        ) : (
          <group key={sd} position={[sd * 0.08, hipY, 0]} rotation={[sd * walk * 0.5, 0, 0]}>
            <Cap r={0.065} len={0.32} c={jeans} p={[0, -0.24, 0]} />
            <RB s={[0.14, 0.09, 0.2]} r={0.04} c="#d9314a" p={[0, -0.45, 0.03]} />
          </group>
        ),
      )}
      {/* coat */}
      <group position={[0, hipY + 0.23, 0]} scale={[1, breath, 1]}>
        <RB s={[0.42, 0.48, 0.3]} r={0.13} c={coat} />
        <mesh position={[0, -0.22, 0]} material={clay(coat)}>
          <cylinderGeometry args={[0.2, 0.25, 0.16, 20]} />
        </mesh>
        {[0.1, -0.02, -0.14].map((y) => (
          <Ball key={y} r={0.022} c="#c4552c" p={[0, y, 0.155]} />
        ))}
        {/* backpack straps */}
        {packOnBack
          ? [-1, 1].map((sd) => <RB key={sd} s={[0.05, 0.4, 0.02]} r={0.01} c="#ff6fae" p={[sd * 0.13, 0.02, 0.152]} />)
          : null}
      </group>
      {/* backpack */}
      <group position={packOnBack ? [0, hipY + 0.25, -0.24] : [0, hipY + 0.17, 0.33]}>
        <RB s={[0.36, 0.38, 0.17]} r={0.08} c="#ff6fae" />
        <RB s={[0.22, 0.12, 0.05]} r={0.03} c="#ff9cc8" p={[0, -0.08, packOnBack ? -0.1 : 0.1]} />
        {/* flap */}
        <group position={[0, 0.17, packOnBack ? -0.09 : 0.09]} rotation={[packOnBack ? 0 : -packOpen * 1.9, 0, 0]}>
          <RB s={[0.37, 0.05, 0.19]} r={0.02} c="#ff5a9e" p={[0, 0.02, packOnBack ? 0.08 : -0.08]} />
        </group>
        <Ball r={0.03} c="#ffe066" p={[0.12, 0.12, packOnBack ? -0.1 : 0.1]} />
      </group>
      {/* head */}
      <group position={[0, hipY + 0.7, 0.01]} rotation={[headPitch, headYaw, 0]}>
        <Head kind="kid" face={face} talk={talk} blink={blink} t={t} />
      </group>
      {[-1, 1].map((sd) => (
        <Arm key={sd} side={sd} pose={armPose} sleeve={coat} skin={skin} upper={0.2} lower={0.17} r={0.058} at={[sd * 0.24, hipY + 0.4, 0]} />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- rain
const Rain: React.FC<{ t: number; center: V3; size: V3; count: number; speed: number; opacity: number; len?: number; seed?: number }> = ({
  t,
  center,
  size,
  count,
  speed,
  opacity,
  len = 0.45,
  seed = 3,
}) => {
  const { geo, base } = useMemo(() => {
    const rnd = mulberry32(seed);
    const b = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      b[i * 3] = (rnd() - 0.5) * size[0];
      b[i * 3 + 1] = rnd() * size[1];
      b[i * 3 + 2] = (rnd() - 0.5) * size[2];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    return { geo: g, base: b };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, seed, size[0], size[1], size[2]]);
  const arr = (geo.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
  for (let i = 0; i < count; i++) {
    const x = base[i * 3] + center[0];
    const z = base[i * 3 + 2] + center[2];
    const y = center[1] + size[1] - ((base[i * 3 + 1] + t * speed) % size[1]);
    arr[i * 6] = x;
    arr[i * 6 + 1] = y;
    arr[i * 6 + 2] = z;
    arr[i * 6 + 3] = x + 0.03;
    arr[i * 6 + 4] = y - len;
    arr[i * 6 + 5] = z;
  }
  geo.getAttribute("position").needsUpdate = true;
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#bcd4ff" transparent opacity={opacity} depthWrite={false} />
    </lineSegments>
  );
};

// ---------------------------------------------------------------- bus interior
const SEAT_ZS = [-3.8, -2.7, -1.6, -0.5, 0.6, 1.7, 2.8, 3.9, 5.0, 6.1];

const Seat: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <RB s={[0.92, 0.14, 0.5]} r={0.06} c="#2d4f96" p={[0, 0.5, 0]} />
    <RB s={[0.92, 0.66, 0.12]} r={0.06} c="#2d4f96" p={[0, 0.86, 0.24]} rot={[-0.08, 0, 0]} />
    <RB s={[0.86, 0.06, 0.1]} r={0.03} c="#c9c2b0" p={[0, 1.2, 0.27]} />
    <mesh position={[0, 0.23, 0]} material={clay("#7b7f88")}>
      <cylinderGeometry args={[0.04, 0.05, 0.46, 10]} />
    </mesh>
  </group>
);

const BusInterior: React.FC<{ t: number; speed: number; doorOpen: number; dropTexL: THREE.Texture; dropTexR: THREE.Texture; frontSeatSpot: number; parkWipers?: boolean }> = ({
  t,
  speed,
  doorOpen,
  dropTexL,
  dropTexR,
  frontSeatSpot,
  parkWipers = false,
}) => {
  const glow = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,200,140,0.35)", "busglow");
  const wipe = parkWipers ? -1.5 : speed > 0.05 ? Math.sin(t * 2.4) * 0.75 : -0.75;
  const clockColon = Math.floor(t * 2) % 2 === 0;
  return (
    <group>
      {/* floor + aisle */}
      <RB s={[2.7, 0.1, 15.4]} r={0.03} c="#5b6270" p={[0, -0.05, 1.3]} />
      <RB s={[0.7, 0.02, 15]} r={0.01} c="#3d4350" p={[0, 0.01, 1.4]} />
      {/* ceiling + light strips */}
      <RB s={[2.7, 0.12, 15.4]} r={0.04} c="#efe5cc" p={[0, 2.5, 1.3]} />
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 2.43, 1.3]} material={clay("#fff0c8", "#ffd58a", 1.6)}>
          <boxGeometry args={[0.16, 0.03, 14.6]} />
        </mesh>
      ))}
      {[-4.4, -1.2, 2.0, 5.2].map((z) => (
        <pointLight key={z} position={[0, 2.2, z]} color="#ffcf86" intensity={5.5} distance={6} decay={1.6} />
      ))}
      {/* walls */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <RB s={[0.1, 0.9, sd > 0 ? 10.8 : 15.4]} r={0.03} c="#d9d2bf" p={[sd * 1.33, 0.45, sd > 0 ? 3.6 : 1.3]} />
          <RB s={[0.1, 0.55, 15.4]} r={0.03} c="#d9d2bf" p={[sd * 1.33, 2.2, 1.3]} />
          {Array.from({ length: 14 }).map((_, i) => {
            const z = -5.9 + i * 1.1;
            if (sd > 0 && z < -4.5) return null;
            return <RB key={i} s={[0.1, 1.05, 0.1]} r={0.03} c="#bfb7a2" p={[sd * 1.33, 1.42, z]} />;
          })}
          {/* glass + droplets */}
          <mesh position={[sd * 1.36, 1.42, sd > 0 ? 3.6 : 1.3]} rotation={[0, -sd * Math.PI / 2, 0]}>
            <planeGeometry args={[sd > 0 ? 10.8 : 15.4, 1.0]} />
            <meshStandardMaterial color="#1b2b5a" transparent opacity={0.28} roughness={0.1} depthWrite={false} />
          </mesh>
          <mesh position={[sd * 1.32, 1.42, sd > 0 ? 3.6 : 1.3]} rotation={[0, -sd * Math.PI / 2, 0]}>
            <planeGeometry args={[sd > 0 ? 10.8 : 15.4, 1.0]} />
            <meshBasicMaterial map={sd > 0 ? dropTexR : dropTexL} transparent opacity={0.9} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {/* stanchions */}
      {[-2.2, 0.0, 2.2, 4.4].map((z) =>
        [-0.36, 0.36].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 1.25, z]} material={clay("#f2c230", "#000", 0, 0.45)}>
            <cylinderGeometry args={[0.026, 0.026, 2.5, 10]} />
          </mesh>
        )),
      )}
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, 2.25, 1.3]} rotation={[Math.PI / 2, 0, 0]} material={clay("#f2c230", "#000", 0, 0.45)}>
          <cylinderGeometry args={[0.024, 0.024, 14, 10]} />
        </mesh>
      ))}
      {/* seats */}
      {SEAT_ZS.map((z) => [-0.8, 0.8].map((x) => <Seat key={`${x}${z}`} p={[x, 0, z]} />))}
      {/* soft spot on the empty front seat */}
      {frontSeatSpot > 0.01 ? (
        <pointLight position={[0.75, 1.9, -3.75]} intensity={frontSeatSpot * 3.5} color="#ffe2a8" distance={2.2} decay={1.4} />
      ) : null}
      {/* driver cabin */}
      <RB s={[0.7, 0.14, 0.55]} r={0.06} c="#3b3f48" p={[-0.75, 0.5, -5.0]} />
      <RB s={[0.7, 0.8, 0.14]} r={0.06} c="#3b3f48" p={[-0.75, 0.95, -4.68]} />
      <RB s={[2.6, 0.55, 0.55]} r={0.12} c="#2b2f37" p={[0, 0.95, -6.0]} />
      <RB s={[0.4, 0.16, 0.1]} r={0.03} c="#22252c" p={[-0.25, 1.32, -5.82]} />
      <mesh position={[-0.75, 1.15, -5.58]} rotation={[-1.0, 0, 0]} material={clay("#1f1f22", "#000", 0, 0.5)}>
        <torusGeometry args={[0.2, 0.028, 10, 32]} />
      </mesh>
      <mesh position={[-0.75, 1.05, -5.7]} rotation={[-1.0 + Math.PI / 2, 0, 0]} material={clay("#1f1f22")}>
        <cylinderGeometry args={[0.03, 0.03, 0.3, 8]} />
      </mesh>
      {/* clock display */}
      <mesh position={[-0.25, 1.325, -5.765]}>
        <planeGeometry args={[0.34, 0.11]} />
        <meshBasicMaterial map={ledTex(clockColon ? "clk1" : "clk0", clockColon ? "23:47" : "23 47", "#ffb733", "#090703", 512, 170, 120)} toneMapped={false} />
      </mesh>
      <Glow tex={glow} position={[-0.25, 1.33, -5.74]} size={0.4} color="#ff9a2a" opacity={0.3} />
      {/* windshield + wipers */}
      <mesh position={[0, 1.65, -6.26]}>
        <planeGeometry args={[2.6, 1.25]} />
        <meshStandardMaterial color="#14224a" transparent opacity={0.35} roughness={0.1} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.65, -6.24]}>
        <planeGeometry args={[2.6, 1.25]} />
        <meshBasicMaterial map={dropTexL} transparent opacity={0.85} depthWrite={false} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <group key={x} position={[x, 1.08, -6.22]} rotation={[0, 0, wipe]}>
          <RB s={[0.03, 0.95, 0.02]} r={0.01} c="#111" p={[0, 0.47, 0]} />
        </group>
      ))}
      {/* mirror */}
      <RB s={[0.5, 0.12, 0.05]} r={0.03} c="#2a2a2a" p={[0, 2.22, -5.95]} />
      {/* front door (bi-fold panels) */}
      {[-5.38, -4.82].map((z, i) => (
        <group key={z} position={[1.3 - doorOpen * 0.18, 1.1, z + (i === 0 ? -1 : 1) * doorOpen * 0.2]} rotation={[0, (i === 0 ? 1 : -1) * doorOpen * 1.25, 0]}>
          <RB s={[0.06, 2.1, 0.54]} r={0.02} c="#c9c2b0" />
          <mesh position={[0.035, 0.35, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.42, 1.1]} />
            <meshStandardMaterial color="#1b2b5a" transparent opacity={0.55} roughness={0.1} />
          </mesh>
        </group>
      ))}
      <RB s={[0.5, 0.2, 1.1]} r={0.03} c="#4b505c" p={[1.05, 0.1, -5.1]} />
      {/* outside: city bokeh walls */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 6, 1.6, 1.3]} rotation={[0, -sd * Math.PI / 2, 0]}>
          <planeGeometry args={[26, 6]} />
          <meshBasicMaterial map={bokehTex(sd > 0 ? "bokehR" : "bokehL")} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

// passing street lights seen through the windows
const PassingLights: React.FC<{ t: number; travel: number }> = ({ t, travel }) => {
  const glow = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,170,80,0.35)", "streetglow");
  return (
    <group>
      {[-1, 1].map((sd) =>
        [0, 1, 2, 3, 4].map((k) => {
          const z = ((((k * 6.3 + (sd > 0 ? 2.1 : 0) + travel) % 31.5) + 31.5) % 31.5) - 18;
          return <Glow key={`${sd}${k}`} tex={glow} position={[sd * 3.6, 3.2, z]} size={2.6} color="#ffb060" opacity={0.75 + 0.05 * Math.sin(t)} />;
        }),
      )}
    </group>
  );
};

// ---------------------------------------------------------------- exterior
const BusBody: React.FC<{ brake: number; t: number }> = ({ brake }) => {
  const glow = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,220,170,0.35)", "headglow");
  return (
    <group>
      <RB s={[2.5, 2.7, 12]} r={0.28} c="#ece8dc" p={[0, 1.8, 0]} />
      <RB s={[2.53, 0.34, 12.02]} r={0.08} c="#2f62b0" p={[0, 1.05, 0]} />
      <RB s={[2.53, 0.12, 12.02]} r={0.04} c="#f2c230" p={[0, 1.3, 0]} />
      {/* side windows (warm interior) */}
      {[-1, 1].map((sd) =>
        Array.from({ length: 8 }).map((_, i) => (
          <mesh key={`${sd}${i}`} position={[sd * 1.262, 2.25, -4.1 + i * 1.22]} rotation={[0, sd * Math.PI / 2, 0]}>
            <planeGeometry args={[1.02, 0.95]} />
            <meshStandardMaterial color="#ffcf7a" emissive="#ffb54a" emissiveIntensity={1.4} roughness={0.4} />
          </mesh>
        )),
      )}
      {/* windshield */}
      <mesh position={[0, 2.15, -6.005]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.2, 1.25]} />
        <meshStandardMaterial color="#1a1e2c" emissive="#ffb54a" emissiveIntensity={0.12} roughness={0.15} />
      </mesh>
      {/* destination LED */}
      <mesh position={[0, 3.0, -6.01]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.9, 0.32]} />
        <meshBasicMaterial map={ledTex("dest", "ÚLTIMA VIAGEM", "#ffb733", "#0b0904", 1024, 172, 112)} toneMapped={false} />
      </mesh>
      {/* headlights */}
      {[-0.85, 0.85].map((x) => (
        <group key={x}>
          <RB s={[0.42, 0.22, 0.06]} r={0.05} m={clay("#fffbe8", "#fff3c4", 2.5)} p={[x, 0.78, -6.01]} />
          <Glow tex={glow} position={[x, 0.78, -6.15]} size={1.3} color="#fff1c8" opacity={0.9} />
          <mesh position={[x, 0.55, -10.2]} rotation={[-Math.PI / 2 + 0.06, 0, 0]}>
            <coneGeometry args={[1.5, 8, 24, 1, true]} />
            <meshBasicMaterial color="#fff3cf" transparent opacity={0.05} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {/* tail / brake lights */}
      {[-0.95, 0.95].map((x) => (
        <group key={x}>
          <RB s={[0.3, 0.3, 0.06]} r={0.05} m={clay("#ff3030", "#ff2020", 0.8 + brake * 2.5)} p={[x, 0.95, 6.01]} />
          <Glow tex={glow} position={[x, 0.95, 6.15]} size={0.8 + brake * 1.6} color="#ff3a2a" opacity={0.6 + brake * 0.4} />
        </group>
      ))}
      {/* wheels */}
      {[-1.18, 1.18].map((x) =>
        [-3.8, 3.6].map((z) => (
          <group key={`${x}${z}`} position={[x, 0.5, z]} rotation={[0, 0, Math.PI / 2]}>
            <mesh material={clay("#1b1b1e")}>
              <cylinderGeometry args={[0.5, 0.5, 0.34, 24]} />
            </mesh>
            <mesh position={[0, x > 0 ? 0.18 : -0.18, 0]} material={clay("#9aa0a8")}>
              <cylinderGeometry args={[0.24, 0.24, 0.02, 16]} />
            </mesh>
          </group>
        )),
      )}
      {/* side mirrors */}
      {[-1.4, 1.4].map((x) => (
        <RB key={x} s={[0.08, 0.3, 0.16]} r={0.03} c="#222" p={[x, 2.2, -5.7]} />
      ))}
    </group>
  );
};

const StreetLight: React.FC<{ p: V3 }> = ({ p }) => {
  const glow = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,170,80,0.35)", "streetglow");
  return (
    <group position={p}>
      <mesh position={[0, 2.6, 0]} material={clay("#5c6370")}>
        <cylinderGeometry args={[0.07, 0.09, 5.2, 10]} />
      </mesh>
      <RB s={[1.3, 0.08, 0.08]} r={0.03} c="#5c6370" p={[-0.6, 5.15, 0]} />
      <RB s={[0.45, 0.12, 0.25]} r={0.04} m={clay("#ffe0a8", "#ffb25a", 2)} p={[-1.15, 5.08, 0]} />
      <Glow tex={glow} position={[-1.15, 4.95, 0]} size={3.6} color="#ffb060" opacity={0.85} />
      <pointLight position={[-1.15, 4.7, 0]} color="#ffae5c" intensity={38} distance={16} decay={1.6} />
      <mesh position={[-1.4, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 5, 1]}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial map={glow} color="#ff9a40" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

const Street: React.FC<{ travel: number; stop?: boolean }> = ({ travel, stop }) => {
  const wrap = (z: number, period: number, shift: number) => ((((z + travel) % period) + period) % period) - shift;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]}>
        <planeGeometry args={[40, 140]} />
        <meshStandardMaterial color="#1a1d26" roughness={0.28} metalness={0.45} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => (
        <RB key={i} s={[0.14, 0.012, 2]} r={0.005} c="#d8d8d0" p={[-1.9, 0.01, wrap(i * 6, 84, 64)]} />
      ))}
      <RB s={[0.3, 0.2, 140]} r={0.05} c="#8a8f99" p={[3.3, 0.1, -20]} />
      <RB s={[4, 0.18, 140]} r={0.05} c="#5d626c" p={[5.4, 0.09, -20]} />
      <RB s={[0.3, 0.2, 140]} r={0.05} c="#8a8f99" p={[-5.6, 0.1, -20]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <StreetLight key={i} p={[3.8, 0, wrap(i * 17, 85, 62)]} />
      ))}
      {Array.from({ length: 10 }).map((_, i) => {
        const sd = i % 2 === 0 ? 1 : -1;
        const h = 6 + ((i * 37) % 9);
        return (
          <mesh key={i} position={[sd * (12 + (i % 3) * 3), h / 2, wrap(i * 13, 130, 100)]}>
            <boxGeometry args={[6, h, 8]} />
            <meshStandardMaterial color="#121a2e" emissive="#ffffff" emissiveMap={buildingTex()} emissiveIntensity={0.9} roughness={0.9} />
          </mesh>
        );
      })}
      {stop ? <BusStop /> : null}
    </group>
  );
};

const BusStop: React.FC = () => (
  <group position={[4.4, 0.18, -4]}>
    <RB s={[1.5, 0.08, 3.2]} r={0.03} c="#3a4252" p={[0.2, 2.5, 0]} />
    {[-1.4, 1.4].map((z) => (
      <mesh key={z} position={[0.85, 1.25, z]} material={clay("#5c6370")}>
        <cylinderGeometry args={[0.05, 0.05, 2.5, 8]} />
      </mesh>
    ))}
    <RB s={[0.05, 1.6, 2.8]} r={0.02} c="#9fb4d8" p={[0.9, 1.3, 0]} />
    <RB s={[0.45, 0.08, 2.4]} r={0.03} c="#8b6a4a" p={[0.55, 0.5, 0]} />
    {/* sign */}
    <mesh position={[-0.7, 1.4, -2.2]} material={clay("#5c6370")}>
      <cylinderGeometry args={[0.04, 0.04, 2.8, 8]} />
    </mesh>
    <mesh position={[-0.65, 2.75, -2.27]} rotation={[0, 2.5, 0]}>
      <planeGeometry args={[1.3, 0.65]} />
      <meshStandardMaterial map={stopSignTex()} emissive="#ffffff" emissiveMap={stopSignTex()} emissiveIntensity={0.35} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

// ---------------------------------------------------------------- talk / camera helpers
export const talkAmp = (talk: TalkWindow[] | undefined, who: string, t: number) => {
  if (!talk) return 0;
  for (const w of talk) {
    if (w.who === who && t >= w.startSec && t <= w.endSec) {
      return 0.35 + 0.65 * Math.abs(Math.sin((t - w.startSec) * Math.PI * 4.2));
    }
  }
  return 0;
};

const DRIVER: V3 = [-0.75, 0, -5.0];
const FRONT_SEAT: V3 = [0.8, 0, -3.8];

export interface Cam {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

export const lerpCam = (a: [THREE.Vector3, THREE.Vector3, number], b: [THREE.Vector3, THREE.Vector3, number], k: number): Cam => ({
  pos: a[0].clone().lerp(b[0], k),
  look: a[1].clone().lerp(b[1], k),
  fov: a[2] + (b[2] - a[2]) * k,
});

// ---------------------------------------------------------------- main
export const BusScene3D: React.FC<{
  shot: BusShot;
  durationInFrames?: number;
  faces?: Record<string, string>;
  talk?: TalkWindow[];
  beats?: number[];
}> = ({ shot, durationInFrames, faces, talk, beats = [] }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames: compDur } = useVideoConfig();
  const dur = Math.max(1, durationInFrames ?? compDur);
  const durSec = dur / fps;
  const t = frame / fps;
  const lin = Math.min(1, Math.max(0, frame / dur));
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const glow = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,210,150,0.35)", "busglow");

  const fA = (faces?.antonio ?? "neutral") as Face;
  const fL = (faces?.lara ?? "neutral") as Face;
  const tA = talkAmp(talk, "antonio", t);
  const tL = talkAmp(talk, "lara", t);

  const exterior = shot === "bus-ext-rain" || shot === "bus-stop" || shot === "bus-end";
  const moving = !["bus-stop", "bus-end", "backpack", "drawing", "hug"].includes(shot);
  const speed = moving ? 1 : 0;

  // shared rain textures (offset animates the droplets sliding)
  const dropL = rainDropTex();
  const dropTexL = useMemo(() => {
    const c = dropL.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(6, 1);
    c.needsUpdate = true;
    return c;
  }, [dropL]);
  const dropTexR = useMemo(() => {
    const c = dropL.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(5, 1);
    c.needsUpdate = true;
    return c;
  }, [dropL]);
  dropTexL.offset.set(speed * t * 0.08, t * 0.05);
  dropTexR.offset.set(-speed * t * 0.08, t * 0.045);
  const bokL = bokehTex("bokehL");
  const bokR = bokehTex("bokehR");
  bokL.wrapS = THREE.RepeatWrapping;
  bokR.wrapS = THREE.RepeatWrapping;
  bokL.offset.x = speed * t * 0.06;
  bokR.offset.x = -speed * t * 0.06;

  // ----- camera per shot: frame a subject by WIDTH in meters (9:16 has a narrow horizontal FOV)
  const ASPECT = width / height;
  const frameBy = (look0: THREE.Vector3, look1: THREE.Vector3, dir: THREE.Vector3, w0: number, w1: number, fov = 50): Cam => {
    const w = w0 + (w1 - w0) * p;
    const hHalf = Math.tan(((fov / 2) * Math.PI) / 180) * ASPECT;
    const dist = w / 2 / hHalf;
    const look = look0.clone().lerp(look1, p);
    return { pos: look.clone().add(dir.clone().normalize().multiplyScalar(dist)), look, fov };
  };
  const HA = v(-0.75, 1.6, -5.04);
  const HL = v(0.8, 1.27, -3.8);
  let cam: Cam;
  const sway = moving ? v(Math.sin(t * 7.1) * 0.006, Math.sin(t * 11.3) * 0.006 + Math.sin(t * 1.3) * 0.01, 0) : v(0, 0, 0);
  switch (shot) {
    case "bus-ext-rain":
      cam = lerpCam([v(4.6, 0.9, -22), v(0, 1.9, -4), 50], [v(3.7, 1.25, -18), v(0, 2.0, -4), 50], p);
      break;
    case "driver-close":
      cam = frameBy(HA.clone().add(v(0, -0.05, 0)), HA, v(0.3, 0.12, -1), 1.15, 0.85);
      break;
    case "dash-clock":
      cam = frameBy(v(-0.3, 1.3, -5.72), v(-0.25, 1.33, -5.76), v(0.25, 0.55, 1), 0.75, 0.5);
      break;
    case "empty-seat":
      cam = frameBy(v(0.75, 0.9, -3.8), v(0.8, 0.85, -3.8), v(-0.4, 0.5, -1), 1.9, 1.35);
      break;
    case "door-open":
      cam = frameBy(v(1.15, 1.15, -5.1), v(1.0, 1.05, -4.7), v(-0.7, 0.28, 1), 2.1, 1.7);
      break;
    case "lara-seat":
      cam = frameBy(HL.clone().add(v(0, -0.2, 0)), HL.clone().add(v(0, -0.12, 0)), v(-0.3, 0.12, -1), 1.05, 0.85);
      break;
    case "driver-gentle":
      cam = frameBy(HA, HA, v(0.6, 0.22, -1), 0.95, 0.8);
      break;
    case "lara-close":
      cam = frameBy(HL, HL, v(-0.28, 0.05, -1), 0.72, 0.58);
      break;
    case "two-shot":
      cam = lerpCam([v(1.05, 2.2, -2.5), v(-0.2, 1.25, -4.6), 66], [v(0.95, 2.12, -2.75), v(-0.25, 1.3, -4.7), 62], p);
      break;
    case "lara-name":
      cam = frameBy(HL, HL, v(-0.12, -0.04, -1), 0.9, 0.72);
      break;
    case "driver-shock": {
      // dolly zoom: camera pulls back while the lens narrows, face keeps its size
      const k = interpolate(lin, [0, 0.55], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
      const dist = 1.1 + k * 1.3;
      const fw = 0.62;
      const fov = (2 * Math.atan(fw / 2 / ASPECT / dist) * 180) / Math.PI;
      cam = { pos: HA.clone().add(v(0.05, 0.02, -1).normalize().multiplyScalar(dist)), look: HA.clone(), fov };
      break;
    }
    case "badge":
      cam = frameBy(v(-0.88, 1.16, -5.2), v(-0.9, 1.12, -5.21), v(0.2, 0.75, -1), 0.7, 0.55);
      break;
    case "bus-stop":
      cam = lerpCam([v(8.2, 1.5, -14), v(0.5, 1.7, -1), 50], [v(7.4, 1.8, -12.5), v(0.3, 1.8, -2), 50], p);
      break;
    case "backpack":
      cam = frameBy(v(0.8, 0.95, -3.95), v(0.78, 1.0, -4.05), v(-0.35, 0.65, -1), 1.0, 0.8);
      break;
    case "drawing":
      cam = frameBy(v(0.05, 1.33, -4.6), v(0.05, 1.33, -4.6), v(0, 0.02, 1), 0.95, 0.82);
      break;
    case "hug":
      cam = frameBy(v(-0.45, 1.3, -5.0), v(-0.45, 1.32, -5.0), v(0.45, 0.3, 1), 1.35, 1.15);
      break;
    case "bus-end":
    default:
      cam = lerpCam([v(8.5, 1.6, -15), v(0, 1.8, -1), 50], [v(11.5, 6.5, -18), v(0, 1.6, 0), 50], p);
      break;
  }
  cam.pos.add(sway);

  // ----- story beats
  const doorBeat = beats[0] ?? durSec * 0.3;
  const doorOpen =
    shot === "door-open"
      ? interpolate(t, [doorBeat - 0.15, doorBeat + 0.45], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) })
      : shot === "lara-seat" || shot === "two-shot"
        ? 0
        : 0;

  // Lara walking in during door-open
  let laraPos: V3 = FRONT_SEAT;
  let laraRot = Math.PI;
  let laraPose: "stand" | "walk" | "sit" | "sit-pack" | "hug" = "sit";
  let laraVisible = true;
  if (shot === "door-open") {
    const w0 = doorBeat + 0.35;
    const a = interpolate(t, [w0, w0 + 0.9], [0, 1], clamp);
    const b = interpolate(t, [w0 + 0.9, w0 + 1.9], [0, 1], clamp);
    laraVisible = t > w0 - 0.2;
    laraPos = [2.3 - a * 1.25 - b * 0.15, a * 0.18 * (1 - b), -5.1 + b * 0.9];
    laraRot = b > 0 ? Math.PI - 0.2 : -Math.PI / 2;
    laraPose = "walk";
  }
  if (["driver-close", "dash-clock", "empty-seat", "driver-shock", "badge"].includes(shot)) laraVisible = shot === "driver-shock" || shot === "badge";
  if (shot === "backpack") laraPose = "sit-pack";
  if (shot === "hug") {
    laraPos = [-0.18, 0, -5.0];
    laraRot = -Math.PI / 2;
    laraPose = "hug";
  }
  const packOpen = shot === "backpack" ? interpolate(t, [(beats[0] ?? 0.3) - 0.1, (beats[0] ?? 0.3) + 0.5], [0, 1], clamp) : 0;

  // heads looking around
  const laraYaw = shot === "lara-seat" || shot === "lara-close" || shot === "lara-name" || shot === "two-shot" ? 0.55 : shot === "backpack" ? 0.2 : 0;
  const laraPitch = shot === "backpack" ? 0.35 : shot === "lara-name" ? -0.05 : 0;
  const antYaw =
    shot === "driver-close" ? -0.35 + Math.sin(t * 0.8) * 0.05 : shot === "driver-gentle" || shot === "two-shot" ? -0.55 : shot === "door-open" ? -0.9 : shot === "dash-clock" ? 0.1 : 0;
  const antPitch = shot === "dash-clock" ? 0.25 : shot === "driver-shock" ? -0.04 : shot === "backpack" ? 0.15 : 0;
  const antPose: "drive" | "hug" | "hold" | "rest" = shot === "hug" ? "hug" : shot === "drawing" ? "hold" : ["backpack"].includes(shot) ? "rest" : "drive";
  const antRot = shot === "hug" ? Math.PI / 2 : shot === "backpack" ? Math.PI + 0.6 : Math.PI;

  const showDriver = !exterior && shot !== "drawing";
  const travel = speed * t * 9 + (shot === "bus-ext-rain" ? 0 : 7);

  // bus-stop: bus decelerates into the stop
  const busZ = shot === "bus-stop" ? interpolate(lin, [0, 0.75], [16, 0], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const brake = shot === "bus-stop" ? interpolate(lin, [0.2, 0.35], [0, 1], clamp) : shot === "bus-end" ? 0.2 : 0;

  // drawing reveal beats
  const vo = beats[2] ?? durSec * 0.75;
  const voPop = interpolate(t, [vo - 0.05, vo + 0.25, vo + 0.45], [0, 1.2, 1], clamp);
  const manHi = interpolate(t, [(beats[0] ?? 0) - 0.05, (beats[0] ?? 0) + 0.25, (beats[0] ?? 0) + 1.1], [0, 0.7, 0], clamp);
  const busHi = interpolate(t, [(beats[1] ?? 1) - 0.05, (beats[1] ?? 1) + 0.25, (beats[1] ?? 1) + 1.1], [0, 0.7, 0], clamp);
  const tearDrop = shot === "drawing" ? interpolate(t, [vo + 0.4, vo + 0.85], [0, 1], clamp) : 0;

  const warmBoost = shot === "hug" ? interpolate(lin, [0, 0.7], [0.4, 1.4], clamp) : 0;

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: "#070d1f" }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      {exterior ? (
        <>
          <fog attach="fog" args={["#0a1430", 10, 55]} />
          <hemisphereLight args={["#2a3d78", "#0b0e18", 0.55]} />
          <directionalLight position={[-6, 10, -4]} intensity={0.25} color="#6f8cff" />
          <Street travel={shot === "bus-ext-rain" ? travel : 0} stop={shot !== "bus-ext-rain"} />
          <group position={[0, 0, busZ]}>
            <BusBody brake={brake} t={t} />
            {shot === "bus-ext-rain" ? <pointLight position={[0, 1.2, -9]} color="#fff0c8" intensity={8} distance={10} /> : null}
          </group>
          <Rain t={t} center={[cam.pos.x * 0.5, 0, cam.pos.z * 0.5 - 2]} size={[16, 9, 22]} count={2600} speed={11} opacity={0.32} seed={5} />
          <Rain t={t} center={[cam.pos.x, 0, cam.pos.z - 4]} size={[5, 6, 6]} count={500} speed={12} opacity={0.5} len={0.6} seed={9} />
        </>
      ) : (
        <>
          <ambientLight intensity={0.35} color="#ffe2b8" />
          <hemisphereLight args={["#ffe9c6", "#2a3255", 0.35]} />
          <directionalLight position={[3, 2, 1]} intensity={0.3} color="#7f9cff" />
          {warmBoost > 0 ? <pointLight position={[0.2, 1.9, -4.2]} color="#ffc070" intensity={warmBoost * 2.5} distance={5} decay={1.5} /> : null}
          <BusInterior t={t} speed={speed} doorOpen={doorOpen} dropTexL={dropTexL} dropTexR={dropTexR} frontSeatSpot={shot === "empty-seat" ? 1 : 0} parkWipers={shot === "driver-close" || shot === "driver-gentle" || shot === "driver-shock" || shot === "badge"} />
          <PassingLights t={t} travel={travel} />
          {shot === "door-open" ? (
            <>
              <Rain t={t} center={[2.6, 0, -5.1]} size={[2.4, 3.2, 2.6]} count={420} speed={9} opacity={0.55} seed={11} />
              <Glow tex={glow} position={[4.5, 3.4, -5.6]} size={4} color="#ffb060" opacity={0.7} />
              <pointLight position={[2.2, 2.4, -5.1]} color="#9fb8ff" intensity={4 * doorOpen} distance={4} />
            </>
          ) : null}
          {showDriver ? (
            <group position={DRIVER} rotation={[0, antRot, 0]}>
              <Antonio t={t} face={fA} talk={tA} pose={antPose} headYaw={antYaw} headPitch={antPitch} />
            </group>
          ) : null}
          {laraVisible && shot !== "drawing" ? (
            <group position={laraPos} rotation={[0, laraRot, 0]}>
              <Lara t={t} face={fL} talk={tL} pose={laraPose} headYaw={laraYaw} headPitch={laraPitch} packOpen={packOpen} />
            </group>
          ) : null}
          {shot === "backpack" ? (
            <group
              position={[0.78, interpolate(t, [(beats[1] ?? 1.2) - 0.3, (beats[1] ?? 1.2) + 0.5], [0.75, 1.15], clamp), interpolate(t, [(beats[1] ?? 1.2) - 0.3, (beats[1] ?? 1.2) + 0.5], [-4.1, -4.3], clamp)]}
              rotation={[-0.4, 0.3, 0.05]}
              scale={interpolate(t, [(beats[0] ?? 0.3) + 0.2, (beats[0] ?? 0.3) + 0.5], [0.01, 1], clamp)}
            >
              <mesh>
                <planeGeometry args={[0.3, 0.22]} />
                <meshStandardMaterial map={drawingTex()} side={THREE.DoubleSide} roughness={0.9} />
              </mesh>
            </group>
          ) : null}
          {shot === "drawing" ? (
            <group position={[0.05, 1.33, -4.6]} rotation={[Math.sin(t * 1.3) * 0.03, Math.sin(t * 0.9) * 0.04, Math.sin(t * 1.1) * 0.015]}>
              <mesh>
                <planeGeometry args={[0.72, 0.54]} />
                <meshStandardMaterial map={drawingTex()} roughness={0.95} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0.06, -0.16, 0.004]} scale={[voPop, voPop, 1]}>
                <planeGeometry args={[0.3, 0.15]} />
                <meshBasicMaterial map={voTex()} transparent depthWrite={false} />
              </mesh>
              <mesh position={[-0.18, 0.04, 0.003]}>
                <circleGeometry args={[0.14, 32]} />
                <meshBasicMaterial color="#ffe27a" transparent opacity={manHi * 0.45} depthWrite={false} />
              </mesh>
              <mesh position={[0.15, 0.02, 0.003]} scale={[1.6, 0.9, 1]}>
                <circleGeometry args={[0.14, 32]} />
                <meshBasicMaterial color="#ffe27a" transparent opacity={busHi * 0.45} depthWrite={false} />
              </mesh>
              {/* tear drop falls on the paper */}
              {tearDrop > 0 && tearDrop < 1 ? (
                <mesh position={[-0.05, 0.35 - tearDrop * 0.4, 0.05]}>
                  <sphereGeometry args={[0.012, 10, 8]} />
                  <meshStandardMaterial color="#bfe3ff" emissive="#4aa0ff" emissiveIntensity={0.3} transparent opacity={0.9} />
                </mesh>
              ) : null}
              {tearDrop >= 1 ? (
                <mesh position={[-0.05, -0.05, 0.003]}>
                  <circleGeometry args={[0.035, 24]} />
                  <meshBasicMaterial color="#7fa8e8" transparent opacity={0.35} depthWrite={false} />
                </mesh>
              ) : null}
              {/* grandpa's thumbs + sleeves holding the paper */}
              {[-1, 1].map((sd) => (
                <group key={sd}>
                  <Ball r={0.045} c="#e2a77e" p={[sd * 0.36, -0.12, 0.02]} s={[1, 1.3, 0.7]} />
                  <Cap r={0.06} len={0.3} c="#2f62b0" p={[sd * 0.42, -0.34, 0.08]} rot={[0.5, 0, sd * 0.4]} />
                </group>
              ))}
            </group>
          ) : null}
        </>
      )}
    </ThreeCanvas>
  );
};
