import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Plane, basic } from "./CidaScene3D";

/**
 * "The Lurker V2" — 5-Environment Cinematic Roblox R6 Horror Chase Engine.
 * Built strictly following VIRAL_PLAYBOOK.md 10.12:
 *  - 5 distinct, richly propped micro-environments:
 *    1) Neon 24H Corner Store + Parked Red Sedan Car + STOP sign + Trash bin + Puddles
 *    2) Narrow Brick Shortcut Alley + Green Dumpster + Crates + Metal Pipes + Flickering Bulb
 *    3) Wet Intersection Crosswalk + Blinking Blue Pickup Truck + Exploding Streetlamp + Splashing Puddles
 *    4) Front Porch + Violently Trembling Hand Shoving Silver Key into Brass Lock
 *    5) Furnished Entryway Hallway (Doormat, Side Table + Lamp, Coat Rack, Framed Pictures) + Crimson Kitchen Door
 *  - Real physical acting: animated falling sweat drops, panting heave, real forward travel across rushing props,
 *    sharp head-turn look-backs, hand tremor, and concrete micro-events!
 */

export type RobloxLurkerV2Shot =
  | "lv2-store-walk"
  | "lv2-glance-statue"
  | "lv2-cut-alley"
  | "lv2-alley-chase"
  | "lv2-alley-lookback"
  | "lv2-corner-ambush"
  | "lv2-puddle-sprint"
  | "lv2-key-tremble"
  | "lv2-bolt-lock"
  | "lv2-inside-pant"
  | "lv2-lurker-point"
  | "lv2-lurker-whisper"
  | "lv2-hat-lift"
  | "lv2-note-read"
  | "lv2-sam-realize"
  | "lv2-kitchen-creak"
  | "lv2-dark-cta";

