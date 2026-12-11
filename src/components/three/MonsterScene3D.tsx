import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, mulberry32 } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Lv2Face, plastic } from "./RobloxLurkerV2Scene3D";
import { Bench, Lamp, Rain } from "./RobloxLurkerV3Scene3D";
import { ToonOutfit } from "./ToonChar";
import { R6_CHEST_Y, R6_CHEST_Z, RobloxR6, r6HandTip } from "./RobloxR6";
import { Hud, SwayTree, glowMat, hudMat, signTex, surfMat, windowsTex } from "./FireflyScene3D";
import { handheld, key1, settle } from "./animKeys";

/**
 * "In This World: The Monster Under the Bridge" — recipe VIRAL_PLAYBOOK 10.15 (Roblox R6), director checklist 10.19, section 11.
 * World rule: once a year the town picks someone to ask the monster under the old bridge ONE question; if it answers right,
 * you vanish. It never uses its own voice: it only knows what someone already said out loud. Lily asks its name. It cries.
 * Locations (one group each, far apart): the bridge (origin), town square (x 80), street at sunset (x -80).
 * Moods at the bridge: blue dusk (present), sepia day (Tom flashback), sepia rain (Joe flashback). Same framing, other light.
 */

export type MonsterShot =
  | "mb-hook"
  | "mb-square"
  | "mb-wall"
  | "mb-board"
  | "mb-picked"
  | "mb-crowd"
  | "mb-tom"
  | "mb-tom-ask"
  | "mb-tom-answer"
  | "mb-tom-vanish"
  | "mb-teacher"
  | "mb-joe"
  | "mb-joe-photo"
  | "mb-joe-answer"
  | "mb-joe-vanish"
  | "mb-walk"
  | "mb-high"
  | "mb-rail"
  | "mb-ask"
  | "mb-eyes"
  | "mb-level"
  | "mb-cry"
  | "mb-reach"
  | "mb-final";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const SQ = 80; // town square
const ST = -80; // street to the bridge
const W_Y = -0.45; // river surface
const ASKER: V3 = [0, 0, 4.2]; // on the asking stone, facing the arch (-z)
const RAIL_Z = 3.79;
const KID = 0.8;
const ADULT = 0.95;
const COLD = new THREE.Color("#7fd8ff");
const WARM = new THREE.Color("#ffb347");

// ---------------------------------------------------------------- outfits
const LILY: ToonOutfit = { skin: "#f1c27d", torso: "#f08c00", pants: "#364fc7", hair: "#6b3e1f", hairStyle: "long", shoes: "#f8f9fa" };
const TOM: ToonOutfit = { skin: "#8d5524", torso: "#2f9e44", pants: "#343a40", hair: "#1b1b1b", cap: "#e03131", shoes: "#f8f9fa" };
const JOE: ToonOutfit = { skin: "#e0ac69", torso: "#6f4e37", jacketOver: "#e9ecef", pants: "#495057", hair: "#ced4da", cap: "#5c4033", shoes: "#2b2b2b" };
const TEACHER: ToonOutfit = { skin: "#c68642", torso: "#5c5f66", jacketOver: "#f8f9fa", pants: "#343a40", hair: "#2b2b2b", shoes: "#212529" };
const FOLK: ToonOutfit[] = [
  { skin: "#f1c27d", torso: "#1971c2", pants: "#212529", hair: "#3b2415", shoes: "#e9ecef" },
  { skin: "#8d5524", torso: "#e64980", pants: "#495057", hair: "#111111", hairStyle: "bun", shoes: "#212529" },
  { skin: "#e0ac69", torso: "#f59f00", pants: "#343a40", hair: "#a0522d", cap: "#2b8a3e", shoes: "#f8f9fa" },
  { skin: "#c68642", torso: "#7048e8", pants: "#212529", hair: "#2b2b2b", hairStyle: "long", shoes: "#e9ecef" },
  { skin: "#ffdbac", torso: "#0ca678", pants: "#1c3d6e", hair: "#e0c068", shoes: "#212529" },
  { skin: "#a0673d", torso: "#d9480f", jacketOver: "#f1f3f5", pants: "#343a40", hair: "#111111", shoes: "#212529" },
  { skin: "#f1c27d", torso: "#495057", pants: "#1c3d6e", hair: "#ced4da", cap: "#1971c2", shoes: "#212529" },
  { skin: "#e0ac69", torso: "#c2255c", pants: "#212529", hair: "#3b2415", hairStyle: "long", shoes: "#f8f9fa" },
];

// ---------------------------------------------------------------- textures
function letterTex(ch: string): THREE.Texture {
  return canvasTex(`mb_letter_${ch}`, 128, 176, (g) => {
    g.fillStyle = "#1b1e24";
    g.fillRect(0, 0, 128, 176);
    g.fillStyle = "#f8f3e6";
    g.beginPath();
    g.roundRect(8, 8, 112, 160, 12);
    g.fill();
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(8, 86, 112, 4);
    g.fillStyle = "#1b1e24";
    g.font = "900 120px 'Arial Black', Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(ch, 64, 96);
  });
}
/** simple block portrait: square head, hair, smile, name plate (memorial wall, Joe's photo) */
function portraitTex(key: string, skin: string, hair: string, bg: string, name: string, bun = false): THREE.Texture {
  return canvasTex(`mb_port_${key}`, 200, 260, (g) => {
    g.fillStyle = "#f4ead5";
    g.fillRect(0, 0, 200, 260);
    g.fillStyle = bg;
    g.fillRect(14, 14, 172, 182);
    g.fillStyle = skin;
    g.beginPath();
    g.roundRect(56, 56, 88, 96, 22);
    g.fill();
    g.fillRect(64, 150, 72, 46);
    g.fillStyle = hair;
    g.beginPath();
    g.roundRect(50, 46, 100, 34, 14);
    g.fill();
    if (bun) {
      g.beginPath();
      g.arc(100, 40, 20, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#1b1e24";
    g.fillRect(78, 96, 10, 14);
    g.fillRect(112, 96, 10, 14);
    g.lineWidth = 5;
    g.strokeStyle = "#1b1e24";
    g.beginPath();
    g.arc(100, 118, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    g.fillStyle = "#3d3326";
    g.font = "900 40px 'Arial Black', Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(name, 100, 228);
  });
}
function sepiaVignetteTex(): THREE.Texture {
  return canvasTex("mb_sepvig", 256, 456, (g) => {
    g.clearRect(0, 0, 256, 456);
    const gr = g.createRadialGradient(128, 228, 80, 128, 228, 290);
    gr.addColorStop(0, "rgba(60,40,20,0)");
    gr.addColorStop(1, "rgba(60,40,20,0.85)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 456);
  });
}
function skyTex(key: string, top: string, bottom: string): THREE.Texture {
  return canvasTex(`mb_sky_${key}`, 64, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, top);
    gr.addColorStop(1, bottom);
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 256);
  });
}

// ---------------------------------------------------------------- geometry
let archGeoCache: THREE.ExtrudeGeometry | null = null;
/** stone bridge face with the arch cut out, 4.4 m deep, centred on z = 0 */
function archGeo(): THREE.ExtrudeGeometry {
  if (archGeoCache) return archGeoCache;
  const s = new THREE.Shape();
  s.moveTo(-12, -1.4);
  s.lineTo(12, -1.4);
  s.lineTo(12, 4.9);
  s.lineTo(-12, 4.9);
  s.lineTo(-12, -1.4);
  const h = new THREE.Path();
  h.moveTo(-3.4, -1.4);
  h.lineTo(3.4, -1.4);
  h.lineTo(3.4, 1.0);
  h.absarc(0, 1.0, 3.4, 0, Math.PI, false);
  h.lineTo(-3.4, -1.4);
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 4.4, bevelEnabled: false, curveSegments: 40 });
  g.translate(0, 0, -2.2);
  archGeoCache = g;
  return g;
}
const triGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.16, 0);
  s.lineTo(0.16, 0);
  s.lineTo(0, -0.3);
  s.lineTo(-0.16, 0);
  return new THREE.ShapeGeometry(s);
})();

