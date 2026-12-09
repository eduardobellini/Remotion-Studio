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
import { Person, PersonCfg, Plane, basic, std } from "./CidaScene3D";

/**
 * "O Botão B2" — clay-style (massinha) 3D psychological horror set.
 * Elevator cabin (x in [-1, 1], z in [-1, 1], y in [0, 2.45]) + apartment hallway
 * (x in [-1.45, 1.45], z in [1.0, 9.2]) with door 704 on the right wall.
 * Two identical hallway moods: eerie cold blue ("b2") vs warm golden ("warm").
 * Key visual clue: Lucas's white-bandaged left hand vs Copy Lucas's bare left hand holding key 704.
 */

export type ElevatorShot =
  | "ext-panel"
  | "hall-rule"
  | "lucas-enter"
  | "bandage-hand"
  | "lights-blue"
  | "panel-switch"
  | "elevator-drop"
  | "display-count"
  | "doors-open-b2"
  | "same-hall-b2"
  | "copy-standing"
  | "copy-key"
  | "copy-wave"
  | "hand-reveal"
  | "mash-close"
  | "same-hall-warm"
  | "run-704"
  | "door-704-end";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const LUCAS: PersonCfg = {
  head: "man",
  skin: "#e3ab82",
  hair: "#241914",
  top: "#4e6b4f", // olive hoodie
  bottom: "#2a2f3d",
  shoes: "#e5e5e5",
  scale: 0.96,
};

// ---------------------------------------------------------------- textures
const metalMat = (color: string, rough = 0.45) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.15 });

const panelTex = (litBtn: "none" | "7" | "b2" | "close") =>
  canvasTex(`epanel2_${litBtn}`, 512, 1024, (g) => {
    g.scale(2, 2);
    // Brushed light steel panel (never dark brown without env map!)
    const gr = g.createLinearGradient(0, 0, 256, 512);
    gr.addColorStop(0, "#cfd6de");
    gr.addColorStop(0.5, "#b7c1cc");
    gr.addColorStop(1, "#9aa5b2");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 512);

    g.strokeStyle = "#525d6b";
    g.lineWidth = 8;
    g.strokeRect(6, 6, 244, 500);

    const rows: Array<[string, string]> = [
      ["7", "6"],
      ["5", "4"],
      ["3", "2"],
      ["1", "T"],
      ["B1", "►◄"],
    ];

    rows.forEach(([left, right], rIdx) => {
      const y = 68 + rIdx * 66;
      [left, right].forEach((label, cIdx) => {
        const x = cIdx === 0 ? 78 : 178;
        const isLit = (litBtn === "7" && label === "7") || (litBtn === "close" && label === "►◄");
        g.beginPath();
        g.arc(x, y, 24, 0, Math.PI * 2);
        g.fillStyle = isLit ? "#fff2b2" : "#2b303a";
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = isLit ? "#ffbe2e" : "#7e8a98";
        g.stroke();

        g.fillStyle = isLit ? "#1b1606" : "#e6ebf2";
        g.font = label.length > 1 ? "bold 20px Arial" : "bold 24px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(label, x, y + 1);
      });
    });

    // Divider line
    g.strokeStyle = "#6c7684";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(32, 378);
    g.lineTo(224, 378);
    g.stroke();

    // Recessed worn B2 button at bottom
    const b2Lit = litBtn === "b2";
    g.fillStyle = b2Lit ? "#300914" : "#3a3f4a";
    g.fillRect(54, 400, 148, 76);
    g.strokeStyle = b2Lit ? "#ff3b5c" : "#67717f";
    g.lineWidth = 4;
    g.strokeRect(54, 400, 148, 76);

    g.beginPath();
    g.arc(128, 438, 28, 0, Math.PI * 2);
    g.fillStyle = b2Lit ? "#ff2a4b" : "#1c1f26";
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = b2Lit ? "#ff9fb0" : "#8b4b54";
    g.stroke();

    g.fillStyle = b2Lit ? "#ffffff" : "#d9828b";
    g.font = "bold 26px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("B2", 128, 439);
  });

const displayTex = (floor: string, blue: boolean) =>
  canvasTex(`edisp2_${floor}_${blue}`, 640, 256, (g) => {
    g.scale(2, 2);
    g.fillStyle = "#0b0d14";
    g.fillRect(0, 0, 320, 128);
    g.strokeStyle = "#5b6574";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 312, 120);

    const col = floor === "B2" ? "#ff3355" : blue ? "#64b5ff" : "#ffb733";
    g.fillStyle = col;
    g.shadowColor = col;
    g.shadowBlur = 18;
    g.font = "bold 76px Consolas, 'Courier New', monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(floor, 185, 68);

    // Down arrow
    g.beginPath();
    g.moveTo(52, 46);
    g.lineTo(94, 46);
    g.lineTo(73, 86);
    g.closePath();
    g.fill();
  });

