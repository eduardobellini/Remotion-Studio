// Brings a rendered MP4 to -14 LUFS (look-ahead limiter, sample peak <= -1.5 dBFS); video stream is copied untouched.
// usage: node scripts/loudness.mjs out/Video.mp4 [targetLufs=-14]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const file = process.argv[2];
const target = Number(process.argv[3] ?? -14);
if (!file || !fs.existsSync(file) || !Number.isFinite(target)) throw new Error("usage: node scripts/loudness.mjs <video.mp4> [targetLufs]");
const SR = 48000;
const CEIL = 10 ** (-1.5 / 20);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loud-"));
const ff = (...a) => execFileSync(process.execPath, ["node_modules/@remotion/cli/remotion-cli.js", "ffmpeg", "-y", "-loglevel", "error", ...a], { stdio: "inherit" });

function decode(src) {
  const wav = path.join(dir, "in.wav");
  ff("-i", src, "-vn", "-ac", "2", "-ar", String(SR), "-c:a", "pcm_s16le", wav);
  const b = fs.readFileSync(wav);
  const o = b.indexOf("data") + 8;
  const n = (b.length - o) >> 2;
  const ch = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) ch[c][i] = b.readInt16LE(o + i * 4 + c * 2) / 32768;
  return ch;
}
/** integrated loudness, ITU-R BS.1770 (K-weighting at 48 kHz, gated) */
function lufs(ch) {
  const n = ch[0].length;
  const E = new Float64Array(n);
  const K = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
  for (const x0 of ch) {
    const z = [[0, 0], [0, 0]];
    for (let i = 0; i < n; i++) {
      let x = x0[i];
      for (let j = 0; j < 2; j++) {
        const q = K[j];
        const y = q[0] * x + z[j][0];
        z[j][0] = q[1] * x - q[3] * y + z[j][1];
        z[j][1] = q[2] * x - q[4] * y;
        x = y;
      }
      E[i] += x * x;
    }
  }
  const L = (e) => -0.691 + 10 * Math.log10(e);
  const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
  let blocks = [];
  for (let s = 0; s + 19200 <= n; s += 4800) {
    let e = 0;
    for (let i = s; i < s + 19200; i++) e += E[i];
    blocks.push(e / 19200);
  }
  blocks = blocks.filter((e) => L(e) > -70);
  const rel = L(mean(blocks)) - 10;
  return L(mean(blocks.filter((e) => L(e) > rel)));
}
/** gain + limiter: 4 ms look-ahead, 80 ms release */
function limit(ch, gain) {
  const n = ch[0].length;
  const look = 192;
  const env = new Float32Array(n);
  const rel = Math.exp(-1 / (0.08 * SR));
  for (let i = 0; i < n; i++) {
    const p = Math.max(Math.abs(ch[0][i]), Math.abs(ch[1][i])) * gain;
    env[i] = p > CEIL ? CEIL / p : 1;
  }
  // minimum over the next `look` samples (monotonic queue), smooth release, then averaged attack
  const min = new Float32Array(n);
  const q = new Int32Array(n);
  let h = 0;
  let t = 0;
  for (let i = n - 1; i >= 0; i--) {
    while (t > h && env[q[t - 1]] >= env[i]) t--;
    q[t++] = i;
    while (q[h] > i + look) h++;
    min[i] = env[q[h]];
  }
  let g = 1;
  for (let i = 0; i < n; i++) {
    g = Math.min(min[i], 1 - (1 - g) * rel);
    min[i] = g;
  }
  const out = [new Float32Array(n), new Float32Array(n)];
  let sum = look;
  for (let i = 0; i < n; i++) {
    sum += min[i] - (i >= look ? min[i - look] : 1);
    const k = gain * Math.min(1, sum / look);
    for (let c = 0; c < 2; c++) out[c][i] = Math.max(-CEIL, Math.min(CEIL, ch[c][i] * k));
  }
  return out;
}

const src = decode(file);
const before = lufs(src);
let db = target - before;
let out = src;
for (let k = 0; k < 6; k++) {
  out = limit(src, 10 ** (db / 20));
  const err = target - lufs(out);
  if (Math.abs(err) < 0.1) break;
  db += err;
}
const n = out[0].length;
const buf = Buffer.alloc(44 + n * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) buf.writeInt16LE(Math.round(out[c][i] * 32767), 44 + i * 4 + c * 2);
const wav = path.join(dir, "out.wav");
fs.writeFileSync(wav, buf);
const tmp = path.join(dir, "out.mp4");
ff("-i", file, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp);
const check = decode(tmp);
const after = lufs(check);
let peak = 0;
for (const c of check) for (const x of c) peak = Math.max(peak, Math.abs(x));
if (Math.abs(after - target) > 1) throw new Error(`result ${after.toFixed(1)} LUFS is off target; ${file} left unchanged`);
fs.copyFileSync(tmp, file);
fs.rmSync(dir, { recursive: true, force: true });
console.log(`${file}: ${before.toFixed(1)} -> ${after.toFixed(1)} LUFS (gain ${db.toFixed(1)} dB, peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS)`);
