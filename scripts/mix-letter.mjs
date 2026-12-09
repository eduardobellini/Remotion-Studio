// Trilha de "The Letter": piano suave (C – G/B – Am – F) + ambiente quente de biblioteca,
// papel (envelope e carta), tique-taque do relógio com badalada às 4, SILÊNCIO antes de
// "I loved you before I met you", piano volta mais cheio depois, livro deslizando na estante.
// Gera public/music/letter-trilha.wav
// usage: node scripts/mix-letter.mjs <total> <env> <letter> <clock> <silStart> <silEnd> <bookBack> <cta>
import fs from "node:fs";
import path from "node:path";

const [TOTAL, ENV, LETTER, CLOCK, SIL0, SIL1, BOOK, CTA] = process.argv.slice(2).map(Number);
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
const rnd = mulberry32(14);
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
  L[i] += s * (1 - pan) * 1.2;
  R[i] += s * pan * 1.2;
};

// music level: soft, a bit fuller in the flashback, ZERO in the silence, warm swell after
const musicEnv = [[0, 0], [0.6, 0.55], [LETTER, 0.6], [SIL0 - 0.6, 0.7], [SIL0, 0], [SIL1 + 0.2, 0], [SIL1 + 1.2, 0.85], [CTA, 0.9], [TOTAL - 1.2, 0.8], [TOTAL, 0]];

// ---- piano: soft felt notes (sine + 2nd/3rd harmonics, fast attack, long decay)
const note = (at, midi, vel, pan) => {
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  const s0 = Math.round(at * SR);
  const len = Math.round(3.2 * SR);
  for (let j = 0; j < len; j++) {
    const t = j / SR;
    const i = s0 + j;
    if (i >= N) break;
    const g = env(i / SR, musicEnv);
    if (g <= 0) continue;
    const a = Math.min(1, t * 200) * Math.exp(-t * 1.3);
    const s = Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * 2 * f * t) * Math.exp(-t * 2) + 0.12 * Math.sin(2 * Math.PI * 3 * f * t) * Math.exp(-t * 3);
    put(i, s * a * vel * 0.07 * g, pan);
  }
};
// C, G/B, Am, F (arpeggiated) — 4 s per chord, slow and tender
const CH = [
  [48, 55, 60, 64, 67],
  [47, 55, 59, 62, 67],
  [45, 52, 57, 60, 64],
  [41, 48, 53, 57, 60],
];
const MEL = [76, 74, 72, 71, 72, 69, 67, 65];
for (let bar = 0, t0 = 0.4; t0 < TOTAL - 1; bar++, t0 += 4) {
  const ch = CH[bar % 4];
  note(t0, ch[0], 0.9, 0.4);
  [1, 2, 3, 4, 3, 2].forEach((k, n) => note(t0 + 0.5 + n * 0.55, ch[k], 0.55, 0.35 + (k % 2) * 0.3));
  // a gentle melody note every other bar
  if (bar % 2 === 1) note(t0 + 0.2, MEL[(bar >> 1) % MEL.length], 0.5, 0.6);
  if (t0 > SIL1) note(t0 + 2.2, MEL[(bar + 3) % MEL.length], 0.45, 0.55); // fuller after the reveal
}

// ---- warm room tone (soft filtered noise), also gated by silence (keeps a whisper of air)
let lp = 0;
let lp2 = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const n = rnd() * 2 - 1;
  lp += 0.02 * (n - lp);
  lp2 += 0.02 * (lp - lp2);
  const g = t > SIL0 && t < SIL1 ? 0.35 : 1;
  put(i, lp2 * 0.5 * g * Math.min(1, t * 2) * Math.min(1, (TOTAL - t) * 0.8), 0.5 + Math.sin(t * 0.2) * 0.1);
}

// ---- paper rustle (envelope, letter unfolding, folding into pocket)
const paper = (at, len, gain) => {
  const s0 = Math.round(at * SR);
  let hp = 0;
  let prev = 0;
  for (let j = 0; j < len * SR; j++) {
    const t = j / SR;
    const n = rnd() * 2 - 1;
    hp = 0.85 * (hp + n - prev);
    prev = n;
    const crinkle = 0.5 + 0.5 * Math.sin(t * 60 + Math.sin(t * 23) * 3);
    put(s0 + j, hp * 0.05 * gain * crinkle * Math.sin((Math.PI * t) / len), 0.45 + rnd() * 0.1);
  }
};
paper(ENV - 0.3, 0.7, 1);
paper(LETTER, 0.9, 1.1);
paper(BOOK - 2.4, 0.6, 0.9);

// ---- clock: ticks around the clock scene, a soft bell at four
for (let t0 = CLOCK - 2.0; t0 < CLOCK + 2.6; t0 += 0.5) {
  const s0 = Math.round(t0 * SR);
  for (let j = 0; j < 0.03 * SR; j++) {
    const t = j / SR;
    put(s0 + j, (Math.sin(2 * Math.PI * 2400 * t) * 0.5 + Math.sin(2 * Math.PI * 3700 * t) * 0.3) * Math.exp(-t * 180) * 0.12, 0.3);
  }
}
const bell = (at, gain) => {
  const s0 = Math.round(at * SR);
  for (let j = 0; j < 3 * SR; j++) {
    const t = j / SR;
    const s = Math.sin(2 * Math.PI * 523 * t) * 0.5 + Math.sin(2 * Math.PI * 1046 * t) * 0.2 * Math.exp(-t * 2) + Math.sin(2 * Math.PI * 1569 * t) * 0.12 * Math.exp(-t * 3);
    put(s0 + j, s * Math.exp(-t * 1.4) * Math.min(1, t * 300) * 0.09 * gain, 0.4);
  }
};
bell(CLOCK + 0.9, 1);

// ---- the book sliding back into its slot (soft wood scrape + thump)
{
  const s0 = Math.round(BOOK * SR);
  let lpv = 0;
  for (let j = 0; j < 0.9 * SR; j++) {
    const t = j / SR;
    const n = rnd() * 2 - 1;
    lpv += 0.1 * (n - lpv);
    const scrape = lpv * 0.6 * Math.sin((Math.PI * Math.min(t, 0.7)) / 0.7) * (t < 0.7 ? 1 : 0);
    const thump = t > 0.7 ? Math.sin(2 * Math.PI * 95 * (t - 0.7)) * Math.exp(-(t - 0.7) * 25) * 0.4 : 0;
    put(s0 + j, scrape * 0.5 + thump, 0.55);
  }
}

// ---- CTA: warm shimmer
bell(CTA, 0.7);
note(CTA + 0.05, 84, 0.5, 0.7);

// ---- write
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const norm = 0.7 / peak; // normalize the soft piano bed up to a usable level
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
fs.writeFileSync(path.resolve("public/music/letter-trilha.wav"), buf);
console.log("ok", TOTAL, "s peak", peak.toFixed(3));
