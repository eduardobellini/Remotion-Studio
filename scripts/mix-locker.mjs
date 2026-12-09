// Trilha de "The Locker": zumbido grave + lâmpada fluorescente, vibração do celular (2x),
// batidas de dentro do armário (3 + 3), toque do celular, coração acelerado na foto,
// porta batendo e SILÊNCIO TOTAL de 3 s antes do "PART 2?" (que entra com um impacto grave).
// Gera public/music/locker-trilha.wav
// usage: node scripts/mix-locker.mjs <total> <buzz1> <buzz2> <knock1> <knock2> <ring0> <ring1> <slam> <cta> <heart0>
import fs from "node:fs";
import path from "node:path";

const [TOTAL, BZ1, BZ2, KN1, KN2, RG0, RG1, SLAM, CTA, HEART0] = process.argv.slice(2).map(Number);
const SR = 44100;
const N = Math.round(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(13);
const env = (t, pts) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
    }
  }
  return pts[pts.length - 1][1];
};
const put = (i, s, pan = 0.5) => {
  if (i < 0 || i >= N) return;
  L[i] += s * (1 - pan) * 1.2;
  R[i] += s * pan * 1.2;
};

// master gate: everything dies at the slam tail, total silence until CTA
const gate = (t) => (t < SLAM + 0.9 ? 1 : t < CTA ? 0 : 1);

// ---- drone (low, slowly beating) + fluorescent hum, rising tension toward the photo
const droneEnv = [[0, 0], [0.8, 0.5], [RG0, 0.6], [HEART0, 0.8], [SLAM, 1], [SLAM + 0.05, 0], [CTA, 0], [CTA + 0.05, 0.55], [TOTAL - 0.8, 0.5], [TOTAL, 0]];
let lpN = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = env(t, droneEnv) * gate(t);
  if (g <= 0) continue;
  const n = rnd() * 2 - 1;
  lpN += 0.004 * (n - lpN);
  const drone = Math.sin(2 * Math.PI * 55 * t) * 0.09 + Math.sin(2 * Math.PI * 58.3 * t) * 0.07 + Math.sin(2 * Math.PI * 110.5 * t + Math.sin(t * 0.7)) * 0.025 + lpN * 0.9;
  const hum = Math.sin(2 * Math.PI * 120 * t) * 0.008 * (t < SLAM ? 1 : 0);
  put(i, (drone + hum) * g, 0.5 + Math.sin(t * 0.3) * 0.1);
}

// ---- phone vibration (two pulses each)
const buzz = (at) => {
  for (const off of [0, 0.42]) {
    const s0 = Math.round((at + off) * SR);
    const len = Math.round(0.32 * SR);
    for (let j = 0; j < len; j++) {
      const k = j / len;
      const t = j / SR;
      const sq = Math.sign(Math.sin(2 * Math.PI * 165 * t)) * 0.5 + Math.sin(2 * Math.PI * 330 * t) * 0.3;
      put(s0 + j, sq * 0.06 * Math.min(1, k * 20) * Math.min(1, (1 - k) * 20), 0.55);
    }
  }
};
buzz(BZ1 - 0.05);
buzz(BZ2 - 0.05);

// ---- knocks from inside a metal locker (low thump + metallic ring)
const knock = (at, gain = 1) => {
  const s0 = Math.round(at * SR);
  let lpv = 0;
  for (let j = 0; j < 0.35 * SR; j++) {
    const t = j / SR;
    const n = rnd() * 2 - 1;
    lpv += 0.08 * (n - lpv);
    const body = Math.sin(2 * Math.PI * (90 - t * 60) * t) * Math.exp(-t * 28);
    const ring = (Math.sin(2 * Math.PI * 410 * t) * 0.3 + Math.sin(2 * Math.PI * 690 * t) * 0.2) * Math.exp(-t * 14);
    put(s0 + j, (body * 0.5 + lpv * 2.0 * Math.exp(-t * 40) + ring * 0.25) * gain, 0.32);
  }
};
for (const base of [KN1, KN2]) for (let k = 0; k < 3; k++) knock(base + k * 0.24, 0.8);

// ---- ringtone inside the locker (muffled double beep), from door open until the photo
for (let t0 = RG0; t0 < RG1; t0 += 1.2) {
  for (const off of [0, 0.22]) {
    const s0 = Math.round((t0 + off) * SR);
    const len = Math.round(0.16 * SR);
    for (let j = 0; j < len; j++) {
      const t = j / SR;
      const k = j / len;
      const s = Math.sin(2 * Math.PI * 1320 * t) * 0.5 + Math.sin(2 * Math.PI * 1760 * t) * 0.35;
      put(s0 + j, s * 0.03 * Math.min(1, k * 30) * Math.min(1, (1 - k) * 30), 0.35);
    }
  }
}

// ---- heartbeat speeding up from the photo to the slam
{
  let t0 = HEART0;
  while (t0 < SLAM - 0.2) {
    const prog = (t0 - HEART0) / Math.max(0.1, SLAM - HEART0);
    const period = 0.95 - prog * 0.4;
    for (const [off, g] of [[0, 1], [0.17, 0.7]]) {
      const s0 = Math.round((t0 + off) * SR);
      for (let j = 0; j < 0.14 * SR; j++) {
        const t = j / SR;
        put(s0 + j, Math.sin(2 * Math.PI * 48 * t) * Math.exp(-t * 30) * 0.32 * g * (0.6 + prog * 0.5));
      }
    }
    t0 += period;
  }
}

// ---- door slam (huge low hit + metal clang), then nothing
{
  const s0 = Math.round(SLAM * SR);
  let lpv = 0;
  for (let j = 0; j < 0.9 * SR; j++) {
    const t = j / SR;
    const n = rnd() * 2 - 1;
    lpv += 0.15 * (n - lpv);
    const hit = Math.sin(2 * Math.PI * (70 - t * 30) * t) * Math.exp(-t * 7);
    const clang = (Math.sin(2 * Math.PI * 523 * t) * 0.4 + Math.sin(2 * Math.PI * 787 * t) * 0.3 + Math.sin(2 * Math.PI * 1201 * t) * 0.2) * Math.exp(-t * 6);
    put(s0 + j, (hit * 0.75 + lpv * 2.2 * Math.exp(-t * 18) + clang * 0.3) * Math.min(1, (0.9 - t) * 8), 0.4);
  }
}

// ---- CTA impact
{
  const s0 = Math.round(CTA * SR);
  for (let j = 0; j < 1.6 * SR; j++) {
    const t = j / SR;
    put(s0 + j, Math.sin(2 * Math.PI * (45 - t * 8) * t) * Math.exp(-t * 2.5) * 0.5);
  }
}

// ---- write
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const norm = peak > 0.95 ? 0.95 / peak : 1;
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
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), 46 + i * 4);
}
fs.writeFileSync(path.resolve("public/music/locker-trilha.wav"), buf);
console.log("ok", TOTAL, "s peak", peak.toFixed(3));
