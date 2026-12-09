import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, Glow, makeGlowTexture } from "./SpaceScene3D";
import { ArmPose, Ball, Cam, Face, RB, V3, canvasTex, clay, lerpCam } from "./BusScene3D";
import { Person, PersonCfg, Plane, basic, std } from "./CidaScene3D";

/**
 * "The Locker That Was Never Opened" — night school hallway horror set (clay style).
 * One corridor of lockers, locker 13 on the left wall, Mia (16) with her phone as the
 * only warm-cold light source. Deterministic: everything derives from useCurrentFrame().
 */

export type LockerShot =
  | "hall-wide"
  | "locker13"
  | "mia-phone"
  | "walk-behind"
  | "phone-open-it"
  | "look-around"
  | "stop-front"
  | "knock"
  | "mia-ask"
  | "phone-dont-ask"
  | "open"
  | "inside-phone"
  | "photo-reveal"
  | "from-inside"
  | "turn-around"
  | "door-slam"
  | "end-dark"
  // "The Tape in Locker 13"
  | "tape-floor"
  | "walkman-play"
  | "mia-listen"
  | "mia-voice"
  | "walkman-reels"
  | "tape-label"
  | "stairs-door"
  | "bell"
  | "run"
  | "shoes"
  | "mia-pocket"
  | "pocket-tape"
  | "locker-tapes"
  | "tapes-close"
  | "from-inside-tape"
  // "The Voice in Locker 13"
  | "v-empty"
  | "v-lights";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// corridor layout: runs along z, lockers on both walls
const HALF = 1.62; // wall x
const LX = 1.38; // locker centre x (abs)
const LD = 0.45; // locker depth
const LW = 0.44; // locker width (along z)
const LH = 1.85;
const L13Z = -6.0;
const FACE_X = -LX + LD / 2; // front face of the left lockers

// ---------------------------------------------------------------- textures
const lockerTex = (key: string, base: string) =>
  canvasTex(`lk${key}`, 128, 512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 512);
    // vents top + bottom
    g.fillStyle = "rgba(0,0,0,0.55)";
    for (let i = 0; i < 5; i++) {
      g.fillRect(28, 40 + i * 14, 72, 6);
      g.fillRect(28, 430 + i * 14, 72, 6);
    }
    // edge shading
    g.strokeStyle = "rgba(0,0,0,0.35)";
    g.lineWidth = 6;
    g.strokeRect(3, 3, 122, 506);
    // handle
    g.fillStyle = "#c9ced6";
    g.fillRect(96, 230, 12, 60);
    // scratches
    g.strokeStyle = "rgba(255,255,255,0.12)";
    g.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(10 + i * 19, 160 + i * 31);
      g.lineTo(30 + i * 15, 175 + i * 33);
      g.stroke();
    }
  });

const numTex = (n: number, red = false) =>
  canvasTex(`ln${n}${red}`, 128, 80, (g) => {
    g.fillStyle = red ? "#2a0d0d" : "#e8e4d8";
    g.fillRect(0, 0, 128, 80);
    g.fillStyle = red ? "#ff3b3b" : "#1b1b1b";
    g.font = "bold 58px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 64, 44);
  });

const tapeTex = () =>
  canvasTex("tape", 512, 64, (g) => {
    g.fillStyle = "#f2c230";
    g.fillRect(0, 0, 512, 64);
    g.fillStyle = "#151515";
    g.font = "bold 34px Arial";
    g.textBaseline = "middle";
    g.fillText("DO NOT OPEN  ·  DO NOT OPEN", 12, 34);
  });

const exitTex = () =>
  canvasTex("exit", 256, 96, (g) => {
    g.fillStyle = "#0d3a1c";
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = "#5dff8a";
    g.font = "bold 64px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("EXIT", 128, 52);
  });