const plaque704Tex = () =>
  canvasTex("plaque704", 256, 128, (g) => {
    g.fillStyle = "#d9b35a";
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#4d3812";
    g.lineWidth = 8;
    g.strokeRect(8, 8, 240, 112);
    g.fillStyle = "#2b1d07";
    g.font = "bold 76px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("704", 128, 68);
  });

const carpetTex = () =>
  canvasTex("hallcarpet", 256, 512, (g) => {
    g.fillStyle = "#7a3037";
    g.fillRect(0, 0, 256, 512);
    // cream border stripes
    g.fillStyle = "#d8c39e";
    g.fillRect(14, 0, 14, 512);
    g.fillRect(228, 0, 14, 512);
    // subtle diamond pattern
    g.strokeStyle = "rgba(255,230,190,0.22)";
    g.lineWidth = 4;
    for (let y = 0; y < 512; y += 64) {
      g.beginPath();
      g.moveTo(128, y + 6);
      g.lineTo(180, y + 32);
      g.lineTo(128, y + 58);
      g.lineTo(76, y + 32);
      g.closePath();
      g.stroke();
    }
  });

const keyTagTex = () =>
  canvasTex("keytag704", 160, 80, (g) => {
    g.fillStyle = "#e6be53";
    g.fillRect(0, 0, 160, 80);
    g.strokeStyle = "#6e4e10";
    g.lineWidth = 6;
    g.strokeRect(4, 4, 152, 72);
    g.fillStyle = "#2b1b05";
    g.font = "bold 46px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("704", 80, 44);
  });

const matTex = () =>
  canvasTex("mat704", 256, 128, (g) => {
    g.fillStyle = "#8c653d";
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#4d3419";
    g.lineWidth = 8;
    g.strokeRect(10, 10, 236, 108);
    g.fillStyle = "#2e1e0c";
    g.font = "bold 36px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("WELCOME", 128, 66);
  });

