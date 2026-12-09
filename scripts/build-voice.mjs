// "The Voice in Locker 13" — monta projects/voice-locker-13.json.
// Regra do mundo: abrir o armário 13 recomeça o dia; só fica o que está no bolso; dentro do armário
// vive algo que imita a sua voz para você abrir. 3 vozes da mesma atriz (Tilly):
//   mia     = voz ao vivo (public/voz/voice-mia.mp3)
//   fita    = a fita no walkman (public/voz/voice-fita.wav, filtro de cassete)
//   armario = a voz de dentro do armário (public/voz/voice-armario.wav = o mp3 da Mia com filtro abafado)
// Transições (playbook 10.10): cortes discretos smooth-fade 0,35 s sem whoosh; só 4 marcadas:
//   flash (o dia recomeça), morph-zoom (os riscos), cross-blur lento (flashback ida e volta), whip (batidas).
// usage: node scripts/build-voice.mjs
import fs from "node:fs";

const load = (n, who) => JSON.parse(fs.readFileSync(`public/voz/words/voice-${n}.json`, "utf8")).map(([text, start, end]) => ({ who, text, start, end }));
const SRC = { mia: load("mia", "mia"), fita: load("fita", "fita"), armario: load("mia", "armario") };
const FILE = { mia: "voz/voice-mia.mp3", fita: "voz/voice-fita.wav", armario: "voz/voice-armario.wav" };
const VOL = { mia: 1, fita: 0.95, armario: 1 };
const r3 = (n) => Math.round(n * 1000) / 1000;

