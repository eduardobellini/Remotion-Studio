import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, mulberry32 } from "./SpaceScene3D";
import { Cam, RB, TalkWindow, V3, canvasTex, clay, lerpCam, talkAmp } from "./BusScene3D";
import { Plane, basic } from "./CidaScene3D";
import { Lv2Face, PorchKeyCloseUp, RobloxChar, neonSignTex, plastic, stopSignTex, studsMat } from "./RobloxLurkerV2Scene3D";

/**
 * "The Lurker V3" — rich-world chase (VIRAL_PLAYBOOK 10.10 + 10.12).
 * World rule: the tall man in the top hat is Sam from the future (same silver watch, scarred face).
 * Something is waiting in Sam's kitchen tonight, so he keeps standing between Sam and his house.
 * Six micro-locations, each full of props: downtown street -> back alley (fire escape, laundry,
 * low brick wall the Lurker runs behind) -> Maple St corner (traffic light, sign, truck) ->
 * residential front yard (picket fence, gate, porch) -> porch key close-up -> furnished hallway.
 */

export type RobloxLurkerV3Shot =
  | "lv3-street-walk"
  | "lv3-street-pov"
  | "lv3-alley-turn"
  | "lv3-alley-run"
  | "lv3-alley-wall"
  | "lv3-alley-end"
  | "lv3-corner-block"
  | "lv3-corner-face"
  | "lv3-corner-around"
  | "lv3-yard-sprint"
  | "lv3-key"
  | "lv3-bolt"
  | "lv3-made-it"
  | "lv3-glass"
  | "lv3-note-slide"
  | "lv3-whisper"
  | "lv3-note-read"
  | "lv3-handwriting"
  | "lv3-hat-lift"
  | "lv3-face"
  | "lv3-realize"
  | "lv3-kitchen"
  | "lv3-dark";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- textures
