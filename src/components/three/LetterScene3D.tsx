import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraRig, Glow, makeGlowTexture } from "./SpaceScene3D";
import { ArmPose, Ball, Cam, Face, RB, V3, canvasTex, clay, lerpCam } from "./BusScene3D";
import { Person, PersonCfg, Plane, std } from "./CidaScene3D";

/**
 * "The Letter She Never Sent" — golden afternoon library (clay style).
 * One reading table, a sunbeam from a tall window at four o'clock, a blue book on the
 * third shelf. June (14, beige sweater) and, in flashback, her grandmother as a young woman.
 * beats[0] = the scene action beat; beats[1..] = times each letter line appears (negative = already written).
 */

export type LetterShot =
  | "lib-wide"
  | "shelf-letters"
  | "envelope-name"
  | "envelope-inscription"
  | "june-face"
  | "empty-chair"
  | "letter-open"
  | "june-sweater"
  | "blue-book"
  | "flashback-writing"
  | "flashback-hand"
  | "window-sun"
  | "june-look-up"
  | "clock-four"
  | "two-eras"
  | "last-line"
  | "pocket"
  | "book-back"
  | "end-wide";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// room layout
const RX = 3.2; // side walls at ±RX
const BACK_Z = -2.2;
const FRONT_Z = 3.0;
const TOP = 0.76; // table top
const SHELF_H = 3.0;
const ROWS = 6;
const ROW_H = (SHELF_H - 0.12) / ROWS;
const GAP_X = 1.55; // blue book slot on the back wall, third shelf
const GAP_ROW = 2;
const GAP_Y = 0.1 + GAP_ROW * ROW_H;
const WIN_Z = -0.4;
const CLOCK: V3 = [-1.1, 3.55, BACK_Z + 0.06];
const LETTER: V3 = [0.25, TOP + 0.006, -0.18];

