import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, mulberry32 } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Plane, basic } from "./CidaScene3D";
import { Lv2Face, plastic } from "./RobloxLurkerV2Scene3D";
import { Bench, Bin, Car, Hydrant, Tree } from "./RobloxLurkerV3Scene3D";
import { ToonOutfit } from "./ToonChar";
import { RobloxR6, r6HandTip } from "./RobloxR6";
import { hop } from "./CartoonFx";
import { handheld, jumpCycle, key1, keyed, settle } from "./animKeys";

/** a tree whose crown sways in the wind (ambient layer: the world moves without the characters) */
export const SwayTree: React.FC<{ p: V3; s?: number; t: number }> = ({ p, s = 1, t }) => (
  <group position={p} rotation={[Math.sin(t * 0.9 + p[2]) * 0.015, 0, Math.sin(t * 1.3 + p[0]) * 0.025]}>
    <Tree p={[0, 0, 0]} s={s} />
  </group>
);
/** steam rising from a manhole: soft puffs that grow and fade */
const Steam: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    {Array.from({ length: 7 }).map((_, i) => {
      const u = ((t * 0.45 + i / 7) % 1 + 1) % 1;
      return (
        <mesh key={i} position={[Math.sin(i * 2.1 + t) * 0.12 * u, 0.1 + u * 1.6, Math.cos(i * 1.7) * 0.1 * u]} scale={0.18 + u * 0.45} material={glowMat("#c9d6ea", 0.22 * Math.sin(u * Math.PI))}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      );
    })}
  </group>
);

/**
 * "In This World: animal bites give you powers" — validated recipe VIRAL_PLAYBOOK 10.15 (Roblox R6, living motion).
 * World rule: an animal bite gives you its power for one day, until midnight. A firefly bite = you see 10 seconds ahead.
 * Every vision shows the same dark crosswalk; the rider never sees Leo because it's dark. Fireflies don't run: they shine.
 * Locations, one group each and far apart: lore street (x 80), park at dusk (x -80), ice-cream sidewalk (z 80),
 * crosswalk at night (origin), alley at night (z -80), bedroom (x 160).
 * Visions (blue tint + "+10s" HUD) are flagged per shot; the on-screen countdown comes from faces.cdA / faces.cdB.
 */

export type FireflyShot =
  | "ff-hook"
  | "ff-lion"
  | "ff-mosquito"
  | "ff-uncle"
  | "ff-park"
  | "ff-bite"
  | "ff-eyes"
  | "ff-cone-vision"
  | "ff-cone-real"
  | "ff-ball"
  | "ff-vision-cross"
  | "ff-panic"
  | "ff-turn"
  | "ff-alley-run"
  | "ff-alley-vision"
  | "ff-alley-stop"
  | "ff-hide"
  | "ff-rider"
  | "ff-stand"
  | "ff-shine"
  | "ff-brake"
  | "ff-room"
  | "ff-window"
  | "ff-eye";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const VISION: FireflyShot[] = ["ff-cone-vision", "ff-vision-cross", "ff-alley-vision", "ff-rider", "ff-window", "ff-eye"];
const COUNTDOWN: FireflyShot[] = ["ff-panic", "ff-turn", "ff-alley-run", "ff-alley-stop", "ff-hide", "ff-stand", "ff-shine"];

// ---------------------------------------------------------------- textures
export function signTex(key: string, text: string, bg: string, fg: string, w = 512, h = 150, font = 70): THREE.Texture {
  return canvasTex(`ff_sign_${key}`, w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 6;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = fg;
    g.font = `900 ${font}px Arial Black, Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 4);
  });
}
export function windowsTex(key: string, cols: number, rows: number, seed: number, wall: string, lit: boolean): THREE.Texture {
  return canvasTex(`ff_win_${key}`, 512, 512, (g) => {
    const rnd = mulberry32(seed);
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 512);
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        g.fillStyle = "#e9ecef";
        g.fillRect(c * cw + cw * 0.15, r * rh + rh * 0.15, cw * 0.7, rh * 0.66);
        g.fillStyle = lit ? (rnd() > 0.4 ? "#ffd98a" : "#26324a") : rnd() > 0.5 ? "#8fb8de" : "#a9c9e8";
        g.fillRect(c * cw + cw * 0.21, r * rh + rh * 0.21, cw * 0.58, rh * 0.54);
      }
  });
}
const surfCache = new Map<string, THREE.MeshStandardMaterial>();
/** Roblox-style smooth surfaces (no studs) with a material texture */
export function surfMat(kind: "grass" | "concrete" | "asphalt" | "brick" | "wood", color: string, rx: number, ry: number): THREE.MeshStandardMaterial {
  const key = `${kind}_${color}_${rx}_${ry}`;
  const hit = surfCache.get(key);
  if (hit) return hit;
  const tex = canvasTex(`ff_surf_${key}`, 256, 256, (g) => {
    const rnd = mulberry32(kind.length * 977 + color.length * 31);
    g.fillStyle = color;
    g.fillRect(0, 0, 256, 256);
    const base = new THREE.Color(color);
    const speck = (n: number, size: number, amt: number) => {
      for (let i = 0; i < n; i++) {
        const c = base.clone().offsetHSL(0, 0, (rnd() - 0.5) * amt);
        g.fillStyle = `#${c.getHexString()}`;
        g.fillRect(rnd() * 256, rnd() * 256, size * (0.5 + rnd()), size * (0.5 + rnd()));
      }
    };
    if (kind === "grass") {
      speck(1400, 3, 0.12);
      g.strokeStyle = `#${base.clone().offsetHSL(0, 0.05, 0.08).getHexString()}`;
      g.lineWidth = 1.5;
      for (let i = 0; i < 260; i++) {
        const x = rnd() * 256;
        const y = rnd() * 256;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rnd() - 0.5) * 4, y - 5 - rnd() * 4);
        g.stroke();
      }
    } else if (kind === "concrete") {
      speck(900, 2, 0.06);
      g.strokeStyle = "rgba(0,0,0,0.18)";
      g.lineWidth = 3;
      g.strokeRect(1.5, 1.5, 253, 253);
    } else if (kind === "asphalt") {
      speck(2200, 2, 0.1);
    } else if (kind === "brick") {
      const mortar = `#${base.clone().offsetHSL(0, -0.2, 0.18).getHexString()}`;
      g.fillStyle = mortar;
      g.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 8; r++)
        for (let c = -1; c < 5; c++) {
          const cc = base.clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.12);
          g.fillStyle = `#${cc.getHexString()}`;
          g.fillRect(c * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26);
        }
    } else {
      speck(600, 2, 0.08);
      g.strokeStyle = "rgba(0,0,0,0.22)";
      g.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(0, i * 64 + 1);
        g.lineTo(256, i * 64 + 1);
        g.stroke();
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: kind === "asphalt" ? 0.7 : 0.92 });
  surfCache.set(key, m);
  return m;
}
/** soft radial glow, used additively (firefly light, Leo shining, the eye) */
function glowTex(color: string): THREE.Texture {
  return canvasTex(`ff_glow_${color}`, 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, color);
    gr.addColorStop(0.25, color);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });
}
export const glowMat = (color: string, op: number) => {
  const k = Math.round(op * 20) / 20;
  return basic(`ff_glowm_${color}_${k}`, glowTex(color), { transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
};
function countTex(n: number): THREE.Texture {
  return canvasTex(`ff_count_${n}`, 320, 320, (g) => {
    g.clearRect(0, 0, 320, 320);
    const col = n <= 3 ? "#ff6b6b" : "#ffd43b";
    g.fillStyle = "rgba(10,12,20,0.72)";
    g.beginPath();
    g.arc(160, 160, 140, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = col;
    g.lineWidth = 14;
    g.beginPath();
    g.arc(160, 160, 132, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * n) / 10);
    g.stroke();
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "900 150px 'Arial Black', Arial, sans-serif";
    g.lineJoin = "round";
    g.lineWidth = 12;
    g.strokeStyle = "#000000";
    g.strokeText(String(n), 160, 168);
    g.fillStyle = col;
    g.fillText(String(n), 160, 168);
  });
}
function visionLabelTex(): THREE.Texture {
  return canvasTex("ff_vlabel", 512, 140, (g) => {
    g.clearRect(0, 0, 512, 140);
    g.fillStyle = "rgba(8,30,60,0.75)";
    g.beginPath();
    g.roundRect(6, 6, 500, 128, 40);
    g.fill();
    g.strokeStyle = "#7ee0ff";
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = "#7ee0ff";
    g.beginPath();
    g.moveTo(52, 40);
    g.lineTo(100, 70);
    g.lineTo(52, 100);
    g.fill();
    g.font = "900 76px 'Arial Black', Arial, sans-serif";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 8;
    g.strokeStyle = "#000000";
    g.strokeText("+10s", 130, 74);
    g.fillStyle = "#ffffff";
    g.fillText("+10s", 130, 74);
  });
}
function vignetteTex(): THREE.Texture {
  return canvasTex("ff_vign", 256, 456, (g) => {
    g.clearRect(0, 0, 256, 456);
    const gr = g.createRadialGradient(128, 228, 90, 128, 228, 290);
    gr.addColorStop(0, "rgba(60,180,255,0)");
    gr.addColorStop(1, "rgba(60,180,255,0.85)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 456);
  });
}
function clockTex(sec: number): THREE.Texture {
  const s = Math.floor(sec) % 60;
  return canvasTex(`ff_clock_${s}`, 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = "#fffdf5";
    g.beginPath();
    g.arc(128, 128, 120, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 12;
    g.strokeStyle = "#1c3d6e";
    g.stroke();
    g.fillStyle = "#212529";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillRect(128 + Math.sin(a) * 98 - 4, 128 - Math.cos(a) * 98 - 4, 8, 8);
    }
    const hand = (a: number, len: number, w: number, c: string) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(128, 128);
      g.lineTo(128 + Math.sin(a) * len, 128 - Math.cos(a) * len);
      g.stroke();
    };
    // 11:59 and the seconds running
    hand(((11 + 59 / 60) / 12) * Math.PI * 2, 58, 12, "#212529");
    hand((59 / 60) * Math.PI * 2, 88, 8, "#212529");
    hand((s / 60) * Math.PI * 2, 96, 3, "#e03131");
    g.fillStyle = "#e03131";
    g.beginPath();
    g.arc(128, 128, 8, 0, Math.PI * 2);
    g.fill();
  });
}
function eyeTex(): THREE.Texture {
  return canvasTex("ff_eye", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    const gr = g.createRadialGradient(256, 256, 20, 256, 256, 240);
    gr.addColorStop(0, "#fffbd0");
    gr.addColorStop(0.35, "#d8ff4a");
    gr.addColorStop(0.8, "#7bd61c");
    gr.addColorStop(1, "rgba(60,120,0,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(256, 256, 240, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#0b0f08";
    g.beginPath();
    g.ellipse(256, 256, 34, 190, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.beginPath();
    g.arc(300, 180, 26, 0, Math.PI * 2);
    g.fill();
  });
}
function nightSkyTex(): THREE.Texture {
  return canvasTex("ff_nightsky", 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#0b1230");
    gr.addColorStop(1, "#23305e");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    const rnd = mulberry32(77);
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 40; i++) g.fillRect(rnd() * 256, rnd() * 200, 2, 2);
    g.fillStyle = "#fff6d0";
    g.beginPath();
    g.arc(190, 60, 22, 0, Math.PI * 2);
    g.fill();
  });
}

// ---------------------------------------------------------------- characters
const LEO: ToonOutfit = { skin: "#e8b48c", torso: "#f76707", pants: "#1c3d6e", hair: "#3b2415", cap: "#1971c2", jacketOver: "#343a40", shoes: "#f8f9fa" };
const LEO_S = 0.8;
const RIDER: ToonOutfit = { skin: "#c68642", torso: "#495057", pants: "#212529", hair: "#111111", jacketOver: "#adb5bd", shoes: "#212529" };

