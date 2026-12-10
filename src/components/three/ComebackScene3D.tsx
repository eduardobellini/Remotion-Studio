import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, mulberry32 } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Plane, basic } from "./CidaScene3D";
import { Lv2Face, plastic, studsMat } from "./RobloxLurkerV2Scene3D";
import { Bench, Bin, Car, Hydrant, Tree } from "./RobloxLurkerV3Scene3D";
import { HeldPhone, PHONE_ARM_L, PHONE_ARM_R, ToonChar, ToonOutfit } from "./ToonChar";
import { DizzyStars, DustRing, RunDust, hop, shake, squash } from "./CartoonFx";

/**
 * "Everything Comes Back in 24 Hours" — Roblox-style (VIRAL_PLAYBOOK 10.10 / 10.12 / 10.13).
 * World rule: whatever you do to someone happens to you exactly 24 h later — good things too.
 * Max saves a man from a truck at 5:12, so tomorrow at 5:12 somebody has to pull HIM back. Open mystery: from what.
 * Locations: school yard (clock, single sprinkler) -> Monday pool flashback -> Monday living-room flashback ->
 * downtown (grocery, bank LED clock, crosswalk, traffic light, truck) -> the same corner tomorrow at dusk.
 */

export type ComebackShot =
  | "cb-school"
  | "cb-clock"
  | "cb-pool"
  | "cb-sprinkler"
  | "cb-soaked"
  | "cb-bench"
  | "cb-phone"
  | "cb-brother"
  | "cb-watch"
  | "cb-sorry"
  | "cb-groceries"
  | "cb-wallet"
  | "cb-chase"
  | "cb-give"
  | "cb-trip"
  | "cb-ground"
  | "cb-situp"
  | "cb-crosswalk"
  | "cb-truck"
  | "cb-pull"
  | "cb-claps"
  | "cb-math"
  | "cb-vision"
  | "cb-tomorrow"
  | "cb-empty";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- textures
