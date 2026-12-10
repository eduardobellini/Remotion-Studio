import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, mulberry32 } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Plane, basic } from "./CidaScene3D";
import { Lv2Face, RobloxChar, plastic, studsMat } from "./RobloxLurkerV2Scene3D";

/**
 * "The Clock Town" — Roblox-style day town + underground gear cavern (VIRAL_PLAYBOOK 10.10 / 10.12).
 * World rule: the town is built on a giant clock that counts down to zero. Every hour the clock-tower's
 * shadow sweeps down Main Street; whoever is touching the ground is pulled under to push the gears back.
 * Leo's dad (missing poster planted early) is one of them. Open mystery: what happens at zero.
 * Locations: tower square + market -> Main Street (shadow band) -> missing-posters wall -> the grate ->
 * the street opening like a mouth -> the fall shaft -> gear cavern (hundreds pushing capstans) -> ZERO dial.
 */

export type ClockTownShot =
  | "ct-tower"
  | "ct-shadow-street"
  | "ct-jump"
  | "ct-leo-look"
  | "ct-posters"
  | "ct-bell"
  | "ct-market-walk"
  | "ct-shadow-coming"
  | "ct-jump-dog"
  | "ct-grab"
  | "ct-grate"
  | "ct-hit"
  | "ct-open"
  | "ct-fall"
  | "ct-gears"
  | "ct-people"
  | "ct-man-turns"
  | "ct-dad"
  | "ct-leo-shock"
  | "ct-dad-talk"
  | "ct-dial"
  | "ct-dial-close"
  | "ct-bell-once";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HAND = "'Segoe Print', 'Comic Sans MS', Arial, sans-serif";