const Person: React.FC<{
  c: ToonOutfit;
  p: V3;
  rotY?: number;
  s?: number;
  face?: Lv2Face;
  t: number;
  talk?: number;
  walk?: number;
  phase?: number;
  sweat?: boolean;
  armL?: V3;
  armR?: V3;
  head?: V3;
  tiltX?: number;
  legL?: V3;
  legR?: V3;
  gasp?: boolean;
  idle?: number;
  lean?: number;
  handL?: React.ReactNode;
  handR?: React.ReactNode;
  squash?: number;
  children?: React.ReactNode;
}> = ({ c, p, rotY = 0, s = 0.92, face = "relief", t, talk = 0, walk = 0, phase = 7, sweat = false, armL, armR, head, tiltX = 0, legL, legR, gasp, idle = 1, lean = 0, handL, handR, squash = 0, children }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <group rotation={[tiltX, 0, 0]} scale={[s, s, s]}>
      <RobloxR6
        {...c}
        idle={idle}
        seed={p[0] * 3.1 + p[2] * 1.7}
        face={!gasp && talk <= 0 && (face === "shocked" || face === "terrified") ? "wide-shut" : face}
        walkPhase={t * phase}
        walkAmp={walk}
        sweat={sweat}
        armLRot={armL}
        armRRot={armR}
        legLRot={legL}
        legRRot={legR}
        headRot={head}
        talk={talk}
        t={t}
        bodyLean={lean}
        handL={handL}
        handR={handR}
        squash={squash}
      />
      {children}
    </group>
  </group>
);
/** hand position (character space, before rotY) for an arm raised forward by `a` radians */
const handAt = (side: -1 | 1, a: number, s: number): V3 => [side * 0.54 * s, (1.32 - 0.66 * Math.cos(a)) * s, 0.66 * Math.sin(a) * s];

/** the firefly: dark body, wings, glowing tail */
const Firefly: React.FC<{ p: V3; t: number; s?: number; rotY?: number }> = ({ p, t, s = 1, rotY = 0 }) => {
  const pulse = 0.6 + 0.4 * Math.sin(t * 7);
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={[s, s, s]}>
      <mesh scale={[0.012, 0.012, 0.022]} material={plastic("#2b2118")}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
      <mesh position={[0, 0.002, 0.024]} scale={0.009} material={plastic("#e03131")}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
      <mesh position={[0, -0.002, -0.026]} scale={[0.011, 0.011, 0.016]} material={clay("#f4ff9a", "#d8ff3b", 1.5 + pulse * 2, 0.2)}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.014, 0.012, -0.004]} rotation={[0.2, 0, k * (0.4 + Math.sin(t * 60) * 0.5)]}>
          <planeGeometry args={[0.026, 0.03]} />
          <meshStandardMaterial color="#dbe4ff" transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
      <mesh position={[0, 0, -0.026]} material={glowMat("#d8ff3b", 0.45 * pulse + 0.2)}>
        <planeGeometry args={[0.12, 0.12]} />
      </mesh>
    </group>
  );
};

/** e-scooter facing +z (rotate to drive). Headlight lens is dark: it's broken, nobody sees him coming */
const Scooter: React.FC<{ p: V3; rotY: number; t: number; braking?: number; riderLook?: number; phoneDrop?: number }> = ({ p, rotY, t, braking = 0, riderLook = 0, phoneDrop = -1 }) => {
  const wheelRot = t * 18 * (1 - braking);
  const phoneY = phoneDrop >= 0 ? Math.max(-1.15, -4.9 * phoneDrop * phoneDrop) : 0;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <RB s={[0.2, 0.07, 1.0]} r={0.03} m={plastic("#212529")} p={[0, 0.17, 0]} />
      {[-0.48, 0.48].map((z) => (
        <group key={z} position={[0, 0.12, z]} rotation={[wheelRot, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={plastic("#111111")}>
            <cylinderGeometry args={[0.12, 0.12, 0.07, 18]} />
          </mesh>
          <RB s={[0.075, 0.05, 0.05]} r={0.01} m={plastic("#adb5bd")} p={[0, 0.07, 0]} />
        </group>
      ))}
      <RB s={[0.06, 1.0, 0.06]} r={0.02} m={plastic("#343a40")} p={[0, 0.68, 0.43]} rot={[0.18, 0, 0]} />
      <RB s={[0.6, 0.05, 0.05]} r={0.02} m={plastic("#212529")} p={[0, 1.17, 0.52]} />
      {/* the dead headlight */}
      <RB s={[0.12, 0.08, 0.04]} r={0.02} m={plastic("#3a3f47", "#000000", 0, 0.2)} p={[0, 1.05, 0.56]} />
      {/* the rider, eyes on the phone */}
      <Person
        c={RIDER}
        p={[0, 0.2, -0.05]}
        s={0.92}
        t={t}
        face={riderLook > 0.5 ? "shocked" : "nervous"}
        gasp={riderLook > 0.5}
        idle={0.4}
        legL={[0.05, 0, 0]}
        legR={[-0.15, 0, 0]}
        armL={[-1.25, 0, 0.05]}
        armR={phoneDrop >= 0 ? [-1.25, 0, -0.05] : [-1.7, 0, 0.35]}
        head={[0.42 * (1 - riderLook), 0, 0]}
        tiltX={-0.12 * braking}
        lean={Math.sin(braking * Math.PI) * 0.5}
      />
      {/* phone in his right hand, screen lighting his face */}
      <group position={[0.18, 1.32 + phoneY, 0.42]} rotation={[-0.9 + (phoneDrop >= 0 ? phoneDrop * 6 : 0), 0, 0]}>
        <RB s={[0.08, 0.15, 0.012]} r={0.006} m={plastic("#111111")} />
        <mesh position={[0, 0, 0.007]} material={clay("#bfe6ff", "#8fd3ff", 2.2, 0.2)}>
          <planeGeometry args={[0.068, 0.13]} />
        </mesh>
      </group>
      {phoneDrop < 0 ? <pointLight position={[0.1, 1.5, 0.35]} color="#9fd8ff" intensity={1.6} distance={1.2} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- shared props
const Lamp: React.FC<{ p: V3; on: boolean; h?: number; flicker?: number }> = ({ p, on, h = 3.8, flicker = 1 }) => (
  <group position={p}>
    <RB s={[0.12, h, 0.12]} r={0.02} m={plastic("#2b313d")} p={[0, h / 2, 0]} />
    <RB s={[0.12, 0.08, 0.7]} r={0.02} m={plastic("#2b313d")} p={[0, h - 0.04, -0.3]} />
    <RB s={[0.34, 0.14, 0.34]} r={0.05} m={on ? clay("#fff2b8", "#ffcb57", 2.4 * flicker, 0.1) : plastic("#4b5563")} p={[0, h - 0.14, -0.6]} />
    {on ? <pointLight position={[0, h - 0.5, -0.6]} color="#ffcf6b" intensity={5 * flicker} distance={10} /> : null}
  </group>
);
const Building: React.FC<{ p: V3; w: number; h: number; d: number; wall: string; lit: boolean; seed: number; rotY?: number }> = ({ p, w, h, d, wall, lit, seed, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RB s={[w, h, d]} r={0.04} m={plastic(wall)} p={[0, h / 2, -d / 2]} />
    <Plane w={w * 0.9} h={h * 0.62} m={basic(`ff_bwin_${seed}_${lit}`, windowsTex(`b${seed}_${lit}`, Math.max(2, Math.round(w / 1.6)), Math.max(2, Math.round(h / 2.2)), seed, wall, lit))} p={[0, h * 0.6, 0.02]} />
  </group>
);
const Shop: React.FC<{ p: V3; w: number; wall: string; name: string; bg: string; fg: string; seed: number; lit: boolean; rotY?: number; awning?: [string, string] }> = ({ p, w, wall, name, bg, fg, seed, lit, rotY = 0, awning }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RB s={[w, 6.5, 5]} r={0.04} m={plastic(wall)} p={[0, 3.25, -2.5]} />
    <Plane w={w * 0.9} h={2.6} m={basic(`ff_swin_${seed}_${lit}`, windowsTex(`s${seed}_${lit}`, 3, 1, seed, wall, lit))} p={[0, 4.8, 0.02]} />
    <RB s={[w * 0.55, 1.9, 0.08]} r={0.02} m={lit ? clay("#ffe8b0", "#ffd27a", 0.9, 0.2) : clay("#d7ecfa", "#a5d8ff", 0.25, 0.2)} p={[-w * 0.15, 1.3, 0.04]} />
    <RB s={[1.0, 2.1, 0.08]} r={0.02} m={plastic("#5c3d2e")} p={[w * 0.3, 1.2, 0.04]} />
    <Plane w={w * 0.8} h={0.75} m={basic(`ff_shop_${name}`, signTex(name, name, bg, fg, 640, 150, name.length > 9 ? 58 : 72))} p={[0, 2.85, 0.1]} />
    {awning
      ? Array.from({ length: 8 }).map((_, i) => (
          <RB key={i} s={[w / 8, 0.06, 1.0]} r={0.01} m={plastic(i % 2 ? awning[0] : awning[1])} p={[-w / 2 + (w / 8) * (i + 0.5), 2.35, 0.45]} rot={[0.35, 0, 0]} />
        ))
      : null}
  </group>
);

// ---------------------------------------------------------------- ENV: lore street (x 80), day
const LX = 80;
const Cat: React.FC<{ p: V3; rotY?: number; t: number; c?: string; lick?: boolean }> = ({ p, rotY = 0, t, c = "#f59f00", lick }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RB s={[0.2, 0.22, 0.34]} r={0.08} m={plastic(c)} p={[0, 0.13, 0]} />
    <group position={[0, 0.3, 0.13]} rotation={[lick ? 0.35 + Math.sin(t * 8) * 0.12 : 0, Math.sin(t * 0.8) * 0.3, 0]}>
      <RB s={[0.17, 0.15, 0.15]} r={0.06} m={plastic(c)} />
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.055, 0.1, 0]} material={plastic(c)}>
          <coneGeometry args={[0.035, 0.07, 4]} />
        </mesh>
      ))}
      {[-1, 1].map((k) => (
        <mesh key={`e${k}`} position={[k * 0.04, 0.02, 0.078]} scale={0.014} material={plastic("#111111")}>
          <sphereGeometry args={[1, 6, 6]} />
        </mesh>
      ))}
    </group>
    <RB s={[0.04, 0.04, 0.3]} r={0.02} m={plastic(c)} p={[0, 0.25, -0.26]} rot={[-0.9 + Math.sin(t * 2) * 0.2, Math.sin(t * 1.6) * 0.4, 0]} />
  </group>
);
const Mosquito: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    <mesh scale={[0.006, 0.006, 0.016]} material={plastic("#343a40")}>
      <sphereGeometry args={[1, 8, 6]} />
    </mesh>
    <RB s={[0.002, 0.002, 0.014]} r={0.001} m={plastic("#111111")} p={[0, -0.002, 0.018]} rot={[0.4, 0, 0]} />
    {[-1, 1].map((k) => (
      <mesh key={k} position={[k * 0.01, 0.004, 0]} rotation={[0, 0, k * Math.sin(t * 80) * 0.6]}>
        <planeGeometry args={[0.018, 0.008]} />
        <meshStandardMaterial color="#e9ecef" transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    ))}
  </group>
);

/** the lion guy's press, pose to pose: hold on top → crouch to gather (anticipation) → strain → explode up past the mark → settle */
const LIFT_P = 2.4;
const liftPose = (u: number): number[] =>
  // [squash, arm angle]
  keyed(u, [
    [0, [0, -3.02]],
    [0.55, [0, -3.02]],
    [0.95, [0.14, -2.78], "io"],
    [1.2, [0.15, -2.8]],
    [1.42, [-0.06, -3.1], "back"],
    [1.75, [0, -3.02], "io"],
    [LIFT_P, [0, -3.02]],
  ]);
