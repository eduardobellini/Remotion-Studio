// Efeito de fita cassete numa voz: passa-banda (350–3200 Hz), leve saturação, wow/flutter e chiado.
// usage: node scripts/tape-filter.mjs <in.wav (pcm16 mono)> <out.wav>
import fs from "node:fs";
const [inp, out] = process.argv.slice(2);
const b = fs.readFileSync(inp);
let off = 12, dataOff = 0, dataLen = 0, sr = 44100;
while (off < b.length) {
  const id = b.toString("ascii", off, off + 4);
  const len = b.readUInt32LE(off + 4);
  if (id === "fmt ") sr = b.readUInt32LE(off + 12);
  if (id === "data") { dataOff = off + 8; dataLen = len; break; }
  off += 8 + len;
}
const n = dataLen / 2;
const x = new Float32Array(n);
for (let i = 0; i < n; i++) x[i] = b.readInt16LE(dataOff + i * 2) / 32768;
const biquad = (sig, type, f, q = 0.707) => {
  const w = (2 * Math.PI * f) / sr, a = Math.sin(w) / (2 * q), c = Math.cos(w);
  let b0, b1, b2;
  if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; } else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
  const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  const y = new Float32Array(sig.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < sig.length; i++) {
    const v = (b0 * sig[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = sig[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
};
let y = biquad(biquad(biquad(x, "hp", 350), "hp", 350), "lp", 3200);
y = biquad(y, "lp", 3600);
// wow/flutter: tiny modulated delay
const z = new Float32Array(n);
for (let i = 0; i < n; i++) {
  const t = i / sr;
  const d = 0.0015 * sr * (1 + 0.6 * Math.sin(2 * Math.PI * 0.7 * t) + 0.25 * Math.sin(2 * Math.PI * 6 * t));
  const j = i - d, j0 = Math.floor(j), fr = j - j0;
  z[i] = j0 >= 0 && j0 + 1 < n ? y[j0] * (1 - fr) + y[j0 + 1] * fr : 0;
}
// saturation + hiss
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
let peak = 0;
for (let i = 0; i < n; i++) { z[i] = Math.tanh(z[i] * 2.2) + rnd() * 0.012; peak = Math.max(peak, Math.abs(z[i])); }
const g = 0.9 / peak;
const o = Buffer.alloc(44 + n * 2);
o.write("RIFF", 0); o.writeUInt32LE(36 + n * 2, 4); o.write("WAVE", 8); o.write("fmt ", 12);
o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22); o.writeUInt32LE(sr, 24); o.writeUInt32LE(sr * 2, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34);
o.write("data", 36); o.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, z[i] * g)) * 32767), 44 + i * 2);
fs.writeFileSync(out, o);
console.log("ok", (n / sr).toFixed(2), "s");