// ---------------------------------------------------------------- people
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
  armL?: V3;
  armR?: V3;
  head?: V3;
  legL?: V3;
  legR?: V3;
  idle?: number;
  lean?: number;
  handL?: React.ReactNode;
  handR?: React.ReactNode;
  chest?: React.ReactNode;
  squash?: number;
  seed?: number;
  hideHead?: boolean;
}> = ({ c, p, rotY = 0, s = ADULT, face = "relief", t, talk = 0, walk = 0, phase = 7, armL, armR, head, legL, legR, idle = 1, lean = 0, handL, handR, chest, squash = 0, seed, hideHead }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <group scale={[s, s, s]}>
      <RobloxR6
        {...c}
        idle={idle}
        seed={seed ?? p[0] * 3.1 + p[2] * 1.7}
        face={talk <= 0 && (face === "shocked" || face === "terrified") ? "wide-shut" : face}
        walkPhase={t * phase}
        walkAmp={walk}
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
        chest={chest}
        squash={squash}
        hideHead={hideHead}
      />
    </group>
  </group>
);
/** Lily's teal backpack (on the back) and its straps (painted on the front) */
const Backpack: React.FC = () => (
  <>
    <RB s={[0.5, 0.56, 0.22]} r={0.06} m={plastic("#12b886")} p={[0, R6_CHEST_Y + 0.04, -R6_CHEST_Z - 0.11]} />
    <RB s={[0.36, 0.2, 0.06]} r={0.03} m={plastic("#0b7285")} p={[0, R6_CHEST_Y - 0.08, -R6_CHEST_Z - 0.24]} />
    {[-0.17, 0.17].map((x) => (
      <RB key={x} s={[0.07, 0.66, 0.012]} r={0.004} m={plastic("#0b7285")} p={[x, R6_CHEST_Y + 0.02, R6_CHEST_Z + 0.004]} />
    ))}
  </>
);
/** umbrella with its handle at the origin and the shaft along +y; open 0 (folded) .. 1 (open) */
const Umbrella: React.FC<{ open: number }> = ({ open }) => (
  <group>
    <RB s={[0.035, 0.95, 0.035]} r={0.01} m={plastic("#2b2b2b")} p={[0, 0.47, 0]} />
    <mesh position={[0, 0.03, 0.05]} rotation={[0, Math.PI / 2, 0]} material={plastic("#6f4e37")}>
      <torusGeometry args={[0.05, 0.015, 8, 16, Math.PI]} />
    </mesh>
    <mesh position={[0, lerp(0.55, 0.88, open), 0]} material={plastic("#c92a2a")}>
      <coneGeometry args={[lerp(0.07, 0.72, open), lerp(0.62, 0.3, open), 12, 1, true]} />
    </mesh>
    <mesh position={[0, lerp(0.55, 0.88, open), 0]} rotation={[Math.PI, 0, 0]} material={plastic("#8f1d1d")}>
      <coneGeometry args={[lerp(0.068, 0.7, open), lerp(0.6, 0.28, open), 12, 1, true]} />
    </mesh>
  </group>
);
/** someone vanishing: sparks rise out of the body volume and fade; a flash on the moment */
const VanishFx: React.FC<{ p: V3; t: number; t0: number; color: string; s: number }> = ({ p, t, t0, color, s }) => {
  const u = t - t0;
  if (u < -0.4 || u > 2.4) return null;
  const pre = Math.max(0, Math.min(1, (u + 0.4) / 0.4));
  return (
    <group position={p}>
      {u < 0.6 ? (
        <mesh position={[0, 1.0 * s, 0.2]} material={glowMat(color, Math.max(0, u < 0 ? pre * 0.6 : 0.9 * (1 - u / 0.6)))}>
          <planeGeometry args={[2.6 * s, 2.6 * s]} />
        </mesh>
      ) : null}
      {u > 0
        ? Array.from({ length: 46 }).map((_, i) => {
            const r = mulberry32(i * 31 + 7);
            const x0 = (r() - 0.5) * 0.8 * s;
            const y0 = r() * 1.75 * s;
            const z0 = (r() - 0.5) * 0.4 * s;
            const vy = 0.5 + r() * 1.3;
            const vx = (r() - 0.5) * 0.9;
            const life = 1.2 + r() * 1.0;
            const k = u / life;
            if (k > 1) return null;
            return (
              <mesh key={i} position={[x0 + vx * u + Math.sin(u * 4 + i) * 0.05, y0 + vy * u, z0 + vx * 0.3 * u]} scale={0.035 * (1 - k * 0.7)} material={clay("#fffbe6", color, 3.2 * (1 - k), 0.2)}>
                <boxGeometry args={[1, 1, 1]} />
              </mesh>
            );
          })
        : null}
      {u > -0.1 && u < 0.8 ? <pointLight position={[0, 1.0 * s, 0.4]} color={color} intensity={6 * (1 - Math.abs(u) / 0.8)} distance={5} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------- the monster
/**
 * Mossy stone creature that fills the dark of the arch. Local origin at the water line, face toward +z.
 * open: eyelids (0 shut .. 1 open); mouth 0..1; warm: eye colour cold blue -> amber; cry: tears; bow: head lowers;
 * fwd: leans out toward the asking stone; flare: eyes blaze when it answers; tremble: pupils shake.
 */
const EX = 0.85;
const EYE_Y = 2.45;
const FACE_Z = 1.6;
const Monster: React.FC<{ t: number; open: number; mouth: number; warm: number; cry: number; bow: number; fwd: number; flare: number; tremble: number; look: V3 }> = ({ t, open, mouth, warm, cry, bow, fwd, flare, tremble, look }) => {
  const col = COLD.clone().lerp(WARM, warm);
  const hex = `#${col.getHexString()}`;
  const breath = Math.sin(t * 1.1) * 0.015;
  const base: V3 = [0, W_Y + breath - bow * 0.35, -0.9 + fwd * 0.9];
  // pupils look at the asker (world target), with an optional shake
  const pupil = (side: number): [number, number] => {
    const ex = side * EX;
    const ey = base[1] + EYE_Y;
    const ez = base[2] + FACE_Z;
    const d = v(look[0] - ex, look[1] - ey, look[2] - ez).normalize();
    return [d.x * 0.16 + Math.sin(t * 31 + side) * 0.02 * tremble, d.y * 0.16 + Math.cos(t * 27) * 0.02 * tremble];
  };
  const mouthH = 0.08 + mouth * 0.85;
  const stone = plastic("#4d5a53", "#000000", 0, 0.9);
  const moss = plastic("#4f6b3a", "#000000", 0, 0.95);
  return (
    <group position={base} rotation={[bow * 0.16, 0, 0]}>
      <group scale={[1, 1 + breath * 0.6, 1]}>
        <RB s={[5.8, 3.95, 3.2]} r={0.55} m={stone} p={[0, 1.75, 0]} />
        {/* brow, cheeks, horns, moss */}
        <RB s={[4.2, 0.42, 0.55]} r={0.16} m={plastic("#323b37", "#000000", 0, 0.9)} p={[0, EYE_Y + 0.62, FACE_Z - 0.12]} />
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <RB s={[0.9, 0.7, 0.4]} r={0.14} m={plastic("#4a5650", "#000000", 0, 0.9)} p={[sd * 2.15, 1.7, FACE_Z - 0.1]} />
            <RB s={[0.5, 0.75, 0.5]} r={0.14} m={stone} p={[sd * 1.7, 3.95, 0.3]} rot={[0, 0, sd * -0.35]} />
          </group>
        ))}
        <RB s={[4.9, 0.3, 2.3]} r={0.12} m={moss} p={[0, 3.72, -0.1]} />
        <RB s={[1.4, 0.22, 0.3]} r={0.08} m={moss} p={[-1.6, 3.4, FACE_Z - 0.05]} />
        <RB s={[0.9, 0.18, 0.3]} r={0.08} m={moss} p={[1.9, 0.9, FACE_Z - 0.05]} />
        {/* eyes */}
        {[-1, 1].map((sd) => {
          const [px, py] = pupil(sd);
          const lid = 1 - open;
          return (
            <group key={sd} position={[sd * EX, EYE_Y, FACE_Z]}>
              <mesh position={[0, 0, 0.005]}>
                <circleGeometry args={[0.5, 32]} />
                <meshBasicMaterial color="#0d1114" />
              </mesh>
              <mesh position={[0, 0, 0.012]} scale={[1, Math.max(0.02, open), 1]}>
                <circleGeometry args={[0.41, 32]} />
                <meshBasicMaterial color={hex} toneMapped={false} />
              </mesh>
              <mesh position={[px, py * open, 0.018]} scale={[1, Math.max(0.02, open), 1]}>
                <circleGeometry args={[0.16, 24]} />
                <meshBasicMaterial color="#0a0d10" />
              </mesh>
              {open > 0.5 ? (
                <mesh position={[px + 0.1, py + 0.11, 0.022]}>
                  <circleGeometry args={[0.05, 12]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              ) : null}
              {/* eyelid slides down from the brow */}
              <RB s={[1.1, 1.0, 0.14]} r={0.08} m={stone} p={[0, 0.95 - lid * 0.95, 0.06]} />
              <mesh position={[0, 0, 0.09]} material={glowMat(hex, Math.min(1, (0.25 + flare * 0.5 + warm * 0.15) * open))}>
                <planeGeometry args={[2.0 + flare, 2.0 + flare]} />
              </mesh>
              {/* tears */}
              {cry > 0
                ? [0, 1, 2].map((i) => {
                    const u = (t * 0.75 + i / 3 + (sd > 0 ? 0.17 : 0)) % 1;
                    return (
                      <mesh key={i} position={[sd * -0.12 + Math.sin(u * 6) * 0.03, -0.45 - u * 2.1, 0.1]} scale={[0.07 + u * 0.03, 0.11 + u * 0.05, 0.05]} material={clay("#e7f8ff", hex, 1.4 * cry, 0.1)}>
                        <sphereGeometry args={[1, 12, 10]} />
                      </mesh>
                    );
                  })
                : null}
              {cry > 0 ? (
                <mesh position={[sd * -0.12, -1.25, 0.06]}>
                  <planeGeometry args={[0.07, 1.6]} />
                  <meshBasicMaterial color="#dff6ff" transparent opacity={0.45 * cry} depthWrite={false} toneMapped={false} />
                </mesh>
              ) : null}
            </group>
          );
        })}
        {/* mouth: the top edge stays, it opens downward; stone teeth hang from the top */}
        <group position={[0, 1.4, FACE_Z + 0.01]}>
          <RB s={[2.5, mouthH, 0.1]} r={0.04} m={plastic("#07090b")} p={[0, -mouthH / 2, 0]} />
          {mouth > 0.05 ? (
            <mesh position={[0, -mouthH / 2, 0.06]} material={glowMat(hex, Math.min(0.8, mouth * 0.6))}>
              <planeGeometry args={[2.4, mouthH * 1.4]} />
            </mesh>
          ) : null}
          {[-0.9, -0.45, 0, 0.45, 0.9].map((x) => (
            <RB key={x} s={[0.2, 0.2, 0.12]} r={0.05} m={plastic("#9aa3a0", "#000000", 0, 0.8)} p={[x, -0.07, 0.03]} />
          ))}
        </group>
        <pointLight position={[0, EYE_Y - 0.2, FACE_Z + 1.4]} color={hex} intensity={1.1 + flare * 4 + warm * 1.4} distance={10} />
      </group>
      {/* tear ripples on the water and the eyes' reflection */}
      {cry > 0
        ? [-1, 1].map((sd) =>
            [0, 1].map((i) => {
              const u = (t * 0.9 + i * 0.5 + (sd > 0 ? 0.25 : 0)) % 1;
              return (
                <mesh key={`${sd}_${i}`} position={[sd * (EX - 0.12), W_Y - base[1] + 0.02, FACE_Z + 0.35]} rotation={[-Math.PI / 2, 0, 0]} scale={0.2 + u * 1.2}>
                  <ringGeometry args={[0.8, 1, 32]} />
                  <meshBasicMaterial color="#dff6ff" transparent opacity={0.5 * (1 - u) * cry} depthWrite={false} />
                </mesh>
              );
            }),
          )
        : null}
    </group>
  );
};

// ---------------------------------------------------------------- the bridge
const Lantern: React.FC<{ p: V3; t: number; lit: boolean; light?: boolean }> = ({ p, t, lit, light = false }) => {
  const sw = Math.sin(t * 1.4 + p[2]) * 0.12;
  return (
    <group position={p}>
      <RB s={[0.12, 2.1, 0.12]} r={0.02} m={plastic("#5b3a24")} p={[0, 1.05, 0]} />
      <RB s={[0.55, 0.08, 0.08]} r={0.02} m={plastic("#5b3a24")} p={[-0.22, 2.05, 0]} />
      <group position={[-0.45, 2.0, 0]} rotation={[0, 0, sw]}>
        <RB s={[0.02, 0.18, 0.02]} r={0.005} m={plastic("#222")} p={[0, -0.09, 0]} />
        <RB s={[0.2, 0.28, 0.2]} r={0.04} m={clay(lit ? "#fff2b8" : "#d9d2c0", lit ? "#ffb347" : "#000000", lit ? 2.2 : 0, 0.2)} p={[0, -0.32, 0]} />
        <RB s={[0.26, 0.05, 0.26]} r={0.02} m={plastic("#2b2b2b")} p={[0, -0.16, 0]} />
        {lit && light ? <pointLight position={[0, -0.4, 0.1]} color="#ffbe6b" intensity={1.6} distance={6} /> : null}
      </group>
    </group>
  );
};
const Reeds: React.FC<{ p: V3; t: number; n?: number }> = ({ p, t, n = 6 }) => (
  <group position={p}>
    {Array.from({ length: n }).map((_, i) => {
      const r = mulberry32(i * 13 + Math.round(p[2] * 10));
      const h = 0.5 + r() * 0.6;
      return <RB key={i} s={[0.04, h, 0.04]} r={0.01} m={plastic(i % 2 ? "#5c7a3a" : "#7a8f42")} p={[(r() - 0.5) * 0.7, h / 2, (r() - 0.5) * 0.7]} rot={[Math.sin(t * 1.6 + i) * 0.08, 0, Math.sin(t * 1.2 + i * 2) * 0.1]} />;
    })}
  </group>
);

type Mood = "dusk" | "sepia" | "rain";
const Bridge: React.FC<{ t: number; mood: Mood }> = ({ t, mood }) => {
  const lit = mood === "dusk";
  const stone = surfMat("brick", "#8d939b", 0.28, 0.28);
  return (
    <group>
      {/* bridge face with the arch, keystones, parapets, deck lamps */}
      <mesh geometry={archGeo()} material={stone} />
      {Array.from({ length: 15 }).map((_, i) => {
        const a = (i / 14) * Math.PI;
        return <RB key={i} s={[0.5, 0.7, 0.2]} r={0.04} m={plastic(i === 7 ? "#a8aeb6" : "#9aa1aa", "#000000", 0, 0.85)} p={[Math.cos(a) * 3.62, 1.0 + Math.sin(a) * 3.62, 2.25]} rot={[0, 0, a - Math.PI / 2]} />;
      })}
      {[-1.95, 1.95].map((z) => (
        <RB key={z} s={[24, 0.7, 0.4]} r={0.05} m={plastic("#868c94", "#000000", 0, 0.85)} p={[0, 5.25, z]} />
      ))}
      {lit ? [-6, 6].map((x) => <Lamp key={x} p={[x, 4.9, 1.9]} side={x > 0 ? -1 : 1} color="#ffcf8a" />) : null}
      {/* ivy hanging from the arch edge, swaying */}
      {[-2.6, -1.4, 0.3, 1.8, 2.7].map((x, i) => {
        const top = 1.0 + Math.sqrt(Math.max(0, 3.4 * 3.4 - x * x));
        const len = 0.6 + (i % 3) * 0.35;
        return <RB key={x} s={[0.16, len, 0.04]} r={0.02} m={plastic("#3f6b2a")} p={[x + Math.sin(t * 1.1 + i) * 0.03, top - len / 2, 2.28]} rot={[0, 0, Math.sin(t * 1.1 + i) * 0.05]} />;
      })}
      {/* dark under the arch: back wall far behind the monster */}
      <mesh position={[0, 1.5, -2.6]}>
        <planeGeometry args={[7, 6]} />
        <meshBasicMaterial color="#05070a" />
      </mesh>
      {/* river, flow streaks, banks, walls */}
      <mesh position={[0, W_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.2, 80]} />
        <meshStandardMaterial color={mood === "sepia" ? "#4b6a6e" : "#163646"} roughness={0.15} metalness={0.25} />
      </mesh>
      {Array.from({ length: 34 }).map((_, i) => {
        const r = mulberry32(i * 7 + 1);
        const z = ((r() * 40 + t * (0.9 + r() * 0.5)) % 40) - 14;
        return (
          <mesh key={i} position={[(r() - 0.5) * 6.4, W_Y + 0.01, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.04, 0.5 + r() * 0.8]} />
            <meshBasicMaterial color="#cfe8ff" transparent opacity={0.18} depthWrite={false} />
          </mesh>
        );
      })}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * 10.4, -0.5, 0]} material={surfMat("grass", mood === "dusk" ? "#3c5a3a" : "#6f8a4a", 6, 30)}>
            <boxGeometry args={[14, 1, 80]} />
          </mesh>
          <mesh position={[sd * 3.5, -0.75, 0]} material={surfMat("brick", "#7c828a", 0.5, 20)}>
            <boxGeometry args={[0.2, 1.5, 80]} />
          </mesh>
        </group>
      ))}
      <mesh position={[5.1, 0.012, 10]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("concrete", "#9c968a", 1, 14)}>
        <planeGeometry args={[1.5, 22]} />
      </mesh>
      {/* the asking stone, stepping stones, the rail, the sign */}
      <mesh position={[0, -0.3, 4.3]} material={plastic("#8a8f96", "#000000", 0, 0.9)}>
        <cylinderGeometry args={[1.25, 1.35, 0.6, 28]} />
      </mesh>
      {[
        [1.95, 4.6, 0.45],
        [2.9, 4.95, 0.42],
      ].map(([x, z, r]) => (
        <mesh key={x} position={[x, -0.22, z]} material={plastic("#80868d", "#000000", 0, 0.9)}>
          <cylinderGeometry args={[r, r + 0.06, 0.4, 18]} />
        </mesh>
      ))}
      {[-1.0, -0.25].map((x) => (
        <RB key={x} s={[0.1, 0.86, 0.1]} r={0.02} m={plastic("#6b4a2b")} p={[x, 0.43, RAIL_Z]} />
      ))}
      <RB s={[0.86, 0.07, 0.08]} r={0.02} m={plastic("#7a5531")} p={[-0.62, 0.8, RAIL_Z]} />
      <group position={[4.3, 0, 2.2]} rotation={[0, -0.5, 0]}>
        <RB s={[0.12, 1.6, 0.12]} r={0.02} m={plastic("#5b3a24")} p={[0, 0.8, 0]} />
        <mesh position={[0, 1.45, 0.07]}>
          <planeGeometry args={[1.3, 0.42]} />
          <meshStandardMaterial map={signTex("mb_one", "ONE QUESTION ONLY", "#f1e3c2", "#5b3a24", 512, 150, 56)} />
        </mesh>
      </group>
      {/* lanterns, reeds, trees, mist */}
      <Lantern p={[3.9, 0, 3.0]} t={t} lit={lit} light />
      <Lantern p={[-3.9, 0, 3.0]} t={t} lit={lit} light />
      <Lantern p={[3.9, 0, 8.6]} t={t} lit={lit} />
      <Lantern p={[-3.9, 0, 8.6]} t={t} lit={lit} />
      {[
        [3.8, 0, 5.6],
        [-3.8, 0, 6.2],
        [3.8, 0, 12],
        [-3.8, 0, 11],
        [3.8, 0, -4],
        [-3.8, 0, -5],
      ].map((p) => (
        <Reeds key={`${p[0]}_${p[2]}`} p={p as V3} t={t} />
      ))}
      {[
        [8, 0, -5, 1.2],
        [-7.5, 0, -3.5, 1.1],
        [8.6, 0, 9.5, 1.0],
        [-8.2, 0, 7, 1.15],
        [9.5, 0, 16, 1.0],
      ].map(([x, y, z, s]) => (
        <SwayTree key={`${x}_${z}`} p={[x, y, z]} s={s} t={t} />
      ))}
      {Array.from({ length: 9 }).map((_, i) => {
        const r = mulberry32(i * 19 + 5);
        const x = ((r() * 12 + t * (0.15 + r() * 0.15)) % 12) - 6;
        return (
          <mesh key={i} position={[x, -0.1 + r() * 0.8, -1 + r() * 9]} material={glowMat(mood === "dusk" ? "#b9c8e8" : "#efe2c8", 0.15)}>
            <planeGeometry args={[3 + r() * 2, 1.2]} />
          </mesh>
        );
      })}
      {/* the town beyond the bridge */}
      {Array.from({ length: 9 }).map((_, i) => {
        const r = mulberry32(i * 23 + 2);
        const w = 3 + r() * 3;
        const h = 4 + r() * 5;
        return (
          <mesh key={i} position={[-20 + i * 5 + r() * 2, h / 2 + 1, -38 - r() * 6]}>
            <boxGeometry args={[w, h, 3]} />
            <meshStandardMaterial map={windowsTex(`mbt${i}`, 3, 4, 50 + i, lit ? "#3a3f55" : "#a89880", lit)} />
          </mesh>
        );
      })}
      <RB s={[2.2, 12, 2.2]} r={0.1} m={plastic(lit ? "#3a3f55" : "#a89880")} p={[6, 6, -44]} />
      <mesh position={[6, 13.2, -44]} material={plastic(lit ? "#2b2f45" : "#8a7a62")}>
        <coneGeometry args={[1.7, 3, 4]} />
      </mesh>
      <mesh position={[0, 0, -70]}>
        <planeGeometry args={[220, 90]} />
        <meshBasicMaterial map={mood === "dusk" ? skyTex("dusk", "#141c38", "#5a5f8f") : mood === "rain" ? skyTex("rain", "#5d564a", "#8d8270") : skyTex("day", "#c9b48e", "#efe0bd")} fog={false} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- town square (x = SQ)
