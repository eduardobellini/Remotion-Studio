// Soundscape for "Monster Under the Bridge" -> public/music/monster-trilha.wav (all diegetic, no editor SFX). Recipe VIRAL_PLAYBOOK 10.15:
// every sound belongs to something on screen, continuous ambience almost inaudible, total silence after her question and before the CTA.
// usage: node scripts/mix-monster.mjs <numbers printed by build-monster.mjs as mixArgs>
import fs from "node:fs";
import { cartoonSfx } from "./cartoon-sfx.mjs";

const KEYS = ["total", "square", "wall", "board", "land", "picked", "crowd", "tom", "tomask", "tans", "flare", "vanish", "teach", "joe", "jans", "smile", "joeGone", "got", "high", "rail", "ask", "askAt", "silent", "nothing", "level", "cry", "final", "cta"];
const vals = process.argv.slice(2).map(Number);
if (vals.length !== KEYS.length || vals.some((x) => !Number.isFinite(x))) throw new Error(`expected ${KEYS.length} numbers (${KEYS.join(" ")})`);
const T = Object.fromEntries(KEYS.map((k, i) => [k, vals[i]]));
for (let i = 2; i < KEYS.length; i++) if (T[KEYS[i]] < T[KEYS[i - 1]] - 0.01) throw new Error(`times out of order at ${KEYS[i]}`);
if (T.total < 30 || T.cta >= T.total) throw new Error("total/cta look wrong - refusing to overwrite the track");

const SR = 44100;
const N = Math.ceil(T.total * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
let seed = 4711;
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
/** band of noise (hi/lo one-pole) with soft edges; mod = slow amplitude wobble (crowd murmur, river) */
function bed(t0, t1, amp, hi, lo, mod = 0, p = 0) {
  const [gl, gr] = pan(p);
  let a = 0;
  let b = 0;
  for (let k = 0; k < (t1 - t0) * SR; k++) {
    const n = rnd();
    a += hi * (n - a);
    b += lo * (n - b);
    const t = k / SR;
    const edge = Math.min(1, t / 0.2, (t1 - t0 - t) / 0.2);
    const m = 1 - mod + mod * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 0.7) * Math.sin(t * 2 * Math.PI * 1.9 + 1));
    const s = (a - b) * amp * edge * m;
    add(Math.floor(t0 * SR) + k, s * gl, s * gr);
  }
}
/** low sub-bass breath of the monster (40-60 Hz swell) */
function breath(t0, dur, amp) {
  let ph = 0;
  for (let k = 0; k < dur * SR; k++) {
    const t = k / SR;
    ph += (2 * Math.PI * (46 + 6 * Math.sin((t / dur) * Math.PI))) / SR;
    const env = Math.sin((t / dur) * Math.PI) ** 2;
    const s = (Math.sin(ph) + 0.35 * Math.sin(ph * 2.02)) * amp * env;
    add(Math.floor(t0 * SR) + k, s, s);
  }
  noiseBurst(t0 + dur * 0.2, dur * 0.7, amp * 0.25, 0.04, 1.5);
}
const shimmer = (t, amp = 0.05, base = [1568, 2093, 2637, 3136, 4186]) => base.forEach((f, i) => tone(t + i * 0.06, 1.2, f, f, amp / (i + 1), 0.01, 2.6, i % 2 ? 0.4 : -0.4));
const step = (t, amp = 0.05, p = 0) => {
  tone(t, 0.1, 120, 60, amp, 0.002, 30, p);
  noiseBurst(t, 0.05, amp * 0.6, 0.35, 55, p);
};
const clack = (t, amp = 0.05) => {
  tone(t, 0.05, 900, 600, amp, 0.0008, 80);
  noiseBurst(t, 0.03, amp, 0.7, 120);
};
const pad = (t0, dur, freqs, amp) => freqs.forEach((f, i) => tone(t0, dur, f, f, amp / freqs.length, 1.0, 0.25, i % 2 ? 0.3 : -0.3));
const heart = (t, amp) => {
  tone(t, 0.16, 62, 45, amp, 0.004, 18);
  tone(t + 0.2, 0.14, 58, 42, amp * 0.7, 0.004, 20);
};
const sob = (t, amp) => {
  // a low, shaking, falling moan: the monster crying (it has no voice of its own)
  let ph = 0;
  const dur = 1.3;
  for (let k = 0; k < dur * SR; k++) {
    const u = k / SR / dur;
    ph += (2 * Math.PI * (92 - 30 * u) * (1 + 0.03 * Math.sin(u * 60))) / SR;
    const env = Math.sin(Math.min(1, u * 3) * Math.PI * 0.5) * (1 - u) * (0.75 + 0.25 * Math.sin(u * 38));
    const s = (Math.sin(ph) + 0.4 * Math.sin(ph * 2) + 0.15 * Math.sin(ph * 3)) * amp * env;
    add(Math.floor(t * SR) + k, s, s);
  }
};

