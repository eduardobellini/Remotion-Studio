// Trilha do "O último ônibus": chuva + motor + porta + freio, e a caixinha de música
// que some antes da revelação ("Mariana") e volta no desenho. Gera public/music/ultimo-onibus-trilha.wav
// usage: node scripts/mix-ultimo-onibus.mjs <totalSec> <revealSilenceStart> <musicBack> <doorSec> <brakeSec> <stopSec>
import fs from "node:fs";
import path from "node:path";

const [TOTAL, SIL0, MUS1, DOOR, BRAKE, STOP] = process.argv.slice(2).map(Number);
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
const rnd = mulberry32(42);
const env = (t, pts) => {
  // piecewise linear [[t,v],...]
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

// ---- rain: two decorrelated low-passed noises + random droplet ticks
let lpL = 0, lpR = 0, lp2L = 0, lp2R = 0, hpL = 0, hpR = 0;
const outsideLoud = [
  [0, 1], [3.6, 1], [4.4, 0.45], [STOP - 0.6, 0.45], [STOP - 0.2, 0.9], [STOP + 2.2, 0.9], [STOP + 2.8, 0.4],
  [TOTAL - 4.2, 0.4], [TOTAL - 3.6, 1], [TOTAL, 1],
];
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const nL = rnd() * 2 - 1;
  const nR = rnd() * 2 - 1;
  lpL += 0.18 * (nL - lpL);
  lpR += 0.18 * (nR - lpR);
  lp2L += 0.04 * (nL - lp2L);
  lp2R += 0.04 * (nR - lp2R);
  hpL = lpL - lp2L;
  hpR = lpR - lp2R;
  let door = 0;
  if (t > DOOR && t < DOOR + 2.4) door = 0.55; // door open -> rain louder
  const g = 0.16 * env(t, outsideLoud) + door * 0.1;
  L[i] += hpL * g * 1.6 + lp2L * g * 0.5;
  R[i] += hpR * g * 1.6 + lp2R * g * 0.5;
  if (rnd() < 0.0009) {
    const amp = 0.05 + rnd() * 0.08;
    const pan = rnd();
    const len = 120 + Math.floor(rnd() * 200);
    for (let k = 0; k < len && i + k < N; k++) {
      const s = Math.sin(k * (0.6 + pan * 0.4)) * Math.exp(-k / 40) * amp * env(t, outsideLoud);
      L[i + k] += s * (1 - pan);
      R[i + k] += s * pan;
    }
  }
}

// ---- engine hum (moving until the stop, idle after)
let ph1 = 0, ph2 = 0, ph3 = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const moving = t < BRAKE ? 1 : t < STOP ? 1 - (t - BRAKE) / (STOP - BRAKE) : 0;
  const f = 38 + moving * 14 + Math.sin(t * 0.7) * 1.5;
  ph1 += (2 * Math.PI * f) / SR;
  ph2 += (2 * Math.PI * f * 2.01) / SR;
  ph3 += (2 * Math.PI * f * 3.03) / SR;
  const inside = t > 3.6 && !(t > STOP - 0.5 && t < STOP + 2.6) && t < TOTAL - 4.0 ? 1 : 0.55;
  const g = (0.05 + moving * 0.05) * inside * env(t, [[0, 0], [0.5, 1], [TOTAL - 1.5, 1], [TOTAL, 0]]);
  const s = (Math.sin(ph1) + 0.5 * Math.sin(ph2) + 0.25 * Math.sin(ph3)) * g;
  L[i] += s;
  R[i] += s;
}

// ---- pneumatic door hiss
const hiss = (at, dur, gain) => {
  let lp = 0;
  for (let i = Math.round(at * SR); i < Math.min(N, Math.round((at + dur) * SR)); i++) {
    const k = (i / SR - at) / dur;
    const n = rnd() * 2 - 1;
    lp += 0.5 * (n - lp);
    const s = (n - lp) * gain * Math.sin(Math.PI * Math.min(1, k * 4)) * Math.exp(-k * 3);
    L[i] += s;
    R[i] += s * 0.8;
  }
};
hiss(DOOR - 0.1, 0.9, 0.22);
// ---- brake squeal + air release
for (let i = Math.round(BRAKE * SR); i < Math.min(N, Math.round((BRAKE + 1.1) * SR)); i++) {
  const k = (i / SR - BRAKE) / 1.1;
  const f = 1750 + Math.sin(i / SR * 30) * 40;
  const s = Math.sin((2 * Math.PI * f * i) / SR) * 0.035 * Math.sin(Math.PI * k);
  L[i] += s;
  R[i] += s;
}
hiss(STOP - 0.2, 0.8, 0.2);

// ---- music box (from public/music/afetivo-caixinha.wav, 16-bit stereo)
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
  [0, 0], [1.5, 0.16], [SIL0 - 0.5, 0.16], [SIL0, 0], [MUS1 - 0.2, 0], [MUS1 + 1.6, 0.42], [TOTAL - 2.2, 0.42], [TOTAL, 0],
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
fs.writeFileSync(path.resolve("public/music/ultimo-onibus-trilha.wav"), buf);
console.log("ok", TOTAL, "s peak", peak.toFixed(3));
