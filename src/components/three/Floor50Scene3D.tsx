import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig } from "./SpaceScene3D";
import {
  ArmPose,
  Ball,
  Cam,
  Face,
  RB,
  TalkWindow,
  V3,
  canvasTex,
  clay,
  lerpCam,
  talkAmp,
} from "./BusScene3D";
import { Person, PersonCfg, Plane, basic } from "./CidaScene3D";

/**
 * "Floor 50" (Never Count the Floors) — surreal psychological horror 3D clay set.
 * Claustrophobic night elevator ascending impossibly past floor 7 to floor 50,
 * featuring:
 *  - Fogging mirror with creeping pale handprints -> scratched warning "DON'T PRESS"
 *  - Pulsing red emergency intercom -> ripped open empty box with severed dangling wires
 *  - Blood-red LED floor counter (24 -> 47 -> 48 -> 49 -> 50)
 *  - Surreal Floor 50 abyss: floating tilted glowing elevator doors + tall glowing-eyed figure
 *    holding a severed intercom handset.
 */

export type Floor50Shot =
  | "f50-display-24"
  | "f50-elena-up"
  | "f50-panel-7"
  | "f50-elena-sad"
  | "f50-phone-dead"
  | "f50-mirror-fog"
  | "f50-mirror-hands"
  | "f50-intercom-on"
  | "f50-elena-shock"
  | "f50-mash-close"
  | "f50-display-49"
  | "f50-panel-glow"
  | "f50-mirror-words"
  | "f50-intercom-dead"
  | "f50-elena-realize"
  | "f50-doors-void"
  | "f50-void-cta";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const ELENA: PersonCfg = {
  head: "woman",
  skin: "#e9b692",
  hair: "#1d1412",
  longHair: true,
  top: "#b84455", // crimson knit sweater pops against slate-blue & dark cabin
  bottom: "#232836",
  shoes: "#e5e5e5",
  scale: 0.94,
};

const metalMat = (color: string, rough = 0.42) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.16 });

// ---------------------------------------------------------------- textures
const f50DisplayTex = (num: string, red: boolean) =>
  canvasTex(`f50dsp_${num}_${red}`, 640, 256, (g) => {
    g.scale(2, 2);
    g.fillStyle = "#08090e";
    g.fillRect(0, 0, 320, 128);
    g.strokeStyle = red ? "#6b2430" : "#4f5968";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 312, 120);

    const col = red ? "#ff2e4c" : "#ffb733";
    g.fillStyle = col;
    g.shadowColor = col;
    g.shadowBlur = 20;
    g.font = "bold 78px Consolas, 'Courier New', monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(num, 190, 68);

    // UP arrow
    g.beginPath();
    g.moveTo(72, 38);
    g.lineTo(100, 82);
    g.lineTo(44, 82);
    g.closePath();
    g.fill();
  });

const f50PanelTex = (closeLit: boolean) =>
  canvasTex(`f50pnl_${closeLit}`, 512, 1024, (g) => {
    g.scale(2, 2);
    const gr = g.createLinearGradient(0, 0, 256, 512);
    gr.addColorStop(0, "#cfd6de");
    gr.addColorStop(0.5, "#b4bec9");
    gr.addColorStop(1, "#96a1ae");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 512);
    g.strokeStyle = "#4d5766";
    g.lineWidth = 8;
    g.strokeRect(6, 6, 244, 500);

    g.fillStyle = "#2b323d";
    g.font = "bold 16px Arial";
    g.textAlign = "center";
    g.fillText("MAX FLOOR: 7", 128, 34);

    const rows: Array<[string, string]> = [
      ["7", "6"],
      ["5", "4"],
      ["3", "2"],
      ["1", "G"],
    ];
    rows.forEach(([l, r], rIdx) => {
      const y = 84 + rIdx * 70;
      [l, r].forEach((lbl, cIdx) => {
        const x = cIdx === 0 ? 78 : 178;
        g.beginPath();
        g.arc(x, y, 25, 0, Math.PI * 2);
        g.fillStyle = "#222730";
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = "#7a8796";
        g.stroke();
        g.fillStyle = "#e8edf5";
        g.font = "bold 24px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(lbl, x, y + 1);
      });
    });

    // Divider
    g.strokeStyle = "#626d7b";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(28, 348);
    g.lineTo(228, 348);
    g.stroke();

    // Big CLOSE button at bottom (the trap!)
    g.fillStyle = closeLit ? "#380912" : "#2d323b";
    g.fillRect(46, 376, 164, 96);
    g.strokeStyle = closeLit ? "#ff2e4c" : "#64707e";
    g.lineWidth = 4;
    g.strokeRect(46, 376, 164, 96);

    g.beginPath();
    g.arc(128, 424, 32, 0, Math.PI * 2);
    g.fillStyle = closeLit ? "#ff2644" : "#1d2129";
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = closeLit ? "#ff9eab" : "#8994a2";
    g.stroke();

    g.fillStyle = "#ffffff";
    g.font = "bold 24px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("►◄", 128, 424);
  });

