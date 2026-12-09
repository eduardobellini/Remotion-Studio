// "The Letter She Never Sent" — monta projects/the-letter.json intercalando as duas vozes:
// June (narradora, public/voz/letter-june.mp3) e a avó lendo a carta (public/voz/letter-avo.mp3).
// Silêncio de ~1,3 s antes de "I loved you before I met you.".
// beats de cada cena: [ação, ...tempos em que cada linha da carta aparece] (relativos à cena).
// usage: node scripts/build-letter.mjs
import fs from "node:fs";

const load = (who) => JSON.parse(fs.readFileSync(`public/voz/words/letter-${who}.json`, "utf8")).map(([text, start, end]) => ({ who, text, start, end }));
const SRC = { june: load("june"), avo: load("avo") };
const r3 = (n) => Math.round(n * 1000) / 1000;

// [who, srcStart, srcEnd, gapAfter]
const SEGS0 = [
  ["june", 0.16, 14.24, 0.45],
  ["avo", 0.16, 3.8, 0.35],
  ["avo", 4.48, 9.16, 0.45],
  ["june", 14.64, 18.08, 0.4],
  ["avo", 9.2, 12.76, 0.45],
  ["june", 18.16, 22.92, 1.3], // silence before the last line of the letter
  ["avo", 13.28, 15.2, 0.8],
  ["june", 23.2, 27.52, 0],
];

let T = 0.3;
const words = [];
const SEGS = SEGS0.map(([who, s, e, gap]) => {
  const all = SRC[who];
  const next = all.find((w) => w.start > e + 0.01);
  const trim = Math.max(0, s - 0.06);
  const stop = Math.min(e + 0.22, next ? next.start - 0.03 : e + 0.4);
  const dur = r3(stop - trim);
  for (const w of all) if (w.start >= s - 0.01 && w.end <= e + 0.01) words.push({ who, text: w.text, start: r3(T + w.start - trim), end: r3(T + w.end - trim) });
  const seg = { who, trim: r3(trim), dur, at: r3(T) };
  T += dur + gap;
  return seg;
});

