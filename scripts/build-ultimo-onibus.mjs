// "O último ônibus" — monta projects/ultimo-onibus.json a partir de 2 vozes (Antônio + Lara)
// recortadas em falas e intercaladas na timeline. Cortes de cena ancorados nas palavras.
// usage: node scripts/build-ultimo-onibus.mjs
import fs from "node:fs";

const load = (f) => JSON.parse(fs.readFileSync(f, "utf8")).map(([text, start, end]) => ({ text, start, end }));
const A = load("public/voz/words/ultimo-onibus-antonio.json");
const Lw = load("public/voz/words/ultimo-onibus-lara.json");
const isTag = (w) => w.text.startsWith("[") || w.text.endsWith("]");

// [who, trimStart, trimEnd, timelineStart]
const SEGS = [
  ["antonio", 0.25, 6.75, 0.3],
  ["antonio", 6.75, 13.7, 7.2],
  ["antonio", 13.8, 15.42, 14.6],
  ["lara", 0.12, 3.15, 18.2],
  ["antonio", 15.43, 16.75, 21.6],
  ["lara", 3.3, 6.45, 23.2],
  ["antonio", 16.75, 18.5, 26.8],
  ["lara", 6.6, 7.7, 29.0],
  ["antonio", 18.5, 23.47, 31.4], // 1.3 s de silêncio antes: a revelação
  ["antonio", 23.47, 29.15, 36.9],
  ["antonio", 29.15, 32.85, 43.3],
];
const TOTAL = 51;

const words = [];
for (const [who, s, e, T] of SEGS) {
  const src = who === "antonio" ? A : Lw;
  for (const w of src) {
    if (isTag(w) || w.start < s - 0.01 || w.end > e + 0.06) continue;
    words.push({ who, text: w.text, start: w.start - s + T, end: w.end - s + T });
  }
}
words.sort((a, b) => a.start - b.start);
const clean = (s) => s.replace(/[.,?!:]/g, "");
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
const r3 = (n) => Math.round(n * 1000) / 1000;
const D = 0.8;

// [cut, shot, name, faces, beats(abs), overlays]
const plan = [
  [0, "bus-ext-rain", "Gancho: o ultimo onibus", {}, [], [
    { type: "hook", at: 0.15, until: cut("antonio", "E") + 0.3, position: "upper-third", eyebrow: "23h47 · ÚLTIMA VIAGEM", title: "Ele dirigia o último ônibus da noite há 30 anos. Hoje era a ÚLTIMA viagem.", highlightWord: "ÚLTIMA", sfx: "boom" },
  ]],
  [cut("antonio", "E"), "driver-close", "Seu Antonio cansado", { antonio: "tired" }, [], []],
  [cut("antonio", "Onze"), "dash-clock", "Relogio 23:47", { antonio: "tired" }, [], []],
  [cut("antonio", "Trinta"), "empty-seat", "Banco da frente vazio", { antonio: "sad" }, [], []],
  [cut("antonio", "Até"), "door-open", "A porta abre", { antonio: "surprised", lara: "shy" }, [at("antonio", "porta")], []],
  [cut("lara", "Moço"), "lara-seat", "Lara pergunta", { antonio: "gentle", lara: "shy" }, [], []],
  [cut("antonio", "Vai"), "driver-gentle", "Vai sim, minha filha", { antonio: "gentle", lara: "hopeful" }, [], []],
  [cut("lara", "Eu"), "lara-close", "Vou ver meu avo", { lara: "hopeful", antonio: "gentle" }, [], []],
  [cut("antonio", "E", 2), "two-shot", "Nome da mae", { antonio: "gentle", lara: "happy" }, [], []],
  [cut("lara", "Mariana"), "lara-name", "Mariana", { lara: "happy" }, [], []],
  [endOf("lara", "Mariana") + 0.15, "driver-shock", "Choque (silencio)", { antonio: "shock", lara: "happy" }, [], []],
  [cut("antonio", "Mariana", 2), "badge", "Cracha ANTONIO", { antonio: "shock", lara: "happy" }, [], []],
  [cut("antonio", "Eu"), "bus-stop", "Ponto final", {}, [], []],
  [cut("antonio", "Ela"), "backpack", "Mochila e desenho", { antonio: "cry", lara: "hopeful" }, [at("antonio", "mochila"), at("antonio", "desenho")], []],
  [cut("antonio", "Eu", 2), "drawing", "O desenho: VO", {}, [at("antonio", "Eu", 2), at("antonio", "ônibus", 2), at("antonio", "vô")], []],
  [cut("antonio", "Às"), "hug", "Abraco", { antonio: "smile-cry", lara: "happy" }, [], []],
  [endOf("antonio", "você") + 0.15, "bus-end", "CTA", {}, [], [
    { type: "cta", at: endOf("antonio", "você") + 0.3, until: TOTAL - 0.1, position: "top", title: "Marca alguém que precisa reencontrar alguém", highlightWord: "reencontrar", subtitle: "Às vezes o destino pega o mesmo ônibus que você.", buttonText: "PARTE 2?", sfx: "chime" },
  ]],
];