const mirrorTex = (mode: "clean" | "fog" | "hands" | "words") =>
  canvasTex(`f50mir2_${mode}`, 1024, 1024, (g) => {
    g.scale(2, 2);
    // Dark cold mirror glass base
    const gr = g.createLinearGradient(0, 0, 512, 512);
    gr.addColorStop(0, "#1c2635");
    gr.addColorStop(0.5, "#283549");
    gr.addColorStop(1, "#161f2b");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);

    // Subtle glass sheen diagonal
    g.fillStyle = "rgba(180,210,255,0.07)";
    g.beginPath();
    g.moveTo(0, 80);
    g.lineTo(180, 0);
    g.lineTo(310, 0);
    g.lineTo(0, 240);
    g.closePath();
    g.fill();

    if (mode !== "clean") {
      // Heavy icy condensation fog across glass
      const fog = g.createRadialGradient(256, 256, 40, 256, 256, 330);
      fog.addColorStop(0, "rgba(215, 232, 250, 0.74)");
      fog.addColorStop(0.65, "rgba(185, 208, 232, 0.58)");
      fog.addColorStop(1, "rgba(130, 155, 185, 0.28)");
      g.fillStyle = fog;
      g.fillRect(0, 0, 512, 512);
    }

    if (mode === "hands" || mode === "words") {
      const drawHandprint = (cx: number, cy: number, flip: number) => {
        g.save();
        g.translate(cx, cy);
        g.scale(flip * 0.8, 0.8);
        g.fillStyle = "rgba(18, 26, 38, 0.88)";
        // Palm smear
        g.beginPath();
        g.ellipse(0, 28, 42, 48, 0, 0, Math.PI * 2);
        g.fill();
        // 5 eerie splayed fingers
        const fingers: Array<[number, number, number, number, number]> = [
          [-36, -24, 11, 34, -0.25],
          [-14, -44, 11, 42, -0.08],
          [10, -48, 11, 44, 0.05],
          [32, -34, 10, 38, 0.2],
          [-48, 16, 11, 28, -0.75],
        ];
        fingers.forEach(([fx, fy, rw, rh, rot]) => {
          g.save();
          g.translate(fx, fy);
          g.rotate(rot);
          g.beginPath();
          g.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        });
        // Condensation drips beneath palms
        g.strokeStyle = "rgba(18, 26, 38, 0.55)";
        g.lineWidth = 4;
        for (let d = -26; d <= 26; d += 18) {
          g.beginPath();
          g.moveTo(d, 68);
          g.lineTo(d + (d % 3), 125 + Math.abs(d));
          g.stroke();
        }
        g.restore();
      };
      drawHandprint(192, mode === "words" ? 168 : 225, 1);
      drawHandprint(320, mode === "words" ? 176 : 235, -1);
    }

    if (mode === "words") {
      // Scratched urgent warning cut through the fog — centered cleanly inside 9:16 safe zone!
      g.save();
      g.fillStyle = "#0b111c";
      g.shadowColor = "rgba(255, 55, 78, 0.65)";
      g.shadowBlur = 12;
      g.font = "900 54px 'Trebuchet MS', Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("DON'T", 256, 316);
      g.fillText("PRESS", 256, 378);
      g.restore();
    }

    g.strokeStyle = "#526073";
    g.lineWidth = 12;
    g.strokeRect(6, 6, 500, 500);
  });

const intercomTex = (active: boolean) =>
  canvasTex(`f50ic_${active}`, 256, 320, (g) => {
    g.fillStyle = "#b8c2ce";
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = "#48525e";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 246, 310);

    // Red header band
    g.fillStyle = "#9c1f2f";
    g.fillRect(16, 18, 224, 44);
    g.fillStyle = "#ffffff";
    g.font = "bold 24px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("EMERGENCY", 128, 41);

    // Speaker grille holes
    g.fillStyle = "#191d24";
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 8; c++) {
        g.beginPath();
        g.arc(44 + c * 24, 96 + r * 22, 6, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Pulsing status LED
    g.beginPath();
    g.arc(128, 265, 20, 0, Math.PI * 2);
    g.fillStyle = active ? "#ff2644" : "#3a1b20";
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = active ? "#ffadb8" : "#5e333a";
    g.stroke();
  });

