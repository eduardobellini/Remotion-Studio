import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, Glow, makeGlowTexture, mulberry32 } from "./SpaceScene3D";
import { Arm, ArmPose, Ball, Cam, Cap, Face, Head, HeadKind, RB, V3, canvasTex, clay, lerpCam } from "./BusScene3D";

/**
 * "A marmita da Dona Cida" — clay-style (massinha) 3D story set.
 * Apartment hallway at sunrise, service stairs, Rafael's night kitchen,
 * Rafael's door and Dona Cida's kitchen. Reuses the clay toolkit from BusScene3D.
 * Fully deterministic: everything derives from useCurrentFrame().
 */

export type CidaShot =
  | "hall-mat"
  | "cida-door"
  | "lunch-open"
  | "note-close"
  | "suspect-jorge"
  | "suspect-moca"
  | "suspect-delivery"
  | "flour"
  | "footprints"
  | "stairs-chase"
  | "stairs-back"
  | "cida-recognize"
  | "photo"
  | "cida-phone"
  | "rafael-cook"
  | "cida-note-door"
  | "rafael-reads"
  | "breakfast-end";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// set origins (each location lives in its own corner of the world)
const STAIR: V3 = [0, 0, 40];
const KITCHEN: V3 = [40, 0, 0];
const TEAL: V3 = [-40, 0, 0];
const HOME: V3 = [0, 0, -40];
const va = (a: V3, b: V3) => v(a[0] + b[0], a[1] + b[1], a[2] + b[2]);

// ---------------------------------------------------------------- textures
const tileTex = (key: string, a: string, b: string, rep: number) => {
  const t = canvasTex(key, 256, 256, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = b;
    g.fillRect(0, 0, 128, 128);
    g.fillRect(128, 128, 128, 128);
    g.strokeStyle = "rgba(0,0,0,0.12)";
    g.lineWidth = 4;
    g.strokeRect(0, 0, 256, 256);
    g.strokeRect(0, 0, 128, 128);
    g.strokeRect(128, 128, 128, 128);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep / 6);
  return t;
};

const floralTex = () =>
  canvasTex("floral", 256, 384, (g) => {
    g.fillStyle = "#fff3c9";
    g.fillRect(0, 0, 256, 384);
    const rnd = mulberry32(21);
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 256;
      const y = rnd() * 384;
      const col = ["#e2455f", "#f08aa6", "#f2a23a", "#7d63c8"][Math.floor(rnd() * 4)];
      g.fillStyle = "#5ea35a";
      g.beginPath();
      g.ellipse(x + 9, y + 6, 8, 4, 0.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = col;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        g.beginPath();
        g.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#ffe066";
      g.beginPath();
      g.arc(x, y, 4.5, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "#e2455f";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 246, 374);
  });

const plaqueTex = (text: string, bg = "#d9b35a", fg = "#3a2a10") =>
  canvasTex(`plq${text}${bg}`, 256, 128, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = fg;
    g.lineWidth = 6;
    g.strokeRect(8, 8, 240, 112);
    g.fillStyle = fg;
    g.font = "bold 72px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 128, 68);
  });

const signTex = (text: string, bg: string) =>
  canvasTex(`sign${text}`, 512, 160, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 160);
    g.fillStyle = "#ffffff";
    g.font = "bold 76px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 84);
  });

const noteTex = (key: string, lines: string[], heart = true) =>
  canvasTex(key, 768, 512, (g) => {
    g.fillStyle = "#fffaf0";
    g.fillRect(0, 0, 768, 512);
    g.strokeStyle = "rgba(120,160,220,0.35)";
    g.lineWidth = 3;
    for (let y = 90; y < 512; y += 70) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(768, y);
      g.stroke();
    }
    g.fillStyle = "#1d3a8a";
    g.font = "bold 86px 'Segoe Print', 'Comic Sans MS', cursive";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const n = lines.length;
    lines.forEach((l, i) => g.fillText(l, 384, 256 + (i - (n - 1) / 2) * 112 - (heart ? 30 : 0)));
    if (heart) {
      g.fillStyle = "#e2455f";
      const x = 384;
      const y = 400;
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x - 20, y - 30, x - 60, y - 10, x, y + 40);
      g.bezierCurveTo(x + 60, y - 10, x + 20, y - 30, x, y);
      g.fill();
    }
  });

const xTex = () =>
  canvasTex("xmark", 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = "#e81f2f";
    g.lineCap = "round";
    g.lineWidth = 34;
    g.shadowColor = "rgba(0,0,0,0.45)";
    g.shadowBlur = 10;
    g.beginPath();
    g.moveTo(50, 50);
    g.lineTo(206, 206);
    g.moveTo(206, 50);
    g.lineTo(50, 206);
    g.stroke();
  });

const skyTex = (key: string, stops: [number, string][], sun?: [number, number, number, string]) =>
  canvasTex(key, 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    if (sun) {
      const [x, y, r, c] = sun;
      const rg = g.createRadialGradient(x, y, 0, x, y, r * 3);
      rg.addColorStop(0, c);
      rg.addColorStop(0.3, c);
      rg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = rg;
      g.beginPath();
      g.arc(x, y, r * 3, 0, Math.PI * 2);
      g.fill();
    }
    // window muntins
    g.strokeStyle = "#f4efe6";
    g.lineWidth = 10;
    g.strokeRect(0, 0, 256, 256);
    g.beginPath();
    g.moveTo(128, 0);
    g.lineTo(128, 256);
    g.moveTo(0, 128);
    g.lineTo(256, 128);
    g.stroke();
  });
const dawnTex = () => skyTex("dawn", [[0, "#5b77c9"], [0.45, "#f3a07a"], [0.75, "#ffd27a"], [1, "#ffe9b0"]], [150, 200, 22, "rgba(255,246,210,1)"]);
const dayTex = () => skyTex("day", [[0, "#7fb6ff"], [0.7, "#bfe0ff"], [1, "#fff1cc"]], [70, 60, 20, "rgba(255,250,220,1)"]);
const nightTex = () =>
  canvasTex("nightwin", 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#050b22");
    gr.addColorStop(1, "#16285a");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    const rnd = mulberry32(4);
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 40; i++) g.fillRect(rnd() * 256, rnd() * 150, 2, 2);
    g.fillStyle = "#fff4c8";
    g.beginPath();
    g.arc(190, 60, 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#0a1433";
    g.beginPath();
    g.arc(200, 54, 20, 0, Math.PI * 2);
    g.fill();
    // city lights
    for (let i = 0; i < 26; i++) {
      g.fillStyle = rnd() < 0.7 ? "#ffcf7a" : "#9fc4ff";
      g.fillRect(rnd() * 256, 180 + rnd() * 70, 5, 6);
    }
    g.strokeStyle = "#3a3f4a";
    g.lineWidth = 10;
    g.strokeRect(0, 0, 256, 256);
    g.beginPath();
    g.moveTo(128, 0);
    g.lineTo(128, 256);
    g.stroke();
  });

const bagTex = () =>
  canvasTex("flourbag", 256, 320, (g) => {
    g.fillStyle = "#f4ede0";
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = "#c9302c";
    g.fillRect(0, 70, 256, 70);
    g.fillStyle = "#ffffff";
    g.font = "bold 52px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("FARINHA", 128, 106);
    g.fillStyle = "#e0b04a";
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(70 + i * 30, 220, 10, 22, 0.3, 0, Math.PI * 2);
      g.fill();
    }
  });

const boxTex = () =>
  canvasTex("dbox", 256, 256, (g) => {
    g.fillStyle = "#c98c4a";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#b07636";
    g.fillRect(0, 118, 256, 20);
    g.fillStyle = "#f4f1ea";
    g.fillRect(70, 160, 116, 60);
    g.fillStyle = "#333";
    for (let i = 0; i < 4; i++) g.fillRect(82, 172 + i * 11, 70 + (i % 2) * 20, 5);
  });

