// Trilha de "The Voice in Locker 13":
// - noite: drone grave + zumbido de lâmpada; rangido do armário abrindo; as luzes "desligando" (thunk + queda);
// - manhã (o dia recomeçou): chuva constante, drone mais leve, sinal da escola;
// - walkman: clique no play, chiado só nas falas da fita;
// - antes da revelação, a música some (respiro); depois volta mais tensa, com coração até as batidas;
// - 3 batidas metálicas de dentro do armário; gate de 3 s de silêncio total; impacto no CTA.
// Gera public/music/voice-trilha.wav
// usage: node scripts/mix-voice.mjs <total> <open> <lightsOut> <morning> <bell> <play> <reveal> <knock> <sil> <cta> <fitaSpans a:b,c:d>
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const [TOTAL, OPEN, LOUT, MORN, BELL, PLAY, REVEAL, KNOCK, SIL, CTA] = args.slice(0, 10).map(Number);
const FITA = (args[10] || "").split(",").filter(Boolean).map((p) => p.split(":").map(Number));
if (!(TOTAL > 5) || !(CTA > SIL)) throw new Error("bad args — use the mixArgs printed by build-voice.mjs");
const SR = 44100;
const N = Math.round(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
let seed = 21;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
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
const gate = (t) => (t < SIL - 0.15 ? 1 : t < SIL ? (SIL - t) / 0.15 : t < CTA ? 0 : 1);
const put = (i, s, pan = 0.5) => {
  if (i < 0 || i >= N) return;
  const g = gate(i / SR);
  L[i] += s * (1 - pan) * 1.2 * g;
  R[i] += s * pan * 1.2 * g;
};

// ---- drone: night (full), drops at lights-out, lighter in the morning, breath before the reveal, tense after
const droneEnv = [[0, 0], [1.2, 0.7], [LOUT, 0.8], [LOUT + 0.3, 0], [MORN + 0.3, 0], [MORN + 1.5, 0.4], [REVEAL - 1.2, 0.55], [REVEAL - 0.7, 0], [REVEAL + 0.3, 0], [REVEAL + 0.8, 1.0], [KNOCK - 0.2, 1.1], [KNOCK, 0.3], [SIL, 0.6]];
for (let i = 0; i < N; i++) {
  const t = i / SR;
  if (t > SIL) break;
  const g = env(t, droneEnv);
  if (g <= 0) continue;
  const br = 0.75 + 0.25 * Math.sin(t * 0.7);
  const s = Math.sin(2 * Math.PI * 55 * t) * 0.5 + Math.sin(2 * Math.PI * 82.4 * t + Math.sin(t * 0.3)) * 0.3 + Math.sin(2 * Math.PI * 130.8 * t) * 0.12 + Math.sin(2 * Math.PI * 131.6 * t) * 0.12;
  // after the reveal add a slow dissonant minor second
  const tense = t > REVEAL ? Math.sin(2 * Math.PI * 116.5 * t) * 0.15 * Math.min(1, (t - REVEAL) / 2) : 0;
  put(i, (s + tense) * 0.09 * g * br, 0.5 + Math.sin(t * 0.25) * 0.15);
}

// ---- fluorescent hum at night only (dies with the lights)
for (let i = 0; i < Math.min(N, Math.round(LOUT * SR)); i++) {
  const t = i / SR;
  put(i, (Math.sign(Math.sin(2 * Math.PI * 120 * t)) * 0.3 + Math.sin(2 * Math.PI * 240 * t) * 0.4) * 0.008 * Math.min(1, t), 0.6);
}

// ---- locker door creak when she opens it
{
  const s0 = Math.round(OPEN * SR);
  let ph = 0;
  for (let j = 0; j < 1.2 * SR; j++) {
    const t = j / SR;
    const f = 600 + Math.sin(t * 9) * 80 + t * 160 + (rnd() - 0.5) * 30;
    ph += (2 * Math.PI * f) / SR;
    const am = 0.5 + 0.5 * Math.sin(t * 37 + Math.sin(t * 11) * 2);
    put(s0 + j, (Math.sin(ph) * 0.6 + Math.sin(ph * 2.01) * 0.25) * am * Math.sin((Math.PI * t) / 1.2) * 0.07, 0.45);
  }
}

// ---- lights out: electrical thunk + dying buzz
{
  const s0 = Math.round(LOUT * SR);
  for (let j = 0; j < 0.9 * SR; j++) {
    const t = j / SR;
    const thunk = Math.sin(2 * Math.PI * 70 * t) * Math.exp(-t * 9) * 0.6;
    const buzz = Math.sign(Math.sin(2 * Math.PI * (120 - t * 90) * t)) * 0.05 * Math.exp(-t * 4);
    put(s0 + j, thunk + buzz, 0.5);
  }
}

// ---- morning rain: filtered noise bed + random drops, from MORN to the end (cut by the gate)
let lp = 0;
let lp2 = 0;
for (let i = Math.round(MORN * SR); i < N; i++) {
  const t = i / SR;
  const n = rnd() * 2 - 1;
  lp += 0.25 * (n - lp);
  lp2 += 0.25 * (lp - lp2);
  const fade = Math.min(1, (t - MORN) / 0.8);
  const quiet = t > REVEAL - 0.7 && t < REVEAL + 0.3 ? 0.4 : 1;
  put(i, (lp - lp2 * 0.6) * 0.09 * fade * quiet, 0.45 + Math.sin(t * 0.3) * 0.1);
  if (rnd() < 0.0009) {
    const s0 = i;
    const f = 1800 + rnd() * 2500;
    for (let j = 0; j < 0.02 * SR; j++) put(s0 + j, Math.sin((2 * Math.PI * f * j) / SR) * Math.exp((-j / SR) * 260) * 0.05 * fade, rnd());
  }
}

// ---- the school bell (morning, same as every day)
{
  const s0 = Math.round(BELL * SR);
  const len = 1.5;
  for (let j = 0; j < len * SR; j++) {
    const t = j / SR;
    const ham = 0.5 + 0.5 * Math.sign(Math.sin(2 * Math.PI * 19 * t));
    const s = Math.sin(2 * Math.PI * 910 * t) * 0.5 + Math.sin(2 * Math.PI * 2380 * t) * 0.25 + Math.sin(2 * Math.PI * 3150 * t) * 0.12;
    const e = Math.min(1, t * 40) * (t < len - 0.3 ? 1 : (len - t) / 0.3);
    put(s0 + j, s * ham * e * 0.12, 0.35);
  }
}

// ---- walkman click + tape hiss on the tape lines
const click = (at, gain) => {
  const s0 = Math.round(at * SR);
  for (let j = 0; j < 0.06 * SR; j++) {
    const t = j / SR;
    put(s0 + j, ((rnd() * 2 - 1) * Math.exp(-t * 120) * 0.5 + Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 200)) * 0.25 * gain, 0.55);
  }
};
click(PLAY, 1);
let hp = 0;
let prev = 0;
const lastFita = FITA.length ? FITA[FITA.length - 1][1] : PLAY;
for (let i = Math.round(PLAY * SR); i < Math.min(N, Math.round((lastFita + 0.3) * SR)); i++) {
  const t = i / SR;
  const n = rnd() * 2 - 1;
  hp = 0.6 * (hp + n - prev);
  prev = n;
  const inLine = FITA.some(([a, b]) => t > a - 0.15 && t < b + 0.15);
  put(i, hp * 0.018 * (inLine ? 1 : 0.3), 0.5);
}
click(lastFita + 0.2, 0.7);