const Pigeon: React.FC<{ p: V3; t: number; seed: number }> = ({ p, t, seed }) => {
  const hopU = ((t + seed * 0.37) % 1.6) / 1.6;
  const hop = hopU < 0.18 ? Math.sin((hopU / 0.18) * Math.PI) * 0.08 : 0;
  const peck = key1((t * 1.3 + seed) % 2, [[0, 0], [0.9, 0], [1.0, 1, "in"], [1.15, 0, "out"], [2, 0]]);
  return (
    <group position={[p[0] + Math.floor((t + seed * 0.37) / 1.6) * 0.06, p[1] + hop, p[2]]} rotation={[0, seed * 1.7, 0]}>
      <RB s={[0.14, 0.13, 0.24]} r={0.05} m={plastic("#8a8f9a")} p={[0, 0.12, 0]} />
      <group position={[0, 0.2, 0.1]} rotation={[peck * 0.9, 0, 0]}>
        <RB s={[0.09, 0.09, 0.1]} r={0.03} m={plastic("#6f7c8f")} p={[0, 0.03, 0.04]} />
        <RB s={[0.03, 0.025, 0.05]} r={0.01} m={plastic("#e8a35a")} p={[0, 0.02, 0.11]} />
      </group>
      <RB s={[0.02, 0.08, 0.02]} r={0.005} m={plastic("#e8735a")} p={[0.03, 0.04, 0]} />
      <RB s={[0.02, 0.08, 0.02]} r={0.005} m={plastic("#e8735a")} p={[-0.03, 0.04, 0]} />
    </group>
  );
};
/** the lottery board: four flip tiles cycle letters, then land one by one on L-I-L-Y */
const FlipBoard: React.FC<{ t: number; land: number }> = ({ t, land }) => {
  const final = "LILY";
  const AZ = "ABCDEFGHJKMNOPRSTUVW";
  return (
    <group position={[0, 0, -5.5]}>
      {[-1.5, 1.5].map((x) => (
        <RB key={x} s={[0.16, 3.0, 0.16]} r={0.03} m={plastic("#5b3a24")} p={[x, 1.5, 0]} />
      ))}
      <RB s={[3.6, 2.0, 0.16]} r={0.06} m={plastic("#6f4e37")} p={[0, 2.5, 0]} />
      <mesh position={[0, 3.2, 0.09]}>
        <planeGeometry args={[3.2, 0.42]} />
        <meshStandardMaterial map={signTex("mb_asks", "THIS YEAR ASKS:", "#6f4e37", "#ffe8a8", 768, 120, 70)} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const settleAt = land - (3 - i) * 0.17;
        const done = t >= settleAt;
        const ch = done ? final[i] : land > 900 ? "?" : AZ[Math.floor(t * 14 + i * 5) % AZ.length];
        const flip = done ? settle(t, settleAt, 0.5, 22, 7) : (t * 14) % 1;
        return (
          <mesh key={i} position={[-1.08 + i * 0.72, 2.2, 0.1]} rotation={[done ? flip : -flip * 0.5, 0, 0]}>
            <planeGeometry args={[0.62, 0.85]} />
            <meshStandardMaterial map={letterTex(ch)} emissive="#ffffff" emissiveIntensity={done ? 0.12 : 0} emissiveMap={letterTex(ch)} />
          </mesh>
        );
      })}
    </group>
  );
};
const MEMORIAL: [string, string, string, string, boolean][] = [
  ["TOM", "#8d5524", "#1b1b1b", "#9bb7c9", false],
  ["JOE", "#e0ac69", "#ced4da", "#c9b79b", false],
  ["IDA", "#f1c27d", "#6b3e1f", "#c9a5b7", true],
  ["RAY", "#c68642", "#2b2b2b", "#a5c9a5", false],
  ["NELL", "#ffdbac", "#e0c068", "#d8c39b", true],
  ["SAM", "#a0673d", "#111111", "#b7b0d8", false],
];
const Square: React.FC<{ t: number; land: number; crowdTurn: number; lilyBack: number; lilyGrip: number; lilyFace: Lv2Face; hideLily?: boolean }> = ({ t, land, crowdTurn, lilyBack, lilyGrip, lilyFace, hideLily }) => {
  const LP: V3 = [1.2, 0, 1.6 + 0.3 * lilyBack];
  // the crowd stands in front of / around Lily, facing the board (-z); on her name they turn to her, one after another
  const crowd: [number, number, number][] = [
    [-2.6, 0.2, 0],
    [-1.4, -0.6, 1],
    [0.1, -0.4, 2],
    [1.6, -0.9, 3],
    [2.9, 0.1, 4],
    [-0.5, 1.1, 5],
    [2.6, 1.9, 6],
    [-2.2, 2.3, 7],
  ];
  return (
    <group position={[SQ, 0, 0]}>
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={surfMat("concrete", "#c9c1b2", 14, 14)}>
        <planeGeometry args={[40, 40]} />
      </mesh>
      {/* bakery + houses behind the board */}
      <group position={[-4.6, 0, -10]}>
        <mesh position={[0, 2.6, 0]}>
          <boxGeometry args={[5, 5.2, 3]} />
          <meshStandardMaterial map={windowsTex("mb_bak", 3, 2, 11, "#e8d2b0", false)} />
        </mesh>
        <mesh position={[0, 2.0, 1.52]}>
          <planeGeometry args={[2.6, 0.5]} />
          <meshStandardMaterial map={signTex("mb_bakery", "BAKERY", "#8f1d1d", "#fff4d6", 512, 110, 70)} />
        </mesh>
        {Array.from({ length: 6 }).map((_, i) => (
          <RB key={i} s={[0.8, 0.06, 0.9]} r={0.02} m={plastic(i % 2 ? "#f8f9fa" : "#e03131")} p={[-2 + i * 0.8, 1.55, 1.9]} rot={[0.35, 0, 0]} />
        ))}
      </group>
      {[
        [1.4, "#c9d8e8", 12, 6.4],
        [6.6, "#e8c9b0", 13, 5.6],
        [-10.4, "#d8e8c9", 14, 6.0],
      ].map(([x, c, sd, h]) => (
        <mesh key={x as number} position={[x as number, (h as number) / 2, -10]}>
          <boxGeometry args={[5, h as number, 3]} />
          <meshStandardMaterial map={windowsTex(`mb_h${sd}`, 3, 3, sd as number, c as string, false)} />
        </mesh>
      ))}
      {/* QUESTION DAY banner and bunting, swaying in the wind */}
      {[-4.2, 4.2].map((x) => (
        <RB key={x} s={[0.16, 5.4, 0.16]} r={0.03} m={plastic("#495057")} p={[x, 2.7, -7]} />
      ))}
      <mesh position={[0, 4.55, -7]} rotation={[Math.sin(t * 1.3) * 0.05, 0, 0]}>
        <planeGeometry args={[7.6, 1.15]} />
        <meshStandardMaterial map={signTex("mb_qday", "QUESTION DAY", "#c92a2a", "#fff4d6", 1024, 160, 110)} side={THREE.DoubleSide} />
      </mesh>
      {[0, 1].map((row) =>
        Array.from({ length: 16 }).map((_, i) => {
          const x = -7.5 + i;
          const sag = 0.5 * (1 - ((x / 7.5) * (x / 7.5)));
          const colors = ["#e03131", "#f59f00", "#1971c2", "#2f9e44", "#ae3ec9"];
          return (
            <mesh key={`${row}_${i}`} geometry={triGeo} position={[x, 5.6 - sag - row * 0.0, -3 - row * 5]} rotation={[Math.sin(t * 2.2 + i * 0.7 + row) * 0.35, 0, 0]}>
              <meshStandardMaterial color={colors[(i + row * 2) % colors.length]} side={THREE.DoubleSide} />
            </mesh>
          );
        }),
      )}
      <FlipBoard t={t} land={land} />
      {/* memorial wall of the vanished: portraits, candles, flowers */}
      <group position={[-8, 0, -1.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 1.4, 0]} material={surfMat("brick", "#b5651d", 1, 0.7)}>
          <boxGeometry args={[5, 2.8, 0.4]} />
        </mesh>
        {MEMORIAL.map(([name, skin, hair, bg, bun], i) => (
          <group key={name} position={[-1.9 + (i % 3) * 1.9 * 0.68 + (i >= 3 ? 0.65 : 0), i < 3 ? 2.05 : 1.15, 0.21]}>
            <RB s={[0.62, 0.78, 0.04]} r={0.01} m={plastic("#3b2a1a")} p={[0, 0, 0]} />
            <mesh position={[0, 0, 0.025]}>
              <planeGeometry args={[0.52, 0.68]} />
              <meshStandardMaterial map={portraitTex(name, skin, hair, bg, name, bun)} />
            </mesh>
          </group>
        ))}
        <RB s={[4.4, 0.1, 0.4]} r={0.02} m={plastic("#8a8f96")} p={[0, 0.55, 0.35]} />
        {Array.from({ length: 7 }).map((_, i) => {
          const fl = 0.8 + 0.2 * Math.sin(t * 13 + i * 2.1) + 0.1 * Math.sin(t * 29 + i);
          return (
            <group key={i} position={[-1.8 + i * 0.6, 0.6, 0.38]}>
              <RB s={[0.08, 0.16, 0.08]} r={0.02} m={plastic("#f8f3e6")} p={[0, 0.08, 0]} />
              <mesh position={[0, 0.2, 0]} scale={[0.03, 0.05 * fl, 0.03]} material={clay("#fff3bf", "#ffb347", 3, 0.2)}>
                <sphereGeometry args={[1, 8, 8]} />
              </mesh>
              <mesh position={[0, 0.22, 0.03]} material={glowMat("#ffc46b", 0.4 * fl)}>
                <planeGeometry args={[0.3, 0.3]} />
              </mesh>
            </group>
          );
        })}
        {[-1.6, -0.4, 0.9, 1.9].map((x, i) => (
          <group key={x} position={[x, 0.12, 0.55]}>
            {[0, 1, 2].map((k) => (
              <mesh key={k} position={[(k - 1) * 0.08, 0.05 + (k % 2) * 0.05, 0]} material={plastic(["#f06595", "#fcc419", "#ffffff", "#ff8787"][(i + k) % 4])}>
                <sphereGeometry args={[0.06, 8, 8]} />
              </mesh>
            ))}
          </group>
        ))}
        <pointLight position={[0, 1.4, 1.2]} color="#ffcf8a" intensity={0.8} distance={4} />
      </group>
      <Bench p={[6.5, 0, 1.5]} rotY={-Math.PI / 2} />
      <SwayTree p={[7.2, 0, -4]} s={1.1} t={t} />
      <SwayTree p={[-7.2, 0, 4]} s={1.0} t={t} />
      <Lamp p={[5.5, 0, -2]} side={-1} on={false} />
      {[
        [-1.2, 3.6, 0],
        [0.4, 4.2, 1],
        [1.9, 3.9, 2],
        [-0.3, 3.2, 3],
      ].map(([x, z, s]) => (
        <Pigeon key={s} p={[x, 0, z]} t={t} seed={s} />
      ))}
      {crowd.map(([x, z, i]) => {
        // turn toward Lily one after another (head first, body follows past the mark)
        const delay = i * 0.12;
        const k = key1(crowdTurn - delay, [[0, 0], [0.45, 1, "back"]]);
        const kh = key1(crowdTurn - delay + 0.12, [[0, 0], [0.35, 1, "back"]]);
        const toLily = Math.atan2(LP[0] - x, LP[2] - z);
        const yaw = lerp(Math.PI, toLily, k);
        const headYaw = (toLily - yaw) * kh * 0.8;
        const isKid = i === 2 || i === 6;
        return (
          <Person key={i} c={FOLK[i % FOLK.length]} p={[x, 0, z]} rotY={yaw} s={isKid ? KID : ADULT} t={t + i} face={k > 0.5 ? (i === 3 ? "shocked" : "nervous") : "relief"} armR={i === 3 && k > 0.5 ? [-2.05 * k, 0, -0.7 * k] : undefined} head={[0, headYaw, 0]} seed={i * 1.7} />
        );
      })}
      {hideLily ? null : (
        <Person
          c={LILY}
          p={LP}
          rotY={Math.PI}
          s={KID}
          t={t}
          face={lilyFace}
          chest={<Backpack />}
          armL={[lerp(-0.1, -0.95, lilyGrip), 0, lerp(-0.08, 0.32, lilyGrip)]}
          armR={[lerp(-0.1, -0.95, lilyGrip), 0, lerp(0.08, -0.32, lilyGrip)]}
          lean={-0.12 * lilyBack + settle(t, 0.55, -0.06 * lilyBack, 14, 5)}
          squash={settle(t, 0.3, 0.06 * lilyBack, 16, 5)}
          seed={4.2}
        />
      )}
    </group>
  );
};