function signTex(key: string, text: string, bg: string, fg: string, glow: string, w = 512, h = 160, font = 84): THREE.Texture {
  return canvasTex(`lv3_sign_${key}`, w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 8;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg;
    g.shadowColor = glow;
    g.shadowBlur = 24;
    g.font = `900 ${font}px Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

function windowsTex(key: string, cols: number, rows: number, seed: number, wall: string, lit = "#ffd98a"): THREE.Texture {
  return canvasTex(`lv3_win_${key}`, 512, 512, (g) => {
    const rnd = mulberry32(seed);
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 512);
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const on = rnd() > 0.45;
        g.fillStyle = "#1a1d26";
        g.fillRect(c * cw + cw * 0.18, r * rh + rh * 0.18, cw * 0.64, rh * 0.62);
        if (on) {
          g.fillStyle = rnd() > 0.7 ? "#9fd3ff" : lit;
          g.fillRect(c * cw + cw * 0.22, r * rh + rh * 0.22, cw * 0.56, rh * 0.54);
          g.fillStyle = "rgba(0,0,0,0.25)";
          g.fillRect(c * cw + cw * 0.49, r * rh + rh * 0.22, cw * 0.04, rh * 0.54);
        }
      }
    }
  });
}

let wallpaperCache: THREE.MeshStandardMaterial | null = null;
function wallpaperMat(): THREE.MeshStandardMaterial {
  if (!wallpaperCache) {
    const tex = canvasTex("lv3_wallpaper", 256, 256, (g) => {
      g.fillStyle = "#3d5072";
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = "#4a6089";
      for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 26, 256);
      g.fillStyle = "rgba(230,215,170,0.35)";
      for (let x = 45; x < 256; x += 64) {
        for (let y = 20; y < 256; y += 64) {
          g.beginPath();
          g.arc(x, y, 6, 0, Math.PI * 2);
          g.fill();
        }
      }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 3.5);
    wallpaperCache = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  }
  return wallpaperCache;
}

const HAND = "'Segoe Print', 'Comic Sans MS', Arial, sans-serif";

function noteFrontTex(): THREE.Texture {
  return canvasTex("lv3_note_front", 768, 768, (g) => {
    g.fillStyle = "#f1ead6";
    g.fillRect(0, 0, 768, 768);
    g.strokeStyle = "rgba(90,120,170,0.25)";
    g.lineWidth = 3;
    for (let y = 120; y < 740; y += 70) {
      g.beginPath();
      g.moveTo(40, y);
      g.lineTo(728, y);
      g.stroke();
    }
    g.strokeStyle = "rgba(40,30,20,0.16)";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(0, 384);
    g.lineTo(768, 392);
    g.stroke();
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#b91c1c";
    g.font = `900 92px ${HAND}`;
    g.fillText("IT'S IN", 384, 230);
    g.fillText("YOUR KITCHEN.", 384, 350);
    g.fillStyle = "#16130f";
    g.font = `900 70px ${HAND}`;
    g.fillText("GET OUT.", 384, 500);
    g.font = `italic 900 64px ${HAND}`;
    g.fillText("— S.", 560, 640);
  });
}

function noteBackTex(): THREE.Texture {
  return canvasTex("lv3_note_back", 256, 256, (g) => {
    g.fillStyle = "#e6dcc3";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(40,30,20,0.25)";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 128);
    g.lineTo(256, 132);
    g.moveTo(126, 0);
    g.lineTo(130, 256);
    g.stroke();
  });
}

function listTex(): THREE.Texture {
  return canvasTex("lv3_list", 512, 640, (g) => {
    g.fillStyle = "#fbf6e4";
    g.fillRect(0, 0, 512, 640);
    g.fillStyle = "#facc15";
    g.fillRect(0, 0, 512, 70);
    g.strokeStyle = "rgba(90,120,170,0.3)";
    g.lineWidth = 3;
    for (let y = 150; y < 620; y += 80) {
      g.beginPath();
      g.moveTo(30, y);
      g.lineTo(482, y);
      g.stroke();
    }
    g.fillStyle = "#16130f";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.font = `900 60px ${HAND}`;
    g.fillText("milk", 60, 130);
    g.fillText("eggs", 60, 210);
    g.fillText("call mom", 60, 290);
    g.fillStyle = "#b91c1c";
    g.fillText("KITCHEN light?", 60, 370);
    g.fillStyle = "#16130f";
    g.font = `italic 900 58px ${HAND}`;
    g.fillText("— S.", 300, 520);
  });
}

// ---------------------------------------------------------------- small props
export const Lamp: React.FC<{ p: V3; side: 1 | -1; on?: boolean; flick?: number; color?: string }> = ({ p, side, on = true, flick = 1, color = "#ffcf6b" }) => (
  <group position={p}>
    <RB s={[0.14, 4.0, 0.14]} r={0.02} m={plastic("#222938")} p={[0, 2.0, 0]} />
    <RB s={[0.9, 0.12, 0.12]} r={0.02} m={plastic("#222938")} p={[side * 0.4, 4.0, 0]} />
    <RB s={[0.4, 0.2, 0.4]} r={0.05} m={clay(on ? "#fff2b8" : "#22252e", on ? "#ffcb57" : "#000000", on ? 2.4 * flick : 0, 0.1)} p={[side * 0.78, 3.86, 0]} />
    {on ? <pointLight position={[side * 0.78, 3.4, 0]} color={color} intensity={3.2 * flick} distance={11} /> : null}
  </group>
);

export const Car: React.FC<{ p: V3; rotY?: number; body: string; roof: string; taxi?: boolean; lightsOn?: boolean }> = ({ p, rotY = 0, body, roof, taxi = false, lightsOn = false }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RB s={[1.6, 0.58, 3.4]} r={0.06} m={plastic(body, "#000000", 0, 0.25)} p={[0, 0.52, 0]} />
    <RB s={[1.42, 0.52, 1.8]} r={0.06} m={plastic(roof, "#000000", 0, 0.25)} p={[0, 1.03, -0.15]} />
    <RB s={[1.26, 0.38, 0.08]} r={0.02} m={plastic("#1e293b", "#38bdf8", 0.1, 0.15)} p={[0, 1.03, 0.76]} />
    <RB s={[1.26, 0.38, 0.08]} r={0.02} m={plastic("#1e293b", "#38bdf8", 0.1, 0.15)} p={[0, 1.03, -1.06]} />
    <RB s={[0.08, 0.34, 1.5]} r={0.02} m={plastic("#1e293b", "#38bdf8", 0.08, 0.15)} p={[0.72, 1.03, -0.15]} />
    <RB s={[0.08, 0.34, 1.5]} r={0.02} m={plastic("#1e293b", "#38bdf8", 0.08, 0.15)} p={[-0.72, 1.03, -0.15]} />
    <RB s={[0.32, 0.16, 0.08]} r={0.02} m={clay("#ff3b5c", "#ff1f42", 2.2, 0.1)} p={[-0.52, 0.56, 1.71]} />
    <RB s={[0.32, 0.16, 0.08]} r={0.02} m={clay("#ff3b5c", "#ff1f42", 2.2, 0.1)} p={[0.52, 0.56, 1.71]} />
    <RB s={[0.32, 0.16, 0.08]} r={0.02} m={clay("#fff7d6", "#ffe9a8", lightsOn ? 2.4 : 0.4, 0.1)} p={[-0.52, 0.56, -1.71]} />
    <RB s={[0.32, 0.16, 0.08]} r={0.02} m={clay("#fff7d6", "#ffe9a8", lightsOn ? 2.4 : 0.4, 0.1)} p={[0.52, 0.56, -1.71]} />
    {taxi ? <RB s={[0.6, 0.2, 0.3]} r={0.04} m={clay("#fff3b0", "#facc15", 1.6, 0.2)} p={[0, 1.4, -0.15]} /> : null}
    {[-0.78, 0.78].map((wx) =>
      [-1.05, 1.05].map((wz) => <RB key={`${wx}_${wz}`} s={[0.26, 0.46, 0.46]} r={0.09} m={plastic("#111318")} p={[wx, 0.24, wz]} />),
    )}
  </group>
);

export const Tree: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={[s, s, s]}>
    <RB s={[0.9, 0.3, 0.9]} r={0.04} m={plastic("#4b5160")} p={[0, 0.15, 0]} />
    <RB s={[0.22, 2.2, 0.22]} r={0.04} m={plastic("#5b3a24")} p={[0, 1.3, 0]} />
    <RB s={[1.5, 1.2, 1.5]} r={0.3} m={plastic("#1f6b3a")} p={[0, 2.7, 0]} />
    <RB s={[1.1, 0.9, 1.1]} r={0.28} m={plastic("#26834a")} p={[0.1, 3.4, 0.05]} />
  </group>
);

export const Hydrant: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <RB s={[0.3, 0.6, 0.3]} r={0.08} m={plastic("#c81e2b")} p={[0, 0.3, 0]} />
    <RB s={[0.46, 0.12, 0.14]} r={0.04} m={plastic("#a3161f")} p={[0, 0.42, 0]} />
    <RB s={[0.22, 0.14, 0.22]} r={0.08} m={plastic("#e5e7eb")} p={[0, 0.66, 0]} />
  </group>
);

const Mailbox: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RB s={[0.62, 1.0, 0.56]} r={0.1} m={plastic("#1d4ed8")} p={[0, 0.72, 0]} />
    <RB s={[0.5, 0.06, 0.2]} r={0.02} m={plastic("#0f172a")} p={[0, 1.0, 0.29]} />
    <RB s={[0.08, 0.3, 0.08]} r={0.02} m={plastic("#1e293b")} p={[-0.22, 0.1, 0]} />
    <RB s={[0.08, 0.3, 0.08]} r={0.02} m={plastic("#1e293b")} p={[0.22, 0.1, 0]} />
  </group>
);

export const Bench: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <RB s={[1.6, 0.1, 0.5]} r={0.02} m={plastic("#7a4a2a")} p={[0, 0.5, 0]} />
    <RB s={[1.6, 0.45, 0.08]} r={0.02} m={plastic("#7a4a2a")} p={[0, 0.85, -0.22]} />
    <RB s={[0.1, 0.5, 0.45]} r={0.02} m={plastic("#2b2f3a")} p={[-0.7, 0.25, 0]} />
    <RB s={[0.1, 0.5, 0.45]} r={0.02} m={plastic("#2b2f3a")} p={[0.7, 0.25, 0]} />
  </group>
);

export const Bin: React.FC<{ p: V3; c?: string; tipped?: number }> = ({ p, c = "#1f5c3a", tipped = 0 }) => (
  <group position={p} rotation={[0, 0, tipped * 1.45]}>
    <RB s={[0.6, 0.86, 0.6]} r={0.04} m={plastic(c)} p={[0, 0.43, 0]} />
    <RB s={[0.66, 0.1, 0.66]} r={0.03} m={plastic("#143d26")} p={[0, 0.9, 0]} />
  </group>
);

export const Puddle: React.FC<{ p: V3; w: number; d: number; glow?: string }> = ({ p, w, d, glow = "#38bdf8" }) => (
  <RB s={[w, 0.014, d]} r={0.005} m={plastic("#1d2f4a", glow, 0.22, 0.05)} p={p} />
);

/** light rain: slanted streaks in a box around `center`, positions are a pure function of t (deterministic) */
const RAIN_N = 1400;
const RAIN_BASE = (() => {
  const rnd = mulberry32(4242);
  return Array.from({ length: RAIN_N }, () => [rnd(), rnd(), rnd(), 0.7 + rnd() * 0.6] as const);
})();
export const Rain: React.FC<{ center: THREE.Vector3; t: number; size?: [number, number, number]; opacity?: number }> = ({ center, t, size = [12, 9, 14], opacity = 0.42 }) => {
  const [sx, sy, sz] = size;
  const geo = React.useMemo(() => {
    const arr = new Float32Array(RAIN_N * 6);
    const cx = Math.round(center.x);
    const cz = Math.round(center.z);
    for (let i = 0; i < RAIN_N; i++) {
      const [ax, ay, az, sp] = RAIN_BASE[i];
      const fall = (ay * sy + t * 9 * sp) % sy;
      const y = sy - fall;
      const x = cx + (ax - 0.5) * sx + (y - sy / 2) * 0.06;
      const z = cz + (az - 0.5) * sz;
      arr.set([x, y, z, x - 0.025, y - 0.42 * sp, z], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [center.x, center.z, t, sx, sy, sz]);
  React.useEffect(() => () => geo.dispose(), [geo]);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#b9cdf0" transparent opacity={opacity} depthWrite={false} />
    </lineSegments>
  );
};

/** background pedestrian: an ordinary Roblox person who never notices the Lurker */
const Npc: React.FC<{ p: V3; rotY: number; torso: string; pants: string; hair: string; t: number; walk?: number; skin?: string; armR?: V3 }> = ({ p, rotY, torso, pants, hair, t, walk = 0, skin = "#f5cd47", armR }) => (
  <RobloxChar position={p} rotation={[0, rotY, 0]} scale={[0.9, 0.9, 0.9]} skin={skin} torso={torso} pants={pants} hair={hair} face="relief" walkPhase={t * 6} walkAmp={walk} armRRot={armR} t={t} />
);

const Sky: React.FC<{ moon?: boolean }> = ({ moon = true }) => (
  <group>
    {moon ? (
      <mesh position={[-18, 26, -70]} material={clay("#f4f1de", "#f4f1de", 1.4, 0.4)}>
        <sphereGeometry args={[3.2, 24, 16]} />
      </mesh>
    ) : null}
    {[-30, -22, -14, -6, 2, 10, 18, 26, 34].map((x, i) => {
      const h = 10 + ((i * 7) % 5) * 4;
      return (
        <group key={x}>
          <RB s={[7.5, h, 4]} r={0.05} m={plastic("#151a27")} p={[x, h / 2, -78]} />
          <Plane w={7.0} h={h - 1} m={basic(`lv3_sky_${i}`, windowsTex(`sky_${i}`, 6, 8, 100 + i, "#151a27"))} p={[x, h / 2, -75.9]} />
        </group>
      );
    })}
  </group>
);

/** facade with lit upper windows; faces +x (side=1) or -x (side=-1) at position x, spanning z0..z1 */
const SideBuilding: React.FC<{ x: number; z0: number; z1: number; h: number; color: string; side: 1 | -1; seed: number }> = ({ x, z0, z1, h, color, side, seed }) => {
  const len = Math.abs(z0 - z1);
  const zc = (z0 + z1) / 2;
  return (
    <group>
      <RB s={[5, h, len]} r={0.04} m={plastic(color)} p={[x - side * 2.5, h / 2, zc]} />
      <Plane
        w={len - 0.4}
        h={h - 4}
        m={basic(`lv3_sb_${seed}`, windowsTex(`sb_${seed}`, Math.max(2, Math.round(len / 1.6)), Math.max(2, Math.round((h - 4) / 1.6)), seed, color))}
        p={[x + side * 0.02, 4 + (h - 4) / 2 - 0.2, zc]}
        rot={[0, (side * Math.PI) / 2, 0]}
      />
      <RB s={[0.25, 0.3, len]} r={0.02} m={plastic("#11141c")} p={[x + side * 0.08, h, zc]} />
    </group>
  );
};

/** ground-floor shop front (sign, glowing window, awning) on a side building */
const ShopFront: React.FC<{ x: number; zc: number; w: number; side: 1 | -1; sign: THREE.Texture; signKey: string; glass: string; glow: string; awning?: string }> = ({
  x,
  zc,
  w,
  side,
  sign,
  signKey,
  glass,
  glow,
  awning,
}) => (
  <group>
    <RB s={[0.12, 2.1, w - 0.8]} r={0.02} m={clay(glass, glow, 0.9, 0.2)} p={[x + side * 0.06, 1.35, zc]} />
    <RB s={[0.16, 2.4, 0.12]} r={0.02} m={plastic("#11141c")} p={[x + side * 0.1, 1.4, zc - w / 2 + 0.4]} />
    <RB s={[0.16, 2.4, 0.12]} r={0.02} m={plastic("#11141c")} p={[x + side * 0.1, 1.4, zc + w / 2 - 0.4]} />
    {awning ? <RB s={[1.0, 0.24, w - 0.3]} r={0.03} m={plastic(awning)} p={[x + side * 0.55, 2.75, zc]} rot={[0, 0, side * -0.25]} /> : null}
    <Plane w={Math.min(w - 1, 3.6)} h={1.0} m={basic(`lv3_shop_${signKey}`, sign)} p={[x + side * 0.08, 3.4, zc]} rot={[0, (side * Math.PI) / 2, 0]} />
    <pointLight position={[x + side * 1.4, 1.8, zc]} color={glow} intensity={2.4} distance={6} />
  </group>
);

// ---------------------------------------------------------------- ENV 1: downtown street (Sam walks toward -z on the right sidewalk)
const DowntownStreet: React.FC<{ t: number; porchBlink: number }> = ({ t, porchBlink }) => (
  <group>
    <Sky />
    <mesh position={[0, -0.01, -25]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#171c28", 30, 70, true)}>
      <planeGeometry args={[40, 90]} />
    </mesh>
    {/* sidewalks */}
    <RB s={[3.2, 0.14, 80]} r={0.02} m={studsMat("#3a4357", 4, 90, true)} p={[4.6, 0.07, -25]} />
    <RB s={[3.2, 0.14, 80]} r={0.02} m={studsMat("#3a4357", 4, 90, true)} p={[-4.6, 0.07, -25]} />
    {/* lane dashes */}
    {Array.from({ length: 22 }).map((_, i) => (
      <RB key={i} s={[0.16, 0.015, 1.4]} r={0.004} m={plastic("#d6b23a", "#7a5b10", 0.2)} p={[0, 0.01, 8 - i * 3.2]} />
    ))}
    {/* crosswalk far away near the house block */}
    {[-2.4, -1.4, -0.4, 0.6, 1.6, 2.6].map((x) => (
      <RB key={x} s={[0.55, 0.015, 2.4]} r={0.004} m={plastic("#aeb9cc")} p={[x, 0.012, -25.5]} />
    ))}

    {/* LEFT: shops */}
    <SideBuilding x={-6.2} z0={8} z1={-22} h={9} color="#2a3244" side={1} seed={11} />
    <ShopFront x={-6.2} zc={3} w={7} side={1} sign={neonSignTex()} signKey="24h" glass="#b8e6ff" glow="#6ee7ff" awning="#d62839" />
    <ShopFront x={-6.2} zc={-4.5} w={7} side={1} sign={signTex("pizza", "PIZZA", "#2a0b0b", "#ffd166", "#ff7b00")} signKey="pizza" glass="#ffe3b3" glow="#ffb347" awning="#f8f1e7" />
    <ShopFront x={-6.2} zc={-11.5} w={7} side={1} sign={signTex("laundry", "LAUNDRY", "#081a2b", "#7dd3fc", "#38bdf8")} signKey="laundry" glass="#c7ecff" glow="#60a5fa" />
    {/* closed shop with roll-down shutter */}
    <RB s={[0.1, 2.4, 5.5]} r={0.02} m={studsMat("#5b6475", 1, 10, false)} p={[-6.12, 1.3, -18.5]} />
    {/* RIGHT: brick block, alley gap (z -6..-9.5), brick block, then houses */}
    <SideBuilding x={6.2} z0={8} z1={-6} h={8} color="#5a3029" side={-1} seed={21} />
    <SideBuilding x={6.2} z0={-9.5} z1={-22} h={10} color="#4b2b28" side={-1} seed={22} />
    <ShopFront x={6.2} zc={1} w={6} side={-1} sign={signTex("diner", "DINER", "#0b1a12", "#86efac", "#22c55e")} signKey="diner" glass="#d1fae5" glow="#34d399" awning="#14532d" />
    {/* alley mouth bulb + sign */}
    <RB s={[0.26, 0.26, 0.26]} r={0.05} m={clay("#fff3b0", "#fbbf24", 2.4, 0.1)} p={[6.6, 3.2, -7.75]} />
    <pointLight position={[6.8, 2.8, -7.75]} color="#fbbf24" intensity={2.4} distance={6} />
    <RB s={[6, 0.02, 3.4]} r={0.005} m={studsMat("#1b212e", 6, 4, true)} p={[9, 0.02, -7.75]} />
    {/* depth inside the alley mouth: back wall with a lit door, a dumpster silhouette */}
    <RB s={[0.3, 6, 3.6]} r={0.02} m={studsMat("#5a3029", 4, 6, true)} p={[12.1, 3, -7.75]} />
    <RB s={[0.1, 2.0, 1.0]} r={0.02} m={clay("#ffd9a0", "#ffb347", 1.4, 0.2)} p={[11.93, 1.0, -7.4]} />
    <pointLight position={[11.0, 2.2, -7.6]} color="#ffbf6b" intensity={3} distance={8} />
    <RB s={[1.0, 1.1, 1.8]} r={0.04} m={plastic("#1f4e8a")} p={[10.2, 0.55, -8.7]} />
    {/* Sam's house at the end of the block (right side, z -30) */}
    <group position={[9.5, 0, -30]}>
      <RB s={[6, 4.2, 6]} r={0.05} m={plastic("#3b6ea8")} p={[0, 2.1, 0]} />
      <mesh position={[0, 5.2, 0]} rotation={[0, Math.PI / 4, 0]} material={plastic("#2a2f3d")}>
        <coneGeometry args={[4.6, 2.2, 4]} />
      </mesh>
      <RB s={[0.12, 2.0, 1.1]} r={0.02} m={plastic("#4a2b1e")} p={[-3.02, 1.0, 0]} />
      <RB s={[0.12, 1.0, 1.0]} r={0.02} m={clay("#ffe3a3", "#ffb347", 1.2, 0.2)} p={[-3.02, 2.4, -1.8]} />
      <RB s={[0.12, 1.0, 1.0]} r={0.02} m={clay("#ffe3a3", "#ffb347", 1.2, 0.2)} p={[-3.02, 2.4, 1.8]} />
      <RB s={[0.2, 0.2, 0.2]} r={0.05} m={clay("#fff2b8", "#ffcb57", 2.6 * porchBlink, 0.1)} p={[-3.15, 2.3, 0.8]} />
      <pointLight position={[-3.8, 2.3, 0.8]} color="#ffcf6b" intensity={3 * porchBlink} distance={7} />
    </group>
    <group position={[9.5, 0, -40]}>
      <RB s={[6, 4, 7]} r={0.05} m={plastic("#5d7a4a")} p={[0, 2, 0]} />
    </group>
    <group position={[-9.5, 0, -32]}>
      <RB s={[6, 4.4, 7]} r={0.05} m={plastic("#7a6a52")} p={[0, 2.2, 0]} />
      <RB s={[0.12, 1.0, 1.0]} r={0.02} m={clay("#ffe3a3", "#ffb347", 1.0, 0.2)} p={[3.02, 2.4, 1]} />
    </group>

    {/* parked cars */}
    <Car p={[2.4, 0, -2.5]} rotY={Math.PI} body="#b91c1c" roof="#991b1b" />
    <Car p={[2.4, 0, -14]} rotY={Math.PI} body="#eab308" roof="#ca8a04" taxi />
    <Car p={[-2.4, 0, -8]} body="#1d4ed8" roof="#1e40af" />
    <Car p={[-2.4, 0, -21]} body="#e5e7eb" roof="#cbd5e1" />
    {/* street furniture */}
    <Lamp p={[3.4, 0.14, 3]} side={-1} />
    <Lamp p={[3.4, 0.14, -11]} side={-1} />
    <Lamp p={[3.4, 0.14, -19.5]} side={-1} color="#ffe6a8" />
    <Lamp p={[-3.4, 0.14, -2]} side={1} />
    <Lamp p={[-3.4, 0.14, -15]} side={1} />
    <Lamp p={[-3.4, 0.14, -27]} side={1} />
    <Hydrant p={[3.6, 0.14, -4.5]} />
    <Bin p={[5.3, 0.14, 4.2]} />
    <Bin p={[5.3, 0.14, -10.4]} c="#334155" />
    <Bench p={[5.6, 0.14, -15]} rotY={-Math.PI / 2} />
    <Tree p={[-5.2, 0.14, -13.5]} s={0.9} />
    <Tree p={[-5.2, 0.14, -7.5]} />
    <Tree p={[-5.2, 0.14, -20]} />
    <Mailbox p={[-3.9, 0.14, -0.5]} rotY={Math.PI / 2} />
    {/* bus stop */}
    <group position={[-4.7, 0.14, -15.8]}>
      <RB s={[0.9, 2.4, 2.6]} r={0.02} m={plastic("#b8d8f0", "#60a5fa", 0.25, 0.2)} p={[-0.4, 1.2, 0]} />
      <RB s={[1.4, 0.1, 2.8]} r={0.02} m={plastic("#1e293b")} p={[0, 2.45, 0]} />
      <pointLight position={[0.3, 2.0, 0]} color="#bfdbfe" intensity={1.4} distance={4} />
    </group>
    {/* STOP sign at the far corner */}
    <group position={[3.6, 0.14, -24]}>
      <RB s={[0.08, 2.4, 0.08]} r={0.01} m={plastic("#64748b")} p={[0, 1.2, 0]} />
      <Plane w={0.66} h={0.66} m={basic("lv3_stop", stopSignTex())} p={[0, 2.35, 0.06]} />
    </group>
    {/* people who never notice him: waiting for the bus (phone), walking away, smoking by the diner */}
    <Npc p={[-4.2, 0.14, -15.3]} rotY={Math.PI / 2} torso="#0f766e" pants="#1f2937" hair="#3f2a1d" t={t} armR={[-1.3, 0, 0.2]} />
    <Npc p={[-4.0, 0.14, -2 - t * 1.1]} rotY={Math.PI} torso="#7c3aed" pants="#111827" hair="#111111" t={t} walk={0.6} />
    <Npc p={[-4.9, 0.14, -5.5 - t * 0.9]} rotY={Math.PI} torso="#f97316" pants="#334155" hair="#6b4423" t={t} walk={0.55} skin="#c68642" />
    <Npc p={[5.5, 0.14, 3.6]} rotY={-Math.PI / 2 - 0.4} torso="#e5e7eb" pants="#1e3a5f" hair="#1a1a1a" t={t} armR={[-1.9, 0, 0.3]} skin="#8d5524" />
    <Puddle p={[1.1, 0.012, 1.5]} w={1.6} d={1.2} />
    <Puddle p={[-0.8, 0.012, -9]} w={1.2} d={1.8} glow="#fbbf24" />
    <Puddle p={[1.4, 0.012, -17]} w={1.4} d={1.4} />
    {/* steam from a manhole */}
    <mesh position={[-0.9, 0.02, -5]} rotation={[-Math.PI / 2, 0, 0]} material={plastic("#2a2f3a")}>
      <circleGeometry args={[0.5, 20]} />
    </mesh>
    {[0, 1, 2].map((i) => {
      const ph = (t * 0.6 + i / 3) % 1;
      return (
        <mesh key={i} position={[-0.9 + Math.sin(ph * 6 + i) * 0.15, 0.3 + ph * 2.2, -5]}>
          <sphereGeometry args={[0.35 + ph * 0.5, 12, 10]} />
          <meshStandardMaterial color="#9aa7bd" transparent opacity={0.16 * (1 - ph)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

// ---------------------------------------------------------------- ENV 2: back alley (Sam runs toward -z along x = 0)
const BackAlley: React.FC<{ t: number; canFall: number }> = ({ t, canFall }) => {
  const flicker = Math.sin(t * 23) > 0.75 ? 0.35 : 1;
  return (
    <group>
      <Sky moon={false} />
      <mesh position={[0, 0, -2]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#1b212e", 5, 34, true)}>
        <planeGeometry args={[4.2, 34]} />
      </mesh>
      {/* LEFT: tall apartment block with windows */}
      <RB s={[2, 8, 34]} r={0.02} m={studsMat("#6b3d35", 30, 8, true)} p={[-3.1, 4, -2]} />
      <Plane w={30} h={4.4} m={basic("lv3_alley_win", windowsTex("alley_l", 16, 3, 7, "#6b3d35"))} p={[-2.08, 5.6, -2]} rot={[0, Math.PI / 2, 0]} />
      {/* fire escape */}
      {[2.9, 5.1].map((y) => (
        <group key={y} position={[-1.65, y, 1.5]}>
          <RB s={[0.8, 0.08, 3.4]} r={0.01} m={plastic("#3b4252")} />
          <RB s={[0.05, 0.7, 3.4]} r={0.01} m={plastic("#3b4252")} p={[0.4, 0.35, 0]} />
          {[-1.6, -0.8, 0, 0.8, 1.6].map((z) => (
            <RB key={z} s={[0.05, 0.7, 0.05]} r={0.01} m={plastic("#3b4252")} p={[0.4, 0.35, z]} />
          ))}
        </group>
      ))}
      <RB s={[0.6, 0.06, 2.6]} r={0.01} m={plastic("#3b4252")} p={[-1.65, 4.0, 1.5]} rot={[0.72, 0, 0]} />
      {/* AC units + pipes + back door with lamp */}
      <RB s={[0.55, 0.45, 0.7]} r={0.03} m={plastic("#9aa3b2")} p={[-1.8, 3.6, -4]} />
      <RB s={[0.55, 0.45, 0.7]} r={0.03} m={plastic("#9aa3b2")} p={[-1.8, 3.6, -9]} />
      <RB s={[0.12, 7.6, 0.12]} r={0.04} m={plastic("#6e7c94")} p={[-1.95, 3.8, -6.5]} />
      <RB s={[0.12, 0.12, 30]} r={0.04} m={plastic("#8c6550")} p={[-1.95, 2.3, -2]} />
      <RB s={[0.1, 2.2, 1.1]} r={0.02} m={plastic("#2b3442")} p={[-2.02, 1.1, 5.5]} />
      <RB s={[0.22, 0.22, 0.22]} r={0.05} m={clay("#fff3b0", "#ffbf3f", 2.4, 0.1)} p={[-1.85, 2.5, 5.5]} />
      <pointLight position={[-1.2, 2.3, 5.5]} color="#ffd580" intensity={2.2} distance={5} />
      {/* graffiti */}
      <Plane w={2.2} h={1.0} m={basic("lv3_graf", signTex("graf", "DON'T LOOK", "rgba(0,0,0,0)", "#f472b6", "#ec4899", 512, 200, 76))} p={[-2.07, 1.5, -2.5]} rot={[0, Math.PI / 2, 0]} />

      {/* RIGHT: LOW brick garden wall (the Lurker runs on the other side) */}
      <RB s={[0.3, 1.95, 34]} r={0.02} m={studsMat("#7a463c", 30, 2, true)} p={[2.0, 0.975, -2]} />
      <RB s={[0.4, 0.1, 34]} r={0.02} m={plastic("#9a8f80")} p={[2.0, 2.0, -2]} />
      {/* lot behind the wall: grass, shed, trees, house backs */}
      <mesh position={[8, -0.005, -2]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#1d3b26", 12, 34, true)}>
        <planeGeometry args={[12, 34]} />
      </mesh>
      <Tree p={[6.5, 0, 3]} s={1.2} />
      <Tree p={[7.2, 0, -8]} s={1.3} />
      <RB s={[2.4, 2.2, 2]} r={0.04} m={plastic("#6b4a2e")} p={[8, 1.1, -3]} />
      {[-12, -2, 8].map((z, i) => (
        <group key={z}>
          <RB s={[5, 5, 7]} r={0.04} m={plastic(i === 1 ? "#55617a" : "#6a5a4a")} p={[14, 2.5, z]} />
          <Plane w={6} h={3} m={basic(`lv3_back_${i}`, windowsTex(`back_${i}`, 4, 2, 40 + i, i === 1 ? "#55617a" : "#6a5a4a"))} p={[11.48, 2.6, z]} rot={[0, -Math.PI / 2, 0]} />
        </group>
      ))}
      <pointLight position={[5, 3.2, -4]} color="#9cc0ff" intensity={1.6} distance={10} />

      {/* dumpsters, crates, bags, cans */}
      <group position={[-1.25, 0, 0.5]}>
        <RB s={[1.1, 1.15, 2.1]} r={0.04} m={plastic("#237a4b")} p={[0, 0.58, 0]} />
        <RB s={[1.16, 0.16, 2.16]} r={0.03} m={plastic("#175232")} p={[0, 1.2, 0]} rot={[0, 0, -0.14]} />
      </group>
      <group position={[1.3, 0, -10.2]}>
        <RB s={[1.0, 1.1, 2.0]} r={0.04} m={plastic("#1f4e8a")} p={[0, 0.55, 0]} />
        <RB s={[1.06, 0.14, 2.06]} r={0.03} m={plastic("#163a66")} p={[0, 1.14, 0]} />
      </group>
      {[[-1.3, 4.5], [1.35, 2.2], [-1.3, -11]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <RB s={[0.75, 0.75, 0.75]} r={0.03} m={plastic("#9c6b42")} p={[0, 0.38, 0]} />
          <RB s={[0.62, 0.62, 0.62]} r={0.03} m={plastic("#825734")} p={[0.05, 1.07, -0.04]} rot={[0, 0.3, 0]} />
        </group>
      ))}
      {[[-1.4, -1.8], [-1.0, -2.3], [1.45, -8.6]].map(([x, z], i) => (
        <RB key={i} s={[0.48, 0.42, 0.48]} r={0.16} m={plastic("#1c202c")} p={[x, 0.21, z]} />
      ))}
      {/* the cat and the can (micro-event at the end of the alley) */}
      <group position={[1.35, 1.12, -10.2]}>
        <RB s={[0.22, 0.2, 0.42]} r={0.08} m={plastic("#0c0d12")} p={[0, 0.1, 0]} />
        <RB s={[0.2, 0.18, 0.18]} r={0.07} m={plastic("#0c0d12")} p={[0, 0.26, 0.2]} />
        <RB s={[0.05, 0.08, 0.04]} r={0.01} m={plastic("#0c0d12")} p={[-0.06, 0.38, 0.2]} />
        <RB s={[0.05, 0.08, 0.04]} r={0.01} m={plastic("#0c0d12")} p={[0.06, 0.38, 0.2]} />
        <RB s={[0.035, 0.03, 0.02]} r={0.01} m={clay("#d9f99d", "#a3e635", 2, 0.1)} p={[-0.05, 0.28, 0.3]} />
        <RB s={[0.035, 0.03, 0.02]} r={0.01} m={clay("#d9f99d", "#a3e635", 2, 0.1)} p={[0.05, 0.28, 0.3]} />
      </group>
      <group position={[1.1 - canFall * 0.6, 0.15 + (1 - canFall) * 0.95, -10.0 + canFall * 0.5]} rotation={[0, 0, canFall * 1.57]}>
        <mesh material={plastic("#9aa3b2", "#000000", 0, 0.3)}>
          <cylinderGeometry args={[0.13, 0.13, 0.3, 16]} />
        </mesh>
      </group>
      <Puddle p={[0.2, 0.008, 3]} w={1.4} d={2.2} glow="#60a5fa" />
      <Puddle p={[-0.3, 0.008, -4.5]} w={1.2} d={1.8} glow="#fbbf24" />
      {/* laundry lines across the alley */}
      {[-3.2, -8.5].map((z, li) => (
        <group key={z} position={[0, 3.3, z]}>
          <RB s={[4.2, 0.03, 0.03]} r={0.01} m={plastic("#cbd5e1")} />
          {[-1.2, -0.2, 0.8].map((x, i) => (
            <RB
              key={x}
              s={[0.55, 0.7, 0.04]}
              r={0.02}
              m={plastic(["#f87171", "#fde68a", "#93c5fd", "#86efac", "#f9a8d4", "#e5e7eb"][(li * 3 + i) % 6])}
              p={[x, -0.36, 0]}
              rot={[Math.sin(t * 2 + i) * 0.08, 0, 0]}
            />
          ))}
        </group>
      ))}
      {/* hanging bulbs */}
      {[4.5, -1.5, -7.5].map((bz, i) => {
        const fl = i === 1 ? flicker : 1;
        return (
          <group key={bz} position={[0, 3.6, bz]}>
            <RB s={[0.26, 0.26, 0.26]} r={0.06} m={clay("#fff3b0", "#ffbf3f", 2.6 * fl, 0.1)} />
            <pointLight position={[0, -0.4, 0]} color="#ffd580" intensity={3.4 * fl} distance={10} />
          </group>
        );
      })}
      {/* alley exit: lit street beyond */}
      <RB s={[4.2, 3.4, 0.1]} r={0.01} m={clay("#2b3550", "#ffcf6b", 0.35, 0.6)} p={[0, 1.7, -18.6]} />
      <pointLight position={[0, 2.6, -16.5]} color="#ffcf6b" intensity={2.2} distance={8} />
    </group>
  );
};

// ---------------------------------------------------------------- ENV 3: Maple St corner (alley exit at origin, Sam faces -z)
const MapleCorner: React.FC<{ t: number; lampDead: boolean }> = ({ t, lampDead }) => {
  const blink = Math.sin(t * 7) > 0 ? 2.6 : 0.2;
  return (
    <group>
      <Sky />
      <mesh position={[0, -0.01, -6]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#171c28", 30, 30, true)}>
        <planeGeometry args={[40, 40]} />
      </mesh>
      {/* sidewalks along x */}
      <RB s={[40, 0.14, 2.6]} r={0.02} m={studsMat("#3a4357", 44, 3, true)} p={[0, 0.07, -1.2]} />
      <RB s={[40, 0.14, 2.6]} r={0.02} m={studsMat("#3a4357", 44, 3, true)} p={[0, 0.07, -11.2]} />
      {[-3, -2, -1, 0, 1, 2, 3].map((x) => (
        <RB key={x} s={[0.55, 0.015, 2.6]} r={0.004} m={plastic("#aeb9cc")} p={[x * 0.95 + 8, 0.012, -6.2]} rot={[0, Math.PI / 2, 0]} />
      ))}
      {Array.from({ length: 12 }).map((_, i) => (
        <RB key={i} s={[1.4, 0.015, 0.16]} r={0.004} m={plastic("#d6b23a", "#7a5b10", 0.2)} p={[-16 + i * 3.2, 0.01, -6.2]} />
      ))}
      {/* alley walls Sam just came out of */}
      <RB s={[6, 6, 6]} r={0.03} m={studsMat("#6b3d35", 6, 6, true)} p={[-5.1, 3, 3]} />
      <RB s={[6, 2.2, 6]} r={0.03} m={studsMat("#7a463c", 6, 2, true)} p={[5.1, 1.1, 3]} />
      {/* houses across Maple St */}
      {[-11, -4, 3, 10].map((x, i) => (
        <group key={x} position={[x, 0, -16]}>
          <RB s={[5.5, 4, 5]} r={0.05} m={plastic(["#7a6a52", "#5d7a4a", "#8a5a5a", "#3b6ea8"][i])} p={[0, 2, 0]} />
          <mesh position={[0, 5, 0]} rotation={[0, Math.PI / 4, 0]} material={plastic("#2a2f3d")}>
            <coneGeometry args={[4.1, 2, 4]} />
          </mesh>
          <RB s={[1.0, 1.0, 0.1]} r={0.02} m={clay("#ffe3a3", "#ffb347", i === 3 ? 0.2 : 1.1, 0.2)} p={[-1.4, 2.4, 2.52]} />
          <RB s={[1.0, 1.0, 0.1]} r={0.02} m={clay("#ffe3a3", "#ffb347", 0.9, 0.2)} p={[1.4, 2.4, 2.52]} />
          <RB s={[1.0, 2.0, 0.1]} r={0.02} m={plastic("#4a2b1e")} p={[0, 1.0, 2.52]} />
        </group>
      ))}
      {/* MAPLE ST sign */}
      <group position={[2.6, 0.14, -2.1]}>
        <RB s={[0.08, 3.0, 0.08]} r={0.01} m={plastic("#64748b")} p={[0, 1.5, 0]} />
        <Plane w={1.5} h={0.36} m={basic("lv3_maple", signTex("maple", "MAPLE ST", "#14532d", "#ffffff", "#ffffff", 512, 128, 70))} p={[0, 2.9, 0.06]} />
        <Plane w={0.66} h={0.66} m={basic("lv3_stop2", stopSignTex())} p={[0, 2.2, 0.06]} />
      </group>
      {/* blinking traffic light over the road */}
      <group position={[-3.4, 0.14, -2.4]}>
        <RB s={[0.16, 5.2, 0.16]} r={0.02} m={plastic("#222938")} p={[0, 2.6, 0]} />
        <RB s={[0.12, 0.12, 3.6]} r={0.02} m={plastic("#222938")} p={[0, 5.1, -1.8]} />
        <RB s={[0.42, 1.1, 0.42]} r={0.04} m={plastic("#111318")} p={[0, 4.5, -3.4]} />
        <RB s={[0.24, 0.24, 0.06]} r={0.06} m={clay("#ffcf4d", "#ff9900", blink, 0.1)} p={[0, 4.5, -3.17]} />
        <pointLight position={[0, 4.4, -2.9]} color="#ffa62b" intensity={blink * 0.9} distance={7} />
      </group>
      {/* streetlamp that dies */}
      <Lamp p={[-1.8, 0.14, -2.4]} side={1} on={!lampDead} />
      {lampDead ? <pointLight position={[-1.0, 3.6, -2.4]} color="#ff9f43" intensity={Math.max(0, 1 - (t % 0.4) * 4) * 2} distance={4} /> : null}
      <Lamp p={[8, 0.14, -2.4]} side={-1} />
      {/* pickup truck + hydrant + bins */}
      <Car p={[6.2, 0, -4.2]} rotY={Math.PI / 2} body="#1d4ed8" roof="#1e40af" lightsOn />
      <Car p={[-8, 0, -4.2]} rotY={-Math.PI / 2} body="#e5e7eb" roof="#cbd5e1" />
      <Hydrant p={[-1.0, 0.14, -0.6]} />
      <Bin p={[4.0, 0.14, -0.4]} c="#334155" />
      <Tree p={[-6, 0.14, -11.6]} />
      <Tree p={[6.5, 0.14, -11.6]} />
      <Puddle p={[1.4, 0.012, -4.6]} w={2.2} d={1.6} />
      <pointLight position={[0, 3.5, 1.5]} color="#9cb6e0" intensity={1.4} distance={8} />
    </group>
  );
};

// ---------------------------------------------------------------- ENV 4: Maple St front yard (Sam's blue house #27 at origin, front faces +z)
const FrontYard: React.FC<{ t: number; gateOpen: number }> = ({ t, gateOpen }) => (
  <group>
    <Sky />
    <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#1d3b26", 30, 20, true)}>
      <planeGeometry args={[44, 30]} />
    </mesh>
    <RB s={[44, 0.02, 6]} r={0.01} m={studsMat("#171c28", 44, 6, true)} p={[0, 0.01, 7]} />
    <RB s={[44, 0.14, 2]} r={0.02} m={studsMat("#3a4357", 44, 2, true)} p={[0, 0.07, 3]} />
    {/* garden path */}
    <RB s={[1.2, 0.05, 5.6]} r={0.01} m={studsMat("#8a8f9c", 2, 6, false)} p={[0, 0.03, -1.6]} />
    {/* picket fence with a gate */}
    {Array.from({ length: 26 }).map((_, i) => {
      const x = -13 + i * 1.04;
      if (Math.abs(x) < 0.75) return null;
      return <RB key={i} s={[0.14, 0.9, 0.08]} r={0.02} m={plastic("#eef2f7")} p={[x, 0.45, 1.6]} />;
    })}
    <RB s={[12.3, 0.08, 0.06]} r={0.01} m={plastic("#eef2f7")} p={[-6.8, 0.65, 1.6]} />
    <RB s={[12.3, 0.08, 0.06]} r={0.01} m={plastic("#eef2f7")} p={[6.8, 0.65, 1.6]} />
    <group position={[-0.7, 0, 1.6]} rotation={[0, -gateOpen * 1.6, 0]}>
      {[0.15, 0.45, 0.75, 1.05, 1.3].map((x) => (
        <RB key={x} s={[0.12, 0.85, 0.07]} r={0.02} m={plastic("#eef2f7")} p={[x, 0.43, 0]} />
      ))}
      <RB s={[1.4, 0.07, 0.05]} r={0.01} m={plastic("#eef2f7")} p={[0.7, 0.6, 0]} />
    </group>
    {/* Sam's blue house */}
    <group position={[0, 0, -7]}>
      <RB s={[8, 4.6, 6]} r={0.05} m={plastic("#3b6ea8")} p={[0, 2.3, 0]} />
      <mesh position={[0, 5.6, 0]} rotation={[0, Math.PI / 4, 0]} material={plastic("#2a2f3d")}>
        <coneGeometry args={[5.8, 2.4, 4]} />
      </mesh>
      {/* porch */}
      <RB s={[4.4, 0.4, 2.0]} r={0.02} m={plastic("#6b4a2e")} p={[0, 0.2, 3.9]} />
      <RB s={[1.4, 0.2, 0.5]} r={0.02} m={plastic("#5a3d26")} p={[0, 0.1, 5.1]} />
      <RB s={[0.16, 2.6, 0.16]} r={0.02} m={plastic("#eef2f7")} p={[-2.0, 1.7, 4.7]} />
      <RB s={[0.16, 2.6, 0.16]} r={0.02} m={plastic("#eef2f7")} p={[2.0, 1.7, 4.7]} />
      <RB s={[4.6, 0.16, 2.2]} r={0.02} m={plastic("#2a2f3d")} p={[0, 3.05, 3.9]} />
      {/* door, windows, number */}
      <RB s={[1.1, 2.1, 0.12]} r={0.02} m={plastic("#4a2b1e")} p={[0, 1.45, 3.02]} />
      <RB s={[1.3, 1.1, 0.1]} r={0.02} m={clay("#ffe3a3", "#ffb347", 0.25, 0.2)} p={[-2.6, 2.3, 3.02]} />
      <RB s={[1.3, 1.1, 0.1]} r={0.02} m={clay("#ffe3a3", "#ffb347", 0.25, 0.2)} p={[2.6, 2.3, 3.02]} />
      <Plane w={0.5} h={0.3} m={basic("lv3_num27", signTex("n27", "27", "#111318", "#fef3c7", "#fde68a", 256, 160, 110))} p={[0.95, 2.4, 3.09]} />
      {/* porch light */}
      <RB s={[0.22, 0.3, 0.22]} r={0.05} m={clay("#fff2b8", "#ffcb57", 2.4, 0.1)} p={[-0.85, 2.4, 3.15]} />
      <pointLight position={[-0.85, 2.3, 3.7]} color="#ffcf6b" intensity={3.2} distance={8} />
    </group>
    {/* neighbors */}
    {[-11, 11].map((x, i) => (
      <group key={x} position={[x, 0, -7]}>
        <RB s={[8, 4.4, 6]} r={0.05} m={plastic(i === 0 ? "#5d7a4a" : "#8a7a62")} p={[0, 2.2, 0]} />
        <mesh position={[0, 5.4, 0]} rotation={[0, Math.PI / 4, 0]} material={plastic("#2a2f3d")}>
          <coneGeometry args={[5.8, 2.2, 4]} />
        </mesh>
        <RB s={[1.3, 1.1, 0.1]} r={0.02} m={clay("#ffe3a3", "#ffb347", 1.0, 0.2)} p={[-2.4, 2.3, 3.02]} />
        <RB s={[1.1, 2.1, 0.12]} r={0.02} m={plastic("#3a2a20")} p={[0.6, 1.05, 3.02]} />
      </group>
    ))}
    <Car p={[-7.2, 0, -2]} body="#991b1b" roof="#7f1d1d" />
    <Mailbox p={[-2.7, 0.14, 2.3]} />
    <Bin p={[-3.7, 0.14, 2.3]} c="#334155" />
    <Tree p={[-4.5, 0, -1]} s={1.1} />
    <Tree p={[5, 0, -0.5]} s={1.2} />
    {/* bushes */}
    {[-3.4, -2.4, 2.4, 3.4].map((x) => (
      <RB key={x} s={[0.9, 0.7, 0.8]} r={0.3} m={plastic("#1f6b3a")} p={[x, 0.35, -3.3]} />
    ))}
    <Lamp p={[-6, 0.14, 4.1]} side={1} />
    <Lamp p={[9, 0.14, 4.1]} side={-1} color="#ffe6a8" />
    <Puddle p={[3, 0.012, 6.5]} w={2} d={1.4} />
    <pointLight position={[0, 4, 6]} color="#9cb6e0" intensity={1.6 + Math.sin(t) * 0.05} distance={14} />
  </group>
);

// ---------------------------------------------------------------- ENV 6: furnished hallway (front door at z = 2.4, kitchen door at z = -4.6)
const Hallway: React.FC<{ lightsOut: number; kitchenOpen: number; boltLocked: number; noteZ: number | null; t: number }> = ({ lightsOut, kitchenOpen, boltLocked, noteZ, t }) => {
  const dim = 1 - lightsOut * 0.95;
  const leak = 0.6 + Math.sin(t * 5) * 0.15;
  return (
    <group>
      <mesh position={[0, 0, -1.2]} rotation={[-Math.PI / 2, 0, 0]} material={studsMat("#4a3426", 5, 10, true)}>
        <planeGeometry args={[3.4, 7.8]} />
      </mesh>
      <RB s={[3.6, 0.12, 7.9]} r={0.01} m={plastic("#1b202c")} p={[0, 2.95, -1.2]} />
      <RB s={[0.14, 3, 7.9]} r={0.01} m={plastic("#3b4a66")} p={[-1.65, 1.5, -1.2]} />
      <RB s={[0.14, 3, 7.9]} r={0.01} m={plastic("#3b4a66")} p={[1.65, 1.5, -1.2]} />
      {/* wainscoting */}
      <RB s={[0.16, 0.9, 7.9]} r={0.01} m={plastic("#e7e0cf")} p={[-1.62, 0.45, -1.2]} />
      <RB s={[0.16, 0.9, 7.9]} r={0.01} m={plastic("#e7e0cf")} p={[1.62, 0.45, -1.2]} />
      {/* runner rug */}
      <RB s={[1.1, 0.02, 5.2]} r={0.01} m={plastic("#7f1d1d")} p={[0, 0.012, -1.4]} />
      <RB s={[1.05, 0.025, 0.62]} r={0.01} m={plastic("#7c4f30")} p={[0, 0.014, 1.85]} />
      {/* side table, lamp, keys bowl, shopping list */}
      <group position={[-1.22, 0, -0.6]}>
        <RB s={[0.62, 0.08, 1.35]} r={0.02} m={plastic("#5c3a28")} p={[0, 0.82, 0]} />
        {[-0.22, 0.22].map((x) => [-0.56, 0.56].map((z) => <RB key={`${x}${z}`} s={[0.08, 0.82, 0.08]} r={0.01} m={plastic("#4a2d1f")} p={[x, 0.41, z]} />))}
        <RB s={[0.14, 0.24, 0.14]} r={0.02} m={plastic("#334155")} p={[0, 0.98, 0.45]} />
        <RB s={[0.32, 0.26, 0.32]} r={0.04} m={clay("#ffebb8", "#fbbf24", 1.5 * dim, 0.2)} p={[0, 1.2, 0.45]} />
        <RB s={[0.24, 0.06, 0.24]} r={0.06} m={plastic("#94a3b8")} p={[0.05, 0.88, 0.14]} />
        <group position={[0.02, 0.865, -0.47]} rotation={[-Math.PI / 2, 0, Math.PI / 2 - 0.1]}>
          <Plane w={0.3} h={0.375} m={basic("lv3_list", listTex())} />
        </group>
      </group>
      {/* coat rack + jacket, framed photos, umbrella stand */}
      <group position={[1.52, 1.7, -0.2]}>
        <RB s={[0.08, 0.18, 0.95]} r={0.02} m={plastic("#5c3a28")} />
        <RB s={[0.18, 0.72, 0.36]} r={0.04} m={plastic("#254a7c")} p={[-0.1, -0.38, -0.2]} />
        <RB s={[0.18, 0.6, 0.3]} r={0.04} m={plastic("#a16207")} p={[-0.1, -0.32, 0.25]} />
      </group>
      {[[-1.56, -2.3, "#3f597d"], [1.56, -2.6, "#694a3d"], [-1.56, -3.4, "#4d6b4a"]].map(([x, z, c], i) => (
        <group key={i} position={[x as number, 1.9, z as number]}>
          <RB s={[0.06, 0.6, 0.5]} r={0.01} m={plastic("#141824")} />
          <RB s={[0.07, 0.48, 0.38]} r={0.01} m={plastic(c as string)} />
        </group>
      ))}
      <mesh position={[1.35, 0.3, 1.6]} material={plastic("#334155")}>
        <cylinderGeometry args={[0.14, 0.12, 0.6, 14]} />
      </mesh>
      <RB s={[0.04, 0.9, 0.04]} r={0.01} m={plastic("#1d4ed8")} p={[1.32, 0.75, 1.62]} rot={[0.15, 0, 0.1]} />
      {/* wallpaper above the wainscoting, both walls */}
      {[-1, 1].map((sd) => (
        <Plane key={sd} w={7.9} h={2.0} m={wallpaperMat()} p={[sd * 1.575, 1.9, -1.2]} rot={[0, (-sd * Math.PI) / 2, 0]} />
      ))}
      <RB s={[0.06, 0.06, 7.9]} r={0.01} m={plastic("#c9b79a")} p={[-1.55, 0.92, -1.2]} />
      <RB s={[0.06, 0.06, 7.9]} r={0.01} m={plastic("#c9b79a")} p={[1.55, 0.92, -1.2]} />
      {/* mirror over the side table */}
      <RB s={[0.06, 0.86, 0.66]} r={0.02} m={plastic("#6b4a2e")} p={[-1.56, 1.8, -0.6]} />
      <RB s={[0.07, 0.74, 0.54]} r={0.01} m={plastic("#aebdd2", "#5b7aa8", 0.15 * dim, 0.05)} p={[-1.555, 1.8, -0.6]} />
      {/* wall clock (right) + light switch by the door */}
      <group position={[1.55, 2.25, -1.3]} rotation={[0, 0, Math.PI / 2]}>
        <mesh material={plastic("#f1ead6")}>
          <cylinderGeometry args={[0.2, 0.2, 0.05, 24]} />
        </mesh>
        <RB s={[0.02, 0.06, 0.13]} r={0.005} m={plastic("#16130f")} p={[0.0, -0.03, 0.04]} />
      </group>
      <RB s={[0.1, 0.16, 0.03]} r={0.01} m={plastic("#f1ead6")} p={[-0.78, 1.25, 2.31]} />
      {/* shoes by the door */}
      {[-1.15, -0.9].map((x, i) => (
        <group key={x} position={[x, 0, 2.05]} rotation={[0, i * 0.3, 0]}>
          <RB s={[0.11, 0.08, 0.26]} r={0.03} m={plastic(i ? "#7f1d1d" : "#1e293b")} p={[-0.07, 0.04, 0]} />
          <RB s={[0.11, 0.08, 0.26]} r={0.03} m={plastic(i ? "#7f1d1d" : "#1e293b")} p={[0.07, 0.04, 0.02]} />
        </group>
      ))}
      {/* ceiling fixtures */}
      {[0.6, -2.6].map((z) => (
        <mesh key={z} position={[0, 2.86, z]} material={clay("#f8fafc", "#e0ecff", 1.6 * dim, 0.2)}>
          <cylinderGeometry args={[0.22, 0.26, 0.08, 20]} />
        </mesh>
      ))}

      {/* FRONT WALL with door (x -0.56..0.56) and a clear sidelight window (x 0.68..1.12) */}
      <RB s={[1.15, 3, 0.16]} r={0.01} m={plastic("#3b4a66")} p={[-1.12, 1.5, 2.4]} />
      <RB s={[0.12, 3, 0.16]} r={0.01} m={plastic("#3b4a66")} p={[0.62, 1.5, 2.4]} />
      <RB s={[0.5, 0.9, 0.16]} r={0.01} m={plastic("#3b4a66")} p={[1.42, 1.5, 2.4]} />
      <RB s={[0.12, 3, 0.16]} r={0.01} m={plastic("#3b4a66")} p={[1.6, 1.5, 2.4]} />
      <RB s={[0.44, 0.9, 0.16]} r={0.01} m={plastic("#3b4a66")} p={[0.9, 0.45, 2.4]} />
      <RB s={[0.44, 0.45, 0.16]} r={0.01} m={plastic("#3b4a66")} p={[0.9, 2.78, 2.4]} />
      <RB s={[1.3, 0.7, 0.16]} r={0.01} m={plastic("#3b4a66")} p={[0, 2.65, 2.4]} />
      <mesh position={[0.9, 1.73, 2.4]}>
        <planeGeometry args={[0.44, 1.66]} />
        <meshStandardMaterial color="#c9dcf5" transparent opacity={0.1} roughness={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* the door */}
      <RB s={[1.12, 1.2, 0.1]} r={0.01} m={plastic("#4a2b1e")} p={[0, 0.6, 2.38]} />
      <RB s={[0.16, 1.1, 0.1]} r={0.01} m={plastic("#4a2b1e")} p={[-0.48, 1.75, 2.38]} />
      <RB s={[0.16, 1.1, 0.1]} r={0.01} m={plastic("#4a2b1e")} p={[0.48, 1.75, 2.38]} />
      <mesh position={[0, 1.75, 2.38]}>
        <planeGeometry args={[0.8, 1.05]} />
        <meshStandardMaterial color="#a8c4e8" transparent opacity={0.32} roughness={0.7} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <RB s={[0.06, 0.06, 0.1]} r={0.02} m={plastic("#d4a846")} p={[0.4, 1.05, 2.3]} />
      <group position={[-0.38, 1.18, 2.31]} rotation={[0, 0, boltLocked * (Math.PI / 2)]}>
        <RB s={[0.13, 0.13, 0.04]} r={0.03} m={plastic("#d4a846")} />
        <RB s={[0.035, 0.12, 0.06]} r={0.01} m={plastic("#f0ca68")} p={[0, 0, -0.04]} />
      </group>
      {/* outside: porch floor + porch lamp */}
      <RB s={[4, 0.1, 2.4]} r={0.01} m={plastic("#5a3d26")} p={[0, -0.05, 3.7]} />
      <RB s={[4, 3, 0.1]} r={0.01} m={plastic("#0b0e18")} p={[0, 1.5, 5.4]} />
      <RB s={[0.2, 0.28, 0.2]} r={0.05} m={clay("#fff2b8", "#ffcb57", 2.4, 0.1)} p={[-0.85, 2.35, 2.62]} />
      <pointLight position={[-0.3, 2.4, 3.0]} color="#ffcf6b" intensity={2.6} distance={5} />

      {/* the note sliding under the door */}
      {noteZ !== null ? (
        <>
          <group position={[0.05, 0.035, noteZ]} rotation={[-Math.PI / 2, 0, 0.18]}>
            <Plane w={0.3} h={0.3} m={basic("lv3_nback", noteBackTex())} />
          </group>
          <pointLight position={[0.25, 0.6, 1.7]} color="#ffe2b0" intensity={1.6} distance={2.5} />
        </>
      ) : null}

      {/* BACK WALL with the kitchen door and a red light leaking underneath (the early clue) */}
      <RB s={[1.15, 3, 0.16]} r={0.01} m={plastic("#2d3850")} p={[-1.12, 1.5, -4.6]} />
      <RB s={[1.15, 3, 0.16]} r={0.01} m={plastic("#2d3850")} p={[1.12, 1.5, -4.6]} />
      <RB s={[1.2, 0.7, 0.16]} r={0.01} m={plastic("#2d3850")} p={[0, 2.65, -4.6]} />
      <RB s={[3.4, 3, 3.2]} r={0.01} m={plastic("#050408")} p={[0, 1.5, -6.3]} />
      <group position={[-0.54, 1.15, -4.58]} rotation={[0, kitchenOpen * 1.15, 0]}>
        <RB s={[1.08, 2.26, 0.08]} r={0.01} m={plastic("#5a3a28")} p={[0.54, 0, 0]} />
        <RB s={[0.06, 0.06, 0.1]} r={0.02} m={plastic("#d4a846")} p={[0.95, 0, 0.05]} />
      </group>
      <RB s={[1.0, 0.012, 0.18]} r={0.004} m={clay("#ff4d5e", "#ff1f3d", 2.2 * leak * (lightsOut > 0.5 ? 0.3 : 1), 0.2)} p={[0, 0.008, -4.45]} />
      <pointLight position={[0, 0.25, -4.3]} color="#ff2a46" intensity={1.2 * leak * (lightsOut > 0.5 ? 0.2 : 1)} distance={2.6} />

      <pointLight position={[0, 2.7, 0.6]} color="#c7d6f0" intensity={2.6 * dim} distance={7} />
      <pointLight position={[-1.0, 1.5, -0.25]} color="#ffcf75" intensity={1.4 * dim} distance={4.5} />
      <pointLight position={[0, 2.6, -2.6]} color="#c7d6f0" intensity={1.6 * dim} distance={5} />
      <pointLight position={[0, 1.9, -4.9]} color="#ff2a46" intensity={kitchenOpen * 4 * (lightsOut > 0.5 ? 0.15 : 1)} distance={6.2} />
    </group>
  );
};

// ---------------------------------------------------------------- characters
const SAM = { skin: "#f5cd47", torso: "#c82834", pants: "#232c42", hair: "#191a22" };
const LURK = { skin: "#f5d14c", torso: "#eab308", pants: "#222633", hair: "#4a4e5a" };

// ---------------------------------------------------------------- cameras
function getCam(shot: RobloxLurkerV3Shot, p: number, s: Record<string, number>): Cam {
  const e = Easing.inOut(Easing.sin)(p);
  switch (shot) {
    case "lv3-street-walk":
      return { pos: v(5.2, 1.6, s.samZ - 3.4), look: v(4.3, 1.3, s.samZ + 0.6), fov: 54 };
    case "lv3-street-pov":
      return lerpCam([v(5.15, 1.85, 1.6), v(4.4, 1.9, -20), 50], [v(5.0, 1.85, 1.2), v(4.4, 2.0, -20), 30], e);
    case "lv3-alley-turn":
      return lerpCam([v(0.4, 2.0, -4.8), v(6.6, 1.3, -7.4), 42], [v(1.0, 1.9, -5.4), v(7.2, 1.3, -7.8), 38], e);
    case "lv3-alley-run":
      return { pos: v(0.45, 1.35 + Math.sin(p * 30) * 0.03, s.runZ - 3.1), look: v(0, 1.3, s.runZ + 0.4), fov: 56 };
    case "lv3-alley-wall":
      return { pos: v(-1.0, 1.6, s.runZ - 5.5), look: v(1.6, 1.8, s.runZ), fov: 62 };
    case "lv3-alley-end":
      return lerpCam([v(-0.55, 1.75, -13.4), v(0.4, 1.1, 0), 50], [v(-0.5, 1.7, -13.1), v(0.6, 1.0, -4), 44], e);
    case "lv3-corner-block":
      return lerpCam([v(0.25, 1.6, 2.2), v(0.1, 2.1, -2.3), 54], [v(0.15, 1.58, 1.3), v(0.05, 2.2, -2.3), 48], e);
    case "lv3-corner-face":
      return lerpCam([v(0.6, 1.5, -0.9), v(0, 1.45, 0.8), 46], [v(0.45, 1.48, -0.55), v(0, 1.45, 0.8), 42], e);
    case "lv3-corner-around":
      return lerpCam([v(-3.0, 2.6, 2.5), v(2.5, 1.0, -3.5), 58], [v(-2.4, 2.5, 1.9), v(2.7, 1.0, -3.7), 56], e);
    case "lv3-yard-sprint":
      return lerpCam([v(4.8, 2.0, 9.5), v(0.2, 1.2, -1.5), 52], [v(3.6, 1.9, 8.3), v(0, 1.4, -3.4), 48], e);
    case "lv3-key":
      return lerpCam([v(-0.28, 1.32, 0.95), v(0, 1.28, 0.14), 42], [v(-0.18, 1.31, 0.82), v(0, 1.28, 0.14), 38], e);
    case "lv3-bolt":
      return lerpCam([v(-0.15, 1.22, 1.55), v(-0.38, 1.18, 2.31), 40], [v(-0.22, 1.2, 1.7), v(-0.38, 1.18, 2.31), 36], e);
    case "lv3-made-it":
      return lerpCam([v(0.35, 1.45, 0.2), v(0, 1.35, 2.0), 50], [v(0.3, 1.45, 0.5), v(0, 1.35, 2.0), 46], e);
    case "lv3-glass":
      return lerpCam([v(-0.35, 1.6, -0.2), v(0.45, 1.75, 2.6), 54], [v(-0.25, 1.62, 0.5), v(0.55, 1.8, 2.6), 48], e);
    case "lv3-note-slide":
      return lerpCam([v(0.4, 0.42, 1.05), v(0.05, 0.02, 2.2), 50], [v(0.32, 0.36, 1.2), v(0.05, 0.02, 2.0), 44], e);
    case "lv3-whisper":
      return lerpCam([v(0.6, 2.05, 1.35), v(0.92, 2.2, 3.2), 46], [v(0.72, 2.12, 1.7), v(0.92, 2.22, 3.2), 40], e);
    case "lv3-note-read":
      return lerpCam([v(0, 1.3, 0.58), v(0, 1.22, 1.3), 46], [v(0, 1.3, 0.7), v(0, 1.22, 1.3), 40], e);
    case "lv3-handwriting":
      return lerpCam([v(-0.55, 1.7, -0.9), v(-1.18, 0.86, -0.91), 44], [v(-0.7, 1.55, -0.92), v(-1.19, 0.86, -0.91), 38], e);
    case "lv3-hat-lift":
      return lerpCam([v(0.55, 2.0, 1.2), v(0.92, 2.35, 3.2), 50], [v(0.66, 2.08, 1.55), v(0.92, 2.4, 3.2), 44], e);
    case "lv3-face":
      return lerpCam([v(0.86, 2.25, 1.55), v(0.92, 2.25, 3.2), 44], [v(0.88, 2.25, 1.9), v(0.92, 2.25, 3.2), 38], e);
    case "lv3-realize":
      return lerpCam([v(0.5, 1.85, 2.25), v(0, 1.25, -4.6), 62], [v(0.45, 1.8, 2.1), v(0, 1.2, -4.6), 54], e);
    case "lv3-kitchen":
      return lerpCam([v(0, 1.5, -0.6), v(0, 1.4, -4.8), 52], [v(0, 1.48, -1.8), v(0, 1.45, -4.8), 46], e);
    case "lv3-dark":
      return lerpCam([v(0, 1.7, -1.6), v(0, 2.2, -4.7), 50], [v(0, 1.76, -2.3), v(0, 2.3, -4.7), 46], e);
  }
}

// ---------------------------------------------------------------- main
export const RobloxLurkerV3Scene3D: React.FC<{
  shot: RobloxLurkerV3Shot;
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
  const samTalk = talkAmp(talk, "sam", t);
  const lurkTalk = talkAmp(talk, "lurker", t);
  const samFace = (faces?.sam as Lv2Face) ?? "nervous";

  const env =
    shot.startsWith("lv3-street") || shot === "lv3-alley-turn"
      ? "street"
      : shot.startsWith("lv3-alley")
        ? "alley"
        : shot.startsWith("lv3-corner")
          ? "corner"
          : shot === "lv3-yard-sprint"
            ? "yard"
            : shot === "lv3-key"
              ? "porch"
              : "hall";

  // per-shot motion values
  const samZ = shot === "lv3-street-walk" ? 1.6 - p * 2.4 : -0.9;
  const runZ = shot === "lv3-alley-run" ? interpolate(p, [0, 1], [6.5, -1.5]) : shot === "lv3-alley-wall" ? interpolate(p, [0, 1], [-1, -8]) : 0;
  const cam = getCam(shot, p, { samZ, runZ });

  const lightsOut = shot === "lv3-dark" ? (t >= b(0, 0.3) ? 1 : 0) : 0;
  const lampDead = shot === "lv3-corner-block" && t >= b(0, 0.4);
  const canFall = shot === "lv3-alley-end" ? ramp(b(0, 1.6), 0.35) : 0;
  const kitchenOpen = shot === "lv3-kitchen" ? 0.12 + ramp(b(0, 0.3), 1.3) * 0.88 : shot === "lv3-dark" ? 1 : 0;
  const hatLift = shot === "lv3-hat-lift" ? ramp(b(0, 0.25), 1.0) : shot === "lv3-face" ? 1 : 0;
  const boltLocked = shot === "lv3-bolt" ? ramp(b(0, 0.15), 0.3) : 1;
  const keyIn = shot === "lv3-key" ? ramp(b(0, 1.3), 0.5) : 0;
  const noteRead = shot === "lv3-note-read" ? t >= b(0, 0.8) : true;
  const noteZ = shot === "lv3-note-slide" ? 2.6 - ramp(b(0, 0.3), 1.1) * 0.75 : shot === "lv3-made-it" || shot === "lv3-glass" || shot === "lv3-bolt" ? null : shot === "lv3-whisper" ? 1.85 : null;
  const gateOpen = shot === "lv3-yard-sprint" ? ramp(0.15, 0.3) : 0;
  const porchBlink = shot === "lv3-street-pov" && t > b(0, 99) && t < b(0, 99) + 0.5 ? (Math.sin(t * 40) > 0 ? 1 : 0.2) : 1;

  const bg = env === "hall" ? (lightsOut ? "#020205" : "#0b0e18") : env === "alley" ? "#0a0e1a" : "#0a1020";
  const fogFar = env === "street" ? 70 : env === "hall" ? 20 : 45;

  const run = (phaseMul = 14) => ({ walkPhase: t * phaseMul, walkAmp: 1.3, sweat: true, panting: true });

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: bg }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={lightsOut ? 0.04 : env === "hall" ? 0.55 : 0.72} color="#9db2dc" />
      <hemisphereLight args={["#8fa8dc", "#1c2232", lightsOut ? 0.04 : env === "hall" ? 0.75 : 0.88]} />
      {env !== "hall" && env !== "porch" ? (
        <Rain center={cam.pos.clone().add(cam.look.clone().sub(cam.pos).normalize().multiplyScalar(6))} t={t} />
      ) : ["lv3-glass", "lv3-whisper", "lv3-hat-lift", "lv3-face", "lv3-made-it"].includes(shot) ? (
        <Rain center={v(0.9, 0, 4.4)} t={t} size={[5, 4, 2.6]} opacity={0.32} />
      ) : null}
      <directionalLight position={[-8, 14, 6]} intensity={lightsOut ? 0 : 0.45} color="#b8c8f0" />
      <fog attach="fog" args={[bg, 12, fogFar]} />

      {env === "street" ? (
        <>
          <DowntownStreet t={t} porchBlink={porchBlink} />
          {shot === "lv3-street-walk" ? (
            <>
              <RobloxChar position={[4.4, 0.14, samZ]} rotation={[0, Math.PI, 0]} scale={[0.92, 0.92, 0.92]} {...SAM} face={samFace} silverWatch sweat walkPhase={t * 6.5} walkAmp={0.7} headRot={[0.12, Math.sin(t * 2.4) * 0.2, 0]} talk={samTalk} t={t} />
              <pointLight position={[3.2, 2.2, samZ - 1.6]} color="#dbeafe" intensity={1.6} distance={4} />
            </>
          ) : null}
          {shot === "lv3-street-pov" ? (
            <RobloxChar position={[4.4, 0.14, -0.9]} rotation={[0, Math.PI, 0]} scale={[0.92, 0.92, 0.92]} {...SAM} face="nervous" silverWatch talk={samTalk} t={t} headRot={[0.05, 0.1, 0]} />
          ) : null}
          {shot === "lv3-alley-turn" ? (
            <RobloxChar
              position={[4.4 + ramp(0, 0.9) * 2.8, 0.14, -5.6 - ramp(0, 0.9) * 2.1]}
              rotation={[0, Math.PI - ramp(0, 0.6) * (Math.PI / 2), 0]}
              scale={[0.92, 0.92, 0.92]}
              {...SAM}
              face="terrified"
              silverWatch
              {...run(12)}
              talk={samTalk}
              t={t}
            />
          ) : null}
          {shot === "lv3-alley-turn" ? (
            <>
              <pointLight position={[6.4, 2.6, -7.0]} color="#ffd9a0" intensity={2.6} distance={6} />
              <pointLight position={[3.0, 2.4, -5.0]} color="#dbeafe" intensity={1.8} distance={5} />
            </>
          ) : null}
          {/* the Lurker, always between Sam and his house */}
          <RobloxChar position={[4.4, 0.14, -20]} scale={[1.04, 1.34, 1.04]} {...LURK} face="shadow-eyes" topHat silverWatch redCuff t={t} />
          <pointLight position={[4.2, 2.4, -18.6]} color="#ffe082" intensity={1.8} distance={4} />
        </>
      ) : null}

      {env === "alley" ? (
        <>
          <BackAlley t={t} canFall={canFall} />
          {shot === "lv3-alley-run" ? (
            <>
              <RobloxChar position={[0, 0, runZ]} rotation={[0, Math.PI, 0]} scale={[0.92, 0.92, 0.92]} {...SAM} face="terrified" silverWatch {...run(15)} headRot={[0, Math.sin(t * 3) * 0.3, 0]} talk={samTalk} t={t} />
              <pointLight position={[0.4, 1.9, runZ - 1.5]} color="#dbeafe" intensity={1.8} distance={4} />
            </>
          ) : null}
          {shot === "lv3-alley-wall" ? (
            <>
              <RobloxChar position={[0.2, 0, runZ]} rotation={[0, Math.PI, 0]} scale={[0.92, 0.92, 0.92]} {...SAM} face="terrified" silverWatch {...run(15)} headRot={[0, -0.9, 0]} talk={samTalk} t={t} />
              {/* hat + glowing eyes gliding above the wall, keeping pace */}
              <RobloxChar position={[3.3, 0, runZ + 0.3]} rotation={[0, Math.PI, 0]} scale={[1.04, 1.34, 1.04]} {...LURK} face="shadow-eyes" topHat redCuff walkPhase={t * 9} walkAmp={0.9} t={t} />
              <pointLight position={[0.2, 2.2, runZ + 0.4]} color="#dbeafe" intensity={1.6} distance={4} />
              <pointLight position={[2.6, 3.0, runZ - 0.6]} color="#ffe082" intensity={1.8} distance={3.5} />
            </>
          ) : null}
          {shot === "lv3-alley-end" ? (
            <RobloxChar position={[0.15, 0, -11.9]} rotation={[0, 0.25, 0]} scale={[0.92, 0.92, 0.92]} {...SAM} face={t > b(1, 1.2) ? "relief" : "nervous"} silverWatch sweat panting headRot={[0, 0.2, 0]} talk={samTalk} t={t} />
          ) : null}
        </>
      ) : null}

      {env === "corner" ? (
        <>
          <MapleCorner t={t} lampDead={lampDead} />
          {(() => {
            // Sam's path around the Lurker in the wide shot
            const k = shot === "lv3-corner-around" ? ramp(0.1, 2.0) : 0;
            const bx = (1 - k) * (1 - k) * 0 + 2 * (1 - k) * k * 3.2 + k * k * 6.5;
            const bz = (1 - k) * (1 - k) * 0.6 + 2 * (1 - k) * k * -1.6 + k * k * -8.5;
            const samPos: V3 = shot === "lv3-corner-around" ? [bx, 0.14, bz] : [0, 0.14, 0.8];
            const samRot = shot === "lv3-corner-around" ? Math.PI - Math.atan2(6.5 - 0, -8.5 - 0.6) * 0 + (k < 0.5 ? -0.6 : -0.3) : Math.PI;
            const lookAt = Math.atan2(samPos[0], samPos[2] + 2.1);
            return (
              <>
                {shot === "lv3-corner-around" ? <pointLight position={[bx, 2.4, bz + 0.8]} color="#dbeafe" intensity={2.2} distance={4.5} /> : null}
                {shot === "lv3-corner-block" ? null : <RobloxChar
                  position={samPos}
                  rotation={[0, samRot, 0]}
                  scale={[0.92, 0.92, 0.92]}
                  {...SAM}
                  face={shot === "lv3-corner-face" ? "terrified" : "terrified"}
                  silverWatch
                  sweat
                  panting
                  walkPhase={shot === "lv3-corner-around" ? t * 15 : 0}
                  walkAmp={shot === "lv3-corner-around" ? 1.3 : 0}
                  talk={samTalk}
                  t={t}
                />}
                {shot === "lv3-corner-face" ? <pointLight position={[0.4, 1.8, -0.4]} color="#ffe6b0" intensity={1.6} distance={3} /> : null}
                <RobloxChar
                  position={[0, 0.14, -2.1]}
                  scale={[1.04, 1.34, 1.04]}
                  {...LURK}
                  face="shadow-eyes"
                  topHat
                  silverWatch
                  redCuff
                  armLRot={[0, 0, -1.25]}
                  armRRot={[0, 0, 1.25]}
                  headRot={[0, shot === "lv3-corner-around" ? Math.max(-1.2, Math.min(1.2, lookAt)) : 0, 0]}
                  t={t}
                />
                <pointLight position={[0, 2.6, -0.6]} color={lampDead ? "#ff9f43" : "#ffe082"} intensity={2} distance={4.5} />
              </>
            );
          })()}
        </>
      ) : null}

      {env === "yard" ? (
        <>
          <FrontYard t={t} gateOpen={gateOpen} />
          {(() => {
            const k = ramp(0, 1.0);
            const x = interpolate(k, [0, 0.35, 1], [3.6, 0, 0]);
            const z = interpolate(k, [0, 0.35, 1], [2.8, 2.4, -1.9]);
            const rot = k < 0.35 ? -Math.PI / 2 - 0.3 : Math.PI;
            return (
              <RobloxChar position={[x, 0.14, z]} rotation={[0, rot, 0]} scale={[0.92, 0.92, 0.92]} {...SAM} face="terrified" silverWatch {...run(16)} talk={samTalk} t={t} />
            );
          })()}
          {/* the Lurker stops on the street and just watches Sam run inside (back to camera) */}
          <RobloxChar position={[2.2, 0.14, 6.2]} rotation={[0, Math.PI, 0]} scale={[1.04, 1.34, 1.04]} {...LURK} face="shadow-eyes" topHat silverWatch redCuff t={t} />
          <pointLight position={[2.6, 3.0, 7.0]} color="#ffe082" intensity={1.4} distance={4} />
        </>
      ) : null}

      {env === "porch" ? (
        <>
          <PorchKeyCloseUp t={t} inserted={keyIn} />
          <RB s={[3, 3, 0.1]} r={0.01} m={plastic("#3b6ea8")} p={[0, 1.4, -0.2]} />
          <pointLight position={[-0.9, 2.0, 0.6]} color="#ffcf6b" intensity={1.4} distance={3} />
        </>
      ) : null}

      {env === "hall" ? (
        <>
          <Hallway lightsOut={lightsOut} kitchenOpen={kitchenOpen} boltLocked={boltLocked} noteZ={noteZ} t={t} />
          {/* Sam inside */}
          {shot === "lv3-made-it" || shot === "lv3-realize" ? (
            <RobloxChar
              position={[0, 0, shot === "lv3-made-it" ? 2.0 : 0.9]}
              rotation={[0, Math.PI, 0]}
              scale={[0.92, 0.92, 0.92]}
              {...SAM}
              face={shot === "lv3-made-it" ? "relief" : "shocked"}
              silverWatch
              sweat
              panting
              talk={samTalk}
              t={t}
            />
          ) : null}
          {/* Lurker outside on the porch, seen through the sidelight */}
          {["lv3-made-it", "lv3-glass", "lv3-whisper", "lv3-hat-lift", "lv3-face"].includes(shot) ? (
            <RobloxChar
              position={[0.92, 0, 3.25]}
              rotation={[0, Math.PI, 0]}
              scale={[1.04, 1.34, 1.04]}
              {...LURK}
              face={hatLift > 0.35 ? "older-sam" : "shadow-eyes"}
              topHat
              hatLift={hatLift}
              silverWatch
              redCuff
              armLRot={shot === "lv3-hat-lift" || shot === "lv3-face" ? [-2.1 - hatLift * 0.5, 0, 0.2] : [-0.1, 0, 0.08]}
              talk={lurkTalk}
              t={t}
            />
          ) : null}
          {shot === "lv3-whisper" || shot === "lv3-hat-lift" || shot === "lv3-face" ? <pointLight position={[0.9, 2.5, 2.7]} color="#ffd9a0" intensity={1.8} distance={2.2} /> : null}
          {/* note in Sam's hands */}
          {shot === "lv3-note-read" ? (
            <group position={[0, 1.25, 1.3]} rotation={[0.1, Math.PI, 0]}>
              <Plane w={0.34} h={0.34} m={noteRead ? basic("lv3_nf", noteFrontTex()) : basic("lv3_nb2", noteBackTex())} />
              <RB s={[0.075, 0.14, 0.055]} r={0.015} m={plastic(SAM.skin)} p={[-0.18, -0.06, 0.02]} />
              <RB s={[0.075, 0.14, 0.055]} r={0.015} m={plastic(SAM.skin)} p={[0.18, -0.06, 0.02]} />
              <pointLight position={[0, 0.1, -0.45]} color="#fff5db" intensity={1.3} distance={1.6} />
            </group>
          ) : null}
          {shot === "lv3-handwriting" ? (
            <group position={[-1.2, 0.875, -0.75]} rotation={[-Math.PI / 2, 0, Math.PI / 2 - 0.05]}>
              <Plane w={0.3} h={0.3} m={basic("lv3_nf", noteFrontTex())} />
              <pointLight position={[0, 0, 0.5]} color="#fff5db" intensity={1.0} distance={1.5} />
            </group>
          ) : null}
          {shot === "lv3-kitchen" || shot === "lv3-dark" ? (
            <group position={[0, 0, -5.25 + kitchenOpen * 0.5]}>
              <RobloxChar position={[0, 0, 0]} scale={[1.05, 1.26, 1.05]} skin="#07070c" torso="#090910" pants="#06060b" hair="#050509" face="kitchen-demon" armLRot={[-0.35, 0, 0.14]} armRRot={[-0.35, 0, -0.14]} t={t} />
            </group>
          ) : null}
        </>
      ) : null}
    </ThreeCanvas>
  );
};
