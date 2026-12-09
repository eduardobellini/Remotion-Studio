// Trilha de "The Tape in Locker 13": drone grave + zumbido de lâmpada, clique do walkman no play,
// chiado de fita enquanto a voz da fita toca, sinal elétrico da escola (~2,5 s), passos correndo,
// batimento cardíaco do bolso até o armário, rangido da porta do armário, GATE de 3 s de silêncio
// total e impacto grave no "PART 2?". Gera public/music/tape-trilha.wav
// usage: node scripts/mix-tape.mjs <total> <play> <bell> <run0> <run1> <pocket> <open> <sil> <cta> <fitaSpans a:b,c:d>
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const [TOTAL, PLAY, BELL, RUN0, RUN1, POCKET, OPEN, SIL, CTA] = args.slice(0, 9).map(Number);
const FITA = (args[9] || "").split(",").filter(Boolean).map((p) => p.split(":").map(Number));
const SR = 44100;
const N = Math.round(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(13);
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
// the gate: everything dies at SIL, absolute silence until CTA
const gate = (t) => (t < SIL - 0.15 ? 1 : t < SIL ? (SIL - t) / 0.15 : t < CTA ? 0 : 1);
const put = (i, s, pan = 0.5) => {
  if (i < 0 || i >= N) return;
  const g = gate(i / SR);
  L[i] += s * (1 - pan) * 1.2 * g;
  R[i] += s * pan * 1.2 * g;
};

// ---- drone: low minor pad (A1 + E2 + a detuned C3), slowly breathing; swells after the bell
const droneEnv = [[0, 0], [1.2, 0.6], [BELL, 0.7], [BELL + 0.6, 1], [POCKET, 0.85], [OPEN, 1.15], [SIL, 1.2]];
for (let i = 0; i < N; i++) {
  const t = i / SR;
  if (t > SIL) break;
  const g = env(t, droneEnv) * Math.min(1, t * 1.5);
  const br = 0.75 + 0.25 * Math.sin(t * 0.7);
  const s = Math.sin(2 * Math.PI * 55 * t) * 0.5 + Math.sin(2 * Math.PI * 82.4 * t + Math.sin(t * 0.3)) * 0.3 + Math.sin(2 * Math.PI * 130.8 * t) * 0.12 + Math.sin(2 * Math.PI * 131.6 * t) * 0.12;
  put(i, s * 0.09 * g * br, 0.5 + Math.sin(t * 0.25) * 0.15);
}

// ---- fluorescent hum (120 Hz buzz) at low level, dropping out when the lights die
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const s = Math.sign(Math.sin(2 * Math.PI * 120 * t)) * 0.3 + Math.sin(2 * Math.PI * 240 * t) * 0.4;
  put(i, s * 0.008 * Math.min(1, t), 0.6);
}

// ---- walkman: mechanical click + motor whirr from play until the last tape line
const click = (at, gain) => {
  const s0 = Math.round(at * SR);
  for (let j = 0; j < 0.06 * SR; j++) {
    const t = j / SR;
    put(s0 + j, ((rnd() * 2 - 1) * Math.exp(-t * 120) * 0.5 + Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 200)) * 0.25 * gain, 0.55);
  }
};
click(PLAY, 1);
const lastFita = FITA.length ? FITA[FITA.length - 1][1] : PLAY;
// tape hiss: louder while the tape voice speaks, quiet bed between lines
let hp = 0;
let prev = 0;
for (let i = Math.round(PLAY * SR); i < Math.min(N, Math.round((lastFita + 0.4) * SR)); i++) {
  const t = i / SR;
  const n = rnd() * 2 - 1;
  hp = 0.6 * (hp + n - prev);
  prev = n;
  const inLine = FITA.some(([a, b]) => t > a - 0.15 && t < b + 0.15);
  const g = inLine ? 1 : 0.35;
  const motor = Math.sin(2 * Math.PI * 92 * t + Math.sin(t * 7) * 0.4) * 0.012;
  put(i, hp * 0.018 * g + motor * 0.6, 0.5);
}
click(lastFita + 0.3, 0.7);

