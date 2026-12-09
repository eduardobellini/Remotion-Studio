// "The Locker That Was Never Opened" — monta projects/locker-13.json a partir da voz da Mia
// (public/voz/locker-mia.mp3 + words). Final: porta bate, 3 s de silêncio total, depois "PART 2?".
// usage: node scripts/build-locker.mjs
import fs from "node:fs";

const OFF = 0.3;
const words = JSON.parse(fs.readFileSync("public/voz/words/locker-mia.json", "utf8")).map(([text, start, end]) => ({ text, start: start + OFF, end: end + OFF }));
const clean = (s) => s.replace(/[.,?!:"…]/g, "").replace(/\.\.\./g, "");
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
const D = 0.75;
const END = endOf("itself");
const SIL = 3.0; // silêncio total depois da porta
const CTA = END + SIL;
const TOTAL = r3(CTA + 4.5);

// [cut, shot, name, faces, beats(abs), overlays, talk(abs)]
const plan = [
  [0, "hall-wide", "Gancho: a regra da escola", {}, [], [
    { type: "hook", at: 0.15, until: cut("Tonight") - 0.2, position: "upper-third", eyebrow: "MY SCHOOL HAS ONE RULE", title: "Never open locker 13.", highlightWord: "13.", sfx: "boom" },
  ]],
  [cut("Never"), "locker13", "O armario 13", {}, [], []],
  [cut("Tonight"), "mia-phone", "O celular mandou abrir", { mia: "surprised" }, [], []],
  [cut("I"), "walk-behind", "Sozinha no corredor", { mia: "sad" }, [], []],
  [cut("Then"), "phone-open-it", "Notificacao: OPEN IT", {}, [at("buzzed")], []],
  [cut("I", 2), "look-around", "Ninguem", {}, [], []],
  [cut("I", 3), "stop-front", "Na frente do 13", { mia: "sad" }, [], []],
  [cut("Something"), "knock", "Batidas de dentro", {}, [at("Three"), at("Three", 2)], []],
  [cut("Who's"), "mia-ask", "Who's there?", { mia: "sad" }, [], [], [[at("Who's"), endOf("there")]]],
  [cut("It"), "phone-dont-ask", "Notificacao: DON'T ASK", {}, [at("buzzed", 2)], []],
  [cut("So"), "open", "Ela abre", { mia: "sad" }, [at("opened")], []],
  [cut("Just"), "inside-phone", "Outro celular tocando", {}, [], []],
  [cut("On"), "photo-reveal", "A foto dela", {}, [], []],
  [cut("It", 2), "from-inside", "Tirada de dentro", { mia: "sad" }, [], []],
  [cut("I", 5), "turn-around", "Corredor vazio", { mia: "sad" }, [at("turned")], []],
  [cut("And"), "door-slam", "A porta fecha sozinha", { mia: "cry" }, [at("closed")], []],
  [END + 0.25, "end-dark", "Silencio + PART 2", {}, [END + 0.9], [
    { type: "cta", at: CTA, until: TOTAL - 0.1, position: "top", title: "Would you open it?", highlightWord: "open", subtitle: "Comment OPEN or RUN.", buttonText: "PART 2?", sfx: "boom" },
  ]],
];

const transitions = ["smooth-fade", "cross-blur", "smooth-fade", "whip-up", "whip-left", "cross-blur", "morph-zoom", "cross-blur", "whip-up", "cross-blur", "morph-zoom", "morph-zoom", "smooth-fade", "whip-right", "cross-blur", "smooth-fade"];
const transSfx = (i) => (i >= 12 ? [null, 0] : i === 4 || i === 13 ? ["whoosh", 0.15] : ["whoosh-soft", 0.08]);

const scenes = plan.map(([c, shot, name, faces, beats, ovs, talk = []], i) => {
  const start = i === 0 ? 0 : c - D / 2;
  const end = i + 1 < plan.length ? plan[i + 1][0] + D / 2 : TOTAL;
  const scene = {
    id: `s${String(i + 1).padStart(2, "0")}`,
    name,
    durationSec: r3(end - start),
    proceduralBackground: {
      preset: "locker-3d",
      shot,
      speed: 1,
      faces,
      beats: beats.map((b) => r3(b - start)),
      ...(talk.length ? { talk: talk.map(([a, e]) => ({ who: "mia", startSec: r3(a - start), endSec: r3(e - start) })) } : {}),
    },
    overlays: ovs.map(({ at: a, until, ...o }, k) => ({ id: `o${i + 1}-${k + 1}`, startSec: r3(Math.max(0, a - start)), durationSec: r3(Math.max(0.6, until - a)), animation: "pop", ...o })),
  };
  if (i > 0) {
    const [sfx, vol] = transSfx(i - 1);
    scene.transition = { type: transitions[i - 1], durationSec: D, ...(sfx ? { sfx, sfxVolume: vol } : {}) };
  }
  return scene;
});

const EMPH = new Set(["rule", "Never", "thirteen", "phone", "alone", "buzzed", "Nobody", "knocked", "inside", "Three", "knocks", "Who's", "there", "opened", "ringing", "photo", "me", "here", "taken", "locker", "empty", "door", "closed", "itself"]);
const caps = words.map((w) => ({ text: w.text.replace("thirteen", "13"), startSec: r3(w.start), endSec: r3(w.end), ...(EMPH.has(clean(w.text)) ? { emphasis: true } : {}) }));

const project = {
  version: "1.0",
  title: "The Locker That Was Never Opened",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#E5484D", secondaryColor: "#3B82F6", accentColor: "#FACC15", backgroundColor: "#05070A", surfaceColor: "#0D1117", textColor: "#FAFAFA", mutedTextColor: "#C9D1D9" },
  look: { preset: "moody-dark", brightness: 1.08, contrast: 1.08, saturation: 0.95, vignette: 0.45, filmGrain: 0.07, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "cross-blur", defaultTransitionDurationSec: D, overrideCuts: false, cameraDrift: 0.45 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: caps },
  audio: {
    voiceover: [{ src: "voz/locker-mia.mp3", startSec: OFF, volume: 1, fadeInSec: 0.02, fadeOutSec: 0.1 }],
    music: { src: "music/locker-trilha.wav", volume: 0.95, loop: false, fadeInSec: 0.1, fadeOutSec: 0.8, ducking: { enabled: true, duckToVolume: 0.7, attackSec: 0.15, releaseSec: 0.4 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/locker-13.json", JSON.stringify(project, null, 2));

const k1 = at("Three");
const k2 = at("Three", 2);
console.log(
  JSON.stringify({
    total: TOTAL,
    scenes: scenes.map((s, i) => `${s.proceduralBackground.shot}@${r3(i === 0 ? 0 : plan[i][0] - D / 2)}`).join(" "),
    // mix: TOTAL buzz1 buzz2 knock1 knock2 ring0 ring1 slam cta heart0
    mixArgs: [TOTAL, r3(at("buzzed")), r3(at("buzzed", 2)), r3(k1), r3(k2), r3(at("opened") + 0.6), r3(cut("On") + 0.2), r3(at("closed") + 0.12), r3(CTA), r3(cut("On"))].join(" "),
  }),
);