const clean = (s) => s.replace(/[.,?!:"…“”]/g, "");
const idx = (who, word, n = 1) => {
  let c = 0;
  for (let i = 0; i < words.length; i++) if (words[i].who === who && clean(words[i].text) === word && ++c === n) return i;
  throw new Error(`anchor not found: ${who}:${word}#${n}`);
};
const at = (who, word, n = 1) => words[idx(who, word, n)].start;
const endOf = (who, word, n = 1) => words[idx(who, word, n)].end;
const cut = (who, word, n = 1) => {
  const i = idx(who, word, n);
  return i === 0 ? 0 : (words[i - 1].end + words[i].start) / 2;
};

const D = 0.8;
const END = endOf("june", "me");
const CTA = END + 0.6;
const TOTAL = r3(CTA + 5.2);

// times each letter line appears (global)
const LINE_T = [at("avo", "By"), at("avo", "libraries"), at("avo", "You're"), at("avo", "You"), at("avo", "on"), at("avo", "And"), at("avo", "that"), at("avo", "I"), endOf("avo", "you", 3) + 0.5];

// [cut, shot, name, faces, actionBeat(abs|null), overlays]
const plan = [
  [0, "lib-wide", "Gancho: cartas nos livros", { june: "neutral" }, null, [
    { type: "hook", at: 0.15, until: cut("june", "has") + 1.2, position: "upper-third", eyebrow: "THE LIBRARY", title: "Every book here hides a letter.", highlightWord: "letter.", sfx: "chime" },
  ]],
  [cut("june", "has"), "shelf-letters", "Cartas escondidas", {}, null, []],
  [cut("june", "Today"), "envelope-name", "Com o meu nome", { june: "surprised" }, null, []],
  [cut("june", "For"), "envelope-inscription", "For my granddaughter", { june: "surprised" }, at("june", "For"), []],
  [cut("june", "I", 2), "june-face", "Fiz 14 hoje", { june: "hopeful" }, null, []],
  [cut("june", "I", 3), "empty-chair", "Nunca conheci a avo", { june: "sad" }, null, []],
  [cut("avo", "By"), "letter-open", "A carta (voz da avo)", { june: "shy" }, null, []],
  [cut("avo", "You're"), "june-sweater", "Sueter bege", { june: "surprised" }, at("avo", "beige"), []],
  [cut("avo", "You"), "blue-book", "Livro azul, 3a prateleira", { june: "surprised" }, null, []],
  [cut("june", "She"), "flashback-writing", "Flashback: mesma mesa", { gran: "gentle" }, null, []],
  [cut("june", "Decades"), "flashback-hand", "Decadas atras", { gran: "gentle" }, null, []],
  [cut("avo", "And"), "window-sun", "O sol na janela", {}, null, []],
  [cut("june", "I", 4), "june-look-up", "Olhei pra cima", { june: "surprised" }, at("june", "looked"), []],
  [cut("june", "It"), "clock-four", "Quatro horas", {}, at("june", "four"), []],
  [cut("june", "She", 2), "two-eras", "Antes de eu nascer", { june: "smile-cry", gran: "gentle" }, null, []],
  [endOf("june", "born") + 0.5, "last-line", "I loved you before I met you", {}, null, []],
  [cut("june", "I", 6), "pocket", "Carta no bolso", { june: "smile-cry" }, at("june", "pocket"), []],
  [cut("june", "and"), "book-back", "Livro de volta", {}, at("june", "back"), []],
  [END + 0.35, "end-wide", "Final + CTA", { june: "happy" }, null, [
    { type: "cta", at: CTA, until: TOTAL - 0.1, position: "top", title: "Some people love you before they even meet you.", highlightWord: "love", subtitle: "Send this to someone you miss.", buttonText: "Send it ♥", sfx: "chime" },
  ]],
];

const transitions = ["cross-blur", "morph-zoom", "smooth-fade", "cross-blur", "smooth-fade", "morph-zoom", "cross-blur", "whip-up", "smooth-fade", "cross-blur", "smooth-fade", "whip-up", "morph-zoom", "smooth-fade", "smooth-fade", "cross-blur", "morph-zoom", "smooth-fade"];
const transSfx = (i) => (i === 8 || i === 14 ? [null, 0] : ["whoosh-soft", 0.07]);

const scenes = plan.map(([c, shot, name, faces, action, ovs], i) => {
  const start = i === 0 ? 0 : c - D / 2;
  const end = i + 1 < plan.length ? plan[i + 1][0] + D / 2 : TOTAL;
  const beats = [action === null ? -999 : r3(action - start), ...LINE_T.map((x) => r3(x - start))];
  const scene = {
    id: `s${String(i + 1).padStart(2, "0")}`,
    name,
    durationSec: r3(end - start),
    proceduralBackground: { preset: "letter-3d", shot, speed: 1, faces, beats },
    overlays: ovs.map(({ at: a, until, ...o }, k) => ({ id: `o${i + 1}-${k + 1}`, startSec: r3(Math.max(0, a - start)), durationSec: r3(Math.max(0.6, until - a)), animation: "pop", ...o })),
  };
  if (i > 0) {
    const [sfx, vol] = transSfx(i - 1);
    scene.transition = { type: transitions[i - 1], durationSec: D, ...(sfx ? { sfx, sfxVolume: vol } : {}) };
  }
  return scene;
});

const EMPH = new Set(["letter", "name", "granddaughter", "fourteen", "today", "never", "grandmother", "boring", "beige", "sweater", "blue", "third", "same", "Decades", "sun", "window", "four", "o'clock", "born", "loved", "met", "pocket", "me"]);
const caps = words.map((w) => ({ text: w.text.replace("fourteen", "14").replace("four", "4"), startSec: w.start, endSec: w.end, ...(EMPH.has(clean(w.text)) ? { emphasis: true } : {}) }));

const vo = SEGS.map(({ who, trim, dur, at: a }) => ({
  src: `voz/letter-${who}.mp3`,
  startSec: a,
  trimStartSec: trim,
  durationSec: dur,
  volume: who === "avo" ? 1.05 : 1,
  fadeInSec: 0.03,
  fadeOutSec: 0.08,
}));

const project = {
  version: "1.0",
  title: "The Letter She Never Sent",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#E0A94A", secondaryColor: "#2357C4", accentColor: "#FACC15", backgroundColor: "#1A0F08", surfaceColor: "#2A1A0E", textColor: "#FFF8EC", mutedTextColor: "#F1DFC0" },
  look: { preset: "warm-film", brightness: 1.05, contrast: 1.04, saturation: 1.05, vignette: 0.35, filmGrain: 0.05, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "cross-blur", defaultTransitionDurationSec: D, overrideCuts: false, cameraDrift: 0.5 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: caps },
  audio: {
    voiceover: vo,
    music: { src: "music/letter-trilha.wav", volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 1.5, ducking: { enabled: true, duckToVolume: 0.6, attackSec: 0.2, releaseSec: 0.5 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/the-letter.json", JSON.stringify(project, null, 2));

console.log(
  JSON.stringify({
    total: TOTAL,
    scenes: scenes.map((s, i) => `${s.proceduralBackground.shot}@${r3(i === 0 ? 0 : plan[i][0] - D / 2)}(${s.durationSec})`).join(" "),
    // mix: total env letter clock silStart silEnd bookBack cta
    mixArgs: [TOTAL, r3(at("june", "Today")), r3(at("avo", "By") - 0.3), r3(cut("june", "It")), r3(endOf("june", "born") + 0.1), r3(at("avo", "I") - 0.05), r3(at("june", "back")), r3(CTA)].join(" "),
  }),
);
