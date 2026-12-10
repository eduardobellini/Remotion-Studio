// Synthesizes a visceral 5-environment chase horror soundscape for "The Lurker V2"
// (public/music/lurker-v2-trilha.wav):
//  - Night street ambience + pulsing chase bassline kicking in the second he dives into the alley
//  - Rapid alley sprint footsteps + echoing pursuer steps behind him -> sudden dead drop on look-back
//  - Electric lamp explosion crack + HUGE ambush horror sting when Lurker cuts him off!
//  - Wet puddle splash sprints + rattling trembling metal key jingle + heavy deadbolt SLAM
//  - Accelerating heartbeat on twist + slow wooden kitchen door creak
//  - 2.0s HARD DEAD SILENCE (SIL -> CTA) -> massive sub-bass boom!
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2).map(Number);
const [
  TOTAL = 50.0,
  T_ALLEY = 8.0,
  T_CHASE = 10.5,
  T_LOOKBACK = 13.5,
  T_AMBUSH = 16.5,
  T_RUN = 20.0,
  T_KEY = 21.5,
  T_LOCK = 24.5,
  T_WHISPER = 29.0,
  T_HATLIFT = 32.0,
  T_KITCHEN = 42.5,
  SIL = 44.5,
  CTA = 46.5,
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

function addSubBoom(tStart, f0 = 96, f1 = 28, dur = 1.4, amp = 0.56) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.floor(dur * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t * 4.5);
    const env = Math.min(1, t / 0.01) * Math.exp(-t * 2.5);
    const v = Math.sin(2 * Math.PI * f * t) * env * amp;
    add(i0 + k, v, v);
  }
}

function addStep(tStart, amp = 0.22, wet = false, pan = 0) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.floor((wet ? 0.16 : 0.1) * SR);
  let seed = Math.floor(tStart * 8191) + 19;
  const gL = Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let k = 0; k < len; k++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = (seed / 0xffffffff) * 2 - 1;
    const t = k / SR;
    const thud = Math.sin(2 * Math.PI * (150 * Math.exp(-t * 24) + 58) * t) * Math.exp(-t * 28);
    const splash = wet ? n * Math.exp(-t * 24) * 0.48 : n * Math.exp(-t * 68) * 0.22;
    const v = (thud + splash) * amp;
    add(i0 + k, v * gL, v * gR);
  }
}

function addKeyClink(tStart, freq = 3600, amp = 0.16) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.floor(0.09 * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const v =
      (Math.sin(2 * Math.PI * freq * t) * 0.6 + Math.sin(2 * Math.PI * (freq * 1.47) * t) * 0.4) *
      Math.exp(-t * 55) *
      amp;
    add(i0 + k, v, v);
  }
}

// 1. Dark night ambient horror drone + rising chase synth pulse during alley/crosswalk run!
for (let i = 0; i < N; i++) {
  const t = i / SR;
  if (t > SIL + 0.08) continue;
  const fadeIn = Math.min(1, t / 0.8);
  const inChase = t >= T_ALLEY && t < T_LOCK ? 1 : 0;
  const chasePulse = inChase ? 0.55 + 0.45 * Math.sin(2 * Math.PI * 3.8 * t) : 0.35;
  const d1 = Math.sin(2 * Math.PI * 55 * t) * (0.085 + inChase * 0.05) * chasePulse;
  const d2 = Math.sin(2 * Math.PI * 58.27 * t) * 0.05;
  const hi =
    t > T_HATLIFT
      ? Math.sin(2 * Math.PI * (440 + (t - T_HATLIFT) * 7) * t) * 0.032 * Math.min(1, (t - T_HATLIFT) / 2.2)
      : 0;
  const hum = t < T_LOCK ? Math.sin(2 * Math.PI * 120 * t) * 0.014 : 0;
  L[i] += (d1 + d2 + hi + hum) * fadeIn;
  R[i] += (d1 - d2 * 0.8 - hi * 0.7 + hum) * fadeIn;
}

// 2. Tense walking steps on Main Street
for (let t = 1.0; t < T_ALLEY - 0.5; t += 0.62) addStep(t, 0.14, false, -0.15);

