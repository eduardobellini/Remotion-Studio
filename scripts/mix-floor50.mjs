// Haunting horror soundscape mixer for "Floor 50" (public/music/floor50-trilha.wav).
// Usage: node scripts/mix-floor50.mjs <total> <hands> <icStart> <icEnd> <mash> <mirrorWords> <rip> <doors> <sil> <cta>
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2).map(Number);
if (args.length < 10 || args.some((n) => !Number.isFinite(n))) {
  throw new Error("Expected 10 numeric timestamps from build-floor50.mjs");
}
const [TOTAL, HANDS, IC_S, IC_E, MASH, WORDS, RIP, DOORS, SIL, CTA] = args;
if (!(TOTAL > 15) || !(CTA > SIL) || !(SIL > DOORS)) {
  throw new Error(`Sanity check failed: TOTAL=${TOTAL}, DOORS=${DOORS}, SIL=${SIL}, CTA=${CTA}`);
}

const SR = 44100;
const N = Math.round(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 99;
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
      return v0 + ((v1 - v0) * (t - t0)) / Math.max(0.0001, t1 - t0);
    }
  }
  return pts[pts.length - 1][1];
};

const gate = (t) => (t < SIL - 0.14 ? 1 : t < SIL ? (SIL - t) / 0.14 : t < CTA ? 0 : 1);
const put = (i, s, pan = 0.5) => {
  if (i < 0 || i >= N) return;
  const g = gate(i / SR);
  L[i] += s * (1 - pan) * 1.25 * g;
  R[i] += s * pan * 1.25 * g;
};

// 1. Eerie ascending elevator motor + dissonant horror drone (shepard-like tension rising!)
const droneEnv = [
  [0, 0],
  [0.8, 0.55],
  [HANDS, 0.85],
  [IC_S, 0.7],
  [MASH, 1.0],
  [WORDS - 0.6, 0.25], // sudden breath before the "DON'T PRESS" twist!
  [WORDS + 0.2, 0.2],
  [RIP, 1.05],
  [DOORS, 1.2],
  [SIL, 0.85],
];

for (let i = 0; i < N; i++) {
  const t = i / SR;
  if (t > SIL) break;
  const g = env(t, droneEnv);
  if (g <= 0.001) continue;
  const rise = Math.min(1, t / Math.max(1, DOORS));
  const fBase = 48 + rise * 14;
  const sub =
    Math.sin(2 * Math.PI * fBase * t) * 0.52 +
    Math.sin(2 * Math.PI * (fBase * 1.5) * t + Math.sin(t * 0.4)) * 0.26 +
    Math.sin(2 * Math.PI * (fBase * 2.06) * t) * 0.16; // haunting tritone/dissonance!
  // High eerie metallic string shimmer after the twist
  const eerie =
    t > WORDS
      ? (Math.sin(2 * Math.PI * 587 * t) * 0.06 + Math.sin(2 * Math.PI * 622 * t) * 0.06) *
        Math.min(1, (t - WORDS) / 1.5)
      : 0;
  put(i, (sub + eerie) * 0.095 * g, 0.5 + Math.sin(t * 0.35) * 0.16);
}

// 2. Glass slam + wet squeak when pale handprints slam on the mirror
{
  const s0 = Math.round(HANDS * SR);
  for (let j = 0; j < 0.7 * SR; j++) {
    const t = j / SR;
    const thud = (Math.sin(2 * Math.PI * 82 * t) * 0.7 + (rnd() * 2 - 1) * 0.4) * Math.exp(-t * 14);
    const glass = Math.sin(2 * Math.PI * (1450 - t * 300) * t) * Math.exp(-t * 9) * 0.18;
    put(s0 + j, (thud * 0.42 + glass) * 0.9, 0.5);
  }
}

// 3. Crackling metallic intercom static during intercom voice
{
  const s0 = Math.round((IC_S - 0.18) * SR);
  const len = Math.max(0.5, IC_E - IC_S + 0.36);
  let hp = 0;
  let prev = 0;
  for (let j = 0; j < len * SR; j++) {
    const t = j / SR;
    const n = rnd() * 2 - 1;
    hp = 0.85 * (hp + n - prev);
    prev = n;
    const edgeClick = t < 0.06 || t > len - 0.07 ? 0.25 : 0.045;
    const crackle = rnd() < 0.008 ? 0.22 : 0;
    put(s0 + j, hp * (edgeClick + crackle), 0.28);
  }
}