const transitions = ["morph-zoom", "cross-blur", "smooth-fade", "whip-right", "cross-blur", "smooth-fade", "cross-blur", "morph-zoom", "smooth-fade", "morph-zoom", "cross-blur", "whip-left", "smooth-fade", "morph-zoom", "cross-blur", "smooth-fade"];
const transSfx = (i) => (i === 9 ? ["boom", 0.28] : i === 3 ? ["whoosh", 0.25] : i === 11 ? ["whoosh", 0.22] : ["whoosh-soft", 0.12]);

const scenes = plan.map(([c, shot, name, faces, beats, ovs], i) => {
  const start = i === 0 ? 0 : c - D / 2;
  const end = i + 1 < plan.length ? plan[i + 1][0] + D / 2 : TOTAL;
  const talk = words
    .filter((w) => w.end > start && w.start < end)
    .map((w) => ({ who: w.who, startSec: r3(w.start - start), endSec: r3(w.end - start) }));
  const scene = {
    id: `s${String(i + 1).padStart(2, "0")}`,
    name,
    durationSec: r3(end - start),
    proceduralBackground: {
      preset: "bus-3d",
      shot,
      speed: 1,
      faces,
      talk,
      beats: beats.map((b) => r3(b - start)),
    },
    overlays: ovs.map(({ at: a, until, ...o }, k) => ({ id: `o${i + 1}-${k + 1}`, startSec: r3(Math.max(0, a - start)), durationSec: r3(Math.max(0.6, until - a)), animation: "pop", ...o })),
  };
  if (i > 0) {
    const [sfx, vol] = transSfx(i - 1);
    scene.transition = { type: transitions[i - 1], durationSec: D, sfx, sfxVolume: vol };
  }
  return scene;
});

const EMPH = new Set(["trinta", "última", "ninguém", "frente", "porta", "avô", "nunca", "Mariana", "filha", "doze", "desenho", "vô", "destino"]);
const caps = words.map((w) => ({ text: w.text, startSec: r3(w.start), endSec: r3(w.end), ...(EMPH.has(clean(w.text)) ? { emphasis: true } : {}) }));

const vo = SEGS.map(([who, s, e, T]) => ({
  src: `voz/ultimo-onibus-${who}.mp3`,
  startSec: T,
  trimStartSec: s,
  durationSec: r3(e - s),
  volume: who === "lara" ? 1.05 : 1,
  fadeInSec: 0.03,
  fadeOutSec: 0.08,
}));

const project = {
  version: "1.0",
  title: "O ultimo onibus",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#F2C230", secondaryColor: "#2F62B0", accentColor: "#FACC15", backgroundColor: "#070D1F", surfaceColor: "#0B1220", textColor: "#FAFAFA", mutedTextColor: "#CBD5E1" },
  look: { preset: "warm-film", brightness: 1.04, contrast: 1.05, saturation: 1.08, vignette: 0.32, filmGrain: 0.05, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "cross-blur", defaultTransitionDurationSec: 0.8, overrideCuts: false, cameraDrift: 0.45 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: caps },
  audio: {
    voiceover: vo,
    music: { src: "music/ultimo-onibus-trilha.wav", volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 1.2, ducking: { enabled: true, duckToVolume: 0.62, attackSec: 0.2, releaseSec: 0.5 } },
    sfx: [{ src: "chime", startSec: r3(at("antonio", "vô")), volume: 0.4 }],
  },
};
fs.writeFileSync("projects/ultimo-onibus.json", JSON.stringify(project, null, 2));

const brakeAt = cut("antonio", "Eu") - D / 2;
console.log(
  JSON.stringify({
    total: TOTAL,
    scenes: scenes.map((s) => `${s.proceduralBackground.shot}:${s.durationSec}`).join(" "),
    mixArgs: [TOTAL, r3(at("lara", "Mariana")), r3(at("antonio", "Ela") - 0.2), r3(at("antonio", "porta")), r3(brakeAt + 0.3), r3(brakeAt + 2.1)].join(" "),
  }),
);