const phoneTex = () =>
  canvasTex("phone", 300, 600, (g) => {
    g.fillStyle = "#101522";
    g.fillRect(0, 0, 300, 600);
    g.fillStyle = "#1f2a44";
    g.fillRect(0, 0, 300, 120);
    g.fillStyle = "#6fa8ff";
    g.beginPath();
    g.arc(60, 62, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.font = "bold 40px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("R", 60, 64);
    g.textAlign = "left";
    g.font = "bold 36px Arial";
    g.fillText("Rafa", 112, 50);
    g.font = "19px Arial";
    g.fillStyle = "#9fb0d0";
    g.fillText("visto há 2 anos", 112, 86);
    // old message bubble
    g.fillStyle = "#2b3756";
    g.fillRect(24, 170, 220, 70);
    g.fillStyle = "#e6ecf8";
    g.font = "26px Arial";
    g.fillText("Mãe, depois", 40, 195);
    g.fillText("a gente conversa.", 40, 225);
    g.fillStyle = "#7f8db0";
    g.font = "18px Arial";
    g.fillText("08/12/2024", 160, 258);
    // empty
    g.fillStyle = "#26324f";
    g.fillRect(16, 530, 268, 50);
    g.fillStyle = "#7f8db0";
    g.font = "22px Arial";
    g.fillText("Mensagem...", 34, 556);
  });

const photoTex = () =>
  canvasTex("photo", 512, 640, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 640);
    gr.addColorStop(0, "#8ec5f0");
    gr.addColorStop(0.62, "#cfe8ff");
    gr.addColorStop(0.62, "#7cbf63");
    gr.addColorStop(1, "#5d9e4b");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 640);
    g.fillStyle = "#ffe27a";
    g.beginPath();
    g.arc(420, 90, 40, 0, Math.PI * 2);
    g.fill();
    // young mom (dark bun, floral apron)
    const person = (x: number, y: number, s: number, hair: string, body: string, skin: string, bun: boolean) => {
      g.fillStyle = body;
      g.beginPath();
      g.moveTo(x - 60 * s, y + 230 * s);
      g.lineTo(x - 42 * s, y + 70 * s);
      g.lineTo(x + 42 * s, y + 70 * s);
      g.lineTo(x + 60 * s, y + 230 * s);
      g.fill();
      g.fillStyle = skin;
      g.beginPath();
      g.arc(x, y, 50 * s, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = hair;
      g.beginPath();
      g.arc(x, y - 12 * s, 52 * s, Math.PI, 0);
      g.fill();
      if (bun) {
        g.beginPath();
        g.arc(x, y - 62 * s, 22 * s, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#2b1a12";
      g.beginPath();
      g.arc(x - 17 * s, y + 4 * s, 5 * s, 0, Math.PI * 2);
      g.arc(x + 17 * s, y + 4 * s, 5 * s, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#7a2a2a";
      g.lineWidth = 4 * s;
      g.beginPath();
      g.arc(x, y + 18 * s, 16 * s, 0.2, Math.PI - 0.2);
      g.stroke();
    };
    person(190, 280, 1.15, "#4a2c1c", "#f08aa6", "#e2a77e", true);
    person(330, 390, 0.75, "#2b1a12", "#3d7bd1", "#c98b5e", false);
    // holding hands
    g.strokeStyle = "#e2a77e";
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(240, 420);
    g.lineTo(300, 470);
    g.stroke();
    // aged photo vignette
    const vg = g.createRadialGradient(256, 320, 160, 256, 320, 420);
    vg.addColorStop(0, "rgba(255,220,160,0)");
    vg.addColorStop(1, "rgba(120,80,30,0.45)");
    g.fillStyle = vg;
    g.fillRect(0, 0, 512, 640);
  });

const clothTex = () => {
  const t = canvasTex("cloth", 256, 256, (g) => {
    g.fillStyle = "#fbf3ea";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(214,48,58,0.75)";
    for (let i = 0; i < 8; i++) {
      g.fillRect(i * 32, 0, 16, 256);
      g.fillRect(0, i * 32, 256, 16);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
};

// ---------------------------------------------------------------- materials
const mats: Record<string, THREE.Material> = {};
const metal = () => (mats.metal ??= new THREE.MeshStandardMaterial({ color: "#cfd4da", metalness: 0.15, roughness: 0.35 }));
export const basic = (key: string, tex: THREE.Texture, opts: THREE.MeshBasicMaterialParameters = {}) =>
  (mats[`b${key}`] ??= new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, ...opts }));
export const std = (key: string, tex: THREE.Texture, opts: THREE.MeshStandardMaterialParameters = {}) =>
  (mats[`s${key}`] ??= new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, ...opts }));

// ---------------------------------------------------------------- props
export const Plane: React.FC<{ w: number; h: number; m: THREE.Material; p?: V3; rot?: V3; s?: V3 }> = ({ w, h, m, p, rot, s }) => (
  <mesh position={p} rotation={rot} scale={s} material={m}>
    <planeGeometry args={[w, h]} />
  </mesh>
);

/** aluminium marmita with optional open lid and food inside */
const Marmita: React.FC<{ lid: number; food?: boolean; note?: number }> = ({ lid, food = true, note = 0 }) => (
  <group>
    <mesh material={metal()} position={[0, 0.045, 0]}>
      <boxGeometry args={[0.3, 0.09, 0.2]} />
    </mesh>
    {food ? (
      <group position={[0, 0.088, 0]}>
        {/* rice */}
        <mesh position={[-0.065, 0, 0]} scale={[1, 0.35, 1]} material={clay("#fbf8ef")}>
          <sphereGeometry args={[0.075, 18, 12]} />
        </mesh>
        {/* beans */}
        <mesh position={[0.07, 0, 0]} scale={[1, 0.32, 1]} material={clay("#5a2d1c")}>
          <sphereGeometry args={[0.07, 18, 12]} />
        </mesh>
        <Ball r={0.018} c="#e2455f" p={[0.0, 0.02, 0.05]} />
        <Ball r={0.02} c="#5ea35a" p={[0.02, 0.018, -0.05]} />
      </group>
    ) : null}
    {/* lid: hinged on the back edge */}
    <group position={[0, 0.092, -0.1]} rotation={[-lid * 1.9, 0, 0]}>
      <mesh material={metal()} position={[0, 0.006, 0.1]}>
        <boxGeometry args={[0.31, 0.012, 0.205]} />
      </mesh>
      {/* the note tucked under the lid */}
      {note > 0 ? <Plane w={0.13} h={0.09} m={std("notesmall", noteTex("note1", ["Come bem,", "mãe."]))} p={[0.04, 0.014, 0.12 - note * 0.05]} rot={[-Math.PI / 2, 0, 0.15]} /> : null}
    </group>
    {/* dish towel knot */}
    <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0.3]} material={std("cloth", clothTex(), { side: THREE.DoubleSide })}>
      <planeGeometry args={[0.42, 0.34]} />
    </mesh>
  </group>
);

