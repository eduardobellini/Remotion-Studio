// Soundscape for "One Million Steps" -> public/music/million-trilha.wav (all diegetic, no editor SFX). Recipe VIRAL_PLAYBOOK 10.15:
// every sound belongs to something on screen, continuous ambience almost inaudible, total silence on the freeze.
// usage: node scripts/mix-million.mjs <13 numbers printed by build-million.mjs as mixArgs>
import fs from "node:fs";

const KEYS = ["total", "baby", "chair", "statue", "chest", "top", "fb", "back", "bench", "count", "walk", "freeze", "cta"];
const vals = process.argv.slice(2).map(Number);
if (vals.length !== KEYS.length || vals.some((x) => !Number.isFinite(x))) throw new Error(`expected ${KEYS.length} numbers (${KEYS.join(" ")})`);
const T = Object.fromEntries(KEYS.map((k, i) => [k, vals[i]]));
for (let i = 2; i < KEYS.length; i++) if (T[KEYS[i]] < T[KEYS[i - 1]] - 0.01) throw new Error(`times out of order at ${KEYS[i]}`);
if (T.total < 30 || T.cta >= T.total) throw new Error("total/cta look wrong - refusing to overwrite the track");

const SR = 44100;
const N = Math.ceil(T.total * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
let seed = 4242;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const add = (i, l, r = l) => {
  if (i >= 0 && i < N) {
    L[i] += l;
    R[i] += r;
  }
};
const pan = (p) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)];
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
function bed(t0, t1, amp, hi, lo, env = () => 1) {
  let a = 0;
  let b = 0;
  for (let k = 0; k < (t1 - t0) * SR; k++) {
    const n = rnd();
    a += hi * (n - a);
    b += lo * (n - b);
    const t = k / SR;
    const edge = Math.min(1, t / 0.15, (t1 - t0 - t) / 0.15);
    add(Math.floor(t0 * SR) + k, (a - b) * amp * edge * env(t, t1 - t0));
  }
}
const step = (t, amp = 0.09, p = 0) => {
  tone(t, 0.14, 110, 60, amp, 0.002, 26, p);
  noiseBurst(t, 0.05, amp * 0.6, 0.35, 55, p);
};
/** the counter losing one step: a soft digital blip, one octave lower each time it gets close to zero */
const blip = (t, n, amp = 0.07) => {
  const f = n <= 0 ? 330 : 660 + n * 120;
  tone(t, 0.18, f, f, amp, 0.003, 16);
  tone(t, 0.18, f * 2, f * 2, amp * 0.25, 0.003, 22);
};
const tic = (t, amp = 0.03) => tone(t, 0.03, 2600, 2500, amp, 0.0008, 120);
/** soft pad chord (the only "music"): sine partials with slow attack */
const pad = (t0, dur, freqs, amp) => freqs.forEach((f, i) => tone(t0, dur, f, f, amp / freqs.length, 1.2, 0.18, i % 2 ? 0.3 : -0.3));

// ---- main street: very low hum of the walkway motors, a few birds (almost inaudible)
bed(0, T.chest, 0.02, 0.05, 0.01);
for (let t = 0.4; t < T.chest; t += 0.0) {
  tone(t, 0.12, 3300 + rnd() * 400, 2800, 0.004, 0.005, 25, rnd());
  t += 1.4 + Math.abs(rnd()) * 1.6;
}
{
  let ph = 0;
  for (let k = 0; k < T.chest * SR; k++) {
    ph += (2 * Math.PI * 58) / SR;
    const v = (Math.sin(ph) + 0.4 * Math.sin(ph * 3)) * 0.012 * Math.min(1, k / SR / 0.3, (T.chest - k / SR) / 0.4);
    add(k, v, v);
  }
}
// the office chair: plastic wheels rattling + the dog's paws
for (let t = T.chair; t < T.statue - 0.1; t += 0.045) noiseBurst(t, 0.03, 0.025 + Math.abs(rnd()) * 0.02, 0.6, 90, 0.2);
for (let t = T.chair; t < T.statue - 0.1; t += 0.16) tone(t, 0.05, 900, 700, 0.02, 0.002, 60, 0.3);
// the frozen man: the pigeon on his head coos
for (const k of [0.5, 1.4]) {
  tone(T.statue + k, 0.35, 420, 380, 0.035, 0.05, 6, -0.3);
  tone(T.statue + k + 0.18, 0.3, 380, 340, 0.03, 0.05, 7, -0.3);
}
// the counters on screen: a faint tic on the chest closes
for (const t0 of [T.chest + 1.4, T.chest + 1.75]) tic(t0, 0.025);
// the five stones light up one by one (same timing as the glow in the scene)
for (let i = 0; i < 5; i++) tone(T.top + 0.52 + 0.1 + i * 0.32, 0.9, 523 * Math.pow(2, [0, 2, 4, 7, 9][i] / 12), 523 * Math.pow(2, [0, 2, 4, 7, 9][i] / 12), 0.035, 0.005, 3.5);
// flashback (day): his counter running down, footsteps on the path
for (let t = T.fb; t < T.fb + 3.8; t += 0.12) tic(t, 0.012);
for (let t = T.fb + 0.2; t < T.fb + 3.8; t += 0.43) step(t, 0.04, 0.1);
// flashback (rain): rain, her counter running down, two pairs of steps
const rainStart = T.fb + 3.9;
bed(rainStart - 0.2, T.back + 0.3, 0.12, 0.6, 0.15);
for (let t = rainStart; t < T.back; t += 0.12) tic(t, 0.01);
for (let t = rainStart + 0.1; t < T.back; t += 0.5) {
  step(t, 0.035, -0.1);
  step(t + 0.24, 0.025, 0.15);
}
// back on the lane: almost-silent afternoon air
bed(T.back, T.freeze, 0.02, 0.05, 0.01);
// the bench: the pigeon pecking
for (let t = T.bench + 0.4; t < T.bench + 2.6; t += 0.55) tone(t, 0.03, 1500, 1200, 0.025, 0.001, 80, -0.2);
// the five steps: footstep + counter blip on every landing (Theo 3, Grandma 2)
const LAND = 0.47;
[[0, 2, -0.15], [1.4, 1, -0.15], [2.8, 0, -0.15]].forEach(([d, n, p]) => {
  step(T.walk + d + LAND, 0.08, p);
  blip(T.walk + d + LAND + 0.04, n);
});
[[0.7, 1, 0.15], [2.1, 0, 0.15]].forEach(([d, n, p]) => {
  step(T.walk + d + LAND, 0.07, p);
  blip(T.walk + d + LAND + 0.04, n, 0.06);
});
// ---- the freeze: total silence, then a soft warm chord under the last line and the CTA
for (let i = Math.floor((T.freeze - 0.05) * SR); i < Math.min(N, Math.floor((T.freeze + 1.5) * SR)); i++) {
  L[i] = 0;
  R[i] = 0;
}
pad(T.freeze + 1.5, T.total - T.freeze - 1.5, [261.6, 329.6, 392.0, 523.3], 0.12);
pad(T.cta, T.total - T.cta, [220.0, 277.2, 329.6], 0.07);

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
fs.writeFileSync("public/music/million-trilha.wav", out);
console.log(`million-trilha.wav: ${T.total}s, peak ${peak.toFixed(3)}`);
