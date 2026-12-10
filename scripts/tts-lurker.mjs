// Generates two contrasting horror thriller voices using cached Kokoro-82M:
// 1. Sam (am_adam — crisp intense young male narrator)
// 2. The Lurker / Future Sam (am_onyx — deep gravelly voice, softly muffled as through glass!)
// Target: ~43s spoken audio + 2.0s total silence + 3.6s CTA = ~50-52s total.
import fs from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";

const LINES_SAM_A = [
  { text: "In this town, there's a tall yellow creature in a black top hat.", pause: 0.16 },
  { text: "It only moves when you aren't looking.", pause: 0.24 },
  { text: "And tonight, it followed me home.", pause: 0.26 },
  { text: "Every time I turned around, it froze completely still under the streetlamp.", pause: 0.24 },
  { text: "So I held up my phone camera to watch it behind me.", pause: 0.24 },
  { text: "One blink. It jumped thirty feet closer.", pause: 0.26 },
  { text: "I sprinted straight to my front porch, slammed the door, and locked it.", pause: 0.26 },
  { text: "Then something slid a crumpled note under the door.", pause: 0.24 },
  { text: "Through the frosted glass, the Lurker wasn't breaking in.", pause: 0.22 },
  { text: "It was pointing behind me, whispering through the window.", pause: 0.16 },
];

const LINES_LURKER = [
  { text: "Sam... don't stay inside... look at the kitchen...", pause: 0.0 },
];

const LINES_SAM_B = [
  { text: "How did it know my name?", pause: 0.24 },
  { text: "Slowly, it raised its black top hat off its face.", pause: 0.28 },
  { text: "My blood froze. It had my eyes. My face. Just older and scarred.", pause: 0.3 },
  { text: "I looked down at the note in my own handwriting.", pause: 0.24 },
  { text: "Don't go inside. He's already in the kitchen. Signed, you, twenty twenty nine.", pause: 0.32 },
  { text: "It wasn't hunting me. It was trying to stop me from coming home.", pause: 0.32 },
  { text: "Behind me, the kitchen door slowly creaked open.", pause: 0.0 },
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

// Gentle through-the-glass eerie whisper filter (low-pass + slight eerie slapback echo)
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

async function renderTake(tts, lines, voice, speed, outWav, outWordsJson, glassFx = false) {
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

  const avail = Object.keys(tts.voices || {});
  const samVoice = avail.includes("am_adam") ? "am_adam" : avail.includes("bm_george") ? "bm_george" : "am_michael";
  const lurkerVoice = avail.includes("am_onyx") ? "am_onyx" : "bm_george";
  console.log(`Using voices -> Sam: ${samVoice}, Lurker: ${lurkerVoice}`);

  console.log("Rendering Sam Part A...");
  const a = await renderTake(tts, LINES_SAM_A, samVoice, 1.08, "public/voz/lk-sam-a.wav", "public/voz/words/lk-sam-a.json");
  console.log("Rendering Lurker through-glass whisper...");
  const l = await renderTake(tts, LINES_LURKER, lurkerVoice, 0.92, "public/voz/lk-lurker.wav", "public/voz/words/lk-lurker.json", true);
  console.log("Rendering Sam Part B...");
  const b = await renderTake(tts, LINES_SAM_B, samVoice, 1.06, "public/voz/lk-sam-b.wav", "public/voz/words/lk-sam-b.json");

  console.log(JSON.stringify({ ok: true, samVoice, lurkerVoice, samA: a, lurker: l, samB: b }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