const phoneTex = (dead: boolean) =>
  canvasTex(`f50ph_${dead}`, 256, 512, (g) => {
    g.fillStyle = dead ? "#050608" : "#111622";
    g.fillRect(0, 0, 256, 512);
    if (!dead) {
      g.fillStyle = "#ef4444";
      g.font = "bold 24px Arial";
      g.textAlign = "center";
      g.fillText("NO SIGNAL", 128, 52);

      g.fillStyle = "#f8fafc";
      g.font = "bold 62px Arial";
      g.fillText("11:42", 128, 154);

      g.fillStyle = "#94a3b8";
      g.font = "bold 22px Arial";
      g.fillText("Missed call: Mom", 128, 218);

      // Low battery warning
      g.strokeStyle = "#ef4444";
      g.lineWidth = 6;
      g.strokeRect(72, 310, 112, 54);
      g.fillStyle = "#ef4444";
      g.fillRect(184, 326, 10, 22);
      g.fillRect(80, 318, 12, 38);
      g.font = "bold 28px Arial";
      g.fillText("1%", 128, 405);
    } else {
      g.strokeStyle = "#dc2626";
      g.lineWidth = 6;
      g.strokeRect(86, 220, 84, 44);
      g.fillStyle = "#dc2626";
      g.fillRect(170, 232, 8, 20);
      g.font = "bold 26px Arial";
      g.textAlign = "center";
      g.fillText("0%", 128, 298);
    }
  });