// [who, srcStart, srcEnd, gapAfter]
const SEGS0 = [
  ["mia", 0.16, 4.56, 0.35],
  ["mia", 5.2, 7.28, 0.3],
  ["mia", 7.6, 8.4, 0.35],
  ["mia", 9.04, 13.68, 0.35],
  ["mia", 14.08, 20.36, 0.9], // walkman click in the gap
  ["fita", 0.08, 9.0, 0.35],
  ["mia", 20.76, 23.8, 0.3],
  ["fita", 9.264, 15.32, 0.3],
  ["mia", 24.08, 27.08, 0.8], // breath before the reveal
  ["fita", 15.6, 19.6, 1.0],
  ["mia", 27.36, 29.8, 2.0], // three knocks in this gap
  ["armario", 30.08, 34.16, 0],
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

const PLAY = endOf("mia", "handwriting") + 0.45;
const KNOCK = endOf("mia", "thirteen", 2) + 0.55;
const END = endOf("armario", "out");
const ENDCUT = END + 0.35;
const SIL = ENDCUT + 0.9; // everything dies, lights go off
const CTA = SIL + 3.0;
const TOTAL = r3(CTA + 4.0);

const BASE = { prop: "none", empty: "1", label: "PLAY ME", sub: "— M.", scratches: "4" };
const N = { ...BASE }; // night
const M = { ...BASE, mood: "morning" };
// marked transitions only where the story turns; everything else is a quiet fade
const QUIET = { type: "smooth-fade", durationSec: 0.35 };
const FLASH = { type: "flash", durationSec: 0.3, sfx: "boom", sfxVolume: 0.25 };
const ZOOM = { type: "morph-zoom", durationSec: 0.6 };
const BLUR = { type: "cross-blur", durationSec: 0.9 };
const WHIP = { type: "whip-left", durationSec: 0.35, sfx: "whoosh", sfxVolume: 0.2 };

// [cut, shot, name, faces, beats(abs), overlays, transitionIn]
const plan = [
  [0, "hall-wide", "Gancho: a regra", N, [], [
    { type: "hook", at: 0.15, until: cut("mia", "Yesterday") - 0.1, position: "upper-third", eyebrow: "MY SCHOOL HAS ONE RULE", title: "Never open locker 13.", highlightWord: "Never", sfx: "boom" },
  ]],
  [cut("mia", "Yesterday"), "open", "Ontem eu abri", { ...N, mia: "surprised" }, [at("mia", "opened") - 0.3], [], QUIET],
  [cut("mia", "It"), "v-empty", "Estava vazio", N, [], [], QUIET],
  [cut("mia", "Then"), "v-lights", "As luzes apagam", N, [at("mia", "out") + 0.1], [], QUIET],
  [cut("mia", "and"), "walk-behind", "Manha de novo (o dia recomeca)", M, [], [
    { type: "callout", at: at("mia", "Yesterday", 2), until: cut("mia", "Same") + 0.1, position: "top", title: "Yesterday. Again.", animation: "pop" },
  ], FLASH],
  [cut("mia", "Same", 2), "bell", "Mesmo sinal", M, [at("mia", "bell") - 0.15], [], QUIET],
  [cut("mia", "But"), "mia-pocket", "A fita no bolso", { ...M, mia: "surprised" }, [at("mia", "pocket")], [], QUIET],
  [cut("mia", "In"), "pocket-tape", "Na minha letra", M, [], [], QUIET],
  [endOf("mia", "handwriting") + 0.3, "walkman-play", "Play", M, [PLAY], [], QUIET],
  [cut("fita", "Every"), "mia-listen", "A regra: o dia recomeca", { ...M, mia: "surprised" }, [], [], QUIET],
  [cut("fita", "You"), "walkman-reels", "So fica o que esta no bolso", M, [], [], QUIET],
  [cut("mia", "Four"), "tape-label", "Quatro riscos", M, [], [
    { type: "callout", at: at("mia", "days"), until: cut("fita", "You'll") + 0.1, position: "top", title: "DAY 4", animation: "pop" },
  ], ZOOM],
  [cut("fita", "You'll"), "stop-front", "Por que a gente abre (mesmo quadro do flashback)", { ...M, mia: "sad" }, [], [], QUIET],
  [cut("fita", "Because"), "locker13", "Ouvimos nossa voz la dentro", M, [], [], QUIET],
  [cut("mia", "I", 2), "mia-voice", "Eu conhecia aquela voz", { ...M, mia: "sad" }, [], [], QUIET],
  [cut("mia", "That's"), "stop-front", "Flashback: foi por isso que abri", { ...N, mia: "sad" }, [], [], BLUR],
  [cut("fita", "It's", 2), "mia-ask", "Revelacao: nao somos nos", { ...M, mia: "surprised" }, [], [], BLUR],
  [cut("mia", "Then", 2), "from-inside-tape", "De dentro do armario... (POV da coisa)", M, [], [], QUIET],
  [endOf("mia", "thirteen", 2) + 0.25, "knock", "Batidas + a voz", M, [KNOCK, 999], [], WHIP],
  [ENDCUT, "end-dark", "Silencio + luzes apagam", M, [SIL], [
    { type: "cta", at: CTA, until: TOTAL - 0.1, position: "top", title: "Which voice do you trust?", highlightWord: "trust", subtitle: "Comment OPEN or DON'T.", buttonText: "PART 2?", sfx: "boom" },
  ], QUIET],
];

const scenes = plan.map(([c, shot, name, faces, beats, ovs, tr], i) => {
  const dIn = tr ? tr.durationSec : 0;
  const dOut = i + 1 < plan.length ? plan[i + 1][6].durationSec : 0;
  const start = i === 0 ? 0 : c - dIn / 2;
  const end = i + 1 < plan.length ? plan[i + 1][0] + dOut / 2 : TOTAL;
  const talk = words
    .filter((w) => w.who === "mia" && w.end > start && w.start < end)
    .map((w) => ({ who: "mia", startSec: r3(w.start - start), endSec: r3(w.end - start) }));
  const scene = {
    id: `s${String(i + 1).padStart(2, "0")}`,
    name,
    durationSec: r3(end - start),
    proceduralBackground: { preset: "locker-3d", shot, speed: 1, faces, beats: beats.map((b) => (b > 900 ? b : r3(b - start))), ...(["mia-voice", "mia-listen", "mia-ask"].includes(shot) ? { talk } : {}) },
    overlays: ovs.map(({ at: a, until, ...o }, k) => ({ id: `o${i + 1}-${k + 1}`, startSec: r3(Math.max(0, a - start)), durationSec: r3(Math.max(0.6, until - a)), animation: "pop", ...o })),
  };
  if (tr) scene.transition = tr;
  return scene;
});

const EMPH = new Set(["rule", "never", "thirteen", "opened", "empty", "out", "morning", "Yesterday", "pocket", "tape", "handwriting", "starts", "over", "only", "scratches", "Four", "days", "voice", "help", "knew", "not", "learned", "Don't", "inside", "lying", "out"]);
const caps = words.map((w) => ({ text: w.text.replace("thirteen", "13"), startSec: w.start, endSec: w.end, ...(EMPH.has(clean(w.text)) ? { emphasis: true } : {}) }));

const vo = SEGS.map(({ who, trim, dur, at: a }) => ({ src: FILE[who], startSec: a, trimStartSec: trim, durationSec: dur, volume: VOL[who], fadeInSec: 0.03, fadeOutSec: 0.08 }));

const project = {
  version: "1.0",
  title: "The Voice in Locker 13",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#E5484D", secondaryColor: "#3B82F6", accentColor: "#FACC15", backgroundColor: "#05070A", surfaceColor: "#0D1117", textColor: "#FAFAFA", mutedTextColor: "#C9D1D9" },
  look: { preset: "moody-dark", brightness: 1.08, contrast: 1.08, saturation: 0.95, vignette: 0.45, filmGrain: 0.07, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "smooth-fade", defaultTransitionDurationSec: 0.35, overrideCuts: false, cameraDrift: 0.35 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: caps },
  audio: {
    voiceover: vo,
    music: { src: "music/voice-trilha.wav", volume: 0.95, loop: false, fadeInSec: 0.1, fadeOutSec: 0.8, ducking: { enabled: true, duckToVolume: 0.72, attackSec: 0.15, releaseSec: 0.4 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/voice-locker-13.json", JSON.stringify(project, null, 2));

const span = (who) => SEGS.filter((s) => s.who === who).map((s) => `${s.at}:${r3(s.at + s.dur)}`).join(",");
console.log(
  JSON.stringify({
    total: TOTAL,
    scenes: plan.map(([c, shot], i) => `${shot}@${r3(c)}(${scenes[i].durationSec})`).join(" "),
    reveal: r3(at("fita", "It's", 2)),
    // mix: total open lightsOut morning bell play reveal knock sil cta fitaSpans
    mixArgs: [TOTAL, r3(at("mia", "opened") - 0.3), r3(at("mia", "out") + 0.1), r3(cut("mia", "and")), r3(at("mia", "bell") - 0.15), r3(PLAY), r3(at("fita", "It's", 2)), r3(KNOCK), r3(SIL), r3(CTA), span("fita")].join(" "),
  }),
);
