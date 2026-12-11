import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, mulberry32 } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Plane, basic } from "./CidaScene3D";
import { Lv2Face, plastic } from "./RobloxLurkerV2Scene3D";
import { Bench, Bin, Car, Hydrant, Rain, Tree } from "./RobloxLurkerV3Scene3D";
import { ToonOutfit } from "./ToonChar";
import { R6_CHEST_Y, R6_CHEST_Z, RobloxR6 } from "./RobloxR6";

/**
 * "In This World: 1,000,000 Steps" — validated recipe VIRAL_PLAYBOOK 10.15.
 * World rule: everyone is born with 1,000,000 steps, glowing on the chest. At zero you don't die: you freeze where you stand,
 * forever, still hearing. Theo has 3, Grandma has 2, and there are exactly 5 steps between them.
 * Locations (far apart, one per group): main street (x 80), the lane between the two houses + the frozen couple's bench (origin),
 * the park path of the flashback (x -80, day and rain, same framing).
 */

export type MillionShot =
  | "ms-hook"
  | "ms-baby"
  | "ms-walkway"
  | "ms-chair"
  | "ms-statue"
  | "ms-statue-close"
  | "ms-theo-chest"
  | "ms-grandma"
  | "ms-top"
  | "ms-fb-day"
  | "ms-fb-rain"
  | "ms-theo-call"
  | "ms-grandma-reply"
  | "ms-fear"
  | "ms-point"
  | "ms-bench"
  | "ms-count-theo"
  | "ms-count-grandma"
  | "ms-walk"
  | "ms-hug"
  | "ms-frozen"
  | "ms-frozen-end";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const fmt = (n: number) => Math.max(0, Math.floor(n)).toLocaleString("en-US");