// ---------------------------------------------------------------- textures
function signTex(key: string, text: string, bg: string, fg: string, w = 512, h = 150, font = 78): THREE.Texture {
  return canvasTex(`ct_sign_${key}`, w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 7;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = fg;
    g.font = `900 ${font}px Georgia, serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

function dayWindowsTex(key: string, cols: number, rows: number, seed: number, wall: string): THREE.Texture {
  return canvasTex(`ct_win_${key}`, 512, 512, (g) => {
    const rnd = mulberry32(seed);
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 512);
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        g.fillStyle = "#f4efe4";
        g.fillRect(c * cw + cw * 0.16, r * rh + rh * 0.16, cw * 0.68, rh * 0.66);
        g.fillStyle = rnd() > 0.5 ? "#9cc9ec" : "#7fb2db";
        g.fillRect(c * cw + cw * 0.22, r * rh + rh * 0.22, cw * 0.56, rh * 0.54);
        g.fillStyle = "rgba(255,255,255,0.55)";
        g.fillRect(c * cw + cw * 0.26, r * rh + rh * 0.26, cw * 0.12, rh * 0.3);
        if (rnd() > 0.55) {
          g.fillStyle = rnd() > 0.5 ? "#d9485f" : "#e8a33d";
          g.fillRect(c * cw + cw * 0.2, r * rh + rh * 0.74, cw * 0.6, rh * 0.08);
        }
      }
    }
  });
}

function clockFaceTex(): THREE.Texture {
  return canvasTex("ct_clockface", 512, 512, (g) => {
    g.fillStyle = "#3b2a17";
    g.beginPath();
    g.arc(256, 256, 256, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#c9a227";
    g.beginPath();
    g.arc(256, 256, 246, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f6edd3";
    g.beginPath();
    g.arc(256, 256, 226, 0, Math.PI * 2);
    g.fill();
    const roman = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    g.fillStyle = "#2b2116";
    g.font = "900 44px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillText(roman[i], 256 + Math.sin(a) * 180, 256 - Math.cos(a) * 180);
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r0 = i % 5 === 0 ? 206 : 214;
      g.strokeStyle = "#2b2116";
      g.lineWidth = i % 5 === 0 ? 6 : 3;
      g.beginPath();
      g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0);
      g.lineTo(256 + Math.sin(a) * 224, 256 - Math.cos(a) * 224);
      g.stroke();
    }
  });
}

/** the underground dial: counts DOWN to a red ZERO at the top */
function zeroDialTex(): THREE.Texture {
  return canvasTex("ct_zerodial", 768, 768, (g) => {
    g.fillStyle = "#1c120a";
    g.beginPath();
    g.arc(384, 384, 384, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#8a5a22";
    g.beginPath();
    g.arc(384, 384, 370, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#2a1b0e";
    g.beginPath();
    g.arc(384, 384, 340, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const big = i % 5 === 0;
      g.strokeStyle = i === 0 ? "#ff3b3b" : "#e9c46a";
      g.lineWidth = big ? 9 : 4;
      g.beginPath();
      g.moveTo(384 + Math.sin(a) * (big ? 290 : 305), 384 - Math.cos(a) * (big ? 290 : 305));
      g.lineTo(384 + Math.sin(a) * 332, 384 - Math.cos(a) * 332);
      g.stroke();
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let k = 1; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.fillStyle = "#e9c46a";
      g.font = "900 52px Georgia, serif";
      g.fillText(String(60 - k * 5), 384 + Math.sin(a) * 236, 384 - Math.cos(a) * 236);
    }
    g.fillStyle = "#ff3b3b";
    g.shadowColor = "#ff0000";
    g.shadowBlur = 30;
    g.font = "900 80px Georgia, serif";
    g.fillText("ZERO", 384, 384 - 228);
  });
}

type Poster = { name: string; when: string; beard?: boolean; hair: string; skin: string };
const POSTERS: Poster[] = [
  { name: "ANNA PIKE", when: "VANISHED AT 3:00", hair: "#7a3e12", skin: "#f5cd47" },
  { name: "TOM REED", when: "3 YEARS AGO · 12:00", beard: true, hair: "#4a3424", skin: "#f1c541" },
  { name: "BEN OKAFOR", when: "VANISHED AT 9:00", hair: "#151515", skin: "#8d5524" },
  { name: "LUCY HART", when: "VANISHED AT 6:00", hair: "#c9a227", skin: "#f5cd47" },
  { name: "J. MORALES", when: "VANISHED AT 1:00", hair: "#2a1a10", skin: "#c68642" },
  { name: "MR. GRAY", when: "VANISHED AT 11:00", hair: "#bdbdbd", skin: "#f5cd47" },
];
function postersTex(): THREE.Texture {
  return canvasTex("ct_posters", 1200, 760, (g) => {
    g.fillStyle = "#5b4636";
    g.fillRect(0, 0, 1200, 760);
    POSTERS.forEach((p, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 30 + col * 390 + (row ? 14 : 0);
      const y = 24 + row * 370;
      g.save();
      g.translate(x + 175, y + 170);
      g.rotate(((i * 37) % 7) / 100 - 0.03);
      g.fillStyle = "#f1e9d2";
      g.fillRect(-170, -165, 340, 335);
      g.fillStyle = "#b3261e";
      g.font = "900 58px Arial Black, Arial, sans-serif";
      g.textAlign = "center";
      g.fillText("MISSING", 0, -112);
      // face
      g.fillStyle = p.skin;
      g.fillRect(-58, -82, 116, 112);
      g.fillStyle = p.hair;
      g.fillRect(-62, -90, 124, 26);
      g.fillStyle = "#111";
      g.fillRect(-30, -42, 14, 20);
      g.fillRect(16, -42, 14, 20);
      g.fillRect(-20, 2, 40, 6);
      if (p.beard) {
        g.fillStyle = p.hair;
        g.fillRect(-58, 8, 116, 24);
        g.fillRect(-58, -20, 16, 40);
        g.fillRect(42, -20, 16, 40);
      }
      g.fillStyle = "#1f1a14";
      g.font = "900 40px Arial, sans-serif";
      g.fillText(p.name, 0, 78);
      g.font = "700 26px Arial, sans-serif";
      g.fillStyle = "#5a4a3a";
      g.fillText(p.when, 0, 116);
      g.fillStyle = "#9b8f7a";
      g.beginPath();
      g.arc(0, -158, 8, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });
    // a hand-written note under Tom's poster
    g.save();
    g.translate(600, 381);
    g.rotate(-0.04);
    g.fillStyle = "#fff7cc";
    g.fillRect(-118, -15, 236, 30);
    g.fillStyle = "#1e3a8a";
    g.font = `900 21px ${HAND}`;
    g.textAlign = "center";
    g.fillText("come home dad - Leo", 0, 7);
    g.restore();
  });
}

function grateTex(): THREE.Texture {
  return canvasTex("ct_grate", 256, 256, (g) => {
    g.fillStyle = "#07080a";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#4b5160";
    g.fillRect(0, 0, 256, 18);
    g.fillRect(0, 238, 256, 18);
    g.fillRect(0, 0, 18, 256);
    g.fillRect(238, 0, 18, 256);
    for (let x = 40; x < 238; x += 34) g.fillRect(x, 0, 12, 256);
  });
}

// ---------------------------------------------------------------- characters
const LEO = { skin: "#f5cd47", torso: "#2f9e44", pants: "#2b3a55", hair: "#6b3e1e" };
const DAD = { skin: "#e6bd45", torso: "#7a5a3a", pants: "#3b3b3b", hair: "#4a3424" };
const LEO_S = 0.82;

/** Biscuit: a blocky brown dog, faces +z */
const Dog: React.FC<{ p?: V3; rotY?: number; t: number; walk?: number; sit?: boolean; scale?: number }> = ({ p = [0, 0, 0], rotY = 0, t, walk = 0, sit = false, scale = 1 }) => {
  const sw = Math.sin(t * 14) * walk * 0.6;
  const tail = Math.sin(t * 12) * 0.5;
  const fur = plastic("#b0743a");
  const dark = plastic("#6b4220");
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={[scale, scale, scale]}>
      <group rotation={[sit ? -0.55 : 0, 0, 0]} position={[0, sit ? 0.08 : 0, 0]}>
        <RB s={[0.34, 0.3, 0.62]} r={0.06} m={fur} p={[0, 0.42, 0]} />
        <RB s={[0.3, 0.28, 0.3]} r={0.06} m={fur} p={[0, 0.62, 0.36]} />
        <RB s={[0.16, 0.12, 0.14]} r={0.03} m={plastic("#d9a066")} p={[0, 0.56, 0.54]} />
        <RB s={[0.07, 0.06, 0.04]} r={0.015} m={plastic("#111111")} p={[0, 0.6, 0.61]} />
        <RB s={[0.05, 0.05, 0.02]} r={0.01} m={plastic("#111111")} p={[-0.075, 0.69, 0.515]} />
        <RB s={[0.05, 0.05, 0.02]} r={0.01} m={plastic("#111111")} p={[0.075, 0.69, 0.515]} />
        <RB s={[0.08, 0.16, 0.1]} r={0.02} m={dark} p={[-0.15, 0.73, 0.32]} rot={[0, 0, 0.3]} />
        <RB s={[0.08, 0.16, 0.1]} r={0.02} m={dark} p={[0.15, 0.73, 0.32]} rot={[0, 0, -0.3]} />
        <RB s={[0.32, 0.05, 0.08]} r={0.015} m={plastic("#d62839")} p={[0, 0.53, 0.25]} />
        <group position={[0, 0.5, -0.3]} rotation={[0.7, tail, 0]}>
          <RB s={[0.06, 0.06, 0.22]} r={0.02} m={fur} p={[0, 0, -0.1]} />
        </group>
      </group>
      {[
        [-0.11, 0.2, sw],
        [0.11, 0.2, -sw],
        [-0.11, -0.2, -sw],
        [0.11, -0.2, sw],
      ].map(([x, z, r], i) => (
        <group key={i} position={[x, 0.3, z]} rotation={[sit && z < 0 ? -1.2 : r, 0, 0]}>
          <RB s={[0.09, 0.3, 0.09]} r={0.02} m={dark} p={[0, -0.15, 0]} />
        </group>
      ))}
    </group>
  );
};

/** Leo, optionally carrying Biscuit against his chest */
const LeoBody: React.FC<{
  p: V3;
  rotY: number;
  face: Lv2Face;
  t: number;
  talk: number;
  carry?: boolean;
  walk?: number;
  phase?: number;
  sweat?: boolean;
  headRot?: V3;
  armsUp?: boolean;
}> = ({ p, rotY, face, t, talk, carry = false, walk = 0, phase = 10, sweat = false, headRot, armsUp = false }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={[LEO_S, LEO_S, LEO_S]}>
    <RobloxChar
      position={[0, 0, 0]}
      {...LEO}
      face={face}
      walkPhase={t * phase}
      walkAmp={walk}
      sweat={sweat}
      panting={sweat}
      headRot={headRot}
      armLRot={carry ? [-1.25, 0, 0.32] : armsUp ? [-2.9, 0, 0.25] : undefined}
      armRRot={carry ? [-1.25, 0, -0.32] : armsUp ? [-2.9, 0, -0.25] : undefined}
      talk={talk}
      t={t}
    />
    {carry ? <Dog p={[0, 0.66, 0.34]} t={t} scale={1.05} /> : null}
  </group>
);

const Npc: React.FC<{ p: V3; rotY: number; torso: string; pants: string; hair: string; t: number; skin?: string; up?: number; walk?: number; cap?: string }> = ({
  p,
  rotY,
  torso,
  pants,
  hair,
  t,
  skin = "#f5cd47",
  up = 0,
  walk = 0,
  cap,
}) => (
  <RobloxChar
    position={[p[0], p[1] + up, p[2]]}
    rotation={[0, rotY, 0]}
    scale={[0.92, 0.92, 0.92]}
    skin={skin}
    torso={torso}
    pants={pants}
    hair={hair}
    face={up > 0.2 ? "terrified" : "nervous"}
    walkPhase={t * 7}
    walkAmp={walk}
    armLRot={up > 0.2 ? [-2.7, 0, 0.3] : undefined}
    armRRot={up > 0.2 ? [-2.7, 0, -0.3] : undefined}
    cap={cap}
    t={t}
  />
);

// ---------------------------------------------------------------- town props
const Stall: React.FC<{ p: V3; rotY?: number; a: string; b: string; fruit: string[] }> = ({ p, rotY = 0, a, b, fruit }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RB s={[2.2, 0.12, 1.0]} r={0.02} m={plastic("#8a5a32")} p={[0, 0.86, 0]} />
    <RB s={[2.1, 0.75, 0.9]} r={0.02} m={plastic("#6e4626")} p={[0, 0.42, 0]} />
    {[-1.0, 1.0].map((x) => [-0.42, 0.42].map((z) => <RB key={`${x}_${z}`} s={[0.08, 2.3, 0.08]} r={0.01} m={plastic("#5b3a24")} p={[x, 1.15, z]} />))}
    {Array.from({ length: 6 }).map((_, i) => (
      <RB key={i} s={[0.39, 0.06, 1.3]} r={0.01} m={plastic(i % 2 ? a : b)} p={[-0.98 + i * 0.39, 2.32, 0.12]} rot={[0.22, 0, 0]} />
    ))}
    {fruit.map((c, k) => (
      <group key={k} position={[-0.6 + k * 0.6, 0.98, 0.05]}>
        <RB s={[0.5, 0.18, 0.5]} r={0.02} m={plastic("#a67c52")} p={[0, 0, 0]} />
        {[-0.12, 0.12].map((x) =>
          [-0.12, 0.12].map((z) => (
            <mesh key={`${x}_${z}`} position={[x, 0.15, z]} material={plastic(c)}>
              <sphereGeometry args={[0.1, 10, 8]} />
            </mesh>
          )),
        )}
      </group>
    ))}
  </group>
);

const Pigeon: React.FC<{ p: V3; t: number; fly: number; seed: number }> = ({ p, t, fly, seed }) => {
  const flap = fly > 0 ? Math.sin(t * 40 + seed) * 0.8 : 0;
  return (
    <group position={[p[0] + fly * Math.sin(seed) * 2, p[1] + fly * 3, p[2] + fly * Math.cos(seed) * 2]} rotation={[0, seed, 0]}>
      <RB s={[0.16, 0.14, 0.26]} r={0.04} m={plastic("#8b95a5")} p={[0, 0.1, 0]} />
      <RB s={[0.1, 0.1, 0.1]} r={0.03} m={plastic("#5b6b7e")} p={[0, 0.2, 0.12]} />
      <RB s={[0.24, 0.02, 0.14]} r={0.01} m={plastic("#6b7686")} p={[-0.12, 0.14, 0]} rot={[0, 0, flap]} />
      <RB s={[0.24, 0.02, 0.14]} r={0.01} m={plastic("#6b7686")} p={[0.12, 0.14, 0]} rot={[0, 0, -flap]} />
    </group>
  );
};

/** a row of pastel townhouses facing the street; side = +1 means the facade faces +x */
const HouseRow: React.FC<{ x: number; side: 1 | -1; seed: number }> = ({ x, side, seed }) => {
  const rnd = mulberry32(seed);
  const cols = ["#e9c9a1", "#c7dfc5", "#f2b5a7", "#b8d0eb", "#efe1a8", "#d9c2e8", "#f4d2b8"];
  const shops: Record<number, [string, string, string]> = side === 1 ? { 1: ["BAKERY", "#7c2d12", "#fde68a"], 3: ["CLOCKS", "#1e293b", "#facc15"], 5: ["TOYS", "#1d4ed8", "#ffffff"] } : { 2: ["FISH", "#0c4a6e", "#e0f2fe"], 4: ["CAFE", "#3f1d0b", "#fde68a"], 6: ["BOOKS", "#14532d", "#dcfce7"] };
  return (
    <group>
      {Array.from({ length: 11 }).map((_, i) => {
        const zc = -36 + i * 6.2;
        const h = 6 + Math.floor(rnd() * 3) * 1.2;
        const c = cols[Math.floor(rnd() * cols.length)];
        const shop = shops[i];
        return (
          <group key={i}>
            <RB s={[5, h, 6.1]} r={0.04} m={plastic(c)} p={[x - side * 2.5, h / 2, zc]} />
            <mesh position={[x - side * 2.5, h + 0.2, zc]} rotation={[0, 0, Math.PI / 4]} material={plastic(i % 2 ? "#9a3b2e" : "#5b4a6b")}>
              <boxGeometry args={[3.6, 3.6, 6.3]} />
            </mesh>
            <Plane w={5.6} h={h - 3.2} m={basic(`ct_hw_${seed}_${i}`, dayWindowsTex(`${seed}_${i}`, 3, Math.max(2, Math.round((h - 3.2) / 1.6)), seed * 10 + i, c))} p={[x + side * 0.02, 3 + (h - 3.2) / 2, zc]} rot={[0, (side * Math.PI) / 2, 0]} />
            {/* ground floor: door + window or a shop */}
            <RB s={[0.1, 2.0, 1.0]} r={0.02} m={plastic(i % 2 ? "#5b3a24" : "#2f4858")} p={[x + side * 0.05, 1.0, zc + 1.6]} />
            <RB s={[0.1, 1.3, 2.4]} r={0.02} m={clay("#cfe6f5", "#9cc9ec", 0.25, 0.2)} p={[x + side * 0.05, 1.45, zc - 1.0]} />
            {shop ? (
              <>
                <Plane w={3.2} h={0.9} m={basic(`ct_shop_${shop[0]}`, signTex(shop[0], shop[0], shop[1], shop[2]))} p={[x + side * 0.08, 2.75, zc - 0.6]} rot={[0, (side * Math.PI) / 2, 0]} />
                <RB s={[1.0, 0.16, 3.6]} r={0.03} m={plastic(i % 2 ? "#d62839" : "#2563eb")} p={[x + side * 0.5, 2.25, zc - 0.6]} rot={[0, 0, side * -0.3]} />
              </>
            ) : (
              <RB s={[0.5, 0.35, 1.8]} r={0.04} m={plastic("#5b8c3a")} p={[x + side * 0.3, 0.32, zc - 1.0]} />
            )}
          </group>
        );
      })}
    </group>
  );
};

const ClockTower: React.FC<{ minute: number; bell: number }> = ({ minute, bell }) => {
  const mA = (minute / 60) * Math.PI * 2;
  const hA = ((11 + minute / 60) / 12) * Math.PI * 2;
  return (
    <group position={[0, 0, -44]}>
      <RB s={[6.4, 1.2, 6.4]} r={0.05} m={plastic("#8f7d66")} p={[0, 0.6, 0]} />
      <RB s={[6, 20, 6]} r={0.05} m={studsMat("#b9a58a", 6, 20, false)} p={[0, 10, 0]} />
      <RB s={[6.4, 0.5, 6.4]} r={0.05} m={plastic("#8f7d66")} p={[0, 20, 0]} />
      {/* door */}
      <RB s={[1.6, 2.8, 0.1]} r={0.02} m={plastic("#4a2b1e")} p={[0, 1.4, 3.02]} />
      {/* clock face on the street side */}
      <Plane w={5.4} h={5.4} m={basic("ct_cf", clockFaceTex(), { transparent: true })} p={[0, 15.4, 3.04]} />
      <group position={[0, 15.4, 3.12]} rotation={[0, 0, -hA]}>
        <RB s={[0.22, 1.5, 0.06]} r={0.02} m={plastic("#1a1410")} p={[0, 0.7, 0]} />
      </group>
      <group position={[0, 15.4, 3.16]} rotation={[0, 0, -mA]}>
        <RB s={[0.14, 2.2, 0.06]} r={0.02} m={plastic("#1a1410")} p={[0, 1.0, 0]} />
      </group>
      <RB s={[0.3, 0.3, 0.1]} r={0.05} m={plastic("#c9a227")} p={[0, 15.4, 3.2]} />
      {/* belfry */}
      {[-2.6, 2.6].map((x) => [-2.6, 2.6].map((z) => <RB key={`${x}_${z}`} s={[0.8, 3.8, 0.8]} r={0.04} m={plastic("#a8957a")} p={[x, 22.1, z]} />))}
      <RB s={[6.6, 0.6, 6.6]} r={0.05} m={plastic("#8f7d66")} p={[0, 24.2, 0]} />
      <mesh position={[0, 26.4, 0]} rotation={[0, Math.PI / 4, 0]} material={plastic("#3b4a6b")}>
        <coneGeometry args={[4.8, 4.0, 4]} />
      </mesh>
      <RB s={[0.12, 1.6, 0.12]} r={0.02} m={plastic("#c9a227")} p={[0, 29.0, 0]} />
      {/* the bell */}
      <group position={[0, 23.6, 0]} rotation={[bell, 0, 0]}>
        <RB s={[0.12, 0.6, 0.12]} r={0.02} m={plastic("#3b2a17")} p={[0, -0.2, 0]} />
        <mesh position={[0, -1.1, 0]} material={plastic("#c9a227", "#7a5a10", 0.15, 0.3)}>
          <cylinderGeometry args={[0.55, 1.05, 1.3, 24, 1, true]} />
        </mesh>
        <mesh position={[0, -0.45, 0]} material={plastic("#c9a227", "#7a5a10", 0.15, 0.3)}>
          <sphereGeometry args={[0.56, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </group>
    </group>
  );
};

/** the tower's shadow: a dark band [front-len, front] across the whole street */
const SHADOW_LEN = 7;
const ShadowBand: React.FC<{ front: number }> = ({ front }) => {
  if (front < -42) return null;
  const z0 = Math.max(-41, front - SHADOW_LEN);
  const len = front - z0;
  if (len <= 0.05) return null;
  return (
    <group>
      <mesh position={[0, 0.03, z0 + len / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, len]} />
        <meshBasicMaterial color="#06030c" transparent opacity={0.62} depthWrite={false} />
      </mesh>
      <mesh position={[0, 2.6, z0 + len / 2]}>
        <boxGeometry args={[12.6, 5.2, len]} />
        <meshBasicMaterial color="#0a0614" transparent opacity={0.42} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* soft leading edge */}
      <mesh position={[0, 0.032, front + 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, 1.2]} />
        <meshBasicMaterial color="#06030c" transparent opacity={0.25} depthWrite={false} />
      </mesh>
    </group>
  );
};
/** how high a townsperson at z is jumping while the shadow band passes over them */
const jumpY = (front: number, z: number) => {
  const ph = (front - z + 0.6) / (SHADOW_LEN + 1.2);
  return ph > 0 && ph < 1 ? Math.sin(ph * Math.PI) * 1.15 : 0;
};

type NpcCfg = { x: number; z: number; rot: number; torso: string; pants: string; hair: string; skin?: string; y?: number; cap?: string };
const TOWNSFOLK: NpcCfg[] = [
  { x: -2.2, z: -29, rot: 0.3, torso: "#e03131", pants: "#1f2937", hair: "#111111" },
  { x: 2.6, z: -27, rot: -0.4, torso: "#1971c2", pants: "#334155", hair: "#6b4423", skin: "#c68642" },
  { x: -0.8, z: -24.5, rot: 0.1, torso: "#f08c00", pants: "#1f2937", hair: "#2a1a10", cap: "#1e3a8a" },
  { x: 1.8, z: -22, rot: -0.2, torso: "#ae3ec9", pants: "#212529", hair: "#c9a227" },
  { x: -2.0, z: -19.5, rot: 0.5, torso: "#0ca678", pants: "#343a40", hair: "#111111", skin: "#8d5524" },
  { x: 2.4, z: -17.5, rot: -0.6, torso: "#e8590c", pants: "#1c2b4a", hair: "#3b2a17" },
  { x: -3.4, z: -21, rot: 0.2, torso: "#5c7cfa", pants: "#212529", hair: "#4a3424", y: 0.92 },
  { x: 3.4, z: -15, rot: -1.2, torso: "#f03e3e", pants: "#2b2b2b", hair: "#bdbdbd", y: 0.92 },
  // the row in the jump shot (right side)
  { x: 3.0, z: -10.5, rot: -Math.PI / 2, torso: "#1098ad", pants: "#1f2937", hair: "#111111" },
  { x: 2.6, z: -9.0, rot: -Math.PI / 2 + 0.3, torso: "#fab005", pants: "#343a40", hair: "#6b4423", skin: "#c68642" },
  { x: 3.2, z: -7.6, rot: -Math.PI / 2, torso: "#d6336c", pants: "#212529", hair: "#2a1a10", cap: "#e03131" },
  { x: 2.7, z: -6.1, rot: -Math.PI / 2 - 0.2, torso: "#37b24d", pants: "#1c2b4a", hair: "#c9a227" },
  { x: 3.1, z: -4.6, rot: -Math.PI / 2, torso: "#7048e8", pants: "#2b2b2b", hair: "#111111", skin: "#8d5524" },
];

const Town: React.FC<{ t: number; front: number; minute: number; bell: number; pigeonsFly: number; hide?: number[] }> = ({ t, front, minute, bell, pigeonsFly, hide = [] }) => (
  <group>
    {/* cobbles */}
    <mesh position={[0, -0.01, -8]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#9a8a74", 22, 70, true)}>
      <planeGeometry args={[60, 110]} />
    </mesh>
    <RB s={[2.2, 0.12, 70]} r={0.02} m={studsMat("#b5a68f", 3, 80, true)} p={[5.4, 0.06, -6]} />
    <RB s={[2.2, 0.12, 70]} r={0.02} m={studsMat("#b5a68f", 3, 80, true)} p={[-5.4, 0.06, -6]} />
    <ClockTower minute={minute} bell={bell} />
    <HouseRow x={-6.5} side={1} seed={3} />
    <HouseRow x={6.5} side={-1} seed={7} />
    {/* tower square: low wall + fountain */}
    <group position={[0, 0, -33]}>
      <mesh position={[0, 0.4, 0]} material={plastic("#a8957a")}>
        <cylinderGeometry args={[2.2, 2.4, 0.8, 24]} />
      </mesh>
      <mesh position={[0, 0.78, 0]} material={clay("#7cc4ea", "#38bdf8", 0.25, 0.1)}>
        <cylinderGeometry args={[1.95, 1.95, 0.06, 24]} />
      </mesh>
      <RB s={[0.4, 1.8, 0.4]} r={0.06} m={plastic("#a8957a")} p={[0, 1.2, 0]} />
    </group>
    {/* market stalls along both sides */}
    <Stall p={[-3.4, 0, -25]} rotY={Math.PI / 2} a="#e03131" b="#fff5f5" fruit={["#e03131", "#fab005", "#40c057"]} />
    <Stall p={[3.4, 0, -23]} rotY={-Math.PI / 2} a="#1c7ed6" b="#e7f5ff" fruit={["#fd7e14", "#e03131", "#fcc419"]} />
    <Stall p={[-3.4, 0, -21]} rotY={Math.PI / 2} a="#2f9e44" b="#ebfbee" fruit={["#82c91e", "#e64980", "#fab005"]} />
    <Stall p={[3.4, 0, -18]} rotY={-Math.PI / 2} a="#f08c00" b="#fff4e6" fruit={["#a61e4d", "#fcc419", "#40c057"]} />
    <Stall p={[-3.4, 0, -15]} rotY={Math.PI / 2} a="#7048e8" b="#f3f0ff" fruit={["#e03131", "#fd7e14", "#94d82d"]} />
    <Stall p={[3.4, 0, -13]} rotY={-Math.PI / 2} a="#e64980" b="#fff0f6" fruit={["#fab005", "#e03131", "#40c057"]} />
    {/* benches, lamps, flower boxes */}
    {[-26, -12, 2].map((z) => (
      <group key={z}>
        <RB s={[0.12, 3.6, 0.12]} r={0.02} m={plastic("#2b2f3a")} p={[-4.4, 1.8, z]} />
        <RB s={[0.4, 0.5, 0.4]} r={0.06} m={clay("#fff7d6", "#ffe9a8", 0.3, 0.2)} p={[-4.4, 3.7, z]} />
        <RB s={[0.12, 3.6, 0.12]} r={0.02} m={plastic("#2b2f3a")} p={[4.4, 1.8, z + 4]} />
        <RB s={[0.4, 0.5, 0.4]} r={0.06} m={clay("#fff7d6", "#ffe9a8", 0.3, 0.2)} p={[4.4, 3.7, z + 4]} />
      </group>
    ))}
    {[-30, -8, 6].map((z) => (
      <group key={z} position={[4.7, 0.12, z]}>
        <RB s={[0.5, 0.1, 1.6]} r={0.02} m={plastic("#7a4a2a")} p={[0, 0.45, 0]} />
        <RB s={[0.1, 0.45, 1.6]} r={0.02} m={plastic("#7a4a2a")} p={[0.22, 0.75, 0]} />
        <RB s={[0.4, 0.45, 0.1]} r={0.02} m={plastic("#2b2f3a")} p={[0, 0.22, -0.7]} />
        <RB s={[0.4, 0.45, 0.1]} r={0.02} m={plastic("#2b2f3a")} p={[0, 0.22, 0.7]} />
      </group>
    ))}
    {/* the grate where Leo gets stuck */}
    <Plane w={0.9} h={0.7} m={basic("ct_grate", grateTex())} p={[0.6, 0.012, -12]} rot={[-Math.PI / 2, 0, 0]} />
    {/* missing-posters board on the left wall */}
    <RB s={[0.12, 1.75, 2.8]} r={0.02} m={plastic("#3b2a1d")} p={[-6.42, 1.85, -16]} />
    <Plane w={2.7} h={1.6} m={basic("ct_posters", postersTex())} p={[-6.34, 1.85, -16]} rot={[0, Math.PI / 2, 0]} />
    {/* pigeons near the fountain + market */}
    {[
      [-1.2, -30],
      [1.0, -29.4],
      [-0.4, -28.6],
      [1.6, -16.2],
      [-1.4, -14.2],
      [0.2, -15.6],
    ].map(([x, z], i) => (
      <Pigeon key={i} p={[x, 0.02, z]} t={t} fly={pigeonsFly} seed={i * 1.7 + 0.4} />
    ))}
    {TOWNSFOLK.map((n, i) =>
      hide.includes(i) ? null : (
        <Npc key={i} p={[n.x, n.y ?? 0, n.z]} rotY={n.rot} torso={n.torso} pants={n.pants} hair={n.hair} skin={n.skin} cap={n.cap} t={t} up={n.y ? 0 : jumpY(front, n.z)} />
      ),
    )}
    <ShadowBand front={front} />
  </group>
);

// ---------------------------------------------------------------- underground
const rockCache: Record<string, THREE.MeshStandardMaterial> = {};
const rock = (c: string, side: THREE.Side) => (rockCache[c + side] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side }));
const Gear: React.FC<{ p: V3; R: number; teeth: number; ang: number; color?: string; th?: number }> = ({ p, R, teeth, ang, color = "#a8743a", th = 0.9 }) => {
  const m = plastic(color, "#3a2208", 0.12, 0.42);
  const dark = plastic("#4a3014", "#000000", 0, 0.5);
  return (
    <group position={p} rotation={[0, 0, ang]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={m}>
        <cylinderGeometry args={[R * 0.9, R * 0.9, th, 48]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, th * 0.06]} material={dark}>
        <cylinderGeometry args={[R * 0.72, R * 0.72, th * 1.02, 48]} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <RB key={k} s={[R * 1.44, R * 0.14, th * 1.05]} r={0.04} m={m} rot={[0, 0, (k * Math.PI) / 6]} />
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={m}>
        <cylinderGeometry args={[R * 0.2, R * 0.2, th * 1.3, 24]} />
      </mesh>
      {Array.from({ length: teeth }).map((_, i) => {
        const a = (i / teeth) * Math.PI * 2;
        return <RB key={i} s={[R * 0.2, ((R * Math.PI * 2) / teeth) * 0.5, th]} r={0.03} m={m} p={[Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, 0]} rot={[0, 0, a]} />;
      })}
    </group>
  );
};

const PUSHERS = [
  { torso: "#9c6644", pants: "#3b3b3b", hair: "#2a1a10", skin: "#e6bd45" },
  { torso: "#5c677d", pants: "#2b2b2b", hair: "#111111", skin: "#c68642" },
  { torso: "#7f5539", pants: "#33281f", hair: "#bdbdbd", skin: "#e6bd45" },
  { torso: "#6b705c", pants: "#2b2b2b", hair: "#6b4423", skin: "#8d5524" },
  { torso: "#8d6e63", pants: "#3e2723", hair: "#c9a227", skin: "#e6bd45" },
  { torso: "#546e7a", pants: "#263238", hair: "#2a1a10", skin: "#e6bd45" },
];
/** a capstan pushed backwards by people walking around it */
const Capstan: React.FC<{ p: V3; ang: number; t: number; skip?: number }> = ({ p, ang, t, skip = -1 }) => (
  <group position={p}>
    <mesh position={[0, 1.2, 0]} material={plastic("#6b4423")}>
      <cylinderGeometry args={[0.32, 0.4, 2.4, 16]} />
    </mesh>
    <mesh position={[0, 0.1, 0]} material={plastic("#4a3014")}>
      <cylinderGeometry args={[0.8, 0.9, 0.2, 16]} />
    </mesh>
    <group rotation={[0, ang, 0]}>
      {PUSHERS.map((c, i) => {
        const a = (i / PUSHERS.length) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <RB s={[0.12, 0.12, 1.75]} r={0.02} m={plastic("#7a4a2a")} p={[0, 1.15, 0.9]} />
            {i === skip ? null : (
              <RobloxChar
                position={[0.45, 0, 1.55]}
                rotation={[0, -Math.PI / 2, 0]}
                scale={[0.9, 0.9, 0.9]}
                {...c}
                face="nervous"
                walkPhase={t * 5 + i}
                walkAmp={0.55}
                sweat
                armLRot={[-1.35, 0, 0.35]}
                armRRot={[-1.35, 0, -0.1]}
                headRot={[0.25, 0, 0]}
                t={t}
              />
            )}
          </group>
        );
      })}
    </group>
  </group>
);

/** hundreds of tiny pushers in the background (instanced, 2 draw calls) */
const CROWD = (() => {
  const rnd = mulberry32(909);
  const out: { x: number; y: number; z: number; ph: number; c: string }[] = [];
  const shirts = ["#9c6644", "#5c677d", "#7f5539", "#6b705c", "#8d6e63", "#546e7a", "#a5a58d", "#6d597a"];
  for (let row = 0; row < 5; row++) for (let i = 0; i < 34; i++) out.push({ x: -18 + i * 1.08 + rnd() * 0.3, y: 0, z: -3.5 - row * 1.3, ph: rnd() * 6, c: shirts[Math.floor(rnd() * shirts.length)] });
  for (const y of [6.3, 12.3]) for (let i = 0; i < 38; i++) out.push({ x: -19 + i * 1.02, y, z: -10.6, ph: rnd() * 6, c: shirts[Math.floor(rnd() * shirts.length)] });
  return out;
})();
const Crowd: React.FC<{ t: number; still: boolean }> = ({ t, still }) => {
  const meshes = React.useMemo(() => {
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1.4, 0.3), plastic("#ffffff"), CROWD.length);
    const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), plastic("#e6bd45"), CROWD.length);
    CROWD.forEach((c, i) => body.setColorAt(i, new THREE.Color(c.c)));
    return { body, head };
  }, []);
  React.useEffect(
    () => () => {
      meshes.body.geometry.dispose();
      meshes.head.geometry.dispose();
    },
    [meshes],
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  CROWD.forEach((c, i) => {
    const bob = still ? 0 : Math.abs(Math.sin(t * 3 + c.ph)) * 0.08;
    const lean = 0.35 + (still ? 0 : Math.sin(t * 3 + c.ph) * 0.06);
    e.set(-lean, 0, 0);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(c.x, c.y + 0.9 + bob, c.z), q, new THREE.Vector3(1, 1, 1));
    meshes.body.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(c.x, c.y + 1.82 + bob, c.z - 0.3), q, new THREE.Vector3(1, 1, 1));
    meshes.head.setMatrixAt(i, m);
  });
  meshes.body.instanceMatrix.needsUpdate = true;
  meshes.head.instanceMatrix.needsUpdate = true;
  return (
    <group>
      <primitive object={meshes.body} />
      <primitive object={meshes.head} />
    </group>
  );
};

const Cavern: React.FC<{ t: number; run: number; dim: number; pulse: number; dadSkip: boolean }> = ({ t, run, dim, pulse, dadSkip }) => {
  const a = -run * 0.12; // the gears are pushed BACKWARDS
  return (
    <group>
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#4a3322", 30, 30, true)}>
        <planeGeometry args={[60, 60]} />
      </mesh>
      <mesh position={[0, 12, 0]} material={rock("#3a2618", THREE.BackSide)}>
        <cylinderGeometry args={[24, 24, 26, 40, 1, true]} />
      </mesh>
      <mesh position={[0, 24, 0]} rotation={[Math.PI / 2, 0, 0]} material={rock("#2e1d12", THREE.DoubleSide)}>
        <ringGeometry args={[2.6, 26, 40]} />
      </mesh>
      {/* the hole Leo fell through + a dusty light shaft */}
      <mesh position={[0, 27, 0]} material={rock("#2e1d12", THREE.BackSide)}>
        <cylinderGeometry args={[2.6, 2.6, 6, 24, 1, true]} />
      </mesh>
      <mesh position={[0, 29.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.6, 24]} />
        <meshBasicMaterial color="#e8f4ff" toneMapped={false} />
      </mesh>
      <mesh position={[0, 12, 0]}>
        <cylinderGeometry args={[2.5, 4.2, 24, 24, 1, true]} />
        <meshBasicMaterial color="#ffe8b0" transparent opacity={(0.07 + pulse * 0.25) * Math.max(0.3, dim)} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* gears on the back wall */}
      <Gear p={[0, 8, -12]} R={6.5} teeth={36} ang={a} />
      <Gear p={[-11.2, 6.2, -11.6]} R={4.6} teeth={26} ang={-a * 1.41 + 0.12} color="#9a6a33" />
      <Gear p={[10.6, 5.6, -11.4]} R={4.0} teeth={22} ang={-a * 1.62 + 0.2} color="#b07d40" />
      <Gear p={[6.8, 15.6, -11.8]} R={2.8} teeth={16} ang={-a * 2.3} color="#9a6a33" />
      <Gear p={[-7.4, 15.8, -11.8]} R={2.4} teeth={14} ang={-a * 2.7 + 0.3} color="#b07d40" />
      {/* catwalks */}
      {[6.3, 12.3].map((y) => (
        <group key={y}>
          <RB s={[40, 0.2, 1.6]} r={0.02} m={plastic("#5b3a24")} p={[0, y - 0.1, -10.4]} />
          <RB s={[40, 0.08, 0.08]} r={0.01} m={plastic("#3b2a1d")} p={[0, y + 1.0, -9.7]} />
        </group>
      ))}
      {/* the ZERO dial */}
      <mesh position={[0, 19.3, -12.95]} rotation={[Math.PI / 2, 0, 0]} material={plastic("#2a1b0e")}>
        <cylinderGeometry args={[3.7, 3.7, 0.3, 40]} />
      </mesh>
      <group position={[0, 19.3, -12.7]}>
        <Plane w={7} h={7} m={basic("ct_zero", zeroDialTex(), { transparent: true })} p={[0, 0, 0]} />
        <group position={[0, 0, 0.08]} rotation={[0, 0, (6 * Math.PI) / 180]}>
          <RB s={[0.22, 2.9, 0.08]} r={0.03} m={clay("#ff6b5b", "#ff2a2a", 1.2 * Math.max(0.3, dim), 0.2)} p={[0, 1.35, 0]} />
        </group>
        <RB s={[0.5, 0.5, 0.14]} r={0.1} m={plastic("#c9a227")} p={[0, 0, 0.1]} />
        <pointLight position={[0, 0, 2.2]} color="#ff7b5b" intensity={2.4 * dim} distance={7} />
      </group>
      {/* lanterns */}
      {[
        [-9, 3.2, -2],
        [9, 3.2, -2],
        [-5, 3.0, 8],
        [6, 3.0, 9],
        [0, 9.4, -9.4],
      ].map(([x, y, z], i) => (
        <group key={i}>
          <RB s={[0.3, 0.42, 0.3]} r={0.05} m={clay("#ffd08a", "#ff9f43", 2.4 * dim, 0.2)} p={[x, y, z]} />
          <pointLight position={[x, y - 0.3, z + 0.4]} color="#ffad5c" intensity={5 * dim} distance={13} />
        </group>
      ))}
      <Crowd t={t} still={dim < 0.5} />
      <Capstan p={[-2.2, 0, 2.2]} ang={a * 3} t={t} />
      <Capstan p={[3.2, 0, 5.6]} ang={dadSkip ? 0 : a * 3 + 0.5} t={t} skip={dadSkip ? 0 : -1} />
      <Capstan p={[-8.5, 0, 6.5]} ang={a * 3 + 1.1} t={t} />
    </group>
  );
};

// ---------------------------------------------------------------- cameras
function getCam(shot: ClockTownShot, p: number, s: Record<string, number>): Cam {
  const e = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "ct-tower":
      return lerpCam([v(1.9, 1.5, -8), v(0, 12.1, -41), 50], [v(1.6, 1.55, -9.2), v(0, 12.3, -41), 48], e);
    case "ct-shadow-street":
      return lerpCam([v(0, 9, 6), v(0, 1, -26), 50], [v(0, 8.4, 4.0), v(0, 1, -24), 48], e);
    case "ct-jump":
      return lerpCam([v(-4.0, 1.5, 0.8), v(3, 1.3, -8.2), 50], [v(-3.8, 1.5, 0.3), v(3, 1.4, -8.2), 48], e);
    case "ct-leo-look":
      return lerpCam([v(1.35, 1.3, -8.8), v(1.1, 1.2, -11), 48], [v(1.28, 1.28, -9.2), v(1.1, 1.24, -11), 44], e);
    case "ct-posters":
      return lerpCam([v(-3.4, 1.8, -15.3), v(-6.34, 1.85, -16), 46], [v(-4.6, 2.0, -16), v(-6.34, 2.1, -16), 40], e);
    case "ct-bell":
      return lerpCam([v(0.6, 15, -29.5), v(0, 18.2, -41), 56], [v(0.4, 15.6, -31), v(0, 18.4, -41), 54], e);
    case "ct-market-walk":
      return { pos: v(1.7, 1.35, s.leoZ + 3.4), look: v(0.8, 1.05, s.leoZ - 0.5), fov: 50 };
    case "ct-shadow-coming":
      return lerpCam([v(1.5, 1.55, -10.0), v(0.2, 2.4, -26), 54], [v(1.45, 1.5, -10.3), v(0.2, 2.2, -26), 50], e);
    case "ct-jump-dog":
      return lerpCam([v(3.8, 1.2, -10.4), v(0.9, 1.0, -12), 50], [v(3.6, 1.25, -10.6), v(0.9, 1.1, -12), 48], e);
    case "ct-grab":
      return lerpCam([v(2.4, 1.05, -10.3), v(0.6, 0.85, -12), 46], [v(2.2, 1.0, -10.5), v(0.6, 0.85, -12), 42], e);
    case "ct-grate":
      return lerpCam([v(2.4, 0.95, -10.0), v(0.5, 0.55, -12.4), 52], [v(2.2, 0.85, -10.3), v(0.5, 0.5, -12.4), 48], e);
    case "ct-hit":
      return lerpCam([v(1.6, 0.55, -9.2), v(0.6, 1.4, -12.5), 56], [v(1.5, 0.6, -9.4), v(0.6, 1.5, -12.6), 52], e);
    case "ct-open":
      return lerpCam([v(2.6, 4.6, -7.6), v(0.6, 0, -12), 52], [v(2.4, 5.2, -8.0), v(0.6, -0.4, -12), 50], e);
    case "ct-fall":
      return lerpCam([v(0.9, 3, 0.7), v(0, 24, 0), 64], [v(0.8, 4, 0.6), v(0, 24, 0), 60], e);
    case "ct-gears":
      return lerpCam([v(0, 4.6, 23), v(0, 9, -10), 56], [v(0.6, 5.4, 19.5), v(0, 9.5, -10), 54], e);
    case "ct-people":
      return lerpCam([v(6.8, 2.4, 9.2), v(-0.5, 1.2, 2.0), 52], [v(5.8, 2.2, 8.2), v(-0.5, 1.2, 2.0), 48], e);
    case "ct-man-turns":
      return lerpCam([v(3.5, 1.65, 10.4), v(3.2, 1.5, 7.5), 46], [v(3.4, 1.65, 10.0), v(3.2, 1.55, 7.5), 42], e);
    case "ct-dad":
      return lerpCam([v(3.25, 1.7, 9.9), v(3.2, 1.62, 7.5), 38], [v(3.24, 1.68, 9.6), v(3.2, 1.62, 7.5), 36], e);
    case "ct-leo-shock":
      return lerpCam([v(3.65, 1.85, 7.0), v(3.2, 1.25, 9.4), 40], [v(3.62, 1.82, 7.2), v(3.2, 1.25, 9.4), 38], e);
    case "ct-dad-talk":
      return lerpCam([v(8.6, 1.6, 8.45), v(3.2, 1.3, 8.45), 52], [v(8.2, 1.58, 8.45), v(3.2, 1.3, 8.45), 50], e);
    case "ct-dial":
      return lerpCam([v(0, 9, 10), v(0, 16.5, -13), 48], [v(0, 11, 4), v(0, 18, -13), 46], e);
    case "ct-dial-close":
      return lerpCam([v(0, 20.6, -6.6), v(0, 21.2, -13), 36], [v(0, 21.0, -7.6), v(0, 21.4, -13), 32], e);
    case "ct-bell-once":
      return lerpCam([v(2.2, 1.6, 9), v(0, 24, 0), 58], [v(2.0, 1.7, 8.2), v(0, 25, 0), 54], e);
  }
}

// ---------------------------------------------------------------- main
export const ClockTownScene3D: React.FC<{
  shot: ClockTownShot;
  durationInFrames?: number;
  faces?: Record<string, string>;
  talk?: TalkWindow[];
  beats?: number[];
}> = ({ shot, durationInFrames = 90, faces, talk, beats }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], clamp);
  const b = (i: number, def: number) => (beats && beats[i] !== undefined ? beats[i] : def);
  const ramp = (at: number, dur = 0.5) => interpolate(t, [at, at + dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const leoTalk = talkAmp(talk, "leo", t);
  const dadTalk = talkAmp(talk, "dad", t);
  const leoFace = (faces?.leo as Lv2Face) ?? "nervous";

  const under = ["ct-gears", "ct-people", "ct-man-turns", "ct-dad", "ct-leo-shock", "ct-dad-talk", "ct-dial", "ct-dial-close", "ct-bell-once"].includes(shot);
  const shaft = shot === "ct-fall";

  // shadow front per shot (z of the leading edge, moving toward +z)
  const front: number = (() => {
    switch (shot) {
      case "ct-shadow-street":
        return -40 + 6.5 * t;
      case "ct-jump":
        return -14.5 + 4.6 * t;
      case "ct-market-walk":
        return -36 + 2 * t;
      case "ct-shadow-coming":
        return -27 + 5.5 * t;
      case "ct-jump-dog":
        return -18.5 + 1.2 * t;
      case "ct-grab":
        return -17 + 1.2 * t;
      case "ct-grate":
        return -15.2 + 1.1 * t;
      case "ct-hit":
        return -13.4 + 4 * t;
      case "ct-open":
        return 30;
      default:
        return -60;
    }
  })();

  const leoZ = shot === "ct-market-walk" ? -17 + 1.2 * t : -12;
  const cam = getCam(shot, p, { leoZ });
  const camShade = !under && !shaft && cam.pos.z < front && cam.pos.z > front - SHADOW_LEN - 0.4 ? 0.38 : 1;
  const openK = shot === "ct-open" ? ramp(b(0, 0.25), 0.7) : 0;

  // clock: 11:59 until the bell, then 12:00
  const minute = shot === "ct-tower" || shot === "ct-shadow-street" || shot === "ct-jump" || shot === "ct-leo-look" || shot === "ct-posters" ? 59 : shot === "ct-bell" ? (t < b(0, 0.6) ? 59.6 : 60) : 60;
  const bellK = shot === "ct-bell" ? Math.max(0, t - b(0, 0.6)) : 0;
  const bell = bellK > 0 ? Math.sin(bellK * 4.2) * 0.42 * Math.exp(-bellK * 0.5) : 0;
  const pigeonsFly = shot === "ct-bell" ? ramp(b(0, 0.6), 2) : shot === "ct-market-walk" ? 0.4 + 0.3 * p : 0;

  // underground state
  const dim = shot === "ct-bell-once" ? (t >= b(1, 99) ? 0.12 : 1) : 1;
  const pulse = shot === "ct-bell-once" ? Math.max(0, 1 - Math.abs(t - b(0, 1.0)) * 1.6) : 0;
  const run = shot === "ct-bell-once" ? Math.min(t, b(1, 99)) + 40 : t + 40;
  const dadTurn = shot === "ct-man-turns" ? ramp(b(0, 0.35), 0.7) : 1;

  const bg = under || shaft ? (dim < 0.5 ? "#050302" : "#140b06") : camShade < 1 || shot === "ct-open" ? "#2a2a3e" : "#9fd2ff";
  const fog: [number, number] = under ? [16, 60] : shaft ? [10, 40] : [40, 120];
  const sun = under || shaft ? 0 : shot === "ct-open" ? 0.15 : 1.35 * camShade;

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: bg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={(shot === "ct-dad-talk" ? 1.1 : under || shaft ? 0.42 : shot === "ct-open" ? 0.35 : 0.72 * camShade) * (dim < 0.5 ? 0.25 : 1)} color={under || shaft ? "#ffcf9a" : "#fff4e0"} />
      <hemisphereLight args={[under || shaft ? "#ffb36b" : "#cfe8ff", under || shaft ? "#2a1608" : "#8a7356", (shot === "ct-dad-talk" ? 1.2 : under || shaft ? 0.5 : 0.9 * camShade) * (dim < 0.5 ? 0.2 : 1)]} />
      <directionalLight position={[-6, 30, -70]} intensity={sun} color="#ffe2b0" />
      <directionalLight position={[12, 16, 30]} intensity={under || shaft ? 0.12 : 0.55 * camShade} color="#dbeafe" />
      <fog attach="fog" args={[bg, fog[0], fog[1]]} />

      {!under && !shaft ? (
        <>
          <Town t={t} front={front} minute={minute} bell={bell} pigeonsFly={pigeonsFly} hide={["ct-leo-look", "ct-jump-dog", "ct-grab", "ct-grate", "ct-hit", "ct-open"].includes(shot) ? [7, 8, 9, 10, 11, 12] : []} />
          {shot === "ct-tower" ? <LeoBody p={[1.0, 0, -11]} rotY={Math.PI} face="nervous" t={t} talk={0} headRot={[-0.35, 0, 0]} /> : null}
          {shot === "ct-tower" ? <Dog p={[1.6, 0, -11.2]} rotY={Math.PI} t={t} sit /> : null}
          {shot === "ct-leo-look" ? (
            <>
              <LeoBody p={[1.0, 0, -11]} rotY={0} face={leoFace} t={t} talk={leoTalk} headRot={[-0.32, 0.25, 0]} />
              <Dog p={[1.65, 0, -10.75]} rotY={-0.4} t={t} sit />
              <pointLight position={[1.4, 1.8, -9.8]} color="#fff4e0" intensity={1.2} distance={3} />
            </>
          ) : null}
          {shot === "ct-market-walk" ? (
            <>
              <LeoBody p={[0.9, 0, leoZ]} rotY={0} face="nervous" t={t} talk={leoTalk} walk={0.7} phase={6.5} headRot={[0, Math.sin(t * 2) * 0.35, 0]} />
              <Dog p={[1.55, 0, leoZ + 0.25]} rotY={0} t={t} walk={1} />
              <RB s={[0.66, 0.025, 0.025]} r={0.005} m={plastic("#d62839")} p={[1.2, 0.62, leoZ + 0.35]} rot={[0, 0.3, -0.5]} />
            </>
          ) : null}
          {shot === "ct-shadow-coming" ? (
            <>
              <LeoBody p={[0.8, 0, -12.5]} rotY={Math.PI} face="terrified" t={t} talk={leoTalk} sweat headRot={[-0.1, Math.sin(t * 5) * 0.2, 0]} />
              <Dog p={[1.45, 0, -12.6]} rotY={Math.PI} t={t} sit />
            </>
          ) : null}
          {shot === "ct-jump-dog" ? (
            (() => {
              const k = interpolate(t, [b(0, 0.1), b(0, 0.1) + 0.75], [0, 1], clamp);
              const y = Math.sin(k * Math.PI) * 0.85;
              return (
                <>
                  <LeoBody p={[0.6, y, -12]} rotY={Math.PI / 2} face="terrified" t={t} talk={leoTalk} sweat armsUp={k > 0 && k < 1} headRot={[0.15, 0, 0]} />
                  <Dog p={[1.55, 0, -12]} rotY={-Math.PI / 2} t={t} sit />
                  <pointLight position={[2.6, 2.0, -11]} color="#fff4e0" intensity={1.4} distance={4} />
                </>
              );
            })()
          ) : null}
          {shot === "ct-grab" || shot === "ct-grate" || shot === "ct-hit" ? (
            <>
              <LeoBody
                p={[0.6, shot === "ct-grab" ? 0 : -0.2, -12]}
                rotY={Math.PI / 2 - 0.35}
                face="terrified"
                t={t}
                talk={leoTalk}
                carry
                sweat
                walk={shot === "ct-grab" ? 0 : 0.35}
                phase={22}
                headRot={shot === "ct-hit" ? [-0.2, -0.9, 0] : [0.3, 0, 0]}
              />
              <pointLight position={[1.8, 1.6, -10.8]} color="#fff4e0" intensity={shot === "ct-hit" ? 0.6 : 1.4} distance={4} />
            </>
          ) : null}
          {shot === "ct-open" ? (
            <>
              {/* the street opens like a mouth: two cobble jaws lift, gear teeth glowing below */}
              <RB s={[3.4, 0.03, 2.6]} r={0.005} m={clay("#2a0f04", "#ff6a1a", 1.4 * openK, 0.3)} p={[0.6, 0.015, -12]} />
              {[-1, 1].map((sd) => (
                <group key={sd} position={[0.6 + sd * 1.7, 0.02, -12]} rotation={[0, 0, sd * openK * 1.05]}>
                  <RB s={[1.7, 0.28, 2.6]} r={0.03} m={studsMat("#9a8a74", 2, 3, true)} p={[-sd * 0.85, 0.12, 0]} />
                  {Array.from({ length: 5 }).map((_, i) => (
                    <RB key={i} s={[0.24, 0.32, 0.26]} r={0.03} m={plastic("#c9a227", "#7a5a10", 0.3)} p={[-sd * 1.66, -0.1, -1.0 + i * 0.5]} rot={[0, 0, sd * 0.3]} />
                  ))}
                </group>
              ))}
              <pointLight position={[0.6, 0.7, -12]} color="#ff7a2a" intensity={10 * openK} distance={8} />
              <LeoBody p={[0.6, -ramp(b(0, 0.25) + 0.45, 0.8) * 2.2 - 0.2, -12]} rotY={Math.PI / 2 - 0.35} face="terrified" t={t} talk={leoTalk} carry sweat headRot={[-0.4, 0, 0]} />
            </>
          ) : null}
        </>
      ) : null}

      {shaft ? (
        <>
          <mesh position={[0, 15, 0]} material={rock("#3a2618", THREE.BackSide)}>
            <cylinderGeometry args={[2.6, 2.6, 34, 24, 1, true]} />
          </mesh>
          <mesh position={[0, 31.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.6, 24]} />
            <meshBasicMaterial color="#e8f4ff" toneMapped={false} />
          </mesh>
          <pointLight position={[0, 28, 0]} color="#e8f4ff" intensity={14} distance={30} decay={1} />
          <pointLight position={[0.6, 21 - p * 15 + 1.5, 0.8]} color="#ffe2b8" intensity={5} distance={6} />
          {[6, 13, 20].map((y) => (
            <group key={y}>
              <RB s={[0.25, 0.4, 0.25]} r={0.05} m={clay("#ffd08a", "#ff9f43", 2.4, 0.2)} p={[-2.35, y, 0.4]} />
              <pointLight position={[-1.9, y, 0.4]} color="#ffad5c" intensity={4} distance={7} />
            </group>
          ))}
          <pointLight position={[0, 1, 0]} color="#ff9f43" intensity={4} distance={14} />
          {Array.from({ length: 14 }).map((_, i) => {
            const rnd = mulberry32(i + 50);
            const y = 30 - ((t * (7 + rnd() * 4) + rnd() * 20) % 26);
            return <RB key={i} s={[0.16, 0.12, 0.16]} r={0.02} m={plastic("#9a8a74")} p={[(rnd() - 0.5) * 3.6, y, (rnd() - 0.5) * 3.6]} rot={[t * 3 + i, t * 2, 0]} />;
          })}
          <group position={[0, 21 - p * 15, 0]} rotation={[Math.PI / 2 - 0.4 + Math.sin(t * 2) * 0.15, t * 0.6, 0]}>
            <LeoBody p={[0, -0.8, 0]} rotY={0} face="terrified" t={t} talk={leoTalk} carry sweat headRot={[0.3, 0, 0]} />
          </group>
        </>
      ) : null}

      {under ? (
        <>
          <Cavern t={t} run={run} dim={dim} pulse={pulse} dadSkip={["ct-man-turns", "ct-dad", "ct-leo-shock", "ct-dad-talk"].includes(shot)} />
          {shot === "ct-gears" ? (
            <>
              <RB s={[3.4, 0.5, 2.4]} r={0.06} m={plastic("#5b4030")} p={[1.4, 0.25, 15]} />
              <LeoBody p={[1.2, 0.5, 15]} rotY={Math.PI} face="shocked" t={t} talk={leoTalk} carry />
              <pointLight position={[1.6, 2.4, 16.5]} color="#ffcf9a" intensity={2} distance={5} />
            </>
          ) : null}
          {["ct-man-turns", "ct-dad", "ct-leo-shock", "ct-dad-talk"].includes(shot) ? (
            <>
              <RobloxChar
                position={[3.2, 0, 7.5]}
                rotation={[0, Math.PI - dadTurn * Math.PI, 0]}
                {...DAD}
                beard={DAD.hair}
                face={shot === "ct-dad-talk" ? "nervous" : "shocked"}
                sweat
                armLRot={dadTurn < 0.5 ? [-1.3, 0, 0.3] : [-0.2, 0, 0.1]}
                armRRot={dadTurn < 0.5 ? [-1.3, 0, -0.3] : shot === "ct-dad-talk" ? [-1.0, 0, -0.2] : [-0.2, 0, -0.1]}
                talk={dadTalk}
                t={t}
              />
              <pointLight position={[3.4, 2.4, 9.0]} color="#ffd29a" intensity={2.4} distance={4.5} />
            </>
          ) : null}
          {shot === "ct-leo-shock" || shot === "ct-dad-talk" ? (
            <>
              <LeoBody p={[3.2, 0, 9.4]} rotY={Math.PI} face="shocked" t={t} talk={leoTalk} carry headRot={[0.2, 0, 0]} />
              <pointLight position={[3.0, 2.2, 8.0]} color="#ffd29a" intensity={1.6} distance={4} />
              {shot === "ct-dad-talk" ? <pointLight position={[5.6, 2.0, 8.45]} color="#ffd9a8" intensity={9} distance={10} /> : null}
            </>
          ) : null}
        </>
      ) : null}
    </ThreeCanvas>
  );
};