const LINES = [
  "By now, you probably think",
  "libraries are boring.",
  "You're wearing a beige sweater.",
  "You picked the blue book",
  "on the third shelf.",
  "And the sun is coming through",
  "that window... at four o'clock.",
  "I loved you before I met you.",
  "— Grandma",
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HAND = "'Segoe Script', 'Brush Script MT', 'Comic Sans MS', cursive";

// ---------------------------------------------------------------- textures
const letterTex = (n: number) =>
  canvasTex(`letter${n}`, 512, 720, (g) => {
    g.fillStyle = "#f4e7c9";
    g.fillRect(0, 0, 512, 720);
    // aged edges
    const vg = g.createRadialGradient(256, 360, 200, 256, 360, 480);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(120,80,30,0.28)");
    g.fillStyle = vg;
    g.fillRect(0, 0, 512, 720);
    // fold lines
    g.strokeStyle = "rgba(120,90,50,0.25)";
    g.lineWidth = 2;
    [240, 480].forEach((y) => {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    });
    g.fillStyle = "#3a2a6a";
    g.font = `30px ${HAND}`;
    g.fillText("My dear June,", 34, 62);
    for (let i = 0; i < Math.min(n, LINES.length); i++) {
      const last = i >= 7;
      g.font = last ? `bold 31px ${HAND}` : `27px ${HAND}`;
      g.fillStyle = last ? "#8a1f3a" : "#3a2a6a";
      const y = 120 + i * 62 + (i >= 7 ? 24 : 0);
      g.fillText(LINES[i], i === 8 ? 260 : 34, y);
    }
  });

const envelopeTex = (inscription: boolean) =>
  canvasTex(`env${inscription}`, 512, 340, (g) => {
    g.fillStyle = "#efe0bd";
    g.fillRect(0, 0, 512, 340);
    g.strokeStyle = "rgba(130,95,50,0.35)";
    g.lineWidth = 3;
    g.strokeRect(6, 6, 500, 328);
    // wax seal
    g.fillStyle = "#9e2236";
    g.beginPath();
    g.arc(440, 70, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#c94a5c";
    g.font = "bold 30px Georgia";
    g.textAlign = "center";
    g.fillText("G", 440, 81);
    g.fillStyle = "#2f2560";
    g.font = `bold 78px ${HAND}`;
    g.fillText("June", 230, 150);
    if (inscription) {
      g.font = `27px ${HAND}`;
      g.fillText("For my granddaughter,", 256, 230);
      g.fillText("when she turns 14.", 256, 275);
    }
  });

const woodTex = () => {
  const t = canvasTex("ltwood", 256, 256, (g) => {
    g.fillStyle = "#7a4a26";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? "rgba(60,30,10,0.25)" : "rgba(255,210,150,0.08)";
      g.fillRect(0, i * 16, 256, 14);
    }
    g.strokeStyle = "rgba(40,20,5,0.5)";
    g.lineWidth = 2;
    for (let i = 0; i <= 16; i++) {
      g.beginPath();
      g.moveTo(0, i * 16);
      g.lineTo(256, i * 16);
      g.stroke();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
};

const clockTex = () =>
  canvasTex("ltclock", 256, 256, (g) => {
    g.fillStyle = "#f5ead2";
    g.beginPath();
    g.arc(128, 128, 124, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#5a3a1c";
    g.lineWidth = 10;
    g.stroke();
    g.fillStyle = "#2b1d10";
    g.font = "bold 30px Georgia";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const roman = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    roman.forEach((r, i) => {
      const a = (i / 12) * Math.PI * 2;
      g.fillText(r, 128 + Math.sin(a) * 94, 128 - Math.cos(a) * 94);
    });
  });

// ---------------------------------------------------------------- shelves (instanced books)
const BOOK_COLS = ["#7d1f24", "#24483a", "#1f2f55", "#6b4423", "#b8892e", "#e4d6b5", "#5a2a4a", "#2f5a5a", "#8c5a2b", "#3b3b3b"];

/** bookcase of width w, front faces local +z, books on ROWS shelves; optional slot for the blue book */
const Bookcase: React.FC<{ w: number; seed: number; slot?: number; letters?: boolean }> = ({ w, seed, slot, letters = true }) => {
  const { books, papers } = useMemo(() => {
    const rnd = mulberry32(seed);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.75 });
    const items: { x: number; y: number; z: number; w: number; h: number; d: number; tilt: number; c: string }[] = [];
    const paper: { x: number; y: number; z: number; h: number }[] = [];
    for (let r = 0; r < ROWS; r++) {
      let x = -w / 2 + 0.04;
      const y0 = 0.1 + r * ROW_H + 0.02;
      while (x < w / 2 - 0.08) {
        const bw = 0.03 + rnd() * 0.045;
        const bh = ROW_H * (0.62 + rnd() * 0.28);
        const bd = 0.2 + rnd() * 0.06;
        if (slot !== undefined && r === GAP_ROW && Math.abs(x + bw / 2 - slot) < 0.05) {
          x += 0.1; // the empty slot where the blue book lives
          continue;
        }
        if (rnd() < 0.05) {
          x += 0.06;
          continue;
        }
        const tilt = rnd() < 0.06 ? 0.18 : 0;
        items.push({ x: x + bw / 2, y: y0 + bh / 2, z: 0, w: bw, h: bh, d: bd, tilt, c: BOOK_COLS[Math.floor(rnd() * BOOK_COLS.length)] });
        if (letters && rnd() < 0.2) paper.push({ x: x + bw / 2, y: y0 + bh, z: 0.03, h: 0.07 + rnd() * 0.04 });
        x += bw + 0.003;
      }
    }
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    items.forEach((b, i) => {
      q.setFromEuler(new THREE.Euler(0, 0, b.tilt));
      m4.compose(new THREE.Vector3(b.x, b.y - (b.tilt ? 0.01 : 0), b.z), q, new THREE.Vector3(b.w, b.h, b.d));
      mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, new THREE.Color(b.c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    const pgeo = new THREE.BoxGeometry(1, 1, 1);
    const pmat = new THREE.MeshStandardMaterial({ color: "#f6ecd2", roughness: 0.9, emissive: "#6a5030", emissiveIntensity: 0.45 });
    const pm = new THREE.InstancedMesh(pgeo, pmat, Math.max(1, paper.length));
    paper.forEach((pp, i) => {
      m4.compose(new THREE.Vector3(pp.x, pp.y + pp.h / 2 - 0.02, 0.06), new THREE.Quaternion(), new THREE.Vector3(0.05, pp.h, 0.004));
      pm.setMatrixAt(i, m4);
    });
    pm.count = paper.length;
    pm.instanceMatrix.needsUpdate = true;
    return { books: mesh, papers: pm };
  }, [w, seed, slot, letters]);
  const wood = "#5a3418";
  const cols = Math.max(2, Math.round(w / 1.1));
  return (
    <group>
      {/* back panel + shelves + uprights */}
      <RB s={[w, SHELF_H, 0.04]} r={0.01} c="#3a2010" p={[0, SHELF_H / 2, -0.15]} />
      {Array.from({ length: ROWS + 1 }).map((_, r) => (
        <RB key={r} s={[w, 0.04, 0.34]} r={0.01} c={wood} p={[0, 0.08 + r * ROW_H, 0]} />
      ))}
      {Array.from({ length: cols + 1 }).map((_, k) => (
        <RB key={`u${k}`} s={[0.06, SHELF_H, 0.36]} r={0.01} c={wood} p={[-w / 2 + (k * w) / cols, SHELF_H / 2, 0.01]} />
      ))}
      <RB s={[w + 0.1, 0.14, 0.42]} r={0.02} c={wood} p={[0, SHELF_H + 0.05, 0.02]} />
      <primitive object={books} />
      <primitive object={papers} />
    </group>
  );
};

// ---------------------------------------------------------------- props
const Chair: React.FC<{ p: V3; ry: number }> = ({ p, ry }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <RB s={[0.46, 0.06, 0.44]} r={0.02} c="#6a3c1e" p={[0, 0.44, 0]} />
    <RB s={[0.46, 0.5, 0.05]} r={0.02} c="#6a3c1e" p={[0, 0.72, -0.2]} />
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <RB key={`${sx}${sz}`} s={[0.05, 0.44, 0.05]} r={0.01} c="#4f2c14" p={[sx * 0.19, 0.22, sz * 0.18]} />))}
  </group>
);

const BlueBook: React.FC<{ p: V3; rot?: V3; open?: boolean }> = ({ p, rot, open }) => (
  <group position={p} rotation={rot}>
    {open ? (
      <>
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <RB s={[0.16, 0.015, 0.23]} r={0.004} c="#1f4fa8" p={[sd * 0.085, 0, 0]} rot={[0, 0, sd * 0.06]} />
            <RB s={[0.15, 0.02, 0.215]} r={0.004} c="#f3ead4" p={[sd * 0.083, 0.012, 0]} rot={[0, 0, sd * 0.06]} />
          </group>
        ))}
      </>
    ) : (
      <>
        <RB s={[0.05, 0.27, 0.2]} r={0.006} m={clay("#2357c4", "#0b2a80", 0.25, 0.6)} />
        <RB s={[0.052, 0.03, 0.18]} r={0.003} c="#d9b44a" p={[0, 0.08, 0.002]} />
      </>
    )}
  </group>
);

