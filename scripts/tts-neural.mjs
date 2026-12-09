// Synthesizes natural PT-BR/EN neural voice (edge-tts-universal) + exact word-level timestamps.
// Usage: node scripts/tts-neural.mjs <voice> <rate> <pitch> <textFile> <outMp3> <outWordsJson>
import fs from "node:fs";
import path from "node:path";
import { EdgeTTS } from "edge-tts-universal";

async function main() {
  const [voice, rate, pitch, textFile, outMp3, outWordsJson] = process.argv.slice(2);
  if (!voice || !textFile || !outMp3) {
    console.error("Usage: node scripts/tts-neural.mjs <voice> <rate> <pitch> <textFile> <outMp3> <outWordsJson>");
    process.exit(1);
  }

  const text = fs.readFileSync(textFile, "utf8").trim();
  const tts = new EdgeTTS(text, voice, { rate: rate || "+0%", pitch: pitch || "+0Hz" });
  const result = await tts.synthesize();
  const buf = Buffer.from(await result.audio.arrayBuffer());

  if (buf.length === 0) {
    throw new Error("No audio received from EdgeTTS");
  }

  const words = (result.subtitle || []).map((w) => {
    const start = Math.round(((w.offset || 0) / 1e7) * 1000) / 1000;
    const dur = Math.round(((w.duration || 0) / 1e7) * 1000) / 1000;
    return [w.text, start, Math.round((start + dur) * 1000) / 1000];
  });

  fs.mkdirSync(path.dirname(outMp3), { recursive: true });
  fs.writeFileSync(outMp3, buf);

  if (outWordsJson) {
    fs.mkdirSync(path.dirname(outWordsJson), { recursive: true });
    fs.writeFileSync(outWordsJson, JSON.stringify(words));
  }

  const lastEnd = words.length ? words[words.length - 1][2] : 0;
  console.log(
    JSON.stringify({ ok: true, outMp3, outWordsJson, bytes: buf.length, wordCount: words.length, durationSec: lastEnd }, null, 2),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
