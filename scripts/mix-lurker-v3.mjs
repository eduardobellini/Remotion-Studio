// Soundscape for "The Lurker V3" -> public/music/lurker-v3-trilha.wav
// usage: node scripts/mix-lurker-v3.mjs <16 numbers printed by build-lurker-v3.mjs as mixArgs>
// order: total alley run stop can corner around yard keyIn lock slide whisper face door sil cta
import fs from "node:fs";

const KEYS = ["total", "alley", "run", "stop", "can", "corner", "around", "yard", "keyIn", "lock", "slide", "whisper", "face", "door", "sil", "cta"];
const vals = process.argv.slice(2).map(Number);
if (vals.length !== KEYS.length || vals.some((x) => !Number.isFinite(x))) {
  throw new Error(`expected ${KEYS.length} numbers (${KEYS.join(" ")}), got: ${process.argv.slice(2).join(" ")}`);
}
const T = Object.fromEntries(KEYS.map((k, i) => [k, vals[i]]));
for (let i = 2; i < KEYS.length; i++) {
  if (T[KEYS[i]] < T[KEYS[i - 1]] - 0.01 && KEYS[i] !== "can") throw new Error(`times out of order at ${KEYS[i]}`);
}
if (T.total < 30 || T.cta >= T.total) throw new Error("total/cta look wrong — refusing to overwrite the track");

const SR = 44100;
const N = Math.ceil(T.total * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const add = (i, l, r = l) => {
  if (i >= 0 && i < N) {
    L[i] += l;
    R[i] += r;
  }
};
const pan = (p) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)];

// ---- one-shots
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
const step = (t, amp = 0.16, p = 0, heavy = false) => {
  noiseBurst(t, heavy ? 0.14 : 0.08, amp, heavy ? 0.12 : 0.35, heavy ? 30 : 45, p);
  tone(t, 0.1, heavy ? 90 : 140, heavy ? 50 : 80, amp * 0.8, 0.002, 30, p);
};
const metal = (t, amp, p = 0) => {
  for (const f of [523, 1187, 1873, 2711]) tone(t, 0.5, f, f * 0.98, amp / 4, 0.001, 9, p);
  noiseBurst(t, 0.06, amp * 0.8, 0.6, 60, p);
};
const boom = (t, amp = 0.5) => tone(t, 1.6, 110, 30, amp, 0.005, 2.2);
const thunk = (t, amp = 0.4) => {
  tone(t, 0.25, 160, 70, amp, 0.002, 18);
  noiseBurst(t, 0.05, amp * 0.6, 0.5, 70);
};

// ---- beds
// night ambience (wind + distant city) until the hallway
{
  let w = 0;
  let w2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    if (t > T.sil) break;
    w += 0.004 * (rnd() - w);
    w2 += 0.02 * (rnd() - w2);
    const outside = t < T.lock ? 1 : 0.25;
    const g = 0.5 * outside * (1 + 0.3 * Math.sin(t * 0.7));
    add(i, w * g * 2.2 + w2 * 0.04 * outside, w * g * 2.0 + w2 * 0.05 * outside);
  }
}
// light rain: bright hiss + scattered drips outside; after the lock it is muffled behind the walls
{
  let lp = 0;
  let lp2 = 0;
  let dripT = 0.1;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    if (t > T.sil) break;
    const n = rnd();
    lp += 0.06 * (n - lp);
    lp2 += 0.012 * (n - lp2);
    const hiss = n - lp; // high band
    const inside = t >= T.lock;
    const fadeIn = Math.min(1, t / 0.6);
    const v = inside ? lp2 * 0.5 : hiss * 0.035 * fadeIn;
    add(i, v * (1 + 0.15 * Math.sin(t * 1.3)), v * (1 + 0.15 * Math.cos(t * 1.1)));
  }
  while (dripT < T.lock) {
    noiseBurst(dripT, 0.02, 0.05 + 0.04 * Math.abs(rnd()), 0.7, 120, rnd() * 0.8);
    dripT += 0.09 + Math.abs(rnd()) * 0.25;
  }
}
// tension drone: low, grows in the chase, thins out inside, swells to the reveal, dies at sil
{
  let ph1 = 0;
  let ph2 = 0;
  let ph3 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    if (t > T.sil) break;
    let a = 0.05;
    if (t > T.alley) a = 0.08;
    if (t > T.lock) a = 0.05;
    if (t > T.slide) a = 0.05 + 0.07 * Math.min(1, (t - T.slide) / (T.face - T.slide));
    if (t > T.face) a = 0.13;
    if (t > T.face - 0.6 && t < T.face) a *= 0.2; // breath before the reveal
    ph1 += (2 * Math.PI * 55) / SR;
    ph2 += (2 * Math.PI * 58.3) / SR;
    ph3 += (2 * Math.PI * (t > T.face ? 77.8 : 82.4)) / SR;
    const v = (Math.sin(ph1) + Math.sin(ph2) * 0.8 + Math.sin(ph3) * 0.5) * a;
    add(i, v, v);
  }
}
// chase pulse (bass + tick) from the alley to the lock
for (let t = T.alley; t < T.lock; t += 0.42) {
  tone(t, 0.3, 70, 45, 0.09, 0.003, 9);
  noiseBurst(t + 0.21, 0.03, 0.05, 0.8, 90);
}

