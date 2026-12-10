// Soundscape for "Everything Comes Back" -> public/music/comeback-trilha.wav (all diegetic, no editor SFX)
// usage: node scripts/mix-comeback.mjs <23 numbers printed by build-comeback.mjs as mixArgs>
import fs from "node:fs";
import { cartoonSfx } from "./cartoon-sfx.mjs";

const KEYS = ["total", "clock", "pool", "push", "tuesday", "sprinkler", "brother", "watch", "run", "groceries", "wallet", "chase", "due410", "trip", "ground", "crosswalk", "truck", "pull", "claps", "math", "tomorrow", "sil", "cta"];
const vals = process.argv.slice(2).map(Number);
if (vals.length !== KEYS.length || vals.some((x) => !Number.isFinite(x))) throw new Error(`expected ${KEYS.length} numbers (${KEYS.join(" ")})`);
const T = Object.fromEntries(KEYS.map((k, i) => [k, vals[i]]));
for (let i = 2; i < KEYS.length; i++) if (T[KEYS[i]] < T[KEYS[i - 1]] - 0.01) throw new Error(`times out of order at ${KEYS[i]}`);
if (T.total < 30 || T.cta >= T.total) throw new Error("total/cta look wrong - refusing to overwrite the track");

const SR = 44100;
const N = Math.ceil(T.total * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
let seed = 777;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const add = (i, l, r = l) => {
  if (i >= 0 && i < N) {
    L[i] += l;
    R[i] += r;
  }
};
const pan = (p) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)];
function noiseBurst(t0, dur, amp, lp = 0.3, decay = 20, p = 0, attack = 0) {
  const [gl, gr] = pan(p);
  let y = 0;
  for (let k = 0; k < dur * SR; k++) {
    y += lp * (rnd() - y);
    const tt = k / SR;
    const env = (attack ? Math.min(1, tt / attack) : 1) * Math.exp(-tt * decay);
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
const thump = (t, amp = 0.2, p = 0) => {
  tone(t, 0.18, 120, 55, amp, 0.002, 22, p);
  noiseBurst(t, 0.06, amp * 0.5, 0.3, 50, p);
};
const metal = (t, amp, p = 0) => {
  for (const f of [410, 980, 1630, 2410]) tone(t, 0.45, f, f * 0.98, amp / 4, 0.001, 10, p);
  noiseBurst(t, 0.05, amp * 0.8, 0.6, 60, p);
};
/** filtered noise between two times; env(t, d) in 0..1 */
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

// seconds from the spoken beat to the hit (same numbers as HIT in ComebackScene3D.tsx)
const HIT = { pool: 0.6, brother: 0.45, trip: 0.5 };
const fx = cartoonSfx({ SR, add, pan });

// ---- beds: afternoon air, street hum, empty dusk wind
// user (V5): the constant hiss behind everything was too present -> very low
bed(0, T.math, 0.02, 0.05, 0.01);
bed(T.run, T.math, 0.08, 0.012, 0.002);
bed(T.tomorrow, T.sil, 0.6, 0.01, 0.002, (t) => 0.7 + 0.3 * Math.sin(t * 1.4));
for (let t = 0.5; t < T.run; t += 0.9 + Math.abs(rnd()) * 1.5) tone(t, 0.12, 3300 + rnd() * 500, 2700, 0.005, 0.005, 25, rnd());
// ---- the clock: ticks ONLY while the school's hand clock is the subject of the shot (user feedback: never all the time)
const tick = (t, tock, amp) => {
  noiseBurst(t, 0.012, amp * 1.3, 0.8, 260);
  tone(t, 0.07, tock ? 1150 : 1700, tock ? 1050 : 1600, amp, 0.0008, 70);
  tone(t, 0.1, tock ? 420 : 560, tock ? 400 : 540, amp * 0.55, 0.001, 45);
};
for (const [a, b] of [[T.clock, T.pool], [T.watch, T.run]]) for (let t = a + 0.1, k = 0; t < b - 0.1; t += 0.5, k++) tick(t, k % 2 === 1, 0.24);

// ---- Monday pool: push, splash
fx.boing(T.push, 0.12, 210, 0.3);
fx.whistle(T.push + 0.06, HIT.pool - 0.08, 1500, 520, 0.13, 0.2);
fx.splash(T.push + HIT.pool, 0.36, 0.2);
// ---- one sprinkler: click, then spray until he checks his phone
noiseBurst(T.sprinkler, 0.03, 0.15, 0.7, 90);
bed(T.sprinkler + 0.05, T.sprinkler + 4.2, 0.12, 0.7, 0.2, (t) => 0.65 + 0.35 * Math.sin(t * 38));
fx.boing(T.sprinkler + 0.2, 0.13, 240, 0.45); // startled hop
// ---- brother falls
fx.whistle(T.brother + 0.04, HIT.brother - 0.06, 900, 1500, 0.08, -0.2);
fx.bonk(T.brother + HIT.brother, 0.36, -0.2);
thump(T.brother + HIT.brother, 0.2);
fx.bonk(T.brother + HIT.brother + 0.24, 0.12, -0.2);

// ---- run: steps + a soft pulse, until the trip
const walkSteps = (a, b, gap, amp) => {
  for (let t = a; t < b; t += gap) thump(t, amp, Math.sin(t * 9) * 0.2);
};
fx.scramble(T.run, 0.85, 0.18);
fx.skid(T.run + 0.88, 0.06);
walkSteps(T.groceries, T.wallet - 0.2, 0.5, 0.05);
fx.scramble(T.chase, 1.15, 0.15);
for (let t = T.run; t < T.trip - 0.6; t += 0.46) tone(t, 0.22, 70, 46, 0.07, 0.003, 11);
fx.plop(T.wallet + 0.35, 0.16, 0.3);
// the big one: slip, hang in the air, PA!, two bounces, dizzy birds
fx.whistle(T.trip + 0.02, 0.22, 600, 1700, 0.09);
fx.whistle(T.trip + 0.25, HIT.trip - 0.27, 1700, 500, 0.09);
fx.smack(T.trip + HIT.trip, 0.36); // no voice here, so the track is not ducked
thump(T.trip + HIT.trip, 0.22);
fx.boing(T.trip + HIT.trip + 0.06, 0.12, 130, 0.6);
thump(T.trip + HIT.trip + 0.26, 0.16);
thump(T.trip + HIT.trip + 0.42, 0.08);
fx.birds(T.ground, Math.min(2.2, T.crosswalk - T.ground - 0.1), 0.06);

// ---- truck: engine grows, horn, rushes by
{
  let ph = 0;
  const a = T.crosswalk + 1.2;
  const pass = T.pull + 0.1;
  for (let k = 0; k < (T.claps + 0.8 - a) * SR; k++) {
    const t = a + k / SR;
    const near = t < pass ? Math.pow((t - a) / (pass - a), 2) : Math.exp(-(t - pass) * 2.6);
    ph += (2 * Math.PI * (t < pass ? 62 : 52)) / SR;
    const s = (Math.sin(ph) + 0.5 * Math.sin(ph * 2) + 0.3 * Math.sin(ph * 3)) * near * 0.16;
    add(Math.floor(a * SR) + k, s, s);
  }
}
for (const f of [311, 370]) tone(T.truck, 1.1, f, f * 0.98, 0.1, 0.02, 1.2);
bed(T.pull - 0.3, T.pull + 1.1, 0.5, 0.2, 0.02, (t, d) => Math.sin((Math.PI * t) / d) ** 2);

fx.yoink(T.pull, 0.1);

// ---- applause, dying when he does the math
for (let t = T.claps; t < T.math; t += 0.022 + Math.abs(rnd()) * 0.02) noiseBurst(t, 0.03, 0.12 * Math.min(1, (T.math - t) / 0.8), 0.6, 110, rnd() * 0.8);

// ---- the realization: low drone + heartbeat
bed(T.math, T.sil, 0.5, 0.008, 0.001);
tone(T.tomorrow, 4.5, 55, 52, 0.12, 0.8, 0.35);
for (let t = T.math; t < T.sil - 0.2; t += 0.85) {
  tone(t, 0.16, 60, 40, 0.16, 0.004, 18);
  tone(t + 0.16, 0.15, 55, 38, 0.11, 0.004, 18);
}

// ---- total silence before the CTA
for (let i = Math.floor((T.sil - 0.05) * SR); i < Math.min(N, Math.floor(T.cta * SR)); i++) {
  L[i] = 0;
  R[i] = 0;
}

// ---- normalize + write
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 1.26; // fixed, so louder hits never push the ambience down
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
fs.writeFileSync("public/music/comeback-trilha.wav", out);
console.log(`comeback-trilha.wav: ${T.total}s, peak ${peak.toFixed(3)}`);
