import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Plane, basic } from "./CidaScene3D";

/**
 * "The Lurker" — Cinematic Roblox R6 Psychological Horror Engine.
 * Viral Roblox horror aesthetic:
 *  - Tall mustard-yellow Roblox R6 creature in a sleek black top hat
 *  - Only moves when you aren't looking (jumps closer on phone camera blink!)
 *  - Seamless curved Roblox face decals wrapped onto cylindrical heads
 *  - Procedural Roblox studs on wet night asphalt, porch & wooden hallway
 *  - Twist: lifts its top hat to reveal Sam's OWN older scarred Roblox face + matching silver watch!
 */

export type RobloxLurkerShot =
  | "rl-hook-street"
  | "rl-sam-walk"
  | "rl-lurker-still"
  | "rl-phone-cam"
  | "rl-lurker-closer"
  | "rl-sam-sprint"
  | "rl-porch-door"
  | "rl-inside-lock"
  | "rl-note-floor"
  | "rl-lurker-glass"
  | "rl-lurker-whisper"
  | "rl-hat-lift"
  | "rl-note-read"
  | "rl-sam-realize"
  | "rl-kitchen-door"
  | "rl-dark-cta";

export type LurkerFace = "nervous" | "terrified" | "shocked" | "shadow-eyes" | "older-sam" | "kitchen-demon";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function plastic(color: string, emissive = "#000000", emInt = 0, rough = 0.34): THREE.MeshStandardMaterial {
  const k = `lk_${color}_${emissive}_${emInt.toFixed(2)}_${rough.toFixed(2)}`;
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

function studsMat(baseHex: string, repeatX = 8, repeatY = 8, darkStud = true): THREE.MeshStandardMaterial {
  const key = `lk_studs_${baseHex}_${repeatX}_${repeatY}_${darkStud}`;
  let m = matCache.get(key);
  if (m) return m;

  const tex = canvasTex(`lk_st_${baseHex}_${darkStud}`, 256, 256, (g) => {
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
        g.fillStyle = "rgba(0,0,0,0.3)";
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

// ---------------------------------------------------------------- Curved Transparent Roblox Face Decal
function lurkerFaceTex(face: LurkerFace, talk = 0): THREE.Texture {
  const talkBin = Math.round(talk * 3);
  return canvasTex(`lk_face_${face}_${talkBin}`, 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);

    if (face === "shadow-eyes") {
      // Dark eerie shadowed upper face with two hollow white pinprick eyes
      g.fillStyle = "rgba(8, 8, 12, 0.82)";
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
      // Pitch-black entity with tiny glowing crimson eyes & wide hollow smile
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

    // Iconic Roblox vertical oval eyes
    const eyeH = face === "shocked" || face === "terrified" ? 40 : 33;
    const eyeW = face === "shocked" ? 25 : 21;
    g.beginPath();
    g.ellipse(182, 226, eyeW, eyeH, 0, 0, Math.PI * 2);
    g.ellipse(330, 226, eyeW, eyeH, 0, 0, Math.PI * 2);
    g.fill();

    // Eye gloss
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(189, 212, 7.5, 0, Math.PI * 2);
    g.arc(337, 212, 7.5, 0, Math.PI * 2);
    g.fill();

    // Eyebrows
    g.strokeStyle = ink;
    g.lineWidth = 13;
    if (face === "nervous" || face === "older-sam") {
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

    // Older Sam's distinctive scar + tired under-eye lines (instant visual match with Sam!)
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
      // Subtle under-eye bags
      g.strokeStyle = "rgba(25,25,35,0.4)";
      g.lineWidth = 7;
      g.beginPath();
      g.arc(182, 266, 26, 0.2 * Math.PI, 0.8 * Math.PI);
      g.stroke();
      g.beginPath();
      g.arc(330, 266, 26, 0.2 * Math.PI, 0.8 * Math.PI);
      g.stroke();
    }

    // Sweat drop on terrified/nervous Sam
    if (face === "terrified" || face === "nervous") {
      g.fillStyle = "#8fd4ff";
      g.beginPath();
      g.moveTo(382, 152);
      g.quadraticCurveTo(400, 186, 382, 198);
      g.quadraticCurveTo(364, 186, 382, 152);
      g.fill();
    }

    // Mouth
    g.strokeStyle = ink;
    g.fillStyle = ink;
    g.lineWidth = 14;
    if (talkBin > 0) {
      g.beginPath();
      g.ellipse(256, 332, 32, 14 + talkBin * 8, 0, 0, Math.PI * 2);
      g.fill();
    } else if (face === "shocked" || face === "terrified") {
      g.beginPath();
      g.ellipse(256, 336, 26, 34, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.beginPath();
      g.arc(256, 368, 44, 1.18 * Math.PI, 1.82 * Math.PI);
      g.stroke();
    }
  });
}

// ---------------------------------------------------------------- Phone Selfie-Cam Texture (Lurker jumps closer!)
function lurkerPhoneTex(stage: "far" | "blink" | "close"): THREE.Texture {
  return canvasTex(`lk_phone_${stage}`, 512, 896, (g) => {
    if (stage === "blink") {
      g.fillStyle = "#040508";
      g.fillRect(0, 0, 512, 896);
      g.fillStyle = "rgba(255,255,255,0.22)";
      g.font = "bold 28px Consolas, monospace";
      g.textAlign = "center";
      g.fillText("AUTO-FOCUS...", 256, 448);
      return;
    }

    // Dark foggy night street camera feed
    const bg = g.createLinearGradient(0, 0, 0, 896);
    bg.addColorStop(0, "#0a0e1b");
    bg.addColorStop(0.55, "#151d30");
    bg.addColorStop(1, "#0d111a");
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 896);

    // Streetlamp glow in distance
    const halo = g.createRadialGradient(256, 260, 12, 256, 260, 210);
    halo.addColorStop(0, "rgba(255,220,115,0.55)");
    halo.addColorStop(1, "rgba(255,220,115,0)");
    g.fillStyle = halo;
    g.fillRect(0, 60, 512, 420);

    // THE LURKER IN CAMERA FEED (far vs SUDDENLY HUGE & CLOSE!)
    const s = stage === "far" ? 0.42 : 1.38;
    const cy = stage === "far" ? 410 : 480;
    g.save();
    g.translate(256, cy);
    g.scale(s, s);
    // Yellow trenchcoat blocky body
    g.fillStyle = "#e0a824";
    g.fillRect(-52, -30, 104, 195);
    // Arms
    g.fillStyle = "#c9921a";
    g.fillRect(-86, -24, 30, 165);
    g.fillRect(56, -24, 30, 165);
    // Yellow Roblox head
    g.fillStyle = "#f4cb48";
    g.fillRect(-38, -110, 76, 76);
    // Shadow under brim + eerie white pinpoint eyes
    g.fillStyle = "rgba(8,8,14,0.85)";
    g.fillRect(-38, -108, 76, 44);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(-14, -84, 5, 0, Math.PI * 2);
    g.arc(14, -84, 5, 0, Math.PI * 2);
    g.fill();
    // Sleek black Top Hat + crimson band
    g.fillStyle = "#0c0e14";
    g.fillRect(-62, -118, 124, 16);
    g.fillRect(-40, -206, 80, 90);
    g.fillStyle = "#dc2626";
    g.fillRect(-40, -134, 80, 14);
    g.restore();

    // Camera HUD overlay
    g.strokeStyle = "rgba(255,255,255,0.55)";
    g.lineWidth = 4;
    g.strokeRect(28, 36, 456, 824);
    g.fillStyle = "#ef4444";
    g.beginPath();
    g.arc(64, 78, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.font = "bold 28px Consolas, monospace";
    g.textAlign = "left";
    g.fillText("REC  11:47 PM", 88, 88);
    if (stage === "close") {
      g.fillStyle = "#ff3b5c";
      g.font = "900 34px Arial, sans-serif";
      g.textAlign = "center";
      g.fillText("⚠ MOTION DETECTED", 256, 792);
    }
  });
}

// ---------------------------------------------------------------- Handwritten Warning Note Texture (1024x1024)
function lurkerNoteTex(): THREE.Texture {
  return canvasTex("lk_note_2029", 1024, 1024, (g) => {
    // Crumpled off-white notepad paper
    const bg = g.createLinearGradient(0, 0, 1024, 1024);
    bg.addColorStop(0, "#f5f0e2");
    bg.addColorStop(0.5, "#ebe4d2");
    bg.addColorStop(1, "#dfd6c0");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 1024);

    // Subtle ruled notebook lines
    g.strokeStyle = "rgba(96, 130, 182, 0.25)";
    g.lineWidth = 4;
    for (let y = 130; y < 960; y += 84) {
      g.beginPath();
      g.moveTo(48, y);
      g.lineTo(976, y);
      g.stroke();
    }

    // Diagonal crease shadows
    g.strokeStyle = "rgba(40, 34, 24, 0.14)";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(0, 480);
    g.lineTo(1024, 520);
    g.moveTo(490, 0);
    g.lineTo(540, 1024);
    g.stroke();

    // Urgent handwritten dark ink + crimson underline (sized cleanly inside 9:16 safe zone above bottom captions!)
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#181414";
    g.font = "900 76px 'Comic Sans MS', 'Segoe Print', Arial, sans-serif";
    g.fillText("DON'T GO INSIDE.", 512, 220);

    g.fillStyle = "#b91c1c";
    g.font = "900 68px 'Comic Sans MS', 'Segoe Print', Arial, sans-serif";
    g.fillText("HE'S ALREADY", 512, 365);
    g.fillText("IN THE KITCHEN.", 512, 458);

    // Crimson underline
    g.strokeStyle = "#b91c1c";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(185, 514);
    g.lineTo(839, 508);
    g.stroke();

    // Signature twist — cleanly above bottom caption band!
    g.fillStyle = "#1c1917";
    g.font = "italic 900 74px 'Comic Sans MS', 'Segoe Print', Arial, sans-serif";
    g.fillText("— YOU (2029)", 512, 635);
  });
}

// ---------------------------------------------------------------- Reusable Roblox R6 Character (Sam / Lurker / Demon)
interface LurkerCharProps {
  position: V3;
  rotation?: V3;
  scale?: V3;
  skin: string;
  torso: string;
  pants: string;
  hair: string;
  face: LurkerFace;
  topHat?: boolean;
  hatLift?: number; // 0 = covering brow, 1 = lifted high off head!
  silverWatch?: boolean;
  redCuff?: boolean;
  walkPhase?: number;
  walkAmp?: number;
  armLRot?: V3;
  armRRot?: V3;
  headRot?: V3;
  talk?: number;
  t?: number;
}

const RobloxChar: React.FC<LurkerCharProps> = ({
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
  armLRot,
  armRRot,
  headRot = [0, 0, 0],
  talk = 0,
  t = 0,
}) => {
  const swing = Math.sin(walkPhase) * walkAmp;
  const bob = Math.abs(Math.sin(walkPhase)) * walkAmp * 0.045 + Math.sin(t * 2.1) * 0.005;

  const lArm: V3 = armLRot ?? [swing * 0.8, 0, 0.06];
  const rArm: V3 = armRRot ?? [-swing * 0.8, 0, -0.06];
  const lLeg: V3 = [-swing * 0.82, 0, 0];
  const rLeg: V3 = [swing * 0.82, 0, 0];

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Legs */}
      <group position={[-0.148, 0.72, 0]} rotation={lLeg}>
        <RB s={[0.275, 0.72, 0.28]} r={0.028} m={plastic(pants)} p={[0, -0.36, 0]} />
      </group>
      <group position={[0.148, 0.72, 0]} rotation={rLeg}>
        <RB s={[0.275, 0.72, 0.28]} r={0.028} m={plastic(pants)} p={[0, -0.36, 0]} />
      </group>

      {/* Upper body */}
      <group position={[0, bob, 0]}>
        <RB s={[0.58, 0.72, 0.3]} r={0.032} m={plastic(torso)} p={[0, 1.08, 0]} />

        {/* Left Arm (+ optional silver wrist watch & torn crimson cuff clue!) */}
        <group position={[-0.425, 1.38, 0]} rotation={lArm}>
          <RB s={[0.25, 0.7, 0.26]} r={0.03} m={plastic(torso)} p={[0, -0.31, 0]} />
          {redCuff ? <RB s={[0.262, 0.09, 0.272]} r={0.015} m={plastic("#b91c1c")} p={[0, -0.49, 0]} /> : null}
          {silverWatch ? (
            <RB s={[0.274, 0.055, 0.284]} r={0.014} m={plastic("#d8e1ec", "#8eb4d9", 0.35, 0.2)} p={[0, -0.54, 0]} />
          ) : null}
          <RB s={[0.252, 0.16, 0.262]} r={0.026} m={plastic(skin)} p={[0, -0.6, 0]} />
        </group>

        {/* Right Arm */}
        <group position={[0.425, 1.38, 0]} rotation={rArm}>
          <RB s={[0.25, 0.7, 0.26]} r={0.03} m={plastic(torso)} p={[0, -0.31, 0]} />
          <RB s={[0.252, 0.16, 0.262]} r={0.026} m={plastic(skin)} p={[0, -0.6, 0]} />
        </group>

        {/* Classic Roblox Cylindrical Beveled Head */}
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

          {/* Curved Transparent Roblox Face Decal */}
          <mesh position={[0, -0.005, 0]}>
            <cylinderGeometry args={[0.229, 0.229, 0.32, 24, 1, true, -Math.PI / 3, (2 * Math.PI) / 3]} />
            <meshBasicMaterial map={lurkerFaceTex(face, talk)} transparent alphaTest={0.04} depthWrite={false} />
          </mesh>

          {/* Blocky Hair (visible on Sam and on Future Sam when top hat lifts!) */}
          {face !== "kitchen-demon" ? (
            <group>
              <RB s={[0.47, 0.14, 0.47]} r={0.05} m={plastic(hair)} p={[0, 0.21, -0.02]} />
              <RB s={[0.47, 0.26, 0.18]} r={0.04} m={plastic(hair)} p={[0, 0.06, -0.17]} />
              <RB s={[0.17, 0.11, 0.2]} r={0.03} m={plastic(hair)} p={[-0.12, 0.22, 0.13]} rot={[0.2, 0, -0.15]} />
            </group>
          ) : null}

          {/* ICONIC BLACK ROBLOX TOP HAT with Crimson Ribbon (lifts smoothly on hatLift!) */}
          {topHat ? (
            <group position={[0, 0.2 + hatLift * 0.48, hatLift * -0.1]} rotation={[-hatLift * 0.38, 0, hatLift * 0.22]}>
              {/* Wide Brim */}
              <mesh material={plastic("#0d0f16", "#000000", 0, 0.28)}>
                <cylinderGeometry args={[0.38, 0.38, 0.045, 24]} />
              </mesh>
              {/* Tall Cylinder Crown */}
              <mesh position={[0, 0.24, 0]} material={plastic("#10121a", "#000000", 0, 0.28)}>
                <cylinderGeometry args={[0.25, 0.23, 0.44, 24]} />
              </mesh>
              {/* Crimson Hat Band */}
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

// ---------------------------------------------------------------- Dark Foggy Roblox Night Street (Exterior)
const LurkerStreet: React.FC<{ lampFlicker: number }> = ({ lampFlicker }) => (
  <group>
    {/* Wet dark studded road */}
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#181e2b", 26, 20, true)}>
      <planeGeometry args={[24, 28]} />
    </mesh>
    {/* Sidewalks */}
    <mesh position={[-3.2, 0.06, 0]} material={studsMat("#353e52", 4, 24, true)}>
      <boxGeometry args={[3.2, 0.12, 28]} />
    </mesh>
    <mesh position={[3.2, 0.06, 0]} material={studsMat("#353e52", 4, 24, true)}>
      <boxGeometry args={[3.2, 0.12, 28]} />
    </mesh>

    {/* Flanking dark Roblox townhouses */}
    {[-6.5, 6.5].map((x) =>
      [-8, -1, 6, 13].map((z, i) => (
        <group key={`${x}_${z}`} position={[x, 0.12, z]}>
          <RB s={[4.2, 5.4 + (i % 2) * 0.9, 5.6]} r={0.04} m={plastic("#1b2130")} p={[0, 2.7, 0]} />
          <RB s={[0.1, 0.9, 0.85]} r={0.02} m={clay("#ffda7a", "#d99b26", i === 1 ? 0.9 : 0.15, 0.2)} p={[x < 0 ? 2.12 : -2.12, 2.6, 0]} />
        </group>
      )),
    )}

    {/* Flickering Blocky Roblox Streetlamps */}
    {[-1.7, 1.7].map((lx, sIdx) =>
      [-7.5, 0.5, 8.5].map((lz, i) => {
        const lit = i === 1 && sIdx === 0 ? lampFlicker : 1;
        return (
          <group key={`${lx}_${lz}`} position={[lx, 0.12, lz]}>
            <RB s={[0.2, 0.35, 0.2]} r={0.02} m={plastic("#1b202d")} p={[0, 0.17, 0]} />
            <RB s={[0.12, 3.8, 0.12]} r={0.02} m={plastic("#222938")} p={[0, 2.0, 0]} />
            <RB s={[0.75, 0.11, 0.12]} r={0.02} m={plastic("#222938")} p={[lx < 0 ? 0.32 : -0.32, 3.86, 0]} />
            <RB
              s={[0.34, 0.18, 0.34]}
              r={0.04}
              m={clay("#fff2b8", "#ffcb57", 2.4 * lit, 0.1)}
              p={[lx < 0 ? 0.62 : -0.62, 3.74, 0]}
            />
            {lz <= 1 && lz >= -8 ? (
              <pointLight
                position={[lx < 0 ? 0.62 : -0.62, 3.3, 0]}
                color="#ffcf6b"
                intensity={2.4 * lit}
                distance={9.5}
              />
            ) : null}
          </group>
        );
      }),
    )}

    {/* Sam's Porch at z = -10.5 */}
    <group position={[0, 0.12, -10.6]}>
      <mesh position={[0, 0.22, 0.8]} material={studsMat("#5b4232", 6, 3, true)}>
        <boxGeometry args={[4.4, 0.44, 2.0]} />
      </mesh>
      <RB s={[5.2, 4.4, 2.2]} r={0.04} m={plastic("#283042")} p={[0, 2.2, -0.9]} />
      <RB s={[1.1, 2.1, 0.12]} r={0.02} m={plastic("#472a1c")} p={[0, 1.48, 0.22]} />
      <RB s={[0.68, 0.9, 0.14]} r={0.01} m={clay("#d8e6ff", "#8fb8ff", 0.55, 0.3)} p={[0, 1.72, 0.23]} />
      <pointLight position={[0, 2.5, 0.85]} color="#ffcb70" intensity={2.2} distance={6.5} />
    </group>
  </group>
);

// ---------------------------------------------------------------- Sam's Dark Roblox Interior Entryway + Kitchen Door
const LurkerHallway: React.FC<{
  kitchenOpen: number; // 0 = closed, 1 = creaked wide open
  lightsOut: number;
  showFloorNote: boolean;
}> = ({ kitchenOpen, lightsOut, showFloorNote }) => {
  const dim = 1 - lightsOut * 0.94;
  return (
    <group>
      {/* Studded hardwood floor */}
      <mesh position={[0, 0, -1.2]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#423025", 5, 10, true)}>
        <planeGeometry args={[3.4, 7.6]} />
      </mesh>
      {/* Ceiling & Side Walls */}
      <RB s={[3.6, 0.12, 7.8]} r={0.01} m={plastic("#1b202c")} p={[0, 2.86, -1.2]} />
      <RB s={[0.14, 2.9, 7.8]} r={0.01} m={plastic("#252d3e")} p={[-1.65, 1.45, -1.2]} />
      <RB s={[0.14, 2.9, 7.8]} r={0.01} m={plastic("#252d3e")} p={[1.65, 1.45, -1.2]} />

      {/* Front Wall (z = +2.4) with Locked Door & Translucent Frosted Glass Window! */}
      <RB s={[1.15, 2.9, 0.16]} r={0.01} m={plastic("#252d3e")} p={[-1.12, 1.45, 2.4]} />
      <RB s={[1.15, 2.9, 0.16]} r={0.01} m={plastic("#252d3e")} p={[1.12, 1.45, 2.4]} />
      <RB s={[1.2, 0.65, 0.16]} r={0.01} m={plastic("#252d3e")} p={[0, 2.58, 2.4]} />
      {/* Door bottom half */}
      <RB s={[1.12, 1.15, 0.1]} r={0.01} m={plastic("#3c261b")} p={[0, 0.62, 2.38]} />
      {/* Door side stiles around window */}
      <RB s={[0.16, 1.15, 0.1]} r={0.01} m={plastic("#3c261b")} p={[-0.48, 1.72, 2.38]} />
      <RB s={[0.16, 1.15, 0.1]} r={0.01} m={plastic("#3c261b")} p={[0.48, 1.72, 2.38]} />
      {/* Translucent Frosted Glass Pane (lets The Lurker outside shine clearly through!) */}
      <mesh position={[0, 1.72, 2.38]}>
        <planeGeometry args={[0.8, 1.05]} />
        <meshStandardMaterial color="#a8c4e8" transparent opacity={0.22} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Brass Deadbolt Lock */}
      <RB s={[0.1, 0.1, 0.08]} r={0.02} m={plastic("#d4a846")} p={[-0.42, 1.06, 2.32]} />

      {/* Crumpled white warning note sliding under front door gap (right-side up!) */}
      {showFloorNote ? (
        <group position={[0.04, 0.018, 1.85]} rotation={[-Math.PI / 2, 0, Math.PI + 0.16]}>
          <Plane w={0.34} h={0.34} m={basic("lk_note_fl", lurkerNoteTex())} />
          <pointLight position={[0, 0, 0.35]} color="#fff5d6" intensity={0.85 * dim} distance={1.5} />
        </group>
      ) : null}

      {/* Back Wall (z = -4.6) with CREAKING KITCHEN DOORWAY */}
      <RB s={[1.15, 2.9, 0.16]} r={0.01} m={plastic("#222838")} p={[-1.12, 1.45, -4.6]} />
      <RB s={[1.15, 2.9, 0.16]} r={0.01} m={plastic("#222838")} p={[1.12, 1.45, -4.6]} />
      <RB s={[1.2, 0.65, 0.16]} r={0.01} m={plastic("#222838")} p={[0, 2.58, -4.6]} />
      {/* Pitch-black kitchen interior behind doorway */}
      <RB s={[3.4, 2.9, 3.2]} r={0.01} m={plastic("#050408")} p={[0, 1.45, -6.3]} />
      {/* Hinged Kitchen Door swinging open */}
      <group position={[-0.54, 1.12, -4.58]} rotation={[0, kitchenOpen * 1.15, 0]}>
        <RB s={[1.08, 2.24, 0.08]} r={0.01} m={plastic("#34241c")} p={[0.54, 0, 0]} />
      </group>

      {/* Hallway Ceiling Lamp + Porch Key Light (illuminates Lurker face!) + Ominous Crimson Kitchen Spill */}
      <pointLight position={[0, 2.6, 0.5]} color="#9cb6e0" intensity={1.7 * dim} distance={6.5} />
      <pointLight position={[0, 2.35, 2.55]} color="#ffe29e" intensity={2.8 * dim} distance={5.5} />
      <pointLight position={[0, 2.2, -3.3]} color="#ff6078" intensity={2.1 * dim} distance={5.8} />
      <pointLight position={[0, 1.85, -4.9]} color="#ff2a46" intensity={Math.max(0.3, kitchenOpen) * 3.8 * (lightsOut > 0.5 ? 0.14 : 1)} distance={6.2} />
    </group>
  );
};

// ---------------------------------------------------------------- Safe-Zone Tuned Cameras
function getCam(shot: RobloxLurkerShot, p: number): Cam {
  const ease = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "rl-hook-street":
      // Ominous night street looking toward towering yellow Lurker under streetlamp!
      return lerpCam([v(0.25, 1.65, 5.2), v(0, 1.55, -2.5), 48], [v(0.1, 1.58, 3.9), v(0, 1.55, -2.5), 44], ease);
    case "rl-sam-walk":
      // Sam walking nervously toward camera along studded sidewalk
      return lerpCam([v(-0.4, 1.48, 4.4), v(-1.6, 1.32, 1.8), 46], [v(-0.55, 1.46, 3.9), v(-1.6, 1.32, 1.8), 43], ease);
    case "rl-lurker-still":
      // Over Sam's shoulder looking back at The Lurker frozen solid under streetlamp!
      return lerpCam([v(-1.15, 1.55, 2.8), v(0.1, 1.55, -3.5), 46], [v(-1.05, 1.54, 1.9), v(0.1, 1.55, -3.5), 42], ease);
    case "rl-phone-cam":
      // Crisp close-up of Sam's glowing phone selfie-cam showing The Lurker jumping 30ft closer!
      return lerpCam([v(-1.6, 1.44, 2.95), v(-1.6, 1.38, 2.22), 38], [v(-1.6, 1.42, 2.82), v(-1.6, 1.38, 2.22), 35], ease);
    case "rl-lurker-closer":
      // Towering low-angle terror shot: The Lurker looming HUGE right behind Sam!
      return lerpCam([v(0.35, 1.28, 3.15), v(0, 1.68, 0.3), 50], [v(0.15, 1.36, 2.6), v(0, 1.72, 0.3), 46], ease);
    case "rl-sam-sprint":
      // Dynamic front tracking shot as Sam sprints desperately down the wet street!
      return lerpCam([v(-0.45, 1.35, -3.5), v(-1.2, 1.25, -0.8), 48], [v(-0.2, 1.32, -4.1), v(-1.2, 1.25, -0.8), 45], ease);
    case "rl-porch-door":
      // Sam rushing onto his studded front porch & slamming the door!
      return lerpCam([v(1.8, 1.6, -7.2), v(0, 1.35, -10.0), 50], [v(1.3, 1.55, -7.8), v(0, 1.35, -10.0), 46], ease);
    case "rl-inside-lock":
      // Inside dark entryway: Sam leaning panting against locked door
      return lerpCam([v(-0.45, 1.46, 0.2), v(0, 1.38, 1.95), 46], [v(-0.28, 1.44, 0.45), v(0, 1.38, 1.95), 42], ease);
    case "rl-note-floor":
      // Tilting down to crumpled handwritten note sliding under the front door!
      return lerpCam([v(0.15, 1.15, 0.72), v(0.04, 0.08, 1.85), 42], [v(0.08, 0.92, 1.08), v(0.04, 0.06, 1.85), 38], ease);
    case "rl-lurker-glass":
      // Looking toward front door frosted glass — The Lurker pointing urgently past Sam!
      return lerpCam([v(0.22, 1.62, 0.45), v(0, 1.76, 3.15), 48], [v(0.1, 1.66, 0.85), v(0, 1.78, 3.15), 44], ease);
    case "rl-lurker-whisper":
      // Framed cleanly below top callout showing Lurker eyes + yellow sleeve + silver watch!
      return lerpCam([v(-0.24, 2.02, 0.45), v(0, 2.05, 3.05), 48], [v(-0.14, 2.06, 0.72), v(0, 2.08, 3.05), 44], ease);
    case "rl-hat-lift":
      // THE TWIST REVEAL: close on brightly lit Lurker outside glass lifting top hat -> Sam's OWN scarred yellow face!
      return lerpCam([v(0.14, 2.22, 0.78), v(0, 2.24, 3.05), 44], [v(0.05, 2.24, 1.12), v(0, 2.24, 3.05), 40], ease);
    case "rl-note-read":
      // High-res close-up of crumpled note cleanly inside 9:16 safe zone with hands visible on sides!
      return lerpCam([v(0, 1.24, 0.24), v(0, 1.2, 1.2), 44], [v(0, 1.24, 0.36), v(0, 1.2, 1.2), 40], ease);
    case "rl-sam-realize":
      // Terrified close-up on Sam realizing The Lurker was trying to SAVE him!
      return lerpCam([v(0.32, 1.48, 0.48), v(0, 1.42, 1.8), 44], [v(0.18, 1.46, 0.72), v(0, 1.42, 1.8), 40], ease);
    case "rl-kitchen-door":
      // Turning 180° down the dark crimson-lit hallway: kitchen door creaks open revealing glowing red eyes!
      return lerpCam([v(0, 1.52, -0.6), v(0, 1.42, -4.8), 52], [v(0, 1.5, -1.75), v(0, 1.45, -4.8), 46], ease);
    case "rl-dark-cta":
      // Pitch black void: camera aimed slightly up so glowing crimson eyes + eerie smile hover cleanly BELOW upper-third CTA!
      return lerpCam([v(0, 1.72, -1.6), v(0, 2.24, -4.7), 50], [v(0, 1.78, -2.35), v(0, 2.34, -4.7), 46], ease);
  }
}

export const RobloxLurkerScene3D: React.FC<{
  shot: RobloxLurkerShot;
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

  const isInterior = [
    "rl-inside-lock",
    "rl-note-floor",
    "rl-lurker-glass",
    "rl-lurker-whisper",
    "rl-hat-lift",
    "rl-note-read",
    "rl-sam-realize",
    "rl-kitchen-door",
    "rl-dark-cta",
  ].includes(shot);

  // Flickering streetlamp on exterior horror beat
  const lampFlicker =
    shot === "rl-lurker-closer" && Math.sin(t * 28) > 0.65 ? 0.15 : 1;

  // Lights snap out during rl-dark-cta at beat[0] (2.0s dead silence!)
  const lightsOut = shot === "rl-dark-cta" ? (t >= b(0, 0.25) ? 1 : 0) : 0;
  const kitchenOpen = shot === "rl-kitchen-door" ? 0.18 + ramp(b(0, 0.15), 1.35) * 0.82 : shot === "rl-dark-cta" ? 1 : 0;
  const hatLift = shot === "rl-hat-lift" ? ramp(b(0, 0.2), 1.15) : 0;

  const skyBg = isInterior ? (lightsOut > 0.5 ? "#020205" : "#0b0e18") : "#090d1a";

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: skyBg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />

      <ambientLight intensity={lightsOut > 0.5 ? 0.04 : isInterior ? 0.42 : 0.44} color="#7c96c8" />
      <hemisphereLight args={["#6b88c4", "#101420", lightsOut > 0.5 ? 0.04 : 0.55]} />
      <fog attach="fog" args={[skyBg, isInterior ? 6 : 8, isInterior ? 16 : 22]} />

      {!isInterior ? (
        <>
          <LurkerStreet lampFlicker={lampFlicker} />

          {/* THE LURKER on exterior shots (with warm streetlamp rim so yellow coat pops!) */}
          {shot === "rl-hook-street" || shot === "rl-lurker-still" || shot === "rl-lurker-closer" ? (
            <group>
              <RobloxChar
                position={[0, 0.12, shot === "rl-lurker-closer" ? 0.3 : -2.6]}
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
                armLRot={[0.08, 0, 0.1]}
                armRRot={[0.08, 0, -0.1]}
                t={t}
              />
              <pointLight
                position={[0, 2.1, shot === "rl-lurker-closer" ? 1.4 : -1.2]}
                color="#ffe082"
                intensity={2.4 * lampFlicker}
                distance={5.5}
              />
            </group>
          ) : null}

          {/* SAM on exterior shots */}
          {shot === "rl-sam-walk" || shot === "rl-lurker-still" ? (
            <RobloxChar
              position={[-1.6, 0.12, 1.8]}
              rotation={[0, shot === "rl-lurker-still" ? Math.PI : 0.2, 0]}
              scale={[0.92, 0.92, 0.92]}
              skin="#f5cd47"
              torso="#c82834"
              pants="#232c42"
              hair="#191a22"
              face={(faces?.sam as LurkerFace) ?? "nervous"}
              silverWatch
              walkPhase={shot === "rl-sam-walk" ? t * 6.5 : 0}
              walkAmp={shot === "rl-sam-walk" ? 0.65 : 0}
              talk={samTalk}
              t={t}
            />
          ) : null}

          {/* SAM Sprinting */}
          {shot === "rl-sam-sprint" ? (
            <RobloxChar
              position={[-1.2, 0.12, -0.8]}
              rotation={[0, Math.PI, 0]}
              scale={[0.92, 0.92, 0.92]}
              skin="#f5cd47"
              torso="#c82834"
              pants="#232c42"
              hair="#191a22"
              face="terrified"
              silverWatch
              walkPhase={t * 14}
              walkAmp={1.28}
              talk={samTalk}
              t={t}
            />
          ) : null}

          {/* SAM rushing onto front porch */}
          {shot === "rl-porch-door" ? (
            <RobloxChar
              position={[0, 0.34, -9.85]}
              rotation={[0, Math.PI, 0]}
              scale={[0.92, 0.92, 0.92]}
              skin="#f5cd47"
              torso="#c82834"
              pants="#232c42"
              hair="#191a22"
              face="terrified"
              silverWatch
              walkPhase={t * 11}
              walkAmp={0.9}
              armRRot={[-1.1, 0, -0.15]}
              t={t}
            />
          ) : null}

          {/* Phone Selfie-Cam Shot (jumps 30 feet closer after blink!) */}
          {shot === "rl-phone-cam" ? (
            <group position={[-1.6, 1.38, 2.22]} rotation={[-0.08, 0, 0]}>
              <RB s={[0.24, 0.44, 0.024]} r={0.02} m={plastic("#151822")} />
              <Plane
                w={0.215}
                h={0.39}
                m={basic(
                  `lkp_${t < b(0, 1.3) ? "far" : t < b(0, 1.3) + 0.22 ? "blink" : "close"}`,
                  lurkerPhoneTex(t < b(0, 1.3) ? "far" : t < b(0, 1.3) + 0.22 ? "blink" : "close"),
                )}
                p={[0, 0, 0.015]}
              />
              {/* Sam's blocky left hand + SILVER WATCH CLUE! */}
              <RB s={[0.07, 0.14, 0.06]} r={0.015} m={plastic("#f5cd47")} p={[-0.14, -0.12, 0.02]} />
              <RB s={[0.078, 0.03, 0.07]} r={0.008} m={plastic("#dce4ee", "#9ec5e8", 0.3, 0.2)} p={[-0.14, -0.2, 0.02]} />
              <pointLight position={[0, 0, 0.45]} color="#b4d2ff" intensity={1.1} distance={1.5} />
            </group>
          ) : null}
        </>
      ) : (
        <>
          <LurkerHallway
            kitchenOpen={kitchenOpen}
            lightsOut={lightsOut}
            showFloorNote={shot === "rl-note-floor" || shot === "rl-inside-lock"}
          />

          {/* SAM inside entryway */}
          {shot === "rl-inside-lock" || shot === "rl-sam-realize" ? (
            <RobloxChar
              position={[0, 0, 1.8]}
              rotation={[0, Math.PI, 0]}
              scale={[0.92, 0.92, 0.92]}
              skin="#f5cd47"
              torso="#c82834"
              pants="#232c42"
              hair="#191a22"
              face={(faces?.sam as LurkerFace) ?? "terrified"}
              silverWatch
              talk={samTalk}
              t={t}
            />
          ) : null}

          {/* THE LURKER OUTSIDE THE FROSTED FRONT DOOR GLASS (pointing / whispering / LIFTING TOP HAT!) */}
          {shot === "rl-lurker-glass" || shot === "rl-lurker-whisper" || shot === "rl-hat-lift" ? (
            <RobloxChar
              position={[0, 0, 3.05]}
              rotation={[0, Math.PI, 0]}
              scale={[1.04, 1.32, 1.04]}
              skin="#f4cb48"
              torso="#d49b1e"
              pants="#222633"
              hair="#383c48"
              face={shot === "rl-hat-lift" && hatLift > 0.3 ? "older-sam" : "shadow-eyes"}
              topHat
              hatLift={hatLift}
              silverWatch
              redCuff
              armLRot={
                shot === "rl-hat-lift"
                  ? [-2.1 - hatLift * 0.55, 0, 0.22]
                  : shot === "rl-lurker-whisper"
                    ? [-1.65, 0.15, 0.18]
                    : [-1.45, 0, 0.12]
              }
              armRRot={shot === "rl-lurker-glass" ? [-1.52, -0.15, -0.1] : [-0.45, 0, -0.1]}
              talk={lurkerTalk}
              t={t}
            />
          ) : null}

          {/* Handwritten Note Close-Up in Sam's Hands ("DON'T GO INSIDE... — YOU (2029)") */}
          {shot === "rl-note-read" ? (
            <group position={[0, 1.28, 1.2]} rotation={[0.08, Math.PI, 0]}>
              <Plane w={0.34} h={0.34} m={basic("lk_note_cu", lurkerNoteTex())} />
              <RB s={[0.075, 0.14, 0.055]} r={0.015} m={plastic("#f5cd47")} p={[-0.18, -0.06, 0.02]} />
              <RB s={[0.075, 0.14, 0.055]} r={0.015} m={plastic("#f5cd47")} p={[0.18, -0.06, 0.02]} />
              <pointLight position={[0, 0.15, 0.45]} color="#fff5db" intensity={1.35} distance={1.8} />
            </group>
          ) : null}

          {/* THE SHADOWY KITCHEN ENTITY WITH GLOWING RED EYES (Climax & Dark CTA!) */}
          {shot === "rl-kitchen-door" || shot === "rl-dark-cta" ? (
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
      )}
    </ThreeCanvas>
  );
};