// ---------------------------------------------------------------- street at sunset (x = ST)
const Street: React.FC<{ t: number; lilyZ: number; lampOn: number }> = ({ t, lilyZ, lampOn }) => {
  const HOUSES = ["#e8c9b0", "#c9d8e8", "#d8e8c9", "#e8d8c9", "#d9c9e8", "#f1e3c2"];
  return (
    <group position={[ST, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={surfMat("asphalt", "#4a4d55", 3, 30)}>
        <planeGeometry args={[6, 90]} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 4.2, 0.08, 0]} material={surfMat("concrete", "#b8b0a2", 1, 40)}>
          <boxGeometry args={[2.4, 0.16, 90]} />
        </mesh>
      ))}
      {Array.from({ length: 10 }).map((_, i) => {
        const sd = i % 2 ? 1 : -1;
        const z = -40 + Math.floor(i / 2) * 9 + (sd > 0 ? 3 : 0);
        const h = 4.2 + (i % 3) * 0.9;
        return (
          <group key={i} position={[sd * 8.4, 0, z]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[4.6, h, 6.8]} />
              <meshStandardMaterial map={windowsTex(`mb_st${i}`, 2, 2, 30 + i, HOUSES[i % HOUSES.length], true)} />
            </mesh>
            <mesh position={[0, h + 0.7, 0]} rotation={[0, 0, Math.PI / 4]} material={plastic(i % 2 ? "#8f3b2a" : "#5c4a3a")}>
              <boxGeometry args={[3.4, 3.4, 6.9]} />
            </mesh>
            <RB s={[0.1, 1.9, 1.0]} r={0.02} m={plastic("#6f4e37")} p={[-sd * 2.32, 0.95, 1.6]} />
          </group>
        );
      })}
      {/* a cat in a lit window, tail swishing */}
      <group position={[-6.06, 1.7, -1.2]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[1.2, 0.9]} />
          <meshBasicMaterial color="#ffd98a" toneMapped={false} />
        </mesh>
        <RB s={[0.42, 0.3, 0.2]} r={0.06} m={plastic("#1b1b1b")} p={[0, -0.27, 0.12]} />
        <RB s={[0.24, 0.22, 0.2]} r={0.05} m={plastic("#1b1b1b")} p={[0.18, -0.02, 0.12]} />
        {[0.1, 0.26].map((x) => (
          <mesh key={x} position={[x, 0.12, 0.12]} material={plastic("#1b1b1b")}>
            <coneGeometry args={[0.05, 0.12, 4]} />
          </mesh>
        ))}
        <RB s={[0.05, 0.32, 0.05]} r={0.02} m={plastic("#1b1b1b")} p={[-0.25, -0.22, 0.12]} rot={[0, 0, 0.5 + Math.sin(t * 2.6) * 0.4]} />
      </group>
      {[-24, -12, 0, 12].map((z, i) => {
        const near = z === 0;
        const fl = near ? (lampOn <= 0 ? 0 : lampOn < 1 ? (Math.sin(t * 60) > 0 ? 1 : 0.15) : 1) : 1;
        return <Lamp key={z} p={[i % 2 ? -5.2 : 5.2, 0, z]} side={i % 2 ? 1 : -1} on={fl > 0} flick={fl} color="#ffcf8a" />;
      })}
      {/* leaves blowing across */}
      {Array.from({ length: 14 }).map((_, i) => {
        const r = mulberry32(i * 41 + 3);
        const x = ((r() * 12 + t * (1.4 + r())) % 12) - 6;
        return (
          <mesh key={i} position={[x, 0.15 + Math.abs(Math.sin(t * 3 + i)) * 0.5, lilyZ - 4 + r() * 8]} rotation={[t * 4 + i, t * 3, i]}>
            <planeGeometry args={[0.12, 0.08]} />
            <meshStandardMaterial color={["#e8590c", "#f59f00", "#c92a2a"][i % 3]} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, -60]}>
        <planeGeometry args={[160, 70]} />
        <meshBasicMaterial map={skyTex("sunset", "#4a3a6a", "#f29a6a")} fog={false} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- lights
/** key (warm, 40 deg off the camera axis) + rim (behind the subject, cool): separates the character from the dark */
const ThreePoint: React.FC<{ s: V3; cam: Cam; key_?: string; rim?: string; ki?: number; ri?: number }> = ({ s, cam, key_ = "#ffd9b0", rim = "#9fc4ff", ki = 1.3, ri = 2.4 }) => {
  const d = v(cam.pos.x - s[0], 0, cam.pos.z - s[2]).normalize();
  const k = d.clone().applyAxisAngle(v(0, 1, 0), 0.7);
  return (
    <>
      <pointLight position={[s[0] + k.x * 1.8, s[1] + 0.7, s[2] + k.z * 1.8]} color={key_} intensity={ki} distance={4.5} />
      <pointLight position={[s[0] - d.x * 1.2, s[1] + 1.1, s[2] - d.z * 1.2]} color={rim} intensity={ri} distance={3.2} />
    </>
  );
};

// ---------------------------------------------------------------- cameras
function getCam(shot: MonsterShot, p: number, s: Record<string, number>): Cam {
  const e = Easing.inOut(Easing.sin)(p);
  const OS: [THREE.Vector3, THREE.Vector3, number] = [v(0.95, 1.22, 6.9), v(-0.05, 1.75, 0.7), 46];
  const OS2: [THREE.Vector3, THREE.Vector3, number] = [v(0.8, 1.26, 6.2), v(-0.05, 1.78, 0.7), 42];
  switch (shot) {
    case "mb-hook":
      // low angle, wide lens: it is huge
      return lerpCam([v(2.3, -0.05, 9.6), v(0, 2.55, 0.5), 70], [v(2.0, 0.0, 8.4), v(0, 2.45, 0.5), 66], e);
    case "mb-square":
      return lerpCam([v(SQ + 5.2, 3.3, 10.5), v(SQ - 0.4, 2.4, -5), 50], [v(SQ + 4.6, 3.1, 9.4), v(SQ - 0.4, 2.4, -5), 48], e);
    case "mb-wall":
      return lerpCam([v(SQ - 4.2, 1.55, 0.6), v(SQ - 8, 1.55, -1.5), 46], [v(SQ - 5.4, 1.5, -0.4), v(SQ - 8, 1.55, -1.5), 42], Easing.in(Easing.sin)(p));
    case "mb-board":
      return lerpCam([v(SQ + 0.1, 2.6, 2.6), v(SQ, 2.3, -5.5), 46], [v(SQ + 0.1, 2.55, 2.0), v(SQ, 2.3, -5.5), 44], e);
    case "mb-picked":
      // 85 mm: close and compressed, the crowd behind her
      return lerpCam([v(SQ + 1.15, 1.2, -0.1), v(SQ + 1.2, 1.1, 1.7), 32], [v(SQ + 1.15, 1.2, 0.05), v(SQ + 1.2, 1.1, 1.8), 30], e);
    case "mb-crowd":
      return lerpCam([v(SQ + 2.5, 1.8, 5.4), v(SQ + 0.4, 1.0, -0.6), 42], [v(SQ + 2.4, 1.75, 5.1), v(SQ + 0.4, 1.02, -0.6), 42], e);
    case "mb-tom":
    case "mb-ask":
      return lerpCam(OS, OS2, Easing.inOut(Easing.cubic)(p));
    case "mb-tom-ask":
      return lerpCam([v(1.5, 1.05, 2.55), v(0, 1.0, 4.2), 40], [v(1.4, 1.05, 2.7), v(0, 1.02, 4.2), 38], e);
    case "mb-tom-answer":
      return lerpCam([v(-0.85, 1.15, 6.4), v(0.1, 1.7, 0.7), 44], [v(-0.75, 1.18, 6.0), v(0.1, 1.72, 0.7), 42], e);
    case "mb-tom-vanish":
      return lerpCam([v(3.3, 1.2, 6.0), v(0, 0.95, 3.6), 46], [v(3.5, 1.25, 6.3), v(0, 1.0, 3.6), 48], e);
    case "mb-teacher":
      return lerpCam([v(5.9, 1.45, 6.6), v(5.2, 1.35, 9.6), 38], [v(5.85, 1.45, 6.9), v(5.2, 1.38, 9.6), 36], e);
    case "mb-joe":
      return lerpCam([v(1.0, 1.35, 2.3), v(0, 1.12, 4.2), 40], [v(0.9, 1.33, 2.45), v(0, 1.12, 4.2), 38], e);
    case "mb-joe-photo":
      return lerpCam([v(0.02, 1.76, 4.16), v(0, 0.98, 3.72), 36], [v(0.02, 1.7, 4.14), v(0, 0.98, 3.72), 32], e);
    case "mb-joe-answer":
      return lerpCam([v(-0.6, 1.42, 2.8), v(0, 1.42, 4.2), 26], [v(-0.55, 1.42, 2.95), v(0, 1.44, 4.2), 24], e);
    case "mb-joe-vanish":
      return lerpCam([v(2.4, 1.25, 2.4), v(0, 1.35, 4.0), 46], [v(2.6, 1.3, 2.3), v(0, 1.4, 4.0), 48], e);
    case "mb-walk":
      return { pos: v(ST + 3.3, 1.25, s.lilyZ + 5.6), look: v(ST + 4.1, 0.95, s.lilyZ), fov: 42 };
    case "mb-high":
      // high angle: she is small
      return lerpCam([v(7.0, 4.8, 13.4), v(3.0, 0.5, 5.6), 46], [v(6.8, 4.6, 13.0), v(3.0, 0.5, 5.4), 46], e);
    case "mb-rail":
      return lerpCam([v(-1.0, 0.8, 1.95), v(-0.25, 1.0, 4.0), 34], [v(-0.95, 0.8, 2.1), v(-0.25, 1.0, 4.0), 32], e);
    case "mb-eyes":
      return lerpCam([v(0, 2.05, 5.9), v(0, 1.55, 0.7), 54], [v(0, 2.0, 5.5), v(0, 1.55, 0.7), 52], e);
    case "mb-level":
      // its eye level: it becomes someone
      return lerpCam([v(-2.2, 2.0, 6.4), v(0, 1.9, 0.7), 46], [v(-2.0, 2.0, 6.0), v(0, 1.9, 0.7), 44], e);
    case "mb-cry":
      return lerpCam([v(3.6, 1.6, 7.4), v(0, 1.5, 2.2), 48], [v(3.4, 1.55, 7.0), v(0, 1.5, 2.2), 46], e);
    case "mb-reach":
      return lerpCam([v(2.5, 1.3, 6.7), v(-0.2, 1.35, 1.8), 44], [v(2.4, 1.3, 6.4), v(-0.2, 1.38, 1.8), 42], e);
    case "mb-final":
      return lerpCam([v(5.6, 2.8, 14.0), v(0, 1.8, 2.2), 50], [v(6.6, 3.4, 16.4), v(0, 1.9, 2.2), 50], Easing.out(Easing.sin)(p));
  }
  return { pos: v(0, 1, 5), look: v(0, 1, 0), fov: 50 };
}

// ---------------------------------------------------------------- main
const TOM_SHOTS: MonsterShot[] = ["mb-tom", "mb-tom-ask", "mb-tom-answer", "mb-tom-vanish", "mb-teacher"];
const JOE_SHOTS: MonsterShot[] = ["mb-joe", "mb-joe-photo", "mb-joe-answer", "mb-joe-vanish"];

export const MonsterScene3D: React.FC<{
  shot: MonsterShot;
  durationInFrames?: number;
  faces?: Record<string, string>;
  talk?: TalkWindow[];
  beats?: number[];
}> = ({ shot, durationInFrames = 90, talk, beats }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], clamp);
  const dur = durationInFrames / fps;
  const b = (i: number, def: number) => (beats && beats[i] !== undefined ? beats[i] : def);
  const b0 = b(0, dur * 0.5);
  const ramp = (at: number, d = 0.5) => interpolate(t, [at, at + d], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const lilyTalk = talkAmp(talk, "lily", t);
  const tomTalk = talkAmp(talk, "tom", t);
  const monTalk = talkAmp(talk, "monster", t);
  const talkStart = talk?.find((w) => w.who === "monster")?.startSec ?? 99;

  const env: "square" | "street" | "bridge" = ["mb-square", "mb-wall", "mb-board", "mb-picked", "mb-crowd"].includes(shot) ? "square" : shot === "mb-walk" ? "street" : "bridge";
  const mood: Mood = TOM_SHOTS.includes(shot) ? "sepia" : JOE_SHOTS.includes(shot) ? "rain" : "dusk";
  const sepia = env === "bridge" && mood !== "dusk";

  const lilyZ = shot === "mb-walk" ? -6 + t * 1.15 : 0;
  const cam0 = getCam(shot, p, { lilyZ });
  const shakeAmp = shot === "mb-walk" ? 0.014 : shot === "mb-rail" ? 0.006 : 0;
  const hh = handheld(t, shakeAmp, 5);
  const cam: Cam = shakeAmp ? { ...cam0, pos: v(cam0.pos.x + hh[0], cam0.pos.y + hh[1], cam0.pos.z + hh[2]), look: v(cam0.look.x + hh[0] * 0.4, cam0.look.y + hh[1] * 0.4, cam0.look.z) } : cam0;

  // ---- the monster, per shot
  const blink = (() => {
    const u = (t + 1.3) % 4.6;
    return u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : 0;
  })();
  const warm = shot === "mb-level" ? ramp(0.3, 1.6) : ["mb-cry", "mb-reach", "mb-final"].includes(shot) ? 1 : 0;
  const cry = shot === "mb-cry" ? ramp(b0, 0.7) : shot === "mb-reach" || shot === "mb-final" ? 1 : 0;
  const bow = shot === "mb-cry" ? ramp(b0 + 0.3, 1.4) : shot === "mb-reach" || shot === "mb-final" ? 1 : 0;
  const fwd = shot === "mb-reach" ? ramp(b0 + 0.2, 1.3) * 0.8 : shot === "mb-final" ? 0.8 : 0;
  const open = shot === "mb-hook" ? 0.12 + 0.88 * ramp(0, 0.8) : (1 - blink) * (shot === "mb-cry" ? 1 - 0.25 * bow : 1);
  const flare = shot === "mb-tom-answer" ? ramp(b0, 0.25) * (1 - ramp(talkStart + 3.5, 0.5)) : shot === "mb-joe-answer" ? 0.5 * ramp(b0, 0.4) : 0;
  const silentMouth = shot === "mb-eyes" ? key1(t, [[b0, 0], [b0 + 0.45, 0.75, "back"], [dur - 1.2, 0.7], [dur - 0.3, 0.3, "io"]]) : shot === "mb-level" ? 0.25 * (1 - ramp(0.4, 1.2)) : 0;
  const mouth = Math.max(silentMouth, monTalk > 0 ? 0.15 + monTalk * 0.55 : 0);
  const tremble = shot === "mb-eyes" ? 1 : shot === "mb-level" ? 0.5 : 0;

  // ---- people at the bridge
  const els: React.ReactNode[] = [];
  const lilyBridge = (over: Partial<React.ComponentProps<typeof Person>>) => (
    <Person key="lily" c={LILY} p={ASKER} rotY={Math.PI} s={KID} t={t} face="nervous" chest={<Backpack />} seed={4.2} {...over} />
  );
  // Lily's right hand on the rail (world x -0.43): arm forward ~1.0 rad, trembling
  const railArm = (tr: number): V3 => [-1.0 + Math.sin(t * 27) * 0.035 * tr, 0, 0.02];
  let subject: V3 = [ASKER[0], 1.1, ASKER[2]];
  if (env === "bridge") {
    if (shot === "mb-tom") {
      // counting on his fingers, confident: taps of the raised hand, a nod each time
      const tap = (t * 2.8) % 1;
      const k = tap < 0.25 ? Math.sin((tap / 0.25) * Math.PI) : 0;
      els.push(<Person key="tom" c={TOM} p={ASKER} rotY={Math.PI} s={KID} t={t} face="relief" armR={[-1.5 - 0.15 * k, 0, -0.3]} armL={[0.15, 0, -0.35]} head={[0.12 * k - 0.1, 0.1, 0]} lean={-0.06} />);
    } else if (shot === "mb-tom-ask") {
      // anticipation (a breath in, chest up), then the question with the arm out
      const inhale = key1(t, [[0, 0], [b0 - 0.05, 1, "io"], [b0 + 0.25, 0, "out"]]);
      const out = key1(t, [[b0, 0], [b0 + 0.3, 1, "back"]]);
      els.push(<Person key="tom" c={TOM} p={ASKER} rotY={Math.PI} s={KID} t={t} face="relief" talk={tomTalk} squash={-0.05 * inhale} lean={-0.08 - 0.06 * inhale} armR={[lerp(-0.1, -1.45, out), 0, lerp(0.05, -0.25, out)]} armL={[0.2, 0, -0.42]} head={[-0.12, 0, 0]} />);
      subject = [ASKER[0], 1.0, ASKER[2]];
    } else if (shot === "mb-tom-answer") {
      // the answer comes in the teacher's voice: the pose collapses, he steps back a little
      const hit = key1(t, [[talkStart + 0.6, 0], [talkStart + 0.85, 1, "back"]]);
      const late = key1(t - 0.1, [[talkStart + 0.6, 0], [talkStart + 0.95, 1, "back"]]);
      els.push(<Person key="tom" c={TOM} p={[ASKER[0], 0, ASKER[2] + 0.12 * hit]} rotY={Math.PI} s={KID} t={t} face={hit > 0.5 ? "shocked" : "relief"} lean={lerp(-0.08, -0.2, hit)} armL={[lerp(0.2, -0.5, late), 0, lerp(-0.42, -0.2, late)]} armR={[lerp(0.2, -0.5, late), 0, lerp(0.42, 0.2, late)]} squash={settle(t, talkStart + 0.7, 0.07, 16, 5)} />);
    } else if (shot === "mb-tom-vanish") {
      if (t < b0 + 0.06) els.push(<Person key="tom" c={TOM} p={[ASKER[0], 0, ASKER[2] + 0.12]} rotY={Math.PI} s={KID} t={t} face="shocked" lean={-0.2} armL={[-0.5, 0, -0.2]} armR={[-0.5, 0, 0.2]} />);
      els.push(<VanishFx key="fx" p={[ASKER[0], 0, ASKER[2] + 0.12]} t={t} t0={b0} color="#9fe3ff" s={KID} />);
      // his cap stays behind on the stone
      els.push(<RB key="cap" s={[0.3, 0.1, 0.34]} r={0.04} m={plastic(TOM.cap ?? "#e03131")} p={[0.15, Math.max(0.05, 1.25 - 4.9 * Math.max(0, t - b0) ** 2), ASKER[2] + 0.15]} rot={[0, 0.4, Math.min(0.3, Math.max(0, t - b0) * 0.6)]} />);
    } else if (shot === "mb-teacher") {
      // the teacher in the crowd on the bank: hand flies to the mouth (past the mark), head lags
      const k = key1(t, [[0.3, 0], [0.55, 1, "back"]]);
      els.push(<Person key="teach" c={TEACHER} p={[5.1, 0, 9.7]} rotY={Math.PI - 0.45} t={t} face="shocked" armR={[-1.25 * k, 0, -0.38 * k]} armL={[-1.15 * key1(t - 0.06, [[0.3, 0], [0.55, 1, "back"]]), 0, 0.36 * k]} head={[-0.1 * key1(t - 0.1, [[0.3, 0], [0.6, 1, "back"]]), 0, 0]} lean={-0.08 * k} squash={settle(t, 0.45, 0.06, 16, 5)} />);
      subject = [5.1, 1.3, 9.7];
    } else if (JOE_SHOTS.includes(shot)) {
      // Joe: photo of his wife in both hands; the closed umbrella leans on the rail post until he takes it
      const photoArms: [V3, V3] = [
        [-1.0, 0, 0.5],
        [-1.0, 0, -0.5],
      ];
      const tipL = r6HandTip(-1, photoArms[0]);
      const tipR = r6HandTip(1, photoArms[1]);
      const photoP: V3 = [-((tipL[0] + tipR[0]) / 2) * ADULT, ((tipL[1] + tipR[1]) / 2) * ADULT + 0.04, ASKER[2] - ((tipL[2] + tipR[2]) / 2 + 0.04) * ADULT];
      const photo = (pp: V3, rx: number, rz = 0) => (
        <group key="photo" position={pp} rotation={[rx, 0, rz]}>
          <RB s={[0.44, 0.54, 0.012]} r={0.004} m={plastic("#f4ead5")} p={[0, 0, -0.008]} />
          <mesh>
            <planeGeometry args={[0.38, 0.47]} />
            <meshStandardMaterial map={portraitTex("mae", "#f1c27d", "#e9ecef", "#c9a5b7", "MAE", true)} />
          </mesh>
        </group>
      );
      if (shot !== "mb-joe-vanish") {
        const look = shot === "mb-joe-answer" ? key1(t, [[b0, 1], [b0 + 0.5, 0, "back"]]) : 1;
        const smile = shot === "mb-joe-answer" && t > b0 + 0.9;
        els.push(<Person key="joe" c={JOE} p={ASKER} rotY={Math.PI} t={t} idle={0.3} hideHead={shot === "mb-joe-photo"} face={smile ? "relief" : "nervous"} armL={photoArms[0]} armR={photoArms[1]} head={[0.38 * look - 0.06, 0, 0]} lean={0.04 * look} />);
        els.push(photo(photoP, -0.75));
        els.push(<group key="umb" position={[-1.08, 0.02, RAIL_Z + 0.08]} rotation={[0.18, 0, 0.12]}><Umbrella open={0} /></group>);
        subject = [ASKER[0], 1.3, ASKER[2]];
      } else {
        // he lifts the umbrella and opens it, smiling; on "gone" he turns into light; the umbrella and the photo fall
        const lift = key1(t, [[0.05, 0], [0.55, 1, "back"]]);
        const openK = Easing.out(Easing.cubic)(interpolate(t, [0.5, 1.0], [0, 1], clamp));
        const armR: V3 = [lerp(-0.4, -2.75, lift), 0, -0.12];
        const gone = t >= b0 + 0.05;
        const tip = r6HandTip(1, armR);
        const handW: V3 = [ASKER[0] - tip[0] * ADULT, tip[1] * ADULT, ASKER[2] - tip[2] * ADULT];
        if (!gone) {
          els.push(<Person key="joe" c={JOE} p={ASKER} rotY={Math.PI} t={t} idle={0.4} face="relief" armR={armR} armL={[-0.2, 0, 0.05]} head={[-0.15 * lift, 0, 0]} handR={<group rotation={[Math.PI, 0, 0]}><Umbrella open={openK} /></group>} />);
        } else {
          const u = t - b0 - 0.05;
          const y = Math.max(0.05, handW[1] - 4.9 * u * u);
          const tilt = Math.min(1.45, u * 2.4);
          els.push(<group key="umbF" position={[handW[0] - u * 0.3, y, handW[2] + u * 0.2]} rotation={[0, 0, tilt]}><Umbrella open={1} /></group>);
          const py = Math.max(0.02, 0.9 - u * 0.55);
          els.push(photo([0.25 + Math.sin(u * 3) * 0.15, py, 4.1], -Math.PI / 2 + (py > 0.03 ? 0.6 * Math.sin(u * 4) : 0), u * 0.8));
        }
        els.push(<VanishFx key="fx" p={ASKER} t={t} t0={b0 + 0.05} color="#ffd27a" s={ADULT} />);
        subject = [ASKER[0], 1.4, ASKER[2]];
      }
    } else if (shot === "mb-high") {
      // walks to the stone, stops, looks back at the crowd (hold), breathes in, turns back and goes on
      const stopAt = b0;
      const goAt = stopAt + 1.3;
      const z = t < stopAt ? 10.6 - t * 1.0 : t < goAt ? 10.6 - stopAt : 10.6 - stopAt - (t - goAt) * 1.0;
      const walking = t < stopAt - 0.1 || t > goAt + 0.05;
      const look = key1(t, [[stopAt + 0.05, 0], [stopAt + 0.3, 1, "back"], [goAt - 0.35, 1], [goAt - 0.05, 0, "io"]]);
      const breath = key1(t, [[goAt - 0.6, 0], [goAt - 0.3, 1, "io"], [goAt, 0, "io"]]);
      els.push(lilyBridge({ p: [5.1, 0.02, z], rotY: Math.PI - 1.2 * look, walk: walking ? 0.55 : 0, phase: 7, head: [0, -1.0 * key1(t - 0.08, [[stopAt + 0.05, 0], [stopAt + 0.3, 1, "back"], [goAt - 0.35, 1], [goAt - 0.05, 0, "io"]]), 0], squash: -0.04 * breath + settle(t, stopAt, 0.05, 14, 5), lean: walking ? 0.06 : 0 }));
      [
        [5.3, 11.4],
        [6.3, 11.7],
        [4.6, 12.0],
      ].forEach(([x, zz], i) =>
        els.push(<Person key={`cr${i}`} c={FOLK[i]} p={[x, 0.02, zz]} rotY={Math.PI} t={t + i} face="nervous" seed={i * 2.3} armR={[-0.6, 0, -0.1]} handR={<mesh position={[0, -0.12, 0]} material={clay("#fff2b8", "#ffb347", 2, 0.2)}><boxGeometry args={[0.16, 0.2, 0.16]} /></mesh>} />),
      );
      subject = [5.1, 1.0, z];
    } else if (shot === "mb-rail") {
      els.push(lilyBridge({ armR: railArm(1), armL: [-0.95, 0, 0.32], head: [-0.05, 0, 0], squash: Math.sin(t * 6) * 0.01, idle: 0.6 }));
    } else if (shot === "mb-ask") {
      // a breath in (stretch, head up) before the question; leans in on the words; the rail hand still shakes
      const inhale = key1(t, [[0.2, 0], [b0 - 0.1, 1, "io"], [b0 + 0.2, 0.3, "out"]]);
      els.push(lilyBridge({ talk: lilyTalk, armR: railArm(1), armL: [-0.95, 0, 0.32], head: [-0.12 - 0.1 * inhale, 0, 0], squash: -0.05 * inhale, lean: lilyTalk > 0 ? 0.06 : -0.03 * inhale, idle: 0.5 }));
    } else if (shot === "mb-level") {
      els.push(lilyBridge({ face: "wide-shut", armR: railArm(0.4), armL: [-0.95, 0, 0.32], head: [-0.2, 0, 0], idle: 0.5 }));
    } else if (shot === "mb-cry" || shot === "mb-reach" || shot === "mb-final") {
      // she lets go of the rail and steps closer; then she reaches out, slowly
      const step = shot === "mb-cry" ? key1(t, [[b0 + 0.4, 0], [b0 + 1.4, 1, "io"]]) : 1;
      const release = shot === "mb-cry" ? key1(t, [[b0 + 0.1, 0], [b0 + 0.5, 1, "out"]]) : 1;
      const reach = shot === "mb-reach" ? key1(t, [[b0, 0], [b0 + 1.0, 1, "io"]]) : shot === "mb-final" ? 1 : 0;
      const reachLate = shot === "mb-reach" ? key1(t - 0.12, [[b0, 0], [b0 + 1.0, 1, "io"]]) : reach;
      const z = lerp(ASKER[2], 3.5, step);
      const walking = step > 0.02 && step < 0.98;
      els.push(
        lilyBridge({
          p: [lerp(0, 0.25, step), 0, z],
          face: reach > 0.5 ? "relief" : "nervous",
          walk: walking ? 0.35 : 0,
          armR: [lerp(-1.0, -0.1, release), 0, 0.02],
          armL: [lerp(lerp(-0.95, -0.2, release), -1.5, reach), 0, lerp(lerp(0.32, 0.05, release), -0.05, reach)],
          head: [-0.22 + 0.05 * reachLate, 0, 0],
          lean: 0.06 * reach,
          idle: 0.6,
        }),
      );
      subject = [lerp(0, 0.25, step), 1.0, z];
      if (shot === "mb-final")
        [
          [6.6, 10.6],
          [7.4, 11.0],
          [8.1, 10.4],
        ].forEach(([x, zz], i) => els.push(<Person key={`cr${i}`} c={FOLK[i + 2]} p={[x, 0.02, zz]} rotY={Math.PI + 0.3} t={t + i} face="nervous" seed={i * 2.3} armR={[-0.6, 0, -0.1]} handR={<mesh position={[0, -0.12, 0]} material={clay("#fff2b8", "#ffb347", 2, 0.2)}><boxGeometry args={[0.16, 0.2, 0.16]} /></mesh>} />));
    }
  }
  const lookTarget: V3 = shot === "mb-teacher" ? [5.1, 1.4, 9.7] : [subject[0], 1.15, subject[2]];

  // ---- square
  const sqLand = shot === "mb-board" ? b0 : shot === "mb-picked" || shot === "mb-crowd" ? -5 : 999;
  const crowdTurn = shot === "mb-crowd" ? t - 0.15 : shot === "mb-picked" ? t - 0.4 : -1;
  const lilyBack = shot === "mb-picked" ? key1(t, [[b0 + 0.15, 0], [b0 + 0.55, 1, "back"]]) : shot === "mb-crowd" ? 1 : 0;
  const lilyGrip = shot === "mb-picked" ? key1(t - 0.1, [[b0 + 0.2, 0], [b0 + 0.6, 1, "back"]]) : shot === "mb-crowd" ? 1 : 0.15;

  // ---- light & colour script: warm morning square, sunset street, blue dusk bridge, sepia flashbacks, amber at the end
  const bg = env === "square" ? "#a5d8ff" : env === "street" ? "#d98a6a" : mood === "sepia" ? "#b8a07a" : mood === "rain" ? "#7d705c" : "#202a48";
  const fog: [number, number] = env === "square" ? [30, 90] : env === "street" ? [18, 70] : mood === "sepia" ? [16, 75] : mood === "rain" ? [9, 45] : [12, 60];
  const day = env === "square" || mood === "sepia";
  const ambI = env === "street" ? 0.55 : day ? 0.7 : mood === "rain" ? 0.6 : 0.45;
  const ambC = env === "street" ? "#ffd0b0" : day ? "#fff1dc" : mood === "rain" ? "#e8dcc8" : "#9fb2e6";
  const hemi: [string, string, number] = env === "street" ? ["#ffb48a", "#4a3a5a", 0.6] : day ? ["#fff1d6", "#6b5a46", 0.72] : mood === "rain" ? ["#d8ccb4", "#3d3428", 0.55] : ["#7d8fc7", "#1d2333", 0.55];
  const sun: [V3, number, string] = env === "street" ? [[-30, 7, 12], 0.95, "#ff9a5a"] : day ? [[-12, 24, 14], 1.15, "#ffe6c0"] : mood === "rain" ? [[-8, 20, 10], 0.35, "#e8dcc8"] : [[-10, 14, 8], 0.35, "#a5b8ff"];
  const showLily = !(shot === "mb-eyes" || shot === "mb-hook" || TOM_SHOTS.includes(shot) || JOE_SHOTS.includes(shot) || shot === "mb-walk" || env === "square");

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: bg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={ambI} color={ambC} />
      <hemisphereLight args={hemi} />
      <directionalLight position={sun[0]} intensity={sun[1]} color={sun[2]} />
      <directionalLight position={[14, 12, 20]} intensity={day ? 0.35 : 0.18} color="#dbeafe" />
      <fog attach="fog" args={[bg, fog[0], fog[1]]} />

      {env === "bridge" ? (
        <>
          <Bridge t={t} mood={mood} />
          <Monster t={t} open={open} mouth={mouth} warm={warm} cry={cry} bow={bow} fwd={fwd} flare={flare} tremble={tremble} look={lookTarget} />
          {/* cool rim from above the arch, so the stone body reads against the dark */}
          <pointLight position={[0, 3.9, 0.4]} color={warm > 0.5 ? "#ffd29a" : "#8fb4ff"} intensity={1.4} distance={5} />
          {/* soft fill on its face from the water side: the body must read against the dark of the arch */}
          <pointLight position={[0, 1.2, 3.4]} color={warm > 0.5 ? "#c9a27a" : "#6f86c4"} intensity={mood === "dusk" ? 1.6 : 0.8} distance={6.5} />
          {els}
          {showLily || TOM_SHOTS.includes(shot) || JOE_SHOTS.includes(shot) ? <ThreePoint s={subject} cam={cam} key_={mood === "dusk" ? "#ffd2a6" : "#ffe6c0"} rim={mood === "dusk" ? "#9fc4ff" : "#fff1d0"} ki={mood === "dusk" ? 1.3 : 0.8} ri={mood === "dusk" ? 2.4 : 1.4} /> : null}
          {mood === "rain" ? <Rain center={v(cam.pos.x, 0, cam.pos.z - 4)} t={t} size={[10, 8, 10]} opacity={0.38} /> : null}
          {shot === "mb-final" || shot === "mb-high" ? <Lamp p={[3.9, 0, 12.5]} side={-1} color="#ffcf8a" /> : null}
        </>
      ) : null}

      {env === "square" ? (
        <>
          <Square t={t} land={sqLand} crowdTurn={crowdTurn} lilyBack={lilyBack} lilyGrip={lilyGrip} lilyFace={shot === "mb-picked" || shot === "mb-crowd" ? (lilyBack > 0.4 ? "terrified" : "nervous") : "relief"} />
          {shot === "mb-picked" || shot === "mb-crowd" ? <ThreePoint s={[SQ + 1.2, 1.1, 1.9]} cam={cam} key_="#fff1dc" rim="#ffffff" ki={0.7} ri={1.4} /> : null}
        </>
      ) : null}

      {env === "street" ? (
        <>
          <Street t={t} lilyZ={lilyZ} lampOn={interpolate(t, [b0, b0 + 0.5], [0, 1], clamp) + (t >= b0 + 0.5 ? 1 : 0)} />
          <Person
            c={LILY}
            p={[ST + 4.1, 0.16, lilyZ]}
            s={KID}
            t={t}
            face="nervous"
            chest={<Backpack />}
            walk={0.5}
            phase={7.5}
            head={[-0.35 * key1(t, [[b0 + 0.1, 0], [b0 + 0.4, 1, "back"], [b0 + 1.2, 1], [b0 + 1.6, 0, "io"]]), 0.5 * key1(t, [[b0 + 0.1, 0], [b0 + 0.4, 1, "back"], [b0 + 1.2, 1], [b0 + 1.6, 0, "io"]]), 0]}
            seed={4.2}
          />
          <ThreePoint s={[ST + 4.1, 1.0, lilyZ]} cam={cam} key_="#ffd2a6" rim="#ffb08a" ki={0.9} ri={1.8} />
        </>
      ) : null}

      <Hud cam={cam} aspect={width / height}>
        {(W, H) =>
          sepia ? (
            <>
              <mesh renderOrder={20} material={hudMat("mb_sep", null, "#a07a42", 0.2)}>
                <planeGeometry args={[W, H]} />
              </mesh>
              <mesh renderOrder={21} material={hudMat("mb_sepv", sepiaVignetteTex(), "#ffffff", 1)}>
                <planeGeometry args={[W * 1.02, H * 1.02]} />
              </mesh>
            </>
          ) : null
        }
      </Hud>
    </ThreeCanvas>
  );
};
