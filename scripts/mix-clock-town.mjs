// Soundscape for "The Clock Town" -> public/music/clock-town-trilha.wav (all sounds diegetic, no editor SFX)
// usage: node scripts/mix-clock-town.mjs <17 numbers printed by build-clock-town.mjs as mixArgs>
// order: total street jumpS bell market coming jump stuck hit open fall gears turns dad once sil cta
import fs from "node:fs";

const KEYS = ["total", "street", "jumpS", "bell", "market", "coming", "jump", "stuck", "hit", "open", "fall", "gears", "turns", "dad", "once", "sil", "cta"];
const vals = process.argv.slice(2).map(Number);
if (vals.length !== KEYS.length || vals.some((x) => !Number.isFinite(x))) {
  throw new Error(`expected ${KEYS.length} numbers (${KEYS.join(" ")}), got: ${process.argv.slice(2).join(" ")}`);
}
const T = Object.fromEntries(KEYS.map((k, i) => [k, vals[i]]));
for (let i = 2; i < KEYS.length; i++) if (T[KEYS[i]] < T[KEYS[i - 1]] - 0.01) throw new Error(`times out of order at ${KEYS[i]}`);
if (T.total < 30 || T.cta >= T.total) throw new Error("total/cta look wrong — refusing to overwrite the track");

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
/** a big church-like bell: inharmonic partials with long decay; muffled = fewer highs */
const bellHit = (t, amp, muffled = false) => {
  const base = 196;
  const parts = muffled ? [[0.5, 1], [1, 0.8], [1.19, 0.35]] : [[0.5, 1], [1, 0.9], [1.19, 0.55], [1.5, 0.4], [2, 0.35], [2.51, 0.22], [3.01, 0.15]];
  for (const [m, a] of parts) tone(t, 5.5, base * m, base * m * 0.999, amp * a, 0.004, muffled ? 0.9 : 0.6 + m * 0.12);
  noiseBurst(t, 0.08, amp * (muffled ? 0.2 : 0.6), 0.5, 40);
};
const bark = (t, amp = 0.16, p = 0.3) => {
  tone(t, 0.16, 620, 380, amp, 0.004, 14, p);
  noiseBurst(t, 0.1, amp * 0.6, 0.35, 30, p);
};
const whimper = (t, amp = 0.06, p = 0.2) => tone(t, 0.5, 900, 700, amp, 0.05, 4, p);
/** the shadow passing: a deep airy "whum" */
const whum = (t, amp = 0.25) => {
  let y = 0;
  for (let k = 0; k < 2.2 * SR; k++) {
    const tt = k / SR;
    y += 0.02 * (rnd() - y);
    const env = Math.sin(Math.PI * Math.min(1, tt / 2.2)) ** 2;
    add(Math.floor(t * SR) + k, y * env * amp * 6);
  }
  tone(t + 0.3, 1.8, 48, 38, amp * 0.6, 0.6, 1.4);
};

// ---- town bed: market murmur + birds + the tower ticking (until the shadow hits)
{
  let a = 0;
  let b = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    if (t > T.hit) break;
    a += 0.05 * (rnd() - a);
    b += 0.01 * (rnd() - b);
    const band = a - b; // speech-ish band
    const g = 0.09 * (1 + 0.35 * Math.sin(t * 1.7) * Math.sin(t * 0.6));
    add(i, band * g, band * g * 0.9);
  }
  for (let t = 0.4; t < T.hit; t += 0.9 + Math.abs(rnd()) * 1.6) tone(t, 0.12, 3200 + rnd() * 600, 2600, 0.018, 0.005, 25, rnd());
  for (let t = 0.2, k = 0; t < T.hit; t += 1, k++) {
    tone(t, 0.06, k % 2 ? 1500 : 1900, 1200, 0.03, 0.001, 60);
    noiseBurst(t, 0.02, 0.03, 0.7, 120);
  }
}
// pigeons flapping off at the bell
for (let k = 0; k < 14; k++) noiseBurst(T.bell + 0.2 + k * 0.05, 0.05, 0.05, 0.5, 40, rnd());

// ---- shadow passes
whum(T.street + 0.2, 0.22);
whum(T.jumpS, 0.25);
for (let k = 0; k < 6; k++) thump(T.jumpS + 1.1 + k * 0.2, 0.12, 0.4);
whum(T.coming - 0.1, 0.32);
for (let k = 0; k < 8; k++) thump(T.coming + 0.9 + k * 0.17, 0.1, -0.3 + k * 0.08);