const Door: React.FC<{ open: number; color: string; plaque: string; plaqueBg?: string; hinge?: "left" | "right"; noteTex?: THREE.Texture; note?: number }> = ({
  open,
  color,
  plaque,
  plaqueBg,
  hinge = "left",
  noteTex: nt,
  note = 0,
}) => {
  const sgn = hinge === "left" ? 1 : -1;
  return (
    <group rotation={[0, sgn * open * 1.45, 0]}>
      <group position={[sgn * 0.45, 1.16, 0]}>
        <RB s={[0.9, 2.3, 0.06]} r={0.02} c={color} />
        {[0.48, -0.45].map((y) => (
          <RB key={y} s={[0.62, y > 0 ? 0.72 : 0.95, 0.03]} r={0.02} c={color} p={[0, y, 0.035]} />
        ))}
        <Ball r={0.035} m={clay("#d9b35a", "#000", 0, 0.35)} p={[-sgn * 0.36, -0.08, 0.06]} />
        <Plane w={0.18} h={0.09} m={std(`plq${plaque}`, plaqueTex(plaque, plaqueBg))} p={[0, 0.72, 0.052]} />
        {nt && note > 0 ? <Plane w={0.34} h={0.23} m={std("doornote", nt)} p={[0, 0.25, 0.055]} rot={[0, 0, 0.04]} s={[note, note, 1]} /> : null}
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- people
export type PersonCfg = {
  head: HeadKind;
  skin: string;
  hair?: string;
  top: string;
  bottom: string;
  shoes: string;
  skirt?: string;
  apron?: boolean;
  chef?: boolean;
  cap?: string;
  beanie?: string;
  headphones?: boolean;
  longHair?: boolean;
  scale?: number;
};

const CIDA: PersonCfg = { head: "grandma", skin: "#e8b08a", top: "#b99ad6", bottom: "#8f6fb8", skirt: "#b99ad6", shoes: "#d9516f", apron: true, scale: 0.9 };
const RAFAEL: PersonCfg = { head: "man", skin: "#d39a6c", hair: "#4a3022", top: "#f4f2ec", bottom: "#2b2f3a", shoes: "#1b1b1b", chef: true, beanie: "#c0472f" };
const JORGE: PersonCfg = { head: "old", skin: "#e2a77e", top: "#8a5a3a", bottom: "#4a4a52", shoes: "#3a2a1a" };
const MOCA: PersonCfg = { head: "woman", skin: "#a8724b", hair: "#1f140e", top: "#4fb08a", bottom: "#2f3b6b", shoes: "#f4f4f4", headphones: true, scale: 0.95 };
const ENTREGADOR: PersonCfg = { head: "man", skin: "#8a5a3c", hair: "#140c08", top: "#d6453b", bottom: "#2f3340", shoes: "#222", cap: "#d6453b" };

const REST: ArmPose = { sx: -0.1, sz: 0.1, ex: -0.15 };

export const Person: React.FC<{
  cfg: PersonCfg;
  t: number;
  face: Face;
  armL?: ArmPose;
  armR?: ArmPose;
  walk?: number;
  sit?: boolean;
  headYaw?: number;
  headPitch?: number;
  lean?: number;
  seed?: number;
  talk?: number;
}> = ({ cfg, t, face, armL = REST, armR = REST, walk = 0, sit = false, headYaw = 0, headPitch = 0, lean = 0, seed = 0, talk = 0 }) => {
  const sc = cfg.scale ?? 1;
  const hipY = sit ? 0.5 : 0.86;
  const sw = walk > 0 ? Math.sin(t * 7.5 + seed) : 0;
  const bob = walk > 0 ? Math.abs(Math.cos(t * 7.5 + seed)) * 0.025 : 0;
  const breath = 1 + Math.sin(t * 1.7 + seed) * 0.012;
  const ph = (t + seed * 0.37) % 3.1;
  const blink = ph < 0.13 ? 1 - Math.abs(ph - 0.065) / 0.065 : 0;
  const torsoY = hipY + 0.36;
  const swing = (a: ArmPose, sd: number): ArmPose => ({ ...a, sx: a.sx + sd * sw * 0.45 * walk });
  return (
    <group scale={[sc, sc, sc]} position={[0, bob, 0]} rotation={[0, 0, lean]}>
      {/* legs */}
      {[-1, 1].map((sd) =>
        sit ? (
          <group key={sd}>
            <RB s={[0.17, 0.17, 0.46]} r={0.07} c={cfg.bottom} p={[sd * 0.11, hipY, 0.18]} />
            <RB s={[0.15, 0.46, 0.16]} r={0.06} c={cfg.bottom} p={[sd * 0.11, hipY - 0.24, 0.4]} />
            <RB s={[0.16, 0.09, 0.26]} r={0.04} c={cfg.shoes} p={[sd * 0.11, 0.045, 0.46]} />
          </group>
        ) : (
          <group key={sd} position={[sd * 0.11, hipY, 0]} rotation={[sd * sw * 0.5 * walk, 0, 0]}>
            <Cap r={0.075} len={0.6} c={cfg.bottom} p={[0, -0.42, 0]} />
            <RB s={[0.16, 0.09, 0.27]} r={0.04} c={cfg.shoes} p={[0, -0.82, 0.05]} />
          </group>
        ),
      )}
      {/* skirt / robe */}
      {cfg.skirt ? (
        <mesh position={[0, sit ? hipY + 0.02 : hipY - 0.2, sit ? 0.12 : 0]} material={clay(cfg.skirt)}>
          <cylinderGeometry args={[0.27, sit ? 0.32 : 0.36, sit ? 0.2 : 0.62, 24]} />
        </mesh>
      ) : null}
      {/* torso */}
      <group position={[0, torsoY, 0]} scale={[1, breath, 1]}>
        <RB s={[0.52, 0.66, 0.32]} r={0.15} c={cfg.top} />
        <mesh position={[0, -0.32, 0]} material={clay(cfg.skirt ?? cfg.top)}>
          <cylinderGeometry args={[0.24, 0.27, 0.12, 20]} />
        </mesh>
        {cfg.apron ? (
          <group>
            <Plane w={0.4} h={0.62} m={std("apron", floralTex())} p={[0, -0.12, 0.165]} />
            {cfg.skirt ? <Plane w={0.48} h={0.5} m={std("apron", floralTex())} p={[0, -0.6, 0.29]} rot={[-0.11, 0, 0]} /> : null}
            {[-1, 1].map((sd) => (
              <RB key={sd} s={[0.04, 0.3, 0.02]} r={0.01} c="#e2455f" p={[sd * 0.14, 0.2, 0.162]} />
            ))}
          </group>
        ) : null}
        {cfg.chef ? (
          <group>
            {[-1, 1].map((sd) => [0.14, 0.02, -0.1].map((y) => <Ball key={`${sd}${y}`} r={0.02} c="#2b2f3a" p={[sd * 0.09, y, 0.165]} />))}
            <RB s={[0.3, 0.06, 0.3]} r={0.03} c="#f4f2ec" p={[0, 0.33, 0]} />
          </group>
        ) : null}
      </group>
      {/* neck + head */}
      <mesh position={[0, torsoY + 0.39, 0.01]} material={clay(cfg.skin)}>
        <cylinderGeometry args={[0.08, 0.09, 0.14, 16]} />
      </mesh>
      <group position={[0, torsoY + 0.62, 0.03]} rotation={[headPitch, headYaw, 0]}>
        <Head kind={cfg.head} face={face} talk={talk} blink={blink} t={t} skinColor={cfg.skin} hairColor={cfg.hair} />
        {cfg.longHair ? (
          <group>
            {[-1, 1].map((sd) => (
              <RB key={sd} s={[0.09, 0.46, 0.24]} r={0.045} c={cfg.hair ?? "#3b2418"} p={[sd * 0.235, -0.13, -0.07]} />
            ))}
            <RB s={[0.46, 0.5, 0.14]} r={0.07} c={cfg.hair ?? "#3b2418"} p={[0, -0.12, -0.2]} />
          </group>
        ) : null}
        {cfg.beanie ? (
          <mesh position={[0, 0.06, -0.02]} rotation={[-0.25, 0, 0]} material={clay(cfg.beanie)}>
            <sphereGeometry args={[0.305, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
          </mesh>
        ) : null}
        {cfg.cap ? (
          <group>
            <mesh position={[0, 0.07, -0.01]} rotation={[-0.2, 0, 0]} material={clay(cfg.cap)}>
              <sphereGeometry args={[0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
            </mesh>
            <RB s={[0.3, 0.025, 0.2]} r={0.01} c={cfg.cap} p={[0, 0.15, 0.26]} rot={[0.15, 0, 0]} />
          </group>
        ) : null}
        {cfg.headphones ? (
          <group>
            <mesh position={[0, 0.02, -0.02]} material={clay("#f2f2f2")}>
              <torusGeometry args={[0.3, 0.025, 10, 32, Math.PI]} />
            </mesh>
            {[-1, 1].map((sd) => (
              <RB key={sd} s={[0.07, 0.14, 0.12]} r={0.04} c="#f2f2f2" p={[sd * 0.28, -0.01, -0.02]} />
            ))}
          </group>
        ) : null}
      </group>
      {/* arms */}
      <Arm side={-1} pose={swing(armL, -1)} sleeve={cfg.top} skin={cfg.skin} upper={0.3} lower={0.27} r={0.07} at={[-0.31, torsoY + 0.25, 0]} />
      <Arm side={1} pose={swing(armR, 1)} sleeve={cfg.top} skin={cfg.skin} upper={0.3} lower={0.27} r={0.07} at={[0.31, torsoY + 0.25, 0]} />
    </group>
  );
};

// ---------------------------------------------------------------- sets
const WALL = "#f1e3c8";
const WAINS = "#c99a6a";

/** wall along x at depth z, with openings [x0,x1] (height H) */
const WallX: React.FC<{ z: number; x0: number; x1: number; holes: [number, number][]; H?: number; c?: string; facing: 1 | -1 }> = ({ z, x0, x1, holes, H = 2.35, c = WALL, facing }) => {
  const segs: [number, number][] = [];
  let cur = x0;
  [...holes].sort((a, b) => a[0] - b[0]).forEach(([a, b]) => {
    if (a > cur) segs.push([cur, a]);
    cur = b;
  });
  if (cur < x1) segs.push([cur, x1]);
  const top = 3.0;
  return (
    <group>
      {segs.map(([a, b]) => (
        <group key={a}>
          <RB s={[b - a, top, 0.1]} r={0.02} c={c} p={[(a + b) / 2, top / 2, z]} />
          <RB s={[b - a, 0.9, 0.04]} r={0.01} c={WAINS} p={[(a + b) / 2, 0.45, z + facing * 0.06]} />
          <RB s={[b - a, 0.04, 0.06]} r={0.01} c="#a87a4c" p={[(a + b) / 2, 0.92, z + facing * 0.07]} />
        </group>
      ))}
      {holes.map(([a, b]) => (
        <group key={`h${a}`}>
          <RB s={[b - a, top - H, 0.1]} r={0.02} c={c} p={[(a + b) / 2, H + (top - H) / 2, z]} />
          {/* frame */}
          <RB s={[b - a + 0.12, 0.08, 0.14]} r={0.02} c="#e8d8b8" p={[(a + b) / 2, H + 0.04, z]} />
          {[a - 0.03, b + 0.03].map((x) => (
            <RB key={x} s={[0.08, H, 0.14]} r={0.02} c="#e8d8b8" p={[x, H / 2, z]} />
          ))}
        </group>
      ))}
    </group>
  );
};

const Hallway: React.FC<{
  t: number;
  doorOpen: number;
  jorgeDoor: number;
  elevator: number;
  flour: number;
  prints: number;
  printsWalk: number;
}> = ({ t, doorOpen, jorgeDoor, elevator, flour, prints, printsWalk }) => {
  const glow = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,210,150,0.35)", "cidaglow");
  const floorT = tileTex("hallfloor", "#e9d6b4", "#c9764f", 15);
  // big footprints from the door to the service stairs
  const steps = useMemo(() => {
    const out: { x: number; z: number; rot: number; sd: number }[] = [];
    for (let i = 0; i < 13; i++) {
      const k = i / 12;
      const x = 0.25 - k * 5.3;
      const z = -0.25 - k * 0.55;
      const sd = i % 2 === 0 ? 1 : -1;
      out.push({ x, z: z + sd * 0.09, rot: Math.PI / 2 + 0.08, sd });
    }
    return out;
  }, []);
  return (
    <group>
      {/* floor + ceiling */}
      <Plane w={15} h={2.5} m={std("hallfloor", floorT)} p={[0, 0, 0]} rot={[-Math.PI / 2, 0, 0]} />
      <Plane w={15} h={2.5} m={clay("#f6ecd8")} p={[0, 3.0, 0]} rot={[Math.PI / 2, 0, 0]} />
      {[-4, 0, 4].map((x) => (
        <group key={x}>
          <Ball r={0.16} m={clay("#fff6dc", "#ffd27a", 1.6)} p={[x, 2.95, 0]} s={[1, 0.35, 1]} />
          <pointLight position={[x, 2.6, 0]} color="#ffd9a0" intensity={2.2} distance={4.5} decay={1.6} />
        </group>
      ))}
      {/* back wall: Cida's door (x 0), elevator (x 3.2), service door (x -5.2) */}
      <WallX z={-1.25} x0={-7.5} x1={7.5} holes={[[-0.47, 0.47], [2.6, 3.8]]} facing={1} />
      <WallX z={1.25} x0={-7.5} x1={7.5} holes={[[-2.07, -1.13]]} facing={-1} />
      {/* end walls */}
      <RB s={[0.1, 3, 2.5]} r={0.02} c={WALL} p={[-7.5, 1.5, 0]} />
      <RB s={[0.1, 3, 2.5]} r={0.02} c={WALL} p={[7.5, 1.5, 0]} />
      {/* sunrise window at the east end */}
      <Plane w={1.5} h={1.5} m={basic("dawnwin", dawnTex())} p={[7.43, 1.7, 0]} rot={[0, -Math.PI / 2, 0]} />
      <Glow tex={glow} position={[7.2, 1.7, 0]} size={3.2} color="#ffb070" opacity={0.55} />
      <RB s={[0.3, 0.06, 1.6]} r={0.02} c="#f4efe6" p={[7.35, 0.93, 0]} />
      {/* plant */}
      <group position={[6.6, 0, -0.85]}>
        <mesh position={[0, 0.22, 0]} material={clay("#c9764f")}>
          <cylinderGeometry args={[0.18, 0.14, 0.44, 18]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((k) => (
          <Ball key={k} r={0.16} c="#4f9a4a" p={[Math.cos(k * 1.3) * 0.12, 0.6 + (k % 2) * 0.18, Math.sin(k * 1.3) * 0.12]} s={[0.7, 1.4, 0.7]} />
        ))}
      </group>
      {/* Cida's door + apartment glimpse */}
      <group position={[-0.45, 0, -1.22]}>
        <Door open={doorOpen} color="#a8673c" plaque="204" />
      </group>
      <group position={[0, 0, -2.6]}>
        <Plane w={2.6} h={2.6} m={clay("#8a5a3a")} p={[0, 0.005, 0]} rot={[-Math.PI / 2, 0, 0]} />
        <RB s={[2.6, 3, 0.1]} r={0.02} c="#f3d7b6" p={[0, 1.5, -1.3]} />
        <RB s={[0.1, 3, 2.6]} r={0.02} c="#f3d7b6" p={[-1.3, 1.5, 0]} />
        <RB s={[0.1, 3, 2.6]} r={0.02} c="#f3d7b6" p={[1.3, 1.5, 0]} />
        <pointLight position={[0, 2.2, 0]} color="#ffcf90" intensity={3} distance={4} />
        <RB s={[0.5, 0.7, 0.05]} r={0.02} c="#7a4a2a" p={[0.6, 1.6, -1.24]} />
      </group>
      {/* doormat */}
      <RB s={[0.85, 0.02, 0.5]} r={0.01} c="#9b5f2e" p={[0, 0.012, -0.85]} />
      {/* Jorge's door (front wall) + apt glimpse */}
      <group position={[-1.15, 0, 1.22]} rotation={[0, Math.PI, 0]}>
        <Door open={jorgeDoor} color="#5f7f5a" plaque="203" hinge="left" />
      </group>
      <group position={[-1.6, 0, 2.6]}>
        <RB s={[2.4, 3, 0.1]} r={0.02} c="#d9c7a0" p={[0, 1.5, 1.2]} />
        <pointLight position={[0, 2.1, 0]} color="#ffd59a" intensity={2.2} distance={3.5} />
      </group>
      {/* elevator */}
      <group position={[3.2, 0, -1.25]}>
        <RB s={[1.4, 2.5, 0.12]} r={0.02} c="#b9bec6" p={[0, 1.25, 0.03]} />
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * (0.3 + elevator * 0.55), 1.12, 0.07]} material={metal()}>
            <boxGeometry args={[0.6, 2.24, 0.04]} />
          </mesh>
        ))}
        <Plane w={0.3} h={0.16} m={basic("elv3", signTex("3", "#1b1b1b"))} p={[0, 2.42, 0.1]} />
        {/* cab */}
        <RB s={[1.3, 2.4, 1.3]} r={0.02} c="#c9ced6" p={[0, 1.2, -0.72]} />
        <pointLight position={[0, 2.1, -0.5]} color="#eaf2ff" intensity={elevator * 3} distance={3} />
      </group>
      {/* service stairs door */}
      <group position={[-5.2, 0, -1.19]}>
        <RB s={[0.95, 2.3, 0.06]} r={0.02} c="#8f9a86" p={[0, 1.15, 0]} />
        <RB s={[0.3, 0.06, 0.06]} r={0.02} c="#5c6370" p={[0.25, 1.05, 0.05]} />
        <Plane w={0.6} h={0.19} m={basic("servico", signTex("SERVIÇO", "#2e8b4f"))} p={[0, 2.5, 0.06]} />
      </group>
      {/* flour on the floor in front of the door */}
      {flour > 0.01 ? (
        <group>
          <mesh position={[0, 0.015, -0.45]} rotation={[-Math.PI / 2, 0, 0]} scale={[flour, flour, 1]}>
            <circleGeometry args={[0.6, 40]} />
            <meshStandardMaterial color="#fbfaf6" roughness={1} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <mesh key={k} position={[Math.cos(k * 2.1) * 0.45 * flour, 0.016, -0.45 + Math.sin(k * 2.1) * 0.4 * flour]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.12 + (k % 3) * 0.04, 20]} />
              <meshStandardMaterial color="#fbfaf6" roughness={1} />
            </mesh>
          ))}
        </group>
      ) : null}
      {/* footprints */}
      {prints > 0
        ? steps.map((s, i) => {
            const vis = interpolate(printsWalk, [i / 13, (i + 0.6) / 13], [0, 1], clamp) * prints;
            if (vis <= 0) return null;
            const inFlour = Math.hypot(s.x, s.z + 0.45) < 0.55;
            const col = inFlour ? "#8a5638" : "#fbfaf6";
            const op = inFlour ? 0.85 : Math.max(0.45, 1 - i * 0.04);
            return (
              <group key={i} position={[s.x, 0.02, s.z]} rotation={[-Math.PI / 2, 0, s.rot]}>
                <mesh scale={[0.11, 0.25, 1]} position={[0, -0.02, -0.001]}>
                  <circleGeometry args={[1, 20]} />
                  <meshBasicMaterial color="#5a4030" transparent opacity={0.35 * vis} depthWrite={false} />
                </mesh>
                <mesh scale={[0.09, 0.15, 1]} position={[0, 0.05, 0]}>
                  <circleGeometry args={[1, 20]} />
                  <meshBasicMaterial color={col} transparent opacity={op * vis} depthWrite={false} />
                </mesh>
                <mesh scale={[0.075, 0.08, 1]} position={[0, -0.14, 0]}>
                  <circleGeometry args={[1, 20]} />
                  <meshBasicMaterial color={col} transparent opacity={op * vis} depthWrite={false} />
                </mesh>
              </group>
            );
          })
        : null}
      {/* dust motes in the sun */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
        <Ball key={k} r={0.01} m={clay("#fff3d0", "#ffd27a", 1)} p={[5 + Math.sin(k * 3.1 + t * 0.3) * 1.5, 1.0 + ((k * 0.37 + t * 0.05) % 1.4), Math.cos(k * 1.7) * 0.8]} />
      ))}
    </group>
  );
};

