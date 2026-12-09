// "A marmita da Dona Cida" — monta projects/marmita-cida.json a partir da voz da Dona Cida
// (public/voz/marmita-cida.mp3 + words). A narração é cortada em 2 trechos para abrir
// um silêncio antes da revelação ("Eu conheço aquele jeito de andar").
// usage: node scripts/build-marmita.mjs
import fs from "node:fs";

const W = JSON.parse(fs.readFileSync("public/voz/words/marmita-cida.json", "utf8")).map(([text, start, end]) => ({ text, start, end }));
const isTag = (w) => w.text.startsWith("[") || w.text.endsWith("]");

const SIL = 1.5; // silêncio da revelação
// [trimStart, trimEnd, timelineStart]
const SEGS = [
  [0.0, 33.95, 0.3],
  [33.96, 49.2, 0.3 + 33.96 + SIL],
];

const words = [];
for (const [s, e, T] of SEGS) {
  for (const w of W) {
    if (isTag(w) || w.start < s - 0.01 || w.end > e + 0.06) continue;
    words.push({ text: w.text, start: w.start - s + T, end: w.end - s + T });
  }
}
words.sort((a, b) => a.start - b.start);
const clean = (s) => s.replace(/[.,?!:"…]/g, "");
const idx = (word, n = 1) => {
  let c = 0;
  for (let i = 0; i < words.length; i++) if (clean(words[i].text) === word && ++c === n) return i;
  throw new Error(`anchor not found: ${word}#${n}`);
};
const at = (word, n = 1) => words[idx(word, n)].start;
const endOf = (word, n = 1) => words[idx(word, n)].end;
const cut = (word, n = 1) => {
  const i = idx(word, n);
  return i === 0 ? 0 : (words[i - 1].end + words[i].start) / 2;
};
const r3 = (n) => Math.round(n * 1000) / 1000;
const D = 0.8;
const END = endOf("Mãe");
const TOTAL = r3(END + 5.2);

// [cut, shot, name, faces, beats(abs), overlays]
const plan = [
  [0, "hall-mat", "Gancho: a marmita na porta", {}, [], [
    { type: "hook", at: 0.15, until: cut("Hoje") - 0.25, position: "upper-third", eyebrow: "TODA MANHÃ · 6h", title: "Toda manhã, uma marmita aparece na porta dela. Ela nunca descobriu quem deixa.", highlightWord: "marmita", sfx: "pop" },
  ]],
  [cut("E"), "cida-door", "Dona Cida abre a porta", { cida: "surprised" }, [at("nunca")], []],
  [cut("Hoje"), "lunch-open", "Arroz, feijao e um bilhete", { cida: "hopeful" }, [at("abri"), at("bilhete")], []],
  [cut("Come"), "note-close", "Come bem, mae", { cida: "smile-cry" }, [at("Come")], []],
  [cut("Primeiro"), "suspect-jorge", "Suspeito 1: seu Jorge", { cida: "neutral", other: "surprised" }, [at("Não")], []],
  [cut("Depois"), "suspect-moca", "Suspeita 2: moca do 3o", { other: "happy" }, [at("Também")], []],
  [cut("O"), "suspect-delivery", "Suspeito 3: entregador", { other: "surprised" }, [at("Ele"), at("nome")], []],
  [cut("Então"), "flour", "A armadilha de farinha", { cida: "happy" }, [at("farinha")], []],
  [cut("De"), "footprints", "Pegadas ate a escada", {}, [at("pegadas"), at("serviço")], []],
  [cut("Eu"), "stairs-chase", "Ela desce a escada", { cida: "surprised" }, [], []],
  [cut("homem"), "stairs-back", "O homem de costas", { cida: "surprised", rafael: "neutral" }, [], []],
  [endOf("nascer") + 0.25, "cida-recognize", "Silencio: ela reconhece", { cida: "sad" }, [], []],
  [cut("Era"), "photo", "Era o Rafael", {}, [], []],
  [cut("A"), "cida-phone", "Dois anos sem falar", {}, [], []],
  [cut("Ele", 2), "rafael-cook", "Ele cozinha", { rafael: "sad" }, [], []],
  [cut("Hoje", 2), "cida-note-door", "Bilhete na porta dele", { cida: "gentle" }, [at("bilhete", 2)], []],
  [cut("Amanhã"), "rafael-reads", "Rafael le o bilhete", { rafael: "smile-cry" }, [at("Amanhã")], []],
  [END + 0.35, "breakfast-end", "Cafe juntos + CTA", { cida: "happy", rafael: "happy" }, [], [
    { type: "cta", at: END + 0.5, until: TOTAL - 0.1, position: "top", title: "Tem gente que pede desculpa com comida.", highlightWord: "comida", subtitle: "Manda pra alguém que você tá com saudade.", buttonText: "PARTE 2?", sfx: "chime" },
  ]],
];

const transitions = ["cross-blur", "morph-zoom", "smooth-fade", "whip-left", "whip-right", "whip-left", "cross-blur", "morph-zoom", "whip-up", "cross-blur", "smooth-fade", "smooth-fade", "cross-blur", "smooth-fade", "cross-blur", "morph-zoom", "smooth-fade"];
// sem whoosh na revelação (cena 12 = índice 10 de transição)
const transSfx = (i) => (i === 10 || i === 11 ? [null, 0] : i === 3 || i === 4 || i === 5 ? ["whoosh", 0.2] : ["whoosh-soft", 0.1]);

const scenes = plan.map(([c, shot, name, faces, beats, ovs], i) => {
  const start = i === 0 ? 0 : c - D / 2;
  const end = i + 1 < plan.length ? plan[i + 1][0] + D / 2 : TOTAL;
  const scene = {
    id: `s${String(i + 1).padStart(2, "0")}`,
    name,
    durationSec: r3(end - start),
    proceduralBackground: { preset: "marmita-3d", shot, speed: 1, faces, beats: beats.map((b) => r3(b - start)) },
    overlays: ovs.map(({ at: a, until, ...o }, k) => ({ id: `o${i + 1}-${k + 1}`, startSec: r3(Math.max(0, a - start)), durationSec: r3(Math.max(0.6, until - a)), animation: "pop", ...o })),
  };
  if (i > 0) {
    const [sfx, vol] = transSfx(i - 1);
    scene.transition = { type: transitions[i - 1], durationSec: D, ...(sfx ? { sfx, sfxVolume: vol } : {}) };
  }
  return scene;
});

const EMPH = new Set(["marmita", "nunca", "bilhete", "Come", "mãe", "Jorge", "terceiro", "entregador", "farinha", "pegadas", "escada", "costas", "Rafael", "filho", "dois", "desculpa", "cozinha", "café", "Mãe"]);
const caps = words.map((w) => ({ text: w.text, startSec: r3(w.start), endSec: r3(w.end), ...(EMPH.has(clean(w.text)) ? { emphasis: true } : {}) }));

const vo = SEGS.map(([s, e, T]) => ({ src: "voz/marmita-cida.mp3", startSec: r3(T), trimStartSec: s, durationSec: r3(e - s), volume: 1, fadeInSec: 0.03, fadeOutSec: 0.1 }));

const project = {
  version: "1.0",
  title: "A marmita da Dona Cida",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#F2A23A", secondaryColor: "#E2455F", accentColor: "#FACC15", backgroundColor: "#1A1410", surfaceColor: "#22180F", textColor: "#FAFAFA", mutedTextColor: "#E7D8C4" },
  look: { preset: "warm-film", brightness: 1.05, contrast: 1.04, saturation: 1.08, vignette: 0.28, filmGrain: 0.04, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "cross-blur", defaultTransitionDurationSec: 0.8, overrideCuts: false, cameraDrift: 0.45 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: caps },
  audio: {
    voiceover: vo,
    music: { src: "music/marmita-trilha.wav", volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 1.2, ducking: { enabled: true, duckToVolume: 0.65, attackSec: 0.2, releaseSec: 0.5 } },
    sfx: [
      { src: "pop", startSec: r3(at("Não") + 0.05), volume: 0.45 },
      { src: "pop", startSec: r3(at("Também") + 0.05), volume: 0.45 },
      { src: "pop", startSec: r3(at("nome") + 0.05), volume: 0.45 },
      { src: "ding", startSec: r3(at("bilhete")), volume: 0.3 },
      { src: "chime", startSec: r3(at("Amanhã")), volume: 0.3 },
    ],
  },
};
fs.writeFileSync("projects/marmita-cida.json", JSON.stringify(project, null, 2));

console.log(
  JSON.stringify({
    total: TOTAL,
    scenes: scenes.map((s, i) => `${s.proceduralBackground.shot}@${r3(i === 0 ? 0 : plan[i][0] - D / 2)}`).join(" "),
    // mix: TOTAL doorOpen silenceStart musicBack stairsStart stairsEnd cookStart cookEnd
    mixArgs: [TOTAL, r3(at("nunca")), r3(endOf("nascer") - 0.1), r3(at("Meu")), r3(cut("Eu") - 0.3), r3(endOf("nascer")), r3(cut("Ele", 2)), r3(cut("Hoje", 2))].join(" "),
  }),
);