export type Lv2Face = "nervous" | "terrified" | "shocked" | "wide-shut" | "relief" | "shadow-eyes" | "older-sam" | "kitchen-demon";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function plastic(color: string, emissive = "#000000", emInt = 0, rough = 0.34): THREE.MeshStandardMaterial {
  const k = `lv2_${color}_${emissive}_${emInt.toFixed(2)}_${rough.toFixed(2)}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      metalness: 0.06,
      emissive,
      emissiveIntensity: emInt,
    });
    matCache.set(k, m);
  }
  return m;
}

export function studsMat(baseHex: string, repeatX = 8, repeatY = 8, darkStud = true): THREE.MeshStandardMaterial {
  const key = `lv2_st_${baseHex}_${repeatX}_${repeatY}_${darkStud}`;
  let m = matCache.get(key);
  if (m) return m;

  const tex = canvasTex(`lv2_st_t_${baseHex}_${darkStud}`, 256, 256, (g) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = darkStud ? "rgba(0,0,0,0.28)" : "rgba(0,0,0,0.16)";
    g.lineWidth = 2;
    g.strokeRect(1, 1, 254, 254);

    const step = 64;
    for (let ix = 0; ix < 4; ix++) {
      for (let iy = 0; iy < 4; iy++) {
        const cx = ix * step + step / 2;
        const cy = iy * step + step / 2;
        g.fillStyle = "rgba(0,0,0,0.32)";
        g.beginPath();
        g.arc(cx + 3, cy + 4, 17, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = baseHex;
        g.beginPath();
        g.arc(cx, cy, 16, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(255,255,255,0.22)";
        g.lineWidth = 2.8;
        g.beginPath();
        g.arc(cx, cy, 14.5, Math.PI * 0.85, Math.PI * 1.85);
        g.stroke();
        g.strokeStyle = "rgba(0,0,0,0.28)";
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

  m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.06 });
  matCache.set(key, m);
  return m;
}

// ---------------------------------------------------------------- Procedural Prop Textures
export function neonSignTex(): THREE.Texture {
  return canvasTex("lv2_neon_24h", 512, 192, (g) => {
    g.fillStyle = "#090b14";
    g.fillRect(0, 0, 512, 192);
    g.strokeStyle = "#22d3ee";
    g.lineWidth = 10;
    g.strokeRect(10, 10, 492, 172);
    g.fillStyle = "#ff3d8b";
    g.shadowColor = "#ff2a7a";
    g.shadowBlur = 22;
    g.font = "900 76px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("OPEN 24H", 256, 98);
  });
}

export function stopSignTex(): THREE.Texture {
  return canvasTex("lv2_stop", 256, 256, (g) => {
    g.fillStyle = "#c81e2b";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 14;
    g.strokeRect(12, 12, 232, 232);
    g.fillStyle = "#ffffff";
    g.font = "900 72px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("STOP", 128, 132);
  });
}

function noteTex(): THREE.Texture {
  return canvasTex("lv2_note_2029", 1024, 1024, (g) => {
    const bg = g.createLinearGradient(0, 0, 1024, 1024);
    bg.addColorStop(0, "#f5f0e2");
    bg.addColorStop(0.5, "#ebe4d2");
    bg.addColorStop(1, "#dfd6c0");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 1024);

    g.strokeStyle = "rgba(96, 130, 182, 0.25)";
    g.lineWidth = 4;
    for (let y = 130; y < 960; y += 84) {
      g.beginPath();
      g.moveTo(48, y);
      g.lineTo(976, y);
      g.stroke();
    }
    g.strokeStyle = "rgba(40, 34, 24, 0.14)";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(0, 480);
    g.lineTo(1024, 520);
    g.moveTo(490, 0);
    g.lineTo(540, 1024);
    g.stroke();

    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#181414";
    g.font = "900 76px 'Comic Sans MS', 'Segoe Print', Arial, sans-serif";
    g.fillText("DON'T GO INSIDE.", 512, 220);

    g.fillStyle = "#b91c1c";
    g.font = "900 68px 'Comic Sans MS', 'Segoe Print', Arial, sans-serif";
    g.fillText("HE'S ALREADY", 512, 365);
    g.fillText("IN THE KITCHEN.", 512, 458);

    g.strokeStyle = "#b91c1c";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(185, 514);
    g.lineTo(839, 508);
    g.stroke();

    g.fillStyle = "#1c1917";
    g.font = "italic 900 74px 'Comic Sans MS', 'Segoe Print', Arial, sans-serif";
    g.fillText("— YOU (2029)", 512, 635);
  });
}

// ---------------------------------------------------------------- Curved Transparent Roblox Face Decal + Animated Sweat!
export function faceTex(face: Lv2Face, talk = 0, sweatPhase = 0): THREE.Texture {
  const talkBin = Math.round(talk * 3);
  const swBin = sweatPhase > 0 ? Math.floor((sweatPhase * 6) % 6) : 0;
  return canvasTex(`lv2_f_${face}_${talkBin}_${swBin}`, 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);

    if (face === "shadow-eyes") {
      g.fillStyle = "rgba(8, 8, 12, 0.84)";
      g.fillRect(0, 80, 512, 340);
      g.fillStyle = "#ffffff";
      g.shadowColor = "#ffe896";
      g.shadowBlur = 18;
      g.beginPath();
      g.arc(182, 232, 14, 0, Math.PI * 2);
      g.arc(330, 232, 14, 0, Math.PI * 2);
      g.fill();
      return;
    }

    if (face === "kitchen-demon") {
      g.fillStyle = "#ff2949";
      g.shadowColor = "#ff1f42";
      g.shadowBlur = 24;
      g.beginPath();
      g.arc(180, 224, 18, 0, Math.PI * 2);
      g.arc(332, 224, 18, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#ff4d6a";
      g.lineWidth = 14;
      g.lineCap = "round";
      g.beginPath();
      g.arc(256, 290, 68, 0.12 * Math.PI, 0.88 * Math.PI);
      g.stroke();
      return;
    }

    const ink = "#14161f";
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.lineCap = "round";
    g.lineJoin = "round";

    const eyeH = face === "shocked" || face === "terrified" || face === "wide-shut" ? 42 : 33;
    const eyeW = face === "shocked" ? 26 : 21;
    g.beginPath();
    g.ellipse(182, 226, eyeW, eyeH, 0, 0, Math.PI * 2);
    g.ellipse(330, 226, eyeW, eyeH, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(189, 212, 7.5, 0, Math.PI * 2);
    g.arc(337, 212, 7.5, 0, Math.PI * 2);
    g.fill();

    // Eyebrows
    g.strokeStyle = ink;
    g.lineWidth = 13;
    if (face === "nervous" || face === "older-sam" || face === "relief") {
      g.beginPath();
      g.moveTo(138, 180);
      g.lineTo(212, 158);
      g.moveTo(374, 180);
      g.lineTo(300, 158);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(182, 174, 34, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();
      g.beginPath();
      g.arc(330, 174, 34, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();
    }

    if (face === "older-sam") {
      g.strokeStyle = "#8a2c32";
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(312, 188);
      g.lineTo(366, 304);
      g.stroke();
      g.strokeStyle = "rgba(138,44,50,0.65)";
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(324, 224);
      g.lineTo(348, 214);
      g.moveTo(334, 254);
      g.lineTo(358, 244);
      g.stroke();
      g.strokeStyle = "rgba(25,25,35,0.4)";
      g.lineWidth = 7;
      g.beginPath();
      g.arc(182, 266, 26, 0.2 * Math.PI, 0.8 * Math.PI);
      g.stroke();
      g.beginPath();
      g.arc(330, 266, 26, 0.2 * Math.PI, 0.8 * Math.PI);
      g.stroke();
    }

    // Animated glistening sweat drops running down forehead & cheeks during panic/chase!
    if (sweatPhase > 0) {
      const dy1 = swBin * 18;
      const dy2 = ((swBin + 3) % 6) * 16;
      g.fillStyle = "#7dd3fc";
      // Right temple drop
      g.beginPath();
      g.moveTo(392, 134 + dy1);
      g.quadraticCurveTo(412, 174 + dy1, 392, 188 + dy1);
      g.quadraticCurveTo(372, 174 + dy1, 392, 134 + dy1);
      g.fill();
      // Left cheek drop
      g.beginPath();
      g.moveTo(116, 168 + dy2);
      g.quadraticCurveTo(132, 198 + dy2, 116, 210 + dy2);
      g.quadraticCurveTo(100, 198 + dy2, 116, 168 + dy2);
      g.fill();
    }

    // Mouth
    g.strokeStyle = ink;
    g.fillStyle = ink;
    g.lineWidth = 14;
    if (talkBin > 0) {
      g.beginPath();
      g.ellipse(256, 334, 34, 15 + talkBin * 8, 0, 0, Math.PI * 2);
      g.fill();
    } else if (face === "wide-shut") {
      // startled but silent: mouth pressed shut while the inner voice talks
      g.beginPath();
      g.moveTo(216, 342);
      g.quadraticCurveTo(236, 326, 256, 340);
      g.quadraticCurveTo(276, 354, 296, 338);
      g.stroke();
    } else if (face === "relief") {
      g.beginPath();
      g.arc(256, 306, 42, 0.18 * Math.PI, 0.82 * Math.PI);
      g.stroke();
    } else if (face === "shocked" || face === "terrified") {
      g.beginPath();
      g.ellipse(256, 338, 28, 36, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.beginPath();
      g.arc(256, 368, 44, 1.18 * Math.PI, 1.82 * Math.PI);
      g.stroke();
    }
  });
}

// ---------------------------------------------------------------- Classic Roblox R6 Character (with Panting & Sweat!)
export const RobloxChar: React.FC<{
  position: V3;
  rotation?: V3;
  scale?: V3;
  skin: string;
  torso: string;
  pants: string;
  hair: string;
  face: Lv2Face;
  topHat?: boolean;
  hatLift?: number;
  silverWatch?: boolean;
  redCuff?: boolean;
  walkPhase?: number;
  walkAmp?: number;
  panting?: boolean;
  sweat?: boolean;
  armLRot?: V3;
  armRRot?: V3;
  headRot?: V3;
  talk?: number;
  t?: number;
  beard?: string;
  cap?: string;
}> = ({
  position,
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  skin,
  torso,
  pants,
  hair,
  face,
  topHat = false,
  hatLift = 0,
  silverWatch = false,
  redCuff = false,
  walkPhase = 0,
  walkAmp = 0,
  panting = false,
  sweat = false,
  armLRot,
  armRRot,
  headRot = [0, 0, 0],
  talk = 0,
  t = 0,
  beard,
  cap,
}) => {
  const swing = Math.sin(walkPhase) * walkAmp;
  const heave = panting ? Math.sin(t * 9.5) * 0.022 : Math.sin(t * 2.1) * 0.005;
  const bob = Math.abs(Math.sin(walkPhase)) * walkAmp * 0.05 + heave;

  const lArm: V3 = armLRot ?? [swing * 0.85, 0, 0.08];
  const rArm: V3 = armRRot ?? [-swing * 0.85, 0, -0.08];
  const lLeg: V3 = [-swing * 0.88, 0, 0];
  const rLeg: V3 = [swing * 0.88, 0, 0];

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[-0.148, 0.72, 0]} rotation={lLeg}>
        <RB s={[0.275, 0.72, 0.28]} r={0.028} m={plastic(pants)} p={[0, -0.36, 0]} />
      </group>
      <group position={[0.148, 0.72, 0]} rotation={rLeg}>
        <RB s={[0.275, 0.72, 0.28]} r={0.028} m={plastic(pants)} p={[0, -0.36, 0]} />
      </group>

      <group position={[0, bob, 0]}>
        <RB s={[0.58, 0.72, 0.3]} r={0.032} m={plastic(torso)} p={[0, 1.08, 0]} />

        <group position={[-0.425, 1.38, 0]} rotation={lArm}>
          <RB s={[0.25, 0.7, 0.26]} r={0.03} m={plastic(torso)} p={[0, -0.31, 0]} />
          {redCuff ? <RB s={[0.262, 0.09, 0.272]} r={0.015} m={plastic("#b91c1c")} p={[0, -0.49, 0]} /> : null}
          {silverWatch ? (
            <RB s={[0.274, 0.055, 0.284]} r={0.014} m={plastic("#dce4ee", "#8eb4d9", 0.35, 0.2)} p={[0, -0.54, 0]} />
          ) : null}
          <RB s={[0.252, 0.16, 0.262]} r={0.026} m={plastic(skin)} p={[0, -0.6, 0]} />
        </group>

        <group position={[0.425, 1.38, 0]} rotation={rArm}>
          <RB s={[0.25, 0.7, 0.26]} r={0.03} m={plastic(torso)} p={[0, -0.31, 0]} />
          <RB s={[0.252, 0.16, 0.262]} r={0.026} m={plastic(skin)} p={[0, -0.6, 0]} />
        </group>

        <group position={[0, 1.65, 0]} rotation={headRot}>
          <mesh material={plastic(skin, "#000000", 0, 0.36)}>
            <cylinderGeometry args={[0.225, 0.225, 0.36, 24]} />
          </mesh>
          <mesh position={[0, 0.18, 0]} scale={[1, 0.32, 1]} material={plastic(skin, "#000000", 0, 0.36)}>
            <sphereGeometry args={[0.225, 24, 12]} />
          </mesh>
          <mesh position={[0, -0.18, 0]} scale={[1, 0.26, 1]} material={plastic(skin, "#000000", 0, 0.36)}>
            <sphereGeometry args={[0.225, 24, 12]} />
          </mesh>

          <mesh position={[0, -0.005, 0]}>
            <cylinderGeometry args={[0.229, 0.229, 0.32, 24, 1, true, -Math.PI / 3, (2 * Math.PI) / 3]} />
            <meshBasicMaterial map={faceTex(face, talk, sweat ? t + 0.1 : 0)} transparent alphaTest={0.04} depthWrite={false} />
          </mesh>

          {/* 3D Flying sweat droplets when running in panic! */}
          {sweat && walkAmp > 0.8 ? (
            <group>
              <mesh position={[0.28 + Math.sin(t * 14) * 0.05, 0.08 - ((t * 1.4) % 0.35), 0.14]} material={clay("#7dd3fc", "#38bdf8", 1.2, 0.1)}>
                <sphereGeometry args={[0.026, 8, 8]} />
              </mesh>
              <mesh position={[-0.27, 0.12 - (((t + 0.2) * 1.3) % 0.35), 0.1]} material={clay("#7dd3fc", "#38bdf8", 1.2, 0.1)}>
                <sphereGeometry args={[0.022, 8, 8]} />
              </mesh>
            </group>
          ) : null}

          {face !== "kitchen-demon" ? (
            <group>
              <RB s={[0.47, 0.14, 0.47]} r={0.05} m={plastic(hair)} p={[0, 0.21, -0.02]} />
              <RB s={[0.47, 0.26, 0.18]} r={0.04} m={plastic(hair)} p={[0, 0.06, -0.17]} />
              <RB s={[0.17, 0.11, 0.2]} r={0.03} m={plastic(hair)} p={[-0.12, 0.22, 0.13]} rot={[0.2, 0, -0.15]} />
            </group>
          ) : null}

          {beard ? (
            <group>
              <RB s={[0.42, 0.13, 0.1]} r={0.04} m={plastic(beard)} p={[0, -0.16, 0.19]} />
              <RB s={[0.1, 0.22, 0.16]} r={0.03} m={plastic(beard)} p={[-0.19, -0.06, 0.12]} />
              <RB s={[0.1, 0.22, 0.16]} r={0.03} m={plastic(beard)} p={[0.19, -0.06, 0.12]} />
            </group>
          ) : null}
          {cap ? (
            <group>
              <RB s={[0.5, 0.14, 0.5]} r={0.06} m={plastic(cap)} p={[0, 0.24, 0]} />
              <RB s={[0.42, 0.04, 0.22]} r={0.02} m={plastic(cap)} p={[0, 0.2, 0.3]} />
            </group>
          ) : null}
          {topHat ? (
            <group position={[0, 0.2 + hatLift * 0.48, hatLift * -0.1]} rotation={[-hatLift * 0.38, 0, hatLift * 0.22]}>
              <mesh material={plastic("#0d0f16", "#000000", 0, 0.28)}>
                <cylinderGeometry args={[0.38, 0.38, 0.045, 24]} />
              </mesh>
              <mesh position={[0, 0.24, 0]} material={plastic("#10121a", "#000000", 0, 0.28)}>
                <cylinderGeometry args={[0.25, 0.23, 0.44, 24]} />
              </mesh>
              <mesh position={[0, 0.07, 0]} material={plastic("#c81e2b", "#7f1d1d", 0.25, 0.3)}>
                <cylinderGeometry args={[0.238, 0.236, 0.07, 24]} />
              </mesh>
            </group>
          ) : null}
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- ENV 1: Neon 24H Store + Parked Red Car + STOP Sign + Trash Bin
const MainStreetRich: React.FC = () => (
  <group>
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#181e2b", 24, 24, true)}>
      <planeGeometry args={[26, 28]} />
    </mesh>
    <mesh position={[-3.3, 0.06, 0]} material={studsMat("#3c465c", 4, 24, true)}>
      <boxGeometry args={[3.4, 0.12, 28]} />
    </mesh>
    <mesh position={[3.3, 0.06, 0]} material={studsMat("#3c465c", 4, 24, true)}>
      <boxGeometry args={[3.4, 0.12, 28]} />
    </mesh>

    {/* Corner 24H Storefront with glowing neon sign, glass & interior shelves! */}
    <group position={[-5.6, 0.12, 1.5]}>
      <RB s={[2.6, 4.6, 6.4]} r={0.04} m={plastic("#263045")} p={[0, 2.3, 0]} />
      {/* Storefront glowing glass bay */}
      <RB s={[0.14, 2.1, 4.2]} r={0.02} m={clay("#b8e6ff", "#48b5e8", 0.85, 0.2)} p={[1.32, 1.25, 0]} />
      {/* Awning stripe */}
      <RB s={[0.85, 0.28, 4.8]} r={0.02} m={plastic("#d62839")} p={[1.55, 2.55, 0]} rot={[0, 0, -0.22]} />
      {/* Glowing OPEN 24H Neon Sign */}
      <Plane w={2.1} h={0.78} m={basic("neon24", neonSignTex())} p={[1.38, 3.25, 0]} rot={[0, Math.PI / 2, 0]} />
      <pointLight position={[2.3, 2.8, 0]} color="#ff5ca8" intensity={2.1} distance={6.5} />
      <pointLight position={[2.2, 1.5, 0]} color="#6ee7ff" intensity={1.7} distance={5.5} />
    </group>

    {/* Brick Alley Entrance Wall across on the RIGHT (x = +5.2, gap between z = -0.2 and z = +2.8!) */}
    <RB s={[2.6, 5.2, 5.5]} r={0.04} m={studsMat("#4a2d28", 4, 4, true)} p={[5.6, 2.6, -3.5]} />
    <RB s={[2.6, 5.2, 5.5]} r={0.04} m={studsMat("#442824", 4, 4, true)} p={[5.6, 2.6, 5.4]} />
    {/* Dim hanging bulb inside alley mouth */}
    <RB s={[0.24, 0.24, 0.24]} r={0.05} m={clay("#fff3b0", "#fbbf24", 2.4, 0.1)} p={[4.5, 3.1, 1.1]} />
    <pointLight position={[4.5, 2.8, 1.1]} color="#fbbf24" intensity={1.9} distance={5.2} />

    {/* PARKED BLOCKY RED ROBLOX SEDAN CAR at the curb (x = -0.6, z = -1.6) */}
    <group position={[-0.75, 0.1, -1.6]} rotation={[0, 0, 0]}>
      <RB s={[1.55, 0.56, 3.3]} r={0.05} m={plastic("#b91c1c", "#000000", 0, 0.25)} p={[0, 0.5, 0]} />
      <RB s={[1.38, 0.52, 1.75]} r={0.05} m={plastic("#991b1b", "#000000", 0, 0.25)} p={[0, 1.0, -0.15]} />
      {/* Windshields */}
      <RB s={[1.22, 0.38, 0.08]} r={0.02} m={plastic("#1e293b", "#38bdf8", 0.12, 0.15)} p={[0, 1.0, 0.73]} />
      <RB s={[1.22, 0.38, 0.08]} r={0.02} m={plastic("#1e293b", "#38bdf8", 0.12, 0.15)} p={[0, 1.0, -1.03]} />
      {/* Glowing Crimson Taillights */}
      <RB s={[0.32, 0.16, 0.08]} r={0.02} m={clay("#ff3b5c", "#ff1f42", 2.4, 0.1)} p={[-0.5, 0.54, 1.66]} />
      <RB s={[0.32, 0.16, 0.08]} r={0.02} m={clay("#ff3b5c", "#ff1f42", 2.4, 0.1)} p={[0.5, 0.54, 1.66]} />
      {/* 4 Blocky Wheels */}
      {[-0.76, 0.76].map((wx) =>
        [-1.02, 1.02].map((wz) => (
          <RB key={`${wx}_${wz}`} s={[0.24, 0.44, 0.44]} r={0.08} m={plastic("#111318")} p={[wx, 0.24, wz]} />
        )),
      )}
      <pointLight position={[0, 0.65, 2.2]} color="#ff3b5c" intensity={1.1} distance={3.2} />
    </group>

    {/* Red STOP Street Sign on Sidewalk (x = -1.9, z = -3.8) */}
    <group position={[-1.95, 0.12, -3.8]}>
      <RB s={[0.08, 2.35, 0.08]} r={0.01} m={plastic("#64748b")} p={[0, 1.18, 0]} />
      <Plane w={0.62} h={0.62} m={basic("stop_s", stopSignTex())} p={[0, 2.25, 0.06]} />
    </group>

    {/* Green Street Trash Bin (x = +2.1, z = +2.5) */}
    <group position={[2.1, 0.12, 2.5]}>
      <RB s={[0.62, 0.88, 0.62]} r={0.03} m={plastic("#1f5c3a")} p={[0, 0.44, 0]} />
      <RB s={[0.68, 0.12, 0.68]} r={0.02} m={plastic("#143d26")} p={[0, 0.92, 0]} />
    </group>

    {/* Glowing wet puddles on asphalt */}
    <RB s={[1.6, 0.015, 1.1]} r={0.005} m={plastic("#1e304a", "#38bdf8", 0.18, 0.08)} p={[0.9, 0.0, 2.1]} />
    <RB s={[1.3, 0.015, 1.5]} r={0.005} m={plastic("#1e304a", "#fbbf24", 0.15, 0.08)} p={[-0.2, 0.0, -4.8]} />

    {/* Streetlamps */}
    {[-1.9, 1.9].map((lx) =>
      [-6.5, 1.0].map((lz) => (
        <group key={`${lx}_${lz}`} position={[lx, 0.12, lz]}>
          <RB s={[0.14, 3.8, 0.14]} r={0.02} m={plastic("#222938")} p={[0, 1.9, 0]} />
          <RB s={[0.72, 0.12, 0.12]} r={0.02} m={plastic("#222938")} p={[lx < 0 ? 0.3 : -0.3, 3.8, 0]} />
          <RB s={[0.34, 0.18, 0.34]} r={0.04} m={clay("#fff2b8", "#ffcb57", 2.4, 0.1)} p={[lx < 0 ? 0.58 : -0.58, 3.68, 0]} />
          <pointLight position={[lx < 0 ? 0.58 : -0.58, 3.2, 0]} color="#ffcf6b" intensity={2.2} distance={9.0} />
        </group>
      )),
    )}
  </group>
);

// ---------------------------------------------------------------- ENV 2: Narrow Brick Shortcut Alley (Dumpster, Crates, Pipes, Flickering Bulb!)
const BrickAlleyChase: React.FC<{ t: number }> = ({ t }) => {
  const flicker = Math.sin(t * 24) > 0.72 ? 0.35 : 1.0;
  return (
    <group>
      {/* Wet studded dark alley ground */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#1b212e", 5, 24, true)}>
        <planeGeometry args={[4.2, 26]} />
      </mesh>
      {/* Tight Studded Brick Alley Walls closing in on both sides (x = ±1.85) — warm lit brick! */}
      <mesh position={[-1.9, 2.4, 0]} material={studsMat("#704038", 16, 4, true)}>
        <boxGeometry args={[0.3, 4.8, 26]} />
      </mesh>
      <mesh position={[1.9, 2.4, 0]} material={studsMat("#633730", 16, 4, true)}>
        <boxGeometry args={[0.3, 4.8, 26]} />
      </mesh>

      {/* Industrial Green Dumpsters along the alley walls */}
      {[-5.5, 2.8].map((dz, idx) => (
        <group key={dz} position={[idx === 0 ? -1.18 : 1.18, 0, dz]}>
          <RB s={[1.1, 1.15, 2.1]} r={0.04} m={plastic("#237a4b")} p={[0, 0.58, 0]} />
          <RB s={[1.16, 0.16, 2.16]} r={0.03} m={plastic("#175232")} p={[0, 1.2, 0]} rot={[0, 0, idx === 0 ? -0.14 : 0.14]} />
          {/* Blocky trash bags */}
          <RB s={[0.46, 0.42, 0.46]} r={0.14} m={plastic("#1c202c")} p={[idx === 0 ? 0.48 : -0.48, 0.22, 1.22]} />
        </group>
      ))}

      {/* Stacked Wooden Crates */}
      {[-1.5, 6.2].map((cz) => (
        <group key={cz} position={[-1.25, 0, cz]}>
          <RB s={[0.78, 0.78, 0.78]} r={0.03} m={plastic("#9c6b42")} p={[0, 0.39, 0]} />
          <RB s={[0.66, 0.66, 0.66]} r={0.03} m={plastic("#825734")} p={[0.06, 1.11, -0.05]} rot={[0, 0.28, 0]} />
        </group>
      ))}

      {/* Rusted Metal Wall Pipes running the length of the alley */}
      <RB s={[0.14, 0.14, 24]} r={0.04} m={plastic("#6e7c94")} p={[-1.68, 2.55, 0]} />
      <RB s={[0.12, 0.12, 24]} r={0.04} m={plastic("#8c6550")} p={[1.68, 2.15, 0]} />

      {/* Wet Alley Puddles */}
      <RB s={[1.4, 0.014, 2.2]} r={0.004} m={plastic("#254266", "#60a5fa", 0.26, 0.06)} p={[0.15, 0.008, -1.8]} />
      <RB s={[1.2, 0.014, 1.8]} r={0.004} m={plastic("#254266", "#fbbf24", 0.24, 0.06)} p={[-0.2, 0.008, 4.4]} />

      {/* Flickering Hanging Alley Bulbs (bright enough to clearly read brick walls, dumpsters & crates!) */}
      {[-6.5, -0.5, 5.5].map((bz, i) => {
        const fl = i === 1 ? flicker : 1;
        return (
          <group key={bz} position={[0, 3.3, bz]}>
            <RB s={[3.6, 0.05, 0.05]} r={0.01} m={plastic("#161922")} p={[0, 0.25, 0]} />
            <RB s={[0.26, 0.26, 0.26]} r={0.06} m={clay("#fff3b0", "#ffbf3f", 2.8 * fl, 0.1)} />
            <pointLight position={[0, -0.45, 0]} color="#ffd580" intensity={3.2 * fl} distance={10.5} />
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- ENV 3: Wet Intersection + Blinking Blue Pickup Truck + Exploding Lamp!
const CornerAmbushCrosswalk: React.FC<{ lampDead: boolean; t: number }> = ({ lampDead, t }) => {
  const hazardBlink = Math.sin(t * 10) > 0 ? 2.8 : 0.15;
  return (
    <group>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#171c28", 22, 22, true)}>
        <planeGeometry args={[24, 24]} />
      </mesh>
      {/* Zebra crosswalk stripes */}
      {[-2.2, -1.3, -0.4, 0.5, 1.4, 2.3].map((x) => (
        <RB key={x} s={[0.45, 0.02, 2.6]} r={0.005} m={plastic("#aeb9cc")} p={[x, 0.01, -1.2]} />
      ))}
      {/* Brick alley corner wall Sam just exited on left */}
      <RB s={[3.5, 5.2, 4.2]} r={0.04} m={studsMat("#4a2c26", 4, 4, true)} p={[-3.6, 2.6, 3.2]} />

      {/* PARKED BLUE ROBLOX PICKUP TRUCK with Blinking Amber Hazard Lights! */}
      <group position={[2.25, 0.08, -2.5]} rotation={[0, -0.35, 0]}>
        <RB s={[1.65, 0.62, 3.6]} r={0.05} m={plastic("#1d4ed8", "#000000", 0, 0.28)} p={[0, 0.55, 0]} />
        <RB s={[1.52, 0.62, 1.35]} r={0.05} m={plastic("#1e40af", "#000000", 0, 0.28)} p={[0, 1.12, 0.45]} />
        <RB s={[1.34, 0.42, 0.08]} r={0.02} m={plastic("#1e293b", "#60a5fa", 0.12, 0.15)} p={[0, 1.12, 1.13]} />
        {/* Blinking Amber Hazard Lights! */}
        <RB s={[0.28, 0.16, 0.08]} r={0.02} m={clay("#ffcf4d", "#ff9900", hazardBlink, 0.1)} p={[-0.58, 0.56, 1.82]} />
        <RB s={[0.28, 0.16, 0.08]} r={0.02} m={clay("#ffcf4d", "#ff9900", hazardBlink, 0.1)} p={[0.58, 0.56, 1.82]} />
        {[-0.82, 0.82].map((wx) =>
          [-1.12, 1.12].map((wz) => (
            <RB key={`${wx}_${wz}`} s={[0.28, 0.52, 0.52]} r={0.1} m={plastic("#111318")} p={[wx, 0.26, wz]} />
          )),
        )}
        <pointLight position={[0, 0.7, 2.4]} color="#ffa62b" intensity={hazardBlink * 0.7} distance={4.5} />
      </group>

      {/* Overhead Streetlamp that EXPLODES / SNAPS OFF on Ambush! */}
      <group position={[-1.8, 0.08, -3.2]}>
        <RB s={[0.14, 3.9, 0.14]} r={0.02} m={plastic("#222938")} p={[0, 1.95, 0]} />
        <RB s={[1.2, 0.12, 0.12]} r={0.02} m={plastic("#222938")} p={[0.55, 3.85, 0]} />
        <RB
          s={[0.38, 0.2, 0.38]}
          r={0.04}
          m={clay(lampDead ? "#222530" : "#fff2b8", lampDead ? "#000000" : "#ffcb57", lampDead ? 0 : 2.6, 0.1)}
          p={[1.05, 3.74, 0]}
        />
        {!lampDead ? <pointLight position={[1.05, 3.3, 0]} color="#ffcf6b" intensity={2.6} distance={9.5} /> : null}
      </group>

      {/* Wet splashing puddle */}
      <RB s={[2.4, 0.015, 2.2]} r={0.005} m={plastic("#1e3148", "#38bdf8", 0.22, 0.06)} p={[0, 0.008, 0.2]} />
    </group>
  );
};

// ---------------------------------------------------------------- ENV 4: Front Porch + Key Lock Close-Up
export const PorchKeyCloseUp: React.FC<{ t: number; inserted: number }> = ({ t, inserted }) => {
  const shakeX = (1 - inserted) * Math.sin(t * 58) * 0.024;
  const shakeY = (1 - inserted) * Math.cos(t * 71) * 0.022;
  const pushZ = inserted * 0.14;
  const turnZ = inserted > 0.75 ? ((inserted - 0.75) / 0.25) * 1.15 : 0;

  return (
    <group>
      {/* Studded wooden front door surface */}
      <RB s={[2.4, 3.2, 0.18]} r={0.02} m={plastic("#472b1e")} p={[0, 1.2, 0]} />
      <RB s={[1.8, 1.1, 0.06]} r={0.02} m={plastic("#392116")} p={[0, 0.72, 0.1]} />
      {/* Brass Lock Plate & Keyhole */}
      <group position={[0, 1.25, 0.11]}>
        <RB s={[0.24, 0.42, 0.04]} r={0.03} m={plastic("#d4a846", "#8c6b1f", 0.15, 0.25)} />
        <mesh position={[0, 0.06, 0.024]} rotation={[Math.PI / 2, 0, 0]} material={plastic("#e8c362", "#000000", 0, 0.22)}>
          <cylinderGeometry args={[0.065, 0.065, 0.03, 20]} />
        </mesh>
        {/* Dark keyhole slot */}
        <RB s={[0.016, 0.055, 0.03]} r={0.004} m={plastic("#08090e")} p={[0, 0.06, 0.034]} />
        {/* Door handle below */}
        <RB s={[0.22, 0.06, 0.08]} r={0.02} m={plastic("#d4a846")} p={[0.06, -0.1, 0.06]} />
      </group>

      {/* SAM'S VIOLENTLY TREMBLING BLOCKY YELLOW HAND + SILVER WATCH + SILVER KEY! */}
      <group position={[shakeX, 1.31 + shakeY, 0.34 - pushZ]} rotation={[0, 0, turnZ]}>
        {/* Silver House Key */}
        <RB s={[0.014, 0.036, 0.18]} r={0.004} m={plastic("#e2e8f0", "#93c5fd", 0.25, 0.18)} p={[0, 0, -0.1]} />
        <RB s={[0.018, 0.075, 0.075]} r={0.01} m={plastic("#cbd5e1", "#93c5fd", 0.2, 0.18)} p={[0, 0, 0.01]} />
        {/* Sam's blocky Roblox hand gripping key */}
        <RB s={[0.16, 0.15, 0.18]} r={0.024} m={plastic("#f5cd47")} p={[0.04, -0.02, 0.12]} />
        {/* Red Hoodie Sleeve + SILVER WATCH CLUE! */}
        <RB s={[0.175, 0.165, 0.05]} r={0.014} m={plastic("#dce4ee", "#8eb4d9", 0.35, 0.2)} p={[0.04, -0.02, 0.24]} />
        <RB s={[0.17, 0.16, 0.36]} r={0.024} m={plastic("#c82834")} p={[0.04, -0.02, 0.45]} />
      </group>

      {/* Warm Porch Lantern Key Light */}
      <pointLight position={[-0.35, 1.85, 0.85]} color="#ffd580" intensity={2.4} distance={4.5} />
    </group>
  );
};

// ---------------------------------------------------------------- ENV 5: Furnished Entryway Hallway + Crimson Kitchen Door
const FurnishedHallway: React.FC<{
  kitchenOpen: number;
  lightsOut: number;
  showFloorNote: boolean;
  boltLocked: number;
}> = ({ kitchenOpen, lightsOut, showFloorNote, boltLocked }) => {
  const dim = 1 - lightsOut * 0.94;
  return (
    <group>
      {/* Studded hardwood floor */}
      <mesh position={[0, 0, -1.2]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#423025", 5, 10, true)}>
        <planeGeometry args={[3.4, 7.6]} />
      </mesh>
      <RB s={[3.6, 0.12, 7.8]} r={0.01} m={plastic("#1b202c")} p={[0, 2.86, -1.2]} />
      <RB s={[0.14, 2.9, 7.8]} r={0.01} m={plastic("#262f42")} p={[-1.65, 1.45, -1.2]} />
      <RB s={[0.14, 2.9, 7.8]} r={0.01} m={plastic("#262f42")} p={[1.65, 1.45, -1.2]} />

      {/* INTERIOR WORLD-BUILDING PROPS! */}
      {/* Welcome Doormat */}
      <RB s={[1.05, 0.025, 0.62]} r={0.01} m={plastic("#7c4f30")} p={[0, 0.012, 1.85]} />
      {/* Wooden Console Side Table + Warm Table Lamp on Left Wall */}
      <group position={[-1.22, 0, -0.6]}>
        <RB s={[0.62, 0.08, 1.35]} r={0.02} m={plastic("#5c3a28")} p={[0, 0.82, 0]} />
        <RB s={[0.08, 0.82, 0.08]} r={0.01} m={plastic("#4a2d1f")} p={[-0.22, 0.41, -0.56]} />
        <RB s={[0.08, 0.82, 0.08]} r={0.01} m={plastic("#4a2d1f")} p={[0.22, 0.41, -0.56]} />
        <RB s={[0.08, 0.82, 0.08]} r={0.01} m={plastic("#4a2d1f")} p={[-0.22, 0.41, 0.56]} />
        <RB s={[0.08, 0.82, 0.08]} r={0.01} m={plastic("#4a2d1f")} p={[0.22, 0.41, 0.56]} />
        {/* Warm Table Lamp */}
        <RB s={[0.14, 0.24, 0.14]} r={0.02} m={plastic("#334155")} p={[0, 0.98, 0.25]} />
        <RB s={[0.32, 0.26, 0.32]} r={0.04} m={clay("#ffebb8", "#fbbf24", 1.5 * dim, 0.2)} p={[0, 1.2, 0.25]} />
      </group>
      {/* Wall Coat Rack + Hanging Blue Jacket on Right Wall */}
      <group position={[1.52, 1.65, -0.2]}>
        <RB s={[0.08, 0.18, 0.95]} r={0.02} m={plastic("#5c3a28")} />
        <RB s={[0.18, 0.72, 0.36]} r={0.04} m={plastic("#254a7c")} p={[-0.1, -0.38, -0.2]} />
      </group>
      {/* Framed Hallway Wall Pictures */}
      <group position={[-1.56, 1.72, -2.2]}>
        <RB s={[0.06, 0.68, 0.54]} r={0.01} m={plastic("#141824")} />
        <RB s={[0.07, 0.56, 0.42]} r={0.01} m={plastic("#3f597d")} />
      </group>
      <group position={[1.56, 1.72, -2.5]}>
        <RB s={[0.06, 0.62, 0.5]} r={0.01} m={plastic("#141824")} />
        <RB s={[0.07, 0.5, 0.38]} r={0.01} m={plastic("#694a3d")} />
      </group>

      {/* Front Wall (z = +2.4) with Locked Door & Frosted Glass */}
      <RB s={[1.15, 2.9, 0.16]} r={0.01} m={plastic("#262f42")} p={[-1.12, 1.45, 2.4]} />
      <RB s={[1.15, 2.9, 0.16]} r={0.01} m={plastic("#262f42")} p={[1.12, 1.45, 2.4]} />
      <RB s={[1.2, 0.65, 0.16]} r={0.01} m={plastic("#262f42")} p={[0, 2.58, 2.4]} />
      <RB s={[1.12, 1.15, 0.1]} r={0.01} m={plastic("#3c261b")} p={[0, 0.62, 2.38]} />
      <RB s={[0.16, 1.15, 0.1]} r={0.01} m={plastic("#3c261b")} p={[-0.48, 1.72, 2.38]} />
      <RB s={[0.16, 1.15, 0.1]} r={0.01} m={plastic("#3c261b")} p={[0.48, 1.72, 2.38]} />
      <mesh position={[0, 1.72, 2.38]}>
        <planeGeometry args={[0.8, 1.05]} />
        <meshStandardMaterial color="#a8c4e8" transparent opacity={0.2} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Brass Deadbolt Thumb-Turn (rotates 90° as Sam locks it!) */}
      <group position={[-0.42, 1.08, 2.31]} rotation={[0, 0, boltLocked * (Math.PI / 2)]}>
        <RB s={[0.12, 0.12, 0.04]} r={0.03} m={plastic("#d4a846")} />
        <RB s={[0.035, 0.11, 0.06]} r={0.01} m={plastic("#f0ca68")} p={[0, 0, -0.04]} />
      </group>

      {showFloorNote ? (
        <group position={[0.04, 0.03, 1.85]} rotation={[-Math.PI / 2, 0, Math.PI + 0.14]}>
          <Plane w={0.34} h={0.34} m={basic("lv2_nf", noteTex())} />
          <pointLight position={[0, 0, 0.35]} color="#fff5d6" intensity={0.85 * dim} distance={1.5} />
        </group>
      ) : null}

      {/* Back Wall (z = -4.6) with CREAKING KITCHEN DOORWAY */}
      <RB s={[1.15, 2.9, 0.16]} r={0.01} m={plastic("#222838")} p={[-1.12, 1.45, -4.6]} />
      <RB s={[1.15, 2.9, 0.16]} r={0.01} m={plastic("#222838")} p={[1.12, 1.45, -4.6]} />
      <RB s={[1.2, 0.65, 0.16]} r={0.01} m={plastic("#222838")} p={[0, 2.58, -4.6]} />
      <RB s={[3.4, 2.9, 3.2]} r={0.01} m={plastic("#050408")} p={[0, 1.45, -6.3]} />
      <group position={[-0.54, 1.12, -4.58]} rotation={[0, kitchenOpen * 1.15, 0]}>
        <RB s={[1.08, 2.24, 0.08]} r={0.01} m={plastic("#34241c")} p={[0.54, 0, 0]} />
      </group>

      <pointLight position={[0, 2.6, 0.4]} color="#9cb6e0" intensity={1.7 * dim} distance={6.5} />
      <pointLight position={[-1.0, 1.5, -0.35]} color="#ffcf75" intensity={1.1 * dim} distance={4.5} />
      <pointLight position={[0, 2.35, 2.55]} color="#ffe29e" intensity={2.8 * dim} distance={5.5} />
      <pointLight position={[0, 2.2, -3.3]} color="#ff6078" intensity={2.1 * dim} distance={5.8} />
      <pointLight position={[0, 1.85, -4.9]} color="#ff2a46" intensity={Math.max(0.3, kitchenOpen) * 3.8 * (lightsOut > 0.5 ? 0.14 : 1)} distance={6.2} />
    </group>
  );
};

// ---------------------------------------------------------------- Safe-Zone Tuned Cameras
function getCam(shot: RobloxLurkerV2Shot, p: number): Cam {
  const ease = Easing.inOut(Easing.sin)(p);
  const runZ = interpolate(p, [0, 1], [6.5, -4.8], clamp);
  switch (shot) {
    case "lv2-store-walk":
      // Wide establishing shot showing OPEN 24H neon sign, parked red car, STOP sign & Sam walking nervously!
      return lerpCam([v(1.75, 1.72, 6.2), v(-2.1, 1.65, 0.8), 54], [v(1.3, 1.66, 5.4), v(-2.1, 1.6, 0.3), 50], ease);
    case "lv2-glance-statue":
      // Unobstructed glance past red sedan taillights & STOP sign -> Lurker frozen dead-center!
      return lerpCam([v(-1.12, 1.54, 2.65), v(-0.45, 1.52, -5.0), 48], [v(-1.02, 1.52, 1.65), v(-0.45, 1.52, -5.0), 44], ease);
    case "lv2-cut-alley":
      // Wide clear angle watching Sam dash off main street past green trash bin into glowing brick alley mouth!
      return lerpCam([v(-0.6, 1.82, 5.8), v(2.6, 1.32, 1.5), 54], [v(0.2, 1.72, 4.9), v(3.4, 1.32, 1.2), 50], ease);
    case "lv2-alley-chase":
      // THRILLING MOVING CHASE! Camera tracks backwards ahead of Sam as he sprints past dumpster, crates & pipes!
      return {
        pos: v(0.55 - ease * 0.25, 1.42 + Math.sin(p * 26) * 0.04, runZ - 2.35),
        look: v(0, 1.28, runZ),
        fov: 52,
      };
    case "lv2-alley-lookback":
      // Over Sam's shoulder whipping back down the lit brick alley showing dumpsters, crates & puddles (empty!)
      return lerpCam([v(-0.4, 1.58, -3.5), v(0, 1.25, 3.8), 54], [v(-0.3, 1.55, -3.1), v(0, 1.25, 4.8), 50], ease);
    case "lv2-corner-ambush":
      // Turning the brick corner into wet crosswalk: lamp SNAPS OFF -> LURKER STANDING RIGHT AHEAD BY TRUCK!
      return lerpCam([v(-1.4, 1.48, 2.6), v(0.2, 1.68, -2.2), 52], [v(-0.7, 1.42, 1.3), v(0.1, 1.72, -2.2), 46], ease);
    case "lv2-puddle-sprint":
      // Dynamic low-angle tracking sprint keeping Sam, flying sweat & splashing puddles dead-center!
      return {
        pos: v(-1.75, 1.12, 1.65 + p * 1.45),
        look: v(0.2, 1.15, -0.4 + p * 1.6),
        fov: 54,
      };
    case "lv2-key-tremble":
      // Tight intense close-up of Sam's violently trembling blocky hand shoving silver key into lock!
      return lerpCam([v(-0.28, 1.32, 0.95), v(0, 1.28, 0.14), 42], [v(-0.18, 1.31, 0.82), v(0, 1.28, 0.14), 38], ease);
    case "lv2-bolt-lock":
      // Inside entryway: close on brass deadbolt slamming locked!
      return lerpCam([v(-0.1, 1.14, 1.42), v(-0.42, 1.08, 2.31), 40], [v(-0.18, 1.12, 1.55), v(-0.42, 1.08, 2.31), 36], ease);
    case "lv2-inside-pant":
      // Furnished hallway: Sam leaning against locked door panting with sweat, note sliding onto doormat!
      return lerpCam([v(0.55, 1.42, -0.1), v(-0.1, 1.15, 1.85), 50], [v(0.35, 1.36, 0.25), v(-0.05, 1.12, 1.85), 46], ease);
    case "lv2-lurker-point":
      // Looking through frosted glass: Lurker pointing past Sam into the furnished hallway!
      return lerpCam([v(0.22, 1.62, 0.45), v(0, 1.76, 3.15), 48], [v(0.1, 1.66, 0.85), v(0, 1.78, 3.15), 44], ease);
    case "lv2-lurker-whisper":
      // Framed cleanly below top callout showing Lurker eyes + yellow sleeve + silver watch!
      return lerpCam([v(-0.24, 2.02, 0.45), v(0, 2.05, 3.05), 48], [v(-0.14, 2.06, 0.72), v(0, 2.08, 3.05), 44], ease);
    case "lv2-hat-lift":
      // TWIST REVEAL: brightly lit Lurker lifts top hat -> Sam's OWN scarred older face!
      return lerpCam([v(0.14, 2.22, 0.78), v(0, 2.24, 3.05), 44], [v(0.05, 2.24, 1.12), v(0, 2.24, 3.05), 40], ease);
    case "lv2-note-read":
      // Crisp close-up of crumpled 2029 note in Sam's blocky hands cleanly inside safe zone!
      return lerpCam([v(0, 1.24, 0.24), v(0, 1.2, 1.2), 44], [v(0, 1.24, 0.36), v(0, 1.2, 1.2), 40], ease);
    case "lv2-sam-realize":
      // Terrified sweating Sam in furnished hallway realizing Lurker was trying to keep him OUT!
      return lerpCam([v(0.36, 1.48, 0.38), v(0, 1.4, 1.8), 46], [v(0.2, 1.46, 0.62), v(0, 1.4, 1.8), 42], ease);
    case "lv2-kitchen-creak":
      // Whip 180° down furnished hallway past coat rack & pictures: crimson kitchen door creaks open!
      return lerpCam([v(0, 1.52, -0.6), v(0, 1.42, -4.8), 52], [v(0, 1.5, -1.75), v(0, 1.45, -4.8), 46], ease);
    case "lv2-dark-cta":
      // Pitch black void: glowing crimson eyes + eerie smile hovering cleanly BELOW upper-third CTA!
      return lerpCam([v(0, 1.72, -1.6), v(0, 2.24, -4.7), 50], [v(0, 1.78, -2.35), v(0, 2.34, -4.7), 46], ease);
  }
}

export const RobloxLurkerV2Scene3D: React.FC<{
  shot: RobloxLurkerV2Shot;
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
  const ramp = (at: number, dur = 0.5) =>
    interpolate(t, [at, at + dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

  const samTalk = talkAmp(talk, "sam", t);
  const lurkerTalk = talkAmp(talk, "lurker", t);
  const cam = getCam(shot, p);

  const env = ["lv2-store-walk", "lv2-glance-statue", "lv2-cut-alley"].includes(shot)
    ? "street"
    : ["lv2-alley-chase", "lv2-alley-lookback"].includes(shot)
      ? "alley"
      : ["lv2-corner-ambush", "lv2-puddle-sprint"].includes(shot)
        ? "crosswalk"
        : shot === "lv2-key-tremble"
          ? "porch"
          : "hallway";

  const lightsOut = shot === "lv2-dark-cta" ? (t >= b(0, 0.25) ? 1 : 0) : 0;
  const lampDead = shot === "lv2-corner-ambush" && t >= b(0, 0.35);
  const kitchenOpen = shot === "lv2-kitchen-creak" ? 0.18 + ramp(b(0, 0.15), 1.35) * 0.82 : shot === "lv2-dark-cta" ? 1 : 0;
  const hatLift = shot === "lv2-hat-lift" ? ramp(b(0, 0.18), 1.15) : 0;
  const boltLocked = shot === "lv2-bolt-lock" ? ramp(b(0, 0.2), 0.35) : 1;
  const keyInserted = shot === "lv2-key-tremble" ? ramp(b(0, 1.3), 0.55) : 0;

  const skyBg = env === "hallway" ? (lightsOut > 0.5 ? "#020205" : "#0b0e18") : "#080c18";
  const runZ = interpolate(p, [0, 1], [6.5, -4.8], clamp);

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: skyBg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />

      <ambientLight intensity={lightsOut > 0.5 ? 0.04 : env === "alley" ? 0.62 : 0.5} color="#8ba6d9" />
      <hemisphereLight args={["#7c9ad4", "#181d2b", lightsOut > 0.5 ? 0.04 : env === "alley" ? 0.72 : 0.6]} />
      <fog attach="fog" args={[skyBg, env === "alley" ? 10 : 8, env === "alley" ? 26 : 24]} />

      {/* ENV 1: Main Street with 24H Store, Parked Red Car, STOP Sign */}
      {env === "street" ? (
        <>
          <MainStreetRich />
          {/* Sam walking / glancing / swerving into alley */}
          {shot === "lv2-store-walk" ? (
            <RobloxChar
              position={[-2.2, 0.12, 2.2 - p * 1.4]}
              rotation={[0, 0.35, 0]}
              scale={[0.92, 0.92, 0.92]}
              skin="#f5cd47"
              torso="#c82834"
              pants="#232c42"
              hair="#191a22"
              face="nervous"
              silverWatch
              sweat
              walkPhase={t * 6.5}
              walkAmp={0.68}
              headRot={[0, Math.sin(t * 2.2) * 0.45, 0]}
              talk={samTalk}
              t={t}
            />
          ) : null}

          {shot === "lv2-cut-alley" ? (
            <group>
              <RobloxChar
                position={[0.4 + p * 3.1, 0.12, 2.6 - p * 1.5]}
                rotation={[0, Math.PI * 0.65, 0]}
                scale={[0.92, 0.92, 0.92]}
                skin="#f5cd47"
                torso="#c82834"
                pants="#232c42"
                hair="#191a22"
                face="terrified"
                silverWatch
                sweat
                walkPhase={t * 13}
                walkAmp={1.2}
                talk={samTalk}
                t={t}
              />
              <pointLight position={[0.4 + p * 3.1, 2.1, 3.8 - p * 1.2]} color="#dbeafe" intensity={2.2} distance={5.5} />
            </group>
          ) : null}

          {/* Towering Yellow Lurker behind the parked red car & STOP sign */}
          <group>
            <RobloxChar
              position={[-0.35, 0.12, -5.2]}
              rotation={[0, 0, 0]}
              scale={[1.04, 1.34, 1.04]}
              skin="#f5d14c"
              torso="#eab308"
              pants="#222633"
              hair="#1d1e26"
              face="shadow-eyes"
              topHat
              silverWatch
              redCuff
              t={t}
            />
            <pointLight position={[-0.35, 2.1, -3.9]} color="#ffe082" intensity={2.2} distance={5.0} />
          </group>
        </>
      ) : null}

      {/* ENV 2: Narrow Brick Shortcut Alley Chase */}
      {env === "alley" ? (
        <>
          <BrickAlleyChase t={t} />
          {shot === "lv2-alley-chase" ? (
            <group>
              <RobloxChar
                position={[0, 0, runZ]}
                rotation={[0, Math.PI, 0]}
                scale={[0.92, 0.92, 0.92]}
                skin="#f5cd47"
                torso="#c82834"
                pants="#232c42"
                hair="#191a22"
                face="terrified"
                silverWatch
                sweat
                panting
                walkPhase={t * 15}
                walkAmp={1.32}
                headRot={[0, Math.sin(t * 4) * 0.25, 0]}
                talk={samTalk}
                t={t}
              />
              {/* Camera-attached rim light so Sam's sweating face is razor-sharp while sprinting! */}
              <pointLight position={[0.4, 1.75, runZ - 1.4]} color="#dbeafe" intensity={1.7} distance={4.5} />
            </group>
          ) : null}

          {shot === "lv2-alley-lookback" ? (
            <RobloxChar
              position={[0.32, 0, -2.35]}
              rotation={[0, Math.PI * 0.25, 0]}
              scale={[0.92, 0.92, 0.92]}
              skin="#f5cd47"
              torso="#c82834"
              pants="#232c42"
              hair="#191a22"
              face={t > b(0, 1.4) ? "relief" : "nervous"}
              silverWatch
              sweat
              panting
              headRot={[0, -0.35, 0]}
              talk={samTalk}
              t={t}
            />
          ) : null}
        </>
      ) : null}

      {/* ENV 3: Wet Intersection Corner Ambush + Puddle Sprint */}
      {env === "crosswalk" ? (
        <>
          <CornerAmbushCrosswalk lampDead={lampDead} t={t} />
          {shot === "lv2-corner-ambush" ? (
            <group>
              {/* THE LURKER ALREADY CUT HIM OFF RIGHT BY THE TRUCK! */}
              <RobloxChar
                position={[0.1, 0.02, -2.2]}
                rotation={[0, 0, 0]}
                scale={[1.08, 1.38, 1.08]}
                skin="#f5d14c"
                torso="#eab308"
                pants="#222633"
                hair="#1d1e26"
                face="shadow-eyes"
                topHat
                silverWatch
                redCuff
                t={t}
              />
              <pointLight position={[0.1, 2.0, -0.8]} color={lampDead ? "#ff9f43" : "#ffe082"} intensity={2.4} distance={5.5} />
            </group>
          ) : null}

          {shot === "lv2-puddle-sprint" ? (
            <group>
              <RobloxChar
                position={[0.2, 0.02, -0.4 + p * 1.6]}
                rotation={[0, 0.15, 0]}
                scale={[0.92, 0.92, 0.92]}
                skin="#f5cd47"
                torso="#c82834"
                pants="#232c42"
                hair="#191a22"
                face="terrified"
                silverWatch
                sweat
                panting
                walkPhase={t * 16}
                walkAmp={1.38}
                talk={samTalk}
                t={t}
              />
              {/* Splashing water droplets flying from Sam's running Roblox feet! */}
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const ph = (t * 5 + i * 0.45) % 1;
                return (
                  <mesh
                    key={i}
                    position={[0.2 + (i - 2.5) * 0.16, 0.08 + Math.sin(ph * Math.PI) * 0.42, -0.4 + p * 1.6 - ph * 0.45]}
                    material={clay("#93c5fd", "#38bdf8", 1.1, 0.1)}
                  >
                    <boxGeometry args={[0.06, 0.06, 0.06]} />
                  </mesh>
                );
              })}
              <pointLight position={[-0.6, 1.6, 1.2]} color="#dbeafe" intensity={1.8} distance={4.5} />
            </group>
          ) : null}
        </>
      ) : null}

      {/* ENV 4: Porch Trembling Key Close-Up */}
      {env === "porch" ? <PorchKeyCloseUp t={t} inserted={keyInserted} /> : null}

      {/* ENV 5: Furnished Entryway Hallway + Crimson Kitchen Door */}
      {env === "hallway" ? (
        <>
          <FurnishedHallway
            kitchenOpen={kitchenOpen}
            lightsOut={lightsOut}
            showFloorNote={shot === "lv2-inside-pant"}
            boltLocked={boltLocked}
          />

          {shot === "lv2-inside-pant" || shot === "lv2-sam-realize" ? (
            <RobloxChar
              position={[0, 0, 1.8]}
              rotation={[0, Math.PI, 0]}
              scale={[0.92, 0.92, 0.92]}
              skin="#f5cd47"
              torso="#c82834"
              pants="#232c42"
              hair="#191a22"
              face={(faces?.sam as Lv2Face) ?? (shot === "lv2-inside-pant" ? "relief" : "shocked")}
              silverWatch
              sweat
              panting
              talk={samTalk}
              t={t}
            />
          ) : null}

          {shot === "lv2-lurker-point" || shot === "lv2-lurker-whisper" || shot === "lv2-hat-lift" ? (
            <RobloxChar
              position={[0, 0, 3.05]}
              rotation={[0, Math.PI, 0]}
              scale={[1.04, 1.32, 1.04]}
              skin="#f5d14c"
              torso="#eab308"
              pants="#222633"
              hair="#383c48"
              face={shot === "lv2-hat-lift" && hatLift > 0.3 ? "older-sam" : "shadow-eyes"}
              topHat
              hatLift={hatLift}
              silverWatch
              redCuff
              armLRot={
                shot === "lv2-hat-lift"
                  ? [-2.1 - hatLift * 0.55, 0, 0.22]
                  : shot === "lv2-lurker-whisper"
                    ? [-1.65, 0.15, 0.18]
                    : [-1.45, 0, 0.12]
              }
              armRRot={shot === "lv2-lurker-point" ? [-1.52, -0.15, -0.1] : [-0.45, 0, -0.1]}
              talk={lurkerTalk}
              t={t}
            />
          ) : null}

          {shot === "lv2-note-read" ? (
            <group position={[0, 1.28, 1.2]} rotation={[0.08, Math.PI, 0]}>
              <Plane w={0.34} h={0.34} m={basic("lv2_ncu", noteTex())} />
              <RB s={[0.075, 0.14, 0.055]} r={0.015} m={plastic("#f5cd47")} p={[-0.18, -0.06, 0.02]} />
              <RB s={[0.075, 0.14, 0.055]} r={0.015} m={plastic("#f5cd47")} p={[0.18, -0.06, 0.02]} />
              <pointLight position={[0, 0.15, 0.45]} color="#fff5db" intensity={1.35} distance={1.8} />
            </group>
          ) : null}

          {shot === "lv2-kitchen-creak" || shot === "lv2-dark-cta" ? (
            <group position={[0, 0, -5.2 + kitchenOpen * 0.55]}>
              <RobloxChar
                position={[0, 0, 0]}
                rotation={[0, 0, 0]}
                scale={[1.05, 1.24, 1.05]}
                skin="#07070c"
                torso="#090910"
                pants="#06060b"
                hair="#050509"
                face="kitchen-demon"
                armLRot={[-0.35, 0, 0.14]}
                armRRot={[-0.35, 0, -0.14]}
                t={t}
              />
            </group>
          ) : null}
        </>
      ) : null}
    </ThreeCanvas>
  );
};
