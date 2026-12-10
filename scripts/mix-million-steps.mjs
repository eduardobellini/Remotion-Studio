// Synthesizes a bespoke emotional twilight soundtrack + diegetic Roblox step SFX
// for "One Million Steps" (public/music/million-steps-trilha.wav).
// Features:
//  - Warm melancholic piano/music-box arpeggio (Dm -> Bb -> F -> C) + gentle string pad
//  - Crisp plastic step ticks during the running flashback
//  - Icy crystalline freeze chime when Grandma hits 0 and turns to stone
//  - Soft rain ambience during Grandma's rainy search flashback
//  - Three resonant heart-beating footsteps (3 -> 2 -> 1 -> 0) + warm golden bell on hug
//  - 1.65s dramatic quiet breath -> warm resolving piano chord on CTA!
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2).map(Number);
const [
  TOTAL = 52.8,
  T_RUN = 11.4,
  T_ACROSS = 14.3,
  T_G_ONE = 25.5,
  T_G_ZERO = 26.0,
  T_FOOTPRINTS = 33.4,
  T_RAIN_START = 35.9,
  T_CHEST = 40.9,
  T_L_THREE = 44.5,
  T_L_TWO = 45.0,
  T_L_ONE = 45.3,
  T_L_ZERO = 45.7,
  SIL = 46.8,
  CTA = 48.5,
] = args;

const SR = 44100;
const N = Math.ceil(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

function addSample(i, vl, vr) {
  if (i >= 0 && i < N) {
    L[i] += vl;
    R[i] += vr;
  }
}

// Soft bell-piano note generator
function addPianoNote(tStart, freq, dur, amp, pan = 0) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.floor(dur * SR);
  const gL = Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const attack = Math.min(1, t / 0.014);
    const env = attack * Math.exp(-t * (2.6 / Math.max(0.6, dur * 0.45)));
    const sig =
      (Math.sin(2 * Math.PI * freq * t) * 0.72 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.2 * Math.exp(-t * 2.5) +
        Math.sin(2 * Math.PI * freq * 3 * t) * 0.06 * Math.exp(-t * 4.5)) *
      env *
      amp;
    addSample(i0 + k, sig * gL, sig * gR);
  }
}

// Soft Roblox footstep thud + click
function addFootstep(tStart, amp = 0.24, warm = false) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.floor(0.16 * SR);
  let seed = Math.floor(tStart * 9973) + 17;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const f = warm ? 110 * Math.exp(-t * 14) + 52 : 165 * Math.exp(-t * 26) + 70;
    const thud = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (warm ? 16 : 28));
    const click = rand() * Math.exp(-t * 75) * 0.25;
    const v = (thud + click) * amp;
    addSample(i0 + k, v, v);
  }
}

// Icy crystal freeze shimmer (Grandma hits 0!)
function addFreezeChime(tStart, amp = 0.28) {
  const freqs = [1174.66, 1760, 2349.32, 3135.96]; // D6 A6 D7 G7 crystalline shimmer
  freqs.forEach((f, idx) => {
    addPianoNote(tStart + idx * 0.035, f, 2.2, amp * (0.55 - idx * 0.1), (idx - 1.5) * 0.25);
  });
  // Soft low sub thump underneath
  const i0 = Math.floor(tStart * SR);
  const len = Math.floor(0.9 * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.02) * Math.exp(-t * 4.2);
    const v = Math.sin(2 * Math.PI * (73.42 * Math.exp(-t * 0.5)) * t) * env * amp * 0.9;
    addSample(i0 + k, v, v);
  }
}

// 1. Warm emotional twilight chord progression & piano arpeggio (0s -> SIL)
const chords = [
  [146.83, 220.0, 261.63, 349.23], // Dm7 (D3 A3 C4 F4)
  [116.54, 174.61, 233.08, 293.66], // Bbmaj7 (Bb2 F3 Bb3 D4)
  [174.61, 220.0, 261.63, 329.63], // Fmaj7 (F3 A3 C4 E4)
  [130.81, 196.0, 246.94, 293.66], // Cadd9 (C3 G3 B3 D4)
];
const BAR = 3.2; // gentle 75 BPM half-bar feel

// Continuous warm soft pad with smooth fade into silence at SIL
for (let i = 0; i < N; i++) {
  const t = i / SR;
  if (t > SIL + 0.15) continue;
  const barIdx = Math.floor(t / BAR) % chords.length;
  const ch = chords[barIdx];
  const fadeIn = Math.min(1, t / 1.4);
  const fadeOut = t > SIL - 1.0 ? Math.max(0, (SIL - t) / 1.0) : 1;
  const swell = t > T_FOOTPRINTS && t < SIL - 0.6 ? 1.38 : 1.0;
  let sL = 0;
  let sR = 0;
  for (let j = 0; j < ch.length; j++) {
    const f = ch[j];
    const det = 1 + (j % 2 === 0 ? 0.0018 : -0.0018);
    sL += Math.sin(2 * Math.PI * f * t) * 0.032;
    sR += Math.sin(2 * Math.PI * f * det * t) * 0.032;
  }
  const env = fadeIn * fadeOut * swell;
  L[i] += sL * env;
  R[i] += sR * env;
}

