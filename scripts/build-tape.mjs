// "The Tape in Locker 13" — monta projects/tape-locker-13.json intercalando a Mia "ao vivo"
// (public/voz/tape-mia.mp3) e a voz dela na fita (public/voz/tape-fita.wav, com efeito de cassete).
// Calibragem (playbook 10.8): 4 perguntas até ~34 s, revelação "Check your pocket" / "In my handwriting",
// armário cheio de fitas, 3 s de silêncio total, "PART 2?" + votação PLAY / BURN IT.
// usage: node scripts/build-tape.mjs
import fs from "node:fs";

const load = (who) => JSON.parse(fs.readFileSync(`public/voz/words/tape-${who}.json`, "utf8")).map(([text, start, end]) => ({ who, text, start, end }));
const SRC = { mia: load("mia"), fita: load("fita") };
const FILE = { mia: "voz/tape-mia.mp3", fita: "voz/tape-fita.wav" };
const r3 = (n) => Math.round(n * 1000) / 1000;

// [who, srcStart, srcEnd, gapAfter]
const SEGS0 = [
  ["mia", 0.16, 5.32, 0.35],
  ["mia", 6.036, 9.52, 0.45],
  ["fita", 0.16, 1.52, 0.4],
  ["mia", 9.978, 11.56, 0.3],
  ["fita", 2.24, 6.12, 0.35],
  ["mia", 11.911, 13.76, 0.35],
  ["fita", 6.384, 9.56, 1.6], // the bell rings in this gap
  ["mia", 14.08, 16.88, 0.4],
  ["fita", 9.92, 13.36, 0.35],
  ["mia", 17.2, 19.0, 0.4],
  ["fita", 13.68, 14.8, 0.5],
  ["mia", 19.345, 23.6, 0],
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

const clean = (s) => s.replace(/\.\.\./g, "").replace(/[.,?!:"…]/g, "");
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

const D = 0.75;
const PLAY = at("mia", "play", 2);
const BELL = endOf("fita", "stairs") + 0.55;
const END = endOf("mia", "handwriting");
const LOCK = END + 0.3; // locker-tapes cut
const OPEN = LOCK + 0.45;
const TC = LOCK + 2.9; // tapes-close cut
const SIL = TC + 1.9; // total silence starts
const CTA = SIL + 3.0;
const TOTAL = r3(CTA + 4.6);

// [cut, shot, name, faces, beats(abs), overlays]
const plan = [
  [0, "hall-wide", "Gancho: a regra", {}, [], [
    { type: "hook", at: 0.15, until: cut("mia", "Tonight") - 0.15, position: "upper-third", eyebrow: "MY SCHOOL HAS ONE RULE", title: "Never play the tape in locker 13.", highlightWord: "tape", sfx: "boom" },
  ]],
  [cut("mia", "Tonight"), "tape-floor", "A fita no chao", {}, [], []],
  [cut("mia", "So"), "walkman-play", "Play", {}, [PLAY], []],
  [cut("fita", "Don't"), "walkman-reels", "Fita: Don't open the locker", {}, [], []],
  [cut("mia", "That's"), "mia-voice", "E a minha voz", { mia: "sad" }, [], []],
  [cut("fita", "I"), "mia-listen", "Gravei ontem", { mia: "surprised" }, [], []],
  [cut("fita", "You"), "from-inside-tape", "Voce nao vai lembrar (POV do armario)", {}, [], []],
  [cut("mia", "The"), "tape-label", "A etiqueta: amanha", {}, [], [
    { type: "callout", at: at("mia", "tomorrow"), until: cut("fita", "When") + 0.2, position: "top", title: "Today is DEC 8.", animation: "pop" },
  ]],
  [cut("fita", "When"), "locker13", "Quando o sinal tocar", {}, [], []],
  [cut("fita", "Don't", 2), "stairs-door", "Nao olhe a escada", {}, [], []],
  [endOf("fita", "stairs") + 0.25, "bell", "O sinal toca", {}, [BELL], []],
  [cut("mia", "It's"), "look-around", "Meia-noite", {}, [], []],
  [cut("fita", "You", 2), "run", "Terceira vez", { mia: "cry" }, [], [
    { type: "callout", at: at("fita", "third"), until: cut("mia", "My", 2) + 0.2, position: "top", title: "ATTEMPT #3", animation: "pop" },
  ]],
  [cut("mia", "My", 2), "shoes", "Sapatos com lama", { mia: "sad" }, [], []],
  [cut("fita", "Check"), "mia-pocket", "Olhe o bolso", { mia: "surprised" }, [at("fita", "pocket")], []],
  [cut("mia", "There"), "pocket-tape", "Minha letra", {}, [], []],
  [LOCK, "locker-tapes", "O armario abre sozinho", {}, [OPEN], []],
  [TC, "tapes-close", "Dezenas de fitas + silencio", {}, [SIL + 1.4], [
    { type: "cta", at: CTA, until: TOTAL - 0.1, position: "top", title: "Would you play the next one?", highlightWord: "play", subtitle: "Comment PLAY or BURN IT.", buttonText: "PART 2?", sfx: "boom" },
  ]],
];

const transitions = ["cross-blur", "morph-zoom", "smooth-fade", "whip-left", "cross-blur", "morph-zoom", "cross-blur", "whip-up", "smooth-fade", "whip-up", "whip-right", "whip-left", "cross-blur", "morph-zoom", "morph-zoom", "smooth-fade", "smooth-fade"];
const transSfx = (i) => (i >= 15 ? [null, 0] : i === 9 || i === 11 ? ["whoosh", 0.18] : ["whoosh-soft", 0.08]);

const scenes = plan.map(([c, shot, name, faces, beats, ovs], i) => {
  const start = i === 0 ? 0 : c - D / 2;
  const end = i + 1 < plan.length ? plan[i + 1][0] + D / 2 : TOTAL;
  const talk = words
    .filter((w) => w.who === "mia" && w.end > start && w.start < end)
    .map((w) => ({ who: "mia", startSec: r3(w.start - start), endSec: r3(w.end - start) }));
  const scene = {
    id: `s${String(i + 1).padStart(2, "0")}`,
    name,
    durationSec: r3(end - start),
    proceduralBackground: { preset: "locker-3d", shot, speed: 1, faces, beats: beats.map((b) => r3(b - start)), ...(["mia-voice", "mia-listen"].includes(shot) ? { talk } : {}) },
    overlays: ovs.map(({ at: a, until, ...o }, k) => ({ id: `o${i + 1}-${k + 1}`, startSec: r3(Math.max(0, a - start)), durationSec: r3(Math.max(0.6, until - a)), animation: "pop", ...o })),
  };
  if (i > 0) {
    const [sfx, vol] = transSfx(i - 1);
    scene.transition = { type: transitions[i - 1], durationSec: D, ...(sfx ? { sfx, sfxVolume: vol } : {}) };
  }
  return scene;
});

const EMPH = new Set(["rule", "never", "tape", "thirteen", "play", "voice", "locker", "yesterday", "remember", "tomorrow", "bell", "run", "stairs", "midnight", "Nobody", "already", "third", "muddy", "pocket", "another", "handwriting"]);
const caps = words.map((w) => ({ text: w.text.replace("thirteen", "13"), startSec: w.start, endSec: w.end, ...(EMPH.has(clean(w.text)) ? { emphasis: true } : {}) }));

const vo = SEGS.map(({ who, trim, dur, at: a }) => ({ src: FILE[who], startSec: a, trimStartSec: trim, durationSec: dur, volume: who === "fita" ? 0.95 : 1, fadeInSec: 0.03, fadeOutSec: 0.08 }));

const project = {
  version: "1.0",
  title: "The Tape in Locker 13",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#E5484D", secondaryColor: "#3B82F6", accentColor: "#FACC15", backgroundColor: "#05070A", surfaceColor: "#0D1117", textColor: "#FAFAFA", mutedTextColor: "#C9D1D9" },
  look: { preset: "moody-dark", brightness: 1.08, contrast: 1.08, saturation: 0.95, vignette: 0.45, filmGrain: 0.07, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "cross-blur", defaultTransitionDurationSec: D, overrideCuts: false, cameraDrift: 0.45 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: caps },
  audio: {
    voiceover: vo,
    music: { src: "music/tape-trilha.wav", volume: 0.95, loop: false, fadeInSec: 0.1, fadeOutSec: 0.8, ducking: { enabled: true, duckToVolume: 0.72, attackSec: 0.15, releaseSec: 0.4 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/tape-locker-13.json", JSON.stringify(project, null, 2));

const fitaSpans = SEGS.filter((s) => s.who === "fita").map((s) => `${s.at}:${r3(s.at + s.dur)}`).join(",");
console.log(
  JSON.stringify({
    total: TOTAL,
    scenes: scenes.map((s, i) => `${s.proceduralBackground.shot}@${r3(i === 0 ? 0 : plan[i][0] - D / 2)}(${s.durationSec})`).join(" "),
    reveal: r3(at("fita", "Check")),
    // mix: total play bell runStart runEnd pocket open sil cta fitaSpans
    mixArgs: [TOTAL, r3(PLAY), r3(BELL), r3(cut("fita", "You", 2)), r3(cut("mia", "My", 2)), r3(at("fita", "pocket")), r3(OPEN), r3(SIL), r3(CTA), fitaSpans].join(" "),
  }),
);
