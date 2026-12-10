// Voz "do outro lado do vidro da porta": passa-baixa suave (~2,6 kHz, mantém o sussurro inteligível),
// passa-alta 200 Hz e um eco curto de varanda (45 ms). Normaliza para 0,75.
// usage: node scripts/glass-filter.mjs <in.wav (pcm16 mono)> <out.wav>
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
const y = biquad(biquad(biquad(x, "lp", 2600), "lp", 3200), "hp", 200);
const z = new Float32Array(n);
const d = Math.round(0.045 * sr);
for (let i = 0; i < n; i++) z[i] = y[i] + (i >= d ? 0.22 * y[i - d] : 0);
let peak = 0;
for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(z[i]));
const g = 0.75 / peak;
const o = Buffer.alloc(44 + n * 2);
o.write("RIFF", 0); o.writeUInt32LE(36 + n * 2, 4); o.write("WAVE", 8); o.write("fmt ", 12);
o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22); o.writeUInt32LE(sr, 24);
o.writeUInt32LE(sr * 2, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write("data", 36); o.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, z[i] * g)) * 32767), 44 + i * 2);
fs.writeFileSync(out, o);
console.log(`glass: ${(n / sr).toFixed(2)}s -> ${out}`);