// Gentle piano arpeggios every 0.8s up to SIL - 0.8
let stepIdx = 0;
for (let t = 0.25; t < SIL - 0.7; t += 0.8) {
  const barIdx = Math.floor(t / BAR) % chords.length;
  const ch = chords[barIdx];
  const note = ch[stepIdx % ch.length] * (stepIdx % 4 === 3 ? 2 : 1);
  const amp = t > T_FOOTPRINTS ? 0.13 : 0.09;
  addPianoNote(t, note, 1.9, amp, ((stepIdx % 5) - 2) * 0.18);
  // Extra warm octave shimmer on the emotional twist!
  if (t > T_FOOTPRINTS && stepIdx % 2 === 0) {
    addPianoNote(t + 0.02, ch[3] * 2, 2.2, 0.055, -0.2);
  }
  stepIdx++;
}

// 2. Rapid running footsteps during Leo's flashback (T_RUN -> T_ACROSS)
for (let t = T_RUN + 0.15; t < T_ACROSS - 0.2; t += 0.24) {
  addFootstep(t, 0.16, false);
}

// 3. Grandma's 2 steps + crystalline FREEZE chime!
addFootstep(T_G_ONE, 0.22, true);
addFootstep(T_G_ZERO, 0.24, true);
addFreezeChime(T_G_ZERO + 0.08, 0.26);

// 4. Shimmering golden discovery chord on "glowing footprints"
addPianoNote(T_FOOTPRINTS + 0.05, 587.33, 2.8, 0.15, -0.2); // D5
addPianoNote(T_FOOTPRINTS + 0.2, 880.0, 2.8, 0.13, 0.2); // A5
addPianoNote(T_FOOTPRINTS + 0.35, 1046.5, 3.0, 0.11, 0); // C6

// 5. Soft filtered rain texture during Grandma's rainy search flashback
{
  const iStart = Math.floor(T_RAIN_START * SR);
  const iEnd = Math.floor(T_CHEST * SR);
  let seed = 1337;
  let lp = 0;
  for (let i = iStart; i < iEnd && i < N; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = (seed / 0xffffffff) * 2 - 1;
    lp = lp * 0.88 + n * 0.12;
    const t = (i - iStart) / SR;
    const dur = (iEnd - iStart) / SR;
    const env = Math.min(1, t / 0.4) * Math.min(1, (dur - t) / 0.5);
    const v = lp * 0.095 * env;
    L[i] += v;
    R[i] += v * 0.92;
  }
}

// 6. Leo's final 3 deliberate steps (3 -> 2 -> 1 -> 0) + warm golden embrace bell!
addFootstep(T_L_THREE, 0.26, true);
addFootstep(T_L_TWO, 0.28, true);
addFootstep(T_L_ONE, 0.3, true);
addPianoNote(T_L_ZERO, 349.23, 2.2, 0.16, -0.15); // F4
addPianoNote(T_L_ZERO + 0.06, 523.25, 2.4, 0.14, 0.15); // C5
addPianoNote(T_L_ZERO + 0.12, 659.25, 2.5, 0.11, 0); // E5

// 7. Hard quiet breath gate (SIL -> CTA) for emotional weight!
for (let i = Math.floor(SIL * SR); i < Math.floor(CTA * SR) && i < N; i++) {
  const t = i / SR - SIL;
  const gate = Math.exp(-t * 14); // drops smoothly to pure stillness in ~0.2s
  L[i] *= gate;
  R[i] *= gate;
}

// 8. Warm resolving Fmaj9 piano chord blooming gently under CTA!
addPianoNote(CTA, 174.61, 3.8, 0.2, 0); // F3
addPianoNote(CTA + 0.04, 261.63, 3.8, 0.16, -0.2); // C4
addPianoNote(CTA + 0.08, 329.63, 3.8, 0.14, 0.2); // E4
addPianoNote(CTA + 0.12, 392.0, 3.8, 0.12, -0.1); // G4
addPianoNote(CTA + 0.16, 440.0, 3.8, 0.11, 0.1); // A4

// Soft limiter + stereo 16-bit WAV export
let peak = 0.001;
for (let i = 0; i < N; i++) {
  const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
  if (a > peak) peak = a;
}
const gain = Math.min(1.0, 0.86 / peak);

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

const outPath = "public/music/million-steps-trilha.wav";
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, buf);
console.log(JSON.stringify({ ok: true, outPath, durationSec: TOTAL, sizeMB: +(buf.length / 1048576).toFixed(2) }));
