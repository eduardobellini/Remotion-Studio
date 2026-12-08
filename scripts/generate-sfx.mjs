import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;
const OUT_DIR = path.resolve(process.cwd(), "public", "sfx");

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

// Deterministic PRNG for clean repeatable noise textures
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

function synthWhoosh(durationSec, peakFreq, softness) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(n);
  const rand = mulberry32(101);
  let lp = 0;
  let hp = 0;
  let prevIn = 0;

  for (let i = 0; i < n; i++) {
    const u = i / n;
    const env = Math.sin(Math.PI * Math.pow(u, 0.75)) * (1 - u * 0.25);
    const white = rand() * 2 - 1;
    const cutoff = 180 + peakFreq * Math.sin(Math.PI * u);
    const alpha = Math.min(0.85, (2 * Math.PI * cutoff) / SAMPLE_RATE);
    lp = lp + alpha * (white - lp);
    hp = 0.96 * (hp + lp - prevIn);
    prevIn = lp;
    const body = Math.sin(2 * Math.PI * (90 + 180 * u) * (i / SAMPLE_RATE)) * 0.14;
    out[i] = (hp * (1 - softness) + lp * softness + body) * env * 0.75;
  }
  return out;
}

function synthPop() {
  const n = Math.floor(SAMPLE_RATE * 0.14);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = i / n;
    const freq = 620 * Math.exp(-u * 5.5) + 140;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.sin(Math.min(1, u * 12) * Math.PI * 0.5) * Math.exp(-t * 28);
    out[i] = Math.sin(phase) * env * 0.8;
  }
  return out;
}

function synthDing() {
  const n = Math.floor(SAMPLE_RATE * 0.75);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.005);
    const env = attack * Math.exp(-t * 5.2);
    const s =
      Math.sin(2 * Math.PI * 1046.5 * t) * 0.55 +
      Math.sin(2 * Math.PI * 2093.0 * t) * 0.28 * Math.exp(-t * 4) +
      Math.sin(2 * Math.PI * 3135.96 * t) * 0.14 * Math.exp(-t * 8);
    out[i] = s * env * 0.7;
  }
  return out;
}

function synthRiser() {
  const duration = 1.25;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  const rand = mulberry32(404);
  let phase = 0;
  let lp = 0;

  for (let i = 0; i < n; i++) {
    const u = i / n;
    const freq = 110 * Math.pow(6, u);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const noise = rand() * 2 - 1;
    const alpha = Math.min(0.9, 0.03 + u * 0.55);
    lp = lp + alpha * (noise - lp);
    const env = Math.pow(u, 1.8) * (u > 0.94 ? (1 - u) / 0.06 : 1);
    const tone = Math.sin(phase) * 0.35 + Math.sin(phase * 1.5) * 0.15;
    out[i] = (tone + lp * 0.55) * env * 0.65;
  }
  return out;
}

function synthClick() {
  const n = Math.floor(SAMPLE_RATE * 0.06);
  const out = new Float32Array(n);
  const rand = mulberry32(77);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 140);
    const tone = Math.sin(2 * Math.PI * 1850 * t) * 0.6 + (rand() * 2 - 1) * 0.4;
    out[i] = tone * env * 0.75;
  }
  return out;
}

function synthBoom() {
  const duration = 0.85;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  const rand = mulberry32(909);
  let phase = 0;
  let lp = 0;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = i / n;
    const freq = 125 * Math.exp(-u * 4.5) + 34;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const sub = Math.sin(phase) * Math.exp(-t * 3.6);
    const punch = (rand() * 2 - 1) * Math.exp(-t * 35);
    lp = lp + 0.12 * (punch - lp);
    const attack = Math.min(1, t / 0.004);
    out[i] = Math.tanh((sub * 1.35 + lp * 0.9) * attack) * 0.85;
  }
  return out;
}

function synthChime() {
  const duration = 0.95;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  const freqs = [523.25, 659.25, 783.99, 1174.66]; // C5 major 9
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let sum = 0;
    for (let k = 0; k < freqs.length; k++) {
      const start = k * 0.045;
      if (t >= start) {
        const lt = t - start;
        const env = Math.min(1, lt / 0.008) * Math.exp(-lt * 4.2);
        sum += Math.sin(2 * Math.PI * freqs[k] * lt) * env * 0.28;
      }
    }
    out[i] = sum * 0.85;
  }
  return out;
}

export function generateAllSfx() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = {
    "whoosh.wav": synthWhoosh(0.45, 2400, 0.35),
    "whoosh-soft.wav": synthWhoosh(0.65, 1100, 0.72),
    "pop.wav": synthPop(),
    "ding.wav": synthDing(),
    "riser.wav": synthRiser(),
    "click.wav": synthClick(),
    "boom.wav": synthBoom(),
    "chime.wav": synthChime(),
  };

  const generated = [];
  for (const [name, samples] of Object.entries(files)) {
    const full = path.join(OUT_DIR, name);
    writeWav(full, samples);
    generated.push(`public/sfx/${name}`);
  }
  return generated;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (isDirectRun) {
  const generated = generateAllSfx();
  console.log(JSON.stringify({ ok: true, count: generated.length, files: generated }, null, 2));
}