const stairY = (x: number) => (x <= 0 ? 0 : x >= 3 ? -1.7 : -(x / 3) * 1.7);

const Stairwell: React.FC = () => {
  const glow = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,170,90,0.35)", "stairglow");
  return (
    <group>
      {/* top landing */}
      <RB s={[2.2, 0.2, 1.4]} r={0.02} c="#b7b0a2" p={[-1.1, -0.1, 0]} />
      {Array.from({ length: 10 }).map((_, i) => {
        const y = -(i + 1) * 0.17;
        const h = y + 2.4;
        return <RB key={i} s={[0.3, h, 1.3]} r={0.02} c={i % 2 ? "#bcb5a6" : "#c4bdae"} p={[0.15 + i * 0.3, y - h / 2, 0]} />;
      })}
      <RB s={[0.1, 5, 1.4]} r={0.02} c="#d7e0cc" p={[-2.2, 0.3, 0]} />
      <RB s={[0.06, 2.1, 0.8]} r={0.02} c="#8f9a86" p={[-2.14, 1.05, 0.1]} />
      {/* bottom landing */}
      <RB s={[2.4, 0.2, 1.4]} r={0.02} c="#b7b0a2" p={[4.2, -1.8, 0]} />
      {/* walls */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <RB s={[8, 5, 0.1]} r={0.02} c="#d7e0cc" p={[1.5, 0.3, sd * 0.72]} />
          <RB s={[8, 0.6, 0.04]} r={0.01} c="#9fb08f" p={[1.5, -1.5, sd * 0.66]} />
        </group>
      ))}
      {/* handrail */}
      <mesh position={[1.5, 0.05, -0.6]} rotation={[0, 0, -Math.atan2(1.7, 3)]} material={clay("#e0b84a", "#000", 0, 0.4)}>
        <cylinderGeometry args={[0.03, 0.03, 3.6, 10]} />
      </mesh>
      {/* far wall with dawn window + exit door */}
      <RB s={[0.1, 5, 1.4]} r={0.02} c="#d7e0cc" p={[5.4, 0.3, 0]} />
      <Plane w={0.9} h={1.1} m={basic("dawnwin2", dawnTex())} p={[5.34, -0.25, 0.25]} rot={[0, -Math.PI / 2, 0]} />
      <Glow tex={glow} position={[5.2, -0.25, 0.25]} size={2.8} color="#ffaa60" opacity={0.7} />
      <RB s={[0.06, 2.1, 0.75]} r={0.02} c="#8f9a86" p={[5.33, -0.65, -0.3]} />
      <Plane w={0.5} h={0.16} m={basic("saida", signTex("SAÍDA", "#2e8b4f"))} p={[5.3, 0.6, -0.3]} rot={[0, -Math.PI / 2, 0]} />
      <pointLight position={[4.6, 0.4, 0.2]} color="#ffb070" intensity={5} distance={6} decay={1.4} />
      <pointLight position={[-0.6, 2.0, 0]} color="#fff0d0" intensity={2.4} distance={5} />
      {/* ceiling */}
      <RB s={[8, 0.1, 1.5]} r={0.02} c="#e6ecdf" p={[1.5, 2.8, 0]} />
    </group>
  );
};

