// Generates two distinct neural voices using cached Kokoro-82M:
// 1. Elena (af_heart — Grade A expressive female voice)
// 2. The Intercom Voice (am_onyx — deep eerie male voice, later passed through muffle-filter.mjs)
// Target duration: crisp ~43s voice + 2.2s total silence + 3.6s CTA = ~49-51s total!
import fs from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";

const LINES_ELENA = [
  { text: "My building only has seven floors.", pause: 0.16 },
  { text: "So why has my elevator been going up for three minutes?", pause: 0.28 },
  { text: "It's already past floor twenty four.", pause: 0.22 },
  { text: "I got in after a fight with my mom, just wanting to go home.", pause: 0.22 },
  { text: "My phone died. No signal.", pause: 0.22 },
  { text: "Then the mirror behind me started fogging up from the inside.", pause: 0.26 },
  { text: "Two pale handprints slammed against the glass.", pause: 0.28 },
  { text: "That's when the red emergency speaker crackled on.", pause: 0.2 }, // intercom line 1 follows!
  // --- split marker 1 ---
  { text: "How did it know my name?", pause: 0.22 },
  { text: "I mashed the close button as hard as I could.", pause: 0.2 },
  { text: "Forty seven. Forty eight. Forty nine.", pause: 0.24 },
  { text: "Every time I hit close, the floor number jumped faster.", pause: 0.24 },
  { text: "Then I looked back at the fog on the mirror.", pause: 0.26 },
  { text: "Those handprints weren't trying to grab me. They wrote two words.", pause: 0.26 },
  { text: "Don't press.", pause: 0.36 },
  { text: "I ripped open the intercom panel. Empty. No wires. Dead for years.", pause: 0.28 },
  { text: "The voice wasn't saving me. Every press pulled me higher to it.", pause: 0.32 },
  { text: "Floor fifty. The steel doors slid open.", pause: 0.0 },
];

const LINES_INTERCOM = [
  { text: "Elena, listen to me! Don't let it stop at fifty! Keep pressing close!", pause: 0.0 },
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
  const gain = 0.86 / peak;
  for (let i = 0; i < merged.length; i++) merged[i] *= gain;

  writeMonoWav(outWav, merged, sr);
  fs.mkdirSync(path.dirname(outWordsJson), { recursive: true });
  fs.writeFileSync(outWordsJson, JSON.stringify(words));
  return { outWav, outWordsJson, durationSec: Math.round(cursorSec * 100) / 100, words: words.length };
}

async function main() {
  console.log("[Kokoro] Loading cached Kokoro-82M for Floor 50 (af_heart + am_onyx)...");
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
    dtype: "q8",
    device: "cpu",
  });

  const elenaA = await renderTake(
    tts,
    LINES_ELENA.slice(0, 8),
    "af_heart",
    1.15,
    "public/voz/f50-elena-a.wav",
    "public/voz/words/f50-elena-a.json",
  );
  const intercom = await renderTake(
    tts,
    LINES_INTERCOM,
    "am_onyx",
    1.12,
    "public/voz/f50-intercom-raw.wav",
    "public/voz/words/f50-intercom.json",
  );
  const elenaB = await renderTake(
    tts,
    LINES_ELENA.slice(8),
    "af_heart",
    1.18,
    "public/voz/f50-elena-b.wav",
    "public/voz/words/f50-elena-b.json",
  );

  console.log(JSON.stringify({ ok: true, elenaA, intercom, elenaB }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