// ---------------------------------------------------------------- textures
/** the glowing step counter worn on the chest */
function counterTex(text: string, color: string): THREE.Texture {
  // transparent outside the rounded panel (the material is transparent too), so no dark corners show
  return canvasTex(`ms_ctr2_${text}_${color}`, 320, 140, (g) => {
    g.clearRect(0, 0, 320, 140);
    g.fillStyle = "#0b0f19";
    g.beginPath();
    g.roundRect(6, 6, 308, 128, 30);
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 6;
    g.globalAlpha = 0.6;
    g.stroke();
    g.globalAlpha = 1;
    // Roblox UI look: heavy sans with a dark stroke
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 ${Math.min(96, Math.floor(270 / (Math.max(2, text.length) * 0.62)))}px 'Arial Black', Arial, sans-serif`;
    g.lineJoin = "round";
    g.lineWidth = 8;
    g.strokeStyle = "#000000";
    g.strokeText(text, 160, 74);
    g.fillStyle = color;
    g.shadowColor = color;
    g.shadowBlur = 18;
    g.fillText(text, 160, 74);
  });
}
const ctrColor = (n: number) => (n <= 0 ? "#6b7280" : n <= 5 ? "#ffb020" : "#5cf2ff");

function signTex(key: string, text: string, bg: string, fg: string, w = 512, h = 150, font = 70): THREE.Texture {
  return canvasTex(`ms_sign_${key}`, w, h, (g) => {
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
function windowsTex(key: string, cols: number, rows: number, seed: number, wall: string, lit = false): THREE.Texture {
  return canvasTex(`ms_win_${key}`, 512, 512, (g) => {
    const rnd = mulberry32(seed);
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 512);
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        g.fillStyle = "#f1f3f5";
        g.fillRect(c * cw + cw * 0.15, r * rh + rh * 0.15, cw * 0.7, rh * 0.66);
        g.fillStyle = lit && rnd() > 0.35 ? "#ffd98a" : rnd() > 0.5 ? "#8fb8de" : "#a9c9e8";
        g.fillRect(c * cw + cw * 0.21, r * rh + rh * 0.21, cw * 0.58, rh * 0.54);
      }
  });
}
/** Roblox-style smooth surfaces (no studs): flat colour with a material texture, like Grass / Concrete / Asphalt parts */
const surfCache = new Map<string, THREE.MeshStandardMaterial>();
function surfMat(kind: "grass" | "concrete" | "asphalt" | "path", color: string, rx: number, ry: number): THREE.MeshStandardMaterial {
  const key = `${kind}_${color}_${rx}_${ry}`;
  const hit = surfCache.get(key);
  if (hit) return hit;
  const tex = canvasTex(`ms_surf_${kind}_${color}_${rx}_${ry}`, 256, 256, (g) => {
    const rnd = mulberry32(kind.length * 977 + color.length);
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
    } else {
      speck(1200, 3, 0.1);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
  surfCache.set(key, m);
  return m;
}

/** baby face decal: big shiny eyes, rosy cheeks, open smile (transparent around it) */
function babyFaceTex(): THREE.Texture {
  return canvasTex("ms_baby_face", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    for (const x of [176, 336]) {
      g.fillStyle = "#111111";
      g.beginPath();
      g.ellipse(x, 230, 34, 44, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x + 11, 214, 13, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x - 12, 250, 6, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "rgba(255,120,140,0.55)";
    for (const x of [130, 382]) {
      g.beginPath();
      g.ellipse(x, 300, 34, 22, 0, 0, Math.PI * 2);
      g.fill();
    }
    // open smile with a little tongue
    g.fillStyle = "#5c1a1a";
    g.beginPath();
    g.moveTo(216, 300);
    g.quadraticCurveTo(256, 372, 296, 300);
    g.closePath();
    g.fill();
    g.fillStyle = "#ff8a8a";
    g.beginPath();
    g.ellipse(256, 334, 20, 11, 0, 0, Math.PI * 2);
    g.fill();
  });
}

/** Roblox-style baby in a pram: round head with its own face, hair curl, onesie, waving arms, rattle, blanket */
const BabyPram: React.FC<{ t: number }> = ({ t }) => {
  const wave = Math.sin(t * 5.5);
  const look = Math.sin(t * 1.1) * 0.25;
  const skin = "#f6d2b3";
  const onesie = "#a5d8ff";
  return (
    <group>
      {/* pram: chassis, wheels with hubs, bassinet, striped hood, handle */}
      <RB s={[0.5, 0.04, 0.8]} r={0.015} m={plastic("#868e96")} p={[0, 0.3, 0.02]} />
      {[-0.26, 0.26].map((x) =>
        [-0.28, 0.32].map((z) => (
          <group key={`${x}_${z}`} position={[x, 0.13, z]} rotation={[0, 0, Math.PI / 2]}>
            <mesh material={plastic("#212529")}>
              <cylinderGeometry args={[0.13, 0.13, 0.05, 20]} />
            </mesh>
            <mesh position={[0, x > 0 ? 0.027 : -0.027, 0]} material={plastic("#f8f9fa")}>
              <cylinderGeometry args={[0.055, 0.055, 0.01, 16]} />
            </mesh>
          </group>
        )),
      )}
      {[-0.26, 0.26].map((x) => (
        <RB key={x} s={[0.03, 0.22, 0.03]} r={0.01} m={plastic("#868e96")} p={[x, 0.22, 0.02]} />
      ))}
      <RB s={[0.6, 0.34, 0.78]} r={0.13} m={plastic("#f8f9fa")} p={[0, 0.5, 0.04]} />
      <RB s={[0.62, 0.1, 0.8]} r={0.05} m={plastic("#63e6be")} p={[0, 0.66, 0.04]} />
      <group position={[0, 0.68, -0.2]} rotation={[0.35, 0, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} rotation={[0, 0, Math.PI / 2]} material={plastic(i % 2 ? "#f8f9fa" : "#63e6be")}>
            <cylinderGeometry args={[0.3, 0.3, 0.6, 24, 1, true, (i * Math.PI) / 6, Math.PI / 6]} />
          </mesh>
        ))}
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0, -0.0]} material={plastic("#38d9a9")}>
          <torusGeometry args={[0.3, 0.018, 8, 24, Math.PI]} />
        </mesh>
      </group>
      <RB s={[0.03, 0.03, 0.55]} r={0.01} m={plastic("#adb5bd")} p={[0.24, 0.82, -0.52]} rot={[-0.75, 0, 0]} />
      <RB s={[0.03, 0.03, 0.55]} r={0.01} m={plastic("#adb5bd")} p={[-0.24, 0.82, -0.52]} rot={[-0.75, 0, 0]} />
      <RB s={[0.56, 0.05, 0.05]} r={0.02} m={plastic("#343a40")} p={[0, 1.02, -0.72]} />

      {/* the baby, sitting up */}
      <group position={[0, 0.66, 0.06]}>
        <RB s={[0.24, 0.22, 0.15]} r={0.03} m={plastic(onesie)} p={[0, 0.11, 0]} />
        {/* arms: the left waves, the right shakes a rattle */}
        <group position={[-0.15, 0.2, 0]} rotation={[-2.3 + wave * 0.25, 0, -0.35]}>
          <RB s={[0.07, 0.16, 0.07]} r={0.025} m={plastic(onesie)} p={[0, -0.05, 0]} />
          <RB s={[0.072, 0.05, 0.072]} r={0.025} m={plastic(skin)} p={[0, -0.14, 0]} />
        </group>
        <group position={[0.15, 0.2, 0]} rotation={[-1.2, 0, 0.3 + Math.sin(t * 9) * 0.25]}>
          <RB s={[0.07, 0.16, 0.07]} r={0.025} m={plastic(onesie)} p={[0, -0.05, 0]} />
          <RB s={[0.072, 0.05, 0.072]} r={0.025} m={plastic(skin)} p={[0, -0.14, 0]} />
          <RB s={[0.018, 0.1, 0.018]} r={0.008} m={plastic("#ffd43b")} p={[0, -0.2, 0]} />
          <mesh position={[0, -0.27, 0]} material={plastic("#ff6b6b")}>
            <sphereGeometry args={[0.045, 14, 10]} />
          </mesh>
        </group>
        {/* head: same rounded-cylinder shape as the R6 head, baby-sized */}
        <group position={[0, 0.33, 0]} rotation={[Math.sin(t * 1.7) * 0.06, look, Math.sin(t * 1.3) * 0.08]}>
          <mesh material={plastic(skin)}>
            <cylinderGeometry args={[0.13, 0.13, 0.17, 32]} />
          </mesh>
          <mesh position={[0, 0.085, 0]} scale={[1, 0.35, 1]} material={plastic(skin)}>
            <sphereGeometry args={[0.13, 28, 12]} />
          </mesh>
          <mesh position={[0, -0.085, 0]} scale={[1, 0.25, 1]} material={plastic(skin)}>
            <sphereGeometry args={[0.13, 28, 12]} />
          </mesh>
          <mesh position={[0, -0.01, 0]}>
            <cylinderGeometry args={[0.1325, 0.1325, 0.17, 24, 1, true, -Math.PI / 3, (2 * Math.PI) / 3]} />
            <meshBasicMaterial map={babyFaceTex()} transparent alphaTest={0.04} depthWrite={false} />
          </mesh>
          {/* one curl of hair */}
          <mesh position={[0.01, 0.118, 0.07]} rotation={[-1.25, 0, 0.6]} material={plastic("#8d5524")}>
            <torusGeometry args={[0.034, 0.012, 8, 18, Math.PI * 1.5]} />
          </mesh>
        </group>
        {/* blanket over the legs */}
        <RB s={[0.5, 0.07, 0.34]} r={0.03} m={plastic("#ffdeeb")} p={[0, 0.02, 0.17]} />
      </group>
      <Plane w={0.5} h={0.22} m={basic("ms_ctr2_baby", counterTex("1,000,000", "#5cf2ff"), { transparent: true, alphaTest: 0.02 })} p={[0, 0.5, 0.44]} />
    </group>
  );
};

/** chevrons for the moving walkways; the texture offset scrolls with t */
function walkwayTex(): THREE.Texture {
  const tex = canvasTex("ms_walkway", 128, 256, (g) => {
    g.fillStyle = "#3f4756";
    g.fillRect(0, 0, 128, 256);
    g.strokeStyle = "#f2c94c";
    g.lineWidth = 10;
    for (const y of [40, 168]) {
      g.beginPath();
      g.moveTo(22, y + 40);
      g.lineTo(64, y);
      g.lineTo(106, y + 40);
      g.stroke();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  return tex;
}

// ---------------------------------------------------------------- characters
const THEO: ToonOutfit = { skin: "#e8b48c", torso: "#2f9e44", pants: "#1c3d6e", hair: "#3b2415", trim: "#d3f9d8", shoes: "#f8f9fa" };
const THEO_S = 0.76;
const GRAN: ToonOutfit = { skin: "#eac086", torso: "#9775fa", pants: "#5f3dc4", hair: "#e9ecef", trim: "#e5dbff", jacketOver: "#f3f0ff", hairStyle: "bun", shoes: "#6b4423" };
const GRAN_S = 0.88;

const Counter: React.FC<{ n: number | string; dim?: boolean }> = ({ n, dim }) => {
  const text = typeof n === "number" ? fmt(n) : n;
  const color = dim ? "#6b7280" : typeof n === "number" ? ctrColor(n) : "#5cf2ff";
  return <Plane w={0.42} h={0.184} m={basic(`ms_ctr2_${text}_${color}`, counterTex(text, color), { transparent: true, alphaTest: 0.02 })} p={[0, R6_CHEST_Y + 0.02, R6_CHEST_Z + 0.012]} />;
};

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
  /** open mouth without speech; otherwise a startled face keeps the mouth shut (thoughts) */
  gasp?: boolean;
  count?: number | string;
  dimCount?: boolean;
  idle?: number;
  children?: React.ReactNode;
}> = ({ c, p, rotY = 0, s = 0.92, face = "relief", t, talk = 0, walk = 0, phase = 7, sweat = false, armL, armR, head, tiltX = 0, legL, legR, gasp, count, dimCount, idle = 1, children }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <group rotation={[tiltX, 0, 0]} scale={[s, s, s]}>
      <RobloxR6 {...c} idle={idle} seed={p[0] * 3.1 + p[2] * 1.7} face={!gasp && (face === "shocked" || face === "terrified") ? "wide-shut" : face} walkPhase={t * phase} walkAmp={walk} sweat={sweat} armLRot={armL} armRRot={armR} legLRot={legL} legRRot={legR} headRot={head} talk={talk} t={t} chest={count !== undefined ? <Counter n={count} dim={dimCount} /> : null} />
      {children}
    </group>
  </group>
);

const Pigeon: React.FC<{ p: V3; rotY?: number; t: number; peck?: boolean }> = ({ p, rotY = 0, t, peck }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <mesh scale={[0.11, 0.09, 0.16]} material={plastic("#8e96a3")}>
      <sphereGeometry args={[1, 14, 10]} />
    </mesh>
    <group position={[0, 0.08 + (peck ? Math.max(0, Math.sin(t * 5)) * -0.04 : 0), 0.11]}>
      <mesh scale={0.06} material={plastic("#6c7480")}>
        <sphereGeometry args={[1, 12, 10]} />
      </mesh>
      <mesh position={[0, -0.01, 0.065]} rotation={[Math.PI / 2, 0, 0]} material={plastic("#f59f00")}>
        <coneGeometry args={[0.016, 0.05, 8]} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.035, 0.015, 0.04]} scale={0.012} material={plastic("#111111")}>
          <sphereGeometry args={[1, 6, 6]} />
        </mesh>
      ))}
    </group>
    <RB s={[0.12, 0.02, 0.12]} r={0.008} m={plastic("#5f6670")} p={[0, 0.02, -0.17]} rot={[0.4, 0, 0]} />
  </group>
);

const Flowers: React.FC<{ p: V3; seed: number; n?: number; r?: number }> = ({ p, seed, n = 9, r = 0.5 }) => {
  const rnd = mulberry32(seed);
  const cols = ["#ff6b6b", "#ffd43b", "#f783ac", "#ffffff", "#ff922b", "#cc5de8"];
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const a = rnd() * Math.PI * 2;
        const d = r * (0.3 + rnd() * 0.7);
        const h = 0.18 + rnd() * 0.16;
        return (
          <group key={i} position={[Math.cos(a) * d, 0, Math.sin(a) * d]}>
            <RB s={[0.025, h, 0.025]} r={0.005} m={plastic("#2f9e44")} p={[0, h / 2, 0]} />
            <mesh position={[0, h + 0.03, 0]} scale={0.055} material={plastic(cols[Math.floor(rnd() * cols.length)])}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- house with porch (faces +z by default)
const House: React.FC<{ p: V3; rotY?: number; wall: string; roof: string; door: string; seed: number; name?: string; lit?: boolean }> = ({ p, rotY = 0, wall, roof, door, seed, name, lit }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RB s={[7, 4.6, 5]} r={0.05} m={plastic(wall)} p={[0, 2.3, -2.5]} />
    <RB s={[7.6, 0.4, 5.8]} r={0.05} m={plastic(roof)} p={[0, 4.75, -2.5]} />
    <RB s={[7.4, 1.4, 4.0]} r={0.05} m={plastic(roof)} p={[0, 5.5, -2.5]} />
    <Plane w={6.4} h={2.2} m={basic(`ms_hwin_${seed}`, windowsTex(`h${seed}`, 4, 1, seed, wall, lit))} p={[0, 3.3, 0.02]} />
    <RB s={[1.1, 2.1, 0.08]} r={0.02} m={plastic(door)} p={[0, 1.4, 0.04]} />
    <mesh position={[0.38, 1.35, 0.1]} scale={0.05} material={plastic("#ffd43b")}>
      <sphereGeometry args={[1, 8, 8]} />
    </mesh>
    {/* porch: deck, two steps, posts, railing, lamp */}
    <RB s={[4.2, 0.36, 1.8]} r={0.03} m={plastic("#b08968")} p={[0, 0.18, 0.9]} />
    <RB s={[1.4, 0.18, 0.4]} r={0.02} m={plastic("#9c7a58")} p={[0, 0.09, 2.0]} />
    {[-1.95, 1.95].map((x) => (
      <RB key={x} s={[0.14, 2.6, 0.14]} r={0.02} m={plastic("#f8f9fa")} p={[x, 1.6, 1.7]} />
    ))}
    <RB s={[4.3, 0.18, 2.0]} r={0.03} m={plastic(roof)} p={[0, 2.95, 0.95]} />
    {[-1, 1].map((k) => (
      <group key={k}>
        <RB s={[1.3, 0.06, 0.06]} r={0.01} m={plastic("#f8f9fa")} p={[k * 1.3, 0.9, 1.75]} />
        {[0, 1, 2, 3].map((i) => (
          <RB key={i} s={[0.05, 0.5, 0.05]} r={0.01} m={plastic("#f8f9fa")} p={[k * (0.75 + i * 0.36), 0.62, 1.75]} />
        ))}
      </group>
    ))}
    <RB s={[0.2, 0.28, 0.2]} r={0.04} m={clay("#fff3c4", "#ffd480", 1.6, 0.3)} p={[-0.85, 2.3, 0.12]} />
    <RB s={[0.5, 0.45, 0.5]} r={0.06} m={plastic("#c2410c")} p={[1.5, 0.58, 0.5]} />
    <RB s={[0.6, 0.5, 0.6]} r={0.25} m={plastic("#2f9e44")} p={[1.5, 1.0, 0.5]} />
    <RB s={[0.5, 0.45, 0.5]} r={0.06} m={plastic("#c2410c")} p={[-1.5, 0.58, 0.5]} />
    <RB s={[0.6, 0.5, 0.6]} r={0.25} m={plastic("#e64980")} p={[-1.5, 1.0, 0.5]} />
    {name ? (
      <group position={[2.9, 0, 2.2]}>
        <RB s={[0.1, 1.1, 0.1]} r={0.01} m={plastic("#495057")} p={[0, 0.55, 0]} />
        <RB s={[0.34, 0.3, 0.55]} r={0.08} m={plastic("#1971c2")} p={[0, 1.2, 0]} />
        <Plane w={0.5} h={0.16} m={basic(`ms_mail_${name}`, signTex(`mail_${name}`, name, "#ffffff", "#1971c2", 300, 96, 64))} p={[0.18, 1.2, 0]} rot={[0, Math.PI / 2, 0]} />
      </group>
    ) : null}
  </group>
);

// ---------------------------------------------------------------- ENV: the lane (origin)
const STONES = [1.8, 0.9, 0, -0.9, -1.8];
const Lane: React.FC<{ t: number; glowStones: number; golden: boolean }> = ({ t, glowStones, golden }) => (
  <group>
    <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("grass", "#6aa84f", 20, 20)}>
      <planeGeometry args={[70, 70]} />
    </mesh>
    {/* the lane: x is the street, Theo on the +z sidewalk, Grandma on the -z one */}
    <RB s={[60, 0.04, 4.4]} r={0.01} m={surfMat("asphalt", "#59606e", 30, 3)} p={[0, 0.0, 0]} />
    <RB s={[60, 0.16, 1.6]} r={0.02} m={surfMat("concrete", "#b9b2a5", 40, 2)} p={[0, 0.08, 3.0]} />
    <RB s={[60, 0.16, 1.6]} r={0.02} m={surfMat("concrete", "#b9b2a5", 40, 2)} p={[0, 0.08, -3.0]} />
    {/* the five stepping stones: exactly five steps between them */}
    {STONES.map((z, i) => (
      <group key={z}>
        <RB s={[0.78, 0.05, 0.62]} r={0.06} m={clay(i < glowStones ? "#fff1b8" : "#d9d2c3", i < glowStones ? "#ffc94d" : "#000000", i < glowStones ? 1.4 : 0, 0.6)} p={[0, 0.045, z]} />
      </group>
    ))}
    {/* Grandma's house (-z side, faces +z) and Theo's house (+z side, faces -z) */}
    <House p={[0, 0.16, -6.4]} wall="#f1e3c8" roof="#a61e4d" door="#5c940d" seed={11} name="ROSE" lit={golden} />
    <House p={[1.0, 0.16, 6.6]} rotY={Math.PI} wall="#cfe8ff" roof="#364fc7" door="#e8590c" seed={12} lit={golden} />
    <House p={[-9.5, 0.16, -6.4]} wall="#ffe8cc" roof="#5f3dc4" door="#1971c2" seed={13} lit={golden} />
    <House p={[9.5, 0.16, -6.4]} wall="#d3f9d8" roof="#e8590c" door="#862e9c" seed={14} lit={golden} />
    <House p={[-8.5, 0.16, 6.6]} rotY={Math.PI} wall="#fff3bf" roof="#c92a2a" door="#2f9e44" seed={15} lit={golden} />
    <House p={[10.5, 0.16, 6.6]} rotY={Math.PI} wall="#ffdeeb" roof="#1864ab" door="#f08c00" seed={16} lit={golden} />
    {/* picket fences on Theo's side */}
    {[-1, 1].map((k) => (
      <group key={k}>
        {Array.from({ length: 10 }).map((_, i) => (
          <RB key={i} s={[0.12, 0.8, 0.06]} r={0.02} m={plastic("#f8f9fa")} p={[k * (2.6 + i * 0.4), 0.56, 3.9]} />
        ))}
        <RB s={[4.0, 0.08, 0.05]} r={0.01} m={plastic("#f8f9fa")} p={[k * 4.4, 0.7, 3.9]} />
      </group>
    ))}
    <Tree p={[4.6, 0.16, -3.9]} s={0.9} />
    <Tree p={[-12, 0.16, 3.9]} s={1.0} />
    <Tree p={[13, 0.16, -3.9]} s={1.1} />
    <Hydrant p={[3.3, 0.16, 2.5]} />
    <Bin p={[-3.2, 0.16, 2.6]} c="#1f5c3a" />
    <Car p={[7.5, 0, 1.2]} rotY={Math.PI / 2} body="#e03131" roof="#c92a2a" />
    <Car p={[-14, 0, -1.2]} rotY={-Math.PI / 2} body="#f8f9fa" roof="#dee2e6" />
    {/* street lamps */}
    {[-7, 7].map((x) => (
      <group key={x}>
        <RB s={[0.12, 3.6, 0.12]} r={0.02} m={plastic("#2b313d")} p={[x, 1.9, 2.45]} />
        <RB s={[0.36, 0.2, 0.36]} r={0.05} m={clay(golden ? "#fff2b8" : "#d1d5db", golden ? "#ffcb57" : "#000000", golden ? 2.2 : 0, 0.1)} p={[x, 3.75, 2.2]} />
        {golden ? <pointLight position={[x, 3.4, 2.0]} color="#ffcf6b" intensity={2.4} distance={8} /> : null}
      </group>
    ))}
    {/* the frozen couple: on their bench for forty years, flowers all around */}
    <group position={[-6, 0.16, -3.25]}>
      <Bench p={[0, 0, 0]} />
      <Person c={{ skin: "#eac086", torso: "#495057", pants: "#343a40", hair: "#dee2e6", trim: "#adb5bd", jacketOver: "#f1f3f5", shoes: "#3b2a1d" }} p={[-0.5, -0.06, 0.02]} s={0.8} t={0} face="relief" legL={[-1.5, 0, 0]} legR={[-1.5, 0, 0]} armL={[-0.45, 0, -0.05]} armR={[-0.45, 0, 0.02]} count={0} dimCount />
      <Person c={{ skin: "#f1c7a1", torso: "#e64980", pants: "#862e9c", hair: "#f1f3f5", trim: "#ffdeeb", hairStyle: "bun", shoes: "#3b2a1d" }} p={[0.5, -0.06, 0.02]} s={0.78} t={0} face="relief" legL={[-1.5, 0, 0]} legR={[-1.5, 0, 0]} armL={[-0.45, 0, -0.02]} armR={[-0.45, 0, 0.05]} count={0} dimCount />
      <Pigeon p={[0.95, 0.92, -0.2]} rotY={-0.6} t={t} peck />
      <Flowers p={[0, 0, 0.75]} seed={7} n={16} r={0.85} />
      <Flowers p={[-1.1, 0, 0.2]} seed={9} n={6} r={0.3} />
      <Flowers p={[1.1, 0, 0.2]} seed={13} n={6} r={0.3} />
      <group position={[1.35, 0, 0.55]}>
        <RB s={[0.08, 0.8, 0.08]} r={0.01} m={plastic("#5c3d2e")} p={[0, 0.4, 0]} />
        <Plane w={0.86} h={0.34} m={basic("ms_plaque", signTex("plaque", "STAYED · 1984", "#2b2118", "#ffe8a3", 512, 200, 58))} p={[0, 0.88, 0.05]} />
      </group>
    </group>
  </group>
);

// ---------------------------------------------------------------- ENV: main street (x 80)
const MX = 80;
const WALKERS: { z0: number; c: ToonOutfit; n: number; face: Lv2Face; arm?: V3 }[] = [
  { z0: 0, c: { skin: "#8d5524", torso: "#f783ac", pants: "#343a40", hair: "#111111", shoes: "#f8f9fa" }, n: 412880, face: "relief" },
  { z0: 7, c: { skin: "#f1c7a1", torso: "#5c7cfa", pants: "#212529", hair: "#c9a227", jacketOver: "#e7f5ff", shoes: "#5b3a24" }, n: 88104, face: "nervous", arm: [-1.1, 0, 0.3] },
  { z0: 14, c: { skin: "#c68642", torso: "#ff922b", pants: "#1f2937", hair: "#2a1a10", shoes: "#f8f9fa" }, n: 651322, face: "relief" },
  { z0: 21, c: { skin: "#eac086", torso: "#20c997", pants: "#495057", hair: "#6b4423", hairStyle: "long", shoes: "#f8f9fa" }, n: 230517, face: "relief" },
];
const walkerZ = (z0: number, t: number) => -18 + ((z0 + t * 1.15 + 100) % 28);

const MainStreet: React.FC<{ t: number; chairZ: number }> = ({ t, chairZ }) => {
  const wtex = walkwayTex();
  wtex.offset.y = -t * 0.55;
  return (
    <group position={[MX, 0, 0]}>
      <mesh position={[0, -0.01, -4]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("asphalt", "#3d4452", 12, 30)}>
        <planeGeometry args={[40, 60]} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => (
        <RB key={i} s={[0.16, 0.015, 1.4]} r={0.004} m={plastic("#e0c341")} p={[0, 0.01, 16 - i * 3.6]} />
      ))}
      <RB s={[4.0, 0.14, 50]} r={0.02} m={surfMat("concrete", "#b4ada2", 4, 50)} p={[6.0, 0.07, -4]} />
      <RB s={[3.2, 0.14, 50]} r={0.02} m={surfMat("concrete", "#b4ada2", 3, 50)} p={[-6.4, 0.07, -4]} />
      {/* the moving walkway: nobody walks if a machine can do it */}
      <mesh position={[6.6, 0.16, -4]} rotation={[-Math.PI / 2, 0, 0]} material={basic("ms_walkway_m", wtex)}>
        <planeGeometry args={[1.6, 50]} />
      </mesh>
      {[5.75, 7.45].map((x) => (
        <RB key={x} s={[0.1, 0.95, 50]} r={0.03} m={plastic("#ced4da")} p={[x, 0.55, -4]} />
      ))}
      {[5.75, 7.45].map((x) => (
        <RB key={`h${x}`} s={[0.14, 0.08, 50]} r={0.03} m={plastic("#212529")} p={[x, 1.04, -4]} />
      ))}
      {/* shops */}
      {[
        [8.4, 6, "#f4a261", "SHOE REPAIR", "#7f1d1d", "#fde68a", 1],
        [8.4, -1, "#e9c46a", "STEP BANK", "#0b3d91", "#ffffff", 2],
        [8.4, -8, "#bde0fe", "CAFE", "#3f1d0b", "#fde68a", 3],
        [8.4, -15, "#ffc8dd", "TOYS", "#7048e8", "#ffffff", 4],
        [-8.4, 3, "#cdb4db", "PHARMACY", "#ffffff", "#2b8a3e", 5],
        [-8.4, -5, "#a8dadc", "BOOKS", "#1d3557", "#f1faee", 6],
        [-8.4, -13, "#ffd6a5", "BAKERY", "#7c2d12", "#fde68a", 7],
      ].map(([x, zc, col, name, bg, fg, seed]) => {
        const side = (x as number) > 0 ? -1 : 1;
        return (
          <group key={name as string}>
            <RB s={[5, 8, 6.6]} r={0.04} m={plastic(col as string)} p={[(x as number) - side * 2.5, 4, zc as number]} />
            <Plane w={6.0} h={4.4} m={basic(`ms_shopwin_${seed}`, windowsTex(`shop${seed}`, 3, 2, seed as number, col as string))} p={[(x as number) + side * 0.02, 5.6, zc as number]} rot={[0, (side * Math.PI) / 2, 0]} />
            <RB s={[0.1, 2.1, 3.4]} r={0.02} m={clay("#d7ecfa", "#a5d8ff", 0.35, 0.2)} p={[(x as number) + side * 0.05, 1.3, (zc as number) - 0.8]} />
            <Plane w={3.6} h={0.95} m={basic(`ms_shop_${name}`, signTex(name as string, name as string, bg as string, fg as string, 640, 160, (name as string).length > 8 ? 62 : 76))} p={[(x as number) + side * 0.08, 2.9, (zc as number) - 0.4]} rot={[0, (side * Math.PI) / 2, 0]} />
          </group>
        );
      })}
      <Tree p={[-5.6, 0.14, 7.5]} s={0.9} />
      <Tree p={[-5.6, 0.14, -9]} s={0.9} />
      <Car p={[-3.0, 0, -6]} body="#1d4ed8" roof="#1e40af" />
      <Car p={[3.2, 0, -16]} rotY={Math.PI} body="#f59f00" roof="#e67700" taxi />
      <Hydrant p={[-5.2, 0.14, 7.0]} />
      <Bin p={[4.4, 0.14, 2.4]} c="#334155" />
      {/* people standing still on the walkway, gliding */}
      {WALKERS.map((w, i) => (
        <Person key={i} c={w.c} p={[6.6, 0.18, walkerZ(w.z0, t)]} s={0.9} t={t} face={w.face} armR={w.arm} count={w.n} />
      ))}
      {/* mom + stroller on the walkway, gliding too */}
      <group position={[6.6, 0.18, walkerZ(3.5, t)]}>
        <Person c={{ skin: "#f1c7a1", torso: "#fab005", pants: "#364fc7", hair: "#6b4423", hairStyle: "long", shoes: "#f8f9fa" }} p={[0, 0, -0.75]} s={0.9} t={t} face="relief" armL={[-0.95, 0, 0.15]} armR={[-0.95, 0, -0.15]} count={503119} />
        <BabyPram t={t} />
      </group>
      {/* the one funny guy: rides an office chair pulled by his dog (dogs don't count) */}
      <group position={[2.2, 0, chairZ]}>
        <group position={[0, 0, 0]}>
          {Array.from({ length: 5 }).map((_, i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <group key={i}>
                <RB s={[0.06, 0.05, 0.38]} r={0.01} m={plastic("#212529")} p={[Math.sin(a) * 0.18, 0.1, Math.cos(a) * 0.18]} rot={[0, a, 0]} />
                <mesh position={[Math.sin(a) * 0.36, 0.05, Math.cos(a) * 0.36]} scale={0.05} material={plastic("#111111")}>
                  <sphereGeometry args={[1, 8, 6]} />
                </mesh>
              </group>
            );
          })}
          <RB s={[0.07, 0.4, 0.07]} r={0.01} m={plastic("#868e96")} p={[0, 0.3, 0]} />
          <RB s={[0.6, 0.1, 0.6]} r={0.04} m={plastic("#343a40")} p={[0, 0.52, 0]} />
          <RB s={[0.6, 0.7, 0.1]} r={0.05} m={plastic("#343a40")} p={[0, 0.92, -0.3]} />
          <Person c={{ skin: "#c68642", torso: "#e9ecef", pants: "#495057", hair: "#212529", trim: "#1971c2", jacketOver: "#1971c2", shoes: "#212529" }} p={[0, -0.05, -0.02]} s={0.82} t={t} face="relief" legL={[-1.45, 0, 0]} legR={[-1.45, 0, 0]} armR={[-1.25, 0, -0.1]} armL={[-0.2, 0, 0.1]} count={760045} />
          {/* leash */}
          <RB s={[0.02, 0.02, 1.15]} r={0.005} m={plastic("#e03131")} p={[0.06, 0.58, 0.95]} rot={[0.28, 0, 0]} />
        </group>
        <group position={[0.05, 0, 1.6]}>
          <RB s={[0.3, 0.28, 0.62]} r={0.1} m={plastic("#b5651d")} p={[0, 0.42, 0]} />
          <RB s={[0.26, 0.26, 0.3]} r={0.1} m={plastic("#b5651d")} p={[0, 0.62, 0.36]} />
          <RB s={[0.16, 0.12, 0.14]} r={0.05} m={plastic("#d9a066")} p={[0, 0.56, 0.54]} />
          {[-1, 1].map((k) => (
            <RB key={k} s={[0.06, 0.14, 0.1]} r={0.03} m={plastic("#7a3e10")} p={[k * 0.12, 0.74, 0.32]} />
          ))}
          <RB s={[0.05, 0.05, 0.25]} r={0.02} m={plastic("#b5651d")} p={[0, 0.55, -0.4]} rot={[0.8 + Math.sin(t * 14) * 0.3, Math.sin(t * 14) * 0.5, 0]} />
          {[
            [-0.1, 0.22],
            [0.1, 0.22],
            [-0.1, -0.22],
            [0.1, -0.22],
          ].map(([x, z], i) => (
            <RB key={i} s={[0.07, 0.3, 0.07]} r={0.02} m={plastic("#7a3e10")} p={[x, 0.15, z]} rot={[Math.sin(t * 16 + i * 1.6) * 0.5, 0, 0]} />
          ))}
        </group>
      </group>
      {/* the frozen man: mid-stride, pigeon on his head, people step around him */}
      <group position={[-6.4, 0.14, -2]}>
        <Person c={{ skin: "#eac086", torso: "#868e96", pants: "#495057", hair: "#495057", trim: "#adb5bd", jacketOver: "#dee2e6", shoes: "#343a40" }} p={[0, 0, 0]} rotY={0.35} s={0.92} t={0} face="nervous" legL={[-0.5, 0, 0]} legR={[0.4, 0, 0]} armL={[0.45, 0, -0.05]} armR={[-0.5, 0, 0.05]} count={0} dimCount />
        <Pigeon p={[0.05, 1.84, 0.05]} rotY={0.9} t={t} />
        <Flowers p={[0.2, 0, 0.6]} seed={21} n={5} r={0.25} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- ENV: park path (flashback, x -80)
const FX = -80;
const ParkPath: React.FC<{ t: number; rain: boolean }> = ({ t, rain }) => (
  <group position={[FX, 0, 0]}>
    <mesh position={[0, -0.01, -6]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("grass", rain ? "#3f6b34" : "#6aa84f", 18, 18)}>
      <planeGeometry args={[40, 40]} />
    </mesh>
    <RB s={[2.0, 0.05, 34]} r={0.02} m={surfMat("path", rain ? "#7a7366" : "#c9b58f", 2, 34)} p={[0, 0.02, -6]} />
    {Array.from({ length: 22 }).map((_, i) => (
      <RB key={i} s={[0.1, 0.9, 0.1]} r={0.02} m={plastic("#8d6e63")} p={[-2.0, 0.45, 8 - i * 1.4]} />
    ))}
    <RB s={[0.06, 0.06, 30]} r={0.01} m={plastic("#8d6e63")} p={[-2.0, 0.8, -6]} />
    {[-4, -10, -16].map((z, i) => (
      <Tree key={z} p={[i % 2 ? 2.8 : -3.4, 0, z]} s={1.1} />
    ))}
    <Tree p={[3.2, 0, -1.5]} s={0.95} />
    {[-2, -12].map((z) => (
      <group key={z}>
        <RB s={[0.12, 3.4, 0.12]} r={0.02} m={plastic("#2b313d")} p={[1.4, 1.7, z]} />
        <RB s={[0.34, 0.2, 0.34]} r={0.05} m={clay(rain ? "#fff2b8" : "#d1d5db", rain ? "#ffcb57" : "#000000", rain ? 2.4 : 0, 0.1)} p={[1.4, 3.45, z]} />
        {rain ? <pointLight position={[1.2, 3.0, z + 0.4]} color="#ffcf6b" intensity={3} distance={8} /> : null}
      </group>
    ))}
    <Bench p={[2.2, 0, -6.5]} rotY={-Math.PI / 2} />
    <group position={[-1.6, 0, -8.5]}>
      <RB s={[0.1, 1.8, 0.1]} r={0.01} m={plastic("#5c3d2e")} p={[0, 0.9, 0]} />
      <Plane w={1.6} h={0.4} m={basic("ms_parksign", signTex("park", "GRANDMA'S  ›", "#2b8a3e", "#ffffff", 600, 150, 64))} p={[0.4, 1.6, 0.06]} />
    </group>
    <House p={[0.5, 0, -20]} wall="#f1e3c8" roof="#a61e4d" door="#5c940d" seed={31} lit={rain} />
    {rain ? <Rain center={v(FX, 0, 0)} t={t} size={[10, 7, 12]} opacity={0.5} /> : null}
  </group>
);

const Umbrella: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <RB s={[0.03, 1.0, 0.03]} r={0.01} m={plastic("#343a40")} p={[0, -0.5, 0]} />
    <mesh position={[0, 0.12, 0]} material={plastic("#e03131")}>
      <coneGeometry args={[0.75, 0.32, 10, 1, true]} />
    </mesh>
  </group>
);

// ---------------------------------------------------------------- the five steps (shared clock: beats[0] = start of the walk)
const TZ = 2.7;
const GZ = -2.7;
const STEP = 0.9;
const STEP_DUR = 0.55;
const THEO_STEPS = [0, 1.4, 2.8];
const GRAN_STEPS = [0.7, 2.1];
const HUG_AT = 3.35;
const sp = (tw: number, at: number) => interpolate(tw, [at, at + STEP_DUR], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
const stepsState = (tw: number) => {
  const theoDone = THEO_STEPS.reduce((a, at) => a + sp(tw, at), 0);
  const granDone = GRAN_STEPS.reduce((a, at) => a + sp(tw, at), 0);
  const theoLanded = THEO_STEPS.filter((at) => tw >= at + STEP_DUR * 0.85).length;
  const granLanded = GRAN_STEPS.filter((at) => tw >= at + STEP_DUR * 0.85).length;
  const moving = (list: number[]) => list.reduce((a, at) => a + Math.sin(Math.PI * sp(tw, at)), 0);
  return { theoZ: TZ - STEP * theoDone, granZ: GZ + STEP * granDone, theoN: 3 - theoLanded, granN: 2 - granLanded, theoMove: moving(THEO_STEPS), granMove: moving(GRAN_STEPS) };
};

// ---------------------------------------------------------------- cameras
function getCam(shot: MillionShot, p: number, s: Record<string, number>): Cam {
  const e = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "ms-hook":
      return lerpCam([v(MX + 4.5, 1.75, 9.0), v(MX + 6.4, 1.5, -6), 50], [v(MX + 4.6, 1.7, 8.2), v(MX + 6.4, 1.45, -6), 48], e);
    case "ms-baby":
      return { pos: v(MX + 5.9, 1.05, s.babyZ + 1.75), look: v(MX + 6.6, 0.78, s.babyZ + 0.15), fov: 42 };
    case "ms-walkway":
      return lerpCam([v(MX + 5.05, 1.35, 6.2), v(MX + 6.6, 1.05, -2), 50], [v(MX + 5.1, 1.35, 5.4), v(MX + 6.6, 1.05, -2.5), 48], e);
    case "ms-chair":
      return { pos: v(MX + 0.2, 1.3, s.chairZ + 4.2), look: v(MX + 2.2, 0.75, s.chairZ + 0.4), fov: 50 };
    case "ms-statue":
      return lerpCam([v(MX - 3.4, 1.6, 4.6), v(MX - 6.4, 1.3, -2), 48], [v(MX - 3.7, 1.55, 3.9), v(MX - 6.4, 1.35, -2), 46], e);
    case "ms-statue-close":
      return lerpCam([v(MX - 5.75, 1.95, -0.7), v(MX - 6.35, 2.0, -2), 40], [v(MX - 5.8, 1.6, -0.75), v(MX - 6.35, 1.2, -2), 40], e);
    case "ms-theo-chest":
      return lerpCam([v(0.32, 1.25, 1.55), v(0, 1.05, TZ), 40], [v(0.22, 1.02, 1.85), v(0, 0.86, TZ), 40], Easing.inOut(Easing.cubic)(interpolate(p, [0.25, 0.75], [0, 1], clamp)));
    case "ms-grandma":
      return lerpCam([v(0.75, 1.3, 0.4), v(0, 1.2, GZ), 34], [v(0.65, 1.28, -0.2), v(0, 1.18, GZ), 32], e);
    case "ms-top":
      return lerpCam([v(0.2, 8.2, 1.6), v(0, 0, -0.1), 54], [v(0.2, 7.6, 1.45), v(0, 0, -0.1), 54], e);
    case "ms-fb-day":
    case "ms-fb-rain":
      return lerpCam([v(FX + 1.3, 1.15, 2.6), v(FX, 0.8, -4), 42], [v(FX + 1.2, 1.1, 2.1), v(FX, 0.8, -4), 41], e);
    case "ms-theo-call":
    case "ms-count-theo":
      return lerpCam([v(-0.55, 1.05, 0.95), v(0, 0.95, TZ), 42], [v(-0.5, 1.05, 1.08), v(0, 0.97, TZ), 40], e);
    case "ms-grandma-reply":
    case "ms-count-grandma":
      return lerpCam([v(0.55, 1.25, -0.7), v(0, 1.15, GZ), 40], [v(0.5, 1.25, -0.85), v(0, 1.17, GZ), 38], e);
    case "ms-fear":
      return lerpCam([v(0.4, 1.22, 1.45), v(0, 1.2, TZ), 38], [v(0.35, 1.22, 1.6), v(0, 1.2, TZ), 36], e);
    case "ms-point":
      return lerpCam([v(4.2, 1.45, 0.6), v(-3.2, 1.0, -3.4), 46], [v(4.0, 1.45, 0.4), v(-3.2, 1.0, -3.4), 45], e);
    case "ms-bench":
      return lerpCam([v(-5.0, 1.35, 0.2), v(-5.9, 0.85, -3.2), 46], [v(-5.1, 1.3, -0.2), v(-5.9, 0.85, -3.2), 44], e);
    case "ms-walk":
      return lerpCam([v(1.9, 6.2, 5.4), v(0, 0.4, -0.5), 50], [v(1.8, 5.9, 5.0), v(0, 0.4, -0.5), 50], e);
    case "ms-hug":
      return lerpCam([v(2.4, 1.3, 0.1), v(0, 1.08, -0.45), 44], [v(2.2, 1.28, -0.05), v(0, 1.1, -0.45), 42], e);
    case "ms-frozen-end":
      return lerpCam([v(1.6, 1.4, 1.9), v(-0.1, 1.05, -0.45), 44], [v(1.4, 1.35, 1.6), v(-0.1, 1.08, -0.45), 42], e);
    case "ms-frozen":
      return lerpCam([v(3.6, 2.3, 4.6), v(-0.4, 0.9, -0.6), 50], [v(3.2, 2.1, 4.0), v(-0.4, 0.9, -0.6), 48], e);
  }
}

// ---------------------------------------------------------------- main
export const MillionScene3D: React.FC<{
  shot: MillionShot;
  durationInFrames?: number;
  faces?: Record<string, string>;
  talk?: TalkWindow[];
  beats?: number[];
}> = ({ shot, durationInFrames = 90, talk, beats }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], clamp);
  const b = (i: number, def: number) => (beats && beats[i] !== undefined ? beats[i] : def);
  const ramp = (at: number, dur = 0.5) => interpolate(t, [at, at + dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const theoTalk = talkAmp(talk, "theo", t);
  const granTalk = talkAmp(talk, "grandma", t);

  const env = shot.startsWith("ms-fb") ? "park" : ["ms-hook", "ms-baby", "ms-walkway", "ms-chair", "ms-statue", "ms-statue-close"].includes(shot) ? "main" : "lane";
  const golden = shot === "ms-frozen" || shot === "ms-frozen-end";
  const rain = shot === "ms-fb-rain";

  // the walk: everything from ms-count-theo on shares one clock (beats[0] = when the first step starts)
  const walkShots = ["ms-walk", "ms-hug", "ms-frozen", "ms-frozen-end"];
  const tw = walkShots.includes(shot) ? t - b(0, 0.4) : -99;
  const st = stepsState(tw);
  const hug = walkShots.includes(shot) ? interpolate(tw, [HUG_AT, HUG_AT + 0.5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;

  const chairZ = -10 + t * 2.4;
  const babyZ = walkerZ(3.5, t);
  const cam = getCam(shot, p, { chairZ, babyZ });

  const bg = env === "park" ? (rain ? "#5b6b85" : "#bfe3ff") : golden ? "#f4a261" : "#a5d8ff";
  const fog: [number, number] = env === "park" ? (rain ? [6, 30] : [25, 70]) : golden ? [14, 55] : [30, 90];

  // Theo / Grandma on the lane
  const theoFace: Lv2Face = shot === "ms-fear" ? "terrified" : shot === "ms-theo-call" ? "nervous" : walkShots.includes(shot) ? "relief" : "nervous";
  const granFace: Lv2Face = "relief";
  const pointK = shot === "ms-point" ? ramp(b(0, 0.6), 0.6) : 0;
  const theoArm = hug > 0 ? ([-1.15 * hug, 0, 0.62 * hug] as V3) : undefined;
  const theoArmR = hug > 0 ? ([-1.15 * hug, 0, -0.62 * hug] as V3) : undefined;
  const granArmL = hug > 0 ? ([-0.95 * hug, 0, 0.6 * hug] as V3) : pointK > 0 ? ([-0.35 * pointK, 0, -1.3 * pointK] as V3) : undefined;
  const granArmR = hug > 0 ? ([-0.95 * hug, 0, -0.6 * hug] as V3) : undefined;
  const glowStones = shot === "ms-top" ? Math.min(5, Math.floor(interpolate(t, [b(0, 0.5), b(0, 0.5) + 1.6], [0, 5.99], clamp))) : 0;
  const frozenTint = golden;

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: bg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={rain ? 0.5 : golden ? 0.55 : 0.7} color={rain ? "#b8c6e6" : golden ? "#ffd2a1" : "#fff4e0"} />
      <hemisphereLight args={[rain ? "#7d8fb3" : golden ? "#ffb36b" : "#cfe8ff", rain ? "#2c3440" : "#8a7356", rain ? 0.55 : 0.8]} />
      <directionalLight position={golden ? [-30, 7, 18] : [-12, 24, 14]} intensity={rain ? 0.45 : golden ? 1.3 : 1.2} color={golden ? "#ff9a4a" : "#fff0d0"} />
      <directionalLight position={[14, 12, 20]} intensity={0.35} color="#dbeafe" />
      <fog attach="fog" args={[bg, fog[0], fog[1]]} />

      {env === "main" ? <MainStreet t={t} chairZ={chairZ} /> : null}

      {env === "park" ? (
        <>
          <ParkPath t={t} rain={rain} />
          {rain ? (
            <>
              {/* she walks him back home: her counter drains */}
              <Person c={GRAN} p={[FX + 0.35, 0.05, -6.2 + t * 0.95]} s={GRAN_S} t={t} walk={0.55} phase={6} face="relief" armL={[-0.25, 0, 0.35]} count={9412 - Math.floor(t * 23)}>
                <Umbrella p={[0.45, 2.55, 0.1]} />
              </Person>
              <Person c={THEO} p={[FX - 0.45, 0.05, -6.1 + t * 0.95]} s={0.58} t={t} walk={0.6} phase={7} face="relief" armR={[-0.3, 0, -0.4]} count={118203 - Math.floor(t * 31)} />
              <pointLight position={[FX + 0.8, 2.0, -3 + t * 0.95]} color="#ffd9a0" intensity={2.2} distance={5} />
            </>
          ) : (
            /* little Theo, every day, to her house */
            <Person c={{ ...THEO, torso: "#fab005", trim: "#fff3bf" }} p={[FX + 0.1, 0.05, -6.5 + t * 1.05]} s={0.58} t={t} walk={0.7} phase={8} face="relief" count={731204 - Math.floor(t * 41)}>
              <RB s={[0.42, 0.5, 0.2]} r={0.06} m={plastic("#e03131")} p={[0, 1.12, -0.26]} />
            </Person>
          )}
        </>
      ) : null}

      {env === "lane" ? (
        <>
          <Lane t={t} glowStones={glowStones} golden={golden} />
          <Person
            c={THEO}
            p={[0, 0.16 - (st.theoZ < 2.25 && st.theoZ > -2.25 ? 0.12 : 0), st.theoZ]}
            rotY={Math.PI}
            s={THEO_S}
            t={t}
            face={theoFace}
            talk={theoTalk}
            walk={Math.min(1, st.theoMove) * 0.9}
            phase={5.7}
            sweat={shot === "ms-fear" || shot === "ms-theo-call"}
            armL={theoArm ?? (shot === "ms-fear" ? [-0.25 + Math.sin(t * 30) * 0.03, 0, 0.12] : undefined)}
            armR={theoArmR ?? (shot === "ms-theo-call" ? [-0.6, 0, -0.1] : undefined)}
            head={shot === "ms-fear" ? [0.35, 0, 0] : shot === "ms-theo-call" || shot === "ms-count-theo" ? [-0.08, 0, 0] : hug > 0 ? [-0.18 * hug, 0, 0] : undefined}
            count={st.theoN}
            idle={1 - hug}
            tiltX={0.1 * hug}
          />
          <Person
            c={GRAN}
            p={[0, 0.16 - (st.granZ < 2.25 && st.granZ > -2.25 ? 0.12 : 0), st.granZ]}
            s={GRAN_S}
            t={t}
            face={granFace}
            talk={granTalk}
            walk={Math.min(1, st.granMove) * 0.75}
            phase={5.7}
            armL={granArmL}
            armR={granArmR}
            head={hug > 0 ? [0.32 * hug, 0, 0] : pointK > 0 ? [0, -0.5 * pointK, 0] : [0.05, 0, 0]}
            count={st.granN}
            idle={1 - hug}
            tiltX={0.07 * hug}
          />
          {frozenTint ? (() => { const pt = tw - 4.4; return (
            <>
              {/* a passer-by stops and leaves a flower at their feet */}
              <Person c={{ skin: "#c68642", torso: "#4dabf7", pants: "#343a40", hair: "#2a1a10", hairStyle: "long", shoes: "#f8f9fa" }} p={[-4.6 + Math.min(Math.max(pt, 0), 2.4) * 1.1, 0.16, 2.9]} rotY={pt < 2.4 ? Math.PI / 2 : Math.PI * 0.85} s={0.88} t={t} walk={pt < 2.4 ? 0.6 : 0} phase={6} face="relief" tiltX={pt > 2.4 ? Math.min(0.35, (pt - 2.4) * 0.6) : 0} count={402771} />
              {pt > 3.2 ? <Flowers p={[0.35, 0.05, 0.55]} seed={44} n={4} r={0.12} /> : null}
              <Pigeon p={[0.55, 0.06, -0.25]} rotY={-1.2} t={t} peck />
              <pointLight position={[1.2, 1.9, 0.6]} color="#ffcf8a" intensity={2.2} distance={5} />
            </>
          ); })() : null}
          {shot === "ms-theo-chest" || shot === "ms-fear" || shot === "ms-theo-call" || shot === "ms-count-theo" ? <pointLight position={[0.3, 1.5, 1.6]} color="#fff1d6" intensity={1.4} distance={3} /> : null}
          {shot === "ms-grandma" || shot === "ms-grandma-reply" || shot === "ms-count-grandma" ? <pointLight position={[0.3, 1.7, -1.3]} color="#fff1d6" intensity={1.4} distance={3} /> : null}
          {shot === "ms-bench" ? <pointLight position={[-5.6, 1.6, -2.0]} color="#fff1d6" intensity={1.6} distance={4} /> : null}
          {shot === "ms-hug" ? <pointLight position={[1.0, 1.6, 0.6]} color="#fff1d6" intensity={1.4} distance={4} /> : null}
        </>
      ) : null}
    </ThreeCanvas>
  );
};
