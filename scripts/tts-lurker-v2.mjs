// Generates reactive, raw real-time panic narration for "The Lurker V2":
// 1. Sam (am_adam — live panicked reactions, NOT a dry summary!)
// 2. The Lurker / Future Sam (am_onyx — through-glass eerie whisper)
import fs from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";

const LINES_SAM_A = [
  { text: "Whoa, wait a second. That tall yellow guy in the top hat has been behind me for three blocks.", pause: 0.16 },
  { text: "Every time I glance back, he freezes like a statue.", pause: 0.18 },
  { text: "Nah, screw this. I'm cutting through this alley to lose him.", pause: 0.2 },
  { text: "Come on, come on! I can still hear footsteps!", pause: 0.18 },
  { text: "Wait. Look back. Nothing. Empty alley. Yes! I lost him!", pause: 0.22 },
  { text: "Wait, WHAT?! He cut me off! How did he beat me to the corner?!", pause: 0.16 },
  { text: "Run, run, run!", pause: 0.18 },
  { text: "My hands are shaking, come on key, get in! Got it! Lock it, lock it!", pause: 0.22 },
  { text: "Oh my god, I made it.", pause: 0.22 },
  { text: "Wait. Why isn't he breaking in? He's pointing inside my house! And whispering my name.", pause: 0.14 },
];

const LINES_LURKER = [
  { text: "Sam... get out of there... look at the kitchen...", pause: 0.0 },
];

const LINES_SAM_B = [
  { text: "Wait, he's lifting the hat! That's MY face! Older, and scarred!", pause: 0.24 },
  { text: "And this note under the door! Don't go inside. He's already in the kitchen. Signed, you, twenty twenty nine.", pause: 0.26 },
  { text: "Oh no. He wasn't chasing me. He was trying to keep me out.", pause: 0.26 },
  { text: "Wait. The kitchen door just opened.", pause: 0.0 },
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

function applyGlassWhisper(samples, sr) {
  const out = new Float32Array(samples.length);
  let lp = 0;
  const delaySamples = Math.round(0.085 * sr);
  for (let i = 0; i < samples.length; i++) {
    lp = lp * 0.72 + samples[i] * 0.28;
    const echo = i >= delaySamples ? out[i - delaySamples] * 0.28 : 0;
    out[i] = lp * 0.95 + echo;
  }
  return out;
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
    if (/[.!?…]$/.test(tok)) w += 3.0;
    else if (/,$/.test(tok)) w += 1.5;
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

async function renderTake(tts, lines, voice, speed, outWav, outWordsJson, glassFx = false) {
  const chunks = [];
  const words = [];
  let cursorSec = 0.05;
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
  let merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  if (glassFx) merged = applyGlassWhisper(merged, sr);

  let peak = 0.001;
  for (let i = 0; i < merged.length; i++) {
    const a = Math.abs(merged[i]);
    if (a > peak) peak = a;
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

  console.log("Rendering Sam V2 Part A...");
  const a = await renderTake(tts, LINES_SAM_A, "am_adam", 1.12, "public/voz/lk2-sam-a.wav", "public/voz/words/lk2-sam-a.json");
  console.log("Rendering Lurker V2 whisper...");
  const l = await renderTake(tts, LINES_LURKER, "am_onyx", 0.94, "public/voz/lk2-lurker.wav", "public/voz/words/lk2-lurker.json", true);
  console.log("Rendering Sam V2 Part B...");
  const b = await renderTake(tts, LINES_SAM_B, "am_adam", 1.08, "public/voz/lk2-sam-b.wav", "public/voz/words/lk2-sam-b.json");

  console.log(JSON.stringify({ ok: true, samA: a, lurker: l, samB: b }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
