// Soundscape for "Firefly Bite" -> public/music/firefly-trilha.wav (all diegetic, no editor SFX). Recipe VIRAL_PLAYBOOK 10.15:
// every sound belongs to something on screen, continuous ambience almost inaudible, tick only while the analog clock is featured,
// total silence before the CTA.
// usage: node scripts/mix-firefly.mjs <numbers printed by build-firefly.mjs as mixArgs>
import fs from "node:fs";
import { cartoonSfx } from "./cartoon-sfx.mjs";

const KEYS = ["total", "lion", "mos", "uncle", "park", "bite", "eyes", "conev", "conevAt", "coner", "conerAt", "ball", "vcross", "black", "panic", "turnAt", "run", "avis", "stop", "hide", "rider", "stand", "shine", "brake", "brakeAt", "room", "window", "eye", "cta"];
const vals = process.argv.slice(2).map(Number);
if (vals.length !== KEYS.length || vals.some((x) => !Number.isFinite(x))) throw new Error(`expected ${KEYS.length} numbers (${KEYS.join(" ")})`);
const T = Object.fromEntries(KEYS.map((k, i) => [k, vals[i]]));
for (let i = 2; i < KEYS.length; i++) if (T[KEYS[i]] < T[KEYS[i - 1]] - 0.01) throw new Error(`times out of order at ${KEYS[i]}`);
if (T.total < 30 || T.cta >= T.total) throw new Error("total/cta look wrong - refusing to overwrite the track");

const SR = 44100;
const N = Math.ceil(T.total * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
let seed = 9191;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const add = (i, l, r = l) => {
  if (i >= 0 && i < N) {
    L[i] += l;
    R[i] += r;
  }
};
const pan = (p) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)];
const fx = cartoonSfx({ SR, add, pan });
function noiseBurst(t0, dur, amp, lp = 0.3, decay = 20, p = 0) {
  const [gl, gr] = pan(p);
  let y = 0;
  for (let k = 0; k < dur * SR; k++) {
    y += lp * (rnd() - y);
    const env = Math.exp((-k / SR) * decay);
    add(Math.floor(t0 * SR) + k, y * env * amp * gl, y * env * amp * gr);
  }
}
function tone(t0, dur, f0, f1, amp, attack = 0.01, decay = 3, p = 0) {
  const [gl, gr] = pan(p);
  let ph = 0;
  for (let k = 0; k < dur * SR; k++) {
    const t = k / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t * 4);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, t / attack) * Math.exp(-t * decay);
    const v = Math.sin(ph) * env * amp;
    add(Math.floor(t0 * SR) + k, v * gl, v * gr);
  }
}
function bed(t0, t1, amp, hi, lo) {
  let a = 0;
  let b = 0;
  for (let k = 0; k < (t1 - t0) * SR; k++) {
    const n = rnd();
    a += hi * (n - a);
    b += lo * (n - b);
    const t = k / SR;
    const edge = Math.min(1, t / 0.15, (t1 - t0 - t) / 0.15);
    add(Math.floor(t0 * SR) + k, (a - b) * amp * edge);
  }
}
/** steady sine with a soft envelope (hums, buzzes) */
function hum(t0, t1, f, amp, wob = 0, p = 0, harm = [1]) {
  const [gl, gr] = pan(p);
  let ph = 0;
  for (let k = 0; k < (t1 - t0) * SR; k++) {
    const t = k / SR;
    ph += (2 * Math.PI * f * (1 + wob * Math.sin(t * 2 * Math.PI * 6))) / SR;
    let s = 0;
    for (let h = 0; h < harm.length; h++) s += harm[h] * Math.sin(ph * (h + 1));
    const edge = Math.min(1, t / 0.08, (t1 - t0 - t) / 0.08);
    add(Math.floor(t0 * SR) + k, s * amp * edge * gl, s * amp * edge * gr);
  }
}
const step = (t, amp = 0.06, p = 0) => {
  tone(t, 0.12, 120, 60, amp, 0.002, 28, p);
  noiseBurst(t, 0.05, amp * 0.6, 0.35, 55, p);
};
const shimmer = (t, amp = 0.05) => [1568, 2093, 2637, 3136].forEach((f, i) => tone(t + i * 0.05, 0.9, f, f, amp / (i + 1), 0.01, 3.2, i % 2 ? 0.4 : -0.4));
const pad = (t0, dur, freqs, amp) => freqs.forEach((f, i) => tone(t0, dur, f, f, amp / freqs.length, 1.0, 0.25, i % 2 ? 0.3 : -0.3));
const tic = (t, amp = 0.05) => {
  tone(t, 0.03, 2600, 2500, amp, 0.0008, 120);
  noiseBurst(t, 0.015, amp * 0.6, 0.8, 200);
};

