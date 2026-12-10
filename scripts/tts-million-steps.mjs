// Generates two warm contrasting neural voices using cached Kokoro-82M:
// 1. Leo (am_michael — expressive warm male storytelling voice)
// 2. Grandma Rose (bf_emma — gentle warm grandmother voice)
// Target: ~43s spoken dialogue + 1.8s silence + 3.6s CTA = ~49-51s total.
import fs from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";

const LINES_LEO_A = [
  { text: "In this world, you're born with one million steps.", pause: 0.14 },
  { text: "Today, I only have three left.", pause: 0.28 },
  { text: "When your counter hits zero, you don't die.", pause: 0.16 },
  { text: "You freeze right where you stand, forever.", pause: 0.26 },
  { text: "Most people save their steps for decades.", pause: 0.18 },
  { text: "I burned mine running away after a stupid fight.", pause: 0.26 },
  { text: "Across the street is my grandma's porch.", pause: 0.18 },
  { text: "She's standing outside, waiting for me.", pause: 0.2 },
  { text: "Her counter says two.", pause: 0.16 },
];

const LINES_GRANDMA = [
  { text: "Leo, don't move! Save your steps, sweetheart. I'm coming to you.", pause: 0.0 },
];

const LINES_LEO_B = [
  { text: "She stepped off the porch.", pause: 0.18 },
  { text: "One. Zero.", pause: 0.34 },
  { text: "She froze halfway across the street, arms still reaching for me.", pause: 0.28 },
  { text: "Wait. Why did she only have two steps left?", pause: 0.26 },
  { text: "Then I saw the glowing footprints behind her.", pause: 0.26 },
  { text: "She spent her last thousand steps walking the entire town in the rain, looking for me.", pause: 0.36 },
  { text: "I looked down at my chest. Three steps.", pause: 0.26 },
  { text: "Just enough.", pause: 0.32 },
  { text: "Three. Two. One. Zero.", pause: 0.0 },
];

function trimSilence(samples, sr, threshold = 0.012) {
  let start = 0;
  let end = samples.length - 1;
  while (start < samples.length && Math.abs(samples[start]) < threshold) start++;
  while (end > start && Math.abs(samples[end]) < threshold) end--;
  const pad = Math.round(0.025 * sr);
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
    if (/[.!?…]$/.test(tok)) w += 3.2;
    else if (/,$/.test(tok)) w += 1.6;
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
  let cursorSec = 0.06;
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
  const gain = 0.92 / peak;
  for (let i = 0; i < merged.length; i++) merged[i] *= gain;

  writeMonoWav(outWav, merged, sr);
  fs.mkdirSync(path.dirname(outWordsJson), { recursive: true });
  fs.writeFileSync(outWordsJson, JSON.stringify({ durationSec: Math.round((merged.length / sr) * 1000) / 1000, words }, null, 2));
  return { durationSec: Math.round((merged.length / sr) * 1000) / 1000, wordCount: words.length };
}

async function main() {
  console.log("Loading cached Kokoro-82M TTS...");
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
    dtype: "q8",
    device: "cpu",
  });

  const avail = Object.keys(tts.voices || {});
  const leoVoice = avail.includes("am_michael") ? "am_michael" : avail.includes("am_adam") ? "am_adam" : "af_heart";
  const grandmaVoice = avail.includes("bf_emma") ? "bf_emma" : avail.includes("af_bella") ? "af_bella" : "af_heart";
  console.log(`Using voices -> Leo: ${leoVoice}, Grandma: ${grandmaVoice}`);

  console.log("Rendering Leo Part A...");
  const a = await renderTake(tts, LINES_LEO_A, leoVoice, 1.07, "public/voz/ms-leo-a.wav", "public/voz/words/ms-leo-a.json");
  console.log("Rendering Grandma Rose...");
  const g = await renderTake(tts, LINES_GRANDMA, grandmaVoice, 1.0, "public/voz/ms-grandma.wav", "public/voz/words/ms-grandma.json");
  console.log("Rendering Leo Part B...");
  const b = await renderTake(tts, LINES_LEO_B, leoVoice, 1.04, "public/voz/ms-leo-b.wav", "public/voz/words/ms-leo-b.json");

  console.log(JSON.stringify({ ok: true, leoVoice, grandmaVoice, leoA: a, grandma: g, leoB: b }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