// ---- the bell at 12:00
bellHit(T.bell, 0.22);

// ---- action
// tick accelerating from "the shadow's coming" to the hit
for (let t = T.coming; t < T.hit; ) {
  const prog = (t - T.coming) / (T.hit - T.coming);
  tone(t, 0.25, 65, 42, 0.1, 0.003, 10);
  t += 0.5 - prog * 0.3;
}
bark(T.jump - 0.35);
thump(T.jump + 0.75, 0.22); // Leo lands
metal(T.stuck, 0.22, 0.1); // foot jams in the grate
metal(T.stuck + 0.4, 0.12, 0.1);
whimper(T.stuck + 0.7);
// the hit: everything is swallowed
whum(T.hit - 0.4, 0.45);
// the street opens: stone cracking + gear grind + rumble
for (let k = 0; k < 9; k++) noiseBurst(T.open + k * 0.07, 0.08, 0.18, 0.45, 35, rnd() * 0.6);
tone(T.open, 2.2, 55, 32, 0.3, 0.05, 1.2);
{
  let ph = 0;
  for (let k = 0; k < 1.6 * SR; k++) {
    const t = k / SR;
    ph += (2 * Math.PI * (70 + 20 * Math.sin(t * 13))) / SR;
    const saw = ((ph / Math.PI) % 2) - 1;
    add(Math.floor((T.open + 0.3) * SR) + k, saw * 0.05 * Math.min(1, t / 0.2) * Math.max(0, 1 - t / 1.6));
  }
}
// fall: rushing wind
{
  let y = 0;
  for (let k = 0; k < (T.gears - T.fall + 0.4) * SR; k++) {
    const t = k / SR;
    y += 0.12 * (rnd() - y);
    const env = Math.min(1, t / 0.3) * Math.max(0, 1 - Math.max(0, t - (T.gears - T.fall - 0.3)) / 0.7);
    add(Math.floor(T.fall * SR) + k, y * env * 0.22, y * env * 0.2);
  }
}
thump(T.gears + 0.05, 0.3); // lands on the ledge

// ---- cavern: machinery clunks, ratchet, creaks, low drone; everything stops at sil
{
  let ph1 = 0;
  let ph2 = 0;
  for (let i = Math.floor(T.gears * SR); i < N; i++) {
    const t = i / SR;
    if (t > T.sil) break;
    let a = 0.07;
    if (t > T.dad - 0.7 && t < T.dad) a = 0.015; // breath before the reveal
    ph1 += (2 * Math.PI * 49) / SR;
    ph2 += (2 * Math.PI * 73.4) / SR;
    const v = (Math.sin(ph1) + Math.sin(ph2) * 0.5) * a;
    add(i, v, v);
  }
  for (let t = T.gears + 0.3; t < T.sil - 0.1; t += 1.25) {
    if (t > T.dad - 0.8 && t < T.dad + 0.2) continue;
    thump(t, 0.16, -0.2);
    metal(t + 0.05, 0.05, 0.3);
  }
  for (let t = T.gears + 0.8; t < T.sil - 0.3; t += 0.31) noiseBurst(t, 0.015, 0.03, 0.8, 150, 0.5); // ratchet
}
// heartbeat while the man turns
for (let t = T.turns; t < T.dad + 1.2; t += 0.62) {
  tone(t, 0.16, 60, 40, 0.18, 0.004, 18);
  tone(t + 0.15, 0.15, 55, 38, 0.12, 0.004, 18);
}
// the bell rings once, far above (muffled), gears grind to a halt
bellHit(T.once, 0.28, true);
tone(T.sil - 0.25, 0.8, 90, 40, 0.18, 0.01, 4);

// ---- silence gate, then a single clock "tock" with the CTA
const g0 = Math.floor((T.sil - 0.05) * SR);
const g1 = Math.floor(T.cta * SR);
for (let i = g0; i < Math.min(N, g1); i++) {
  L[i] = 0;
  R[i] = 0;
}
tone(T.cta, 0.2, 1100, 800, 0.12, 0.001, 30);
noiseBurst(T.cta, 0.03, 0.08, 0.7, 100);

// ---- normalize + write
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.5 / peak;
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
fs.writeFileSync("public/music/clock-town-trilha.wav", out);
console.log(`clock-town-trilha.wav: ${T.total}s, peak ${peak.toFixed(3)}`);
