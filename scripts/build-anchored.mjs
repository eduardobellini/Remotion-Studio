// TEMPLATE (viuva-negra): copie e troque o array "plan", EMPH e o CTA para cada vídeo novo.
// usage: node scripts/build-anchored.mjs public/voz/words/<slug>.json voz/<slug>.mp3 projects/<slug>.json "<Titulo>"
import fs from "node:fs";
const [wordsFile, voiceSrc, out, title] = process.argv.slice(2);
const W = JSON.parse(fs.readFileSync(wordsFile, "utf8")).map(([text, start, end]) => ({ text, start, end }));
const clean = (s) => s.replace(/[.,?!]/g, "");
// find the n-th occurrence of a word (or tag) -> index
const idx = (word, n = 1) => {
  let c = 0;
  for (let i = 0; i < W.length; i++) if (clean(W[i].text) === word && ++c === n) return i;
  throw new Error(`anchor not found: ${word}#${n}`);
};
const at = (word, n = 1) => W[idx(word, n)].start;
// cut time = middle of the pause before the anchor word
const cut = (word, n = 1) => { const i = idx(word, n); return i === 0 ? 0 : (W[i - 1].end + W[i].start) / 2; };
const last = W[W.length - 1].end;
const D = 0.8;
const TOTAL = Math.round((last + 1.6) * 100) / 100;

const plan = [
  [0, "galaxy-zoom", "Mergulho na Via Lactea", [
    { type: "hook", at: 0.15, until: cut("que", 1) + 0.35, position: "upper-third", eyebrow: "VIA LÁCTEA", title: "Essa estrela está DEVORANDO a companheira", highlightWord: "DEVORANDO", sfx: "boom" }]],
  [cut("que", 1), "devour", "Devorando a companheira", []],
  [cut("[tense]"), "city", "Do tamanho de uma cidade", [
    { type: "stat-card", at: at("tamanho") - 0.3, until: cut("gira"), position: "top", eyebrow: "DIÂMETRO", value: 20, prefix: "≈ ", suffix: " km", title: "do tamanho de uma cidade", sfx: "pop" }]],
  [cut("gira"), "lighthouse", "Farol de 707 voltas/s", [
    { type: "stat-card", at: at("setecentas"), until: cut("Uma") - 0.1, position: "top", eyebrow: "ROTAÇÃO", value: 707, suffix: "×/s", title: "voltas por segundo", sfx: "ding" }]],
  [cut("Uma"), "spoon-drop", "Colher afunda o chao", [
    { type: "callout", at: at("bilhões") - 0.2, until: cut("[whispering]"), position: "top", title: "1 colher = bilhões de toneladas", sfx: "boom" }]],
  [cut("[whispering]"), "chunk-ride", "Viagem no fluxo de gas", []],
  [cut("estrelinha"), "orbit-top", "Orbita vista de cima", [
    { type: "callout", at: at("estrelinha"), until: cut("Por") - 0.1, position: "top", title: "1 volta a cada 6,4 horas", sfx: "pop" }]],
  [cut("Por"), "spider", "Aranha viuva-negra", [
    { type: "hook", at: at("viúva") - 0.1, until: cut("[tense]", 2) - 0.1, position: "upper-third", eyebrow: "APELIDO", title: "Sistema VIÚVA NEGRA", highlightWord: "VIÚVA", sfx: "boom" }]],
  [cut("[tense]", 2), "compress", "2 sois numa cidade", [
    { type: "stat-card", at: at("duas") - 0.4, until: cut("é", 2), position: "top", eyebrow: "MASSA", value: 2, prefix: "+ de ", suffix: "× o Sol", title: "espremido em 20 km", sfx: "ding" }]],
  [cut("é", 2), "gravity-well", "A mais pesada ja vista", [
    { type: "callout", at: at("nêutrons", 2) - 0.3, until: cut("[emotional"), position: "top", title: "Recorde: a estrela de nêutrons mais pesada", sfx: "pop" }]],
  [cut("[emotional"), "collapse", "Colapso", []],
  [cut("virar"), "black-hole", "Buraco negro em silencio", []],
  [cut("[mysterious]", 2), "earth", "E a gente? CTA Parte 2", [
    { type: "cta", at: at("Comenta") - 0.15, until: TOTAL - 0.1, position: "top", title: "Comenta PARTE 2", highlightWord: "PARTE 2", subtitle: "que eu te conto o que acontece com a gente", buttonText: "PARTE 2", sfx: "chime" }]],
];
const transitions = ["morph-zoom", "cross-blur", "whip-left", "whip-up", "smooth-fade", "morph-zoom", "cross-blur", "whip-right", "morph-zoom", "cross-blur", "flash", "smooth-fade"];
const r3 = (n) => Math.round(n * 1000) / 1000;
const scenes = plan.map(([c, shot, name, ovs], i) => {
  const start = i === 0 ? 0 : c - D / 2;
  const end = i + 1 < plan.length ? plan[i + 1][0] + D / 2 : TOTAL;
  const scene = {
    id: `s${String(i + 1).padStart(2, "0")}`, name, durationSec: r3(end - start),
    proceduralBackground: { preset: "space-3d", shot, speed: 1 },
    overlays: ovs.map(({ at: a, until, ...o }, k) => ({ id: `o${i + 1}-${k + 1}`, startSec: r3(Math.max(0, a - start)), durationSec: r3(Math.max(0.6, until - a)), animation: "pop", ...o })),
  };
  if (i > 0) scene.transition = { type: transitions[i - 1], durationSec: D, sfx: i === 10 ? "riser" : i === 11 ? "boom" : "whoosh-soft", sfxVolume: 0.35 };
  return scene;
});
const EMPH = new Set(["devorando", "nêutrons", "cidade", "bilhões", "toneladas", "sugando", "viúva", "negra", "duas", "Sol", "pesada", "buraco", "negro", "silêncio", "PARTE", "2"]);
const caps = W.filter((w) => !w.text.startsWith("[") && !w.text.endsWith("]"))
  .map((w) => ({ text: w.text, startSec: w.start, endSec: w.end, ...(EMPH.has(clean(w.text)) ? { emphasis: true } : {}) }));
for (let i = 0; i < caps.length; i++) if (caps[i].text === "setecentas" && caps[i + 2]?.text === "sete")
  caps.splice(i, 3, { text: "707", startSec: caps[i].startSec, endSec: caps[i + 2].endSec, emphasis: true });
const project = {
  version: "1.0", title, format: "short-9x16", fps: 60,
  brand: { primaryColor: "#38BDF8", secondaryColor: "#F97316", accentColor: "#FACC15", backgroundColor: "#01020A", surfaceColor: "#0B1220", textColor: "#FAFAFA", mutedTextColor: "#94A3B8" },
  look: { preset: "cinematic", brightness: 1.05, contrast: 1.06, saturation: 1.1, vignette: 0.3, filmGrain: 0.04, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "morph-zoom", defaultTransitionDurationSec: 0.8, overrideCuts: false, cameraDrift: 0.5 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: caps },
  audio: {
    voiceover: [{ src: voiceSrc, startSec: 0, volume: 1 }],
    music: { src: "music/misterio-ambiente.wav", volume: 0.22, loop: true, fadeInSec: 1, fadeOutSec: 2, ducking: { enabled: true, duckToVolume: 0.08, attackSec: 0.22, releaseSec: 0.45 } },
    sfx: [],
  },
};
fs.writeFileSync(out, JSON.stringify(project, null, 2));
console.log(out, "scenes", scenes.length, "words", caps.length, "total", TOTAL, "durations", scenes.map((s) => s.durationSec).join(" "));