// ---------------------------------------------------------------- hero props
const Key704: React.FC<{ p?: V3; rot?: V3; s?: number }> = ({ p = [0, 0, 0], rot = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={rot} scale={[s, s, s]}>
    {/* Key ring */}
    <mesh position={[0, 0, 0]} material={metalMat("#e8c860", 0.35)}>
      <torusGeometry args={[0.024, 0.004, 8, 16]} />
    </mesh>
    {/* Brass key shaft + teeth */}
    <RB s={[0.012, 0.085, 0.006]} r={0.002} c="#e6c45c" p={[0, -0.055, 0]} />
    <RB s={[0.018, 0.01, 0.006]} r={0.002} c="#e6c45c" p={[0.01, -0.075, 0]} />
    <RB s={[0.016, 0.01, 0.006]} r={0.002} c="#e6c45c" p={[0.009, -0.09, 0]} />
    {/* Tag 704 facing camera */}
    <group position={[0.052, -0.015, 0]} rotation={[0, 0, -0.15]}>
      <RB s={[0.088, 0.046, 0.008]} r={0.004} c="#d9b35a" />
      <Plane w={0.082} h={0.042} m={basic("kt704", keyTagTex())} p={[0, 0, 0.005]} />
      <Plane w={0.082} h={0.042} m={basic("kt704b", keyTagTex())} p={[0, 0, -0.005]} rot={[0, Math.PI, 0]} />
    </group>
  </group>
);

/**
 * Detailed clay left hand — either with unmistakable white bandage (Real Lucas)
 * or completely bare (Copy Lucas) holding the brass 704 key.
 */
const HeroLeftHand: React.FC<{
  bandaged: boolean;
  holdingKey?: boolean;
  pointing?: boolean;
  p?: V3;
  rot?: V3;
  s?: number;
}> = ({ bandaged, holdingKey = false, pointing = false, p = [0, 0, 0], rot = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={rot} scale={[s, s, s]}>
    {/* Olive hoodie sleeve cuff */}
    <RB s={[0.105, 0.22, 0.095]} r={0.03} c={LUCAS.top} p={[0, -0.18, 0]} />
    {/* Wrist & Palm */}
    <RB s={[0.088, 0.095, 0.042]} r={0.018} c={LUCAS.skin} p={[0, 0, 0]} />
    {/* 4 fingers */}
    {[-0.03, -0.01, 0.01, 0.03].map((fx, i) => {
      const isIndex = i === 3;
      const len = pointing && isIndex ? 0.082 : pointing ? 0.042 : 0.068;
      const zOff = pointing && !isIndex ? 0.018 : 0;
      const xRot = pointing && !isIndex ? 0.85 : 0;
      return (
        <group key={i} position={[fx, 0.048, zOff]} rotation={[xRot, 0, 0]}>
          <RB s={[0.017, len, 0.018]} r={0.007} c={LUCAS.skin} p={[0, len * 0.45, 0]} />
        </group>
      );
    })}
    {/* Thumb */}
    <RB s={[0.02, 0.055, 0.02]} r={0.008} c={LUCAS.skin} p={[0.048, 0.006, 0.014]} rot={[0, 0, -0.55]} />

    {/* Unmistakable white adhesive bandage wrapped around back/palm & wrist */}
    {bandaged ? (
      <group>
        <RB s={[0.096, 0.042, 0.049]} r={0.008} c="#f8f9fc" p={[0, 0.008, 0]} />
        {/* Subtle gauze center pad */}
        <RB s={[0.044, 0.032, 0.052]} r={0.005} c="#ffe3e3" p={[0, 0.008, 0]} />
        {/* Tiny red hint on bandage */}
        <Ball r={0.008} c="#d9534f" p={[0.004, 0.008, 0.024]} s={[1.1, 0.8, 0.4]} />
        <Ball r={0.008} c="#d9534f" p={[0.004, 0.008, -0.024]} s={[1.1, 0.8, 0.4]} />
      </group>
    ) : null}

    {holdingKey ? <Key704 p={[0.045, 0.04, 0.035]} rot={[0.1, 0, -0.2]} s={1.15} /> : null}
  </group>
);

// ---------------------------------------------------------------- environment
const ElevatorAndHallway: React.FC<{
  doorOpen: number; // 0 closed .. 1 open
  blueMood: number; // 0 warm .. 1 eerie blue B2
  litBtn: "none" | "7" | "b2" | "close";
  floorLabel: string;
  door704Crack: number; // 0 closed .. 1 slightly ajar
  lightsOut: number; // 0 on .. 1 blackout
  shake: V3;
}> = ({ doorOpen, blueMood, litBtn, floorLabel, door704Crack, lightsOut, shake }) => {
  const wallColor = blueMood > 0.5 ? "#7a8da8" : "#d8ccb8";
  const floorColor = blueMood > 0.5 ? "#394454" : "#6c5d4c";
  const ceilCol = blueMood > 0.5 ? "#8fb8ff" : "#ffe6b3";
  const ceilEm = lightsOut > 0.5 ? "#000000" : ceilCol;
  const ceilInt = lightsOut > 0.5 ? 0 : 1.5;

  const slideOffset = doorOpen * 0.48;

  return (
    <group>
      {/* ---------------- ELEVATOR CABIN (z in [-1.0, 1.0]) ---------------- */}
      <group position={shake}>
        {/* Floor */}
        <RB s={[2.06, 0.08, 2.06]} r={0.01} c="#363c46" p={[0, -0.04, 0]} />
        {/* Ceiling + Glowing Light Panel */}
        <RB s={[2.06, 0.08, 2.06]} r={0.01} c="#535c68" p={[0, 2.48, 0]} />
        <mesh position={[0, 2.42, 0]} rotation={[Math.PI / 2, 0, 0]} material={clay(ceilCol, ceilEm, ceilInt, 0.3)}>
          <planeGeometry args={[1.3, 1.3]} />
        </mesh>

        {/* Back wall (z = -1.0) with wooden/warm panels & mirror strip */}
        <RB s={[2.06, 2.5, 0.08]} r={0.01} c="#7d5c42" p={[0, 1.22, -1.02]} />
        {/* Brushed handrail on back wall */}
        <RB s={[1.65, 0.05, 0.05]} r={0.02} m={metalMat("#cdd5df", 0.35)} p={[0, 0.96, -0.92]} />
        {/* Subtle mirror frame on back wall */}
        <RB s={[1.4, 1.05, 0.025]} r={0.02} m={metalMat("#9aa9bd", 0.2)} p={[0, 1.62, -0.97]} />

        {/* Left wall (x = -1.0) */}
        <RB s={[0.08, 2.5, 2.06]} r={0.01} c="#866448" p={[-1.02, 1.22, 0]} />
        <RB s={[0.05, 0.05, 1.5]} r={0.02} m={metalMat("#cdd5df", 0.35)} p={[-0.92, 0.96, 0]} />

        {/* Right wall (x = +1.0) + Button Panel */}
        <RB s={[0.08, 2.5, 2.06]} r={0.01} c="#866448" p={[1.02, 1.22, 0]} />
        <group position={[0.96, 1.22, 0.42]} rotation={[0, -Math.PI / 2, 0]}>
          <RB s={[0.26, 0.52, 0.024]} r={0.008} m={metalMat("#b6c0cc", 0.4)} />
          <Plane w={0.24} h={0.48} m={basic(`pnl_${litBtn}`, panelTex(litBtn))} p={[0, 0, 0.014]} />
        </group>

        {/* Front header above doors + Digital Floor Indicator */}
        <RB s={[2.06, 0.46, 0.12]} r={0.01} m={metalMat("#9da7b4", 0.45)} p={[0, 2.24, 0.98]} />
        <Plane
          w={0.44}
          h={0.18}
          m={basic(`dsp_${floorLabel}_${blueMood > 0.5}`, displayTex(floorLabel, blueMood > 0.5))}
          p={[0, 2.22, 0.91]}
          rot={[0, Math.PI, 0]}
        />
        {/* Also visible from outside hallway! */}
        <Plane
          w={0.44}
          h={0.18}
          m={basic(`dsp2_${floorLabel}_${blueMood > 0.5}`, displayTex(floorLabel, blueMood > 0.5))}
          p={[0, 2.22, 1.05]}
        />

        {/* Front side jambs */}
        <RB s={[0.26, 2.05, 0.12]} r={0.01} m={metalMat("#9aa4b2", 0.45)} p={[-0.9, 1.02, 0.98]} />
        <RB s={[0.26, 2.05, 0.12]} r={0.01} m={metalMat("#9aa4b2", 0.45)} p={[0.9, 1.02, 0.98]} />

        {/* Sliding Steel Doors */}
        <RB
          s={[0.78, 2.02, 0.06]}
          r={0.01}
          m={metalMat("#b4becb", 0.42)}
          p={[-0.39 - slideOffset, 1.01, 0.98]}
        />
        <RB
          s={[0.78, 2.02, 0.06]}
          r={0.01}
          m={metalMat("#b4becb", 0.42)}
          p={[0.39 + slideOffset, 1.01, 0.98]}
        />
      </group>

      {/* ---------------- APARTMENT HALLWAY (z in [1.05, 9.2]) ---------------- */}
      <group>
        {/* Floor */}
        <RB s={[3.1, 0.08, 8.4]} r={0.01} c={floorColor} p={[0, -0.04, 5.15]} />
        {/* Long patterned hallway carpet */}
        <Plane
          w={1.45}
          h={7.6}
          m={std("carpet", carpetTex(), { roughness: 0.95 })}
          p={[0, 0.005, 5.15]}
          rot={[-Math.PI / 2, 0, 0]}
        />
        {/* Ceiling */}
        <RB s={[3.1, 0.08, 8.4]} r={0.01} c={blueMood > 0.5 ? "#506078" : "#c7baa4"} p={[0, 2.66, 5.15]} />

        {/* Ceiling light fixtures along hallway */}
        {[2.4, 5.2, 7.8].map((lz) => (
          <group key={lz} position={[0, 2.6, lz]}>
            <RB s={[0.7, 0.04, 0.24]} r={0.01} c="#454c57" />
            <mesh position={[0, -0.025, 0]} rotation={[Math.PI / 2, 0, 0]} material={clay(ceilCol, ceilEm, ceilInt, 0.3)}>
              <planeGeometry args={[0.62, 0.18]} />
            </mesh>
          </group>
        ))}

        {/* Left hallway wall (x = -1.48) */}
        <RB s={[0.1, 2.7, 8.4]} r={0.01} c={wallColor} p={[-1.48, 1.32, 5.15]} />
        {/* Wainscoting stripe */}
        <RB s={[0.12, 0.9, 8.4]} r={0.01} c={blueMood > 0.5 ? "#4a5970" : "#9c876e"} p={[-1.47, 0.45, 5.15]} />

        {/* Right hallway wall (x = +1.48) with recess around Door 704 (z = 5.4) */}
        <RB s={[0.1, 2.7, 3.85]} r={0.01} c={wallColor} p={[1.48, 1.32, 2.95]} />
        <RB s={[0.1, 2.7, 3.35]} r={0.01} c={wallColor} p={[1.48, 1.32, 7.55]} />
        <RB s={[0.1, 0.65, 1.1]} r={0.01} c={wallColor} p={[1.48, 2.35, 5.4]} />
        {/* Dark apartment interior behind Door 704 */}
        <RB s={[1.4, 2.6, 1.8]} r={0.01} c="#0a0c12" p={[2.18, 1.3, 5.4]} />

        {/* Back closing wall behind hallway (z = 9.25) so NO camera sees empty void! */}
        <RB s={[3.1, 2.7, 0.12]} r={0.01} c={wallColor} p={[0, 1.32, 9.25]} />
        {/* Front elevator surround walls (z = 1.04) */}
        <RB s={[0.6, 2.7, 0.1]} r={0.01} c={wallColor} p={[-1.25, 1.32, 1.04]} />
        <RB s={[0.6, 2.7, 0.1]} r={0.01} c={wallColor} p={[1.25, 1.32, 1.04]} />

        {/* Apartment 704 Door Frame + Hinged Door + Gold Plaque + Welcome Mat */}
        <group position={[1.44, 0, 5.4]}>
          {/* Frame */}
          <RB s={[0.14, 2.08, 0.08]} r={0.01} c="#4a311f" p={[0, 1.04, -0.49]} />
          <RB s={[0.14, 2.08, 0.08]} r={0.01} c="#4a311f" p={[0, 1.04, 0.49]} />
          <RB s={[0.14, 0.08, 1.06]} r={0.01} c="#4a311f" p={[0, 2.06, 0]} />
          {/* Hinged door leaf (pivots inward around z = -0.44) */}
          <group position={[0.02, 0, -0.44]} rotation={[0, -door704Crack * 0.28, 0]}>
            <RB s={[0.07, 2.02, 0.88]} r={0.01} c="#6e4429" p={[0, 1.01, 0.44]} />
            {/* Door inset panels */}
            <RB s={[0.08, 0.72, 0.58]} r={0.01} c="#5a361f" p={[-0.005, 1.44, 0.44]} />
            <RB s={[0.08, 0.68, 0.58]} r={0.01} c="#5a361f" p={[-0.005, 0.54, 0.44]} />
            {/* Gold Plaque 704 */}
            <Plane
              w={0.22}
              h={0.11}
              m={basic("p704", plaque704Tex())}
              p={[-0.058, 1.62, 0.44]}
              rot={[0, -Math.PI / 2, 0]}
            />
            {/* Brass Doorknob */}
            <Ball r={0.042} m={metalMat("#e8c35a", 0.3)} p={[-0.07, 0.98, 0.76]} />
          </group>
          {/* Welcome Mat */}
          <Plane
            w={0.75}
            h={0.42}
            m={std("mat", matTex(), { roughness: 1 })}
            p={[-0.36, 0.008, 0]}
            rot={[-Math.PI / 2, 0, -Math.PI / 2]}
          />
        </group>

        {/* Opposite hallway door (703) for realism */}
        <group position={[-1.42, 0, 5.4]}>
          <RB s={[0.08, 2.04, 0.9]} r={0.01} c="#5d3b25" p={[0, 1.02, 0]} />
          <Ball r={0.036} m={metalMat("#d4b155", 0.35)} p={[0.06, 0.98, -0.32]} />
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- camera rigs
function getShotCam(shot: ElevatorShot, p: number): Cam {
  const ease = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "ext-panel":
      return lerpCam([v(0.24, 1.24, 0.44), v(0.96, 1.13, 0.42), 44], [v(0.42, 1.12, 0.42), v(0.96, 1.06, 0.42), 38], ease);
    case "hall-rule":
      return lerpCam([v(0, 1.42, 4.4), v(0, 1.32, 1.0), 54], [v(0, 1.38, 3.6), v(0, 1.28, 1.0), 50], ease);
    case "lucas-enter":
      // Clean 3/4 view from hallway showing Lucas walking into the warm elevator
      return lerpCam([v(0.32, 1.48, 3.1), v(0, 1.3, 0.55), 54], [v(0.24, 1.46, 2.5), v(0, 1.32, 0.1), 52], ease);
    case "bandage-hand":
      return lerpCam([v(0.04, 1.35, 0.62), v(0.94, 1.32, 0.44), 48], [v(0.14, 1.34, 0.54), v(0.94, 1.33, 0.43), 42], ease);
    case "lights-blue":
      return lerpCam([v(0.16, 1.62, 0.88), v(-0.08, 1.56, -0.18), 58], [v(0.08, 1.6, 0.78), v(-0.08, 1.56, -0.18), 54], ease);
    case "panel-switch":
      return lerpCam([v(0.32, 1.2, 0.44), v(0.96, 1.15, 0.42), 44], [v(0.38, 1.08, 0.42), v(0.96, 1.05, 0.42), 38], ease);
    case "elevator-drop":
      return lerpCam([v(0.62, 1.02, 0.82), v(-0.1, 1.52, -0.22), 66], [v(0.56, 1.08, 0.76), v(-0.1, 1.5, -0.22), 62], ease);
    case "display-count":
      return lerpCam([v(0, 2.16, -0.34), v(0, 2.22, 0.92), 48], [v(0, 2.18, -0.18), v(0, 2.22, 0.92), 44], ease);
    case "doors-open-b2":
      // Over Lucas's right shoulder so Copy Lucas's smiling face is 100% unobstructed
      return lerpCam([v(0.42, 1.56, -0.78), v(0.02, 1.42, 2.68), 54], [v(0.36, 1.54, -0.58), v(0.02, 1.42, 2.68), 50], ease);
    case "same-hall-b2":
    case "same-hall-warm":
      return lerpCam([v(-0.12, 1.46, 1.45), v(0.42, 1.26, 5.4), 62], [v(-0.08, 1.44, 2.0), v(0.46, 1.26, 5.5), 60], ease);
    case "copy-standing":
      return lerpCam([v(0, 1.5, 0.25), v(0.02, 1.46, 2.68), 56], [v(0, 1.5, 0.72), v(0.02, 1.46, 2.68), 52], ease);
    case "copy-key":
      // Tight hero close-up directly on the brass 704 key held by Copy Lucas
      return lerpCam([v(0.26, 1.22, 1.62), v(0.22, 1.14, 2.34), 42], [v(0.23, 1.18, 1.82), v(0.22, 1.14, 2.34), 36], ease);
    case "copy-wave":
      return lerpCam([v(-0.22, 1.54, 0.68), v(0.04, 1.46, 2.65), 56], [v(-0.18, 1.52, 0.9), v(0.08, 1.46, 2.65), 52], ease);
    case "hand-reveal":
      return lerpCam([v(-0.06, 1.32, 1.52), v(0.18, 1.32, 2.46), 44], [v(-0.02, 1.32, 1.68), v(0.18, 1.32, 2.46), 38], ease);
    case "mash-close":
      return lerpCam([v(0.14, 1.26, 0.62), v(0.92, 1.18, 0.42), 46], [v(0.2, 1.24, 0.56), v(0.94, 1.18, 0.42), 40], ease);
    case "run-704":
      return lerpCam([v(-0.2, 1.48, 1.75), v(0.35, 1.28, 5.4), 58], [v(-0.05, 1.44, 3.55), v(0.68, 1.26, 5.4), 56], ease);
    case "door-704-end":
      return lerpCam([v(-0.1, 1.34, 4.92), v(1.38, 1.26, 5.52), 54], [v(0.14, 1.28, 5.02), v(1.38, 1.22, 5.56), 48], ease);
  }
}

export const ElevatorScene3D: React.FC<{
  shot: ElevatorShot;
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

  const fLucas = (faces?.lucas as Face) ?? "neutral";
  const fCopy = (faces?.copy as Face) ?? "happy";
  const talking = talkAmp(talk, "lucas", t);

  // Mood: warm floor vs eerie cold blue B2
  const isBlueScene = [
    "panel-switch",
    "elevator-drop",
    "display-count",
    "doors-open-b2",
    "same-hall-b2",
    "copy-standing",
    "copy-key",
    "copy-wave",
    "hand-reveal",
    "mash-close",
  ].includes(shot);

  let blueMood = isBlueScene ? 1 : 0;
  if (shot === "lights-blue") {
    const flipAt = b(0, 0.9);
    const flicker =
      t > flipAt - 0.25 && t < flipAt + 0.15 ? (Math.sin(t * 65) > 0 ? 1 : 0) : t >= flipAt ? 1 : 0;
    blueMood = flicker;
  }

  // Lights out in final cliffhanger
  const lightsOut = shot === "door-704-end" ? (t >= b(1, 99) ? 1 : 0) : 0;

  // Elevator door animation
  let doorOpen = 0;
  if (shot === "lucas-enter") doorOpen = 1 - ramp(b(0, 1.2), 0.7);
  else if (shot === "doors-open-b2") doorOpen = ramp(b(0, 0.2), 0.9);
  else if (["same-hall-b2", "copy-standing", "copy-key", "copy-wave", "hand-reveal", "same-hall-warm"].includes(shot))
    doorOpen = 1;
  else if (shot === "mash-close") doorOpen = 1 - ramp(b(0, 0.55), 0.55);

  // Button panel lit state
  let litBtn: "none" | "7" | "b2" | "close" = "none";
  if (shot === "ext-panel" || shot === "hall-rule") litBtn = "b2";
  else if (shot === "bandage-hand") litBtn = t >= b(0, 0.6) ? "7" : "none";
  else if (shot === "lights-blue") litBtn = "7";
  else if (shot === "panel-switch") litBtn = t >= b(0, 0.65) ? "b2" : "7";
  else if (["elevator-drop", "display-count", "doors-open-b2", "same-hall-b2", "copy-standing", "copy-key", "copy-wave", "hand-reveal"].includes(shot))
    litBtn = "b2";
  else if (shot === "mash-close") litBtn = "close";

  // Floor LED display countdown
  let floorLabel = "7";
  if (shot === "ext-panel" || shot === "hall-rule") floorLabel = "B2";
  else if (shot === "display-count") {
    if (t < b(0, 0.5)) floorLabel = "7";
    else if (t < b(1, 1.05)) floorLabel = "4";
    else if (t < b(2, 1.55)) floorLabel = "1";
    else if (t < b(3, 2.2)) floorLabel = "B1";
    else floorLabel = "B2";
  } else if (isBlueScene && shot !== "panel-switch") {
    floorLabel = "B2";
  }

  // Cabin shake during elevator drop
  const shakeAmt = shot === "elevator-drop" ? 0.022 : shot === "mash-close" && t > b(0, 0.55) ? 0.01 : 0;
  const shake: V3 = [
    Math.sin(t * 58) * shakeAmt,
    Math.cos(t * 73) * shakeAmt * 1.4,
    0,
  ];

  // Door 704 slightly ajar on final shot
  const door704Crack = shot === "door-704-end" ? 0.35 + 0.15 * ramp(b(0, 1.0), 0.35) : 0;

  const cam = getShotCam(shot, p);
  const actors: React.ReactNode[] = [];

  // Lucas walking into elevator
  if (shot === "lucas-enter") {
    const zPos = interpolate(p, [0, 0.72], [2.1, -0.05], { ...clamp, easing: Easing.out(Easing.cubic) });
    const walking = p < 0.72 ? 1 : 0;
    actors.push(
      <group key="le" position={[0, 0, zPos]} rotation={[0, Math.PI, 0]}>
        <Person cfg={LUCAS} t={t} face={fLucas} walk={walking} talk={talking} />
        <pointLight position={[0, 1.7, 0.7]} color="#ffe2b5" intensity={2.0} distance={3.5} />
      </group>,
    );
  }

  // Hero close-up: Lucas's BANDAGED left hand pressing button 7
  if (shot === "bandage-hand") {
    const press = ramp(b(0, 0.55) - 0.3, 0.32);
    const xPos = interpolate(press, [0, 1], [0.68, 0.87]);
    actors.push(
      <group key="bh">
        <HeroLeftHand
          bandaged
          pointing
          p={[xPos, 1.32, 0.45]}
          rot={[0, Math.PI / 2, -0.95]}
          s={1.15}
        />
        <pointLight position={[0.45, 1.45, 0.65]} color="#ffe6c0" intensity={1.15} distance={2.2} />
      </group>,
    );
  }

  // Lucas inside cabin reacting to blue flicker / drop / doors opening
  if (["lights-blue", "elevator-drop", "doors-open-b2"].includes(shot)) {
    const armR: ArmPose =
      shot === "elevator-drop"
        ? { sx: -1.1, sz: 0.35, ex: -0.6 }
        : { sx: -0.15, sz: 0.12, ex: -0.25 };
    const armL: ArmPose =
      shot === "elevator-drop"
        ? { sx: -1.15, sz: 0.35, ex: -0.55 }
        : { sx: -0.35, sz: 0.14, ex: -0.7 };
    const rotY = shot === "doors-open-b2" ? 0 : 0.12;
    actors.push(
      <group key="lc" position={[-0.08 + shake[0], shake[1], -0.18]} rotation={[0, rotY, 0]}>
        <Person
          cfg={LUCAS}
          t={t}
          face={fLucas}
          armL={armL}
          armR={armR}
          headPitch={shot === "lights-blue" ? -0.18 * ramp(0.2, 0.5) : 0}
          talk={talking}
        />
        {/* Visible white bandage cue on left hand even in medium shots */}
        <RB s={[0.055, 0.032, 0.055]} r={0.008} c="#ffffff" p={[-0.26, 0.98, 0.12]} />
        <pointLight
          position={[0.25, 1.65, 0.72]}
          color={blueMood > 0.5 ? "#94c4ff" : "#ffe2b0"}
          intensity={2.4}
          distance={3.0}
        />
      </group>,
    );
  }

  // Copy Lucas standing outside in B2 hallway (identical hoodie, creepy smile, BARE left hand + key 704)
  if (["doors-open-b2", "copy-standing", "copy-key", "copy-wave", "hand-reveal", "mash-close"].includes(shot)) {
    const waveK =
      shot === "copy-wave"
        ? ramp(b(0, 0.25), 0.45)
        : shot === "hand-reveal"
          ? 1
          : 0;
    const stepForward = shot === "mash-close" ? ramp(b(0, 0.1), 0.9) * 0.95 : 0;
    const copyArmL: ArmPose =
      waveK > 0
        ? { sx: -0.95 - waveK * 0.55, sz: 0.22 + Math.sin(t * 7) * 0.08 * waveK, ex: -0.85 }
        : { sx: -0.55, sz: 0.15, ex: -0.8 };

    actors.push(
      <group key="cp" position={[0.04, 0, 2.68 - stepForward]} rotation={[0, Math.PI, 0]}>
        <Person
          cfg={LUCAS}
          t={t}
          face={fCopy}
          walk={shot === "mash-close" ? 1 : 0}
          armL={copyArmL}
          armR={{ sx: -0.7, sz: 0.12, ex: -0.9 }}
          headYaw={shot === "copy-standing" ? Math.sin(t * 1.2) * 0.06 : 0}
        />
        {/* Brass 704 key held cleanly in view */}
        {shot === "copy-standing" || shot === "copy-key" ? (
          <Key704 p={[-0.18, 1.14, 0.34]} rot={[0.1, Math.PI, 0.1]} s={1.4} />
        ) : null}
        <pointLight position={[0.15, 1.68, 0.85]} color="#a6ccff" intensity={2.6} distance={3.5} />
      </group>,
    );
  }

  // Signature reveal close-up: Copy Lucas's completely BARE left hand + 704 key!
  if (shot === "hand-reveal") {
    actors.push(
      <group key="hr">
        <HeroLeftHand
          bandaged={false}
          holdingKey
          p={[0.24, 1.32, 2.46]}
          rot={[0.08, Math.PI + 0.15, Math.sin(t * 5) * 0.09]}
          s={1.25}
        />
        <pointLight position={[0.05, 1.48, 1.98]} color="#b8d4ff" intensity={1.2} distance={2.2} />
      </group>,
    );
  }

  // Lucas slamming close-door button with his bandaged left hand
  if (shot === "mash-close") {
    const mash = Math.abs(Math.sin(t * 22)) * 0.07;
    actors.push(
      <group key="mc">
        <HeroLeftHand
          bandaged
          pointing
          p={[0.85 - mash, 1.11, 0.38]}
          rot={[0, Math.PI / 2, -0.95]}
          s={1.15}
        />
        <pointLight position={[0.45, 1.35, 0.62]} color="#9ec6ff" intensity={2.4} distance={2.2} />
      </group>,
    );
  }

  // Lucas running down warm Floor 7 hallway to apartment 704
  if (shot === "run-704") {
    const rz = interpolate(p, [0, 1], [2.4, 4.95], { ...clamp, easing: Easing.out(Easing.quad) });
    actors.push(
      <group key="r7" position={[0.12, 0, rz]} rotation={[0.08, 0.14, 0]}>
        <Person cfg={LUCAS} t={t * 1.7} face="surprised" walk={1} />
        <pointLight position={[0, 1.7, -0.7]} color="#ffe0ad" intensity={2.2} distance={3.8} />
      </group>,
    );
  }

  // Final shot: Lucas's bandaged hand freezing inches from door 704's doorknob
  if (shot === "door-704-end") {
    const reach = ramp(0.05, 0.75);
    const hx = interpolate(reach, [0, 1], [0.88, 1.18]);
    const tremor = t > b(0, 1.0) ? Math.sin(t * 55) * 0.008 : 0;
    actors.push(
      <group key="d7">
        <HeroLeftHand
          bandaged
          p={[hx, 1.04 + tremor, 5.72]}
          rot={[0, Math.PI / 2, -1.1]}
          s={1.25}
        />
        {/* Warm hallway key light on door 704 & plaque — dies when blackout hits! */}
        <pointLight
          position={[0.55, 1.55, 5.25]}
          color="#ffdda3"
          intensity={2.8 * (1 - lightsOut * 0.92)}
          distance={3.6}
        />
        {/* Eerie faint blue glow from inside the cracked door 704 */}
        <pointLight
          position={[1.7, 1.15, 5.5]}
          color="#5c9bff"
          intensity={lightsOut > 0.5 ? 1.4 : 0.8}
          distance={2.0}
        />
      </group>,
    );
  }

  // Dedicated panel/display lights so close-ups are razor crisp
  const extraLights: React.ReactNode[] = [];
  if (shot === "ext-panel" || shot === "panel-switch") {
    extraLights.push(
      <pointLight key="pl" position={[0.45, 1.22, 0.45]} color={blueMood > 0.5 ? "#9fc4ff" : "#ffe8c2"} intensity={2.4} distance={2.0} />,
    );
  }
  if (shot === "display-count") {
    extraLights.push(<pointLight key="dl" position={[0, 2.05, 0.45]} color="#8db8ff" intensity={1.8} distance={2.2} />);
  }
  if (shot === "hall-rule" || shot === "same-hall-b2" || shot === "same-hall-warm") {
    const hallCol = blueMood > 0.5 ? "#8ab8ff" : "#ffdb9e";
    extraLights.push(
      <pointLight key="hl1" position={[0, 2.25, 2.5]} color={hallCol} intensity={2.2} distance={6.0} />,
      <pointLight key="hl2" position={[0, 2.25, 5.4]} color={hallCol} intensity={2.4} distance={6.5} />,
    );
  }

  const bgCol = lightsOut > 0.5 ? "#040509" : blueMood > 0.5 ? "#0b1424" : "#261e16";
  const ambCol = blueMood > 0.5 ? "#7aa4eb" : "#ffdfba";
  const hemiTop = blueMood > 0.5 ? "#9bc2ff" : "#fff0d6";
  const hemiBot = blueMood > 0.5 ? "#1b263b" : "#403125";
  const dimFactor = 1 - lightsOut * 0.88;

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: bgCol }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={(blueMood > 0.5 ? 0.58 : 0.72) * dimFactor} color={ambCol} />
      <hemisphereLight args={[hemiTop, hemiBot, (blueMood > 0.5 ? 0.68 : 0.88) * dimFactor]} />
      <pointLight
        position={[0, 2.18, 0.1]}
        color={blueMood > 0.5 ? "#7fb2ff" : "#ffe1ad"}
        intensity={2.2 * dimFactor}
        distance={4.5}
      />
      <fog attach="fog" args={blueMood > 0.5 ? ["#0b1424", 7, 18] : ["#2e2318", 8, 22]} />
      <ElevatorAndHallway
        doorOpen={doorOpen}
        blueMood={blueMood}
        litBtn={litBtn}
        floorLabel={floorLabel}
        door704Crack={door704Crack}
        lightsOut={lightsOut}
        shake={shake}
      />
      {extraLights}
      {actors}
    </ThreeCanvas>
  );
};
