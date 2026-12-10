// Synthesizes a bespoke Roblox horror soundtrack + diegetic SFX for "The Lurker"
// (public/music/lurker-trilha.wav):
//  - Ominous night drone + 60Hz buzzing streetlamp hum
//  - Sudden dead-stop footstep tension + phone camera shutter/jump-scare sting
//  - Rapid panic sprint footsteps + heavy wooden door slam & metallic deadbolt lock
//  - Paper slide friction under door + eerie glass resonance on whisper
//  - Rising psychological dissonance on top-hat reveal + slow creaking kitchen door
//  - 2.0s HARD DEAD SILENCE (SIL -> CTA) -> massive sub-bass horror boom on CTA!
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2).map(Number);
const [
  TOTAL = 52.0,
  T_BLINK = 12.2,
  T_JUMPED = 12.8,
  T_SPRINT = 14.5,
  T_LOCKED = 17.8,
  T_SLID = 19.3,
  T_WHISPER = 25.0,
  T_HATLIFT = 29.8,
  T_KITCHEN = 43.2,
  SIL = 46.2,
  CTA = 48.2,
] = args;

const SR = 44100;
const N = Math.ceil(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

function add(i, vl, vr) {
  if (i >= 0 && i < N) {
    L[i] += vl;
    R[i] += vr;
  }
}

function addSubBoom(tStart, f0 = 92, f1 = 28, dur = 1.6, amp = 0.58) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.floor(dur * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t * 4.5);
    const env = Math.min(1, t / 0.012) * Math.exp(-t * 2.4);
    const v = Math.sin(2 * Math.PI * f * t) * env * amp;
    add(i0 + k, v, v);
  }
}

function addStep(tStart, amp = 0.2) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.floor(0.11 * SR);
  let seed = Math.floor(tStart * 7919) + 31;
  for (let k = 0; k < len; k++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = (seed / 0xffffffff) * 2 - 1;
    const t = k / SR;
    const thud = Math.sin(2 * Math.PI * (140 * Math.exp(-t * 22) + 55) * t) * Math.exp(-t * 28);
    const v = (thud + n * Math.exp(-t * 60) * 0.25) * amp;
    add(i0 + k, v, v);
  }
}

// 1. Ominous dark ambient horror drone + subtle dissonant high tension harmonic (0 -> SIL)
for (let i = 0; i < N; i++) {
  const t = i / SR;
  if (t > SIL + 0.08) continue;
  const fadeIn = Math.min(1, t / 1.0);
  const rampTension = Math.min(1, t / T_KITCHEN);
  const d1 = Math.sin(2 * Math.PI * 55 * t) * 0.095; // A1 sub
  const d2 = Math.sin(2 * Math.PI * 58.27 * t) * 0.055 * (0.4 + rampTension * 0.6); // Bb1 eerie tritone/minor2nd rub
  const d3 = Math.sin(2 * Math.PI * 110.4 * t) * 0.04;
  // Subtle eerie horror string shimmer rising from T_HATLIFT -> T_KITCHEN
  const hi =
    t > T_HATLIFT
      ? Math.sin(2 * Math.PI * (440 + (t - T_HATLIFT) * 6) * t) *
        0.032 *
        Math.min(1, (t - T_HATLIFT) / 2.5)
      : 0;
  // Distant electric streetlamp 120Hz hum before entering house
  const hum = t < T_LOCKED ? Math.sin(2 * Math.PI * 120 * t) * 0.015 : 0;
  const vL = (d1 + d2 + d3 + hi + hum) * fadeIn;
  const vR = (d1 - d2 * 0.8 + d3 * 0.9 - hi * 0.7 + hum) * fadeIn;
  L[i] += vL;
  R[i] += vR;
}

// 2. Slow ominous footsteps stopping suddenly before phone cam
for (let t = 2.4; t < 8.0; t += 0.72) addStep(t, 0.14);