const LoreStreet: React.FC<{ t: number; uncleTalk: number; uncleWin: [number, number] | null }> = ({ t, uncleTalk, uncleWin }) => {
  // lion: the car underside (0.23 above its origin) sits on the arm tips; the right arm runs 0.07 s late (no twinning)
  const LS = 0.95;
  const u = (t + 0.3) % LIFT_P;
  const [sqL, aL] = liftPose(u);
  const [sqR, aR] = liftPose((u - 0.07 + LIFT_P) % LIFT_P);
  const strain = u > 1.0 && u < 1.25 ? Math.sin(t * 60) * 0.012 : 0;
  const sq = (sqL + sqR) / 2;
  const liftArmL: V3 = [aL + strain, 0, -0.16];
  const liftArmR: V3 = [aR * 0.99 - strain, 0, 0.18];
  const yL = r6HandTip(-1, liftArmL)[1] * LS * (1 - sq);
  const yR = r6HandTip(1, liftArmR)[1] * LS * (1 - sq);
  const lift = (yL + yR) / 2 - 0.23;
  const carRoll = Math.atan2(yR - yL, 1.03 * LS);
  const [hp] = liftPose((u - 0.12 + LIFT_P) % LIFT_P); // the head follows the body 0.12 s late (overlap)
  // bystander jumping with anticipation and landing squash
  const j = jumpCycle(t % 1.15, 0.28);
  const jm = jumpCycle((t + 0.3) % 0.72, 0.035, 0.3);
  // the uncle: leans back to gather (anticipation), then lunges into the "Meow" past the mark and settles
  const lean = uncleWin
    ? key1(t, [
        [uncleWin[0] - 0.35, 0.05],
        [uncleWin[0] - 0.05, -0.12, "io"],
        [uncleWin[0] + 0.18, 0.34, "back"],
        [uncleWin[1], 0.28],
        [uncleWin[1] + 0.5, 0.05, "io"],
      ])
    : 0.05;
  const carZ = -32 + ((t * 6) % 48);
  return (
    <group position={[LX, 0, 0]}>
      <mesh position={[0, -0.01, -4]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("asphalt", "#4a5160", 12, 30)}>
        <planeGeometry args={[40, 60]} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => (
        <RB key={i} s={[0.16, 0.015, 1.4]} r={0.004} m={plastic("#e0c341")} p={[0, 0.01, 14 - i * 3.6]} />
      ))}
      <RB s={[3.6, 0.14, 50]} r={0.02} m={surfMat("concrete", "#b4ada2", 4, 50)} p={[5.3, 0.07, -4]} />
      <RB s={[3.6, 0.14, 50]} r={0.02} m={surfMat("concrete", "#b4ada2", 4, 50)} p={[-5.3, 0.07, -4]} />
      <Shop p={[7.1, 0, 3]} rotY={-Math.PI / 2} w={6} wall="#f4a261" name="GYM" bg="#7f1d1d" fg="#fde68a" seed={1} lit={false} awning={["#e03131", "#f8f9fa"]} />
      <Shop p={[7.1, 0, -4]} rotY={-Math.PI / 2} w={6} wall="#bde0fe" name="PET SHOP" bg="#1d3557" fg="#f1faee" seed={2} lit={false} />
      <Shop p={[7.1, 0, -11]} rotY={-Math.PI / 2} w={6} wall="#ffc8dd" name="CAFE" bg="#3f1d0b" fg="#fde68a" seed={3} lit={false} awning={["#2f9e44", "#f8f9fa"]} />
      <Building p={[-7.6, 0, -8]} rotY={Math.PI / 2} w={8} h={9} d={5} wall="#cdb4db" lit={false} seed={4} />
      <SwayTree p={[4.6, 0.14, 6.5]} s={0.9} t={t} />
      <SwayTree p={[-4.6, 0.14, -4]} s={0.9} t={t} />
      <Hydrant p={[4.95, 0.14, 1.9]} />
      <Bin p={[4.4, 0.14, -1.2]} c="#334155" />
      {/* ambient: traffic keeps going in the far lane */}
      <Car p={[-2.2, 0, carZ]} body="#1d4ed8" roof="#1e40af" />
      {/* lion bite: super strength, the car goes up */}
      <Person c={{ skin: "#c68642", torso: "#fab005", pants: "#343a40", hair: "#e8590c", hairStyle: "long", shoes: "#f8f9fa" }} p={[1.2, 0, -1]} s={LS} t={t} idle={0} face="relief" squash={sq} armL={liftArmL} armR={liftArmR} legL={[0, 0, -0.14 - sq * 0.4]} legR={[0, 0, 0.14 + sq * 0.4]} head={[-0.1 - hp * 1.6 + (hp < 0 ? 0.25 * hp : 0), Math.sin(t * 0.9) * 0.18, 0]} />
      <group position={[1.2, lift, -1]} rotation={[0, 0, carRoll]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <Car p={[0, 0, 0]} body="#e03131" roof="#c92a2a" />
        </group>
      </group>
      {/* people staring: one jumps (crouch → take-off → land → settle), one grabs her head and steps back */}
      <Person c={{ skin: "#f1c7a1", torso: "#5c7cfa", pants: "#212529", hair: "#c9a227", shoes: "#5b3a24" }} p={[4.2, 0.14 + j.y, 1.0]} rotY={-2.4} s={0.9} t={t} face="shocked" squash={j.sq} head={[-0.35 + j.sq, 0, 0]} armL={[-0.4 - 2.45 * j.arms, 0, -0.3 * j.arms]} armR={[-0.4 - 2.4 * jumpCycle((t - 0.05 + 1.15) % 1.15, 0.28).arms, 0, 0.3]} />
      <Person c={{ skin: "#8d5524", torso: "#f783ac", pants: "#343a40", hair: "#111111", hairStyle: "long", shoes: "#f8f9fa" }} p={[-2.2 + key1(t % 3, [[0, 0], [1.2, 0], [1.5, 0.12, "back"], [2.6, 0.12], [3, 0, "io"]]), 0, 1.8]} rotY={2.6} s={0.88} t={t} face="shocked" head={[-0.3, Math.sin(t * 0.7) * 0.2, 0]} armL={[-2.95, 0, 0.42]} armR={[-2.85, 0, -0.5]} lean={-0.12 - key1(t % 3, [[0, 0], [1.2, 0], [1.4, 0.08, "back"], [2.6, 0.08], [3, 0, "io"]])} />
      {/* mosquito bite: you shrink. He jumps and waves from next to the hydrant */}
      <Person c={{ skin: "#eac086", torso: "#20c997", pants: "#495057", hair: "#6b4423", shoes: "#f8f9fa" }} p={[4.42, 0.14 + jm.y, 2.25]} rotY={0.25} s={0.11} t={t} face="nervous" squash={jm.sq} armL={[-2.7 + Math.sin(t * 9 + 1) * 0.3, 0, -0.35]} armR={[-2.6 + Math.sin(t * 9) * 0.35, 0, 0.35]} />
      <Person c={{ skin: "#f1c7a1", torso: "#e64980", pants: "#364fc7", hair: "#6b4423", shoes: "#212529" }} p={[4.62, 0.14, 1.75]} rotY={-0.4} s={0.92} t={t} face="relief" />
      <mesh position={[4.2, 0.15, 2.45]} rotation={[-Math.PI / 2, 0, 0]} material={plastic("#f2c94c", "#000000", 0, 0.25)}>
        <circleGeometry args={[0.035, 20]} />
      </mesh>
      <Mosquito p={[4.3 + Math.sin(t * 3) * 0.08, 0.36 + Math.sin(t * 5) * 0.03, 2.35 + Math.cos(t * 3) * 0.06]} t={t} />
      {/* cat bite: the uncle on his porch, licking his hand next to the actual cat */}
      <group position={[-7.6, 0, 3]} rotation={[0, Math.PI / 2, 0]}>
        <RB s={[6, 4.6, 0.4]} r={0.04} m={plastic("#fff3bf")} p={[0, 2.3, -0.2]} />
        <RB s={[1.1, 2.1, 0.08]} r={0.02} m={plastic("#2f9e44")} p={[0.8, 1.4, 0.04]} />
        <Plane w={2.0} h={1.1} m={basic("ff_porchwin", windowsTex("porch", 2, 1, 9, "#fff3bf", false))} p={[-1.6, 2.2, 0.02]} />
        <RB s={[4.6, 0.36, 1.6]} r={0.03} m={plastic("#b08968")} p={[0, 0.18, 0.8]} />
        <RB s={[1.6, 0.18, 0.45]} r={0.02} m={plastic("#9c7a58")} p={[0, 0.09, 1.82]} />
        <Person c={{ skin: "#f1c7a1", torso: "#868e96", pants: "#5c940d", hair: "#adb5bd", shoes: "#3b2a1d" }} p={[-0.2, -0.06, 0.95]} s={0.95} t={t} idle={0.25} face="relief" talk={uncleTalk} lean={lean} legL={[-1.5, 0, 0]} legR={[-1.5, 0, 0]} armL={[-0.3, 0, -0.05]} armR={[-2.55 + Math.sin(t * 8) * 0.1, 0, 0.55]} head={[0.12 + Math.sin(t * 8) * 0.04, 0, 0.18]}>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.13, 1.97, 0]} rotation={[0, 0, -k * 0.25]} material={plastic("#868e96")}>
              <coneGeometry args={[0.07, 0.14, 4]} />
            </mesh>
          ))}
        </Person>
        <Cat p={[0.7, 0.36, 1.05]} t={t} lick />
        <group position={[-1.0, 0.36, 1.35]}>
          <mesh material={plastic("#e64980")}>
            <cylinderGeometry args={[0.13, 0.1, 0.07, 18]} />
          </mesh>
          <Plane w={0.22} h={0.05} m={basic("ff_bowl", signTex("bowl", "UNCLE", "#e64980", "#ffffff", 300, 70, 46))} p={[0, 0.0, 0.125]} />
        </group>
        <mesh position={[-1.7 + Math.sin(t * 1.3) * 0.1, 0.44, 1.2]} rotation={[t * 2, 0, 0]} material={plastic("#cc5de8")}>
          <sphereGeometry args={[0.08, 12, 10]} />
        </mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- ENV: park at dusk (x -80)
const PX = -80;
const FLIES = Array.from({ length: 46 }).map((_, i) => {
  const r = mulberry32(i * 31 + 7);
  return { x: (r() - 0.5) * 9, y: 0.3 + r() * 2.2, z: -6 + r() * 7.5, ph: r() * 6.28, sp: 0.4 + r() * 0.6 };
});
const ParkDusk: React.FC<{ t: number }> = ({ t }) => (
  <group position={[PX, 0, 0]}>
    <mesh position={[0, -0.01, -5]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("grass", "#3f6b3a", 18, 18)}>
      <planeGeometry args={[40, 40]} />
    </mesh>
    <RB s={[24, 0.05, 1.6]} r={0.02} m={surfMat("concrete", "#a39882", 24, 2)} p={[0, 0.02, 1.4]} />
    <Bench p={[0, 0, 0]} />
    <Lamp p={[2.0, 0, 0.6]} on />
    <SwayTree p={[-2.8, 0, -1.6]} s={1.1} t={t} />
    <SwayTree p={[3.6, 0, -3.5]} s={1.0} t={t} />
    <SwayTree p={[-5.5, 0, -6]} s={1.2} t={t} />
    <Bin p={[-1.4, 0, 0.3]} c="#1f5c3a" />
    {/* a pond far back catching the last light */}
    <mesh position={[1.5, 0.01, -8]} rotation={[-Math.PI / 2, 0, 0]} material={clay("#6c5fa3", "#4c3f8a", 0.25, 0.15)}>
      <circleGeometry args={[3.2, 28]} />
    </mesh>
    {FLIES.map((f, i) => {
      const on = 0.5 + 0.5 * Math.sin(t * 2.5 + f.ph * 3);
      return (
        <group key={i} position={[f.x + Math.sin(t * f.sp + f.ph) * 0.4, f.y + Math.sin(t * f.sp * 1.3 + f.ph) * 0.2, f.z + Math.cos(t * f.sp + f.ph) * 0.4]}>
          <mesh scale={0.022} material={clay("#f4ff9a", "#d8ff3b", on > 0.5 ? 3 : 1.2, 0.2)}>
            <sphereGeometry args={[1, 6, 6]} />
          </mesh>
          <mesh material={glowMat("#d8ff3b", on > 0.5 ? 0.6 : 0.25)}>
            <planeGeometry args={[0.22, 0.22]} />
          </mesh>
        </group>
      );
    })}
  </group>
);