const KitchenNight: React.FC<{ t: number }> = ({ t }) => {
  const steam = makeGlowTexture("rgba(255,255,255,0.9)", "rgba(255,255,255,0.25)", "steam");
  const lampGlow = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,190,110,0.4)", "lampglow");
  return (
    <group>
      <Plane w={6} h={4} m={std("kfloor", tileTex("kfloor", "#3c4250", "#2c313c", 8))} rot={[-Math.PI / 2, 0, 0]} />
      <RB s={[6, 3, 0.1]} r={0.02} c="#5b6b6f" p={[0, 1.5, -1.5]} />
      {/* tiles behind counter */}
      <Plane w={3.4} h={0.8} m={std("ktile", tileTex("ktile", "#e8eef0", "#cfd9dc", 12))} p={[0, 1.35, -1.44]} />
      <Plane w={1.2} h={0.9} m={basic("nightwin", nightTex())} p={[0.9, 2.1, -1.44]} />
      {/* counter */}
      <RB s={[3.4, 0.9, 0.62]} r={0.03} c="#8a9aa0" p={[0, 0.45, -1.15]} />
      <RB s={[3.5, 0.06, 0.66]} r={0.02} m={metal()} p={[0, 0.92, -1.15]} />
      {/* stove + pan */}
      <RB s={[0.7, 0.04, 0.5]} r={0.01} c="#1b1b1b" p={[-0.55, 0.96, -1.15]} />
      <mesh position={[-0.55, 1.03, -1.12]} material={clay("#2b2b2b", "#000", 0, 0.5)}>
        <cylinderGeometry args={[0.2, 0.17, 0.1, 24]} />
      </mesh>
      <mesh position={[-0.55, 1.07, -1.12]} scale={[1, 0.25, 1]} material={clay("#5a2d1c")}>
        <sphereGeometry args={[0.18, 20, 10]} />
      </mesh>
      <Ball r={0.06} m={clay("#ff7a2a", "#ff5a00", 2)} p={[-0.55, 0.97, -1.12]} s={[2.4, 0.2, 2.4]} />
      {[0, 1, 2, 3].map((k) => {
        const ph = (t * 0.45 + k * 0.25) % 1;
        return <Glow key={k} tex={steam} position={[-0.55 + Math.sin(k * 2 + t) * 0.06, 1.15 + ph * 0.6, -1.1]} size={0.25 + ph * 0.3} color="#ffffff" opacity={0.35 * (1 - ph)} />;
      })}
      {/* marmitas lined up */}
      {[0, 1, 2].map((k) => (
        <group key={k} position={[0.25 + k * 0.38, 0.95, -1.1]}>
          <Marmita lid={1} />
        </group>
      ))}
      {/* hanging lamp */}
      <mesh position={[-0.2, 2.75, -0.6]} material={clay("#222")}>
        <cylinderGeometry args={[0.01, 0.01, 0.6, 6]} />
      </mesh>
      <mesh position={[-0.2, 2.4, -0.6]} material={clay("#2f8f9d")}>
        <coneGeometry args={[0.22, 0.2, 24, 1, true]} />
      </mesh>
      <Glow tex={lampGlow} position={[-0.2, 2.3, -0.6]} size={0.8} color="#ffc070" opacity={0.9} />
      <pointLight position={[-0.2, 2.2, -0.5]} color="#ffc070" intensity={7} distance={5} decay={1.4} />
      <pointLight position={[1, 2, -1]} color="#4d6cff" intensity={0.6} distance={4} />
      <pointLight position={[-0.4, 1.25, -0.85]} color="#ffb070" intensity={1.6} distance={2.5} />
    </group>
  );
};

const TealDoorSet: React.FC<{ open: number; note: number }> = ({ open, note }) => {
  const nt = noteTex("note2", ["Amanhã o café", "é aqui em casa.", "— Mãe"], false);
  return (
    <group>
      <Plane w={6} h={3} m={std("tfloor", tileTex("tfloor", "#d8d2c6", "#b9b0a0", 8))} rot={[-Math.PI / 2, 0, 0]} />
      <WallX z={-1.25} x0={-3} x1={3} holes={[[-0.47, 0.47]]} c="#cfe3ea" facing={1} />
      <group position={[-0.45, 0, -1.22]}>
        <Door open={open} color="#2f8f9d" plaque="51" plaqueBg="#f2f2f2" noteTex={nt} note={open > 0.01 ? 0 : note} />
      </group>
      <RB s={[0.85, 0.02, 0.5]} r={0.01} c="#5a6b7a" p={[0, 0.012, -0.85]} />
      {/* his apartment beyond */}
      <group position={[0, 0, -2.6]}>
        <RB s={[2.6, 3, 0.1]} r={0.02} c="#3d4a5a" p={[0, 1.5, -1.3]} />
        <pointLight position={[0, 2.2, 0]} color="#ffe1b0" intensity={2} distance={4} />
      </group>
      <pointLight position={[0, 2.6, 0.2]} color="#ffe2b0" intensity={2.5} distance={5} />
    </group>
  );
};