// 3. Phone blink + JUMPSCARE STING when Lurker teleports 30 feet closer!
addSubBoom(T_JUMPED, 125, 34, 1.2, 0.42);
{
  // Metallic horror screech/riser sting
  const i0 = Math.floor((T_BLINK + 0.1) * SR);
  const len = Math.floor(0.85 * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.04) * Math.exp(-t * 3.8);
    const v =
      (Math.sin(2 * Math.PI * (780 + t * 140) * t) * 0.09 +
        Math.sin(2 * Math.PI * (830 - t * 60) * t) * 0.07) *
      env;
    add(i0 + k, v, -v);
  }
}

// 4. Rapid sprint footsteps -> heavy front door slam + metallic lock click!
for (let t = T_SPRINT; t < T_LOCKED - 0.35; t += 0.2) addStep(t, 0.22);
addSubBoom(T_LOCKED - 0.22, 160, 42, 0.45, 0.48); // door slam!
{
  // Crisp metallic deadbolt click
  const i0 = Math.floor(T_LOCKED * SR);
  const len = Math.floor(0.08 * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const v = Math.sin(2 * Math.PI * 2200 * t) * Math.exp(-t * 65) * 0.28;
    add(i0 + k, v, v);
  }
}

// 5. Paper sliding under door friction whisper
{
  const i0 = Math.floor(T_SLID * SR);
  const len = Math.floor(0.55 * SR);
  let seed = 4242;
  let hp = 0;
  let prev = 0;
  for (let k = 0; k < len; k++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = (seed / 0xffffffff) * 2 - 1;
    hp = 0.85 * (hp + n - prev);
    prev = n;
    const t = k / SR;
    const env = Math.sin((Math.PI * t) / 0.55);
    add(i0 + k, hp * 0.14 * env, hp * 0.12 * env);
  }
}

// 6. Heartbeat pulse accelerating from Lurker whisper through Hat Lift twist -> Kitchen!
for (let t = T_WHISPER; t < SIL - 0.5; ) {
  const progress = Math.max(0, Math.min(1, (t - T_WHISPER) / (SIL - T_WHISPER)));
  addSubBoom(t, 72, 34, 0.24, 0.2 + progress * 0.16);
  addSubBoom(t + 0.17, 64, 30, 0.2, 0.14 + progress * 0.1);
  t += 0.88 - progress * 0.34;
}

// 7. Eerie slow creaking wooden kitchen door!
{
  const i0 = Math.floor((T_KITCHEN + 0.15) * SR);
  const len = Math.floor(1.55 * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const f = 310 + Math.sin(t * 9.5) * 45 + t * 55;
    const grain = 0.5 + 0.5 * Math.sin(t * 72);
    const env = Math.min(1, t / 0.15) * Math.min(1, (1.55 - t) / 0.25);
    const v = Math.sin(2 * Math.PI * f * t) * grain * env * 0.14;
    add(i0 + k, v, v * 0.85);
  }
}

// 8. HARD 2.0s DEAD SILENCE GATE (SIL -> CTA) — pure terror stillness!
for (let i = Math.floor(SIL * SR); i < Math.floor(CTA * SR) && i < N; i++) {
  const t = i / SR - SIL;
  const g = t < 0.03 ? 1 - t / 0.03 : 0;
  L[i] *= g;
  R[i] *= g;
}

// 9. MASSIVE SUB-BASS HORROR BOOM ON CTA!
addSubBoom(CTA, 108, 26, 2.6, 0.72);

// Soft limiter + stereo 16-bit WAV export
let peak = 0.001;
for (let i = 0; i < N; i++) {
  const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
  if (a > peak) peak = a;
}
const gain = Math.min(1.0, 0.88 / peak);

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
  const sl = Math.max(-1, Math.min(1, L[i] * gain));
  const sr = Math.max(-1, Math.min(1, R[i] * gain));
  buf.writeInt16LE(Math.round(sl * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(sr * 32767), 44 + i * 4 + 2);
}

const outPath = "public/music/lurker-trilha.wav";
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, buf);
console.log(JSON.stringify({ ok: true, outPath, durationSec: TOTAL, sizeMB: +(buf.length / 1048576).toFixed(2) }));