const Lamp: React.FC<{ p: V3; on: number }> = ({ p, on }) => (
  <group position={p}>
    <RB s={[0.18, 0.03, 0.12]} r={0.01} c="#b08a3a" />
    <mesh position={[0, 0.17, 0]} material={clay("#b08a3a")}>
      <cylinderGeometry args={[0.012, 0.012, 0.32, 8]} />
    </mesh>
    <mesh position={[0, 0.34, 0.03]} rotation={[0, 0, Math.PI / 2]} material={clay("#1e6b45", "#0a2a18", 0.2, 0.35)}>
      <cylinderGeometry args={[0.07, 0.07, 0.3, 16, 1, false, 0, Math.PI]} />
    </mesh>
    <pointLight position={[0, 0.27, 0.05]} color="#ffcf80" intensity={1.5 * on} distance={2.2} decay={1.6} />
  </group>
);

const Cupcake: React.FC<{ p: V3; t: number }> = ({ p, t }) => {
  const flameT = makeGlowTexture("rgba(255,255,220,1)", "rgba(255,160,40,0.5)", "ltflame");
  return (
    <group position={p}>
      <mesh position={[0, 0.03, 0]} material={clay("#c98a4a")}>
        <cylinderGeometry args={[0.045, 0.035, 0.06, 16]} />
      </mesh>
      <Ball r={0.05} c="#f2a7bf" p={[0, 0.07, 0]} s={[1, 0.7, 1]} />
      <mesh position={[0, 0.13, 0]} material={clay("#7ec4f0")}>
        <cylinderGeometry args={[0.005, 0.005, 0.07, 8]} />
      </mesh>
      <Glow tex={flameT} position={[0, 0.175 + Math.sin(t * 9) * 0.002, 0]} size={0.06 + Math.sin(t * 13) * 0.006} color="#ffb347" opacity={0.95} />
      <pointLight position={[0, 0.2, 0.02]} color="#ffb347" intensity={0.35} distance={0.8} />
    </group>
  );
};