// 4. Rapid Close button mashes + sinister rising floor chimes (47, 48, 49, 50)
for (let k = 0; k < 5; k++) {
  const s0 = Math.round((MASH + k * 0.22) * SR);
  for (let j = 0; j < 0.04 * SR; j++) {
    const t = j / SR;
    put(s0 + j, (Math.sin(2 * Math.PI * (1500 + k * 90) * t) * 0.6 + (rnd() * 2 - 1) * 0.4) * Math.exp(-t * 110) * 0.28, 0.7);
  }
}
[MASH + 1.1, MASH + 1.8, MASH + 2.5, DOORS - 0.35].forEach((atSec, idx) => {
  const freq = [740, 784, 831, 440][idx]; // Floor 50 drops to an ominous low A!
  const s0 = Math.round(atSec * SR);
  for (let j = 0; j < 0.65 * SR; j++) {
    const t = j / SR;
    const chime = (Math.sin(2 * Math.PI * freq * t) * 0.7 + Math.sin(2 * Math.PI * freq * 2.02 * t) * 0.22) * Math.exp(-t * 4.5);
    put(s0 + j, chime * (idx === 3 ? 0.24 : 0.13), 0.5);
  }
});

// 5. Metallic tear + wire spark when Elena rips open the dead intercom!
{
  const s0 = Math.round(RIP * SR);
  for (let j = 0; j < 0.5 * SR; j++) {
    const t = j / SR;
    const tear = ((rnd() * 2 - 1) * 0.5 + Math.sin(2 * Math.PI * (340 + t * 500) * t) * 0.35) * Math.exp(-t * 8);
    put(s0 + j, tear * 0.34, 0.3);
  }
}

// 6. Accelerating heartbeat from "Don't press" through Floor 50 doors opening
{
  let cur = WORDS + 0.1;
  let step = 0.56;
  while (cur < SIL - 0.3) {
    const s0 = Math.round(cur * SR);
    for (let beat = 0; beat < 2; beat++) {
      const off = Math.round(beat * 0.14 * SR);
      for (let j = 0; j < 0.13 * SR; j++) {
        const t = j / SR;
        put(s0 + off + j, Math.sin(2 * Math.PI * (52 - t * 20) * t) * Math.exp(-t * 22) * (beat === 0 ? 0.3 : 0.2), 0.5);
      }
    }
    cur += step;
    step = Math.max(0.3, step * 0.92);
  }
}

// 7. Steel doors sliding open + hollow surreal void wind at Floor 50!
{
  const s0 = Math.round(DOORS * SR);
  const dur = Math.max(1.5, SIL - DOORS);
  let lp = 0;
  for (let j = 0; j < dur * SR; j++) {
    const t = j / SR;
    const n = rnd() * 2 - 1;
    lp += 0.04 * (n - lp);
    const doorRail = t < 0.95 ? Math.sin(2 * Math.PI * (220 + t * 70) * t) * Math.sin((Math.PI * t) / 0.95) * 0.045 : 0;
    const voidWind = lp * 0.42 * Math.min(1, t / 0.6);
    put(s0 + j, doorRail + voidWind, 0.5 + Math.sin(t * 1.1) * 0.25);
  }
}

// 8. Massive sub-bass boom on CTA after 2.2s dead silence!
{
  const s0 = Math.round(CTA * SR);
  for (let j = 0; j < 2.2 * SR; j++) {
    const t = j / SR;
    const hit =
      (Math.sin(2 * Math.PI * (46 - t * 12) * t) * 0.78 +
        Math.sin(2 * Math.PI * 92 * t) * 0.24 +
        (rnd() * 2 - 1) * 0.2 * Math.exp(-t * 18)) *
      Math.min(1, t * 120) *
      Math.exp(-t * 1.7);
    put(s0 + j, hit * 0.52, 0.5);
  }
}

const outPath = path.join("public", "music", "floor50-trilha.wav");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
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
  const sl = Math.tanh(L[i] * 1.15);
  const sr = Math.tanh(R[i] * 1.15);
  buf.writeInt16LE(Math.round(sl * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(sr * 32767), 44 + i * 4 + 2);
}

fs.writeFileSync(outPath, buf);
console.log(JSON.stringify({ ok: true, outPath, durationSec: TOTAL, bytes: buf.length }));
