// "Inside his head" voice: slightly softer highs + short, wide, dark reverb. Keeps every timing and the original loudness.
// usage: node scripts/mind-filter.mjs <in.wav pcm16 (mono or stereo)> <out.wav>
import fs from "node:fs";
const [inp, out] = process.argv.slice(2);
if (!inp || !out) throw new Error("usage: node scripts/mind-filter.mjs <in.wav> <out.wav>");
const b = fs.readFileSync(inp);
let off = 12, dataOff = 0, dataLen = 0, sr = 44100, ch = 1;
while (off < b.length) {
  const id = b.toString("ascii", off, off + 4);
  const len = b.readUInt32LE(off + 4);
  if (id === "fmt ") { ch = b.readUInt16LE(off + 10); sr = b.readUInt32LE(off + 12); }
  if (id === "data") { dataOff = off + 8; dataLen = Math.min(len, b.length - off - 8); break; }
  off += 8 + len + (len & 1);
}
const n = Math.floor(dataLen / 2 / ch);
const x = new Float32Array(n);
for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) x[i] += b.readInt16LE(dataOff + (i * ch + c) * 2) / 32768 / ch;
const lp = (s, f) => { const k = 1 - Math.exp((-2 * Math.PI * f) / sr); let y = 0; return s.map((v) => (y += k * (v - y))); };
/** Schroeder reverb: damped combs + all-passes; `sp` detunes the right side */
const verb = (s, sp) => {
  const o = new Float32Array(n);
  for (const ms of [23.1, 27.7, 31.9, 36.1]) {
    const d = Math.round(((ms + sp) / 1000) * sr);
    const buf = new Float32Array(d);
    let l = 0;
    for (let i = 0; i < n; i++) { const v = buf[i % d]; l += 0.35 * (v - l); buf[i % d] = s[i] + l * 0.72; o[i] += v / 4; }
  }
  for (const ms of [5.3, 1.9]) {
    const d = Math.round(((ms + sp * 0.2) / 1000) * sr);
    const buf = new Float32Array(d);
    for (let i = 0; i < n; i++) { const v = buf[i % d]; const y = v - 0.6 * o[i]; buf[i % d] = o[i] + 0.6 * y; o[i] = y; }
  }
  return o;
};
const soft = lp(x, 6000);
const send = lp(x, 2800);
const L = verb(send, 0), R = verb(send, 1.7);
let ex = 0, ey = 0;
for (let i = 0; i < n; i++) {
  const dry = 0.3 * x[i] + 0.7 * soft[i];
  ex += x[i] ** 2;
  L[i] = dry + 0.55 * L[i];
  R[i] = dry + 0.55 * R[i];
  ey += (L[i] ** 2 + R[i] ** 2) / 2;
}
const g = Math.sqrt(ex / ey);
const o = Buffer.alloc(44 + n * 4);
o.write("RIFF", 0); o.writeUInt32LE(36 + n * 4, 4); o.write("WAVE", 8); o.write("fmt ", 12);
o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(2, 22); o.writeUInt32LE(sr, 24);
o.writeUInt32LE(sr * 4, 28); o.writeUInt16LE(4, 32); o.writeUInt16LE(16, 34); o.write("data", 36); o.writeUInt32LE(n * 4, 40);
const q = (v) => Math.round(Math.max(-1, Math.min(1, v * g)) * 32767);
for (let i = 0; i < n; i++) { o.writeInt16LE(q(L[i]), 44 + i * 4); o.writeInt16LE(q(R[i]), 46 + i * 4); }
fs.writeFileSync(out, o);
console.log(`mind: ${(n / sr).toFixed(2)}s -> ${out}`);