function signTex(key: string, text: string, bg: string, fg: string, w = 512, h = 150, font = 76): THREE.Texture {
  return canvasTex(`cb_sign_${key}`, w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 7;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = fg;
    g.font = `900 ${font}px Arial Black, Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 4);
  });
}
function windowsTex(key: string, cols: number, rows: number, seed: number, wall: string): THREE.Texture {
  return canvasTex(`cb_win_${key}`, 512, 512, (g) => {
    const rnd = mulberry32(seed);
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 512);
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        g.fillStyle = "#e9eef5";
        g.fillRect(c * cw + cw * 0.15, r * rh + rh * 0.15, cw * 0.7, rh * 0.66);
        g.fillStyle = rnd() > 0.5 ? "#8fb8de" : "#a9c9e8";
        g.fillRect(c * cw + cw * 0.21, r * rh + rh * 0.21, cw * 0.58, rh * 0.54);
      }
  });
}
/** LED clock panel: big time + small caption */
function ledTex(top: string, big: string, color = "#ff3b30"): THREE.Texture {
  return canvasTex(`cb_led_${top}_${big}_${color}`, 512, 300, (g) => {
    g.fillStyle = "#07080b";
    g.fillRect(0, 0, 512, 300);
    g.strokeStyle = "#2b2f3a";
    g.lineWidth = 12;
    g.strokeRect(6, 6, 500, 288);
    g.fillStyle = color;
    g.shadowColor = color;
    g.shadowBlur = 26;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "900 54px 'Courier New', monospace";
    g.fillText(top, 256, 70);
    g.font = `900 ${Math.min(150, Math.floor(460 / (big.length * 0.6)))}px 'Courier New', monospace`;
    g.fillText(big, 256, 190);
  });
}
function analogTex(key: string, h: number, m: number, label?: string): THREE.Texture {
  return canvasTex(`cb_clock_${key}`, 512, 512, (g) => {
    g.fillStyle = "#1f2937";
    g.beginPath();
    g.arc(256, 256, 256, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f8fafc";
    g.beginPath();
    g.arc(256, 256, 230, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1f2937";
    g.font = "900 56px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillText(String(i), 256 + Math.sin(a) * 180, 256 - Math.cos(a) * 180);
    }
    const hand = (ang: number, len: number, wdt: number, c: string) => {
      g.strokeStyle = c;
      g.lineWidth = wdt;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(256, 256);
      g.lineTo(256 + Math.sin(ang) * len, 256 - Math.cos(ang) * len);
      g.stroke();
    };
    hand(((h % 12) + m / 60) * (Math.PI / 6), 110, 16, "#111827");
    hand(m * (Math.PI / 30), 170, 10, "#111827");
    if (label) {
      g.fillStyle = "#dc2626";
      g.font = "900 40px Arial, sans-serif";
      g.fillText(label, 256, 340);
    }
  });
}
function bannerTex(text: string, sub: string, bg: string): THREE.Texture {
  return canvasTex(`cb_banner_${text}_${sub}`, 1024, 300, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 300);
    g.fillStyle = "#ffffff";
    g.font = "900 140px Arial Black, Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 512, 125);
    g.font = "700 56px Arial, sans-serif";
    g.fillText(sub, 512, 245);
  });
}
function phoneTex(lines: number): THREE.Texture {
  return canvasTex(`cb_phone_${lines}`, 360, 720, (g) => {
    g.fillStyle = "#0f172a";
    g.fillRect(0, 0, 360, 720);
    g.fillStyle = "#e2e8f0";
    g.font = "700 26px Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("3:06 PM · TUE", 180, 60);
    g.fillStyle = "#facc15";
    g.font = "900 34px Arial, sans-serif";
    g.fillText("YESTERDAY", 180, 150);
    g.fillStyle = "#94a3b8";
    g.font = "700 22px Arial, sans-serif";
    g.fillText("Monday · my diary", 180, 186);
    const rows: [string, string, string][] = [
      ["3:00 PM", "pushed a kid", "into the pool"],
      ["4:10 PM", "tripped my", "little brother"],
    ];
    rows.slice(0, lines).forEach(([time, a, b], i) => {
      const y = 250 + i * 190;
      g.fillStyle = i === 1 ? "#7f1d1d" : "#1e293b";
      g.fillRect(24, y, 312, 160);
      g.fillStyle = i === 1 ? "#fca5a5" : "#93c5fd";
      g.font = "900 40px Arial, sans-serif";
      g.textAlign = "left";
      g.fillText(time, 44, y + 52);
      g.fillStyle = "#f8fafc";
      g.font = "700 30px Arial, sans-serif";
      g.fillText(a, 44, y + 100);
      g.fillText(b, 44, y + 138);
      g.textAlign = "center";
    });
  });
}

// ---------------------------------------------------------------- characters
const MAX: ToonOutfit = { skin: "#f5cd47", torso: "#1d4ed8", pants: "#8391a8", hair: "#3b2415", cap: "#d62839", trim: "#ffffff", band: true, shoes: "#d62839" };
const MAX_S = 0.88;
const POOLKID: ToonOutfit = { skin: "#f5cd47", torso: "#f59f00", pants: "#1971c2", hair: "#b5651d", trim: "#fff3bf", shoes: "#f8f9fa" };
const BRO: ToonOutfit = { skin: "#f5cd47", torso: "#e03131", pants: "#4c6ef5", hair: "#3b2415", trim: "#ffffff", shoes: "#ffd43b" };
const ORTIZ: ToonOutfit = { skin: "#d9a35c", torso: "#862e9c", pants: "#8d6e63", hair: "#d0d0d0", trim: "#e5dbff", jacketOver: "#f8f0fc", hairStyle: "bun", shoes: "#5c3d2e" };
const WALLETGUY: ToonOutfit = { skin: "#c68642", torso: "#2b8a3e", pants: "#5f6b7a", hair: "#2b1d14", trim: "#b2f2bb", jacketOver: "#f1f3f5", shoes: "#5b3a24" };
const YELLOWMAN: ToonOutfit = { skin: "#f5cd47", torso: "#fab005", pants: "#5c6f8f", hair: "#6b4423", trim: "#7c4a03", jacketOver: "#ffffff", shoes: "#5b3a24" };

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
  stretch?: V3;
  legL?: V3;
  legR?: V3;
  noFace?: boolean;
  /** let Max keep an open mouth without speech (falls, the rescue); otherwise thoughts = mouth shut */
  gasp?: boolean;
  hideHead?: boolean;
  children?: React.ReactNode;
}> = ({ c, p, rotY = 0, s = 0.92, face = "nervous", t, talk = 0, walk = 0, phase = 7, sweat = false, armL, armR, head, tiltX = 0, stretch = [1, 1, 1], legL, legR, noFace, gasp, hideHead, children }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={stretch}>
    <group rotation={[tiltX, 0, 0]} scale={[s, s, s]}>
      <ToonChar {...c} face={noFace ? undefined : c === MAX && !gasp && (face === "shocked" || face === "terrified") ? "wide-shut" : face} walkPhase={t * phase} walkAmp={walk} sweat={sweat} armLRot={armL} armRRot={armR} legLRot={legL} legRRot={legR} headRot={head} talk={talk} t={t} hideHead={hideHead} />
      {children}
    </group>
  </group>
);

/** water drops falling in a column (deterministic) */
const Drops: React.FC<{ c: V3; t: number; n: number; r: number; h: number; speed?: number; size?: number }> = ({ c, t, n, r, h, speed = 1.6, size = 0.035 }) => {
  const m = clay("#9bd3ff", "#5bb4ff", 0.6, 0.1);
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const rnd = mulberry32(i * 7 + 3);
        const a = rnd() * Math.PI * 2;
        const rr = Math.sqrt(rnd()) * r;
        const ph = (t * speed + rnd()) % 1;
        return (
          <mesh key={i} position={[c[0] + Math.cos(a) * rr, c[1] + h * (1 - ph), c[2] + Math.sin(a) * rr]} scale={[0.6, 1.9, 0.6]} material={m}>
            <sphereGeometry args={[size, 10, 8]} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- ENV: school yard
const SchoolYard: React.FC<{ t: number; clockKey: string; h: number; m: number; spray: number }> = ({ t, clockKey, h, m, spray }) => (
  <group>
    <mesh position={[0, -0.01, -6]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#5a9e3c", 30, 30, true)}>
      <planeGeometry args={[50, 50]} />
    </mesh>
    <RB s={[3, 0.04, 14]} r={0.01} m={studsMat("#b9ad97", 3, 14, true)} p={[0, 0.02, -8]} />
    {/* school building */}
    <RB s={[26, 8, 6]} r={0.05} m={plastic("#b5543c")} p={[0, 4, -17]} />
    <Plane w={25} h={5.2} m={basic("cb_schoolwin", windowsTex("school", 12, 3, 31, "#b5543c"))} p={[0, 3.6, -13.98]} />
    <RB s={[3.4, 3.0, 0.2]} r={0.03} m={plastic("#1e3a5f")} p={[0, 1.5, -13.9]} />
    <RB s={[27, 0.6, 6.6]} r={0.05} m={plastic("#7f2d1f")} p={[0, 8.2, -17]} />
    <Plane w={7.5} h={1.0} m={basic("cb_schoolsign", signTex("school", "WESTFIELD MIDDLE", "#0f2744", "#ffffff", 1024, 150, 80))} p={[0, 3.65, -13.85]} />
    <RB s={[3.2, 3.2, 0.4]} r={0.2} m={plastic("#7f2d1f")} p={[0, 10.2, -14.3]} />
    <Plane w={2.7} h={2.7} m={basic(`cb_sc_${clockKey}`, analogTex(clockKey, h, m), { transparent: true })} p={[0, 10.2, -14.07]} />
    {/* fence + hoop + trees + bench + bike rack */}
    {Array.from({ length: 15 }).map((_, i) => (
      <RB key={i} s={[0.1, 1.4, 0.1]} r={0.01} m={plastic("#94a3b8")} p={[-12, 0.7, 4 - i * 1.2]} />
    ))}
    <RB s={[0.06, 0.06, 17]} r={0.01} m={plastic("#94a3b8")} p={[-12, 1.3, -4.4]} />
    <group position={[-7, 0, -8]}>
      <RB s={[0.18, 3.4, 0.18]} r={0.02} m={plastic("#334155")} p={[0, 1.7, 0]} />
      <RB s={[1.4, 1.0, 0.08]} r={0.02} m={plastic("#f8fafc")} p={[0, 3.4, 0.5]} />
      <mesh position={[0, 3.0, 0.85]} rotation={[Math.PI / 2, 0, 0]} material={plastic("#ea580c")}>
        <torusGeometry args={[0.28, 0.03, 8, 20]} />
      </mesh>
    </group>
    <Tree p={[9, 0, -7]} />
    <Tree p={[-9.5, 0, -1]} s={0.9} />
    <Tree p={[10, 0, 3]} s={1.1} />
    <Bench p={[2.6, 0, -3.6]} />
    <group position={[5.6, 0, -9]}>
      {[0, 0.6, 1.2, 1.8].map((x) => (
        <mesh key={x} position={[x, 0.45, 0]} rotation={[0, Math.PI / 2, 0]} material={plastic("#64748b")}>
          <torusGeometry args={[0.4, 0.04, 6, 16, Math.PI]} />
        </mesh>
      ))}
      <RB s={[0.9, 0.5, 0.06]} r={0.01} m={plastic("#16a34a")} p={[0.6, 0.5, 0.3]} rot={[0, 0.3, 0]} />
    </group>
    {/* the single sprinkler */}
    <mesh position={[0, 0.06, -2.2]} material={plastic("#475569")}>
      <cylinderGeometry args={[0.09, 0.12, 0.12 + spray * 0.25, 10]} />
    </mesh>
    {spray > 0 ? (
      <>
        <mesh position={[0, 1.7, -2.2]}>
          <cylinderGeometry args={[0.03, 0.05, 3.3, 8]} />
          <meshBasicMaterial color="#bfe3ff" transparent opacity={0.5 * spray} />
        </mesh>
        <Drops c={[0, 0.05, -2.2]} t={t} n={70} r={0.75} h={3.3} speed={1.8} />
      </>
    ) : null}
  </group>
);

// ---------------------------------------------------------------- ENV: pool (Monday flashback)
const Pool: React.FC<{ t: number; splash: number }> = ({ t, splash }) => (
  <group>
    {/* deck in four slabs so the basin is a real hole */}
    <RB s={[8, 1.4, 34]} r={0.01} m={studsMat("#e7eef5", 8, 30, false)} p={[-8, -0.7, -4]} />
    <RB s={[8, 1.4, 34]} r={0.01} m={studsMat("#e7eef5", 8, 30, false)} p={[8, -0.7, -4]} />
    <RB s={[8, 1.4, 11]} r={0.01} m={studsMat("#e7eef5", 8, 11, false)} p={[0, -0.7, 7.5]} />
    <RB s={[8, 1.4, 9]} r={0.01} m={studsMat("#e7eef5", 8, 9, false)} p={[0, -0.7, -16.5]} />
    {/* basin: x -4..4, z -12..2, water at y -0.25 */}
    <RB s={[8, 0.1, 14]} r={0.02} m={plastic("#1c7ed6")} p={[0, -1.4, -5]} />
    <mesh position={[0, -0.24, -5]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[8, 14]} />
      <meshStandardMaterial color="#4dabf7" emissive="#1c7ed6" emissiveIntensity={0.25} transparent opacity={0.82} roughness={0.15} />
    </mesh>
    {[-2, 0, 2].map((x) => (
      <group key={x}>
        {Array.from({ length: 14 }).map((_, i) => (
          <mesh key={i} position={[x, -0.2, 1.5 - i]} material={plastic(i % 2 ? "#e03131" : "#f8f9fa")}>
            <sphereGeometry args={[0.09, 8, 6]} />
          </mesh>
        ))}
      </group>
    ))}
    <RB s={[8.4, 0.12, 0.3]} r={0.02} m={plastic("#f1f3f5")} p={[0, 0.0, 2.1]} />
    {/* walls */}
    <RB s={[0.3, 6, 34]} r={0.02} m={plastic("#d0ebff")} p={[-7, 3, -4]} />
    <RB s={[24, 6, 0.3]} r={0.02} m={plastic("#d0ebff")} p={[0, 3, -16]} />
    <Plane w={5.6} h={1.64} m={basic("cb_mon_banner", bannerTex("MONDAY", "3:00 PM · SWIM CLASS", "#c92a2a"))} p={[-6.84, 3.3, 0.9]} rot={[0, Math.PI / 2, 0]} />
    <Plane w={1.5} h={1.5} m={basic("cb_pool_clock", analogTex("pool300", 3, 0), { transparent: true })} p={[-6.84, 5.0, 0.9]} rot={[0, Math.PI / 2, 0]} />
    <Plane w={1.6} h={1.6} m={basic("cb_pool_clock", analogTex("pool300", 3, 0), { transparent: true })} p={[0, 4.2, -15.84]} />
    {/* bleachers + towels */}
    {[0, 1, 2].map((k) => (
      <RB key={k} s={[1.0, 0.4, 10]} r={0.02} m={plastic("#868e96")} p={[-5.9 + k * 0.0, 0.2 + k * 0.4, -6 - k * 0.0]} />
    ))}
    <RB s={[0.6, 0.06, 1.0]} r={0.01} m={plastic("#ffd43b")} p={[-5.8, 0.43, -3]} />
    <RB s={[0.6, 0.06, 1.0]} r={0.01} m={plastic("#ff8787")} p={[-5.8, 0.83, -7]} />
    {/* kids watching */}
    <Person c={{ skin: "#c68642", torso: "#12b886", pants: "#1971c2", hair: "#111111" }} p={[-4.8, 0, -0.9]} rotY={Math.PI / 2} s={0.8} t={t} face="shocked" />
    <Person c={{ skin: "#f5cd47", torso: "#e64980", pants: "#1971c2", hair: "#c9a227" }} p={[-4.8, 0, 0.5]} rotY={Math.PI / 2} s={0.8} t={t} face="shocked" />
    {/* splash */}
    {splash > 0 ? <Drops c={[1.2, -0.25, 0.4]} t={t} n={90} r={1.0} h={2.4 * (1 - splash * 0.7)} speed={2.4} size={0.07} /> : null}
    <pointLight position={[0, 5, -2]} color="#fff3d6" intensity={6} distance={18} />
  </group>
);

// ---------------------------------------------------------------- ENV: living room (Monday flashback)
const LivingRoom: React.FC = () => (
  <group>
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#a0703f", 8, 8, false)}>
      <planeGeometry args={[9, 9]} />
    </mesh>
    <RB s={[3.4, 0.03, 2.4]} r={0.01} m={plastic("#7d8f69")} p={[0.2, 0.02, 0.4]} />
    <RB s={[9, 4, 0.2]} r={0.02} m={plastic("#e9d8a6")} p={[0, 2, -3]} />
    <RB s={[0.2, 4, 9]} r={0.02} m={plastic("#e3d0a0")} p={[-4.2, 2, 0]} />
    {/* sofa */}
    <RB s={[2.8, 0.5, 1.0]} r={0.08} m={plastic("#3b5b92")} p={[-1.2, 0.35, -2.2]} />
    <RB s={[2.8, 0.9, 0.3]} r={0.08} m={plastic("#2f4a78")} p={[-1.2, 0.85, -2.7]} />
    <RB s={[0.3, 0.7, 1.0]} r={0.08} m={plastic("#2f4a78")} p={[-2.6, 0.55, -2.2]} />
    <RB s={[0.3, 0.7, 1.0]} r={0.08} m={plastic("#2f4a78")} p={[0.2, 0.55, -2.2]} />
    {/* tv stand + tv on the side wall */}
    <RB s={[0.6, 0.5, 2.0]} r={0.03} m={plastic("#5b3a24")} p={[-3.8, 0.25, 0.4]} />
    <RB s={[0.1, 0.9, 1.6]} r={0.02} m={plastic("#111827", "#3b82f6", 0.35)} p={[-3.75, 1.1, 0.4]} />
    {/* lamp, plant, picture, calendar + clock */}
    <RB s={[0.08, 1.6, 0.08]} r={0.01} m={plastic("#334155")} p={[1.6, 0.8, -2.5]} />
    <RB s={[0.5, 0.4, 0.5]} r={0.08} m={clay("#fff3c4", "#ffd480", 1.2, 0.3)} p={[1.6, 1.7, -2.5]} />
    <RB s={[0.5, 0.6, 0.5]} r={0.05} m={plastic("#b45309")} p={[3.2, 0.3, -2.4]} />
    <RB s={[0.8, 0.9, 0.8]} r={0.3} m={plastic("#2f9e44")} p={[3.2, 1.0, -2.4]} />
    <Plane w={1.1} h={1.1} m={basic("cb_lr_clock", analogTex("lr410", 4, 10), { transparent: true })} p={[0.1, 2.6, -2.88]} />
    <Plane w={1.6} h={0.75} m={basic("cb_lr_cal", bannerTex("MONDAY", "4:10 PM", "#1d4ed8"))} p={[-1.4, 2.55, -2.88]} />
    <RB s={[0.06, 1.0, 1.3]} r={0.01} m={plastic("#8d6e63")} p={[-4.08, 2.4, -1.4]} />
    <pointLight position={[1.6, 1.9, -1.8]} color="#ffd9a0" intensity={3} distance={7} />
    <pointLight position={[0.5, 3.2, 2.5]} color="#fff1d6" intensity={4} distance={10} />
  </group>
);

// ---------------------------------------------------------------- ENV: downtown
const Truck: React.FC<{ z: number; x?: number }> = ({ z, x = 1.4 }) => (
  <group position={[x, 0, z]}>
    <RB s={[2.4, 2.4, 2.2]} r={0.1} m={plastic("#c92a2a")} p={[0, 1.5, 3.2]} />
    <RB s={[2.1, 0.9, 0.08]} r={0.02} m={plastic("#1e293b", "#38bdf8", 0.15)} p={[0, 2.1, 4.31]} />
    <RB s={[2.5, 3.2, 6.2]} r={0.08} m={plastic("#e9ecef")} p={[0, 2.0, -1.2]} />
    <RB s={[2.52, 0.5, 6.0]} r={0.02} m={plastic("#1c7ed6")} p={[0, 2.6, -1.2]} />
    {[-0.9, 0.9].map((hx) => (
      <group key={hx}>
        <RB s={[0.4, 0.26, 0.1]} r={0.03} m={clay("#fffbe6", "#ffe9a8", 3, 0.1)} p={[hx, 1.0, 4.32]} />
      </group>
    ))}
    <pointLight position={[0, 1.2, 5.6]} color="#fff3c4" intensity={6} distance={14} />
    {[4.0, 2.2, -2.6, -3.8].map((wz) =>
      [-1.2, 1.2].map((wx) => (
        <mesh key={`${wz}_${wx}`} position={[wx, 0.48, wz]} rotation={[0, 0, Math.PI / 2]} material={plastic("#111318")}>
          <cylinderGeometry args={[0.48, 0.48, 0.34, 16]} />
        </mesh>
      )),
    )}
  </group>
);

/** LED clock panel on a pole on the right sidewalk next to the bank */
const LedPole: React.FC<{ tex: THREE.Texture; texKey: string }> = ({ tex, texKey }) => (
  <group position={[5.9, 0.12, 2.6]}>
    <RB s={[0.16, 3.2, 0.16]} r={0.02} m={plastic("#334155")} p={[0, 1.6, 0]} />
    <RB s={[0.3, 1.25, 2.1]} r={0.04} m={plastic("#1f2937")} p={[0, 3.6, 0]} rot={[0, 0.5, 0]} />
    <group rotation={[0, 0.5, 0]}>
      <Plane w={2.0} h={1.17} m={basic(`cb_led_${texKey}`, tex)} p={[-0.16, 3.6, 0]} rot={[0, -Math.PI / 2, 0]} />
    </group>
    <pointLight position={[-0.8, 3.6, 0.4]} color="#ff5a4f" intensity={1.6} distance={3.5} />
  </group>
);

const Shop: React.FC<{ x: number; zc: number; side: 1 | -1; color: string; name: string; signBg: string; signFg: string; seed: number; h?: number; awning?: string }> = ({ x, zc, side, color, name, signBg, signFg, seed, h = 7, awning }) => (
  <group>
    <RB s={[5, h, 6.6]} r={0.04} m={plastic(color)} p={[x - side * 2.5, h / 2, zc]} />
    <Plane w={6.0} h={h - 3.4} m={basic(`cb_shopwin_${seed}`, windowsTex(`shop${seed}`, 3, 2, seed, color))} p={[x + side * 0.02, 3.4 + (h - 3.4) / 2, zc]} rot={[0, (side * Math.PI) / 2, 0]} />
    <RB s={[0.1, 2.1, 3.6]} r={0.02} m={clay("#d7ecfa", "#a5d8ff", 0.35, 0.2)} p={[x + side * 0.05, 1.3, zc - 0.8]} />
    <RB s={[0.1, 2.2, 1.0]} r={0.02} m={plastic("#3b2a1d")} p={[x + side * 0.05, 1.1, zc + 2.0]} />
    <Plane w={3.6} h={0.95} m={basic(`cb_shop_${name}`, signTex(name, name, signBg, signFg))} p={[x + side * 0.08, 2.9, zc - 0.4]} rot={[0, (side * Math.PI) / 2, 0]} />
    {awning ? <RB s={[1.1, 0.14, 4.2]} r={0.03} m={plastic(awning)} p={[x + side * 0.55, 2.4, zc - 0.6]} rot={[0, 0, side * -0.3]} /> : null}
  </group>
);

const Downtown: React.FC<{ t: number; led: THREE.Texture; ledKey: string; dusk: boolean; walkers: boolean }> = ({ t, led, ledKey, dusk, walkers }) => (
  <group>
    <mesh position={[0, -0.01, -10]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#3d4452", 24, 70, true)}>
      <planeGeometry args={[40, 80]} />
    </mesh>
    <RB s={[2.6, 0.14, 70]} r={0.02} m={studsMat("#a7a29a", 3, 80, true)} p={[5.2, 0.07, -10]} />
    <RB s={[2.6, 0.14, 70]} r={0.02} m={studsMat("#a7a29a", 3, 80, true)} p={[-5.2, 0.07, -10]} />
    {Array.from({ length: 20 }).map((_, i) => (
      <RB key={i} s={[0.16, 0.015, 1.4]} r={0.004} m={plastic("#e0c341")} p={[0, 0.01, 18 - i * 3.6]} />
    ))}
    {/* crosswalk at z 0 */}
    {[-3.2, -2.2, -1.2, -0.2, 0.8, 1.8, 2.8].map((x) => (
      <RB key={x} s={[0.6, 0.015, 2.6]} r={0.004} m={plastic("#f1f3f5")} p={[x + 0.2, 0.012, 0]} />
    ))}
    {/* left: grocery, pharmacy, pizza | right: bank, cafe, shoes */}
    <Shop x={-6.5} zc={-6} side={1} color="#e9c46a" name="GROCERY" signBg="#14532d" signFg="#dcfce7" seed={1} awning="#2f9e44" />
    <Shop x={-6.5} zc={-13} side={1} color="#cdb4db" name="PHARMACY" signBg="#ffffff" signFg="#2b8a3e" seed={2} h={8} />
    <Shop x={-6.5} zc={1} side={1} color="#f4a261" name="PIZZA" signBg="#7f1d1d" signFg="#fde68a" seed={3} awning="#e03131" />
    <Shop x={-6.5} zc={8} side={1} color="#a8dadc" name="BOOKS" signBg="#1d3557" signFg="#f1faee" seed={4} />
    <Shop x={6.5} zc={4} side={-1} color="#dee2e6" name="BANK" signBg="#0b3d91" signFg="#ffffff" seed={5} h={9} />
    <Shop x={6.5} zc={-3} side={-1} color="#f2cc8f" name="CAFE" signBg="#3f1d0b" signFg="#fde68a" seed={6} awning="#a61e4d" />
    <Shop x={6.5} zc={-10} side={-1} color="#bde0fe" name="SHOES" signBg="#ffffff" signFg="#1d4ed8" seed={7} />
    <Shop x={6.5} zc={-17} side={-1} color="#ffc8dd" name="TOYS" signBg="#7048e8" signFg="#ffffff" seed={8} />
    <Shop x={6.5} zc={-24} side={-1} color="#cfe1b9" name="DINER" signBg="#0b1a12" signFg="#86efac" seed={9} />
    <Shop x={-6.5} zc={-20} side={1} color="#ffd6a5" name="BAKERY" signBg="#7c2d12" signFg="#fde68a" seed={10} />
    <LedPole tex={led} texKey={ledKey} />
    {/* traffic lights */}
    {[
      [4.2, -2.6, Math.PI],
      [-4.2, -1.6, 0],
    ].map(([x, z, r], i) => (
      <group key={i} position={[x, 0.12, z]} rotation={[0, r, 0]}>
        <RB s={[0.14, 3.6, 0.14]} r={0.02} m={plastic("#1f2937")} p={[0, 1.8, 0]} />
        <RB s={[0.42, 1.2, 0.36]} r={0.05} m={plastic("#111827")} p={[0, 3.6, 0.1]} />
        <RB s={[0.24, 0.24, 0.06]} r={0.05} m={clay("#ff5a4f", "#ff2a1f", dusk ? (Math.sin(t * 6) > 0 ? 2.6 : 0.3) : 2.2, 0.1)} p={[0, 3.95, 0.3]} />
        <RB s={[0.24, 0.24, 0.06]} r={0.05} m={clay("#3a3a3a", "#000000", 0, 0.4)} p={[0, 3.6, 0.3]} />
        <RB s={[0.24, 0.24, 0.06]} r={0.05} m={clay("#3a3a3a", "#000000", 0, 0.4)} p={[0, 3.25, 0.3]} />
      </group>
    ))}
    {/* parked cars, trees, hydrant, bins, bus stop */}
    <Car p={[-3.0, 0, -11]} body="#1d4ed8" roof="#1e40af" />
    <Car p={[-3.0, 0, -19]} body="#e5e7eb" roof="#cbd5e1" />
    <Car p={[3.0, 0, 10]} rotY={Math.PI} body="#2f9e44" roof="#2b8a3e" />
    <Car p={[3.0, 0, -34]} rotY={Math.PI} body="#f59f00" roof="#e67700" taxi />
    <Tree p={[-4.5, 0.12, -14.5]} s={0.85} />
    <Tree p={[4.5, 0.12, -11.5]} s={0.85} />
    <Tree p={[-5.4, 0.12, 5]} s={0.85} />
    <Hydrant p={[4.3, 0.12, -6.5]} />
    <Bin p={[-4.4, 0.12, 3.4]} />
    <Bin p={[4.4, 0.12, 6.8]} c="#334155" />
    <Bench p={[-5.6, 0.12, -16]} rotY={Math.PI / 2} />
    {/* street lamps (on at dusk) */}
    {[-14, -4, 6].map((z) => (
      <group key={z}>
        <RB s={[0.14, 4.0, 0.14]} r={0.02} m={plastic("#222938")} p={[4.4, 2.0, z]} />
        <RB s={[0.4, 0.2, 0.4]} r={0.05} m={clay(dusk ? "#fff2b8" : "#d1d5db", dusk ? "#ffcb57" : "#000000", dusk ? 2.4 : 0, 0.1)} p={[3.9, 3.9, z]} />
        {dusk ? <pointLight position={[3.9, 3.4, z]} color="#ffcf6b" intensity={3} distance={10} /> : null}
      </group>
    ))}
    {/* ordinary afternoon pedestrians */}
    {walkers ? (
      <>
        <Person c={{ skin: "#8d5524", torso: "#f783ac", pants: "#343a40", hair: "#111111" }} p={[-5.0, 0.12, -24 + t * 1.2]} rotY={0} t={t} walk={0.6} />
        <Person c={{ skin: "#f5cd47", torso: "#5c7cfa", pants: "#212529", hair: "#c9a227" }} p={[5.3, 0.12, -28 + t * 1.0]} rotY={0} t={t} walk={0.55} />
        <Person c={{ skin: "#c68642", torso: "#ff922b", pants: "#1f2937", hair: "#2a1a10" }} p={[-5.6, 0.12, 12 - t * 1.1]} rotY={Math.PI} t={t} walk={0.6} />
      </>
    ) : null}
  </group>
);

// ---------------------------------------------------------------- cameras
function getCam(shot: ComebackShot, p: number, s: Record<string, number>): Cam {
  const e = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "cb-school":
      return lerpCam([v(1.6, 1.6, -1.6), v(0.4, 3.6, -14), 52], [v(1.4, 1.55, -2.4), v(0.4, 3.4, -14), 50], e);
    case "cb-clock":
      return lerpCam([v(0.4, 9.6, -5.6), v(0, 10.0, -14.07), 42], [v(0.15, 9.9, -6.8), v(0, 10.0, -14.07), 42], e);
    case "cb-soaked":
      return lerpCam([v(0.5, 1.5, 0.3), v(0, 1.35, -2.2), 48], [v(0.4, 1.5, 0.0), v(0, 1.38, -2.2), 46], e);
    case "cb-pool":
      return lerpCam([v(6.8, 1.8, 2.7), v(1.2, 0.95, 2.2), 56], [v(6.5, 1.7, 2.5), v(1.2, 0.85, 1.95), 56], e);
    case "cb-sprinkler":
      return lerpCam([v(2.2, 1.6, 3.0), v(0, 1.6, -2.4), 52], [v(1.9, 1.6, 2.4), v(0, 1.7, -2.4), 50], e);
    case "cb-bench":
      return lerpCam([v(4.3, 0.95, -0.6), v(2.6, 1.2, -2.2), 46], [v(4.1, 0.95, -0.8), v(2.6, 1.22, -2.2), 43], e);
    case "cb-phone":
      // what Max sees: from his eyes down to the screen
      return lerpCam([v(2.6, 1.5, -2.27), v(2.6, 1.045, -2.0), 64], [v(2.6, 1.47, -2.25), v(2.6, 1.045, -2.0), 60], e);
    case "cb-brother":
      return lerpCam([v(0.1, 1.9, 4.4), v(-0.8, 0.75, -0.4), 54], [v(0.0, 1.8, 4.1), v(-0.9, 0.7, -0.4), 54], e);
    case "cb-watch":
      return lerpCam([v(0.75, 1.0, -2.9), v(0.25, 4.5, -14), 60], [v(0.7, 1.0, -3.2), v(0.25, 4.6, -14), 60], e);
    case "cb-sorry":
      return { pos: v(-1.0 - e * 0.3, 1.5, -2.9), look: v(-5.0, 1.15, s.sorryLook), fov: 55 }; // follows the run, lands on the two-shot
    case "cb-groceries":
      return { pos: v(-2.5, 1.45, s.walkZ + 3.8), look: v(-5.0, 1.15, s.walkZ - 0.4), fov: 50 };
    case "cb-wallet":
      return lerpCam([v(4.9, 0.55, 3.4), v(5.05, 0.85, -3), 54], [v(4.95, 0.5, 2.6), v(5.05, 0.8, -3), 52], e);
    case "cb-chase":
      return { pos: v(4.95, 1.45, s.runZ - 3.3), look: v(5.1, 1.2, s.runZ + 6), fov: 54 };
    case "cb-give":
      return lerpCam([v(0.6, 1.5, -20.2), v(5.0, 1.1, -20.6), 50], [v(1.0, 1.45, -20.3), v(5.0, 1.12, -20.6), 49], e);
    case "cb-trip":
      return lerpCam([v(1.0, 1.5, 6.4), v(5.2, 1.75, 2.7), 58], [v(1.3, 1.45, 6.1), v(5.2, 1.6, 2.95), 58], e);
    case "cb-ground":
      return lerpCam([v(5.1, 2.5, s.headZ + 0.75), v(5.0, 0.2, s.headZ + 0.28), 46], [v(5.05, 2.2, s.headZ + 0.65), v(5.0, 0.2, s.headZ + 0.24), 44], e);
    case "cb-situp":
      return lerpCam([v(3.6, 0.95, 5.0), v(5.0, 0.72, 2.7), 46], [v(3.75, 0.95, 4.75), v(5.0, 0.76, 2.7), 43], e);
    case "cb-crosswalk":
      // opens on the 5:12 panel, then pans down to the man
      return lerpCam([v(-1.4, 1.6, 3.0), v(5.9, 3.3, 2.4), 50], [v(-1.4, 1.6, 3.0), v(3.9, 1.3, -0.5), 52], Easing.inOut(Easing.cubic)(interpolate(p, [0.18, 0.5], [0, 1], clamp)));
    case "cb-truck":
      return lerpCam([v(2.7, 1.3, 4.4), v(2.2, 1.5, -8), 58], [v(2.7, 1.25, 4.1), v(2.2, 1.5, -8), 56], e);
    case "cb-pull":
      return lerpCam([v(5.2, 1.65, 5.0), v(3.75, 1.15, -0.4), 56], [v(5.2, 1.6, 4.6), v(4.2, 1.15, -0.4), 56], e);
    case "cb-claps":
      return lerpCam([v(2.6, 1.6, 4.6), v(5.0, 1.3, 0), 54], [v(2.9, 1.55, 4.0), v(5.0, 1.35, 0), 50], e);
    case "cb-math":
      return lerpCam([v(5.0, 1.5, 1.6), v(5.2, 1.42, 0), 46], [v(5.05, 1.48, 1.3), v(5.2, 1.44, 0), 42], e);
    case "cb-vision":
      return lerpCam([v(1.0, 3.3, 5.3), v(5.76, 3.72, 2.68), 46], [v(1.7, 3.5, 4.9), v(5.76, 3.72, 2.68), 44], e);
    case "cb-tomorrow":
      return lerpCam([v(2.8, 1.6, 4.7), v(4.9, 1.2, 0), 52], [v(3.0, 1.55, 4.3), v(4.9, 1.22, 0), 49], e);
    case "cb-empty":
      return lerpCam([v(1.2, 1.4, 3.2), v(0.4, 1.3, -30), 46], [v(1.0, 1.35, 2.6), v(0.4, 1.3, -30), 42], e);
  }
}

// seconds from the spoken beat to the hit (same numbers in scripts/mix-comeback.mjs)
const HIT = { pool: 0.6, brother: 0.45, trip: 0.5 };

// ---------------------------------------------------------------- main
export const ComebackScene3D: React.FC<{
  shot: ComebackShot;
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
  const maxTalk = talkAmp(talk, "max", t);

  const env = shot === "cb-pool" ? "pool" : shot === "cb-brother" ? "living" : ["cb-school", "cb-clock", "cb-sprinkler", "cb-soaked", "cb-bench", "cb-phone", "cb-watch"].includes(shot) ? "school" : "town";
  const dusk = shot === "cb-tomorrow" || shot === "cb-empty";

  const walkZ = shot === "cb-groceries" ? -9 + t * 1.1 : 0;
  const runZ = shot === "cb-chase" ? 1 - t * 6.2 : 0;
  const lieZ = 2.6; // where Max ends up lying after the trip
  const headZ = lieZ - 1.65 * MAX_S; // on his back: head points to -z
  const cam = getCam(shot, p, { walkZ, runZ, headZ, sorryLook: interpolate(t, [0, 0.35, 1.15], [-10.2, -8.2, -3.4], { ...clamp, easing: Easing.out(Easing.sin) }) });
  const hitAt = shot === "cb-pool" ? b(0, 0.6) + HIT.pool : shot === "cb-brother" ? b(0, 0.5) + HIT.brother : shot === "cb-trip" ? b(0, 0.9) + HIT.trip : 99;
  const jolt = v(0, shake(t, hitAt, shot === "cb-pool" ? 0.04 : 0.08), 0);

  // LED panel text per shot
  const ledInfo: [string, string, string] = (() => {
    if (shot === "cb-trip" || shot === "cb-ground" || shot === "cb-situp" || shot === "cb-wallet" || shot === "cb-chase" || shot === "cb-give" || shot === "cb-sorry" || shot === "cb-groceries") return ["TUE", "4:10", "#ff3b30"];
    if (shot === "cb-claps" || shot === "cb-math") return ["TUE", "5:13", "#ff3b30"];
    if (shot === "cb-vision") {
      const left = Math.max(0, 59 - Math.floor(t));
      return ["NEXT: WED 5:12", `23:59:${String(left).padStart(2, "0")}`, "#ffb020"];
    }
    if (dusk) return ["WED", "5:12", "#ff3b30"];
    return ["TUE", "5:12", "#ff3b30"];
  })();
  const ledKey = `${ledInfo[0]}_${ledInfo[1]}`;
  const led = ledTex(ledInfo[0], ledInfo[1], ledInfo[2]);

  const bg = env === "pool" ? "#c9b48a" : env === "living" ? "#c9a46a" : dusk ? "#3b2d52" : "#a5d8ff";
  const fog: [number, number] = env === "town" ? (dusk ? [8, 45] : [30, 90]) : env === "school" ? [30, 80] : [14, 40];
  const flashback = env === "pool" || env === "living";

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: bg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos.clone().add(jolt)} look={cam.look.clone().sub(jolt)} fov={cam.fov} />
      <ambientLight intensity={dusk ? 0.45 : flashback ? 0.62 : 0.72} color={dusk ? "#b8a3e0" : flashback ? "#ffe0b0" : "#fff4e0"} />
      <hemisphereLight args={[dusk ? "#7c5cbf" : flashback ? "#ffe6c2" : "#cfe8ff", dusk ? "#3a2a1a" : "#8a7356", dusk ? 0.5 : 0.85]} />
      <directionalLight position={dusk ? [-30, 6, -40] : [-12, 24, 14]} intensity={dusk ? 0.9 : 1.25} color={dusk ? "#ff9a5a" : "#fff0d0"} />
      <directionalLight position={[14, 12, 20]} intensity={0.4} color="#dbeafe" />
      <fog attach="fog" args={[bg, fog[0], fog[1]]} />

      {env === "school" ? (
        <>
          <SchoolYard t={t} clockKey={shot === "cb-watch" ? "s307" : shot === "cb-school" ? "s300" : "s303"} h={3} m={shot === "cb-watch" ? 7 : shot === "cb-school" ? 0 : 3} spray={shot === "cb-sprinkler" ? ramp(b(0, 0.4), 0.3) : shot === "cb-soaked" ? 1 : 0} />
          {shot === "cb-school" ? (
            <>
              <Person c={MAX} p={[0.6, 0, -9.5 + t * 1.2]} s={MAX_S} face="relief" t={t} walk={0.65} phase={6.5} talk={maxTalk} />
              <Person c={{ skin: "#8d5524", torso: "#f08c00", pants: "#1f2937", hair: "#111111" }} p={[-2.4, 0, -8 + t * 0.9]} s={0.85} face="relief" t={t} walk={0.6} />
              <Person c={{ skin: "#f5cd47", torso: "#ae3ec9", pants: "#343a40", hair: "#c9a227" }} p={[3.2, 0, -10.5 + t * 0.7]} s={0.85} face="relief" t={t} walk={0.55} />
            </>
          ) : null}
          {shot === "cb-sprinkler" ? (
            <>
              <Person c={MAX} p={[0, hop(t, b(0, 0.4) + 0.2, 0.42, 0.45), -2.2]} stretch={squash(t, b(0, 0.4) + 0.62, 0.25)} s={MAX_S} face={t > b(0, 0.4) + 0.3 ? "shocked" : "relief"} t={t} talk={maxTalk} armL={t > b(0, 0.4) + 0.3 ? [-0.4, 0, -0.5] : undefined} armR={t > b(0, 0.4) + 0.3 ? [-0.4, 0, 0.5] : undefined} />
              <Person c={{ skin: "#8d5524", torso: "#f08c00", pants: "#1f2937", hair: "#111111" }} p={[-1.7, 0, -2.8]} rotY={0.5} s={0.85} face="relief" t={t} />
              <Person c={{ skin: "#f5cd47", torso: "#ae3ec9", pants: "#343a40", hair: "#c9a227" }} p={[1.8, 0, -3.0]} rotY={-0.5} s={0.85} face="relief" t={t} />
              <pointLight position={[0.8, 2.2, 0]} color="#fff4e0" intensity={2} distance={5} />
            </>
          ) : null}
          {shot === "cb-soaked" ? (
            <>
              <Person c={MAX} p={[0, 0, -2.2]} s={MAX_S} face="shocked" t={t} talk={maxTalk} armL={[-0.4, 0, -0.5]} armR={[-0.4, 0, 0.5]} head={[-0.15, 0, 0]} />
              <pointLight position={[0.5, 1.9, -1.0]} color="#fff4e0" intensity={1.6} distance={3} />
            </>
          ) : null}
          {shot === "cb-bench" || shot === "cb-phone" ? (
            <>
              <Person c={MAX} p={[2.6, 0, -2.5]} s={MAX_S} face="nervous" t={t} talk={maxTalk} armL={PHONE_ARM_L} armR={PHONE_ARM_R} head={[0.27, 0, 0]} hideHead={shot === "cb-phone"}>
                <HeldPhone screen={<Plane w={0.215} h={0.41} m={basic(`cb_ph_${shot === "cb-phone" && t >= b(0, 99) ? 2 : 1}`, phoneTex(shot === "cb-phone" && t >= b(0, 99) ? 2 : 1))} />} />
              </Person>
              <Drops c={[2.6, 0.02, -2.5]} t={t} n={14} r={0.3} h={1.4} speed={1.2} size={0.025} />
              <pointLight position={[3.0, 1.7, -1.3]} color="#fff4e0" intensity={1.6} distance={3} />
            </>
          ) : null}
          {shot === "cb-watch" ? (
            <>
              <Person c={MAX} p={[0.5, 0, -6]} s={MAX_S} face="terrified" t={t} talk={maxTalk} sweat head={[-0.25, 0, 0]} />
              <pointLight position={[0.9, 1.6, -4.6]} color="#fff4e0" intensity={1.6} distance={3} />
            </>
          ) : null}
        </>
      ) : null}

      {env === "pool" ? (
        <>
          <Pool t={t} splash={ramp(hitAt, 1.2) * (t > hitAt ? 1 : 0)} />
          {(() => {
            const k = ramp(b(0, 0.6), 0.7);
            return (
              <>
                <Person c={MAX} p={[1.2, 0, 3.1]} rotY={Math.PI} s={MAX_S} face="relief" t={t} talk={maxTalk} armL={k > 0 && k < 1 ? [-1.5, 0, 0.2] : undefined} armR={k > 0 && k < 1 ? [-1.5, 0, -0.2] : undefined} tiltX={-k * 0.15} />
                <Person c={POOLKID} p={[1.2, hop(t, b(0, 0.6), 0.62, 0.75) - k * k * 1.5, 2.2 - k * 1.5]} rotY={Math.PI} s={0.82} face={k > 0 ? "terrified" : "nervous"} t={t} tiltX={k * 1.1} walk={k > 0 ? 1.2 : 0} phase={26} armL={k > 0 ? [-2.4 + Math.sin(t * 32) * 0.9, 0, -0.3] : undefined} armR={k > 0 ? [-2.4 - Math.sin(t * 32) * 0.9, 0, 0.3] : undefined} />
              </>
            );
          })()}
        </>
      ) : null}

      {env === "living" ? (
        <>
          <LivingRoom />
          {(() => {
            const fall = ramp(b(0, 0.5), 0.45);
            const bx = interpolate(t, [0, b(0, 0.5)], [2.2, -0.3], clamp) - fall * 0.5;
            return (
              <>
                <Person c={MAX} p={[-0.7, 0, -1.0]} s={MAX_S} face="relief" t={0} legR={[-0.8, 0, 0]} talk={maxTalk}>
                  <group />
                </Person>
                <Person c={BRO} p={[bx, fall * 0.1 + hop(t, b(0, 0.5), HIT.brother, 0.4) + hop(t, hitAt, 0.24, 0.12), -0.35]} stretch={squash(t, hitAt, 0.35)} rotY={-Math.PI / 2} s={0.62} face={fall > 0 ? "terrified" : "relief"} t={t} walk={fall > 0 ? 0 : 1.1} phase={14} tiltX={fall * 1.35} armL={fall > 0 ? [-2.4, 0, 0.3] : undefined} armR={fall > 0 ? [-2.4, 0, -0.3] : undefined} />
                <DustRing t={t} at={hitAt} c={[bx - 0.5, 0.05, -0.35]} r={0.8} />
              </>
            );
          })()}
        </>
      ) : null}

      {env === "town" ? (
        <>
          <Downtown t={t} led={led} ledKey={ledKey} dusk={dusk} walkers={!dusk && !["cb-truck", "cb-pull", "cb-math", "cb-vision"].includes(shot)} />
          {shot === "cb-sorry" ? (
            (() => {
              const stop = ramp(1.0, 0.25);
              const z = interpolate(t, [0, 1.1], [-12, -4.0], clamp);
              const bow = ramp(1.25, 0.3) * (1 - ramp(2.2, 0.4));
              return (
                <>
                  <Person c={MAX} p={[-5.0, 0.12, z]} s={MAX_S} face={stop > 0.5 ? "nervous" : "terrified"} t={t} walk={1.3 * (1 - stop)} phase={15} sweat talk={maxTalk} tiltX={bow * 0.25 + (1 - stop) * 0.28 - hop(t, 1.05, 0.25, 0.22)} />
                  <RunDust t={t} until={1.25} pos={(q) => [-5.0, 0.12, interpolate(q, [0, 1.1], [-12, -4.0], clamp) - 0.2]} />
                  <Person c={POOLKID} p={[-4.7, 0.12, -2.7]} rotY={Math.PI} s={0.82} face="shocked" t={t}>
                    {[-0.2, 0.2].map((x) => (
                      <group key={x}>
                        <RB s={[0.15, 0.04, 0.36]} r={0.015} m={plastic("#74c0fc")} p={[x, 1.415, 0]} />
                        <RB s={[0.15, 0.42, 0.035]} r={0.015} m={plastic("#74c0fc")} p={[x, 1.22, 0.172]} />
                        <RB s={[0.152, 0.05, 0.04]} r={0.01} m={plastic("#ffffff")} p={[x, 1.07, 0.173]} />
                      </group>
                    ))}
                  </Person>
                  <pointLight position={[-3.8, 2.2, -2.0]} color="#fff4e0" intensity={1.4} distance={4} />
                </>
              );
            })()
          ) : null}
          {shot === "cb-groceries" ? (
            <>
              <Person c={MAX} p={[-4.6, 0.12, walkZ]} s={MAX_S} face="nervous" t={t} walk={0.6} phase={6} sweat talk={maxTalk} armL={[-0.15, 0, -0.2]} armR={[-0.15, 0, 0.2]}>
                {[-1, 1].map((k) => (
                  <group key={k} position={[k * 0.54, 0, 0.1]}>
                    <RB s={[0.34, 0.4, 0.26]} r={0.02} m={plastic("#c8a06a")} p={[0, 0.36, 0]} />
                    <mesh position={[0, 0.56, 0]} material={plastic("#8a6a3f")}>
                      <torusGeometry args={[0.1, 0.014, 8, 20, Math.PI]} />
                    </mesh>
                    <RB s={[0.1, 0.16, 0.1]} r={0.03} m={plastic(k < 0 ? "#40c057" : "#ffd43b")} p={[-0.09, 0.6, 0.05]} />
                    <RB s={[0.12, 0.12, 0.12]} r={0.055} m={plastic("#fa5252")} p={[0.1, 0.58, -0.04]} />
                  </group>
                ))}
              </Person>
              <Person c={ORTIZ} p={[-5.6, 0.12, walkZ - 0.3]} s={0.86} face="relief" t={t} walk={0.4} phase={5} />
            </>
          ) : null}
          {shot === "cb-wallet" ? (
            (() => {
              const manZ = -0.6 - t * 1.3;
              const drop = b(0, 0.3);
              const k = interpolate(t, [drop, drop + 0.35], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
              const wz = t < drop ? manZ + 0.2 : -0.6 - drop * 1.3 + 0.2;
              return (
                <>
                  <Person c={WALLETGUY} p={[5.0, 0.12, manZ]} rotY={Math.PI} s={0.95} face="nervous" t={t} walk={0.6} phase={6} />
                  <RB s={[0.22, 0.05, 0.16]} r={0.02} m={plastic("#5b3a24")} p={[5.12, 0.95 - k * 0.8 + 0.02, wz]} rot={[k * 1.2, 0.3, 0]} />
                </>
              );
            })()
          ) : null}
          {shot === "cb-chase" ? (
            <>
              <Person c={MAX} p={[5.0, 0.12, runZ]} rotY={Math.PI} s={MAX_S} face="terrified" t={t} walk={1.35} phase={20} tiltX={0.26} sweat talk={maxTalk} armR={[-1.2, 0, -0.1]} />
              <RunDust t={t} pos={(q) => [5.0, 0.12, 1 - q * 6.2 + 0.3]} />
              <Person c={WALLETGUY} p={[5.55, 0.12, -13 - t * 1.4]} rotY={Math.PI} s={0.95} face="nervous" t={t} walk={0.6} phase={6} />
              <Person c={{ skin: "#f5cd47", torso: "#20c997", pants: "#343a40", hair: "#6b4423" }} p={[6.0, 0.12, -6]} rotY={0} s={0.9} face="shocked" t={t} />
            </>
          ) : null}
          {shot === "cb-give" ? (
            <>
              <Person c={MAX} p={[5.0, 0.12, -19.9]} rotY={Math.PI} s={MAX_S} face="relief" t={t} sweat talk={maxTalk} armR={[-1.4, 0, -0.1]} />
              <Person c={WALLETGUY} p={[5.0, 0.12, -21.3]} s={0.95} face="shocked" t={t} armL={[-1.2, 0, 0.1]} />
              <RB s={[0.22, 0.05, 0.16]} r={0.02} m={plastic("#5b3a24")} p={[4.64, 1.2, -20.6]} />
              <pointLight position={[3.6, 2.2, -20.2]} color="#fff4e0" intensity={1.6} distance={4} />
            </>
          ) : null}
          {shot === "cb-trip" || shot === "cb-ground" ? (
            (() => {
              const tripAt = b(0, 0.9);
              const fall = shot === "cb-ground" ? 1 : ramp(tripAt, HIT.trip);
              const z = shot === "cb-ground" ? lieZ : interpolate(t, [0, tripAt], [-0.4, lieZ - 0.4], clamp) + fall * 0.4;
              return (
                <>
                  <Person
                    c={MAX}
                    p={[5.0, 0.12 + fall * 0.12 + (shot === "cb-trip" ? hop(t, tripAt, HIT.trip, 0.65) + hop(t, hitAt, 0.26, 0.2) + hop(t, hitAt + 0.26, 0.16, 0.07) : 0), z]}
                    stretch={shot === "cb-trip" ? squash(t, hitAt, 0.45) : undefined}
                    s={MAX_S}
                    face={shot === "cb-ground" ? "nervous" : fall > 0 ? "shocked" : "nervous"}
                    t={t}
                    walk={shot === "cb-ground" ? 0 : fall >= 1 ? 0 : fall > 0 ? 1.3 : 0.6}
                    phase={fall > 0 ? 26 : 6.5}
                    gasp
                    talk={maxTalk}
                    tiltX={shot === "cb-ground" ? -Math.PI / 2 : fall * (Math.PI / 2)}
                    armL={shot === "cb-ground" ? [-2.75, 0, 0.1 + Math.sin(t * 8) * 0.05] : fall >= 1 ? [-2.8, 0, -0.35] : fall > 0 ? [-1.6 + Math.sin(t * 34) * 1.3, 0, -0.3] : undefined}
                    armR={shot === "cb-ground" ? [-2.75, 0, -0.1 - Math.sin(t * 8) * 0.05] : fall >= 1 ? [-2.8, 0, 0.35] : fall > 0 ? [-1.6 - Math.sin(t * 34) * 1.3, 0, 0.3] : undefined}
                  />
                  {shot === "cb-trip" ? <DustRing t={t} at={hitAt} c={[5.0, 0.16, lieZ + 0.8]} n={16} r={1.3} /> : <DizzyStars t={t} c={[5.0, 0.75, headZ]} r={0.36} size={0.06} />}
                  <pointLight position={[4.4, 1.6, lieZ + 1.4]} color="#fff4e0" intensity={1.4} distance={3.5} />
                </>
              );
            })()
          ) : null}
          {shot === "cb-situp" ? (
            <>
              {/* sitting on the pavement, rubbing his head */}
              <Person c={MAX} p={[5.0, -0.41, 2.4]} rotY={-0.3} s={MAX_S} face="nervous" t={t} talk={maxTalk} legL={[-1.5, 0, 0]} legR={[-1.42, 0, 0]} armR={[-2.85 + Math.sin(t * 9) * 0.09, 0, -0.3 + Math.cos(t * 9) * 0.07]} armL={[0.35, 0, -0.35]} head={[0.12, 0.1, -0.1]} />
              <DizzyStars t={t} c={[5.0, 1.5, 2.4]} r={0.42} size={0.05} n={3} upright />
              <pointLight position={[4.0, 1.5, 4.0]} color="#fff4e0" intensity={1.4} distance={3.5} />
            </>
          ) : null}
          {["cb-crosswalk", "cb-truck", "cb-pull", "cb-claps", "cb-math"].includes(shot) ? (
            (() => {
              const steps = shot === "cb-crosswalk" ? ramp(b(0, 1.6), 0.8) : 1;
              const pull = shot === "cb-pull" ? ramp(b(0, 0.25), 0.35) : shot === "cb-claps" || shot === "cb-math" ? 1 : 0;
              // Max lunges, grabs the jacket, and both come back together
              const lunge = shot === "cb-pull" ? ramp(b(0, 0.25) - 0.65, 0.5) : 0;
              const grabX = 5.5 - lunge * 1.75 + pull * 1.6;
              const manX = 4.6 - steps * 1.6 + pull * (shot === "cb-pull" ? 1.6 : 1.1);
              return (
                <>
                  <Person c={YELLOWMAN} stretch={shot === "cb-pull" ? [1, 1 - hop(t, b(0, 0.25), 0.35, 0.12), 1 + hop(t, b(0, 0.25), 0.35, 0.7)] : undefined} p={[manX, 0.12 - (manX < 3.9 ? 0.12 : 0), 0.1]} rotY={-Math.PI / 2 + (pull > 0.5 ? 0.6 : 0)} s={0.95} face={pull > 0 ? "shocked" : "nervous"} t={t} walk={shot === "cb-crosswalk" && steps > 0 && steps < 1 ? 0.5 : 0} phase={6} armR={shot === "cb-claps" || shot === "cb-math" ? undefined : PHONE_ARM_R} head={pull > 0 ? [0, 0.4, 0] : [0.42, 0, 0]}>
                    {shot === "cb-claps" || shot === "cb-math" ? null : <HeldPhone p={[0.1, 1.2, 0.56]} screen={<RB s={[0.21, 0.4, 0.004]} r={0.002} m={clay("#bfdbfe", "#60a5fa", 0.8, 0.3)} />} />}
                  </Person>
                  <Person
                    c={MAX}
                    p={[shot === "cb-math" || shot === "cb-claps" ? 5.2 : grabX, grabX < 3.9 ? 0 : 0.12, shot === "cb-math" || shot === "cb-claps" ? 0 : shot === "cb-crosswalk" ? -2.4 : -0.7 + lunge * 0.75]}
                    rotY={shot === "cb-math" || shot === "cb-claps" ? 0 : -Math.PI / 2 + 0.4}
                    s={MAX_S}
                    face={shot === "cb-claps" ? "relief" : shot === "cb-math" ? (t > b(0, 0.6) ? "shocked" : "relief") : shot === "cb-crosswalk" ? "nervous" : "terrified"}
                    t={t}
                    talk={maxTalk}
                    sweat={shot === "cb-pull"}
                    gasp={shot === "cb-pull"}
                    walk={lunge > 0 && lunge < 1 ? 1.1 : 0}
                    phase={14}
                    armL={shot === "cb-pull" ? [-1.45, 0, 0.2] : undefined}
                    armR={shot === "cb-pull" ? [-1.45, 0, -0.2] : undefined}
                  />
                  {shot === "cb-claps"
                    ? [
                        [3.4, 2.0, 2.6, "#f783ac", "#8d5524"],
                        [5.95, 1.0, -2.5, "#4dabf7", "#f5cd47"],
                        [4.6, -1.4, 0.2, "#ffa94d", "#c68642"],
                        [6.0, -1.2, -0.7, "#69db7c", "#f5cd47"],
                        [5.3, -2.4, 0, "#9775fa", "#f5cd47"],
                      ].map(([x, z, r, c, sk], i) => (
                        <Person
                          key={i}
                          c={{ skin: sk as string, torso: c as string, pants: "#343a40", hair: i % 2 ? "#111111" : "#6b4423" }}
                          p={[x as number, 0.12, z as number]}
                          rotY={r as number}
                          t={t}
                          face="relief"
                          armL={[-1.3, 0, 0.55 + Math.sin(t * 16 + i) * 0.3]}
                          armR={[-1.3, 0, -0.55 - Math.sin(t * 16 + i) * 0.3]}
                        />
                      ))
                    : null}
                  {shot === "cb-truck" ? <Truck x={2.0} z={-20 + t * 14} /> : null}
                  {shot === "cb-pull" ? <Truck x={2.0} z={-4.3 - 10 * (b(0, 0.25) + 0.3 - t)} /> : null}
                  <pointLight position={[4.0, 2.3, 1.6]} color="#fff4e0" intensity={1.8} distance={5} />
                </>
              );
            })()
          ) : null}
          {shot === "cb-tomorrow" ? (
            <>
              <Person c={MAX} p={[4.5, 0.12, 0]} rotY={-Math.PI / 2 + 0.25} s={MAX_S} face="nervous" t={t} talk={maxTalk} armR={PHONE_ARM_R} head={[0.4, 0, 0]}>
                <HeldPhone p={[0.1, 1.2, 0.56]} screen={<RB s={[0.21, 0.4, 0.004]} r={0.002} m={clay("#bfdbfe", "#60a5fa", 1, 0.3)} />} />
              </Person>
              {/* somebody behind him reaching for his hood */}
              <Person
                c={{ skin: "#1a1a22", torso: "#34344a", pants: "#26263a", hair: "#15151d", hood: true, shoes: "#1a1a22" }}
                noFace
                p={[5.85 - ramp(b(0, 1.5) - 0.9, 1.4) * 0.5, 0.12, 0.1]}
                rotY={-Math.PI / 2}
                s={0.96}
                face="nervous"
                t={t}
                armR={[-0.2 - ramp(b(0, 1.5) - 0.9, 1.1) * 1.3, 0, 0]}
                armL={[-0.2, 0, 0.1]}
              />
              <pointLight position={[5.7, 2.2, 1.8]} color="#8fa8ff" intensity={3} distance={4} />
              <pointLight position={[4.0, 1.8, 0.6]} color="#ffb070" intensity={2.4} distance={4} />
            </>
          ) : null}
          {shot === "cb-empty" ? <pointLight position={[0.6, 1.2, -20]} color="#9fb4ff" intensity={0.8} distance={20} /> : null}
          {shot === "cb-vision" ? <pointLight position={[4.6, 3.6, 4.2]} color="#ffb020" intensity={2} distance={4} /> : null}
        </>
      ) : null}
    </ThreeCanvas>
  );
};