/** sunbeam slab from the window to the table (additive) */
const SunBeam: React.FC<{ k: number }> = ({ k }) => {
  const from = v(RX, 2.6, WIN_Z);
  const to = v(0.25, TOP, -0.1);
  const mid = from.clone().lerp(to, 0.5);
  const len = from.distanceTo(to) + 0.6;
  const dir = to.clone().sub(from).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), dir);
  const e = new THREE.Euler().setFromQuaternion(q);
  return (
    <group position={mid} rotation={e}>
      {[0.7, 0.45, 0.25].map((s, i) => (
        <mesh key={i}>
          <boxGeometry args={[s, len, s * 0.9]} />
          <meshBasicMaterial color="#ffcf7a" transparent opacity={0.05 * k * (i + 1)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

const Dust: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const tex = makeGlowTexture("rgba(255,255,255,1)", "rgba(255,210,140,0.4)", "ltdust");
  const pts = useMemo(() => {
    const rnd = mulberry32(77);
    return Array.from({ length: 70 }).map(() => ({ u: rnd(), off: rnd() * 0.5 - 0.25, h: rnd() * 0.5 - 0.25, sp: 0.02 + rnd() * 0.04, ph: rnd() * 10 }));
  }, []);
  const from = v(RX, 2.6, WIN_Z);
  const to = v(0.25, TOP + 0.2, -0.1);
  return (
    <group>
      {pts.map((d, i) => {
        const u = (d.u + t * d.sp) % 1;
        const p = from.clone().lerp(to, u);
        return (
          <Glow
            key={i}
            tex={tex}
            position={[p.x + Math.sin(t * 0.7 + d.ph) * 0.05, p.y + d.h + Math.sin(t * 0.5 + d.ph) * 0.04, p.z + d.off]}
            size={0.018 + (i % 3) * 0.006}
            color="#ffe2a8"
            opacity={0.8 * k}
          />
        );
      })}
    </group>
  );
};

const Library: React.FC<{ t: number; sepia: number; bookIn: number; minute: number }> = ({ t, sepia, bookIn, minute }) => {
  const wood = std("ltwoodfloor", woodTex(), { roughness: 0.6, color: "#c08a5a" });
  const winGlow = makeGlowTexture("rgba(255,250,220,1)", "rgba(255,200,110,0.45)", "ltwin");
  return (
    <group>
      {/* floor, ceiling, walls */}
      <Plane w={RX * 2} h={FRONT_Z - BACK_Z + 1} m={wood} p={[0, 0, (FRONT_Z + BACK_Z) / 2]} rot={[-Math.PI / 2, 0, 0]} />
      <RB s={[RX * 2, 0.12, FRONT_Z - BACK_Z + 1]} r={0.02} c="#3a2212" p={[0, 4.6, (FRONT_Z + BACK_Z) / 2]} />
      {[-1.6, 0, 1.6].map((x) => (
        <RB key={x} s={[0.18, 0.22, FRONT_Z - BACK_Z + 1]} r={0.03} c="#4a2a14" p={[x, 4.45, (FRONT_Z + BACK_Z) / 2]} />
      ))}
      <RB s={[RX * 2, 4.7, 0.1]} r={0.02} c="#8a5a34" p={[0, 2.35, BACK_Z - 0.2]} />
      <RB s={[RX * 2, 4.7, 0.1]} r={0.02} c="#8a5a34" p={[0, 2.35, FRONT_Z + 0.2]} />
      <RB s={[0.1, 4.7, FRONT_Z - BACK_Z + 1]} r={0.02} c="#8a5a34" p={[-RX - 0.2, 2.35, (FRONT_Z + BACK_Z) / 2]} />
      {/* right wall with the tall window */}
      <group position={[RX + 0.2, 0, 0]}>
        <RB s={[0.1, 4.7, BACK_Z - (WIN_Z - 0.75) + 0.5]} r={0.02} c="#8a5a34" p={[0, 2.35, (BACK_Z - 0.5 + WIN_Z - 0.75) / 2]} />
        <RB s={[0.1, 4.7, FRONT_Z + 0.5 - (WIN_Z + 0.75)]} r={0.02} c="#8a5a34" p={[0, 2.35, (FRONT_Z + 0.5 + WIN_Z + 0.75) / 2]} />
        <RB s={[0.1, 1.3, 1.5]} r={0.02} c="#8a5a34" p={[0, 0.65, WIN_Z]} />
        <RB s={[0.1, 0.9, 1.5]} r={0.02} c="#8a5a34" p={[0, 4.25, WIN_Z]} />
        <mesh position={[0.05, 2.55, WIN_Z]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.5, 2.5]} />
          <meshBasicMaterial color={sepia > 0.5 ? "#ffd08a" : "#fff1c9"} toneMapped={false} />
        </mesh>
        {/* mullions */}
        <RB s={[0.08, 2.5, 0.05]} r={0.01} c="#3a2212" p={[-0.02, 2.55, WIN_Z]} />
        {[1.8, 2.55, 3.3].map((y) => (
          <RB key={y} s={[0.08, 0.05, 1.5]} r={0.01} c="#3a2212" p={[-0.02, y, WIN_Z]} />
        ))}
        <Glow tex={winGlow} position={[-0.3, 2.55, WIN_Z]} size={3.2} color="#ffd890" opacity={0.55} />
      </group>
      {/* bookcases */}
      <group position={[0, 0, BACK_Z + 0.18]}>
        <Bookcase w={RX * 2 - 0.1} seed={11} slot={GAP_X} />
      </group>
      <group position={[-RX + 0.18, 0, 0.4]} rotation={[0, Math.PI / 2, 0]}>
        <Bookcase w={4.6} seed={23} />
      </group>
      <group position={[0, 0, FRONT_Z - 0.18]} rotation={[0, Math.PI, 0]}>
        <Bookcase w={RX * 2 - 0.1} seed={37} />
      </group>
      <group position={[RX - 0.18, 0, -1.65]} rotation={[0, -Math.PI / 2, 0]}>
        <Bookcase w={1.0} seed={41} />
      </group>
      <group position={[RX - 0.18, 0, 1.75]} rotation={[0, -Math.PI / 2, 0]}>
        <Bookcase w={2.2} seed={43} />
      </group>
      {/* the blue book on the third shelf (slides back in at the end) */}
      {bookIn > 0 ? <BlueBook p={[GAP_X, GAP_Y + 0.155, BACK_Z + 0.18 + (1 - bookIn) * 0.35]} /> : null}
      {/* clock */}
      <group position={CLOCK}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={clay("#5a3a1c")}>
          <cylinderGeometry args={[0.36, 0.36, 0.06, 32]} />
        </mesh>
        <Plane w={0.66} h={0.66} m={std("ltclock", clockTex(), { roughness: 0.5, transparent: true })} p={[0, 0, 0.035]} />
        {/* hour hand at four, minute hand -> 12 */}
        <group position={[0, 0, 0.045]} rotation={[0, 0, -((3 + minute / 60) / 12) * Math.PI * 2]}>
          <RB s={[0.025, 0.17, 0.01]} r={0.004} c="#1b120a" p={[0, 0.07, 0]} />
        </group>
        <group position={[0, 0, 0.05]} rotation={[0, 0, -(minute / 60) * Math.PI * 2]}>
          <RB s={[0.016, 0.25, 0.01]} r={0.004} c="#1b120a" p={[0, 0.11, 0]} />
        </group>
        <Ball r={0.02} c="#b08a3a" p={[0, 0, 0.06]} />
      </group>
      {/* reading table + chairs + lamp */}
      <RB s={[2.3, 0.06, 0.95]} r={0.02} c="#6e3d1c" p={[0, TOP - 0.03, 0]} />
      {[-1, 1].map((sx) => [-1, 1].map((sz) => <RB key={`${sx}${sz}`} s={[0.08, TOP - 0.06, 0.08]} r={0.01} c="#4f2c14" p={[sx * 1.05, (TOP - 0.06) / 2, sz * 0.38]} />))}
      <Chair p={[0.25, 0, -0.68]} ry={0} />
      <Chair p={[0.25, 0, 0.68]} ry={Math.PI} />
      <Chair p={[-0.75, 0, -0.68]} ry={0} />
      <Lamp p={[-0.55, TOP, -0.2]} on={1} />
      <Dust t={t} k={1} />
    </group>
  );
};

// ---------------------------------------------------------------- main
const JUNE: PersonCfg = { head: "woman", skin: "#c98a66", hair: "#3a2216", top: "#c4a57c", bottom: "#3d4a66", shoes: "#f2f2f2", longHair: true, scale: 0.86 };
const GRAN: PersonCfg = { head: "woman", skin: "#d99a74", hair: "#7a3218", longHair: true, top: "#4f7a5a", bottom: "#4f7a5a", skirt: "#4f7a5a", shoes: "#5a2a1a", scale: 0.92 };
const ON_TABLE: ArmPose = { sx: -0.95, sz: 0.12, ex: -0.75 };
const HOLD_UP: ArmPose = { sx: -1.2, sz: 0.25, ex: -1.25 };
const CHEST: ArmPose = { sx: -0.55, sz: 0.3, ex: -1.9 };
const JUNE_AT: V3 = [0.25, 0, -0.66];
const OPP_AT: V3 = [0.25, 0, 0.66];

export const LetterScene3D: React.FC<{
  shot: LetterShot;
  durationInFrames?: number;
  faces?: Record<string, string>;
  beats?: number[];
  talk?: { who: string; startSec: number; endSec: number }[];
}> = ({ shot, durationInFrames, faces, beats = [] }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames: compDur } = useVideoConfig();
  const dur = durationInFrames ?? compDur;
  const durSec = dur / fps;
  const t = frame / fps;
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const b = (i: number, d: number) => (beats[i] !== undefined && beats[i] > -100 ? beats[i] : durSec * d);
  const ramp = (at: number, len: number) => interpolate(t, [at, at + len], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const fJ = (faces?.june ?? "neutral") as Face;
  const fG = (faces?.gran ?? "gentle") as Face;

  const ASPECT = width / height;
  const frameBy = (look0: THREE.Vector3, look1: THREE.Vector3, dir: THREE.Vector3, w0: number, w1: number, fov = 50): Cam => {
    const w = w0 + (w1 - w0) * p;
    const dist = w / 2 / (Math.tan(((fov / 2) * Math.PI) / 180) * ASPECT);
    const look = look0.clone().lerp(look1, p);
    return { pos: look.clone().add(dir.clone().normalize().multiplyScalar(dist)), look, fov };
  };

  const flash = shot === "flashback-writing" || shot === "flashback-hand";
  const sepia = flash ? 1 : 0;
  // letter lines: beats are the times each line appears (negative = already on the page)
  const linesShown = beats.slice(1).filter((x) => t >= x).length;
  const bookIn = shot === "book-back" ? ramp(b(0, 0.45), 0.9) : shot === "end-wide" ? 1 : 0;
  const minute = shot === "clock-four" ? interpolate(t, [0, b(0, 0.5)], [57, 60], { ...clamp, easing: Easing.out(Easing.back(2)) }) : 0;

  // June's head position when seated (scale 0.86)
  const juneHead = v(JUNE_AT[0], 1.3, JUNE_AT[2] + 0.03);
  const envP = v(0.25, 1.02, -0.3);

  let cam: Cam;
  switch (shot) {
    case "lib-wide":
      cam = lerpCam([v(2.4, 2.9, 2.6), v(-0.1, 1.0, -0.8), 58], [v(1.9, 2.5, 2.0), v(0.0, 1.0, -0.8), 54], p);
      break;
    case "shelf-letters": {
      const x = -2.5 + p * 0.9;
      cam = { pos: v(x + 0.3, 1.7, BACK_Z + 2.2), look: v(x - 0.1, 1.45, BACK_Z), fov: 42 };
      break;
    }
    case "envelope-name":
      cam = frameBy(envP.clone().add(v(0, 0.02, 0)), envP, v(0.12, 0.05, 1), 0.62, 0.48);
      break;
    case "envelope-inscription":
      cam = frameBy(envP.clone().add(v(0, -0.02, 0)), envP.clone().add(v(0, -0.03, 0)), v(0.05, 0.02, 1), 0.34, 0.29);
      break;
    case "june-face":
      cam = frameBy(juneHead.clone().add(v(0, -0.15, 0)), juneHead.clone().add(v(0, -0.08, 0)), v(0.3, 0.1, 1), 1.0, 0.78);
      break;
    case "empty-chair":
      cam = lerpCam([v(1.05, 1.75, -1.95), v(0.1, 0.75, 0.75), 46], [v(0.95, 1.7, -1.75), v(0.15, 0.78, 0.7), 42], p);
      break;
    case "letter-open":
      cam = frameBy(v(LETTER[0], LETTER[1], LETTER[2]), v(LETTER[0], LETTER[1], LETTER[2]), v(0.02, 1, -0.1), 0.52, 0.44);
      break;
    case "june-sweater":
      cam = frameBy(juneHead.clone().add(v(0, -0.28, 0)), juneHead.clone().add(v(0, -0.22, 0)), v(-0.35, 0.12, 1), 1.05, 0.88);
      break;
    case "blue-book":
      cam = lerpCam([v(1.3, 1.15, 0.25), v(0.75, TOP + 0.05, -0.05), 50], [v(1.35, 1.3, 0.05), v(GAP_X, GAP_Y + 0.15, BACK_Z), 46], interpolate(t, [0, durSec * 0.85], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }));
      break;
    case "flashback-writing":
      cam = frameBy(juneHead.clone().add(v(0, -0.2, 0.1)), juneHead.clone().add(v(0, -0.15, 0.1)), v(0.85, 0.2, 0.95), 1.35, 1.1);
      break;
    case "flashback-hand":
      cam = frameBy(v(LETTER[0], LETTER[1], LETTER[2]), v(LETTER[0] + 0.02, LETTER[1], LETTER[2]), v(0.3, 1, -0.35), 0.46, 0.38);
      break;
    case "window-sun":
      cam = lerpCam([v(0.2, 1.3, 1.7), v(RX, 2.4, WIN_Z), 56], [v(0.6, 1.35, 1.4), v(RX, 2.5, WIN_Z), 50], p);
      break;
    case "june-look-up":
      cam = frameBy(juneHead.clone().add(v(0, -0.05, 0)), juneHead, v(0.35, -0.35, 1), 0.85, 0.72);
      break;
    case "clock-four":
      cam = frameBy(v(...CLOCK), v(...CLOCK), v(0.05, -0.15, 1), 0.95, 0.75);
      break;
    case "two-eras":
      cam = lerpCam([v(0.25, 3.3, 1.75), v(0.25, 0.85, -0.15), 56], [v(0.25, 3.1, 1.5), v(0.25, 0.85, -0.2), 54], p);
      break;
    case "last-line":
      cam = frameBy(v(LETTER[0], LETTER[1], LETTER[2] - 0.09), v(LETTER[0], LETTER[1], LETTER[2] - 0.1), v(0.02, 1, -0.08), 0.36, 0.31);
      break;
    case "pocket":
      cam = frameBy(juneHead.clone().add(v(0, -0.12, 0)), juneHead.clone().add(v(0, -0.06, 0)), v(-0.3, 0.06, 1), 0.92, 0.74);
      break;
    case "book-back":
      cam = frameBy(v(GAP_X, GAP_Y + 0.15, BACK_Z + 0.25), v(GAP_X, GAP_Y + 0.15, BACK_Z + 0.25), v(0.12, 0.08, 1), 0.75, 0.6);
      break;
    case "end-wide":
    default:
      cam = lerpCam([v(-1.6, 2.6, 2.3), v(0.25, 0.9, -0.5), 54], [v(-2.0, 2.95, 2.65), v(0.25, 0.9, -0.5), 56], p);
      break;
  }

  // ---- people + table props
  const people: React.ReactNode[] = [];
  const juneVisible = !flash && !["shelf-letters", "window-sun", "clock-four", "book-back", "letter-open", "last-line"].includes(shot);
  if (juneVisible) {
    let armR: ArmPose = ON_TABLE;
    let armL: ArmPose = ON_TABLE;
    let pitch = 0.32;
    let yaw = 0;
    if (shot === "envelope-name" || shot === "envelope-inscription") {
      armR = HOLD_UP;
      armL = HOLD_UP;
      pitch = 0.15;
    }
    if (shot === "june-face") pitch = 0.05;
    if (shot === "june-sweater") pitch = 0.42 * ramp(b(0, 0.2), 0.5) + 0.1;
    if (shot === "june-look-up") {
      pitch = 0.35 - 0.75 * ramp(b(0, 0.2), 0.6);
      yaw = -0.5 * ramp(b(0, 0.2), 0.6);
    }
    if (shot === "two-eras") pitch = 0.05;
    if (shot === "pocket") {
      const k = ramp(b(0, 0.4), 0.8);
      armR = { sx: ON_TABLE.sx + (CHEST.sx - ON_TABLE.sx) * k, sz: 0.12 + 0.18 * k, ex: ON_TABLE.ex + (CHEST.ex - ON_TABLE.ex) * k };
      pitch = 0.1;
    }
    if (shot === "end-wide") {
      armR = CHEST;
      pitch = 0.05;
      yaw = -0.4;
    }
    people.push(
      <group key="june" position={JUNE_AT}>
        <Person cfg={JUNE} t={t} face={fJ} sit armR={armR} armL={armL} headPitch={pitch} headYaw={yaw} seed={1} />
        {/* warm key light on her face */}
        <pointLight position={[0.5, 1.55, 0.9]} color="#ffd8b0" intensity={0.6} distance={2.4} />
        {shot === "pocket" && t > b(0, 0.4) + 0.4 ? <Plane w={0.1} h={0.14} m={std("letterfold", letterTex(0), { roughness: 0.9 })} p={[0.14, 0.86, 0.17]} rot={[0, 0, 0.3]} /> : null}
      </group>,
    );
    if (shot === "envelope-name" || shot === "envelope-inscription") {
      const inscr = shot === "envelope-inscription" ? ramp(b(0, 0.15), 0.35) : 0;
      people.push(
        <group key="env" position={envP} rotation={[-0.25, 0, 0]}>
          <Plane w={0.3} h={0.2} m={std("envA", envelopeTex(false), { roughness: 0.85 })} />
          <mesh position={[0, 0, 0.001]}>
            <planeGeometry args={[0.3, 0.2]} />
            <meshStandardMaterial map={envelopeTex(true)} transparent opacity={inscr} roughness={0.85} />
          </mesh>
          {[-1, 1].map((sd) => (
            <Ball key={sd} r={0.03} c={JUNE.skin} p={[sd * 0.15, -0.03, 0.01]} s={[0.8, 1.3, 0.8]} />
          ))}
          <pointLight position={[0, 0.1, 0.4]} color="#ffd9a0" intensity={0.8} distance={1.2} />
        </group>,
      );
    }
  }
  if (flash) {
    const closePen = shot === "flashback-hand";
    const writeX = LETTER[0] - 0.08 + ((t * 0.35) % 0.18);
    const writeZ = LETTER[2] + 0.12 - Math.floor((t * 0.35) / 0.18) * 0.03;
    people.push(
      <group key="gran" position={JUNE_AT}>
        <Person cfg={GRAN} t={t} face={fG} sit armR={{ sx: -0.9, sz: 0.05, ex: -0.95 }} armL={ON_TABLE} headPitch={0.4} seed={3} />
      </group>,
      closePen ? <group key="pen" position={[writeX, TOP + 0.03, Math.max(LETTER[2] - 0.12, writeZ)]} rotation={[0.5, 0, -0.4]}>
        <mesh material={clay("#1b1b2a")}>
          <cylinderGeometry args={[0.006, 0.004, 0.14, 8]} />
        </mesh>
        <Ball r={0.028} c={GRAN.skin} p={[0.01, 0.05, -0.01]} s={[1, 0.8, 1.2]} />
      </group> : null,
      <pointLight key="sunfill" position={[0.9, 1.6, 0.4]} color="#ffb060" intensity={0.9} distance={3} />,
    );
  }
  if (shot === "two-eras") {
    people.push(
      <group key="gran2" position={OPP_AT} rotation={[0, Math.PI, 0]}>
        <Person cfg={GRAN} t={t} face={fG} sit armR={ON_TABLE} armL={ON_TABLE} headPitch={0.05} seed={3} />
        <pointLight position={[0, 1.5, -0.6]} color="#ffcf8a" intensity={1.2} distance={2} />
      </group>,
    );
  }

  // the letter on the table (or being written), the open blue book, the cupcake
  const letterLines = flash ? (shot === "flashback-hand" ? 3 + Math.floor(p * 4) : 2) : linesShown;
  const pocketed = shot === "pocket" && t > b(0, 0.4) + 0.4;
  const showLetter = !pocketed && !["shelf-letters", "envelope-name", "envelope-inscription", "june-face", "window-sun", "clock-four", "book-back"].includes(shot);
  const showOpenBook = !flash && !["shelf-letters", "book-back", "end-wide"].includes(shot);
  const showCupcake = !flash;

  return (
    <ThreeCanvas width={width} height={height} style={{ backgroundColor: "#1a0f08" }} gl={{ antialias: true }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={flash ? 0.45 : 0.38} color={flash ? "#ffb870" : "#ffe2c0"} />
      <hemisphereLight args={[flash ? "#ffc27a" : "#ffe6c8", "#3a2212", 0.45]} />
      <directionalLight position={[RX + 2, 4.2, WIN_Z + 0.3]} intensity={flash ? 1.5 : 1.15} color={flash ? "#ffb35a" : "#ffd9a0"} />
      {shot === "shelf-letters" ? <pointLight position={[-2.0, 1.9, BACK_Z + 1.2]} color="#ffd9a8" intensity={2.2} distance={3.5} /> : null}
      {shot === "clock-four" ? <pointLight position={[CLOCK[0], CLOCK[1] - 0.3, CLOCK[2] + 1.0]} color="#ffd9a0" intensity={1.4} distance={2.5} /> : null}
      {["blue-book", "book-back"].includes(shot) ? (
        <>
          <pointLight position={[GAP_X, GAP_Y + 0.4, BACK_Z + 1.0]} color="#ffdcae" intensity={1.6} distance={2.2} />
          <Glow tex={makeGlowTexture("rgba(255,255,255,1)", "rgba(120,170,255,0.35)", "ltgap")} position={[GAP_X, GAP_Y + 0.16, BACK_Z + 0.25]} size={0.55} color="#bcd4ff" opacity={shot === "blue-book" ? 0.6 : 0.35} />
        </>
      ) : null}
      <pointLight position={[0, 3.6, 1.2]} color="#ffd49a" intensity={0.9} distance={7} />
      <pointLight position={[0, 2.4, BACK_Z + 1.1]} color="#ffc98a" intensity={0.7} distance={3.5} />
      <fog attach="fog" args={[flash ? "#3a2010" : "#2a1a0e", 6, 16]} />
      <Library t={t} sepia={sepia} bookIn={bookIn} minute={minute} />
      {["lib-wide", "window-sun", "two-eras", "end-wide", "flashback-writing", "empty-chair", "blue-book"].includes(shot) ? <SunBeam k={shot === "window-sun" ? 1.4 : 0.8} /> : null}
      {showLetter ? (
        <group position={LETTER} rotation={[-Math.PI / 2, 0, Math.PI]}>
          <Plane w={0.3} h={0.42} m={std(`letter${letterLines}`, letterTex(letterLines), { roughness: 0.9 })} />
        </group>
      ) : null}
      {showOpenBook ? <BlueBook p={[0.78, TOP + 0.012, -0.1]} rot={[0, -0.3, 0]} open /> : null}
      {showCupcake ? <Cupcake p={[-0.25, TOP, 0.05]} t={t} /> : null}
      {people}
    </ThreeCanvas>
  );
};
