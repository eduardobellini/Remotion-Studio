// Local neural voice generator using Kokoro-82M (kokoro-js, voice: am_fenrir).
// Synthesizes sentence by sentence, trims silence, inserts exact dramatic pauses,
// writes crisp 24kHz mono WAV + tightly aligned word-level timestamps JSON.
// Usage: node scripts/tts-kokoro.mjs
import fs from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";

const LINES_LUCAS = [
  { text: "My building only has one basement.", pause: 0.2 },
  { text: "Yet inside the elevator, there is a worn button labeled B two.", pause: 0.34 },
  { text: "Nobody ever presses it.", pause: 0.2 },
  { text: "They say if you ride alone at night, it takes you down there by itself.", pause: 0.36 },
  { text: "Last night I got home late.", pause: 0.18 },
  { text: "I had cut my left hand earlier, so I wrapped it in a white bandage.", pause: 0.3 },
  { text: "I pressed floor seven.", pause: 0.22 },
  { text: "Then the ceiling light flickered blue.", pause: 0.22 },
  { text: "Seven went dark, and B two lit up on its own.", pause: 0.38 },
  { text: "The elevator dropped.", pause: 0.22 },
  { text: "Seven. Four. One. Basement one... B two.", pause: 0.44 },
  { text: "When the doors slid open, I froze.", pause: 0.24 },
  { text: "It wasn't a parking garage. It was my seventh floor.", pause: 0.24 },
  { text: "Same walls. Same red carpet.", pause: 0.3 },
  { text: "Except standing outside, waiting for the elevator, was me.", pause: 0.36 },
  { text: "Smiling. Holding the brass key to apartment seven oh four.", pause: 0.3 },
  { text: "He raised his left hand to wave.", pause: 0.38 },
  { text: "Completely bare. No bandage.", pause: 0.52 },
  { text: "The elevator can't copy a fresh wound.", pause: 0.22 },
  { text: "It came down to switch places with me.", pause: 0.38 },
  { text: "I slammed the close button and shot back up to seven.", pause: 0.22 },
  { text: "The hallway light turned warm again.", pause: 0.26 },
  { text: "I sprinted to my apartment door.", pause: 0.22 },
  { text: "Before my hand even touched the knob, my own voice screamed from inside.", pause: 0.0 },
];

const LINES_COPIA = [
  { text: "Mom, lock the door!", pause: 0.18 },
  { text: "The guy outside is not me!", pause: 0.0 },
];

function trimSilence(samples, sr, threshold = 0.012) {
  let start = 0;
  let end = samples.length - 1;
  while (start < samples.length && Math.abs(samples[start]) < threshold) start++;
  while (end > start && Math.abs(samples[end]) < threshold) end--;
  const pad = Math.round(0.03 * sr);
  start = Math.max(0, start - pad);
  end = Math.min(samples.length, end + pad);
  return samples.subarray(start, end);
}

function writeMonoWav(filePath, floatSamples, sampleRate) {
  const numSamples = floatSamples.length;
  const buf = Buffer.alloc(44 + numSamples * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + numSamples * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(numSamples * 2, 40);
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, floatSamples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buf);
}

function estimateWordsInSpan(text, spanStart, spanDur) {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const weights = tokens.map((tok) => {
    const clean = tok.replace(/[.,?!…]/g, "");
    let w = Math.max(2, clean.length);
    if (/[.!?…]$/.test(tok)) w += 3.5;
    else if (/,$/.test(tok)) w += 1.8;
    return w;
  });
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  const out = [];
  let acc = 0;
  for (let i = 0; i < tokens.length; i++) {
    const s = Math.round((spanStart + (acc / totalW) * spanDur) * 1000) / 1000;
    acc += weights[i];
    const e = Math.round((spanStart + (acc / totalW) * spanDur) * 1000) / 1000;
    out.push([tokens[i], s, Math.max(s + 0.05, e)]);
  }
  return out;
}

async function renderTake(tts, lines, voice, speed, outWav, outWordsJson) {
  const chunks = [];
  const words = [];
  let cursorSec = 0.08;
  let sr = 24000;
  chunks.push(new Float32Array(Math.round(cursorSec * sr)));

  for (const item of lines) {
    const res = await tts.generate(item.text, { voice, speed });
    sr = res.sampling_rate || 24000;
    const trimmed = trimSilence(res.audio, sr);
    const dur = trimmed.length / sr;
    words.push(...estimateWordsInSpan(item.text, cursorSec, dur));
    chunks.push(trimmed);
    cursorSec += dur;
    if (item.pause > 0) {
      chunks.push(new Float32Array(Math.round(item.pause * sr)));
      cursorSec += item.pause;
    }
  }

  const totalLen = chunks.reduce((a, c) => a + c.length, 0);
  const merged = new Float32Array(totalLen);
  let offset = 0;
  let peak = 0.001;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
    for (let i = 0; i < c.length; i++) {
      const a = Math.abs(c[i]);
      if (a > peak) peak = a;
    }
  }
  const gain = 0.85 / peak;
  for (let i = 0; i < merged.length; i++) merged[i] *= gain;

  writeMonoWav(outWav, merged, sr);
  fs.mkdirSync(path.dirname(outWordsJson), { recursive: true });
  fs.writeFileSync(outWordsJson, JSON.stringify(words));
  return { outWav, outWordsJson, durationSec: Math.round(cursorSec * 100) / 100, words: words.length, sr };
}

async function main() {
  console.log("[Kokoro] Loading cached Kokoro-82M (q8, cpu)...");
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
    dtype: "q8",
    device: "cpu",
  });

  const lucas = await renderTake(tts, LINES_LUCAS, "am_fenrir", 1.12, "public/voz/b2-lucas.wav", "public/voz/words/b2-lucas.json");
  const copia = await renderTake(tts, LINES_COPIA, "am_fenrir", 1.18, "public/voz/b2-copia-raw.wav", "public/voz/words/b2-copia.json");
  console.log(JSON.stringify({ ok: true, lucas, copia }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
