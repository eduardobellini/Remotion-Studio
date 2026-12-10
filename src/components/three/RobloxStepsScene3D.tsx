import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Plane, basic } from "./CidaScene3D";

/**
 * "One Million Steps" — Authentic Cinematic Roblox R6 3D Engine.
 * Replicates viral "In This World" Roblox Reels aesthetics:
 *  - Classic Roblox R6 blocky avatars (cylindrical beveled head, blocky torso/limbs, hairline seams)
 *  - Procedural Roblox studs texture on baseplates, sidewalks, crosswalk & roofs
 *  - Glowing emissive NEON CHEST STEP COUNTERS (1,000,000 -> 3 -> 2 -> 1 -> 0)
 *  - Frozen stone-grey Roblox citizens stuck mid-stride at 0
 *  - Golden glowing footprint trail & rainy search flashback
 */

export type RobloxStepsShot =
  | "rs-hook-chest"
  | "rs-born-million"
  | "rs-frozen-street"
  | "rs-frozen-close"
  | "rs-flashback-run"
  | "rs-leo-regret"
  | "rs-grandma-porch"
  | "rs-grandma-counter"
  | "rs-grandma-call"
  | "rs-grandma-freeze"
  | "rs-leo-question"
  | "rs-footprints-twist"
  | "rs-flashback-rain"
  | "rs-leo-steps"
  | "rs-final-hug";

export type RobloxFace = "happy" | "worried" | "shocked" | "crying" | "gentle" | "frozen" | "smile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const plasticCache = new Map<string, THREE.MeshStandardMaterial>();
function plastic(color: string, emissive = "#000000", emInt = 0, rough = 0.34): THREE.MeshStandardMaterial {
  const k = `${color}_${emissive}_${emInt.toFixed(2)}_${rough.toFixed(2)}`;
  let m = plasticCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      metalness: 0.05,
      emissive,
      emissiveIntensity: emInt,
    });
    plasticCache.set(k, m);
  }
  return m;
}

// ---------------------------------------------------------------- Procedural Roblox Studs Texture
function studsMat(baseHex: string, repeatX = 8, repeatY = 8, darkStud = false): THREE.MeshStandardMaterial {
  const key = `studs_mat_${baseHex}_${repeatX}_${repeatY}_${darkStud}`;
  let m = plasticCache.get(key);
  if (m) return m;

  const tex = canvasTex(`studs_${baseHex}_${darkStud}`, 256, 256, (g) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 256);

    // Subtle tile seam
    g.strokeStyle = darkStud ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.14)";
    g.lineWidth = 2;
    g.strokeRect(1, 1, 254, 254);

    // 4x4 classic Roblox circular studs
    const step = 64;
    for (let ix = 0; ix < 4; ix++) {
      for (let iy = 0; iy < 4; iy++) {
        const cx = ix * step + step / 2;
        const cy = iy * step + step / 2;
        // Drop shadow
        g.fillStyle = "rgba(0,0,0,0.26)";
        g.beginPath();
        g.arc(cx + 3, cy + 4, 17, 0, Math.PI * 2);
        g.fill();
        // Stud body
        g.fillStyle = baseHex;
        g.beginPath();
        g.arc(cx, cy, 16, 0, Math.PI * 2);
        g.fill();
        // Top-left bevel highlight
        g.strokeStyle = "rgba(255,255,255,0.28)";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(cx, cy, 14.5, Math.PI * 0.85, Math.PI * 1.85);
        g.stroke();
        // Bottom-right rim shadow
        g.strokeStyle = "rgba(0,0,0,0.24)";
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(cx, cy, 14.5, -Math.PI * 0.15, Math.PI * 0.85);
        g.stroke();
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;

  m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.04 });
  plasticCache.set(key, m);
  return m;
}