const HomeKitchen: React.FC<{ t: number; end: boolean }> = ({ t, end }) => {
  const steam = makeGlowTexture("rgba(255,255,255,0.9)", "rgba(255,255,255,0.25)", "steam");
  const sun = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,220,150,0.35)", "sunglow");
  return (
    <group>
      <Plane w={6} h={5} m={std("hfloor", tileTex("hfloor", "#f0e2c8", "#d9a06a", 10))} rot={[-Math.PI / 2, 0, 0]} />
      <RB s={[6, 3.2, 0.1]} r={0.02} c="#f6dcb8" p={[0, 1.6, -1.6]} />
      <RB s={[0.1, 3.2, 4]} r={0.02} c="#f2d2ad" p={[-2.2, 1.6, 0.4]} />
      <RB s={[0.1, 3.2, 4]} r={0.02} c="#f2d2ad" p={[2.2, 1.6, 0.4]} />
      {/* window + curtains */}
      <Plane w={1.3} h={1.2} m={basic("daywin", dayTex())} p={[0.6, 1.75, -1.54]} />
      <Glow tex={sun} position={[0.6, 1.75, -1.4]} size={3} color="#fff0c0" opacity={0.55} />
      {[-1, 1].map((sd) => (
        <RB key={sd} s={[0.3, 1.5, 0.05]} r={0.04} c="#f08aa6" p={[0.6 + sd * 0.78, 1.7, -1.5]} />
      ))}
      {/* family photo on the wall */}
      <group position={[-1.05, 1.65, -1.53]}>
        <RB s={[0.6, 0.74, 0.05]} r={0.02} c="#8a5a2a" />
        <Plane w={0.5} h={0.63} m={std("photo", photoTex())} p={[0, 0, 0.03]} />
      </group>
      {/* table */}
      <mesh position={[0, 0.76, 0]} material={std("tcloth", clothTex())}>
        <cylinderGeometry args={[0.7, 0.7, 0.04, 40]} />
      </mesh>
      <mesh position={[0, 0.66, 0]} material={std("tclothside", clothTex(), { side: THREE.DoubleSide })}>
        <cylinderGeometry args={[0.71, 0.74, 0.2, 40, 1, true]} />
      </mesh>
      <mesh position={[0, 0.38, 0]} material={clay("#8a5a3a")}>
        <cylinderGeometry args={[0.06, 0.12, 0.76, 12]} />
      </mesh>
      {end ? (
        <group>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.28, 0.78, 0.18]}>
              <mesh position={[0, 0.06, 0]} material={clay("#fbf7ef")}>
                <cylinderGeometry args={[0.06, 0.05, 0.12, 20]} />
              </mesh>
              <mesh position={[0, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]} material={clay("#4a2512")}>
                <circleGeometry args={[0.055, 20]} />
              </mesh>
              <mesh position={[sd * 0.07, 0.06, 0]} rotation={[0, 0, Math.PI / 2]} material={clay("#fbf7ef")}>
                <torusGeometry args={[0.03, 0.01, 8, 16]} />
              </mesh>
              {[0, 1].map((k) => {
                const ph = (t * 0.4 + k * 0.5 + (sd > 0 ? 0.25 : 0)) % 1;
                return <Glow key={k} tex={steam} position={[Math.sin(t + k) * 0.02, 0.2 + ph * 0.35, 0]} size={0.12 + ph * 0.18} color="#ffffff" opacity={0.4 * (1 - ph)} />;
              })}
            </group>
          ))}
          {/* coffee pot */}
          <group position={[0, 0.78, -0.25]}>
            <mesh position={[0, 0.14, 0]} material={metal()}>
              <cylinderGeometry args={[0.08, 0.1, 0.28, 20]} />
            </mesh>
            <Ball r={0.03} c="#222" p={[0, 0.3, 0]} />
          </group>
          {/* bread basket */}
          <group position={[-0.32, 0.79, -0.18]}>
            <mesh position={[0, 0.04, 0]} material={clay("#c9944a")}>
              <cylinderGeometry args={[0.14, 0.1, 0.08, 18]} />
            </mesh>
            {[0, 1, 2].map((k) => (
              <Ball key={k} r={0.06} c="#e2a45a" p={[-0.05 + k * 0.05, 0.1, (k % 2) * 0.04 - 0.02]} s={[1.4, 0.8, 0.9]} />
            ))}
          </group>
          {/* the marmita, back home */}
          <group position={[0.34, 0.78, -0.2]} rotation={[0, -0.4, 0]}>
            <Marmita lid={0} food={false} />
          </group>
          {/* flowers */}
          <group position={[0.05, 0.78, -0.45]}>
            <mesh position={[0, 0.1, 0]} material={clay("#7fb6d6")}>
              <cylinderGeometry args={[0.05, 0.06, 0.2, 16]} />
            </mesh>
            {[0, 1, 2, 3].map((k) => (
              <Ball key={k} r={0.04} c={["#e2455f", "#f2a23a", "#f08aa6", "#ffe066"][k]} p={[Math.cos(k * 1.6) * 0.07, 0.3 + (k % 2) * 0.05, Math.sin(k * 1.6) * 0.05]} />
            ))}
          </group>
        </group>
      ) : null}
      {/* chairs */}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.95, 0, 0.1]} rotation={[0, (-sd * Math.PI) / 2, 0]}>
          <RB s={[0.5, 0.06, 0.5]} r={0.03} c="#a8673c" p={[0, 0.48, 0]} />
          <RB s={[0.5, 0.6, 0.06]} r={0.03} c="#a8673c" p={[0, 0.8, -0.24]} />
          {[-1, 1].map((a) => [-1, 1].map((b) => <RB key={`${a}${b}`} s={[0.05, 0.46, 0.05]} r={0.02} c="#8a5a2a" p={[a * 0.2, 0.23, b * 0.2]} />))}
        </group>
      ))}
      <pointLight position={[0.6, 2.0, -0.6]} color="#fff0d0" intensity={4} distance={6} />
    </group>
  );
};

// flour particles falling from the bag
const FlourFall: React.FC<{ t: number; on: number; from: V3 }> = ({ t, on, from }) => {
  const parts = useMemo(() => {
    const rnd = mulberry32(31);
    return Array.from({ length: 60 }).map(() => ({ ph: rnd(), dx: (rnd() - 0.5) * 0.3, dz: (rnd() - 0.5) * 0.3, s: 0.008 + rnd() * 0.012 }));
  }, []);
  if (on <= 0) return null;
  return (
    <group>
      {parts.map((p, i) => {
        const k = (t * 1.6 + p.ph) % 1;
        const y = from[1] - k * from[1];
        return <Ball key={i} r={p.s} m={clay("#fbfaf6", "#ffffff", 0.3)} p={[from[0] + p.dx * k, Math.max(0.02, y), from[2] + p.dz * k]} />;
      })}
    </group>
  );
};