const floorTex = () => {
  const t = canvasTex("lkfloor", 256, 256, (g) => {
    g.fillStyle = "#3a4048";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#2a2f36";
    g.fillRect(0, 0, 128, 128);
    g.fillRect(128, 128, 128, 128);
    g.strokeStyle = "rgba(0,0,0,0.25)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, 256, 256);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 14);
  return t;
};

type Screen = "open-it" | "dont-ask" | "ring" | "photo" | "lock" | "off";

/** draw Mia seen through locker vents (the photo taken from inside) */
const drawPhoto = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const bg = g.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, "#1a2230");
  bg.addColorStop(1, "#0a0d12");
  g.fillStyle = bg;
  g.fillRect(x, y, w, h);
  // phone glow on her face
  const glow = g.createRadialGradient(x + w / 2, y + h * 0.45, 4, x + w / 2, y + h * 0.45, w * 0.55);
  glow.addColorStop(0, "rgba(190,220,255,0.55)");
  glow.addColorStop(1, "rgba(190,220,255,0)");
  g.fillStyle = glow;
  g.fillRect(x, y, w, h);
  // girl: hoodie + head + ponytail
  g.fillStyle = "#c99a2e";
  g.beginPath();
  g.ellipse(x + w / 2, y + h * 0.92, w * 0.36, h * 0.3, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#2a1a14";
  g.beginPath();
  g.ellipse(x + w / 2 + w * 0.17, y + h * 0.5, w * 0.06, h * 0.12, 0.4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#c98f68";
  g.beginPath();
  g.arc(x + w / 2, y + h * 0.47, w * 0.17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#2a1a14";
  g.beginPath();
  g.arc(x + w / 2, y + h * 0.43, w * 0.175, Math.PI, Math.PI * 2);
  g.fill();
  // wide eyes
  g.fillStyle = "#fff";
  [-1, 1].forEach((s) => {
    g.beginPath();
    g.arc(x + w / 2 + s * w * 0.06, y + h * 0.48, w * 0.028, 0, Math.PI * 2);
    g.fill();
  });
  g.fillStyle = "#111";
  [-1, 1].forEach((s) => {
    g.beginPath();
    g.arc(x + w / 2 + s * w * 0.06, y + h * 0.48, w * 0.013, 0, Math.PI * 2);
    g.fill();
  });
  // vent slats in front (dark bars)
  g.fillStyle = "rgba(8,10,14,0.96)";
  for (let k = 0; k < 9; k++) g.fillRect(x, y + k * (h / 9), w, h / 9 - h / 22);
  g.restore();
};

const phoneTex = (kind: Screen) =>
  canvasTex(`lkphone-${kind}`, 512, 1024, (g) => {
    g.fillStyle = "#06080c";
    g.fillRect(0, 0, 512, 1024);
    if (kind === "off") return;
    if (kind === "photo") {
      g.fillStyle = "#e9eef7";
      g.font = "bold 40px Arial";
      g.textAlign = "center";
      g.fillText("New photo · now", 256, 90);
      drawPhoto(g, 30, 140, 452, 720);
      g.fillStyle = "#ff4d4d";
      g.font = "bold 44px Arial";
      g.fillText("11:47 PM", 256, 940);
      return;
    }
    // lock screen
    const bg = g.createLinearGradient(0, 0, 0, 1024);
    bg.addColorStop(0, "#1b2240");
    bg.addColorStop(1, "#07090f");
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 1024);
    g.fillStyle = "#e9eef7";
    g.textAlign = "center";
    g.font = "200 150px Arial";
    g.fillText("11:47", 256, 230);
    g.font = "34px Arial";
    g.fillText("Tuesday, December 8", 256, 290);
    if (kind === "ring") {
      g.font = "bold 50px Arial";
      g.fillText("Unknown", 256, 470);
      g.font = "34px Arial";
      g.fillStyle = "#9fb0d0";
      g.fillText("incoming call…", 256, 520);
      g.fillStyle = "#e5484d";
      g.beginPath();
      g.arc(140, 820, 62, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#30a46c";
      g.beginPath();
      g.arc(372, 820, 62, 0, Math.PI * 2);
      g.fill();
      return;
    }
    const card = (y: number, text: string) => {
      g.fillStyle = "rgba(235,240,250,0.94)";
      g.beginPath();
      g.roundRect(24, y, 464, 170, 28);
      g.fill();
      g.fillStyle = "#e5484d";
      g.beginPath();
      g.roundRect(46, y + 22, 56, 56, 14);
      g.fill();
      g.textAlign = "left";
      g.fillStyle = "#4a5160";
      g.font = "bold 30px Arial";
      g.fillText("UNKNOWN", 120, y + 60);
      g.font = "28px Arial";
      g.textAlign = "right";
      g.fillText("now", 464, y + 60);
      g.textAlign = "left";
      g.fillStyle = "#c41e2a";
      g.font = "bold 58px Arial";
      g.fillText(text, 50, y + 138);
    };
    if (kind === "open-it") card(380, "OPEN IT.");
    if (kind === "dont-ask") {
      card(380, "OPEN IT.");
      card(570, "DON'T ASK.");
      card(760, "OPEN.");
    }
  });

const HAND = "'Segoe Script', 'Brush Script MT', 'Comic Sans MS', cursive";
const tapeLabelTex = (main: string, sub = "", scratches = 0) =>
  canvasTex(`tl${main}${sub}${scratches}`, 256, 104, (g) => {
    g.fillStyle = "#efe6cf";
    g.fillRect(0, 0, 256, 104);
    g.fillStyle = "#c8323a";
    g.fillRect(0, 0, 256, 14);
    g.strokeStyle = "rgba(60,60,90,0.35)";
    g.lineWidth = 1;
    [44, 70].forEach((y) => {
      g.beginPath();
      g.moveTo(10, y);
      g.lineTo(246, y);
      g.stroke();
    });
    g.fillStyle = "#1d2a6b";
    g.textAlign = "center";
    g.font = `bold ${sub ? 40 : 50}px ${HAND}`;
    g.fillText(main, 128, sub ? 56 : 72);
    if (sub) {
      g.font = `26px ${HAND}`;
      g.fillText(sub, scratches ? 92 : 128, 92);
    }
    // tally scratches gouged across the label (one per restarted day)
    g.strokeStyle = "#7a1d22";
    g.lineWidth = 5;
    g.lineCap = "round";
    for (let k = 0; k < scratches; k++) {
      g.beginPath();
      g.moveTo(186 + k * 15, 72);
      g.lineTo(180 + k * 15, 100);
      g.stroke();
    }
  });

const stairsTex = () =>
  canvasTex("stairs", 256, 80, (g) => {
    g.fillStyle = "#1c2a3a";
    g.fillRect(0, 0, 256, 80);
    g.fillStyle = "#e9eef7";
    g.font = "bold 44px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("STAIRS", 128, 44);
  });

/** cassette tape, label facing local +z */
const Cassette: React.FC<{ label: string; sub?: string; scratches?: number; p?: V3; rot?: V3; s?: number }> = ({ label, sub, scratches = 0, p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={[s, s, s]}>
    <RB s={[0.1, 0.064, 0.012]} r={0.004} c="#16171b" />
    <Plane w={0.088} h={0.036} m={std(`tl${label}${sub ?? ""}${scratches}`, tapeLabelTex(label, sub, scratches), { roughness: 0.8 })} p={[0, 0.008, 0.0063]} />
    {[-1, 1].map((sd) => (
      <Ball key={sd} r={0.007} c="#050505" p={[sd * 0.022, -0.017, 0.0055]} s={[1, 1, 0.2]} />
    ))}
  </group>
);

/** yellow sports walkman; front window shows the reels */
const Walkman: React.FC<{ t: number; playing: number; pressed: number; p?: V3; rot?: V3; s?: number; label?: string }> = ({ t, playing, pressed, p, rot, s = 1, label = "DEC 9" }) => (
  <group position={p} rotation={rot} scale={[s, s, s]}>
    <RB s={[0.12, 0.085, 0.034]} r={0.01} c="#e3b521" />
    <RB s={[0.084, 0.044, 0.004]} r={0.004} m={clay("#2a2f38", "#0d1a2a", 0.25, 0.25)} p={[0, 0.006, 0.0175]} />
    <Plane w={0.07} h={0.022} m={std(`wmlabel${label}`, tapeLabelTex(label), { roughness: 0.8 })} p={[0, 0.016, 0.0182]} />
    {[-1, 1].map((sd) => (
      <group key={sd} position={[sd * 0.021, -0.006, 0.0185]} rotation={[0, 0, -t * 9 * playing]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={clay("#f2f2f2")}>
          <cylinderGeometry args={[0.009, 0.009, 0.003, 12]} />
        </mesh>
        {[0, 1, 2].map((k) => (
          <RB key={k} s={[0.003, 0.012, 0.004]} r={0.001} c="#222" rot={[0, 0, (k * Math.PI * 2) / 3]} />
        ))}
      </group>
    ))}
    {[-0.036, -0.012, 0.012, 0.036].map((x, i) => (
      <RB key={x} s={[0.02, 0.012, 0.022]} r={0.003} c={i === 1 ? "#3aa856" : "#9aa1ab"} p={[x, 0.047 - (i === 1 ? pressed * 0.006 : 0), 0]} />
    ))}
    <Ball r={0.006} c="#ff3b3b" m={clay("#ff3b3b", "#ff2020", playing * 1.5)} p={[0.048, 0.032, 0.0175]} />
  </group>
);

const TAPE_DATES = Array.from({ length: 66 }).map((_, i) => (i < 22 ? `DEC ${10 + i}` : i < 53 ? `JAN ${i - 21}` : `FEB ${i - 52}`));

// ---------------------------------------------------------------- props
const Phone: React.FC<{ screen: Screen; p: V3; rot?: V3; s?: number; light?: number }> = ({ screen, p, rot, s = 1, light = 1 }) => (
  <group position={p} rotation={rot} scale={[s, s, s]}>
    <RB s={[0.078, 0.158, 0.01]} r={0.008} c="#14161b" />
    <Plane w={0.07} h={0.145} m={basic(`ph${screen}`, phoneTex(screen))} p={[0, 0, 0.0055]} />
    {light > 0 && screen !== "off" ? <pointLight position={[0, 0, 0.12]} color="#bcd6ff" intensity={1.6 * light} distance={1.6} decay={1.6} /> : null}
  </group>
);

/** generic closed locker; front faces local +z */
const Locker: React.FC<{ n?: number; base: string }> = ({ n, base }) => (
  <group>
    <RB s={[LW - 0.02, LH, LD]} r={0.015} m={std(`lkb${base}`, lockerTex(base, base), { roughness: 0.55, metalness: 0.2 })} p={[0, 0.1 + LH / 2, 0]} />
    {n !== undefined ? <Plane w={0.11} h={0.068} m={std(`lkn${n}`, numTex(n))} p={[0, 1.78, LD / 2 + 0.003]} /> : null}
  </group>
);

/** locker 13: hollow body, real vent slats, hinged door, phone inside */
const Locker13: React.FC<{ open: number; jolt: number; screen: Screen; ring: number; t: number; tapes?: boolean; empty?: boolean }> = ({ open, jolt, screen, ring, t, tapes = false, empty = false }) => {
  const col = "#2f5468";
  const m = clay(col, "#000", 0, 0.55);
  const inner = clay("#0c0f13", "#000", 0, 0.9);
  const W = LW - 0.02;
  const doorY0 = 0.12;
  const doorH = LH - 0.04;
  const slats = 7;
  const ventY0 = 1.32;
  const ventY1 = 1.66;
  const shake = jolt * 0.02;
  const glowT = makeGlowTexture("rgba(255,255,255,1)", "rgba(140,190,255,0.3)", "lkphoneglow");
  return (
    <group>
      {/* body panels */}
      <RB s={[W, LH, 0.02]} r={0.005} m={inner} p={[0, 0.1 + LH / 2, -LD / 2 + 0.01]} />
      {[-1, 1].map((sd) => (
        <RB key={sd} s={[0.02, LH, LD]} r={0.005} m={m} p={[(sd * (W - 0.02)) / 2, 0.1 + LH / 2, 0]} />
      ))}
      <RB s={[W, 0.02, LD]} r={0.005} m={m} p={[0, 0.1 + LH, 0]} />
      <RB s={[W, 0.02, LD]} r={0.005} m={inner} p={[0, 0.12, 0]} />
      <RB s={[W - 0.04, 0.015, LD - 0.04]} r={0.005} m={inner} p={[0, 1.5, 0]} />
      {tapes
        ? TAPE_DATES.map((d, i) => {
            const row = Math.floor(i / 3);
            const col = i % 3;
            const y = row < 18 ? 0.17 + row * 0.074 : 1.56 + (row - 18) * 0.074;
            return <Cassette key={d} label={d} p={[(col - 1) * 0.112, y, -LD / 2 + 0.06 + (row % 2) * 0.02]} rot={[-0.08, 0, ((i * 37) % 7) * 0.012 - 0.036]} />;
          })
        : null}
      {tapes ? <pointLight position={[0, 1.0, LD / 2 + 0.25]} color="#ffd9a0" intensity={0.9} distance={1.6} /> : null}
      {empty && open > 0.3 ? <pointLight position={[0, 1.2, LD / 2 + 0.3]} color="#9fb4ff" intensity={1.1} distance={1.4} /> : null}
      {/* phone leaning against the back wall */}
      <group position={[Math.sin(t * 60) * 0.004 * ring, 0, 0]} visible={!tapes && !empty}>
        <Phone screen={screen} p={[0, 0.98, -LD / 2 + 0.06]} rot={[-0.18, 0, 0]} light={0.4 + ring * 0.8} />
      </group>
      {screen !== "off" && !tapes && !empty ? <Glow tex={glowT} position={[0, 0.98, -LD / 2 + 0.1]} size={0.35 + ring * 0.15 * (1 + Math.sin(t * 10))} color="#9ec5ff" opacity={0.5} /> : null}
      {/* door, hinged on the local -x edge */}
      <group position={[-W / 2, 0, LD / 2]} rotation={[0, -open * 1.85 - shake, 0]}>
        <group position={[W / 2, 0, 0.01]}>
          {/* lower solid panel, top strip */}
          <RB s={[W, ventY0 - doorY0, 0.02]} r={0.005} m={m} p={[0, (doorY0 + ventY0) / 2, 0]} />
          <RB s={[W, doorY0 + doorH - ventY1, 0.02]} r={0.005} m={m} p={[0, (ventY1 + doorY0 + doorH) / 2, 0]} />
          {/* vent frame sides */}
          {[-1, 1].map((sd) => (
            <RB key={sd} s={[0.07, ventY1 - ventY0, 0.02]} r={0.004} m={m} p={[(sd * (W - 0.07)) / 2, (ventY0 + ventY1) / 2, 0]} />
          ))}
          {Array.from({ length: slats }).map((_, k) => (
            <RB key={k} s={[W - 0.12, 0.018, 0.03]} r={0.004} m={inner} p={[0, ventY0 + ((k + 0.5) * (ventY1 - ventY0)) / slats, 0]} rot={[0.5, 0, 0]} />
          ))}
          <Plane w={0.11} h={0.068} m={std("lkn13", numTex(13, true))} p={[0, 1.78, 0.012]} />
          <RB s={[0.025, 0.12, 0.02]} r={0.006} c="#9aa1ab" p={[W / 2 - 0.06, 0.95, 0.02]} />
          {/* old tape across the door */}
          <Plane w={0.6} h={0.07} m={std("tape", tapeTex(), { side: THREE.DoubleSide })} p={[0, 1.05, 0.013]} rot={[0, 0, 0.55]} />
          <Plane w={0.6} h={0.07} m={std("tape", tapeTex(), { side: THREE.DoubleSide })} p={[0, 1.05, 0.014]} rot={[0, 0, -0.55]} />
        </group>
      </group>
    </group>
  );
};

/** flicker that is deterministic in time */
const flicker = (t: number, seed: number) => {
  const a = Math.sin(t * 23.1 + seed * 7.3) + Math.sin(t * 7.7 + seed * 1.9) * 0.8 + Math.sin(t * 51.3 + seed);
  return a > 1.6 ? 0.15 : 1;
};

const Corridor: React.FC<{ t: number; lightsOff: number; bellK?: number; morning?: boolean }> = ({ t, lightsOff, bellK = 0, morning = false }) => {
  const panelGlow = makeGlowTexture("rgba(255,255,255,1)", "rgba(170,200,255,0.25)", "lkpanel");
  const exitGlow = makeGlowTexture("rgba(255,255,255,1)", "rgba(80,255,130,0.35)", "lkexit");
  const lockers = useMemo(() => {
    const out: { side: number; z: number; n: number; base: string }[] = [];
    for (let k = -14; k <= 18; k++) {
      const z = L13Z + k * LW;
      if (k !== 0) out.push({ side: -1, z, n: 13 + k, base: k % 7 === 3 ? "#3b6178" : "#335a70" });
      out.push({ side: 1, z, n: 60 + k, base: k % 5 === 2 ? "#3b6178" : "#335a70" });
    }
    return out;
  }, []);
  const panels = [2.5, -1.5, -5.5, -9.5, -13.5];
  return (
    <group>
      <Plane w={HALF * 2} h={24} m={std("lkfloor", floorTex(), { roughness: 0.35, metalness: 0.1 })} p={[0, 0, -6]} rot={[-Math.PI / 2, 0, 0]} />
      <RB s={[HALF * 2, 0.1, 24]} r={0.02} c="#20252c" p={[0, 3.0, -6]} />
      {[-1, 1].map((sd) => (
        <RB key={sd} s={[0.1, 3.2, 24]} r={0.02} c="#3d4552" p={[sd * HALF, 1.5, -6]} />
      ))}
      {/* end wall with exit doors + back wall */}
      <RB s={[HALF * 2, 3.2, 0.1]} r={0.02} c="#3d4552" p={[0, 1.5, -17.5]} />
      {[-0.42, 0.42].map((x) => (
        <RB key={x} s={[0.8, 2.1, 0.06]} r={0.02} c="#4c5866" p={[x, 1.05, -17.42]} />
      ))}
      <Plane w={0.6} h={0.22} m={basic("exit", exitTex())} p={[0, 2.35, -17.4]} />
      <Glow tex={exitGlow} position={[0, 2.35, -17.3]} size={1.6} color="#5dff8a" opacity={0.55} />
      <pointLight position={[0, 2.2, -16.8]} color="#40ff80" intensity={1.6} distance={4} />
      <RB s={[HALF * 2, 3.2, 0.1]} r={0.02} c="#3d4552" p={[0, 1.5, 5.6]} />
      {/* stairwell door on the right wall, ajar, pitch black behind */}
      <group position={[HALF - 0.06, 0, -14.4]} rotation={[0, -Math.PI / 2, 0]}>
        <RB s={[1.0, 2.25, 0.08]} r={0.01} c="#1c2026" p={[0, 1.12, -0.02]} />
        <mesh position={[0, 1.08, 0.025]}>
          <planeGeometry args={[0.86, 2.1]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
        <group position={[-0.43, 0, 0.04]} rotation={[0, 0.55, 0]}>
          <RB s={[0.86, 2.1, 0.05]} r={0.01} c="#6f7b8c" p={[0.43, 1.06, 0]} />
          <RB s={[0.06, 0.12, 0.03]} r={0.008} c="#9aa1ab" p={[0.78, 1.0, 0.04]} />
        </group>
        <Plane w={0.5} h={0.16} m={basic("stairs", stairsTex())} p={[0, 2.42, 0.03]} />
      </group>
      {/* school bell on the left wall */}
      <group position={[-HALF + 0.06, 2.62, -8.2]} rotation={[0, Math.PI / 2, 0]}>
        <RB s={[0.16, 0.16, 0.04]} r={0.01} c="#2a2a2a" />
        <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={clay("#c42a2a", "#300000", 0.2, 0.35)}>
          <sphereGeometry args={[0.12, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <group position={[0, -0.11, 0.07]} rotation={[0, 0, Math.sin(t * 70) * 0.5 * bellK]}>
          <Ball r={0.025} c="#9aa1ab" p={[0, 0.02, 0.05]} />
        </group>
      </group>
      {/* lockers */}
      {lockers.map((l) => (
        <group key={`${l.side}${l.z}`} position={[l.side * LX, 0, l.z]} rotation={[0, (-l.side * Math.PI) / 2, 0]}>
          <Locker n={l.n} base={l.base} />
        </group>
      ))}
      {/* fluorescent panels: most dead, a couple flickering */}
      {panels.map((z, i) => {
        const on = (morning ? 1 : i === 1 || i === 3 ? flicker(t, i) : i === 4 ? 0 : i === 0 ? 0.6 : 0.85) * (1 - lightsOff);
        return (
          <group key={z} position={[0, 2.94, z]}>
            <RB s={[0.5, 0.04, 1.2]} r={0.01} m={clay("#dfe8f5", "#cfe0ff", on * 1.4)} />
            {on > 0.2 ? <Glow tex={panelGlow} position={[0, -0.1, 0]} size={1.8} color="#cfe0ff" opacity={0.35 * on} /> : null}
            {on > 0 ? <pointLight position={[0, -0.4, 0]} color={morning ? "#e8eef8" : "#b9ccff"} intensity={(morning ? 3.4 : 2.2) * on} distance={morning ? 8 : 5.5} decay={1.5} /> : null}
          </group>
        );
      })}
      {/* moonlight from a high window */}
      <directionalLight position={[3, 5, 2]} intensity={(morning ? 0.9 : 0.25) * (1 - lightsOff * 0.6)} color={morning ? "#c9d6ea" : "#7f9cff"} />
    </group>
  );
};

// ---------------------------------------------------------------- main
const MIA: PersonCfg = { head: "woman", skin: "#c98f68", hair: "#4a2e22", top: "#d9a531", bottom: "#33466b", shoes: "#eeeeee", scale: 0.92 };
const PHONE_ARM: ArmPose = { sx: -1.1, sz: 0.1, ex: -1.0 };
const REACH: ArmPose = { sx: -1.45, sz: 0.05, ex: -0.25 };

export const LockerScene3D: React.FC<{
  shot: LockerShot;
  durationInFrames?: number;
  faces?: Record<string, string>;
  beats?: number[];
  talk?: { who: string; startSec: number; endSec: number }[];
}> = ({ shot, durationInFrames, faces, beats = [], talk = [] }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames: compDur } = useVideoConfig();
  const dur = durationInFrames ?? compDur;
  const durSec = dur / fps;
  const t = frame / fps;
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const b = (i: number, d: number) => beats[i] ?? durSec * d;
  const ramp = (at: number, len: number) => interpolate(t, [at, at + len], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const fM = (faces?.mia ?? "surprised") as Face;
  // episode flags (carried in `faces` so the schema stays the same):
  // mood "morning" = restarted day, all lights on; prop "none" = no phone in hand; empty "1" = locker 13 empty;
  // label/sub/scratches = what the cassette label says
  const morning = faces?.mood === "morning";
  const noPhone = faces?.prop === "none";
  const empty13 = faces?.empty === "1" || shot === "v-empty";
  const LABEL = faces?.label ?? "DEC 9";
  const SUB = faces?.sub ?? (faces?.label ? undefined : "play me · M.");
  const SCR = Number(faces?.scratches ?? 0);
  const talking = talk.some((w) => t >= w.startSec && t <= w.endSec) ? 0.5 + 0.5 * Math.abs(Math.sin(t * 15)) : 0;

  const ASPECT = width / height;
  const frameBy = (look0: THREE.Vector3, look1: THREE.Vector3, dir: THREE.Vector3, w0: number, w1: number, fov = 50): Cam => {
    const w = w0 + (w1 - w0) * p;
    const dist = w / 2 / (Math.tan(((fov / 2) * Math.PI) / 180) * ASPECT);
    const look = look0.clone().lerp(look1, p);
    return { pos: look.clone().add(dir.clone().normalize().multiplyScalar(dist)), look, fov };
  };

  // ---- locker 13 state
  const knockTimes = [b(0, 0.3), b(0, 0.3) + 0.24, b(0, 0.3) + 0.48, b(1, 0.7), b(1, 0.7) + 0.24, b(1, 0.7) + 0.48];
  const jolt = shot === "knock" ? knockTimes.reduce((acc, k) => acc + (t >= k ? Math.exp(-(t - k) * 22) : 0), 0) : 0;
  const open13 =
    shot === "open"
      ? ramp(b(0, 0.35), 0.9)
      : ["inside-phone", "photo-reveal", "turn-around"].includes(shot)
        ? 1
        : shot === "door-slam"
          ? 1 - interpolate(t, [b(0, 0.7), b(0, 0.7) + 0.16], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) })
          : shot === "locker-tapes"
            ? interpolate(t, [b(0, 0.3), b(0, 0.3) + 1.6], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) })
            : shot === "tapes-close" || shot === "v-empty"
              ? 1
              : 0;
  const ringing = ["open", "inside-phone"].includes(shot) && !empty13 ? 1 : 0;
  const screen13: Screen = shot === "photo-reveal" ? "photo" : ["open", "inside-phone"].includes(shot) ? "ring" : shot === "turn-around" || shot === "door-slam" ? "photo" : "off";
  const lightsOff = shot === "end-dark" || shot === "tapes-close" || shot === "v-lights" ? ramp(b(0, shot === "tapes-close" ? 0.6 : 0.25), shot === "v-lights" ? 0.5 : 0.15) : 0;
  const tapesIn = ["locker-tapes", "tapes-close"].includes(shot);
  const bellK = shot === "bell" ? (t > b(0, 0.3) ? 1 : 0) : 0;
  const runZ = (k: number) => L13Z + 0.6 + k * 4.2;
  const SHOES_Z = runZ(1);

  // ---- camera
  const DOOR13 = v(FACE_X, 1.25, L13Z);
  const MIA_AT: V3 = [-0.55, 0, L13Z];
  const miaHead = v(-0.55, 1.68, L13Z);
  let cam: Cam;
  switch (shot) {
    case "hall-wide":
    case "v-lights":
      cam = lerpCam([v(0.35, 1.55, 4.6), v(-0.7, 1.15, -12), 52], [v(0.2, 1.5, 2.4), v(-0.7, 1.1, -12), 46], p);
      break;
    case "locker13":
      cam = frameBy(DOOR13.clone().add(v(0, 0.25, 0)), DOOR13.clone().add(v(0, 0.35, 0)), v(1, 0.05, 0.3), 1.05, 0.72);
      break;
    case "mia-phone": {
      const head = v(0, 1.68, 1.0);
      cam = frameBy(head.clone().add(v(0, -0.08, 0)), head, v(0.2, -0.12, -1), 0.95, 0.75);
      break;
    }
    case "walk-behind": {
      const z = 1.6 - p * 2.2;
      cam = { pos: v(0.45, 1.75, z + 1.7), look: v(-0.35, 1.25, z - 6), fov: 52 };
      break;
    }
    case "phone-open-it":
    case "phone-dont-ask":
      cam = frameBy(v(0, 1.2, 0.55), v(0, 1.2, 0.55), v(0, 0.7, 1), 0.36, 0.3);
      break;
    case "look-around": {
      const yaw = interpolate(t, [0, durSec], [0.15, -2.6], { ...clamp, easing: Easing.inOut(Easing.cubic) });
      const pos = v(0, 1.62, 1.0);
      cam = { pos, look: pos.clone().add(v(Math.sin(yaw), -0.05, -Math.cos(yaw))), fov: 58 };
      break;
    }
    case "stop-front":
      cam = lerpCam([v(0.95, 0.3, L13Z + 1.9), v(-0.8, 1.4, L13Z), 56], [v(0.85, 0.35, L13Z + 1.5), v(-0.8, 1.45, L13Z), 52], p);
      break;
    case "knock":
      cam = frameBy(DOOR13.clone().add(v(0, 0.1, 0)), DOOR13.clone().add(v(0, 0.15, 0)), v(1, 0.08, 0.2), 0.78, 0.62);
      break;
    case "mia-ask":
      cam = frameBy(miaHead.clone().add(v(0, -0.08, 0)), miaHead.clone().add(v(0, -0.03, 0)), v(-0.8, 0.05, 1), 0.85, 0.7, 70);
      break;
    case "open":
      cam = lerpCam([v(0.55, 1.8, L13Z + 1.25), v(-1.25, 1.15, L13Z), 52], [v(0.4, 1.75, L13Z + 1.0), v(-1.3, 1.1, L13Z), 48], p);
      break;
    case "inside-phone":
      cam = frameBy(v(-LX - 0.12, 1.0, L13Z), v(-LX - 0.14, 0.99, L13Z), v(1, 0.35, 0.12), 0.55, 0.4);
      break;
    case "photo-reveal":
      cam = frameBy(v(-LX - 0.155, 0.985, L13Z), v(-LX - 0.155, 0.985, L13Z), v(1, 0.18, 0.0), 0.19, 0.16, 45);
      break;
    case "from-inside":
    case "from-inside-tape":
      cam = lerpCam([v(-LX - 0.2, 1.5, L13Z), v(-0.55, 1.6, L13Z), 64], [v(-LX - 0.16, 1.5, L13Z), v(-0.55, 1.62, L13Z), 58], p);
      break;
    case "turn-around":
      cam = lerpCam([v(0.3, 1.55, L13Z - 5.2), v(-0.5, 1.35, L13Z), 46], [v(0.25, 1.5, L13Z - 4.6), v(-0.5, 1.35, L13Z), 42], p);
      break;
    case "door-slam":
      cam = frameBy(miaHead.clone().add(v(-0.15, -0.1, 0)), miaHead.clone().add(v(-0.15, -0.05, 0)), v(1, 0.02, 0.45), 1.15, 0.9, 65);
      break;
    case "tape-floor":
      cam = frameBy(v(FACE_X + 0.4, 0.05, L13Z + 0.1), v(FACE_X + 0.4, 0.05, L13Z + 0.1), v(0.9, 1.1, 0.7), 0.7, 0.42, 55);
      break;
    case "walkman-play":
    case "tape-label":
      cam = frameBy(v(0, 1.2, 0.55), v(0, 1.2, 0.55), v(0, 0.45, 1), shot === "tape-label" ? 0.22 : 0.34, shot === "tape-label" ? 0.17 : 0.27);
      break;
    case "walkman-reels":
      cam = frameBy(v(0, 1.2, 0.565), v(0, 1.2, 0.565), v(0.15, 0.2, 1), 0.2, 0.15);
      break;
    case "mia-listen":
      cam = frameBy(miaHead.clone().add(v(0, -0.2, 0)), miaHead.clone().add(v(0, -0.15, 0)), v(-0.45, 0.12, 1), 0.95, 0.8, 66);
      break;
    case "mia-voice":
      cam = frameBy(miaHead.clone().add(v(0, -0.05, 0)), miaHead.clone().add(v(0, -0.03, 0)), v(-0.9, 0.04, 1), 0.72, 0.56, 62);
      break;
    case "stairs-door":
      cam = lerpCam([v(-0.4, 1.55, -9.2), v(HALF, 1.2, -14.4), 48], [v(-0.2, 1.5, -11.2), v(HALF, 1.15, -14.4), 44], p);
      break;
    case "bell":
      cam = frameBy(v(-HALF + 0.15, 2.58, -8.2), v(-HALF + 0.15, 2.6, -8.2), v(1, -0.35, 0.45), 0.75, 0.55);
      break;
    case "run": {
      const z = runZ(p);
      cam = { pos: v(0.25, 1.45, z + 2.6), look: v(-0.2, 1.25, z - 0.5), fov: 52 };
      break;
    }
    case "shoes":
      cam = frameBy(v(-0.15, 0.12, SHOES_Z + 0.45), v(-0.15, 0.1, SHOES_Z + 0.55), v(0.7, 0.55, 1), 1.05, 0.85);
      break;
    case "mia-pocket":
      cam = frameBy(v(-0.15, 1.15, SHOES_Z), v(-0.15, 1.2, SHOES_Z), v(0.25, 0.05, 1), 1.25, 1.05, 55);
      break;
    case "pocket-tape":
      cam = frameBy(v(-0.15, 1.15, SHOES_Z + 0.4), v(-0.15, 1.15, SHOES_Z + 0.4), v(0.05, 0.3, 1), 0.24, 0.19);
      break;
    case "locker-tapes":
      cam = lerpCam([v(0.75, 1.7, L13Z + 1.9), v(-1.2, 1.15, L13Z), 52], [v(0.45, 1.6, L13Z + 1.2), v(-1.25, 1.1, L13Z), 46], p);
      break;
    case "tapes-close":
    case "v-empty":
      cam = frameBy(v(-LX - 0.08, 1.05, L13Z), v(-LX - 0.1, 1.15, L13Z), v(1, 0.1, 0.15), 0.62, 0.46);
      break;
    case "end-dark":
    default:
      cam = lerpCam([v(0.5, 1.5, L13Z + 5.5), v(-1.0, 1.15, L13Z), 48], [v(0.4, 1.5, L13Z + 4.6), v(-1.05, 1.15, L13Z), 44], p);
      break;
  }

  // ---- Mia
  const people: React.ReactNode[] = [];
  const handPhone = (screen: Screen, light = 1) => noPhone ? null : <Phone screen={screen} p={[0.05, 1.18, 0.33]} rot={[-0.9, 0, 0]} s={0.92} light={light} />;
  if (shot === "mia-phone") {
    people.push(
      <group key="m" position={[0, 0, 1.0]} rotation={[0, Math.PI, 0]}>
        <Person cfg={MIA} t={t} face={fM} armR={PHONE_ARM} armL={{ sx: -0.9, sz: 0.25, ex: -1.1 }} headPitch={0.2} talk={talking} />
        {handPhone("open-it", 1.3)}
      </group>,
    );
  }
  if (shot === "walk-behind") {
    const z = 1.6 - p * 2.2;
    people.push(
      <group key="m" position={[-0.1, 0, z]} rotation={[0, Math.PI, 0]}>
        <Person cfg={MIA} t={t} face={fM} walk={0.7} armR={PHONE_ARM} seed={2} />
        {handPhone("off", 0)}
        <pointLight position={[0.05, 1.25, 0.6]} color="#dfe9ff" intensity={2.6} distance={5} />
        <pointLight position={[0.3, 2.0, -0.9]} color="#8fa6ff" intensity={1.4} distance={3} />
      </group>,
    );
  }
  if (["phone-open-it", "phone-dont-ask"].includes(shot)) {
    const buzz = t > b(0, 0.25) ? Math.exp(-(t - b(0, 0.25)) * 3) : 0;
    const shown = t > b(0, 0.25) - 0.05;
    const scr: Screen = !shown ? (shot === "phone-dont-ask" ? "open-it" : "lock") : shot === "phone-dont-ask" ? "dont-ask" : "open-it";
    people.push(
      <group key="ph" position={[Math.sin(t * 90) * 0.006 * buzz, 1.2, 0.55]} rotation={[-0.62, 0, Math.sin(t * 70) * 0.03 * buzz]}>
        <Phone screen={scr} p={[0, 0, 0]} s={1.4} light={1.5} />
        {[-1, 1].map((sd) => (
          <Ball key={sd} r={0.03} c={MIA.skin} p={[sd * 0.065, -0.04, 0.02]} s={[0.8, 1.4, 0.8]} />
        ))}
        {[-1, 1].map((sd) => (
          <mesh key={`s${sd}`} position={[sd * 0.11, -0.17, -0.06]} rotation={[0.9, 0, -sd * 0.35]} material={clay(MIA.top)}>
            <capsuleGeometry args={[0.045, 0.2, 6, 12]} />
          </mesh>
        ))}
      </group>,
    );
  }
  const atLocker = ["stop-front", "mia-ask", "open", "from-inside", "from-inside-tape"].includes(shot);
  if (atLocker) {
    const reach = shot === "open" ? ramp(b(0, 0.35) - 0.5, 0.45) * (1 - ramp(b(0, 0.35) + 0.5, 0.5)) : 0;
    const arm: ArmPose = { sx: PHONE_ARM.sx + (REACH.sx - PHONE_ARM.sx) * reach, sz: 0.1, ex: PHONE_ARM.ex + (REACH.ex - PHONE_ARM.ex) * reach };
    people.push(
      <group key="m" position={MIA_AT} rotation={[0, -Math.PI / 2, 0]}>
        <Person cfg={MIA} t={t} face={fM} armR={arm} armL={{ sx: -0.25, sz: 0.15, ex: -0.4 }} headPitch={shot === "stop-front" ? -0.05 : 0.02} talk={talking} />
        {shot === "from-inside-tape" ? <Walkman t={t} playing={1} pressed={1} p={[0.03, 1.2, 0.34]} rot={[-0.5, 0, 0]} s={1.1} label={LABEL} /> : handPhone("off", 0)}
        <pointLight position={[0.05, 1.25, 0.6]} color="#cfe0ff" intensity={1.8} distance={2.2} />
      </group>,
    );
  }
  if (shot === "turn-around" || shot === "door-slam") {
    const turn = shot === "turn-around" ? ramp(b(0, 0.15), 0.7) : 1;
    people.push(
      <group key="m" position={MIA_AT} rotation={[0, shot === "door-slam" ? Math.PI / 2 : -Math.PI / 2 - turn * (Math.PI / 2), 0]}>
        <Person cfg={MIA} t={t} face={fM} armR={PHONE_ARM} headYaw={shot === "door-slam" ? -0.35 * ramp(b(0, 0.7), 0.15) : 0} talk={talking} />
        {handPhone("off", 0)}
        <pointLight position={[0.05, 1.3, 0.5]} color="#cfe0ff" intensity={1.8} distance={2.2} />
      </group>,
    );
  }

  // ---- "The Tape in Locker 13"
  const MIA_MUD: PersonCfg = { ...MIA, shoes: "#6b4a2e" };
  const playing = shot === "walkman-play" ? (t > b(0, 0.35) ? 1 : 0) : ["walkman-reels", "mia-listen", "mia-voice", "tape-label"].includes(shot) ? 1 : 0;
  if (shot === "tape-floor") {
    people.push(
      <group key="tf">
        <Cassette label={LABEL} sub={faces?.label ? SUB : undefined} p={[FACE_X + 0.4, 0.008, L13Z + 0.1]} rot={[-Math.PI / 2, 0, 0.5]} s={1.2} />
        <pointLight position={[FACE_X + 0.6, 0.7, L13Z + 0.4]} color="#dfe9ff" intensity={3.2} distance={2.6} />
        <pointLight position={[FACE_X + 0.2, 1.6, L13Z + 1.2]} color="#8fa6ff" intensity={1.2} distance={4} />
      </group>,
    );
  }
  if (["walkman-play", "walkman-reels", "tape-label"].includes(shot)) {
    const pressed = shot === "walkman-play" ? ramp(b(0, 0.35) - 0.08, 0.08) : 1;
    people.push(
      <group key="wm" position={[0, 1.2, 0.55]} rotation={[-0.35, 0, 0]}>
        {shot === "tape-label" ? <Cassette label={LABEL} sub={faces?.label ? SUB : undefined} scratches={SCR} p={[0, 0, 0.01]} s={1.5} /> : <Walkman t={t} playing={playing} pressed={pressed} s={1.5} label={LABEL} />}
        {[-1, 1].map((sd) => (
          <Ball key={sd} r={0.032} c={MIA.skin} p={[sd * 0.1, -0.03, 0.01]} s={[0.8, 1.4, 0.8]} />
        ))}
        {shot === "walkman-play" ? <Ball r={0.022} c={MIA.skin} p={[-0.018, 0.085 - pressed * 0.008, 0.01]} s={[0.8, 1.2, 0.8]} /> : null}
        <pointLight position={[0, 0.15, 0.35]} color="#dfe9ff" intensity={1.4} distance={1.2} />
      </group>,
    );
  }
  if (shot === "mia-listen" || shot === "mia-voice") {
    people.push(
      <group key="m" position={MIA_AT} rotation={[0, -Math.PI / 2, 0]}>
        <Person cfg={MIA} t={t} face={fM} armR={PHONE_ARM} armL={{ sx: -0.9, sz: 0.25, ex: -1.1 }} headPitch={shot === "mia-voice" ? 0.05 : 0.15} talk={talking} />
        <Walkman t={t} playing={playing} pressed={1} p={[0.03, 1.2, 0.34]} rot={[-0.5, 0, 0]} s={1.1} label={LABEL} />
        <pointLight position={[0.05, 1.3, 0.6]} color="#cfe0ff" intensity={1.8} distance={2.2} />
      </group>,
    );
  }
  if (shot === "run") {
    const z = runZ(p);
    people.push(
      <group key="m" position={[-0.2, 0, z]} rotation={[0.12, 0, 0]}>
        <Person cfg={MIA_MUD} t={t * 1.6} face={fM} walk={1} armR={{ sx: -0.8, sz: 0.1, ex: -1.2 }} seed={4} />
        <pointLight position={[0.2, 1.6, 0.9]} color="#cfe0ff" intensity={2.0} distance={2.6} />
      </group>,
    );
  }
  if (["shoes", "mia-pocket", "pocket-tape"].includes(shot)) {
    const reach = shot === "mia-pocket" ? ramp(b(0, 0.45), 0.5) : shot === "pocket-tape" ? 1 : 0;
    const armR: ArmPose = shot === "pocket-tape" ? { sx: -1.25, sz: 0.1, ex: -0.9 } : { sx: -0.1 - 0.3 * reach, sz: 0.25, ex: -0.2 - 1.2 * reach };
    people.push(
      <group key="m" position={[-0.15, 0, SHOES_Z]}>
        <Person cfg={MIA_MUD} t={t} face={fM} armR={armR} headPitch={shot === "shoes" ? 0.55 : 0.2} seed={5} />
        <pointLight position={[0.3, 1.5, 0.9]} color="#cfe0ff" intensity={1.8} distance={2.6} />
        {shot === "shoes" ? <pointLight position={[0.2, 0.4, 0.8]} color="#cfe0ff" intensity={1.2} distance={1.6} /> : null}
      </group>,
    );
    // muddy footprints that were already there, going on ahead of her
    if (shot === "shoes") {
      for (let k = 0; k < 7; k++) {
        const sd = k % 2 ? 1 : -1;
        people.push(
          <mesh key={`fp${k}`} position={[-0.15 + sd * 0.11, 0.004, SHOES_Z + 0.55 + k * 0.42]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.07, 16]} />
            <meshStandardMaterial color="#3d2a18" transparent opacity={0.85} roughness={1} />
          </mesh>,
        );
      }
    }
    if (shot === "pocket-tape") {
      people.push(
        <group key="pt" position={[-0.15, 1.15, SHOES_Z + 0.4]} rotation={[-0.3, 0, 0.08]}>
          <Cassette label={LABEL} sub={SUB} scratches={SCR} s={1.5} />
          <Ball r={0.03} c={MIA.skin} p={[0.09, -0.03, 0.01]} s={[0.8, 1.4, 0.8]} />
          <pointLight position={[0, 0.15, 0.35]} color="#dfe9ff" intensity={1.4} distance={1.2} />
        </group>,
      );
    }
  }
  if (shot === "stairs-door") {
    people.push(<pointLight key="sd" position={[HALF - 0.7, 1.7, -13.6]} color="#9fb4ff" intensity={3.2} distance={2.8} />);
    people.push(<pointLight key="sd2" position={[-0.6, 1.6, -11.0]} color="#7f95ff" intensity={1.4} distance={5} />);
  }
  if (shot === "bell") people.push(<pointLight key="bl" position={[-0.9, 2.4, -7.7]} color="#cfe0ff" intensity={3.2} distance={3} />);
  if (shot === "look-around") people.push(<pointLight key="la" position={[0, 1.9, 1.0]} color="#9fb4ff" intensity={2.4} distance={6} decay={1.2} />);

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: morning ? "#3c4554" : "#05070a" }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={(morning ? 1.0 : 0.45) * (1 - lightsOff * 0.75)} color={morning ? "#c4cedd" : "#7a8cc0"} />
      <hemisphereLight args={[morning ? "#dfe6f0" : "#5a6a90", morning ? "#3a3f48" : "#0b0d12", (morning ? 1.1 : 0.55) * (1 - lightsOff * 0.75)]} />
      <pointLight position={[FACE_X + 0.9, 2.2, L13Z + 0.3]} color="#9fb4ff" intensity={1.6 * (1 - lightsOff * 0.8)} distance={3.5} />
      <fog attach="fog" args={morning ? ["#56606f", 10, 34] : ["#05070a", 8, 24]} />
      <Corridor t={t} lightsOff={lightsOff} bellK={bellK} morning={morning} />
      <group position={[-LX, 0, L13Z]} rotation={[0, Math.PI / 2, 0]}>
        <Locker13 open={open13} jolt={jolt} screen={tapesIn ? "off" : screen13} ring={tapesIn ? 0 : ringing} t={t} tapes={tapesIn} empty={empty13} />
      </group>
      {/* a sick red glow around locker 13 */}
      <pointLight position={[FACE_X + 0.35, 1.9, L13Z]} color="#ff3030" intensity={shot === "end-dark" ? 0.6 + lightsOff * 1.5 : 0.7} distance={1.8} />
      {shot === "inside-phone" || shot === "photo-reveal" ? <pointLight position={[FACE_X + 0.3, 1.1, L13Z]} color="#9ec5ff" intensity={1.2} distance={1.2} /> : null}
      {people}
    </ThreeCanvas>
  );
};