// ---------------------------------------------------------------- Classic Roblox Face Decal (Transparent, wraps onto curved head!)
function robloxFaceTex(face: RobloxFace, talk = 0, glasses = false): THREE.Texture {
  const talkBin = Math.round(talk * 3);
  return canvasTex(`rface_tr_${face}_${talkBin}_${glasses}`, 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);

    const ink = face === "frozen" ? "#3b4757" : "#141720";
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.lineCap = "round";
    g.lineJoin = "round";

    // Eyes
    if (face === "frozen") {
      // Closed peaceful/frozen eyes
      g.lineWidth = 14;
      g.beginPath();
      g.arc(178, 232, 34, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
      g.beginPath();
      g.arc(334, 232, 34, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    } else if (face === "gentle") {
      // Warm happy curved grandma eyes with shine
      g.beginPath();
      g.ellipse(180, 224, 22, 30, 0, 0, Math.PI * 2);
      g.ellipse(332, 224, 22, 30, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(187, 212, 8, 0, Math.PI * 2);
      g.arc(339, 212, 8, 0, Math.PI * 2);
      g.fill();
    } else {
      // Iconic Roblox vertical oval eyes
      const eyeH = face === "shocked" ? 42 : 34;
      const eyeW = face === "shocked" ? 26 : 21;
      g.beginPath();
      g.ellipse(182, 224, eyeW, eyeH, 0, 0, Math.PI * 2);
      g.ellipse(330, 224, eyeW, eyeH, 0, 0, Math.PI * 2);
      g.fill();

      // Gloss highlight
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(189, 210, 8, 0, Math.PI * 2);
      g.arc(337, 210, 8, 0, Math.PI * 2);
      g.fill();
    }

    // Eyebrows
    g.strokeStyle = ink;
    g.lineWidth = 13;
    if (face === "worried" || face === "crying") {
      g.beginPath();
      g.moveTo(140, 178);
      g.lineTo(212, 154);
      g.moveTo(372, 178);
      g.lineTo(300, 154);
      g.stroke();
    } else if (face === "shocked") {
      g.beginPath();
      g.arc(182, 174, 34, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
      g.beginPath();
      g.arc(330, 174, 34, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    }

    // Crying glossy tears
    if (face === "crying") {
      g.fillStyle = "rgba(110, 212, 255, 0.9)";
      g.beginPath();
      g.ellipse(164, 276, 11, 22, 0.15, 0, Math.PI * 2);
      g.ellipse(348, 276, 11, 22, -0.15, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(158, 316, 7, 13, 0.1, 0, Math.PI * 2);
      g.ellipse(354, 316, 7, 13, -0.1, 0, Math.PI * 2);
      g.fill();
    }

    // Round glasses (Grandma Rose)
    if (glasses) {
      g.strokeStyle = face === "frozen" ? "#5a687a" : "#d4a446";
      g.lineWidth = 10;
      g.beginPath();
      g.arc(180, 224, 52, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(332, 224, 52, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(232, 224);
      g.lineTo(280, 224);
      g.stroke();
    }

    // Mouth
    g.strokeStyle = ink;
    g.fillStyle = ink;
    g.lineWidth = 15;
    if (talkBin > 0 && face !== "frozen") {
      const mh = 14 + talkBin * 8;
      g.beginPath();
      g.ellipse(256, 332, 34, mh, 0, 0, Math.PI * 2);
      g.fill();
    } else if (face === "happy" || face === "gentle" || face === "smile" || face === "frozen") {
      g.beginPath();
      g.arc(256, 298, 56, 0.18 * Math.PI, 0.82 * Math.PI);
      g.stroke();
    } else if (face === "shocked") {
      g.beginPath();
      g.ellipse(256, 336, 28, 36, 0, 0, Math.PI * 2);
      g.fill();
    } else if (face === "worried" || face === "crying") {
      g.beginPath();
      g.arc(256, 366, 46, 1.18 * Math.PI, 1.82 * Math.PI);
      g.stroke();
    }
  });
}

// ---------------------------------------------------------------- Glowing Neon Chest Step Counter
function counterTex(label: string, tone: "cyan" | "red" | "amber" | "gold" | "dead"): THREE.Texture {
  return canvasTex(`cnt_${label}_${tone}`, 512, 256, (g) => {
    // Dark glossy chest display housing
    g.fillStyle = tone === "dead" ? "#161d28" : "#070b14";
    g.fillRect(0, 0, 512, 256);

    const palette = {
      cyan: { main: "#46f3ff", glow: "#00d4ff", border: "#269fb5" },
      red: { main: "#ff3d5c", glow: "#ff163d", border: "#b8223c" },
      amber: { main: "#ffc845", glow: "#ff9d00", border: "#b87c18" },
      gold: { main: "#ffe388", glow: "#ffb938", border: "#c79634" },
      dead: { main: "#687b92", glow: "#3b4c61", border: "#3c4a5e" },
    }[tone];

    g.strokeStyle = palette.border;
    g.lineWidth = 14;
    g.strokeRect(10, 10, 492, 236);

    // Top tiny "STEPS" micro-header
    g.fillStyle = palette.main;
    g.globalAlpha = tone === "dead" ? 0.55 : 0.88;
    g.font = "900 32px 'Segoe UI', Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("STEPS LEFT", 256, 52);

    // Big crisp glowing digits
    g.globalAlpha = 1;
    g.fillStyle = palette.main;
    g.shadowColor = palette.glow;
    g.shadowBlur = tone === "dead" ? 6 : 28;
    const fontSize = label.length >= 7 ? 74 : label.length >= 4 ? 98 : 138;
    g.font = `900 ${fontSize}px Consolas, 'Courier New', monospace`;
    g.fillText(label, 256, 156);
    if (tone !== "dead") {
      // Double pass for electric neon pop
      g.shadowBlur = 10;
      g.fillText(label, 256, 156);
    }
  });
}

// ---------------------------------------------------------------- Classic Roblox R6 Avatar
interface RobloxAvatarProps {
  position: V3;
  rotation?: V3;
  scale?: number;
  skin: string;
  torso: string;
  pants: string;
  hair: string;
  hairStyle: "leo" | "bun" | "cap" | "short";
  glasses?: boolean;
  backpack?: boolean;
  face: RobloxFace;
  steps: string;
  counterTone: "cyan" | "red" | "amber" | "gold" | "dead";
  frozen?: boolean;
  walkPhase?: number; // continuous phase for walk cycle
  walkAmp?: number; // 0 = standing still, 0.7 = walking, 1.25 = running
  armLRot?: V3;
  armRRot?: V3;
  headRot?: V3;
  talk?: number;
  t?: number;
}

const RobloxAvatar: React.FC<RobloxAvatarProps> = ({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  skin,
  torso,
  pants,
  hair,
  hairStyle,
  glasses = false,
  backpack = false,
  face,
  steps,
  counterTone,
  frozen = false,
  walkPhase = 0,
  walkAmp = 0,
  armLRot,
  armRRot,
  headRot = [0, 0, 0],
  talk = 0,
  t = 0,
}) => {
  const effSkin = frozen ? "#9aa8ba" : skin;
  const effTorso = frozen ? "#667488" : torso;
  const effPants = frozen ? "#4f5b6d" : pants;
  const effHair = frozen ? "#5b6778" : hair;
  const effFace: RobloxFace = frozen ? "frozen" : face;

  const swing = Math.sin(walkPhase) * walkAmp;
  const bob = frozen ? 0 : Math.abs(Math.sin(walkPhase)) * walkAmp * 0.045 + Math.sin(t * 2.4) * 0.006;

  const lArm: V3 = armLRot ?? [swing * 0.78, 0, 0.06];
  const rArm: V3 = armRRot ?? [-swing * 0.78, 0, -0.06];
  const lLeg: V3 = [-swing * 0.82, 0, 0];
  const rLeg: V3 = [swing * 0.82, 0, 0];

  const glowCol =
    counterTone === "red"
      ? "#ff3054"
      : counterTone === "amber"
        ? "#ffb732"
        : counterTone === "gold"
          ? "#ffd76e"
          : counterTone === "cyan"
            ? "#34e8ff"
            : "#5c7089";

  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {/* Left Leg (pivoted at hip y=0.72) */}
      <group position={[-0.148, 0.72, 0]} rotation={lLeg}>
        <RB s={[0.275, 0.72, 0.28]} r={0.028} m={plastic(effPants)} p={[0, -0.36, 0]} />
      </group>
      {/* Right Leg */}
      <group position={[0.148, 0.72, 0]} rotation={rLeg}>
        <RB s={[0.275, 0.72, 0.28]} r={0.028} m={plastic(effPants)} p={[0, -0.36, 0]} />
      </group>

      {/* Upper body (slight walk bob) */}
      <group position={[0, bob, 0]}>
        {/* Classic Roblox R6 Blocky Torso */}
        <RB s={[0.58, 0.72, 0.3]} r={0.032} m={plastic(effTorso)} p={[0, 1.08, 0]} />

        {/* Glowing Neon Chest Step Counter! */}
        <group position={[0, 1.12, 0.156]}>
          <RB s={[0.42, 0.22, 0.022]} r={0.01} m={plastic("#101520")} />
          <Plane
            w={0.39}
            h={0.195}
            m={basic(`cnt_${steps}_${counterTone}`, counterTex(steps, counterTone))}
            p={[0, 0, 0.014]}
          />
        </group>

        {/* Subtle chest glow light (balanced so clothes keep their true colors) */}
        {counterTone !== "dead" ? (
          <pointLight
            position={[0, 1.12, 0.42]}
            color={glowCol}
            intensity={counterTone === "gold" ? 0.65 : counterTone === "cyan" ? 0.36 : 0.48}
            distance={1.5}
          />
        ) : null}

        {/* Optional blocky Roblox Backpack */}
        {backpack ? (
          <group position={[0, 1.08, -0.22]}>
            <RB s={[0.42, 0.48, 0.18]} r={0.04} m={plastic(frozen ? "#546072" : "#d94141")} />
            <RB s={[0.32, 0.2, 0.06]} r={0.02} m={plastic(frozen ? "#67758a" : "#f05a5a")} p={[0, -0.09, -0.09]} />
          </group>
        ) : null}

        {/* Left Arm (pivoted at shoulder y=1.38) */}
        <group position={[-0.425, 1.38, 0]} rotation={lArm}>
          <RB s={[0.25, 0.7, 0.26]} r={0.03} m={plastic(effTorso)} p={[0, -0.31, 0]} />
          {/* Blocky Roblox hand cuff */}
          <RB s={[0.252, 0.16, 0.262]} r={0.026} m={plastic(effSkin)} p={[0, -0.6, 0]} />
        </group>

        {/* Right Arm */}
        <group position={[0.425, 1.38, 0]} rotation={rArm}>
          <RB s={[0.25, 0.7, 0.26]} r={0.03} m={plastic(effTorso)} p={[0, -0.31, 0]} />
          <RB s={[0.252, 0.16, 0.262]} r={0.026} m={plastic(effSkin)} p={[0, -0.6, 0]} />
        </group>

        {/* Classic Roblox Cylindrical Beveled Head */}
        <group position={[0, 1.65, 0]} rotation={headRot}>
          <mesh material={plastic(effSkin, "#000000", 0, 0.36)}>
            <cylinderGeometry args={[0.225, 0.225, 0.36, 24]} />
          </mesh>
          {/* Rounded top/bottom head caps for authentic Roblox R6 bevel */}
          <mesh position={[0, 0.18, 0]} scale={[1, 0.32, 1]} material={plastic(effSkin, "#000000", 0, 0.36)}>
            <sphereGeometry args={[0.225, 24, 12]} />
          </mesh>
          <mesh position={[0, -0.18, 0]} scale={[1, 0.26, 1]} material={plastic(effSkin, "#000000", 0, 0.36)}>
            <sphereGeometry args={[0.225, 24, 12]} />
          </mesh>

          {/* Seamless Curved Roblox Face Decal wrapped flush around front +Z of cylindrical head! */}
          <mesh position={[0, -0.005, 0]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.229, 0.229, 0.32, 24, 1, true, -Math.PI / 3, (2 * Math.PI) / 3]} />
            <meshBasicMaterial
              map={robloxFaceTex(effFace, talk, glasses)}
              transparent
              alphaTest={0.04}
              depthWrite={false}
            />
          </mesh>

          {/* Hair / Hats */}
          {hairStyle === "leo" ? (
            <group>
              <RB s={[0.48, 0.16, 0.48]} r={0.05} m={plastic(effHair)} p={[0, 0.21, -0.02]} />
              <RB s={[0.48, 0.28, 0.18]} r={0.04} m={plastic(effHair)} p={[0, 0.06, -0.17]} />
              <RB s={[0.16, 0.14, 0.22]} r={0.04} m={plastic(effHair)} p={[-0.14, 0.22, 0.14]} rot={[0.18, 0, -0.15]} />
              <RB s={[0.2, 0.12, 0.2]} r={0.04} m={plastic(effHair)} p={[0.1, 0.23, 0.14]} rot={[0.22, 0, 0.12]} />
            </group>
          ) : hairStyle === "bun" ? (
            <group>
              <RB s={[0.48, 0.16, 0.46]} r={0.06} m={plastic(effHair)} p={[0, 0.2, -0.02]} />
              <RB s={[0.48, 0.26, 0.2]} r={0.05} m={plastic(effHair)} p={[0, 0.05, -0.16]} />
              {/* Classic grandma bun */}
              <RB s={[0.24, 0.22, 0.22]} r={0.09} m={plastic(effHair)} p={[0, 0.18, -0.27]} />
            </group>
          ) : hairStyle === "cap" ? (
            <group>
              <RB s={[0.48, 0.16, 0.48]} r={0.05} m={plastic(effHair)} p={[0, 0.21, 0]} />
              <RB s={[0.42, 0.05, 0.26]} r={0.02} m={plastic(effHair)} p={[0, 0.14, 0.24]} />
            </group>
          ) : (
            <RB s={[0.46, 0.14, 0.46]} r={0.05} m={plastic(effHair)} p={[0, 0.2, -0.02]} />
          )}
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- Roblox Neighborhood World
const RobloxWorld: React.FC<{
  showFootprints: boolean;
  rain: boolean;
  warmGlow: boolean;
  t: number;
}> = ({ showFootprints, rain, warmGlow, t }) => {
  const streetLampColor = warmGlow ? "#ffcf75" : "#ffdba0";
  const rainDrops = rain
    ? Array.from({ length: 42 }, (_, i) => {
        const rx = ((i * 1.73) % 7.5) - 3.75;
        const rz = ((i * 2.41) % 8.0) - 2.0;
        const ry = 4.6 - ((t * 6.5 + i * 0.47) % 4.6);
        return { rx, ry, rz, key: i };
      })
    : [];

  const embers = warmGlow
    ? Array.from({ length: 24 }, (_, i) => {
        const ex = Math.sin(i * 2.3 + t * 0.7) * 2.0;
        const ez = 1.6 + Math.cos(i * 1.7) * 1.6;
        const ey = ((t * 0.35 + i * 0.31) % 3.2) + 0.15;
        return { ex, ey, ez, key: i };
      })
    : [];

  return (
    <group>
      {/* Studded dark asphalt road */}
      <mesh position={[0, -0.02, 1.4]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat(rain ? "#1a202e" : "#252c3b", 26, 12, true)}>
        <planeGeometry args={[28, 12]} />
      </mesh>

      {/* Studded Near Sidewalk (Leo's side, z = -1.8) */}
      <mesh position={[0, 0.06, -1.9]} material={studsMat("#555f72", 24, 3)}>
        <boxGeometry args={[28, 0.12, 2.6]} />
      </mesh>
      {/* Studded Far Sidewalk (Grandma's side, z = +4.2) */}
      <mesh position={[0, 0.06, 4.3]} material={studsMat("#555f72", 24, 3)}>
        <boxGeometry args={[28, 0.12, 2.6]} />
      </mesh>

      {/* Crisp Roblox Zebra Crosswalk Stripes between z = -0.3 and z = +2.8 */}
      {[-1.5, -0.75, 0, 0.75, 1.5].map((x, i) => (
        <RB key={i} s={[0.42, 0.02, 2.75]} r={0.005} m={plastic("#cfd7e4", "#000000", 0, 0.5)} p={[x, 0.005, 1.25]} />
      ))}

      {/* Grandma Rose's Cozy Roblox House & Porch (z = +5.6) */}
      <group position={[0, 0.12, 5.5]}>
        {/* Raised studded wooden porch deck */}
        <mesh position={[0, 0.22, -0.65]} material={studsMat("#7c5940", 6, 3)}>
          <boxGeometry args={[4.4, 0.44, 2.1]} />
        </mesh>
        {/* Front porch steps */}
        <RB s={[1.6, 0.22, 0.42]} r={0.02} m={plastic("#6e4f38")} p={[0, 0.11, -1.85]} />
        {/* White blocky porch pillars */}
        <RB s={[0.16, 2.3, 0.16]} r={0.02} m={plastic("#e5e9f0")} p={[-1.95, 1.55, -1.5]} />
        <RB s={[0.16, 2.3, 0.16]} r={0.02} m={plastic("#e5e9f0")} p={[1.95, 1.55, -1.5]} />
        {/* Porch roof overhang */}
        <RB s={[4.7, 0.26, 2.4]} r={0.03} m={plastic("#343c4f")} p={[0, 2.78, -0.65]} />
        {/* Main house facade */}
        <RB s={[5.4, 4.2, 2.4]} r={0.04} m={plastic("#465068")} p={[0, 2.1, 1.1]} />
        {/* Cozy glowing golden front door & windows! */}
        <RB s={[1.05, 2.05, 0.12]} r={0.02} m={plastic("#6a3f28")} p={[0, 1.46, -0.1]} />
        <RB s={[0.85, 0.9, 0.12]} r={0.02} m={clay("#ffdc85", "#ffbe4f", 1.7, 0.2)} p={[-1.45, 1.68, -0.1]} />
        <RB s={[0.85, 0.9, 0.12]} r={0.02} m={clay("#ffdc85", "#ffbe4f", 1.7, 0.2)} p={[1.45, 1.68, -0.1]} />
        {/* Warm porch lantern */}
        <RB s={[0.24, 0.28, 0.24]} r={0.04} m={clay("#fff0b5", "#ffc857", 2.6, 0.1)} p={[0, 2.52, -1.25]} />
        <pointLight position={[0, 2.35, -1.4]} color="#ffc864" intensity={2.6} distance={7.5} />
      </group>

      {/* Flanking Roblox Townhouses down the street (depth & silhouette) */}
      {[-6.2, 6.2, -11.8, 11.8].map((hx, idx) => (
        <group key={idx} position={[hx, 0.12, 6.4]}>
          <RB s={[4.4, 4.6 + (idx % 2) * 1.1, 3.2]} r={0.04} m={plastic(idx % 2 === 0 ? "#2e364a" : "#384156")} p={[0, 2.3, 0]} />
          <RB s={[0.75, 0.85, 0.1]} r={0.02} m={clay("#ffd57a", "#ffae3d", idx === 0 ? 1.1 : 0.4, 0.2)} p={[-0.95, 2.5, -1.62]} />
          <RB s={[0.75, 0.85, 0.1]} r={0.02} m={clay("#ffd57a", "#ffae3d", idx === 1 ? 1.1 : 0.4, 0.2)} p={[0.95, 2.5, -1.62]} />
        </group>
      ))}

      {/* Classic Blocky Roblox Streetlamps */}
      {[-3.4, 3.4, -9.2, 9.2].map((lx, i) => (
        <group key={i} position={[lx, 0.12, 3.25]}>
          <RB s={[0.22, 0.4, 0.22]} r={0.02} m={plastic("#262d3d")} p={[0, 0.2, 0]} />
          <RB s={[0.13, 3.6, 0.13]} r={0.02} m={plastic("#2c3446")} p={[0, 2.0, 0]} />
          <RB s={[0.85, 0.12, 0.14]} r={0.02} m={plastic("#2c3446")} p={[0, 3.76, -0.35]} />
          <RB s={[0.38, 0.2, 0.38]} r={0.04} m={clay("#fff3c4", streetLampColor, 2.5, 0.1)} p={[0, 3.64, -0.68]} />
          {Math.abs(lx) < 5 ? (
            <pointLight position={[0, 3.3, -0.68]} color={streetLampColor} intensity={2.2} distance={8.5} />
          ) : null}
        </group>
      ))}

      {/* Blocky Roblox Trees */}
      {[-4.6, 4.6].map((tx, i) => (
        <group key={i} position={[tx, 0.12, 4.4]}>
          <RB s={[0.36, 1.5, 0.36]} r={0.03} m={plastic("#5c4132")} p={[0, 0.75, 0]} />
          <RB s={[1.55, 1.2, 1.55]} r={0.08} m={plastic("#244c44")} p={[0, 1.95, 0]} />
          <RB s={[1.15, 0.9, 1.15]} r={0.08} m={plastic("#2d5e52")} p={[0, 2.8, 0]} />
        </group>
      ))}

      {/* GLOWING GOLDEN FOOTPRINT TRAIL BEHIND GRANDMA (Twist Reveal!) */}
      {showFootprints
        ? Array.from({ length: 16 }, (_, i) => {
            const fx = -0.35 - i * 0.78;
            const fz = 3.55 + (i % 2 === 0 ? -0.18 : 0.18) + Math.sin(i * 0.4) * 0.12;
            const pulse = 1.4 + Math.sin(t * 4 - i * 0.45) * 0.45;
            return (
              <group key={i} position={[fx, 0.135, fz]} rotation={[0, -Math.PI / 2, 0]}>
                <RB s={[0.24, 0.025, 0.34]} r={0.01} m={clay("#ffe285", "#ffb732", pulse, 0.2)} />
                {i < 5 ? <pointLight position={[0, 0.25, 0]} color="#ffbe44" intensity={0.55} distance={1.6} /> : null}
              </group>
            );
          })
        : null}

      {/* Rain streaks during Grandma's rainy search flashback */}
      {rainDrops.map((d) => (
        <RB key={d.key} s={[0.016, 0.42, 0.016]} r={0.004} m={clay("#a6d4ff", "#6db8ff", 1.1, 0.1)} p={[d.rx, d.ry, d.rz]} rot={[0, 0, 0.14]} />
      ))}

      {/* Golden twilight firefly embers during final hug */}
      {embers.map((e) => (
        <mesh key={e.key} position={[e.ex, e.ey, e.ez]} material={clay("#ffe89e", "#ffc44d", 2.4, 0.1)}>
          <sphereGeometry args={[0.026, 8, 8]} />
        </mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- Cameras (Safe-Zone Tuned for 9:16!)
function getCam(shot: RobloxStepsShot, p: number): Cam {
  const ease = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "rs-hook-chest":
      // Tight on Leo's glowing red "3" chest counter, pulling out to his worried Roblox face!
      return lerpCam([v(0, 1.24, -0.05), v(0, 1.24, -1.2), 40], [v(0.18, 1.42, 0.72), v(0, 1.26, -1.2), 46], ease);
    case "rs-born-million":
      // Wide twilight Roblox street establishing shot with cyan-counter walkers & frozen statues
      return lerpCam([v(-2.6, 2.25, -3.5), v(0.2, 1.2, 1.8), 52], [v(-1.4, 1.95, -2.6), v(0.2, 1.2, 1.8), 48], ease);
    case "rs-frozen-street":
      // Wide dramatic dolly showing full frozen stone-grey Roblox citizen stuck mid-stride at "0"
      return lerpCam([v(-0.4, 1.48, 0.65), v(-2.35, 1.16, -1.65), 52], [v(-0.85, 1.44, 0.35), v(-2.35, 1.16, -1.65), 48], ease);
    case "rs-frozen-close":
      // Crisp upper-body shot on second frozen Roblox statue (head + dead "0" chest both inside safe zone!)
      return lerpCam([v(1.15, 1.38, 0.45), v(2.2, 1.18, -1.55), 46], [v(1.38, 1.36, 0.05), v(2.2, 1.18, -1.55), 42], ease);
    case "rs-flashback-run":
      // Dynamic front-tracking shot as Leo sprints down the dark street burning steps 412 -> 3
      return lerpCam([v(0.55, 1.36, 2.25), v(0, 1.18, -0.2), 48], [v(-0.45, 1.32, 1.9), v(0, 1.18, -0.2), 45], ease);
    case "rs-leo-regret":
      // Emotional close-up on teary Leo at crosswalk edge with glowing "3" well above captions
      return lerpCam([v(0.32, 1.42, 0.85), v(0, 1.24, -1.2), 46], [v(0.14, 1.4, 0.65), v(0, 1.24, -1.2), 42], ease);
    case "rs-grandma-porch":
      // Looking across the crosswalk toward Grandma waving on her warm golden porch
      return lerpCam([v(-0.55, 1.56, 0.25), v(0, 1.35, 3.65), 48], [v(-0.28, 1.5, 1.1), v(0, 1.35, 3.65), 44], ease);
    case "rs-grandma-counter":
      // Clean medium-close showing Grandma's face AND warm amber chest counter reading "2"
      return lerpCam([v(0.18, 1.44, 1.75), v(0, 1.34, 3.65), 44], [v(0.06, 1.42, 2.05), v(0, 1.34, 3.65), 40], ease);
    case "rs-grandma-call":
      // Warm close-up on Grandma smiling & calling out to Leo (face + counter cleanly framed)
      return lerpCam([v(-0.24, 1.55, 1.75), v(0, 1.42, 3.65), 44], [v(-0.1, 1.52, 1.98), v(0, 1.42, 3.65), 40], ease);
    case "rs-grandma-freeze":
      // Wide 3/4 framing keeping Grandma dead-center as she steps 2 -> 1 -> 0 and freezes with arms reaching out!
      return lerpCam([v(2.35, 1.56, 0.4), v(0, 1.18, 2.85), 52], [v(2.25, 1.52, -0.35), v(0, 1.16, 2.15), 50], ease);
    case "rs-leo-question":
      // Shocked Leo staring across the street (both face + glowing "3" cleanly above bottom captions!)
      return lerpCam([v(-0.34, 1.42, 0.85), v(0, 1.24, -1.2), 46], [v(-0.18, 1.4, 0.65), v(0, 1.24, -1.2), 42], ease);
    case "rs-footprints-twist":
      // Unobstructed sweeping overhead reveal of the endless glowing golden Roblox footprints trailing down the street!
      return lerpCam([v(-0.85, 2.95, 1.2), v(-2.2, 0.18, 3.55), 54], [v(-2.2, 2.75, 1.0), v(-4.6, 0.15, 3.55), 52], ease);
    case "rs-flashback-rain":
      // Heartbreaking rainy search flashback: Grandma walking under rain as counter drops 948 -> 2
      return lerpCam([v(1.35, 1.44, 1.25), v(0, 1.2, 3.5), 48], [v(0.95, 1.4, 1.55), v(0, 1.2, 3.5), 44], ease);
    case "rs-leo-steps":
      // Dramatic low-angle tracking shot of Leo walking 3 -> 2 -> 1 -> 0 across the crosswalk!
      return lerpCam([v(-1.45, 1.26, 0.7), v(0, 1.12, -0.5), 50], [v(-1.55, 1.34, 2.15), v(0, 1.18, 1.35), 46], ease);
    case "rs-final-hug":
      // Sweeping golden twilight embrace: framed cleanly in lower-center so upper-third CTA NEVER covers the hug!
      return lerpCam([v(2.15, 1.55, 0.2), v(0, 1.48, 1.82), 50], [v(2.65, 1.72, 1.38), v(0, 1.56, 1.82), 48], ease);
  }
}

export const RobloxStepsScene3D: React.FC<{
  shot: RobloxStepsShot;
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

  const leoTalk = talkAmp(talk, "leo", t);
  const grandmaTalk = talkAmp(talk, "grandma", t);

  const cam = getCam(shot, p);
  const isRain = shot === "rs-flashback-rain";
  const isRun = shot === "rs-flashback-run";
  const isHug = shot === "rs-final-hug";
  const showFootprints = shot === "rs-footprints-twist" || shot === "rs-final-hug";

  // Leo's step counter & pose per shot
  let leoSteps = "3";
  let leoTone: "cyan" | "red" | "amber" | "gold" | "dead" = "red";
  let leoPos: V3 = [0, 0.12, -1.2];
  let leoRot: V3 = [0, 0, 0]; // facing +Z toward Grandma
  let leoFace: RobloxFace = (faces?.leo as RobloxFace) ?? "worried";
  let leoWalkAmp = 0;
  let leoWalkPhase = 0;
  let leoFrozen = false;
  let leoArmL: V3 | undefined;
  let leoArmR: V3 | undefined;

  if (shot === "rs-hook-chest" || shot === "rs-leo-regret" || shot === "rs-leo-question") {
    // Facing camera (+Z is where camera sits at z=+0.3)
    leoRot = [0, 0, 0];
  } else if (isRun) {
    const val = Math.round(interpolate(p, [0, 0.35, 0.72, 1], [412, 89, 14, 3], clamp));
    leoSteps = String(val);
    leoTone = val > 20 ? "cyan" : "red";
    leoPos = [0, 0, -0.2];
    leoRot = [0, 0, 0];
    leoWalkAmp = 1.25;
    leoWalkPhase = t * 13;
    leoFace = "crying";
  } else if (shot === "rs-leo-steps") {
    // 3 deliberate steps across the crosswalk: 3 -> 2 -> 1 -> 0!
    const s1 = ramp(b(0, 0.55), 0.55);
    const s2 = ramp(b(1, 1.35), 0.55);
    const s3 = ramp(b(2, 2.15), 0.55);
    const totalStep = s1 + s2 + s3;
    leoPos = [0, 0.02, -0.95 + totalStep * 0.83]; // arrives at z = +1.54 right in front of Grandma!
    leoSteps = totalStep < 0.6 ? "3" : totalStep < 1.6 ? "2" : totalStep < 2.6 ? "1" : "0";
    leoTone = leoSteps === "0" ? "gold" : "red";
    leoWalkAmp = 0.82;
    leoWalkPhase = totalStep * Math.PI;
    leoFace = "crying";
  } else if (isHug) {
    leoPos = [0, 0.02, 1.56];
    leoRot = [0, 0, 0];
    leoSteps = "0";
    leoTone = "gold";
    leoFrozen = t > b(0, 0.45);
    leoFace = "smile";
    // Blocky arms wrapped gently forward around Grandma!
    leoArmL = [-1.18, 0.25, -0.18];
    leoArmR = [-1.18, -0.25, 0.18];
  }

  // Grandma Rose's step counter & pose per shot
  let gSteps = "2";
  let gTone: "cyan" | "red" | "amber" | "gold" | "dead" = "amber";
  let gPos: V3 = [0, 0.34, 3.65]; // on porch facing -Z toward Leo
  const gRot: V3 = [0, Math.PI, 0];
  let gFace: RobloxFace = (faces?.grandma as RobloxFace) ?? "gentle";
  let gWalkAmp = 0;
  let gWalkPhase = 0;
  let gFrozen = false;
  let gArmL: V3 | undefined;
  let gArmR: V3 | undefined;

  if (shot === "rs-grandma-porch" || shot === "rs-grandma-counter" || shot === "rs-grandma-call") {
    // Cheerful side wave NEXT to her head (never blocking her face!)
    gArmR = [-0.25, 0, -2.42 + Math.sin(t * 5.2) * 0.25];
  } else if (shot === "rs-grandma-freeze") {
    // Grandma steps off porch (2 -> 1 -> 0) and FREEZES halfway across the crosswalk!
    const step1 = ramp(b(0, 0.3), 0.75);
    const step2 = ramp(b(1, 1.25), 0.75);
    const progress = step1 + step2; // 0 .. 2
    const yDrop = interpolate(step1, [0, 0.45], [0.34, 0.02], clamp);
    gPos = [0, yDrop, 3.65 - progress * 0.8]; // ends at z = 2.05!
    gSteps = progress < 0.75 ? "2" : progress < 1.75 ? "1" : "0";
    gFrozen = progress >= 1.85;
    gTone = gFrozen ? "dead" : "amber";
    gWalkAmp = gFrozen ? 0.32 : 0.72;
    gWalkPhase = progress * Math.PI;
    // Arms lovingly stretched out toward Leo as she freezes!
    gArmL = [-1.15 * Math.min(1, progress * 0.7), 0, 0.12];
    gArmR = [-1.15 * Math.min(1, progress * 0.7), 0, -0.12];
  } else if (shot === "rs-leo-question" || shot === "rs-footprints-twist" || shot === "rs-leo-steps") {
    gPos = [0, 0.02, 2.05];
    gSteps = "0";
    gTone = "dead";
    gFrozen = true;
    gArmL = [-1.15, 0, 0.12];
    gArmR = [-1.15, 0, -0.12];
  } else if (shot === "rs-flashback-rain") {
    const val = Math.round(interpolate(p, [0, 0.35, 0.75, 1], [948, 214, 17, 2], clamp));
    gSteps = String(val);
    gTone = val > 25 ? "cyan" : "amber";
    gPos = [0, 0.12, 3.5];
    gWalkAmp = 0.78;
    gWalkPhase = t * 7.5;
    gFace = "worried";
  } else if (isHug) {
    gPos = [0, 0.02, 2.02];
    gSteps = "0";
    gTone = "gold";
    gFrozen = true;
    // Outstretched frozen arms hugging around Leo!
    gArmL = [-1.12, -0.22, 0.16];
    gArmR = [-1.12, 0.22, -0.16];
  }

  const skyBg = isRain ? "#0c1324" : isRun ? "#0c1020" : isHug ? "#1c1830" : "#13192e";

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: skyBg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />

      {/* Cinematic Twilight Roblox Lighting */}
      <ambientLight intensity={isRain ? 0.45 : isHug ? 0.62 : 0.56} color={isHug ? "#ffd9a8" : "#9bb8eb"} />
      <hemisphereLight args={[isHug ? "#ffcf8a" : "#7fa4e8", "#181d2c", isHug ? 0.85 : 0.72]} />
      <directionalLight
        position={[5, 8, -4]}
        intensity={isRain ? 0.55 : isHug ? 1.15 : 0.9}
        color={isHug ? "#ffcf80" : "#b8d0ff"}
      />
      <fog attach="fog" args={[skyBg, 9, 24]} />

      <RobloxWorld showFootprints={showFootprints} rain={isRain} warmGlow={isHug} t={t} />

      {/* Background Frozen Roblox Citizens stuck mid-stride at "0"! */}
      {!isRun && !isRain ? (
        <>
          <RobloxAvatar
            position={[-2.35, 0.12, -1.65]}
            rotation={[0, 0.52, 0]}
            skin="#f5cd47"
            torso="#3ea66b"
            pants="#2e3b52"
            hair="#3b281c"
            hairStyle="short"
            face="frozen"
            steps="0"
            counterTone="dead"
            frozen
            walkPhase={0.9}
            walkAmp={0.55}
            armRRot={[-1.15, 0, -0.1]}
          />
          <RobloxAvatar
            position={[2.2, 0.12, -1.55]}
            rotation={[0, -0.58, 0]}
            skin="#f5cd47"
            torso="#d65656"
            pants="#2a3245"
            hair="#d94141"
            hairStyle="cap"
            face="frozen"
            steps="0"
            counterTone="dead"
            frozen
            walkPhase={2.2}
            walkAmp={0.48}
            armLRot={[-0.9, 0, 0.2]}
          />
        </>
      ) : null}

      {/* Healthy Pedestrians with bright cyan counters walking along the street edge */}
      {shot === "rs-born-million" ? (
        <>
          <RobloxAvatar
            position={[-1.9 + t * 0.48, 0.12, 2.85]}
            rotation={[0, Math.PI / 2, 0]}
            skin="#f5cd47"
            torso="#3696e0"
            pants="#253042"
            hair="#2a1d15"
            hairStyle="short"
            face="happy"
            steps="842,109"
            counterTone="cyan"
            walkPhase={t * 6.5}
            walkAmp={0.65}
            t={t}
          />
          <RobloxAvatar
            position={[2.3 - t * 0.42, 0.12, 2.35]}
            rotation={[0, -Math.PI / 2, 0]}
            skin="#f5cd47"
            torso="#e08c36"
            pants="#283244"
            hair="#3b2516"
            hairStyle="bun"
            face="happy"
            steps="514,220"
            counterTone="cyan"
            walkPhase={t * 6.2 + 1.1}
            walkAmp={0.65}
            t={t}
          />
        </>
      ) : null}

      {/* LEO (Protagonist — Classic Roblox R6 Boy, Blue Hoodie + Backpack) */}
      {!isRain && !["rs-frozen-street", "rs-frozen-close", "rs-grandma-counter", "rs-grandma-call"].includes(shot) ? (
        <RobloxAvatar
          position={leoPos}
          rotation={leoRot}
          scale={0.86}
          skin="#f5cd47"
          torso="#2575f0"
          pants="#1f2a42"
          hair="#3a2518"
          hairStyle="leo"
          backpack
          face={leoFace}
          steps={leoSteps}
          counterTone={leoTone}
          frozen={leoFrozen}
          walkPhase={leoWalkPhase}
          walkAmp={leoWalkAmp}
          armLRot={leoArmL}
          armRRot={leoArmR}
          talk={leoTalk}
          t={t}
        />
      ) : null}

      {/* GRANDMA ROSE (Classic Roblox R6 Grandma, Lavender Cardigan + Glasses + Silver Bun) */}
      {!isRun && !["rs-hook-chest", "rs-frozen-street", "rs-frozen-close", "rs-leo-regret"].includes(shot) ? (
        <RobloxAvatar
          position={gPos}
          rotation={gRot}
          scale={0.94}
          skin="#f4c798"
          torso="#8f6cd4"
          pants="#393e54"
          hair="#dce2ec"
          hairStyle="bun"
          glasses
          face={gFace}
          steps={gSteps}
          counterTone={gTone}
          frozen={gFrozen}
          walkPhase={gWalkPhase}
          walkAmp={gWalkAmp}
          armLRot={gArmL}
          armRRot={gArmR}
          talk={grandmaTalk}
          t={t}
        />
      ) : null}

      {/* Golden dramatic rim light on the final hug */}
      {isHug ? (
        <>
          <pointLight position={[0, 2.2, 1.8]} color="#ffd578" intensity={3.2} distance={6.5} />
          <pointLight position={[1.4, 1.4, 1.0]} color="#ffe2a6" intensity={1.8} distance={4.5} />
        </>
      ) : null}
    </ThreeCanvas>
  );
};