// ---------------------------------------------------------------- ENV: ice-cream sidewalk (z 80), day
const SZ = 80;
const IceSidewalk: React.FC<{ t: number; ballT: number; bonk: number }> = ({ t, ballT, bonk }) => (
  <group position={[0, 0, SZ]}>
    <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("asphalt", "#4a5160", 20, 10)}>
      <planeGeometry args={[50, 30]} />
    </mesh>
    <RB s={[40, 0.14, 4.2]} r={0.02} m={surfMat("concrete", "#c2bbae", 40, 4)} p={[0, 0.07, -0.4]} />
    <Shop p={[0, 0, -2.6]} w={6} wall="#fff0f6" name="ICE CREAM" bg="#f06595" fg="#ffffff" seed={21} lit={false} awning={["#f06595", "#ffffff"]} />
    <Shop p={[-6.4, 0, -2.6]} w={6.4} wall="#d0ebff" name="BOOKS" bg="#1c3d6e" fg="#ffffff" seed={22} lit={false} />
    <Shop p={[6.4, 0, -2.6]} w={6.4} wall="#d3f9d8" name="FLOWERS" bg="#2b8a3e" fg="#ffffff" seed={23} lit={false} awning={["#2b8a3e", "#ffffff"]} />
    {/* giant cone on the shop roof */}
    <group position={[0, 7.0, -2.0]}>
      <mesh rotation={[Math.PI, 0, 0]} material={plastic("#e5a663")}>
        <coneGeometry args={[0.6, 1.5, 16]} />
      </mesh>
      <mesh position={[0, 0.85, 0]} material={plastic("#f783ac")}>
        <sphereGeometry args={[0.62, 18, 14]} />
      </mesh>
    </group>
    <Bench p={[-3.2, 0.14, -1.6]} />
    <SwayTree p={[3.4, 0.14, 0.9]} s={0.85} t={t} />
    <group position={[3.0 , 0.14, -1.7]} rotation={[0, 0, bonk > 0 ? Math.sin(bonk * 30) * Math.exp(-bonk * 5) * 0.2 : 0]}>
      <Bin p={[0, 0, 0]} c="#1971c2" />
    </group>
    {/* menu board */}
    <group position={[1.9, 0.14, -1.6]} rotation={[0, -0.2, 0]}>
      <RB s={[0.7, 0.9, 0.06]} r={0.02} m={plastic("#343a40")} p={[0, 0.6, 0]} rot={[-0.15, 0, 0]} />
      <Plane w={0.6} h={0.3} m={basic("ff_menu", signTex("menu", "2 SCOOPS", "#343a40", "#ffd43b", 400, 200, 60))} p={[0, 0.7, 0.05]} rot={[-0.15, 0, 0]} />
    </group>
    {/* kid with the soccer ball */}
    <Person c={{ skin: "#8d5524", torso: "#4dabf7", pants: "#f8f9fa", hair: "#111111", shoes: "#e03131" }} p={[-4.2 - Math.max(0, Math.min(0.8, -ballT)) * 1.3, 0.14, -0.1]} rotY={Math.PI / 2} s={0.7} t={t} face="relief" walk={ballT > -0.8 && ballT < -0.05 ? 1 : 0} phase={13} legR={ballT > -0.05 && ballT < 0.25 ? [-1.1, 0, 0] : undefined} armL={ballT > 0.4 ? [-2.8, 0, -0.3] : undefined} armR={ballT > 0.4 ? [-2.8, 0, 0.3] : undefined} />
    {ballT > -99 ? (
      <mesh position={ballT < 0 ? [-3.85, 0.27, -0.1] : ballT < 1.0 ? [-3.85 + ballT * 9, 0.27 + Math.min(1, ballT * 4) * 0.85 - Math.max(0, ballT - 0.55) * 0.9, -0.05] : [3.0, 0.3, -1.25]} rotation={[0, 0, -ballT * 14]}>
        <sphereGeometry args={[0.11, 16, 12]} />
        <meshStandardMaterial map={canvasTex("ff_ball", 128, 64, (g) => {
          g.fillStyle = "#ffffff";
          g.fillRect(0, 0, 128, 64);
          g.fillStyle = "#111111";
          for (let i = 0; i < 6; i++) g.fillRect(i * 22 + (i % 2) * 6, (i % 2) * 30 + 6, 12, 14);
        })} roughness={0.6} />
      </mesh>
    ) : null}
  </group>
);

// ---------------------------------------------------------------- ENV: the crosswalk at night (origin)
const CrossNight: React.FC<{ t: number; dark: number }> = ({ t, dark }) => (
  <group>
    <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("asphalt", "#3b414d", 30, 30)}>
      <planeGeometry args={[80, 80]} />
    </mesh>
    {Array.from({ length: 16 }).map((_, i) => (
      <RB key={i} s={[1.6, 0.015, 0.14]} r={0.004} m={plastic("#d9c14a")} p={[-30 + i * 4 + (i >= 7 && i <= 8 ? 50 : 0), 0.01, 0]} />
    ))}
    {/* the zebra crossing */}
    {Array.from({ length: 7 }).map((_, i) => (
      <RB key={i} s={[2.6, 0.018, 0.5]} r={0.004} m={plastic("#e9ecef")} p={[0, 0.012, -3.0 + i * 1.0]} />
    ))}
    <RB s={[80, 0.14, 3.4]} r={0.02} m={surfMat("concrete", "#8f8a80", 60, 3)} p={[0, 0.07, 5.2]} />
    <RB s={[80, 0.14, 3.4]} r={0.02} m={surfMat("concrete", "#8f8a80", 60, 3)} p={[0, 0.07, -5.2]} />
    <Building p={[-9, 0, -6.9]} w={8} h={11} d={5} wall="#5a4e6e" lit seed={41} />
    <Shop p={[0, 0, -6.9]} w={8} wall="#3f4a5c" name="OPEN 24/7" bg="#0b3d91" fg="#ffe066" seed={42} lit />
    <Building p={[9.5, 0, -6.9]} w={9} h={9} d={5} wall="#6b4f3f" lit seed={43} />
    <Building p={[-8, 0, 6.9]} rotY={Math.PI} w={9} h={10} d={5} wall="#4f5d75" lit seed={44} />
    <Building p={[2.5, 0, 6.9]} rotY={Math.PI} w={8} h={8} d={5} wall="#6d597a" lit seed={45} />
    <Building p={[11, 0, 6.9]} rotY={Math.PI} w={8} h={12} d={5} wall="#355070" lit seed={46} />
    {/* lamps: the far ones work, the one over the crossing is dead */}
    <Lamp p={[-9, 0.14, 3.9]} on />
    <Lamp p={[10, 0.14, 3.9]} on />
    <Lamp p={[-12, 0.14, -3.9]} on />
    <Lamp p={[1.8, 0.14, 3.9]} on={dark > 0 && Math.sin(t * 23) > 0.93} flicker={0.5} />
    {/* pedestrian signal: red hand */}
    <group position={[-1.7, 0.14, 3.85]}>
      <RB s={[0.1, 2.4, 0.1]} r={0.02} m={plastic("#2b313d")} p={[0, 1.2, 0]} />
      <RB s={[0.34, 0.34, 0.22]} r={0.03} m={plastic("#212529")} p={[0, 2.3, -0.1]} />
      <RB s={[0.2, 0.2, 0.02]} r={0.01} m={clay("#ff6b6b", "#ff2a2a", 2.6, 0.2)} p={[0, 2.3, -0.22]} />
    </group>
    <Car p={[-4.4, 0, 2.6]} rotY={Math.PI / 2} body="#868e96" roof="#495057" />
    <Car p={[7, 0, -2.6]} rotY={-Math.PI / 2} body="#e8590c" roof="#d9480f" />
    <Hydrant p={[3.2, 0.14, 4.1]} />
    <Bin p={[-6.6, 0.14, 4.2]} c="#1f5c3a" />
    <pointLight position={[0, 2.2, -3.8]} color="#7fb2ff" intensity={2.2} distance={7} />
    {/* ambient layers: steam from a manhole, the 24/7 sign buzzing */}
    <RB s={[0.7, 0.02, 0.7]} r={0.01} m={plastic("#2b2f36")} p={[-3.4, 0.012, -1.9]} />
    <Steam p={[-3.4, 0, -1.9]} t={t} />
    <pointLight position={[0, 3.2, -5.9]} color="#ffe066" intensity={Math.sin(t * 31) > 0.92 || Math.sin(t * 3.1) > 0.97 ? 0.4 : 2.4} distance={6} />
  </group>
);

// ---------------------------------------------------------------- ENV: alley at night (z -80)
const AZ = -80;
const Alley: React.FC<{ t: number; leoZ: number }> = ({ t, leoZ }) => {
  const catJump = leoZ > AZ - 10.5 ? Math.min(1, (leoZ - (AZ - 10.5)) / 1.4) : 0;
  const splash = leoZ - (AZ - 7);
  return (
    <group>
      <mesh position={[0, 0, AZ - 8]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("asphalt", "#30343d", 6, 20)}>
        <planeGeometry args={[4.2, 30]} />
      </mesh>
      {[-1, 1].map((k) => (
        <RB key={k} s={[0.6, 7, 26]} r={0.02} m={surfMat("brick", k < 0 ? "#8a4a3a" : "#7a5a4a", 6, 6)} p={[k * 2.3, 3.5, AZ - 9]} />
      ))}
      {/* far end: lit backdrop so the alley never turns into a black hole */}
      <Building p={[0, 0, AZ - 22]} w={10} h={9} d={2} wall="#4f5d75" lit seed={51} />
      {/* exit end: the street, a glowing store across */}
      <mesh position={[0, -0.005, AZ + 8]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("asphalt", "#3b414d", 10, 6)}>
        <planeGeometry args={[30, 14]} />
      </mesh>
      <Shop p={[0, 0, AZ + 13]} rotY={Math.PI} w={8} wall="#3f4a5c" name="LAUNDRY" bg="#5f3dc4" fg="#ffffff" seed={52} lit />
      <Lamp p={[-3.5, 0, AZ + 5]} on />
      {/* props */}
      <group position={[1.35, 0, AZ - 3]}>
        <RB s={[0.9, 1.1, 1.8]} r={0.04} m={plastic("#2b8a3e")} p={[0, 0.55, 0]} />
        <RB s={[0.95, 0.08, 1.85]} r={0.02} m={plastic("#1e6b30")} p={[0, 1.13, 0]} rot={[0, 0, 0.12]} />
      </group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[1.4 + (i % 2) * 0.2, 0.25, AZ - 4.6 - i * 0.45]} scale={[0.32, 0.28, 0.3]} material={plastic("#212529")}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
      ))}
      <RB s={[0.6, 0.5, 0.6]} r={0.02} m={plastic("#b08968")} p={[-1.5, 0.25, AZ - 6]} />
      <RB s={[0.5, 0.4, 0.5]} r={0.02} m={plastic("#c8a27a")} p={[-1.45, 0.7, AZ - 6.05]} rot={[0, 0.3, 0]} />
      {[-1.9, 1.9].map((x) => (
        <RB key={x} s={[0.1, 7, 0.1]} r={0.04} m={plastic("#6c757d")} p={[x * 1.0 + (x > 0 ? -0.08 : 0.08), 3.5, AZ - 8.5 + x]} />
      ))}
      {/* fire escape on the left wall */}
      <group position={[-1.6, 0, AZ - 12]}>
        <RB s={[0.7, 0.06, 3]} r={0.01} m={plastic("#343a40")} p={[0, 3.2, 0]} />
        <RB s={[0.06, 0.9, 3]} r={0.01} m={plastic("#343a40")} p={[0.33, 3.65, 0]} />
        {Array.from({ length: 6 }).map((_, i) => (
          <RB key={i} s={[0.3, 0.03, 0.03]} r={0.005} m={plastic("#495057")} p={[0.1, 0.6 + i * 0.45, 0.9]} />
        ))}
      </group>
      {/* side door with a bulb */}
      <group position={[-1.98, 0, AZ - 9]}>
        <RB s={[0.06, 2.1, 1.0]} r={0.01} m={plastic("#5f6b7a")} p={[0, 1.05, 0]} />
        <RB s={[0.14, 0.14, 0.14]} r={0.04} m={clay("#fff2b8", "#ffcb57", 2.4, 0.1)} p={[0.1, 2.5, 0]} />
        <pointLight position={[0.6, 2.4, 0]} color="#ffc56b" intensity={4} distance={7} />
      </group>
      <pointLight position={[0.8, 2.6, AZ - 3]} color="#8ab4ff" intensity={2.5} distance={7} />
      <pointLight position={[0, 2.6, AZ - 14]} color="#8ab4ff" intensity={2.5} distance={8} />
      {/* laundry line */}
      <RB s={[4.2, 0.015, 0.015]} r={0.005} m={plastic("#ced4da")} p={[0, 4.2, AZ - 6.5]} />
      {["#f03e3e", "#fab005", "#4dabf7"].map((c, i) => (
        <RB key={c} s={[0.5, 0.6, 0.02]} r={0.01} m={plastic(c)} p={[-1 + i * 0.9, 3.88, AZ - 6.5]} rot={[Math.sin(t * 2 + i) * 0.1, 0, 0]} />
      ))}
      {/* puddle (splashes when he runs through) */}
      <mesh position={[0.25, 0.012, AZ - 7]} rotation={[-Math.PI / 2, 0, 0]} material={clay("#5a6f99", "#3b5bdb", 0.25, 0.05)}>
        <circleGeometry args={[0.6, 20]} />
      </mesh>
      {/* ambient: a drip from the fire escape keeps rippling the puddle */}
      {[0, 0.6].map((o) => {
        const u = ((t + o) % 1.2) / 1.2;
        return (
          <mesh key={o} position={[0.15, 0.016, AZ - 7.1]} rotation={[-Math.PI / 2, 0, 0]} scale={0.05 + u * 0.5} material={glowMat("#c5d7ff", 0.45 * (1 - u))}>
            <ringGeometry args={[0.8, 1, 24]} />
          </mesh>
        );
      })}
      {splash > 0 && splash < 0.7
        ? Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            const u = splash / 0.7;
            return (
              <mesh key={i} position={[0.25 + Math.cos(a) * u * 0.5, 0.05 + Math.sin(u * Math.PI) * 0.35, AZ - 7 + Math.sin(a) * u * 0.5]} scale={0.03} material={clay("#a5d8ff", "#4dabf7", 0.6, 0.1)}>
                <sphereGeometry args={[1, 6, 6]} />
              </mesh>
            );
          })
        : null}
      {/* the cat on a bin jumps off when he runs past */}
      <Bin p={[-1.5, 0, AZ - 10.5]} c="#343a40" />
      <Cat p={[-1.5 + catJump * 0.4, 0.86 + hop(catJump, 0, 1, 0.6) - catJump * 0.86, AZ - 10.5 - catJump * 1.4]} rotY={catJump > 0 ? Math.PI : 0.6} t={t} c="#212529" />
    </group>
  );
};