// ---- the school bell at midnight: electric ringing (hammer ~20 Hz on a 900 Hz gong)
{
  const s0 = Math.round(BELL * SR);
  const len = 2.6;
  for (let j = 0; j < len * SR; j++) {
    const t = j / SR;
    const ham = 0.5 + 0.5 * Math.sign(Math.sin(2 * Math.PI * 19 * t));
    const s = Math.sin(2 * Math.PI * 910 * t) * 0.5 + Math.sin(2 * Math.PI * 2380 * t) * 0.25 + Math.sin(2 * Math.PI * 3150 * t) * 0.12;
    const e = Math.min(1, t * 40) * (t < len - 0.3 ? 1 : (len - t) / 0.3);
    put(s0 + j, s * ham * e * 0.16, 0.35);
  }
}

// ---- running footsteps (hard school floor), with breathing
for (let t0 = RUN0 + 0.3, k = 0; t0 < RUN1 + 1.4; t0 += 0.29, k++) {
  const s0 = Math.round(t0 * SR);
  for (let j = 0; j < 0.12 * SR; j++) {
    const t = j / SR;
    const s = Math.sin(2 * Math.PI * 85 * t) * Math.exp(-t * 40) * 0.6 + (rnd() * 2 - 1) * Math.exp(-t * 90) * 0.3;
    put(s0 + j, s * 0.32, k % 2 ? 0.4 : 0.6);
  }
}

// ---- heartbeat from the pocket reveal to the silence (lub-dub, speeding up)
for (let t0 = POCKET - 0.4; t0 < SIL - 0.2; ) {
  for (const [off, g] of [[0, 1], [0.18, 0.7]]) {
    const s0 = Math.round((t0 + off) * SR);
    for (let j = 0; j < 0.15 * SR; j++) {
      const t = j / SR;
      put(s0 + j, Math.sin(2 * Math.PI * 52 * t) * Math.exp(-t * 28) * 0.55 * g, 0.5);
    }
  }
  const p = (t0 - POCKET) / (SIL - POCKET);
  t0 += 0.85 - 0.3 * Math.max(0, Math.min(1, p));
}

// ---- locker door creak (slow metal squeal) + soft clank
{
  const s0 = Math.round(OPEN * SR);
  let ph = 0;
  for (let j = 0; j < 1.6 * SR; j++) {
    const t = j / SR;
    const f = 620 + Math.sin(t * 9) * 80 + t * 140 + (rnd() - 0.5) * 30;
    ph += (2 * Math.PI * f) / SR;
    const am = 0.5 + 0.5 * Math.sin(t * 37 + Math.sin(t * 11) * 2);
    put(s0 + j, (Math.sin(ph) * 0.6 + Math.sin(ph * 2.01) * 0.25) * am * Math.sin((Math.PI * t) / 1.6) * 0.07, 0.45);
  }
  const c0 = Math.round((OPEN + 1.55) * SR);
  for (let j = 0; j < 0.4 * SR; j++) {
    const t = j / SR;
    put(c0 + j, (Math.sin(2 * Math.PI * 340 * t) * 0.4 + Math.sin(2 * Math.PI * 690 * t) * 0.3) * Math.exp(-t * 14) * 0.18, 0.45);
  }
}

// ---- dozens of tapes: a faint chorus of hiss rising behind the open door, cut by the gate
for (let i = Math.round(OPEN * SR); i < Math.min(N, Math.round(SIL * SR)); i++) {
  const t = i / SR;
  const n = rnd() * 2 - 1;
  hp = 0.6 * (hp + n - prev);
  prev = n;
  put(i, hp * 0.03 * Math.min(1, (t - OPEN) / 3), 0.5);
}

// ---- CTA: deep impact
{
  const s0 = Math.round(CTA * SR);
  for (let j = 0; j < 2.5 * SR; j++) {
    const t = j / SR;
    const f = 60 * Math.exp(-t * 0.8) + 30;
    put(s0 + j, (Math.sin(2 * Math.PI * f * t) * 0.8 + (rnd() * 2 - 1) * Math.exp(-t * 30) * 0.4) * Math.exp(-t * 1.6) * 0.5, 0.5);
  }
}

// ---- write
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const norm = 0.8 / peak;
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
fs.writeFileSync(path.resolve("public/music/tape-trilha.wav"), buf);
console.log("ok", TOTAL, "s peak", peak.toFixed(3));