// ---- heartbeat from the reveal to the knocks
for (let t0 = REVEAL + 0.6; t0 < KNOCK - 0.3; ) {
  for (const [off, g] of [[0, 1], [0.18, 0.7]]) {
    const s0 = Math.round((t0 + off) * SR);
    for (let j = 0; j < 0.15 * SR; j++) {
      const t = j / SR;
      put(s0 + j, Math.sin(2 * Math.PI * 52 * t) * Math.exp(-t * 28) * 0.55 * g, 0.5);
    }
  }
  t0 += 0.8 - 0.25 * Math.min(1, (t0 - REVEAL) / (KNOCK - REVEAL));
}

// ---- three knocks from inside the metal locker (match the door jolts: 0, 0.24, 0.48 s)
for (const k of [0, 0.24, 0.48]) {
  const s0 = Math.round((KNOCK + k) * SR);
  for (let j = 0; j < 0.35 * SR; j++) {
    const t = j / SR;
    const s = Math.sin(2 * Math.PI * 95 * t) * Math.exp(-t * 22) * 0.9 + (Math.sin(2 * Math.PI * 410 * t) * 0.4 + Math.sin(2 * Math.PI * 870 * t) * 0.2) * Math.exp(-t * 12) + (rnd() * 2 - 1) * Math.exp(-t * 80) * 0.3;
    put(s0 + j, s * 0.45, 0.42);
  }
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
fs.writeFileSync(path.resolve("public/music/voice-trilha.wav"), buf);
console.log("ok", TOTAL, "s peak", peak.toFixed(3));
