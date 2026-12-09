// Cinematic procedural soundscape mixer for "O Botão B2" (public/music/elevador-b2-trilha.wav).
// Includes argument validation (playbook 10.11):
// - elevator hum + button clicks + blue light electrical flicker
// - metallic cable drop + 5 floor chimes (7, 4, 1, B1, B2)
// - pneumatic steel door open + tense B2 drone + accelerating heartbeat on bare-hand reveal
// - rapid close-door clicks + door slam + hurried carpet footsteps to 704
// - absolute silence gate before final sub-boom on CTA!
// usage: node scripts/mix-elevador-b2.mjs <total> <press7> <blueFlip> <drop> <doorOpen> <reveal> <mash> <warm> <run> <doorVoice> <sil> <cta>
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2).map(Number);
if (args.length < 12 || args.some((n) => !Number.isFinite(n))) {
  throw new Error("Invalid args: expected 12 numeric timestamps printed by build-elevador-b2.mjs");
}
const [TOTAL, PRESS7, BLUE, DROP, OPEN, REVEAL, MASH, WARM, RUN, VOICE2, SIL, CTA] = args;
if (!(TOTAL > 10) || !(CTA > SIL) || !(SIL > VOICE2)) {
  throw new Error(`Sanity check failed on timestamps: TOTAL=${TOTAL}, VOICE2=${VOICE2}, SIL=${SIL}, CTA=${CTA}`);
}

