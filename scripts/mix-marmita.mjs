// Trilha de "A marmita da Dona Cida": manhã com passarinhos, rangido da porta, passos na escada,
// chiado da panela na cozinha do Rafael e a caixinha de música, que some na revelação e volta no "Meu filho".
// Gera public/music/marmita-trilha.wav
// usage: node scripts/mix-marmita.mjs <total> <doorSec> <silStart> <musicBack> <stairs0> <stairs1> <cook0> <cook1>
import fs from "node:fs";
import path from "node:path";

const [TOTAL, DOOR, SIL0, MUS1, ST0, ST1, CK0, CK1] = process.argv.slice(2).map(Number);
const SR = 44100;
const N = Math.round(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(7);
const env = (t, pts) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
    }
  }
  return pts[pts.length - 1][1];
};
const put = (i, s, pan = 0.5) => {
  if (i < 0 || i >= N) return;
  L[i] += s * (1 - pan) * 2 * 0.5 + s * 0.5 * (1 - Math.abs(pan - 0.5));
  R[i] += s * pan * 2 * 0.5 + s * 0.5 * (1 - Math.abs(pan - 0.5));
};

// ---- morning room tone (very soft) + birds outside the window (not on stairs / night kitchen / reveal)
const birdsOn = [[0, 1], [ST0 - 0.3, 1], [ST0, 0], [CK1 - 0.2, 0], [CK1 + 0.6, 1], [TOTAL, 1]];
let lp = 0;
for (let i = 0; i < N; i++) {
  const n = rnd() * 2 - 1;
  lp += 0.02 * (n - lp);
  put(i, lp * 0.05);
}
let tt = 0.4;
while (tt < TOTAL) {
  const g = env(tt, birdsOn);
  if (g > 0.05) {
    const notes = 2 + Math.floor(rnd() * 4);
    const base = 2600 + rnd() * 1800;
    const pan = 0.25 + rnd() * 0.5;
    for (let k = 0; k < notes; k++) {
      const s0 = Math.round((tt + k * 0.11) * SR);
      const len = Math.round((0.05 + rnd() * 0.05) * SR);
      const f0 = base * (1 + (rnd() - 0.5) * 0.25);
      const f1 = f0 * (0.75 + rnd() * 0.6);
      let ph = 0;
      for (let j = 0; j < len; j++) {
        const kk = j / len;
        ph += (2 * Math.PI * (f0 + (f1 - f0) * kk)) / SR;
        put(s0 + j, Math.sin(ph) * Math.sin(Math.PI * kk) * 0.035 * g, pan);
      }
    }
  }
  tt += 0.9 + rnd() * 2.2;
}

// ---- door creak (wooden door opening)
{
  const s0 = Math.round((DOOR - 0.15) * SR);
  const len = Math.round(0.75 * SR);
  let ph = 0;
  for (let j = 0; j < len; j++) {
    const k = j / len;
    const f = 180 + Math.sin(k * 9) * 40 + k * 120;
    ph += (2 * Math.PI * f) / SR;
    const saw = ((ph / (2 * Math.PI)) % 1) * 2 - 1;
    put(s0 + j, saw * 0.03 * Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(j / 300)));
  }
}

// ---- footsteps: Cida hurrying down (fast), then the man's slower steps on the landing
const step = (at, gain, pan) => {
  const s0 = Math.round(at * SR);
  let lpv = 0;
  for (let j = 0; j < 0.12 * SR; j++) {
    const k = j / (0.12 * SR);
    const n = rnd() * 2 - 1;
    lpv += 0.12 * (n - lpv);
    put(s0 + j, (lpv * 1.4 + Math.sin(j * 0.02) * 0.4) * gain * Math.exp(-k * 7), pan);
  }
};
for (let x = ST0 + 0.1; x < ST0 + 1.3; x += 0.21) step(x, 0.16, 0.45);
for (let x = ST0 + 1.3; x < ST1; x += 0.55) step(x, 0.09, 0.62);

// ---- sizzling pan in Rafael's night kitchen
{
  let hp = 0;
  let lpv = 0;
  for (let i = Math.round(CK0 * SR); i < Math.min(N, Math.round(CK1 * SR)); i++) {
    const t = i / SR;
    const n = rnd() * 2 - 1;
    lpv += 0.5 * (n - lpv);
    hp = n - lpv;
    const crackle = rnd() < 0.002 ? (rnd() * 2 - 1) * 0.3 : 0;
    const g = env(t, [[CK0, 0], [CK0 + 0.5, 1], [CK1 - 0.5, 1], [CK1, 0]]);
    put(i, (hp * 0.05 + crackle) * g);
  }
}

// ---- music box (public/music/afetivo-caixinha.wav, 16-bit stereo)
const wav = fs.readFileSync(path.resolve("public/music/afetivo-caixinha.wav"));
let off = 12;
let dataOff = 0;
let dataLen = 0;
while (off < wav.length) {
  const id = wav.toString("ascii", off, off + 4);
  const sz = wav.readUInt32LE(off + 4);
  if (id === "data") {
    dataOff = off + 8;
    dataLen = sz;
    break;
  }
  off += 8 + sz;
}
const frames = Math.floor(dataLen / 4);
const musicEnv = [
  [0, 0], [1.0, 0.2], [ST0 - 0.5, 0.2], [ST0, 0.11], [SIL0 - 0.6, 0.11], [SIL0, 0], [MUS1 - 0.1, 0], [MUS1 + 1.5, 0.36], [TOTAL - 2.0, 0.42], [TOTAL, 0],
];
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = env(t, musicEnv);
  if (g <= 0) continue;
  const fi = i % frames;
  L[i] += (wav.readInt16LE(dataOff + fi * 4) / 32768) * g;
  R[i] += (wav.readInt16LE(dataOff + fi * 4 + 2) / 32768) * g;
}

// ---- write
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const norm = peak > 0.95 ? 0.95 / peak : 1;
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + N * 4, 4);
buf.write("WAVE", 8);
buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), 46 + i * 4);
}
fs.writeFileSync(path.resolve("public/music/marmita-trilha.wav"), buf);
console.log("ok", TOTAL, "s peak", peak.toFixed(3));