// ---- bridge at dusk (hook): river, the low breath, the eyes opening
bed(0, T.square, 0.05, 0.06, 0.004, 0.3);
tone(0.15, 1.6, 64, 44, 0.09, 0.3, 1.2);
breath(1.4, 2.6, 0.07);
// ---- square, morning: crowd murmur, flags in the wind, pigeons
bed(T.square, T.picked, 0.035, 0.12, 0.03, 0.6, -0.2);
for (let t = T.square + 0.4; t < T.wall; t += 0.9) noiseBurst(t, 0.18, 0.012, 0.6, 14, 0.5);
for (const t of [T.square + 1.1, T.square + 2.6, T.wall + 1.2]) {
  tone(t, 0.22, 440, 380, 0.012, 0.03, 9, 0.3); // pigeon coo
  tone(t + 0.26, 0.3, 420, 360, 0.01, 0.03, 8, 0.3);
}
// candles at the memorial: almost nothing, a soft room tone
// board flips: fast clacks while it spins, one per tile when it lands
for (let t = T.board + 0.05; t < T.land - 0.5; t += 1 / 14) clack(t, 0.018);
for (let i = 0; i < 4; i++) clack(T.land - (3 - i) * 0.17, 0.06);
// her name: the murmur dies at once; just her breath and one heartbeat
heart(T.picked + 0.15, 0.12);
noiseBurst(T.picked + 0.3, 0.3, 0.03, 0.12, 6);
bed(T.picked + 0.4, T.tom, 0.015, 0.1, 0.03, 0.5, 0.3);
// ---- Tom's flashback (day): river, a few birds, the monster's breath, the flare, the vanish
bed(T.tom, T.joe, 0.04, 0.06, 0.004, 0.3);
for (const t of [T.tom + 0.6, T.tom + 2.0, T.tomask + 1.0]) tone(t, 0.12, 3200, 2800, 0.006, 0.005, 20, 0.6);
breath(T.tomask + 0.4, 2.4, 0.05);
tone(T.flare, 1.4, 70, 52, 0.08, 0.15, 1.4);
shimmer(T.vanish + 0.05, 0.06);
noiseBurst(T.vanish + 0.05, 1.2, 0.04, 0.5, 2.5);
fx.plop(T.vanish + 0.55, 0.06); // his cap lands on the stone
// ---- Joe's flashback (rain)
bed(T.joe, T.got, 0.05, 0.5, 0.08, 0.15);
breath(T.jans - 0.2, 2.0, 0.045);
noiseBurst(T.smile + 0.55, 0.35, 0.06, 0.25, 7); // the umbrella opens: fwump
shimmer(T.joeGone, 0.05, [1175, 1568, 1976, 2349, 3136]);
noiseBurst(T.joeGone, 1.2, 0.035, 0.5, 2.5);
clack(T.joeGone + 0.5, 0.05); // the umbrella hits the stone
fx.plop(T.joeGone + 1.6, 0.03);
// ---- street at sunset: her steps, leaves, the lamp buzzing on
bed(T.got, T.high, 0.025, 0.08, 0.01, 0.4);
for (let t = T.got + 0.1; t < T.high - 0.05; t += 0.42) step(t, 0.035, 0.1);
for (let i = 0; i < 4; i++) tone(T.got + 1.2 + i * 0.09, 0.04, 120, 120, 0.02, 0.002, 30);
for (let k = 0; k < (T.high - T.got - 1.7) * SR; k++) {
  const s = Math.sin((2 * Math.PI * 120 * k) / SR) * 0.004;
  add(Math.floor((T.got + 1.7) * SR) + k, s, s);
}
// ---- back at the bridge, dusk: river, steps on the path, her breath when she stops, a heartbeat that grows
bed(T.high, T.silent - 0.25, 0.045, 0.06, 0.004, 0.3);
for (let t = T.high + 0.1; t < T.high + 1.0; t += 0.42) step(t, 0.03);
noiseBurst(T.high + 2.0, 0.45, 0.03, 0.12, 4);
for (let t = T.high + 2.5; t < T.rail - 0.1; t += 0.42) step(t, 0.03);
breath(T.rail + 0.3, 2.6, 0.05);
for (let t = T.rail + 0.6, g = 0.95, a = 0.05; t < T.askAt - 0.2; t += g, g = Math.max(0.6, g - 0.06), a += 0.008) heart(t, a);
noiseBurst(T.askAt - 0.55, 0.45, 0.035, 0.12, 5); // she breathes in before asking
// ---- after the question: total silence (handled by the gate below), then the river comes back very softly
bed(T.nothing - 0.1, T.cta - 1.45, 0.03, 0.06, 0.004, 0.3);
// it cries: low shaking moans, tears dripping into the river
for (const t of [T.cry + 0.4, T.cry + 1.9, T.final + 0.2]) sob(t, 0.07);
for (let t = T.cry + 0.6; t < T.cta - 1.5; t += 0.55) fx.plop(t, 0.025);

// ---- gates: total silence between her question and "Nothing.", and ~1.5 s before the CTA
const gate = (a, b) => {
  for (let i = Math.max(0, Math.floor(a * SR)); i < Math.min(N, Math.floor(b * SR)); i++) {
    L[i] = 0;
    R[i] = 0;
  }
};
gate(T.silent - 0.2, T.nothing - 0.1);
gate(T.cta - 1.45, T.cta);
// under the CTA: soft river and one warm low chord (her promise)
bed(T.cta, T.total, 0.025, 0.06, 0.004, 0.3);
pad(T.cta, T.total - T.cta, [110.0, 164.8, 220.0, 277.2], 0.12);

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
fs.writeFileSync("public/music/monster-trilha.wav", out);
console.log(`monster-trilha.wav: ${T.total}s, peak ${peak.toFixed(3)}`);