const SR = 44100;
const N = Math.round(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 42;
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

// Hard silence gate between SIL and CTA for maximum dread
const gate = (t) => (t < SIL - 0.14 ? 1 : t < SIL ? (SIL - t) / 0.14 : t < CTA ? 0 : 1);

const put = (i, s, pan = 0.5) => {
  if (i < 0 || i >= N) return;
  const g = gate(i / SR);
  L[i] += s * (1 - pan) * 1.25 * g;
  R[i] += s * pan * 1.25 * g;
};

const addClick = (atSec, amp = 0.25, freq = 1400, pan = 0.65) => {
  const s0 = Math.round(atSec * SR);
  for (let j = 0; j < 0.045 * SR; j++) {
    const t = j / SR;
    const s = (Math.sin(2 * Math.PI * freq * t) * 0.6 + (rnd() * 2 - 1) * 0.4) * Math.exp(-t * 110);
    put(s0 + j, s * amp, pan);
  }
};

const addChime = (atSec, freq = 880, amp = 0.14, pan = 0.5) => {
  const s0 = Math.round(atSec * SR);
  for (let j = 0; j < 0.55 * SR; j++) {
    const t = j / SR;
    const s =
      (Math.sin(2 * Math.PI * freq * t) * 0.7 + Math.sin(2 * Math.PI * freq * 2.01 * t) * 0.22) *
      Math.min(1, t * 80) *
      Math.exp(-t * 5.2);
    put(s0 + j, s * amp, pan);
  }
};

// 1. Atmospheric suspense drone (gentle at start, tense in B2, pulls back briefly before reveal, rises on escape)
const droneEnv = [
  [0, 0],
  [1.0, 0.45],
  [BLUE - 0.1, 0.5],
  [BLUE + 0.3, 0.85],
  [OPEN, 0.95],
  [REVEAL - 0.7, 0.2],
  [REVEAL + 0.1, 0.15],
  [REVEAL + 0.5, 1.15],
  [WARM, 0.55],
  [VOICE2 - 0.2, 0.25],
  [VOICE2 + 0.2, 0.9],
  [SIL, 0.7],
];

for (let i = 0; i < N; i++) {
  const t = i / SR;
  if (t > SIL) break;
  const g = env(t, droneEnv);
  if (g <= 0.001) continue;
  const breath = 0.78 + 0.22 * Math.sin(t * 0.85);
  const sub =
    Math.sin(2 * Math.PI * 52 * t) * 0.52 +
    Math.sin(2 * Math.PI * 78 * t + Math.sin(t * 0.35)) * 0.3 +
    Math.sin(2 * Math.PI * 156 * t) * 0.12;
  // Unsettling minor-second dissonance during B2 scenes
  const b2Tension =
    t > BLUE && t < WARM
      ? Math.sin(2 * Math.PI * 110 * t) * 0.14 + Math.sin(2 * Math.PI * 116.54 * t) * 0.14
      : 0;
  put(i, (sub + b2Tension) * 0.085 * g * breath, 0.5 + Math.sin(t * 0.3) * 0.12);
}

// 2. Elevator press-7 button click
addClick(PRESS7, 0.28, 1500, 0.65);

// 3. Blue light electrical flicker + switch to B2
{
  const s0 = Math.round((BLUE - 0.15) * SR);
  for (let j = 0; j < 0.75 * SR; j++) {
    const t = j / SR;
    const flick = Math.sin(t * 75) > 0 ? 1 : 0.15;
    const buzz = (Math.sign(Math.sin(2 * Math.PI * 120 * t)) * 0.35 + Math.sin(2 * Math.PI * 60 * t) * 0.5) * flick;
    const dropSub = Math.sin(2 * Math.PI * (95 - t * 55) * t) * Math.exp(-t * 4.5) * 0.45;
    put(s0 + j, (buzz * 0.06 + dropSub * 0.28) * Math.exp(-t * 1.4), 0.5);
  }
}

// 4. Elevator cable rumble + drop + 5 floor chimes (7, 4, 1, B1, B2)
{
  const s0 = Math.round(DROP * SR);
  const dur = Math.max(2.5, OPEN - DROP);
  let lp = 0;
  for (let j = 0; j < dur * SR; j++) {
    const t = j / SR;
    const n = rnd() * 2 - 1;
    lp += 0.035 * (n - lp);
    const e = Math.min(1, t / 0.3) * (t > dur - 0.4 ? Math.max(0, (dur - t) / 0.4) : 1);
    const rumble = (lp * 2.2 + Math.sin(2 * Math.PI * 42 * t) * 0.35) * e * 0.14;
    put(s0 + j, rumble, 0.5);
  }
  // Descending floor dings (B2 gets a lower eerie flat chime!)
  const span = Math.max(1.8, OPEN - DROP - 0.6);
  const freqs = [988, 932, 880, 830, 587];
  freqs.forEach((f, idx) => {
    addChime(DROP + 0.35 + (idx / 4.4) * span, f, idx === 4 ? 0.2 : 0.11, 0.5);
  });
}

// 5. Steel doors sliding open at B2
{
  const s0 = Math.round(OPEN * SR);
  let lp = 0;
  for (let j = 0; j < 0.95 * SR; j++) {
    const t = j / SR;
    const n = rnd() * 2 - 1;
    lp += 0.14 * (n - lp);
    const e = Math.sin((Math.PI * t) / 0.95);
    const rail = Math.sin(2 * Math.PI * (240 + t * 80) * t) * 0.03;
    put(s0 + j, (lp * 0.11 + rail) * e, 0.5);
  }
}

// 6. Heartbeat accelerating from bare-hand reveal through mashing Close Door
{
  let cur = REVEAL + 0.15;
  let step = 0.62;
  while (cur < WARM - 0.2) {
    const s0 = Math.round(cur * SR);
    for (let beat = 0; beat < 2; beat++) {
      const off = Math.round(beat * 0.15 * SR);
      for (let j = 0; j < 0.14 * SR; j++) {
        const t = j / SR;
        const thump = Math.sin(2 * Math.PI * (54 - t * 22) * t) * Math.exp(-t * 22);
        put(s0 + off + j, thump * (beat === 0 ? 0.26 : 0.18), 0.5);
      }
    }
    cur += step;
    step = Math.max(0.32, step * 0.9);
  }
}

// 7. Rapid Close-Door button clicks + heavy steel slam
for (let k = 0; k < 4; k++) {
  addClick(MASH + k * 0.16, 0.26, 1550 + k * 80, 0.65);
}
{
  const s0 = Math.round((MASH + 0.65) * SR);
  for (let j = 0; j < 0.45 * SR; j++) {
    const t = j / SR;
    const slam = (Math.sin(2 * Math.PI * 62 * t) * 0.6 + (rnd() * 2 - 1) * 0.35) * Math.exp(-t * 14);
    put(s0 + j, slam * 0.38, 0.5);
  }
}

// 8. Hurried carpet footsteps running to Apartment 704
{
  let cur = RUN;
  let foot = 0;
  while (cur < VOICE2 - 0.35) {
    const s0 = Math.round(cur * SR);
    for (let j = 0; j < 0.09 * SR; j++) {
      const t = j / SR;
      const thud = (Math.sin(2 * Math.PI * 105 * t) * 0.5 + (rnd() * 2 - 1) * 0.5) * Math.exp(-t * 36);
      put(s0 + j, thud * 0.18, foot % 2 === 0 ? 0.38 : 0.62);
    }
    cur += 0.27;
    foot++;
  }
}

// 9. Deep cinematic sub-impact boom on CTA after total silence!
{
  const s0 = Math.round(CTA * SR);
  for (let j = 0; j < 2.2 * SR; j++) {
    const t = j / SR;
    const hit =
      (Math.sin(2 * Math.PI * (48 - t * 12) * t) * 0.75 +
        Math.sin(2 * Math.PI * 96 * t) * 0.25 +
        (rnd() * 2 - 1) * 0.18 * Math.exp(-t * 18)) *
      Math.min(1, t * 120) *
      Math.exp(-t * 1.8);
    put(s0 + j, hit * 0.48, 0.5);
  }
}

// Soft limiter + stereo 16-bit WAV output
const outPath = path.join("public", "music", "elevador-b2-trilha.wav");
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