// ---------------------------------------------------------------- ENV: bedroom (x 160)
const RX = 160;
const Bedroom: React.FC<{ t: number; eye: number }> = ({ t, eye }) => (
  <group position={[RX, 0, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={surfMat("wood", "#a9774f", 6, 6)}>
      <planeGeometry args={[7, 7]} />
    </mesh>
    {/* back wall with a real hole for the window (x -1.5..0.1, y 1.05..2.45) */}
    <RB s={[2.0, 3.2, 0.2]} r={0.01} m={plastic("#5b6fa8")} p={[-2.5, 1.6, -3.1]} />
    <RB s={[3.4, 3.2, 0.2]} r={0.01} m={plastic("#5b6fa8")} p={[1.8, 1.6, -3.1]} />
    <RB s={[1.6, 1.05, 0.2]} r={0.01} m={plastic("#5b6fa8")} p={[-0.7, 0.525, -3.1]} />
    <RB s={[1.6, 0.75, 0.2]} r={0.01} m={plastic("#5b6fa8")} p={[-0.7, 2.825, -3.1]} />
    <RB s={[0.2, 3.2, 7]} r={0.01} m={plastic("#4f63a0")} p={[-3.1, 1.6, 0]} />
    <RB s={[0.2, 3.2, 7]} r={0.01} m={plastic("#4f63a0")} p={[3.1, 1.6, 0]} />
    <RB s={[7, 0.2, 7]} r={0.01} m={plastic("#3f4f86")} p={[0, 3.2, 0]} />
    {/* window with the night outside (and, in the vision, the eye) */}
    <group position={[-0.7, 1.75, -2.99]}>
      <Plane w={3.4} h={2.8} m={basic("ff_sky", nightSkyTex())} p={[0, 0, -1.2]} />
      {eye > 0 ? (
        <>
          <mesh position={[0.12, -0.05, -0.8]} scale={[2.3, 2.3 * eye, 1]} material={basic("ff_eye_m", eyeTex(), { transparent: true, depthWrite: false })}>
            <planeGeometry args={[1, 1]} />
          </mesh>
          <pointLight position={[0, 0, 0.6]} color="#c8ff4a" intensity={5 * eye} distance={6} />
        </>
      ) : null}
      {/* frame: hole in the wall made of four bars */}
      <RB s={[1.7, 0.12, 0.22]} r={0.02} m={plastic("#f1f3f5")} p={[0, 0.68, 0]} />
      <RB s={[1.7, 0.12, 0.22]} r={0.02} m={plastic("#f1f3f5")} p={[0, -0.68, 0]} />
      <RB s={[0.12, 1.4, 0.22]} r={0.02} m={plastic("#f1f3f5")} p={[0.8, 0, 0]} />
      <RB s={[0.12, 1.4, 0.22]} r={0.02} m={plastic("#f1f3f5")} p={[-0.8, 0, 0]} />
      {/* curtains breathing with the night wind (pivot at the rod) */}
      <group position={[-1.05, 0.8, 0.1]} rotation={[Math.sin(t * 1.1) * 0.06 - 0.03, 0, Math.sin(t * 0.7 + 1) * 0.03]}>
        <RB s={[0.45, 1.6, 0.06]} r={0.03} m={plastic("#ffd43b")} p={[0, -0.8, 0]} />
      </group>
      <group position={[1.05, 0.8, 0.1]} rotation={[Math.sin(t * 1.1 + 0.6) * 0.06 - 0.03, 0, Math.sin(t * 0.7) * 0.03]}>
        <RB s={[0.45, 1.6, 0.06]} r={0.03} m={plastic("#ffd43b")} p={[0, -0.8, 0]} />
      </group>
    </group>
    {/* clock: 11:59 */}
    <group position={[1.3, 2.25, -2.98]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={plastic("#1c3d6e")}>
        <cylinderGeometry args={[0.3, 0.3, 0.06, 32]} />
      </mesh>
      <mesh position={[0, 0, 0.035]} material={basic(`ff_clock_m_${Math.floor(t) % 60}`, clockTex(40 + t), { transparent: true })}>
        <circleGeometry args={[0.28, 32]} />
      </mesh>
    </group>
    {/* bed */}
    <group position={[-1.3, 0, -1.4]}>
      <RB s={[1.5, 0.45, 2.6]} r={0.05} m={plastic("#8d5b3a")} p={[0, 0.22, 0]} />
      <RB s={[1.42, 0.2, 2.5]} r={0.08} m={plastic("#f1f3f5")} p={[0, 0.55, 0]} />
      <RB s={[1.44, 0.14, 1.6]} r={0.06} m={plastic("#4dabf7")} p={[0, 0.66, 0.45]} />
      <RB s={[0.9, 0.18, 0.45]} r={0.08} m={plastic("#ffffff")} p={[0, 0.72, -0.95]} />
      <RB s={[1.5, 1.0, 0.12]} r={0.04} m={plastic("#8d5b3a")} p={[0, 0.8, -1.3]} />
    </group>
    {/* desk with lamp and the firefly in a jar */}
    <group position={[1.9, 0, -2.3]}>
      <RB s={[1.6, 0.08, 0.8]} r={0.02} m={plastic("#c8a27a")} p={[0, 0.78, 0]} />
      {[-0.7, 0.7].map((x) => (
        <RB key={x} s={[0.08, 0.78, 0.7]} r={0.02} m={plastic("#a9774f")} p={[x, 0.39, 0]} />
      ))}
      <RB s={[0.06, 0.45, 0.06]} r={0.02} m={plastic("#343a40")} p={[-0.5, 1.03, -0.15]} />
      <RB s={[0.3, 0.18, 0.3]} r={0.06} m={clay("#fff1c4", "#ffd27a", 1.6, 0.2)} p={[-0.5, 1.3, -0.15]} />
      <pointLight position={[-0.5, 1.3, 0.1]} color="#ffd59a" intensity={2.2} distance={4} />
      <group position={[0.35, 0.82, 0.05]}>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.26, 18, 1, true]} />
          <meshStandardMaterial color="#e7f5ff" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <RB s={[0.21, 0.04, 0.21]} r={0.02} m={plastic("#868e96")} p={[0, 0.28, 0]} />
        <Firefly p={[Math.sin(t * 2) * 0.03, 0.12 + Math.sin(t * 3) * 0.03, 0]} t={t} s={1.6} rotY={t} />
        <pointLight position={[0, 0.15, 0.1]} color="#d8ff3b" intensity={0.8} distance={1.5} />
      </group>
    </group>
    {/* poster + rug */}
    <Plane w={0.8} h={1.1} m={basic("ff_poster", signTex("poster", "ROBOTS", "#ff922b", "#212529", 300, 420, 54))} p={[3.0, 1.7, -1.0]} rot={[0, -Math.PI / 2, 0]} />
    <mesh position={[0.4, 0.01, 0.3]} rotation={[-Math.PI / 2, 0, 0]} material={plastic("#e64980")}>
      <circleGeometry args={[1.1, 24]} />
    </mesh>
    <pointLight position={[0, 2.8, 0.5]} color="#cfd8ff" intensity={1.6} distance={7} />
  </group>
);

// ---------------------------------------------------------------- HUD (camera-locked planes)
export const Hud: React.FC<{ cam: Cam; aspect: number; children: (W: number, H: number) => React.ReactNode }> = ({ cam, aspect, children }) => {
  const D = 0.3;
  const H = 2 * D * Math.tan((cam.fov * Math.PI) / 360);
  const W = H * aspect;
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cam.pos, cam.look, new THREE.Vector3(0, 1, 0)));
  return (
    <group position={cam.pos} quaternion={q}>
      <group position={[0, 0, -D]}>{children(W, H)}</group>
    </group>
  );
};
export const hudMat = (key: string, tex: THREE.Texture | null, color: string, opacity: number) => {
  const k = Math.round(opacity * 40) / 40;
  return basic(`ff_hud_${key}_${k}`, tex ?? canvasTex("ff_white", 4, 4, (g) => ((g.fillStyle = "#ffffff"), g.fillRect(0, 0, 4, 4))), {
    color,
    transparent: true,
    opacity: k,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
};

// ---------------------------------------------------------------- shared state per shot
const CROSS_LEO: V3 = [0, 0.02, 1.5];
const scooterX = (t: number, arrive: number, xStop: number, v0 = 7) => xStop - v0 * (arrive - t);
/** braking: constant speed until `bS`, then decelerates to stop at xs over D seconds */
const brakeX = (t: number, bS: number, xs: number, v0 = 7, D = 0.9) => {
  const tau = t - bS;
  if (tau <= 0) return xs - (v0 * D) / 2 - v0 * -tau;
  if (tau >= D) return xs;
  return xs - (v0 / (2 * D)) * (D - tau) ** 2;
};

// ---------------------------------------------------------------- cameras
function getCam(shot: FireflyShot, p: number, t: number, s: Record<string, number>): Cam {
  const e = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "ff-hook":
      return lerpCam([v(LX + 2.6, 1.5, 7.2), v(LX + 1.2, 1.9, -1), 50], [v(LX + 2.4, 1.45, 6.4), v(LX + 1.2, 1.9, -1), 48], e);
    case "ff-lion":
      return lerpCam([v(LX + 2.2, 0.7, 2.6), v(LX + 1.2, 1.9, -1), 50], [v(LX + 2.0, 0.6, 2.2), v(LX + 1.2, 2.05, -1), 52], e);
    case "ff-mosquito":
      return lerpCam([v(LX + 3.95, 0.42, 3.35), v(LX + 4.5, 0.3, 2.2), 48], [v(LX + 4.0, 0.36, 3.15), v(LX + 4.5, 0.28, 2.2), 46], e);
    case "ff-uncle":
      return lerpCam([v(LX - 3.5, 1.45, 0.3), v(LX - 6.6, 1.0, 3.0), 50], [v(LX - 3.75, 1.4, 0.5), v(LX - 6.6, 1.0, 3.0), 48], e);
    case "ff-park":
      return lerpCam([v(PX + 3.3, 1.6, 1.9), v(PX - 0.1, 0.95, 0.1), 46], [v(PX + 2.9, 1.55, 1.6), v(PX - 0.15, 0.98, 0.1), 44], e);
    case "ff-bite":
      return lerpCam([v(PX + 1.8, 1.55, 2.3), v(PX - 0.2, 1.05, 0.2), 44], [v(PX + 1.65, 1.5, 2.1), v(PX - 0.2, 1.08, 0.2), 42], e);
    case "ff-eyes":
      // slow push-in on the discovery
      return lerpCam([v(0.32, 1.22, SZ + 2.4), v(0.2, 1.3, SZ), 40], [v(0.26, 1.3, SZ + 1.75), v(0.2, 1.33, SZ), 34], Easing.in(Easing.sin)(p));
    case "ff-cone-vision":
    case "ff-cone-real":
      return lerpCam([v(1.1, 1.15, SZ + 2.6), v(0.3, 0.72, SZ + 0.2), 52], [v(1.05, 1.12, SZ + 2.4), v(0.3, 0.7, SZ + 0.2), 50], e);
    case "ff-ball":
      return lerpCam([v(2.6, 1.15, SZ + 3.6), v(-0.6, 0.95, SZ - 0.2), 50], [v(2.4, 1.15, SZ + 3.3), v(-0.4, 0.95, SZ - 0.2), 50], e);
    case "ff-vision-cross":
      return lerpCam([v(2.4, 0.75, 1.95), v(-3, 0.75, 1.4), 50], [v(2.1, 0.7, 1.9), v(-3, 0.75, 1.4), 48], e);
    case "ff-panic":
      return lerpCam([v(0.2, 1.25, 2.1), v(0, 1.22, 4.6), 46], [v(0.18, 1.25, 2.3), v(0, 1.24, 4.6), 44], e);
    case "ff-turn":
      return lerpCam([v(1.9, 1.3, 2.2), v(-0.2, 0.95, 4.6), 48], [v(1.6, 1.25, 2.4), v(-0.6, 0.95, 4.6), 48], e);
    case "ff-alley-run":
      return { pos: v(0.55, 1.25, s.leoZ + 3.3), look: v(0, 0.95, s.leoZ), fov: 50 };
    case "ff-alley-vision":
      return { pos: v(0.85, 1.85, s.leoZ - 1.9), look: v(0, 0.9, s.leoZ + 6), fov: 52 };
    case "ff-alley-stop":
      return lerpCam([v(0.45, 1.2, AZ - 1.2), v(0, 1.05, AZ - 3.1), 44], [v(0.4, 1.2, AZ - 1.4), v(0, 1.08, AZ - 3.1), 40], e);
    case "ff-hide":
      // high angle: he feels small and cornered ("every way I go…")
      return lerpCam([v(-2.6, 2.5, 5.9), v(-4.3, 0.75, 4.0), 46], [v(-2.8, 2.35, 5.7), v(-4.3, 0.78, 4.0), 44], e);
    case "ff-rider": {
      const k = Easing.inOut(Easing.cubic)(interpolate(p, [0.1, 0.5], [0, 1], clamp));
      return lerpCam([v(3.4, 1.3, 5.4), v(1.8, 3.4, 3.4), 46], [v(s.riderX + 2.0, 1.55, 3.0), v(s.riderX, 1.35, 1.4), 44], k);
    }
    case "ff-stand":
      return lerpCam([v(2.4, 1.15, -0.4), v(0, 0.95, 2.6), 48], [v(2.2, 1.15, -0.2), v(0, 0.95, 2.0), 46], e);
    case "ff-shine":
      // low angle: the one heroic moment
      return lerpCam([v(-2.7, 0.42, 2.7), v(0, 1.2, 1.5), 48], [v(-3.1, 0.38, 3.0), v(0, 1.28, 1.5), 50], e);
    case "ff-brake":
      return lerpCam([v(-0.3, 1.25, 6.6), v(-0.75, 0.85, 1.5), 50], [v(-0.35, 1.2, 6.2), v(-0.7, 0.85, 1.5), 48], e);
    case "ff-room": {
      const k = Easing.inOut(Easing.cubic)(interpolate(p, [0.15, 0.7], [0, 1], clamp));
      return lerpCam([v(RX + 1.3, 2.25, -1.75), v(RX + 1.3, 2.25, -2.98), 40], [v(RX + 0.8, 1.5, 1.5), v(RX - 0.75, 1.1, -0.7), 50], k);
    }
    case "ff-eye":
      return lerpCam([v(RX - 0.66, 1.7, -0.6), v(RX - 0.66, 1.7, -3.3), 44], [v(RX - 0.66, 1.7, -0.9), v(RX - 0.66, 1.7, -3.3), 42], e);
    case "ff-window":
      return lerpCam([v(RX + 0.35, 1.95, 0.15), v(RX - 0.7, 1.62, -3), 48], [v(RX + 0.3, 1.92, -0.1), v(RX - 0.7, 1.64, -3), 46], e);
  }
  return { pos: v(0, 1, 5), look: v(0, 1, 0), fov: 50 };
}

// ---------------------------------------------------------------- main
export const FireflyScene3D: React.FC<{
  shot: FireflyShot;
  durationInFrames?: number;
  faces?: Record<string, string>;
  talk?: TalkWindow[];
  beats?: number[];
}> = ({ shot, durationInFrames = 90, faces, talk, beats }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], clamp);
  const dur = durationInFrames / fps;
  const b = (i: number, def: number) => (beats && beats[i] !== undefined ? beats[i] : def);
  const ramp = (at: number, d = 0.5) => interpolate(t, [at, at + d], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const leoTalk = talkAmp(talk, "leo", t);
  const uncleTalk = talkAmp(talk, "uncle", t);
  const vision = VISION.includes(shot);

  const env: "lore" | "park" | "shop" | "cross" | "alley" | "room" = ["ff-hook", "ff-lion", "ff-mosquito", "ff-uncle"].includes(shot)
    ? "lore"
    : shot === "ff-park" || shot === "ff-bite"
      ? "park"
      : ["ff-eyes", "ff-cone-vision", "ff-cone-real", "ff-ball"].includes(shot)
        ? "shop"
        : shot.startsWith("ff-alley")
          ? "alley"
          : shot === "ff-room" || shot === "ff-window" || shot === "ff-eye"
            ? "room"
            : "cross";
  const night = env === "cross" || env === "alley" || env === "room";

  // ---- per-shot motion
  const b0 = b(0, dur * 0.6);
  // alley: Leo runs toward +z (the exit)
  const leoZ = shot === "ff-alley-run" ? AZ - 14 + t * 4.6 : shot === "ff-alley-vision" ? AZ - 5.5 + t * 3.2 : AZ - 3.1;
  // crosswalk scooter
  const riderX = shot === "ff-rider" ? -5 + t * 2.6 : 0;
  const cam0 = getCam(shot, p, t, { leoZ, riderX });
  // handheld only where the body is in panic: pacing, the burst into the run, the alley run
  const shakeAmp = shot === "ff-panic" ? 0.025 : shot === "ff-turn" ? (t > b(0, 99) ? 0.04 : 0.02) : shot === "ff-alley-run" ? 0.045 : 0;
  const hh = handheld(t, shakeAmp, 3);
  const cam: Cam = shakeAmp ? { ...cam0, pos: new THREE.Vector3(cam0.pos.x + hh[0], cam0.pos.y + hh[1], cam0.pos.z + hh[2]), look: new THREE.Vector3(cam0.look.x + hh[0] * 0.4, cam0.look.y + hh[1] * 0.4, cam0.look.z) } : cam0;

  // the glow (they shine) — beats[0] in ff-shine is the word "shine"
  const shineK = shot === "ff-shine" ? ramp(b0 - 0.1, 0.7) : shot === "ff-brake" ? 1 : shot === "ff-room" ? 0.18 : 0;
  // the eye opens on "vision"; in the close it blinks once
  const blink = shot === "ff-eye" ? 1 - Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - 1.1) / 0.35)) * Math.PI)) : 1;
  const eye = shot === "ff-window" ? ramp(b0, 0.8) : shot === "ff-eye" ? Math.max(0.04, blink) : 0;

  // countdown: faces.cdA = scene-relative time where it shows 10, faces.cdB = where it reaches 1
  const cdA = faces?.cdA ? Number(faces.cdA) : 0;
  const cdB = faces?.cdB ? Number(faces.cdB) : 10;
  const countN = Math.max(1, Math.min(10, Math.ceil(10 - (9 * (t - cdA)) / Math.max(0.1, cdB - cdA))));
  const showCount = COUNTDOWN.includes(shot) && !(shot === "ff-shine" && t > b0 + 0.3);

  const bg = vision ? "#0e2a4a" : env === "park" ? "#5a4a8a" : night ? "#141b33" : "#a5d8ff";
  const fog: [number, number] = vision ? [8, 40] : env === "park" ? [10, 45] : night ? [12, 50] : [30, 90];
  const black = shot === "ff-vision-cross" ? t >= b0 : false;

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: bg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={vision ? 0.55 : night ? 0.45 : env === "park" ? 0.5 : 0.7} color={vision ? "#9cc8ff" : night ? "#9fb2e6" : env === "park" ? "#e3b8d9" : "#fff4e0"} />
      <hemisphereLight args={[vision ? "#7fb2ff" : night ? "#6f86c4" : env === "park" ? "#ff9e7a" : "#cfe8ff", night || vision ? "#1d2333" : "#6b5a46", vision ? 0.6 : night ? 0.55 : 0.75]} />
      <directionalLight position={env === "park" ? [-20, 6, 10] : [-12, 24, 14]} intensity={night || vision ? 0.3 : env === "park" ? 0.8 : 1.2} color={env === "park" ? "#ff9a5a" : night ? "#a5b8ff" : "#fff0d0"} />
      <directionalLight position={[14, 12, 20]} intensity={night ? 0.2 : 0.35} color="#dbeafe" />
      <fog attach="fog" args={[bg, fog[0], fog[1]]} />

      {env === "lore" ? <LoreStreet t={t} uncleTalk={uncleTalk} uncleWin={(() => { const w = talk?.find((x) => x.who === "uncle"); return w ? [w.startSec, w.endSec] : null; })()} /> : null}

      {env === "park" ? (
        <>
          <ParkDusk t={t} />
          {(() => {
            // beats: [0] firefly lands on the hand, [1] the bite ("Ow!")
            const land = b(0, 1.0);
            const bite = b(1, 1.8);
            // the bite: the hand yanks back past its mark (overshoot), keeps shaking (follow-through), then is held to the chest
            const yank = key1(t, [[bite, 0], [bite + 0.1, 1.15, "back"], [bite + 0.9, 0.95], [bite + 1.3, 0.7, "io"]]);
            const shakeK = settle(t, bite + 0.08, 0.32, 26, 4.5) + yank;
            const recoil = key1(t, [[bite, 0.06], [bite + 0.12, -0.3, "back"], [bite + 0.7, -0.16, "io"]]);
            const headK = key1(t - 0.08, [[bite, 0], [bite + 0.14, 1, "back"]]); // head arrives late (overlap)
            const armA = 1.5;
            const hand = handAt(-1, armA, LEO_S);
            const handW: V3 = [PX + hand[0], 0.12 + hand[1] + 0.14 + shakeK * 0.05, hand[2]];
            const flyIn = ramp(land - 0.9, 0.9);
            const from: V3 = [PX - 1.4, 1.9, -0.5];
            const off = t > bite ? ramp(bite + 0.1, 0.8) : 0;
            const fp: V3 = [lerp(from[0], handW[0], flyIn) + off * 1.2, lerp(from[1], handW[1], flyIn) + Math.sin(t * 6) * 0.05 * (1 - flyIn) + off * 1.0, lerp(from[2], handW[2], flyIn) - off * 0.6];
            return (
              <>
                <Person c={LEO} p={[PX, 0.12, 0]} s={LEO_S} t={t} face={t > bite ? "shocked" : "relief"} talk={leoTalk} gasp={t > bite && t < bite + 0.8} legL={[-1.45 + Math.sin(t * 3) * 0.12, 0, 0]} legR={[-1.45 - Math.sin(t * 3) * 0.12, 0, 0]} armL={[-armA + shakeK, 0, 0.05 + yank * 0.25]} armR={[-0.35 - 0.5 * yank, 0, 0.05]} head={[0.25 - flyIn * 0.1 - 0.35 * headK, (0.5 * (1 - flyIn) + 0.15) * (1 - headK * 0.6), 0.12 * headK]} idle={0.5} lean={recoil} squash={settle(t, bite, 0.1, 20, 6)} />
                <Firefly p={fp} t={t} rotY={0.6} s={shot === "ff-bite" ? 1.4 : 2.2} />
                {t > bite && t < bite + 0.25 ? (
                  <mesh position={handW} material={glowMat("#fff3a0", 0.9)}>
                    <planeGeometry args={[0.35, 0.35]} />
                  </mesh>
                ) : null}
                <pointLight position={[PX - 0.2, 1.6, 1.0]} color="#ffd6b0" intensity={1.2} distance={3} />
              </>
            );
          })()}
        </>
      ) : null}

      {env === "shop" ? (
        (() => {
          const ballT = shot === "ff-ball" ? t - b0 : -999;
          const bonk = shot === "ff-ball" && ballT > 1.0 ? ballT - 1.0 : 0;
          // the cone: real = he moves it down and catches the falling scoop; vision = the scoop splats
          const real = shot === "ff-cone-real";
          const cone = shot === "ff-cone-real" || shot === "ff-cone-vision";
          const catchK = real ? ramp(b0 + 0.05, 0.25) : 0;
          const armA = lerp(1.2, 0.8, catchK);
          const armRot: V3 = [-armA, 0, -0.12];
          const holds = cone || shot === "ff-eyes";
          // the cone lives IN the hand (handR), counter-rotated to stay upright; the scoop sits on it until it falls
          const LEO_P: V3 = [0.2, 0.14, SZ];
          const tip = r6HandTip(1, armRot);
          // the cone pokes out IN FRONT of the fist (+z): straight above the arm tip is inside the arm block
          const scoopOnCone: V3 = [LEO_P[0] + tip[0] * LEO_S, LEO_P[1] + (tip[1] + 0.14) * LEO_S, LEO_P[2] + (tip[2] + 0.24) * LEO_S];
          const fall = cone && t > b0 ? t - b0 : 0;
          const fallY = scoopOnCone[1] + 0.12 * Math.min(1, fall * 6) - 4.9 * fall * fall;
          const caught = real && fall > 0.12 && fallY <= scoopOnCone[1];
          const scoopFree = cone && fall > 0 && !caught;
          const splat = !real && fallY <= 0.17;
          const scoopX = scoopOnCone[0] + Math.min(0.1, fall * 0.4);
          const duck = shot === "ff-ball" ? hop(t, b0 + 0.15, 0.75, 1) : 0;
          const leoFace: Lv2Face = shot === "ff-cone-vision" ? (fall > 0.15 ? "shocked" : "relief") : shot === "ff-eyes" ? "wide-shut" : "relief";
          const scoop = <mesh position={[0, 0.14, 0.24]} material={plastic("#f783ac")}><sphereGeometry args={[0.065, 16, 12]} /></mesh>;
          const coneHeld = holds ? (
            <group rotation={[armA, 0, 0.12]}>
              <mesh position={[0, 0, 0.24]} rotation={[Math.PI, 0, 0]} material={plastic("#e5a663")}>
                <coneGeometry args={[0.055, 0.2, 14]} />
              </mesh>
              {!cone || fall === 0 || caught ? scoop : null}
            </group>
          ) : undefined;
          return (
            <>
              <IceSidewalk t={t} ballT={ballT} bonk={bonk} />
              <Person
                c={LEO}
                p={[LEO_P[0] - duck * 0.5, LEO_P[1], LEO_P[2]]}
                s={LEO_S}
                t={t}
                face={leoFace}
                talk={leoTalk}
                armR={holds ? armRot : undefined}
                armL={shot === "ff-ball" ? [-1.9 * duck, 0, -0.5 * duck] : shot === "ff-eyes" ? [-0.5, 0, -0.25] : undefined}
                handR={coneHeld}
                lean={shot === "ff-ball" ? -0.25 * duck : catchK * 0.15}
                squash={shot === "ff-ball" ? duck * 0.12 + settle(t, b0 + 0.9, 0.08, 18, 6) : settle(t, b0 + 0.3, 0.07 * catchK, 18, 6)}
                idle={holds ? 0.6 : 1}
                head={shot === "ff-cone-vision" || shot === "ff-cone-real" ? [0.3, 0, 0] : shot === "ff-ball" && ballT < 0 ? [0, 0.6, 0] : shot === "ff-eyes" ? [0, Math.sin(t * 2.6) * 0.45, 0] : undefined}
              />
              {scoopFree || (cone && splat) ? (
                <mesh position={[scoopX, splat ? 0.155 : fallY, scoopOnCone[2] + (splat ? 0.05 : 0)]} scale={splat ? [1.6, 0.25, 1.6] : [1, 1, 1]} material={plastic("#f783ac")}>
                  <sphereGeometry args={[0.065, 16, 12]} />
                </mesh>
              ) : null}
              {shot === "ff-eyes" ? (
                <>
                  <mesh position={[0.2, 0.14 + 1.3 * LEO_S, SZ + 0.25]} material={glowMat("#5ce1ff", 0.35 + 0.3 * ramp(0.4, 0.8))}>
                    <planeGeometry args={[0.9, 0.9]} />
                  </mesh>
                  {Array.from({ length: 10 }).map((_, i) => {
                    const a = (i / 10) * Math.PI * 2 + t * 1.5;
                    return (
                      <mesh key={i} position={[0.2 + Math.cos(a) * 0.35, 0.14 + 1.3 * LEO_S + Math.sin(a) * 0.3, SZ + 0.2]} scale={0.012} material={clay("#c5f6ff", "#5ce1ff", 3, 0.2)}>
                        <sphereGeometry args={[1, 6, 6]} />
                      </mesh>
                    );
                  })}
                </>
              ) : null}
              <pointLight position={[0.9, 1.6, SZ + 1.4]} color="#fff1d6" intensity={1.0} distance={4} />
            </>
          );
        })()
      ) : null}

      {env === "cross" ? (
        (() => {
          const els: React.ReactNode[] = [];
          if (shot === "ff-vision-cross") {
            // he's on the crossing, the scooter comes out of the dark, no light, eyes on the phone
            const x = scooterX(t, b0, -1.0);
            // the head snaps to the scooter past the mark, the body startles a beat later
            const snap = key1(t, [[b0 - 0.75, 0], [b0 - 0.55, 1, "back"]]);
            els.push(<Person key="leo" c={LEO} p={[0, 0.02, Math.max(CROSS_LEO[2], CROSS_LEO[2] + (b0 - 0.2 - t) * 0.7)]} rotY={Math.PI} s={LEO_S} t={t} walk={t < b0 - 0.2 ? 0.6 : 0} phase={7} face="relief" head={[0, -0.6 * snap, 0]} squash={settle(t, b0 - 0.5, 0.09, 18, 5)} lean={-0.12 * key1(t - 0.1, [[b0 - 0.75, 0], [b0 - 0.5, 1, "back"]])} />);
            els.push(<Scooter key="sc" p={[x, 0, 1.35]} rotY={Math.PI / 2} t={t} />);
          } else if (shot === "ff-panic" || shot === "ff-turn") {
            // panic, pose to pose: walk one way, STOP, snap a look over the shoulder and hold it, walk back, stop, look the other way
            const P = 3.4;
            const paceX = (tt: number) =>
              key1(((tt % P) + P) % P, [[0, -0.4], [0.85, 0.4, "io"], [1.75, 0.4], [2.6, -0.4, "io"], [P, -0.4]]);
            const lookYaw = key1(t % P, [[0, -0.9], [0.25, 0, "io"], [0.85, 0], [1.05, 0.95, "back"], [1.6, 0.95], [1.9, 0, "io"], [2.6, 0], [2.8, -0.9, "back"], [P, -0.9]]);
            const tFreeze = shot === "ff-turn" ? Math.min(t, b0) : t;
            const vel = (paceX(tFreeze + 0.02) - paceX(tFreeze - 0.02)) / 0.04;
            const turnK = shot === "ff-turn" ? key1(t, [[b0 + 0.05, 0], [b0 + 0.32, 1, "back"]]) : 0;
            const gather = shot === "ff-turn" ? key1(t, [[b0 - 0.12, 0], [b0 + 0.08, 1, "out"], [b0 + 0.3, 0, "in"]]) : 0; // anticipation before the burst
            const r = shot === "ff-turn" ? Math.max(0, t - b0 - 0.3) : 0;
            const runD = r < 0.4 ? (4.2 * r * r) / 0.8 : 4.2 * (r - 0.2); // accelerates into the run
            const running = r > 0;
            els.push(
              <Person
                key="leo"
                c={LEO}
                p={[paceX(tFreeze) - runD, 0.14, 4.6]}
                rotY={Math.PI + Math.max(-0.7, Math.min(0.7, vel * 0.55)) * (1 - turnK) + (Math.PI / 2) * turnK}
                lean={running ? 0.15 + settle(t, b0 + 0.3, 0.12, 10, 5) : -0.05 - 0.15 * gather}
                squash={0.1 * gather + (running ? 0 : Math.sin(t * 9) * 0.01)}
                s={LEO_S}
                t={t}
                face="terrified"
                talk={leoTalk}
                sweat
                walk={running ? 1 : Math.min(0.55, Math.abs(vel) * 0.7) * (1 - turnK)}
                phase={running ? 12 : 8}
                armL={running ? undefined : [-3.0 + Math.sin(t * 5) * 0.06, 0, 0.42]}
                armR={running ? undefined : [-2.86 + Math.sin(t * 5.3 + 1) * 0.07, 0, -0.5]}
                head={running ? undefined : [Math.sin(t * 3) * 0.04, lookYaw * (1 - turnK), 0]}
              />,
            );
            els.push(<pointLight key="kl" position={[0.4, 1.6, 3.2]} color="#ffe0b8" intensity={1.4} distance={3} />);
          } else if (shot === "ff-hide") {
            // hiding: quick peeks over the shoulder (snap, hold, ease back), panting; on "noticed" he jolts and the hand comes up late
            const look = key1(t, [[b0, 0], [b0 + 0.18, 1, "back"]]);
            const handUp = key1(t - 0.08, [[b0, 0], [b0 + 0.25, 1, "back"]]);
            const peek = key1(t % 2.4, [[0, 0], [0.7, 0], [0.85, 1, "back"], [1.4, 1], [1.65, 0, "io"], [2.4, 0]]);
            els.push(
              <Person key="leo" c={LEO} p={[-4.3, 0.02, 4.0]} s={LEO_S} t={t} face={look > 0.5 ? "wide-shut" : "nervous"} sweat legL={[-1.35 + Math.sin(t * 1.3) * 0.12, 0, -0.1]} legR={[-1.25, 0, 0.12]} armL={look > 0.5 ? [-0.6, 0, 0.2] : [-0.9 + Math.sin(t * 7) * 0.05, 0, 0.3]} armR={[lerp(-0.9, -2.2, handUp), 0, lerp(-0.3, -0.25, handUp)]} head={[-0.35 * look, (1 - look) * lerp(-0.2, 1.1, peek), 0]} lean={-0.18 + Math.sin(t * 7) * 0.05 * (1 - look)} squash={Math.sin(t * 7) * 0.015 * (1 - look) + settle(t, b0, 0.1, 18, 5)} />,
            );
            els.push(<pointLight key="kl" position={[-3.9, 1.3, 5.0]} color="#ffe0b8" intensity={1.5} distance={3} />);
          } else if (shot === "ff-rider") {
            els.push(<Scooter key="sc" p={[riderX, 0, 1.35]} rotY={Math.PI / 2} t={t} />);
          } else if (shot === "ff-stand") {
            // a decided walk: plants his feet on arrival (settle), then turns to face the street with a snap
            const D = Math.max(0.8, dur - 0.6);
            const k = ramp(0.2, D);
            const z = lerp(4.6, CROSS_LEO[2], k);
            const turn = key1(t, [[dur - 0.75, 0], [dur - 0.45, 1, "back"]]);
            const walking = k > 0 && k < 1;
            els.push(<Person key="leo" c={LEO} p={[0, z > 3.5 ? 0.14 : 0.02, z]} rotY={Math.PI - (Math.PI / 2) * turn} s={LEO_S} t={t} face="nervous" walk={walking ? 0.7 : 0} phase={7} lean={walking ? 0.12 : settle(t, 0.2 + D, 0.1, 12, 5)} squash={settle(t, 0.2 + D, 0.08, 16, 6)} sweat />);
            els.push(<pointLight key="kl" position={[1.2, 1.6, 0.6]} color="#ffe0b8" intensity={1.3} distance={3.5} />);
          } else if (shot === "ff-shine" || shot === "ff-brake") {
            // "shine": he first closes in on himself (anticipation: arms in, head down, crouched), then opens past the mark and holds
            const sh = shot === "ff-shine";
            const gather = sh ? key1(t, [[b0 - 1.0, 0], [b0 - 0.45, 1, "io"], [b0 - 0.25, 1]]) : 0;
            const open = sh ? key1(t, [[b0 - 0.25, 0], [b0 + 0.12, 1, "back"]]) : 1;
            const openR = sh ? key1(t - 0.06, [[b0 - 0.25, 0], [b0 + 0.12, 1, "back"]]) : 1; // right arm a beat late
            const bS = shot === "ff-brake" ? b(0, 0.5) : 99;
            // brake: he flinches when the scooter skids in front of him, then relaxes
            const flinch = shot === "ff-brake" ? key1(t, [[bS + 0.05, 0], [bS + 0.2, 1, "back"], [bS + 0.95, 1], [bS + 1.4, 0, "io"]]) : 0;
            const pose = (o: number, side: number): V3 => [
              lerp(lerp(-0.2, -0.95, gather) * (1 - o) - 0.15 * o, -1.5, flinch),
              0,
              lerp(side * (lerp(0.07, -0.45, gather) * (1 - o) + 1.3 * o), -side * 0.2, flinch),
            ];
            const x = shot === "ff-brake" ? brakeX(t, bS, -1.25) : -40;
            const braking = shot === "ff-brake" ? interpolate(t, [bS, bS + 0.9], [0, 1], clamp) : 0;
            const look = shot === "ff-brake" ? ramp(bS + 0.3, 0.3) : 0;
            const drop = shot === "ff-brake" && t > bS + 0.5 ? t - bS - 0.5 : -1;
            const glowOp = 0.25 + 0.55 * shineK * (0.9 + 0.1 * Math.sin(t * 9));
            els.push(
              <Person key="leo" c={LEO} p={CROSS_LEO} rotY={-Math.PI / 2} s={LEO_S} t={t} face={shot === "ff-brake" && t > bS + 0.9 ? "relief" : "nervous"} idle={0.7} armL={pose(open, -1)} armR={pose(openR, 1)} head={[0.38 * gather * (1 - open) - 0.25 * open + 0.2 * flinch, 0, 0]} lean={0.14 * gather * (1 - open) - 0.14 * open - 0.12 * flinch} squash={0.08 * gather * (1 - open) + settle(t, b0 + 0.05, -0.07, 14, 5) * (sh ? 1 : 0) + 0.07 * flinch} />,
            );
            els.push(
              <group key="glow" position={[CROSS_LEO[0], 0.95, CROSS_LEO[2]]}>
                <mesh quaternion={new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cam.pos, v(CROSS_LEO[0], 0.95, CROSS_LEO[2]), new THREE.Vector3(0, 1, 0)))} material={glowMat("#e8ff6a", glowOp)}>
                  <planeGeometry args={[3.6, 3.6]} />
                </mesh>
                {Array.from({ length: 18 }).map((_, i) => {
                  const r = mulberry32(i * 17 + 3);
                  const a = r() * Math.PI * 2 + t * (0.5 + r());
                  const rr = 0.6 + r() * 0.9;
                  return shineK > 0.05 ? (
                    <mesh key={i} position={[Math.cos(a) * rr, (r() - 0.4) * 1.6 + Math.sin(t * 2 + i) * 0.1, Math.sin(a) * rr]} scale={0.025} material={clay("#f4ff9a", "#d8ff3b", 3 * shineK, 0.2)}>
                      <sphereGeometry args={[1, 6, 6]} />
                    </mesh>
                  ) : null;
                })}
                <pointLight position={[0, 0.4, 0]} color="#e3ff7a" intensity={0.5 + 11 * shineK} distance={9} />
              </group>,
            );
            if (shot === "ff-brake") {
              els.push(<Scooter key="sc" p={[x, 0, 1.35]} rotY={Math.PI / 2} t={t} braking={braking} riderLook={look} phoneDrop={drop} />);
              if (braking > 0 && braking < 1)
                els.push(
                  ...Array.from({ length: 6 }).map((_, i) => (
                    <mesh key={`sp${i}`} position={[x - 0.4 - i * 0.08, 0.06 + (i % 3) * 0.03, 1.35 + (i % 2 ? 0.05 : -0.05)]} scale={0.025} material={clay("#ffe066", "#ffa94d", 3, 0.2)}>
                      <sphereGeometry args={[1, 6, 6]} />
                    </mesh>
                  )),
                );
              // skid mark
              els.push(<RB key="skid" s={[Math.max(0.01, (x - (-1.25 - 3.15)) * braking), 0.004, 0.06]} r={0.002} m={plastic("#111111")} p={[x - 0.48 - ((x - (-1.25 - 3.15)) * braking) / 2, 0.012, 1.35]} />);
            }
          }
          return (
            <>
              <CrossNight t={t} dark={shot === "ff-rider" || shot === "ff-stand" ? 1 : 0} />
              {els}
            </>
          );
        })()
      ) : null}

      {env === "alley" ? (
        <>
          <Alley t={t} leoZ={leoZ} />
          {shot === "ff-alley-stop" ? (
            (() => {
              const slide = Easing.out(Easing.cubic)(interpolate(t, [0, 0.5], [0, 1], clamp));
              // skid stop: the feet stop first, the arms and head keep going forward and wobble back (follow-through)
              const fwd = settle(t, 0.45, 0.45, 10, 4.5);
              return <Person c={LEO} p={[0, 0, AZ - 3.6 + 0.5 * slide]} s={LEO_S} t={t} face="shocked" talk={leoTalk} gasp sweat tiltX={-0.28 * (1 - ramp(0.9, 0.5))} armL={[-1.8 + Math.sin(t * 14) * 0.3 * (1 - slide) - fwd, 0, -0.6]} armR={[-1.7 + Math.cos(t * 14) * 0.3 * (1 - slide) - settle(t, 0.5, 0.4, 10, 4.5), 0, 0.65]} legL={[-0.5 * (1 - slide), 0, 0]} legR={[0.3 * (1 - slide), 0, 0]} head={[fwd * 0.6, 0, 0]} squash={settle(t, 0.42, 0.1, 18, 6)} />;
            })()
          ) : (
            <Person c={LEO} p={[0, 0, leoZ]} s={LEO_S} t={t} face="terrified" sweat walk={1} phase={11} head={shot === "ff-alley-run" ? [0, key1(t % 2.6, [[0, 0], [1.0, 0], [1.15, 0.95, "back"], [1.55, 0.95], [1.8, 0, "io"], [2.6, 0]]), 0] : undefined} />
          )}
          {shot === "ff-alley-vision" ? <Scooter p={[0.2, 0, AZ + 4 - t * 6]} rotY={Math.PI} t={t} /> : null}
          <pointLight position={[0.4, 1.8, leoZ + 1.2]} color="#ffe0b8" intensity={1.4} distance={3} />
        </>
      ) : null}

      {env === "room" ? (
        <>
          <Bedroom t={t} eye={eye} />
          {shot === "ff-eye" ? null : <Person
            c={LEO}
            p={shot === "ff-window" ? [RX + 0.05, 0, -1.7 + 0.35 * eye] : [RX - 0.8, 0.6 - 0.54 * LEO_S, -0.55]}
            rotY={shot === "ff-window" ? Math.PI : 0.35}
            s={LEO_S}
            t={t}
            face={shot === "ff-window" ? "shocked" : "nervous"}
            legL={shot === "ff-window" ? undefined : [-1.5 + Math.sin(t * 2.4) * 0.2, 0, 0]}
            legR={shot === "ff-window" ? undefined : [-1.5 - Math.sin(t * 2.4) * 0.2, 0, 0]}
            armL={shot === "ff-window" ? [-2.0 * eye, 0, 0.3 * eye] : [-0.5, 0, 0.1]}
            armR={shot === "ff-window" ? [-2.0 * eye, 0, -0.3 * eye] : [-0.5, 0, -0.1]}
            lean={shot === "ff-window" ? -0.2 * eye + settle(t, b0 + 0.1, -0.12, 11, 5) : 0.1}
            squash={shot === "ff-window" ? settle(t, b0 + 0.05, 0.1, 18, 5) : 0}
            head={shot === "ff-room" ? [0.15, 0.5 + Math.sin(t * 0.9) * 0.25, 0] : [-0.15 * key1(t - 0.1, [[b0, 0], [b0 + 0.5, 1, "back"]]), 0, 0]}
            tiltX={shot === "ff-window" ? -0.2 * eye : 0}
          />}
          {shineK > 0 ? (
            <mesh position={[RX - 0.8, 1.0, -0.4]} material={glowMat("#e8ff6a", 0.25 + 0.1 * Math.sin(t * 3))}>
              <planeGeometry args={[1.6, 1.6]} />
            </mesh>
          ) : null}
        </>
      ) : null}

      {/* HUD: vision tint + "+10s", countdown, black after the vision ends */}
      <Hud cam={cam} aspect={width / height}>
        {(W, H) => (
          <>
            {vision ? (
              <>
                <mesh renderOrder={20} material={hudMat("tint", null, "#3fb6ff", 0.16)}>
                  <planeGeometry args={[W, H]} />
                </mesh>
                <mesh renderOrder={21} material={hudMat("vign", vignetteTex(), "#ffffff", 1)}>
                  <planeGeometry args={[W * 1.02, H * 1.02]} />
                </mesh>
                {shot === "ff-eye" ? null : <mesh renderOrder={22} position={[W * 0.27, H * 0.3, 0]} material={hudMat("vlabel", visionLabelTex(), "#ffffff", 0.75 + 0.25 * Math.sin(t * 6))}>
                  <planeGeometry args={[W * 0.32, W * 0.32 * (140 / 512)]} />
                </mesh>}
              </>
            ) : null}
            {showCount ? (
              <mesh renderOrder={23} position={[0, H * 0.33, 0]} material={hudMat(`cnt${countN}`, countTex(countN), "#ffffff", shot === "ff-shine" ? 1 - ramp(b0 - 0.1, 0.35) : 1)}>
                <planeGeometry args={[W * 0.17, W * 0.17]} />
              </mesh>
            ) : null}
            {black ? (
              <mesh renderOrder={30} material={hudMat("black", null, "#000000", 1)}>
                <planeGeometry args={[W * 1.2, H * 1.2]} />
              </mesh>
            ) : null}
          </>
        )}
      </Hud>
    </ThreeCanvas>
  );
};