// 3. REAL ALLEY CHASE: Sam sprinting fast + heavier echoing footsteps right behind him!
for (let t = T_ALLEY; t < T_LOOKBACK - 0.25; t += 0.22) {
  addStep(t, 0.23, false, 0.15);
  if (t > T_CHASE) addStep(t + 0.11, 0.16, false, -0.25); // pursuer echo!
}

// 4. CORNER AMBUSH: Electric streetlamp SNAP-EXPLOSION + HUGE HORROR STING!
addSubBoom(T_AMBUSH + 0.12, 138, 30, 1.5, 0.54);
{
  const i0 = Math.floor((T_AMBUSH + 0.12) * SR);
  const len = Math.floor(0.75 * SR);
  let seed = 9191;
  for (let k = 0; k < len; k++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = (seed / 0xffffffff) * 2 - 1;
    const t = k / SR;
    const crack = n * Math.exp(-t * 32) * 0.42;
    const screech = (Math.sin(2 * Math.PI * (820 + t * 180) * t) + Math.sin(2 * Math.PI * 870 * t)) * Math.exp(-t * 3.8) * 0.09;
    add(i0 + k, crack + screech, crack - screech);
  }
}

// 5. WET PUDDLE SPRINT ("Run, run, run!")
for (let t = T_RUN; t < T_KEY - 0.15; t += 0.19) {
  addStep(t, 0.28, true, (Math.sin(t * 9) > 0 ? 0.2 : -0.2));
}

// 6. VIOLENTLY TREMBLING SILVER KEY JINGLES -> HEAVY DOOR SLAM + DEADBOLT LOCK!
for (let t = T_KEY + 0.1; t < T_LOCK - 0.25; t += 0.16) {
  addKeyClink(t, 3200 + ((Math.floor(t * 17) % 5) * 320), 0.18);
}
addSubBoom(T_LOCK - 0.18, 165, 42, 0.42, 0.48); // door slam!
addKeyClink(T_LOCK + 0.05, 1950, 0.34); // crisp deadbolt snap!
addKeyClink(T_LOCK + 0.24, 2150, 0.28);

// 7. Accelerating heartbeat from Whisper -> Hat Lift -> Kitchen!
for (let t = T_WHISPER; t < SIL - 0.45; ) {
  const prog = Math.max(0, Math.min(1, (t - T_WHISPER) / (SIL - T_WHISPER)));
  addSubBoom(t, 72, 34, 0.22, 0.22 + prog * 0.16);
  addSubBoom(t + 0.17, 64, 30, 0.18, 0.14 + prog * 0.1);
  t += 0.85 - prog * 0.32;
}

// 8. Slow wooden kitchen door creak!
{
  const i0 = Math.floor((T_KITCHEN + 0.1) * SR);
  const len = Math.floor(1.45 * SR);
  for (let k = 0; k < len; k++) {
    const t = k / SR;
    const f = 310 + Math.sin(t * 9.5) * 45 + t * 55;
    const grain = 0.5 + 0.5 * Math.sin(t * 72);
    const env = Math.min(1, t / 0.12) * Math.min(1, (1.45 - t) / 0.22);
    const v = Math.sin(2 * Math.PI * f * t) * grain * env * 0.16;
    add(i0 + k, v, v * 0.85);
  }
}

// 9. HARD 2.0s DEAD SILENCE (SIL -> CTA)!
for (let i = Math.floor(SIL * SR); i < Math.floor(CTA * SR) && i < N; i++) {
  const t = i / SR - SIL;
  const g = t < 0.03 ? 1 - t / 0.03 : 0;
  L[i] *= g;
  R[i] *= g;
}

// 10. MASSIVE SUB-BASS HORROR BOOM ON CTA!
addSubBoom(CTA, 108, 26, 2.6, 0.72);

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

const outPath = "public/music/lurker-v2-trilha.wav";
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, buf);
console.log(JSON.stringify({ ok: true, outPath, durationSec: TOTAL, sizeMB: +(buf.length / 1048576).toFixed(2) }));