// ---- footsteps
for (let t = 0.2; t < T.alley; t += 0.5) step(t, 0.08, 0.2);
for (let t = T.alley; t < T.stop; t += 0.24) step(t, 0.12, Math.sin(t) * 0.2);
// heavier steps on the other side of the wall (right channel), keeping pace
for (let t = T.run + 0.1; t < T.stop - 0.3; t += 0.36) step(t, 0.09, 0.85, true);
for (let t = T.around; t < T.keyIn - 1.4; t += 0.23) step(t, 0.12, -0.1);

// ---- events
metal(T.can, 0.34, 0.6); // cat knocks over the can
metal(T.can + 0.18, 0.18, 0.7);
metal(T.can + 0.31, 0.1, 0.7);
// corner: only the lamp popping (diegetic) + a soft dissonant sting — no boom (user: repeated impacts get annoying)
noiseBurst(T.corner, 0.12, 0.4, 0.9, 25, -0.4);
tone(T.corner, 1.4, 622, 600, 0.04, 0.01, 1.5);
tone(T.corner, 1.4, 659, 640, 0.04, 0.01, 1.5);
// gate squeak in the yard
tone(T.yard + 0.15, 0.35, 900, 700, 0.05, 0.02, 6);
// keys rattling, key turn, deadbolt
for (let t = T.yard + 1.2; t < T.keyIn; t += 0.07) metal(t, 0.05 + 0.02 * Math.sin(t * 40), 0.1);
thunk(T.keyIn + 0.45, 0.25);
thunk(T.lock, 0.5);
// paper sliding under the door
{
  let y = 0;
  for (let k = 0; k < 1.1 * SR; k++) {
    y += 0.5 * (rnd() - y);
    const env = Math.sin((Math.PI * k) / (1.1 * SR));
    add(Math.floor(T.slide * SR) + k, y * env * 0.05);
  }
}
// heartbeat from the note to the reveal, accelerating
{
  let t = T.slide;
  while (t < T.face + 2) {
    const prog = Math.min(1, (t - T.slide) / (T.face - T.slide));
    tone(t, 0.18, 60, 40, 0.22, 0.004, 18);
    tone(t + 0.16, 0.16, 55, 38, 0.16, 0.004, 18);
    t += 0.95 - prog * 0.4;
  }
}
// kitchen door creak
{
  let ph = 0;
  for (let k = 0; k < 1.3 * SR; k++) {
    const t = k / SR;
    const f = 180 + 60 * Math.sin(t * 9) + 40 * Math.sin(t * 23);
    ph += (2 * Math.PI * f) / SR;
    const saw = (ph / Math.PI) % 2 - 1;
    const env = Math.min(1, t / 0.1) * Math.max(0, 1 - t / 1.3);
    add(Math.floor(T.door * SR) + k, saw * env * 0.07);
  }
}
// lights die
thunk(T.sil - 0.35, 0.3);

// ---- silence gate, then the CTA impact
const g0 = Math.floor((T.sil - 0.05) * SR);
const g1 = Math.floor(T.cta * SR);
for (let i = g0; i < Math.min(N, g1); i++) {
  L[i] = 0;
  R[i] = 0;
}
boom(T.cta, 0.55);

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
fs.writeFileSync("public/music/lurker-v3-trilha.wav", out);
console.log(`lurker-v3-trilha.wav: ${T.total}s, peak ${peak.toFixed(3)}`);