// ---------------------------------------------------------------- hero hand
const ElenaHand: React.FC<{ p?: V3; rot?: V3; s?: number }> = ({ p = [0, 0, 0], rot = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={rot} scale={[s, s, s]}>
    <RB s={[0.095, 0.22, 0.088]} r={0.03} c={ELENA.top} p={[0, -0.17, 0]} />
    <RB s={[0.082, 0.088, 0.038]} r={0.016} c={ELENA.skin} p={[0, 0, 0]} />
    {[-0.028, -0.009, 0.009, 0.028].map((fx, i) => {
      const isIdx = i === 3;
      const len = isIdx ? 0.078 : 0.04;
      return (
        <group key={i} position={[fx, 0.044, isIdx ? 0 : 0.015]} rotation={[isIdx ? 0 : 0.85, 0, 0]}>
          <RB s={[0.016, len, 0.016]} r={0.006} c={ELENA.skin} p={[0, len * 0.45, 0]} />
        </group>
      );
    })}
    <RB s={[0.018, 0.05, 0.018]} r={0.007} c={ELENA.skin} p={[0.044, 0.004, 0.012]} rot={[0, 0, -0.55]} />
  </group>
);

// ---------------------------------------------------------------- Surreal Floor 50 Void
const FLOATING_DOORS: Array<{ p: V3; rot: V3; s: number; phase: number }> = [
  // Positioned right inside the 9:16 doorway sightline behind the entity!
  { p: [-0.95, 2.55, 5.6], rot: [0.16, 0.25, -0.24], s: 0.42, phase: 0.3 },
  { p: [0.92, 2.35, 6.2], rot: [-0.14, -0.28, 0.26], s: 0.44, phase: 1.4 },
  { p: [-0.72, 1.05, 7.2], rot: [0.2, 0.18, 0.3], s: 0.36, phase: 2.1 },
  { p: [0.82, 0.85, 7.6], rot: [-0.18, -0.22, -0.28], s: 0.38, phase: 3.0 },
  { p: [0.05, 3.05, 7.4], rot: [0.28, 0.08, 0.14], s: 0.46, phase: 4.2 },
  { p: [-1.45, 1.85, 8.8], rot: [0.1, 0.4, -0.35], s: 0.52, phase: 5.1 },
  { p: [1.5, 1.9, 9.0], rot: [-0.2, -0.4, 0.32], s: 0.5, phase: 0.9 },
  { p: [-0.15, 0.45, 8.6], rot: [-0.35, 0.12, -0.18], s: 0.34, phase: 2.7 },
];

const Floor50Void: React.FC<{ t: number; lightsOut: number }> = ({ t, lightsOut }) => {
  const glowInt = lightsOut > 0.5 ? 0.15 : 1.6;
  return (
    <group>
      {/* Endless dark glossy platform right outside the threshold */}
      <RB s={[4.2, 0.06, 5.5]} r={0.01} c="#0a0910" p={[0, -0.04, 3.6]} />

      {/* Floating tilted glowing red-rimmed elevator doors drifting in the black void! */}
      {FLOATING_DOORS.map((d, i) => {
        const dy = Math.sin(t * 0.9 + d.phase) * 0.18;
        const rz = d.rot[2] + Math.cos(t * 0.6 + d.phase) * 0.05;
        return (
          <group
            key={i}
            position={[d.p[0], d.p[1] + dy, d.p[2]]}
            rotation={[d.rot[0], d.rot[1], rz]}
            scale={[d.s, d.s, d.s]}
          >
            {/* Glowing crimson portal interior (3D slab so visible from both sides) */}
            <RB s={[1.05, 1.85, 0.04]} r={0.01} m={clay("#ff2a4b", "#ff1e42", glowInt, 0.2)} />
            {/* Dark floating elevator frame */}
            <RB s={[1.22, 0.12, 0.14]} r={0.02} c="#2c2438" p={[0, 0.96, 0]} />
            <RB s={[1.22, 0.12, 0.14]} r={0.02} c="#2c2438" p={[0, -0.96, 0]} />
            <RB s={[0.12, 2.02, 0.14]} r={0.02} c="#2c2438" p={[-0.58, 0, 0]} />
            <RB s={[0.12, 2.02, 0.14]} r={0.02} c="#2c2438" p={[0.58, 0, 0]} />
          </group>
        );
      })}

      {/* THE TALL SHADOWY ENTITY AT FLOOR 50 holding the severed glowing intercom mic! */}
      <group position={[0.04, 0, 3.15]}>
        {/* Tall dark clay torso & legs */}
        <RB s={[0.52, 1.05, 0.34]} r={0.14} c="#0d0d14" p={[0, 1.42, 0]} />
        <RB s={[0.18, 0.98, 0.18]} r={0.07} c="#0a0a10" p={[-0.14, 0.48, 0]} />
        <RB s={[0.18, 0.98, 0.18]} r={0.07} c="#0a0a10" p={[0.14, 0.48, 0]} />
        {/* Long eerie arms */}
        <RB s={[0.15, 0.92, 0.15]} r={0.06} c="#0c0c13" p={[-0.36, 1.28, 0.05]} rot={[0.2, 0, 0.18]} />
        <RB s={[0.15, 0.85, 0.15]} r={0.06} c="#0c0c13" p={[0.34, 1.38, 0.24]} rot={[-0.85, 0, -0.15]} />
        {/* Tall oval head with TWO TINY GLOWING EYES + wide eerie crimson smile */}
        <group position={[0, 2.15 + Math.sin(t * 1.4) * 0.02, 0]} rotation={[0.05, Math.sin(t * 0.9) * 0.08, 0]}>
          <Ball r={0.27} c="#0c0c14" s={[0.92, 1.12, 0.95]} />
          {/* Glowing pinpoint eyes — ALWAYS visible even when lights go out! */}
          <Ball r={0.036} m={clay("#ffffff", "#ff3b5c", 3.2, 0.1)} p={[-0.09, 0.04, -0.23]} />
          <Ball r={0.036} m={clay("#ffffff", "#ff3b5c", 3.2, 0.1)} p={[0.09, 0.04, -0.23]} />
          {/* Thin pale eerie smile */}
          <mesh position={[0, -0.07, -0.23]} rotation={[0, Math.PI, Math.PI]} material={clay("#ffd4dc", "#ff4d6d", 1.5, 0.2)}>
            <torusGeometry args={[0.085, 0.012, 8, 20, Math.PI]} />
          </mesh>
        </group>

        {/* Severed intercom handset held out in front with glowing red indicator & dangling wire! */}
        <group position={[0.32, 1.46, -0.22]} rotation={[0.2, 0.3, -0.2]}>
          <RB s={[0.09, 0.24, 0.07]} r={0.02} c="#262934" />
          <Ball r={0.026} m={clay("#ff2e4c", "#ff1f42", 2.8, 0.1)} p={[0, 0.05, -0.04]} />
          {/* Dangling severed copper wire */}
          <RB s={[0.012, 0.38, 0.012]} r={0.004} c="#d97742" p={[0.01, -0.28, 0]} rot={[0.15, 0, Math.sin(t * 3) * 0.12]} />
        </group>

        {/* Rim backlight behind the entity so its silhouette pops sharply against the void! */}
        <pointLight position={[0, 1.8, 0.85]} color="#ff2a4b" intensity={lightsOut > 0.5 ? 0.5 : 3.2} distance={5.5} />
        <pointLight position={[0, 1.9, -0.8]} color="#ff6b85" intensity={lightsOut > 0.5 ? 0.25 : 1.4} distance={3.2} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- Elevator Cabin
const HauntedElevator: React.FC<{
  doorOpen: number;
  floorNum: string;
  redAlert: number; // 0 cold slate .. 1 blood red
  mirrorMode: "clean" | "fog" | "hands" | "words";
  intercomActive: boolean;
  intercomRipped: boolean;
  closeLit: boolean;
  lightsOut: number;
  shake: V3;
  t: number;
}> = ({
  doorOpen,
  floorNum,
  redAlert,
  mirrorMode,
  intercomActive,
  intercomRipped,
  closeLit,
  lightsOut,
  shake,
  t,
}) => {
  const slideOffset = doorOpen * 0.52;
  const ceilCol = redAlert > 0.5 ? "#ff5268" : "#9ec4ff";
  const ceilEm = lightsOut > 0.5 ? "#000000" : ceilCol;
  const ceilInt = lightsOut > 0.5 ? 0 : redAlert > 0.5 ? 1.8 : 1.4;

  return (
    <group position={shake}>
      {/* Floor & Ceiling */}
      <RB s={[2.08, 0.08, 2.08]} r={0.01} c="#262c36" p={[0, -0.04, 0]} />
      <RB s={[2.08, 0.08, 2.08]} r={0.01} c="#3e4654" p={[0, 2.48, 0]} />
      <mesh position={[0, 2.42, 0]} rotation={[Math.PI / 2, 0, 0]} material={clay(ceilCol, ceilEm, ceilInt, 0.3)}>
        <planeGeometry args={[1.35, 1.35]} />
      </mesh>

      {/* Back wall (z = -1.0) + Haunted Fogged Mirror */}
      <RB s={[2.08, 2.5, 0.08]} r={0.01} c="#4b5361" p={[0, 1.22, -1.02]} />
      <RB s={[1.65, 0.05, 0.05]} r={0.02} m={metalMat("#c6cfd9", 0.35)} p={[0, 0.88, -0.92]} />
      <Plane
        w={1.48}
        h={1.26}
        m={basic(`mir_${mirrorMode}`, mirrorTex(mirrorMode))}
        p={[0, 1.62, -0.96]}
      />

      {/* Left wall (x = -1.0) + Emergency Intercom (normal OR ripped open with dead wires!) */}
      <RB s={[0.08, 2.5, 2.08]} r={0.01} c="#4f5866" p={[-1.02, 1.22, 0]} />
      <group position={[-0.96, 1.38, 0.25]} rotation={[0, Math.PI / 2, 0]}>
        {!intercomRipped ? (
          <>
            <RB s={[0.3, 0.38, 0.024]} r={0.008} m={metalMat("#b6c0cc", 0.4)} />
            <Plane w={0.28} h={0.35} m={basic(`ic_${intercomActive}`, intercomTex(intercomActive))} p={[0, 0, 0.014]} />
            {intercomActive ? (
              <pointLight
                position={[0, -0.1, 0.25]}
                color="#ff2e4c"
                intensity={1.2 + Math.abs(Math.sin(t * 20)) * 1.4}
                distance={1.6}
              />
            ) : null}
          </>
        ) : (
          /* RIPPED OPEN INTERCOM: pitch-black empty cavity + severed dangling copper/blue wires! */
          <group>
            {/* Dark recessed box */}
            <RB s={[0.3, 0.38, 0.05]} r={0.006} c="#090b10" p={[0, 0, -0.01]} />
            <RB s={[0.32, 0.025, 0.04]} r={0.004} m={metalMat("#788392")} p={[0, 0.19, 0.01]} />
            <RB s={[0.32, 0.025, 0.04]} r={0.004} m={metalMat("#788392")} p={[0, -0.19, 0.01]} />
            <RB s={[0.025, 0.4, 0.04]} r={0.004} m={metalMat("#788392")} p={[-0.15, 0, 0.01]} />
            <RB s={[0.025, 0.4, 0.04]} r={0.004} m={metalMat("#788392")} p={[0.15, 0, 0.01]} />
            {/* Severed dangling dead wires */}
            <RB s={[0.012, 0.18, 0.012]} r={0.004} c="#d9534f" p={[-0.05, -0.04, 0.035]} rot={[0.3, 0, -0.22 + Math.sin(t * 3) * 0.04]} />
            <RB s={[0.012, 0.22, 0.012]} r={0.004} c="#3b82f6" p={[0.04, -0.06, 0.04]} rot={[0.38, 0, 0.18 - Math.sin(t * 2.6) * 0.04]} />
            <RB s={[0.01, 0.14, 0.01]} r={0.004} c="#e5b84b" p={[0.0, -0.01, 0.03]} rot={[0.25, 0, 0.05]} />
            {/* Ripped cover dangling crooked below */}
            <group position={[0.04, -0.34, 0.08]} rotation={[0.55, 0.15, -0.45]}>
              <RB s={[0.28, 0.34, 0.016]} r={0.006} m={metalMat("#9aa6b5")} />
            </group>
          </group>
        )}
      </group>

      {/* Right wall (x = +1.0) + Button Panel (Max Floor 7 + red trap CLOSE button) */}
      <RB s={[0.08, 2.5, 2.08]} r={0.01} c="#4f5866" p={[1.02, 1.22, 0]} />
      <group position={[0.96, 1.22, 0.42]} rotation={[0, -Math.PI / 2, 0]}>
        <RB s={[0.26, 0.52, 0.024]} r={0.008} m={metalMat("#b6c0cc", 0.4)} />
        <Plane w={0.24} h={0.48} m={basic(`f50p_${closeLit}`, f50PanelTex(closeLit))} p={[0, 0, 0.014]} />
      </group>

      {/* Front header + Glowing Digital Floor Counter */}
      <RB s={[2.08, 0.46, 0.12]} r={0.01} m={metalMat("#8e98a6", 0.45)} p={[0, 2.24, 0.98]} />
      <Plane
        w={0.48}
        h={0.2}
        m={basic(`f50d_${floorNum}_${redAlert > 0.5}`, f50DisplayTex(floorNum, redAlert > 0.5))}
        p={[0, 2.22, 0.91]}
        rot={[0, Math.PI, 0]}
      />

      {/* Front side jambs */}
      <RB s={[0.26, 2.05, 0.12]} r={0.01} m={metalMat("#8a94a2", 0.45)} p={[-0.9, 1.02, 0.98]} />
      <RB s={[0.26, 2.05, 0.12]} r={0.01} m={metalMat("#8a94a2", 0.45)} p={[0.9, 1.02, 0.98]} />

      {/* Sliding Steel Doors */}
      <RB
        s={[0.8, 2.02, 0.06]}
        r={0.01}
        m={metalMat("#aeb8c6", 0.42)}
        p={[-0.4 - slideOffset, 1.01, 0.98]}
      />
      <RB
        s={[0.8, 2.02, 0.06]}
        r={0.01}
        m={metalMat("#aeb8c6", 0.42)}
        p={[0.4 + slideOffset, 1.01, 0.98]}
      />
    </group>
  );
};

// ---------------------------------------------------------------- cameras (all pre-tuned for 9:16 Safe Zones!)
function getCam(shot: Floor50Shot, p: number): Cam {
  const ease = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "f50-display-24":
      return lerpCam([v(0, 2.16, -0.34), v(0, 2.22, 0.92), 48], [v(0, 2.18, -0.16), v(0, 2.22, 0.92), 42], ease);
    case "f50-elena-up":
      return lerpCam([v(0.22, 1.56, 0.86), v(-0.04, 1.52, -0.15), 58], [v(0.14, 1.54, 0.78), v(-0.04, 1.52, -0.15), 54], ease);
    case "f50-panel-7":
      return lerpCam([v(0.14, 1.32, 0.44), v(0.96, 1.28, 0.42), 46], [v(0.26, 1.3, 0.43), v(0.96, 1.28, 0.42), 40], ease);
    case "f50-elena-sad":
      return lerpCam([v(-0.28, 1.54, 0.88), v(0, 1.46, -0.18), 58], [v(-0.2, 1.52, 0.8), v(0, 1.48, -0.18), 54], ease);
    case "f50-phone-dead":
      return lerpCam([v(0, 1.32, 0.72), v(0, 1.2, 0.25), 38], [v(0, 1.3, 0.62), v(0, 1.2, 0.25), 34], ease);
    case "f50-mirror-fog":
      return lerpCam([v(0.64, 1.64, 0.86), v(0.02, 1.6, -0.96), 58], [v(0.52, 1.62, 0.64), v(0.02, 1.6, -0.96), 54], ease);
    case "f50-mirror-hands":
      return lerpCam([v(0.04, 1.62, 0.72), v(0, 1.6, -0.96), 56], [v(0, 1.62, 0.46), v(0, 1.6, -0.96), 52], ease);
    case "f50-intercom-on":
      return lerpCam([v(-0.22, 1.38, 0.28), v(-0.96, 1.38, 0.25), 44], [v(-0.36, 1.38, 0.26), v(-0.96, 1.38, 0.25), 38], ease);
    case "f50-elena-shock":
      return lerpCam([v(0.14, 1.58, 0.86), v(-0.04, 1.52, -0.18), 56], [v(0.08, 1.56, 0.78), v(-0.04, 1.52, -0.18), 52], ease);
    case "f50-mash-close":
      return lerpCam([v(0.12, 1.18, 0.58), v(0.94, 1.08, 0.42), 46], [v(0.18, 1.15, 0.52), v(0.94, 1.08, 0.42), 40], ease);
    case "f50-display-49":
      return lerpCam([v(0, 2.16, -0.34), v(0, 2.22, 0.92), 48], [v(0, 2.18, -0.14), v(0, 2.22, 0.92), 42], ease);
    case "f50-panel-glow":
      return lerpCam([v(0.58, 1.04, 0.82), v(-0.08, 1.48, -0.2), 66], [v(0.52, 1.1, 0.74), v(-0.08, 1.48, -0.2), 62], ease);
    case "f50-mirror-words":
      return lerpCam([v(0, 1.56, 0.76), v(0, 1.5, -0.96), 56], [v(0, 1.54, 0.48), v(0, 1.48, -0.96), 50], ease);
    case "f50-intercom-dead":
      return lerpCam([v(-0.18, 1.38, 0.3), v(-0.96, 1.34, 0.25), 46], [v(-0.34, 1.36, 0.27), v(-0.96, 1.34, 0.25), 40], ease);
    case "f50-elena-realize":
      return lerpCam([v(-0.18, 1.56, 0.86), v(0.02, 1.5, -0.18), 56], [v(-0.12, 1.54, 0.76), v(0.02, 1.5, -0.18), 52], ease);
    case "f50-doors-void":
      // Over Elena's right shoulder looking out into the surreal floating-doors Floor 50 abyss!
      return lerpCam([v(0.44, 1.54, -0.76), v(0.04, 1.52, 3.15), 58], [v(0.36, 1.54, -0.45), v(0.04, 1.56, 3.15), 52], ease);
    case "f50-void-cta":
      return lerpCam([v(0, 1.58, 0.6), v(0.04, 1.72, 3.15), 54], [v(0, 1.66, 1.35), v(0.04, 1.82, 3.15), 46], ease);
  }
}

export const Floor50Scene3D: React.FC<{
  shot: Floor50Shot;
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
  const ramp = (at: number, dur = 0.4) =>
    interpolate(t, [at, at + dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

  const fElena = (faces?.elena as Face) ?? "surprised";
  const talking = talkAmp(talk, "elena", t);

  // Blood-red horror lighting kicks in once intercom activates / floor climbs past 47
  const redAlert = [
    "f50-intercom-on",
    "f50-mash-close",
    "f50-display-49",
    "f50-panel-glow",
    "f50-mirror-words",
    "f50-intercom-dead",
    "f50-elena-realize",
    "f50-doors-void",
    "f50-void-cta",
  ].includes(shot)
    ? 1
    : 0;

  const lightsOut = shot === "f50-void-cta" ? (t >= b(0, 99) ? 1 : 0) : 0;

  // Floor LED readout
  let floorNum = "24";
  if (shot === "f50-display-24") floorNum = t < b(0, 1.2) ? "19" : "24";
  else if (["f50-elena-up", "f50-panel-7", "f50-elena-sad", "f50-phone-dead"].includes(shot)) floorNum = "28";
  else if (["f50-mirror-fog", "f50-mirror-hands", "f50-intercom-on", "f50-elena-shock"].includes(shot)) floorNum = "41";
  else if (shot === "f50-display-49") {
    if (t < b(0, 0.7)) floorNum = "47";
    else if (t < b(1, 1.4)) floorNum = "48";
    else floorNum = "49";
  } else if (["f50-mash-close", "f50-panel-glow", "f50-mirror-words", "f50-intercom-dead", "f50-elena-realize"].includes(shot))
    floorNum = "49";
  else if (shot === "f50-doors-void" || shot === "f50-void-cta") floorNum = "50";

  // Mirror progression
  let mirrorMode: "clean" | "fog" | "hands" | "words" = "clean";
  if (shot === "f50-mirror-fog") mirrorMode = t >= b(0, 0.35) ? "fog" : "clean";
  else if (shot === "f50-mirror-hands") mirrorMode = t >= b(0, 0.25) ? "hands" : "fog";
  else if (["f50-intercom-on", "f50-elena-shock", "f50-mash-close", "f50-display-49", "f50-panel-glow"].includes(shot))
    mirrorMode = "hands";
  else if (["f50-mirror-words", "f50-intercom-dead", "f50-elena-realize", "f50-doors-void", "f50-void-cta"].includes(shot))
    mirrorMode = "words";

  const intercomActive = shot === "f50-intercom-on" || shot === "f50-elena-shock" || shot === "f50-mash-close";
  const intercomRipped = ["f50-intercom-dead", "f50-elena-realize", "f50-doors-void", "f50-void-cta"].includes(shot);
  const closeLit = ["f50-mash-close", "f50-panel-glow", "f50-mirror-words", "f50-intercom-dead", "f50-elena-realize"].includes(shot);

  let doorOpen = 0;
  if (shot === "f50-doors-void") doorOpen = ramp(b(0, 0.25), 0.95);
  else if (shot === "f50-void-cta") doorOpen = 1;

  // Elevator vibration on rapid ascent
  const shakeAmt =
    shot === "f50-panel-glow" || shot === "f50-mash-close"
      ? 0.02
      : shot === "f50-mirror-hands" && Math.abs(t - b(0, 0.25)) < 0.22
        ? 0.028
        : 0.004;
  const shake: V3 = [Math.sin(t * 54) * shakeAmt, Math.cos(t * 68) * shakeAmt * 1.3, 0];

  const cam = getCam(shot, p);
  const actors: React.ReactNode[] = [];

  // Elena inside elevator
  if (["f50-elena-up", "f50-elena-sad", "f50-mirror-fog", "f50-elena-shock", "f50-panel-glow", "f50-elena-realize", "f50-doors-void"].includes(shot)) {
    const rotY = shot === "f50-mirror-fog" ? Math.PI : 0;
    const armL: ArmPose =
      shot === "f50-panel-glow"
        ? { sx: -1.1, sz: 0.35, ex: -0.55 }
        : { sx: -0.22, sz: 0.12, ex: -0.35 };
    const armR: ArmPose =
      shot === "f50-panel-glow"
        ? { sx: -1.1, sz: 0.35, ex: -0.55 }
        : { sx: -0.3, sz: 0.14, ex: -0.6 };

    actors.push(
      <group key="el" position={[-0.08 + shake[0], shake[1], -0.18]} rotation={[0, rotY, 0]}>
        <Person
          cfg={ELENA}
          t={t}
          face={fElena}
          armL={armL}
          armR={armR}
          headPitch={shot === "f50-elena-up" ? -0.22 : shot === "f50-elena-sad" ? 0.14 : 0}
          talk={talking}
        />
        <pointLight
          position={[0.2, 1.62, 0.78]}
          color={redAlert > 0.5 ? "#ff9eab" : "#cfe0ff"}
          intensity={1.9 * (1 - lightsOut * 0.9)}
          distance={3.0}
        />
      </group>,
    );
  }

  // Phone dying shot
  if (shot === "f50-phone-dead") {
    const dead = t >= b(0, 0.75);
    actors.push(
      <group key="ph" position={[0, 1.2, 0.25]} rotation={[-0.38, 0, 0]}>
        <RB s={[0.14, 0.27, 0.016]} r={0.015} c="#181c24" />
        <Plane w={0.126} h={0.246} m={basic(`ph_${dead}`, phoneTex(dead))} p={[0, 0, 0.01]} />
        <Ball r={0.028} c={ELENA.skin} p={[-0.075, -0.02, 0.01]} s={[0.8, 1.4, 0.8]} />
        <Ball r={0.028} c={ELENA.skin} p={[0.075, -0.02, 0.01]} s={[0.8, 1.4, 0.8]} />
        <pointLight position={[0, 0.1, 0.35]} color="#b8d0ff" intensity={1.3} distance={1.4} />
      </group>,
    );
  }

  // Elena slamming the glowing red CLOSE button
  if (shot === "f50-mash-close") {
    const mash = Math.abs(Math.sin(t * 24)) * 0.075;
    actors.push(
      <group key="mc">
        <ElenaHand p={[0.86 - mash, 1.07, 0.42]} rot={[0, Math.PI / 2, -0.95]} s={1.15} />
        <pointLight position={[0.42, 1.28, 0.6]} color="#ff92a4" intensity={1.5} distance={2.2} />
      </group>,
    );
  }

  // Dedicated lights for close-ups (balanced so nothing blows out white!)
  const extraLights: React.ReactNode[] = [];
  if (shot === "f50-panel-7") {
    extraLights.push(<pointLight key="p7" position={[0.45, 1.28, 0.45]} color="#d4e2ff" intensity={1.5} distance={2.2} />);
  }
  if (shot === "f50-mirror-fog" || shot === "f50-mirror-hands" || shot === "f50-mirror-words") {
    extraLights.push(
      <pointLight
        key="ml"
        position={[0, 1.65, -0.25]}
        color={shot === "f50-mirror-words" ? "#ff9eaa" : "#cce0ff"}
        intensity={1.6}
        distance={2.6}
      />,
    );
  }
  if (shot === "f50-intercom-on" || shot === "f50-intercom-dead") {
    extraLights.push(
      <pointLight key="il" position={[-0.4, 1.42, 0.32]} color="#ffd5dc" intensity={1.6} distance={2.0} />,
    );
  }

  const dim = 1 - lightsOut * 0.9;
  const showVoid = shot === "f50-doors-void" || shot === "f50-void-cta";

  return (
    <ThreeCanvas
      width={width}
      height={height}
      style={{ backgroundColor: showVoid || lightsOut > 0.5 ? "#030206" : "#0b0e18" }}
      gl={{ antialias: true }}
    >
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={(redAlert > 0.5 ? 0.52 : 0.6) * dim} color={redAlert > 0.5 ? "#d97a8c" : "#8aa8dc"} />
      <hemisphereLight
        args={[redAlert > 0.5 ? "#ff99ab" : "#a8c6ff", "#121520", (redAlert > 0.5 ? 0.62 : 0.72) * dim]}
      />
      <pointLight
        position={[0, 2.18, 0.1]}
        color={redAlert > 0.5 ? "#ff5770" : "#9dc2ff"}
        intensity={1.9 * dim}
        distance={4.5}
      />
      <fog attach="fog" args={showVoid ? ["#030206", 5, 16] : ["#090c14", 6, 16]} />

      <HauntedElevator
        doorOpen={doorOpen}
        floorNum={floorNum}
        redAlert={redAlert}
        mirrorMode={mirrorMode}
        intercomActive={intercomActive}
        intercomRipped={intercomRipped}
        closeLit={closeLit}
        lightsOut={lightsOut}
        shake={shake}
        t={t}
      />
      {showVoid ? <Floor50Void t={t} lightsOut={lightsOut} /> : null}
      {extraLights}
      {actors}
    </ThreeCanvas>
  );
};