// ---------------------------------------------------------------- main
export const CidaScene3D: React.FC<{
  shot: CidaShot;
  durationInFrames?: number;
  faces?: Record<string, string>;
  beats?: number[];
}> = ({ shot, durationInFrames, faces, beats = [] }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames: compDur } = useVideoConfig();
  const dur = Math.max(1, durationInFrames ?? compDur);
  const durSec = dur / fps;
  const t = frame / fps;
  const lin = Math.min(1, Math.max(0, frame / dur));
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const b = (i: number, d: number) => beats[i] ?? durSec * d;
  const ramp = (at: number, len: number) => interpolate(t, [at, at + len], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

  const fC = (faces?.cida ?? "neutral") as Face;
  const fR = (faces?.rafael ?? "neutral") as Face;
  const fX = (faces?.other ?? "neutral") as Face;

  const ASPECT = width / height;
  const frameBy = (look0: THREE.Vector3, look1: THREE.Vector3, dir: THREE.Vector3, w0: number, w1: number, fov = 50): Cam => {
    const w = w0 + (w1 - w0) * p;
    const dist = w / 2 / (Math.tan(((fov / 2) * Math.PI) / 180) * ASPECT);
    const look = look0.clone().lerp(look1, p);
    return { pos: look.clone().add(dir.clone().normalize().multiplyScalar(dist)), look, fov };
  };

  const set: "hall" | "stair" | "kitchen" | "teal" | "home" = ["stairs-chase", "stairs-back", "cida-recognize"].includes(shot)
    ? "stair"
    : shot === "rafael-cook"
      ? "kitchen"
      : ["cida-note-door", "rafael-reads"].includes(shot)
        ? "teal"
        : ["photo", "cida-phone", "breakfast-end"].includes(shot)
          ? "home"
          : "hall";

  // ----- hallway state
  const doorOpen = shot === "cida-door" ? ramp(b(0, 0.25) - 0.2, 0.7) : ["lunch-open", "note-close", "suspect-jorge", "suspect-moca", "suspect-delivery", "flour"].includes(shot) ? 1 : 0;
  const jorgeDoor = shot === "suspect-jorge" ? 0.35 + ramp(0.1, 0.6) * 0.25 - ramp(b(0, 0.7), 0.5) * 0.45 : 0;
  const elevator = shot === "suspect-moca" ? ramp(0.05, 0.8) : 0;
  const flourAmt = shot === "flour" ? ramp(b(0, 0.3), 1.6) : shot === "footprints" ? 1 : 0;
  const prints = shot === "footprints" ? ramp(b(0, 0.3) - 0.2, 0.3) : 0;
  const printsWalk = shot === "footprints" ? interpolate(t, [b(0, 0.3) - 0.2, b(1, 0.75)], [0, 1], clamp) : 0;

  // X stamps for wrong suspects
  const xAt = shot === "suspect-jorge" || shot === "suspect-moca" ? b(0, 0.7) : shot === "suspect-delivery" ? b(1, 0.75) : 1e9;
  const xPop = interpolate(t, [xAt, xAt + 0.12, xAt + 0.25], [0, 1.25, 1], clamp);

  // ----- camera
  const CF: V3 = [0, 0, -0.95]; // Cida in her doorway
  let cam: Cam;
  switch (shot) {
    case "hall-mat":
      cam = lerpCam([v(1.9, 0.55, 1.05), v(0, 0.18, -0.8), 48], [v(0.95, 0.42, 0.25), v(0, 0.12, -0.82), 44], p);
      break;
    case "cida-door":
      cam = frameBy(v(0, 1.12, -1.0), v(0, 1.2, -1.0), v(0.18, 0.05, 1), 1.5, 1.3, 70);
      break;
    case "lunch-open":
      cam = frameBy(v(0, 1.05, -0.55), v(0, 1.08, -0.56), v(0.12, 0.85, 1), 0.92, 0.76);
      break;
    case "note-close":
      cam = frameBy(v(0, 1.3, -0.45), v(0, 1.3, -0.45), v(0.02, 0.05, 1), 0.62, 0.52);
      break;
    case "suspect-jorge":
      cam = lerpCam([v(0.6, 1.62, -0.6), v(-1.55, 1.45, 1.2), 46], [v(0.5, 1.6, -0.5), v(-1.6, 1.5, 1.25), 40], p);
      break;
    case "suspect-moca":
      cam = lerpCam([v(1.5, 1.5, 0.95), v(3.2, 1.35, -1.4), 50], [v(1.9, 1.5, 0.85), v(3.2, 1.4, -1.35), 44], p);
      break;
    case "suspect-delivery":
      cam = frameBy(v(1.25, 1.35, 0.2), v(1.25, 1.4, 0.2), v(-1, 0.12, 0.55), 1.35, 1.15);
      break;
    case "flour":
      cam = lerpCam([v(2.1, 1.55, 0.9), v(0.05, 1.0, -0.8), 50], [v(1.9, 1.4, 0.8), v(0.0, 0.8, -0.7), 50], p);
      break;
    case "footprints":
      cam = lerpCam([v(0.5, 2.4, 1.0), v(-0.3, 0.1, -0.5), 55], [v(-2.6, 1.7, 1.0), v(-5.2, 0.9, -1.0), 55], interpolate(lin, [0.15, 1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) }));
      break;
    case "stairs-chase":
      cam = lerpCam([va(STAIR, [2.4, -0.5, 0.4]), va(STAIR, [-0.2, 0.95, 0]), 50], [va(STAIR, [2.2, -0.45, 0.35]), va(STAIR, [0.4, 0.7, 0]), 50], p);
      break;
    case "stairs-back":
      cam = lerpCam([va(STAIR, [-0.3, 1.85, 0.42]), va(STAIR, [3.6, -0.6, 0]), 48], [va(STAIR, [-0.1, 1.8, 0.4]), va(STAIR, [4.0, -0.55, 0]), 42], p);
      break;
    case "cida-recognize": {
      const head = va(STAIR, [-0.35, 1.5, 0]);
      cam = frameBy(head, head.clone().add(v(0, 0.02, 0)), v(1, 0.05, 0.22), 1.0, 0.78);
      break;
    }
    case "photo":
      cam = frameBy(va(HOME, [-1.05, 1.65, -1.5]), va(HOME, [-1.05, 1.62, -1.5]), v(0.12, 0, 1), 0.95, 0.72);
      break;
    case "cida-phone":
      cam = frameBy(va(HOME, [0, 0.95, 0.2]), va(HOME, [0, 0.95, 0.2]), v(0.05, 1, 0.45), 0.5, 0.42);
      break;
    case "rafael-cook":
      cam = lerpCam([va(KITCHEN, [1.75, 1.8, -1.3]), va(KITCHEN, [-0.3, 1.25, -0.4]), 50], [va(KITCHEN, [1.5, 1.7, -1.25]), va(KITCHEN, [-0.3, 1.3, -0.4]), 47], p);
      break;
    case "cida-note-door":
      cam = lerpCam([va(TEAL, [-1.2, 1.55, 0.3]), va(TEAL, [-0.3, 1.35, -1.1]), 50], [va(TEAL, [-1.0, 1.5, 0.15]), va(TEAL, [-0.3, 1.4, -1.1]), 46], p);
      break;
    case "rafael-reads":
      cam = frameBy(va(TEAL, [0, 1.6, -0.95]), va(TEAL, [0, 1.68, -0.95]), v(0.15, 0.02, 1), 1.25, 0.95);
      break;
    case "breakfast-end":
    default:
      cam = lerpCam([va(HOME, [0.1, 1.6, 2.2]), va(HOME, [0, 1.0, 0]), 50], [va(HOME, [0.2, 2.0, 3.0]), va(HOME, [0, 1.05, -0.1]), 50], p);
      break;
  }

  // ----- characters per shot
  const people: React.ReactNode[] = [];
  const HOLD: ArmPose = { sx: -0.75, sz: 0.3, ex: -1.15 };
  if (set === "hall") {
    if (shot === "cida-door") {
      const peek = ramp(b(0, 0.25), 0.6);
      people.push(
        <group key="c" position={[0.05, 0, -1.6 + peek * 0.65]} rotation={[0, 0, 0]}>
          <Person cfg={CIDA} t={t} face={fC} headPitch={0.38 * peek} lean={-0.04} armR={{ sx: -0.5, sz: 0.25, ex: -0.6 }} />
        </group>,
      );
    }
    if (shot === "lunch-open" || shot === "note-close") {
      people.push(
        <group key="c" position={CF}>
          <Person cfg={CIDA} t={t} face={fC} headPitch={0.45} armL={HOLD} armR={HOLD} />
          {shot === "lunch-open" ? (
            <group position={[0, 1.0, 0.42]} scale={[1.05, 1.05, 1.05]}>
              <Marmita lid={ramp(b(0, 0.2), 0.7)} note={ramp(b(1, 0.7) - 0.1, 0.5)} />
            </group>
          ) : null}
        </group>,
      );
    }
    if (shot === "note-close") {
      const reveal = ramp(b(0, 0.2), 0.9);
      people.push(
        <group key="note" position={[0, 1.3, -0.45]} rotation={[Math.sin(t * 1.4) * 0.03, Math.sin(t) * 0.04, -0.03]}>
          <Plane w={0.46} h={0.31} m={std("note1big", noteTex("note1", ["Come bem,", "mãe."]))} />
          {/* paper cover sliding away = handwriting appears */}
          <Plane w={0.46 * (1 - reveal) + 0.001} h={0.27} m={clay("#fffaf0")} p={[0.23 - (0.46 * (1 - reveal)) / 2, 0.0, 0.002]} />
          {[-1, 1].map((sd) => (
            <Ball key={sd} r={0.032} c={CIDA.skin} p={[sd * 0.23, -0.1, 0.02]} s={[1, 1.3, 0.7]} />
          ))}
        </group>,
      );
    }
    if (shot === "suspect-jorge") {
      people.push(
        <group key="c" position={[0.2, 0, -0.95]} rotation={[0, Math.PI + 0.9, 0]}>
          <Person cfg={CIDA} t={t} face={fC} armL={HOLD} armR={{ sx: -0.3, sz: 0.4, ex: -1.6 }} />
        </group>,
        <group key="j" position={[-1.75, 0, 1.6 - ramp(0.1, 0.6) * 0.2]} rotation={[0, Math.PI, 0]}>
          <Person cfg={JORGE} t={t} face={fX} lean={0.12} headYaw={0.2} />
        </group>,
      );
    }
    if (shot === "suspect-moca") {
      const wave = Math.sin(t * 9) * 0.25;
      people.push(
        <group key="m" position={[3.2, 0, -1.75 + ramp(0.5, 1.2) * 0.75]} rotation={[0, -0.35, 0]}>
          <Person cfg={MOCA} t={t} face={fX} walk={ramp(0.5, 0.3) * (1 - ramp(1.5, 0.3))} armR={{ sx: -2.7, sz: 0.25 + wave, ex: -0.5 }} headYaw={0.2} seed={2} />
        </group>,
      );
    }
    if (shot === "suspect-delivery") {
      const shrug = ramp(b(0, 0.4), 0.35);
      const arm: ArmPose = { sx: -0.9 + shrug * 0.4, sz: 0.3 + shrug * 0.7, ex: -1.0 - shrug * 0.5 };
      people.push(
        <group key="d" position={[1.25, 0, 0.2]} rotation={[0, -Math.PI / 2 + 0.5, 0]}>
          <Person cfg={ENTREGADOR} t={t} face={fX} armL={arm} armR={arm} headYaw={0.1} headPitch={-0.05} seed={4} />
          <group position={[0, 1.08 + shrug * 0.08, 0.36]}>
            <mesh material={std("dbox", boxTex())}>
              <boxGeometry args={[0.42, 0.3, 0.32]} />
            </mesh>
          </group>
        </group>,
      );
    }
    if (shot === "flour") {
      const tip = ramp(b(0, 0.3) - 0.4, 0.5);
      people.push(
        <group key="c" position={[0.05, 0, -1.05]} rotation={[0, 0.5, 0]}>
          <Person cfg={CIDA} t={t} face={fC} headPitch={0.4} armR={{ sx: -1.25, sz: 0.15, ex: -0.5 }} armL={{ sx: -1.0, sz: 0.25, ex: -0.9 }} />
          <group position={[0.18, 1.1, 0.62]} rotation={[0, 0, -tip * 1.6]}>
            <mesh material={std("flourbag", bagTex())}>
              <boxGeometry args={[0.2, 0.28, 0.12]} />
            </mesh>
          </group>
        </group>,
      );
    }
  }

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: "#1a1410" }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      {set === "hall" ? (
        <>
          <ambientLight intensity={0.45} color="#ffe6c4" />
          <hemisphereLight args={["#fff1d6", "#6a4a3a", 0.45]} />
          <directionalLight position={[8, 2.5, 1]} intensity={0.9} color="#ffc68a" />
          <Hallway t={t} doorOpen={doorOpen} jorgeDoor={jorgeDoor} elevator={elevator} flour={flourAmt} prints={prints} printsWalk={printsWalk} />
          {shot === "hall-mat" || shot === "cida-door" ? (
            <group position={[0, 0.03, -0.85]}>
              <Marmita lid={0} food={false} />
            </group>
          ) : null}
          {shot === "flour" ? <FlourFall t={t} on={ramp(b(0, 0.3) - 0.3, 0.2)} from={[0.5, 1.0, -0.55]} /> : null}
          {people}
          {xPop > 0 ? (
            <Plane
              w={0.7}
              h={0.7}
              m={basic("xmark", xTex(), { transparent: true, depthTest: false })}
              p={shot === "suspect-jorge" ? [-1.62, 1.5, 1.05] : shot === "suspect-moca" ? [3.2, 1.45, -0.9] : [1.25, 1.4, 0.2]}
              rot={[0, (() => { const xp = shot === "suspect-jorge" ? [-1.62, 1.05] : shot === "suspect-moca" ? [3.2, -0.9] : [1.25, 0.2]; return Math.atan2(cam.pos.x - xp[0], cam.pos.z - xp[1]); })(), 0]}
              s={[xPop, xPop, 1]}
            />
          ) : null}
        </>
      ) : null}
      {set === "stair" ? (
        <group position={STAIR}>
          <ambientLight intensity={0.35} color="#ffe0c0" />
          <hemisphereLight args={["#ffd9b0", "#3a4050", 0.4]} />
          <Stairwell />
          {shot === "stairs-chase" ? (
            <group position={[-0.6 + p * 1.0, stairY(-0.6 + p * 1.0), 0]} rotation={[0, Math.PI / 2, 0]}>
              <Person cfg={CIDA} t={t} face={fC} walk={1} headPitch={0.25} seed={1} />
            </group>
          ) : null}
          {shot === "stairs-back" || shot === "cida-recognize" ? (
            <group position={[-0.55, 0, -0.05]} rotation={[0, Math.PI / 2 + (shot === "cida-recognize" ? 0.35 : 0), 0]}>
              <Person cfg={CIDA} t={t} face={fC} headPitch={shot === "stairs-back" ? 0.35 : 0.12} armR={{ sx: -0.5, sz: 0.35, ex: -1.5 }} />
            </group>
          ) : null}
          {shot === "stairs-back" ? (
            <group position={[3.2 + p * 1.6, -1.7, 0.05]} rotation={[0, Math.PI / 2 + 0.1, 0]}>
              <Person cfg={RAFAEL} t={t} face={fR} walk={1} seed={3} />
            </group>
          ) : null}
        </group>
      ) : null}
      {set === "kitchen" ? (
        <group position={KITCHEN}>
          <ambientLight intensity={0.22} color="#9fb0ff" />
          <hemisphereLight args={["#3a4a80", "#141824", 0.35]} />
          <KitchenNight t={t} />
          <group position={[-0.3, 0, -0.35]} rotation={[0, Math.PI, 0]}>
            <Person cfg={RAFAEL} t={t} face={fR} headPitch={0.3} armR={{ sx: -0.9 + Math.sin(t * 5) * 0.12, sz: 0.0 + Math.cos(t * 5) * 0.1, ex: -0.8 }} armL={{ sx: -0.7, sz: 0.25, ex: -0.8 }} />
          </group>
        </group>
      ) : null}
      {set === "teal" ? (
        <group position={TEAL}>
          <ambientLight intensity={0.5} color="#ffe6c4" />
          <hemisphereLight args={["#fff1d6", "#5a6a7a", 0.45]} />
          <directionalLight position={[3, 3, 2]} intensity={0.8} color="#ffd29a" />
          <TealDoorSet open={shot === "rafael-reads" ? 1 : 0} note={shot === "cida-note-door" ? ramp(b(0, 0.6) - 0.2, 0.35) : 0} />
          {shot === "cida-note-door" ? (
            <group position={[0.15, 0, -0.62]} rotation={[0, Math.PI - 0.55, 0]}>
              <Person cfg={CIDA} t={t} face={fC} headYaw={-0.15} armR={{ sx: -1.95 + ramp(b(0, 0.6), 0.6) * 1.2, sz: -0.05, ex: -0.25 }} armL={HOLD} />
            </group>
          ) : null}
          {shot === "rafael-reads" ? (
            <group position={[0, 0, -1.25]}>
              <Person cfg={RAFAEL} t={t} face={fR} headPitch={0.08} armL={{ sx: -1.05, sz: 0.3, ex: -1.25 }} armR={{ sx: -1.05, sz: 0.3, ex: -1.25 }} />
              <group position={[0, 1.42, 0.5]} rotation={[-0.25 + Math.sin(t * 1.2) * 0.02, 0, Math.sin(t) * 0.02]}>
                <Plane w={0.42} h={0.28} m={std("note2big", noteTex("note2", ["Amanhã o café", "é aqui em casa.", "— Mãe"], false))} />
                <Plane
                  w={0.42 * (1 - ramp(b(0, 0.3), 1.6)) + 0.001}
                  h={0.26}
                  m={clay("#fffaf0")}
                  p={[0.21 - (0.42 * (1 - ramp(b(0, 0.3), 1.6))) / 2, 0, 0.002]}
                />
              </group>
            </group>
          ) : null}
        </group>
      ) : null}
      {set === "kitchen" || set === "teal" || set === "stair" || set === "hall" ? null : (
        <group position={HOME}>
          <ambientLight intensity={0.55} color="#ffe9cc" />
          <hemisphereLight args={["#fff4dc", "#7a5a3a", 0.5]} />
          <directionalLight position={[1, 3, -2]} intensity={0.9} color="#fff0c8" />
          <HomeKitchen t={t} end={shot === "breakfast-end"} />
          {shot === "cida-phone" ? (
            <group position={[0, 0.95, 0.2]} rotation={[-1.15, 0, 0.08]}>
              <RB s={[0.17, 0.34, 0.02]} r={0.02} c="#1b1b1b" />
              <Plane w={0.15} h={0.31} m={basic("phone", phoneTex())} p={[0, 0, 0.0115]} />
              {[-1, 1].map((sd) => (
                <group key={sd}>
                  <Ball r={0.04} c={CIDA.skin} p={[sd * 0.1, -0.08, 0.01]} s={[0.8, 1.3, 0.8]} />
                  <Cap r={0.06} len={0.25} c={CIDA.top} p={[sd * 0.2, -0.28, -0.05]} rot={[0.4, 0, sd * 0.6]} />
                </group>
              ))}
            </group>
          ) : null}
          {shot === "breakfast-end" ? (
            <>
              <group position={[-0.95, 0, 0.1]} rotation={[0, Math.PI / 2, 0]}>
                <Person cfg={CIDA} t={t} face={fC} sit headYaw={-0.25} armL={{ sx: -0.75, sz: 0.2, ex: -1.0 }} armR={{ sx: -0.75, sz: 0.2, ex: -1.0 }} />
              </group>
              <group position={[0.95, 0, 0.1]} rotation={[0, -Math.PI / 2, 0]}>
                <Person cfg={RAFAEL} t={t} face={fR} sit headYaw={0.25} armL={{ sx: -0.75, sz: 0.2, ex: -1.0 }} armR={{ sx: -0.75, sz: 0.2, ex: -1.0 }} seed={3} />
              </group>
            </>
          ) : null}
        </group>
      )}
    </ThreeCanvas>
  );
};