// ---- lore street (day): almost-inaudible street air
bed(0, T.park - 0.2, 0.02, 0.05, 0.01);
// the car over his head: low metal creak twice
for (const k of [0.6, 2.4]) tone(k, 0.6, 95, 80, 0.035, 0.05, 3);
tone(T.lion + 0.5, 0.7, 90, 78, 0.04, 0.05, 3);
// mosquito buzz while it's on screen
hum(T.mos + 0.1, T.uncle - 0.1, 620, 0.012, 0.04, 0.2, [1, 0.5, 0.3]);
// the uncle's cat: a purr
hum(T.uncle + 0.2, T.park - 0.4, 26, 0.03, 0.2, -0.2, [1, 0.6, 0.4]);
// ---- park at dusk: crickets, very soft
for (let t = T.park; t < T.eyes - 0.2; t += 0.38) tone(t, 0.05, 4300, 4300, 0.006, 0.002, 60, 0.5);
// the bite: tiny wing buzz arriving, then a sharp pinch
hum(T.bite - 1.0, T.bite - 0.05, 230, 0.008, 0.1, -0.2, [1, 0.4]);
tone(T.bite, 0.09, 1800, 900, 0.06, 0.001, 40);
// ---- the power wakes up: shimmer on his eyes
shimmer(T.eyes + 0.4, 0.04);
// visions start with the same soft shimmer (the blue tint is on screen)
for (const t of [T.conev, T.vcross, T.avis, T.rider, T.window]) shimmer(t + 0.05, 0.03);
// sidewalk (day): air
bed(T.eyes, T.vcross, 0.02, 0.05, 0.01);
// vision: the scoop splats on the ground
fx.plop(T.conevAt + 0.38, 0.2);
noiseBurst(T.conevAt + 0.38, 0.12, 0.08, 0.4, 30);
// reality: the scoop lands back on the cone
fx.plop(T.conerAt + 0.22, 0.14);
// the ball: kick, whoosh past his head, bonk on the bin
tone(T.ball - 0.05, 0.12, 140, 70, 0.08, 0.002, 26);
noiseBurst(T.ball + 0.35, 0.3, 0.04, 0.2, 8);
fx.bonk(T.ball + 1.0, 0.25);
// ---- night: city hum, almost inaudible; the scooter's electric whine only when it's on screen
bed(T.vcross, T.run, 0.025, 0.04, 0.01);
{
  // whine rising as it comes closer, then the vision cuts to black: silence
  const [gl, gr] = pan(-0.4);
  let ph = 0;
  for (let k = 0; k < (T.black - T.vcross - 0.3) * SR; k++) {
    const t = k / SR;
    const u = t / (T.black - T.vcross - 0.3);
    ph += (2 * Math.PI * (700 + 260 * u)) / SR;
    const s = (Math.sin(ph) + 0.3 * Math.sin(ph * 2)) * 0.012 * (0.2 + u * u * 1.4);
    add(Math.floor((T.vcross + 0.3) * SR) + k, s * gl, s * gr);
  }
}
// countdown: a soft tick each time the number on screen drops (10 at panic -> 1 at "shine")
for (let n = 9; n >= 1; n--) {
  const t = T.panic + ((10 - n) / 9) * (T.shine - T.panic);
  if ((t > T.avis && t < T.stop) || (t > T.rider && t < T.stand)) continue; // no counter on screen in the visions
  tic(t, 0.035);
}
// panic: heavy breathing
for (let t = T.panic + 0.1; t < T.turnAt; t += 0.55) noiseBurst(t, 0.3, 0.035, 0.12, 6);
// he runs off: sneaker steps on the sidewalk
for (let t = T.turnAt + 0.38; t < T.run; t += 0.16) step(t, 0.05, -0.2);
// ---- alley: running steps, the cat yowl, the puddle splash
bed(T.run, T.hide, 0.02, 0.04, 0.01);
for (let t = T.run + 0.05; t < T.avis; t += 0.15) step(t, 0.06);
fx.boing(T.run + 0.75, 0.05, 520, 0.35, -0.4);
noiseBurst(T.run + 1.55, 0.35, 0.07, 0.35, 10);
// vision in the alley: the whine comes toward him
hum(T.avis + 0.2, T.stop - 0.05, 820, 0.014, 0.01, 0, [1, 0.3]);
for (let t = T.avis + 0.05; t < T.stop - 0.1; t += 0.2) step(t, 0.035);
// he skids
fx.skid(T.stop + 0.02, 0.06);
// hiding: panting, slowing down
for (let t = T.hide + 0.1, g = 0.45; t < T.rider - 0.2; t += g, g += 0.05) noiseBurst(t, 0.28, 0.03, 0.12, 6);
// the rider vision: whine passing slowly
hum(T.rider + 1.6, T.stand - 0.1, 760, 0.012, 0.01, 0.3, [1, 0.3]);
// he walks onto the crossing
for (let t = T.stand + 0.3; t < T.shine - 0.3; t += 0.42) step(t, 0.045);
// they shine: a warm rising chord with the glow (the only "music")
pad(T.shine - 0.15, 2.6, [392.0, 493.9, 587.3, 784.0], 0.16);
shimmer(T.shine, 0.05);
// the brake: whine, squeal, scrape, then silence
hum(T.brake, T.brakeAt + 0.1, 900, 0.016, 0.01, -0.3, [1, 0.3]);
{
  const [gl, gr] = pan(-0.2);
  let ph = 0;
  for (let k = 0; k < 0.85 * SR; k++) {
    const t = k / SR;
    ph += (2 * Math.PI * (2300 - 600 * (t / 0.85) + 90 * Math.sin(t * 2 * Math.PI * 40))) / SR;
    const s = (Math.sin(ph) + 0.4 * Math.sin(ph * 1.5)) * 0.05 * (1 - t / 0.85);
    add(Math.floor(T.brakeAt * SR) + k, s * gl, s * gr);
  }
}
noiseBurst(T.brakeAt, 0.8, 0.06, 0.5, 4, -0.2);
// the phone drops on the asphalt
fx.plop(T.brakeAt + 0.95, 0.1);
noiseBurst(T.brakeAt + 0.95, 0.06, 0.08, 0.7, 60);
// ---- bedroom: clock tick only while the clock is the shot (ff-room opens on it)
for (let t = T.room + 0.05; t < T.room + 1.6; t += 1.0) tic(t, 0.045);
bed(T.room, T.window, 0.012, 0.04, 0.01);
// the eye opens: a low drone, growing
{
  let ph = 0;
  for (let k = 0; k < (T.cta - 1.3 - T.eye) * SR; k++) {
    const t = k / SR;
    ph += (2 * Math.PI * 55) / SR;
    const s = (Math.sin(ph) + 0.5 * Math.sin(ph * 2.01)) * 0.05 * Math.min(1, t / 0.8);
    add(Math.floor(T.eye * SR) + k, s, s);
  }
}
// ---- total silence ~1.3 s before the CTA, then a low soft chord under the question
for (let i = Math.floor((T.cta - 1.3) * SR); i < Math.min(N, Math.floor(T.cta * SR)); i++) {
  L[i] = 0;
  R[i] = 0;
}
pad(T.cta, T.total - T.cta, [110.0, 164.8, 220.0], 0.1);

// ---- write (fixed gain)
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 1.3;
const out = Buffer.alloc(44 + N * 4);
out.write("RIFF", 0);
out.writeUInt32LE(36 + N * 4, 4);
out.write("WAVE", 8);
out.write("fmt ", 12);
out.writeUInt32LE(16, 16);
out.writeUInt16LE(1, 20);
out.writeUInt16LE(2, 22);
out.writeUInt32LE(SR, 24);
out.writeUInt32LE(SR * 4, 28);
out.writeUInt16LE(4, 32);
out.writeUInt16LE(16, 34);
out.write("data", 36);
out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4);
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4);
}
fs.writeFileSync("public/music/firefly-trilha.wav", out);
console.log(`firefly-trilha.wav: ${T.total}s, peak ${peak.toFixed(3)}`);
