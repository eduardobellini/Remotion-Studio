// "In This World: 1,000,000 Steps" — ElevenLabs (Theo: Chase, Grandma: Grandma Maria, eleven_v4) + million-3d preset.
// World rule: everyone is born with 1,000,000 steps on the chest. At zero you don't die: you freeze where you stand, forever.
// Theo has 3, Grandma has 2, exactly 5 steps between them: they spent them all walking to each other. Validated recipe: VIRAL_PLAYBOOK 10.15
// (narration = Theo's thoughts with the mouth shut; real speech only in short lines, in quotes; no editor SFX; few marked transitions).
import fs from "node:fs";

const r3 = (n) => Math.round(n * 1000) / 1000;
const load = (f) => JSON.parse(fs.readFileSync(f, "utf8")).map(([text, s, e]) => ({ text, s, e }));
const SRC = {
  mind: { src: "voz/st-theo.mp3", words: load("public/voz/words/st-theo.json"), who: "theo", spoken: false },
  theo: { src: "voz/st-theo.mp3", words: load("public/voz/words/st-theo.json"), who: "theo", spoken: true },
  grandma: { src: "voz/st-grandma.mp3", words: load("public/voz/words/st-grandma.json"), who: "grandma", spoken: true },
};
const clips = [];
const words = [];
/** place source seconds a..b of a voice at `start`; returns the end time */
const place = (kind, start, a, b) => {
  const S = SRC[kind];
  clips.push({ src: S.src, startSec: r3(start), trimStartSec: a, durationSec: r3(b - a), volume: kind === "grandma" ? 1.05 : 1.0 });
  const list = S.words.filter((w) => w.s >= a - 0.01 && w.s < b);
  list.forEach((w, i) =>
    words.push({ who: S.who, spoken: S.spoken, text: S.spoken ? `${i === 0 ? "“" : ""}${w.text}${i === list.length - 1 ? "”" : ""}` : w.text, start: r3(start + Math.max(w.s, a) - a), end: r3(start + Math.min(w.e, b) - a) }),
  );
  return r3(start + b - a);
};
// source cut points sit inside the measured silences of each mp3
let T = place("mind", 0.3, 0.0, 3.56); // In this world, you're born with one million steps.
T = place("mind", T + 0.25, 3.6, 7.72); // Nobody runs. Nobody dances. Everybody saves.
T = place("mind", T + 0.3, 7.75, 11.34); // And when it hits zero... nobody tells you what happens.
T = place("mind", T + 0.4, 11.4, 14.17); // I'm twelve. And I have three steps left.
T = place("mind", T + 0.25, 14.17, 15.58); // My grandma has two.
T = place("mind", T + 0.3, 15.6, 18.69); // Five steps between us. Exactly five.
const FB = r3(T + 0.3);
T = place("mind", FB + 0.35, 18.7, 21.69); // I spent mine walking to her house. Every day.
T = place("mind", T + 0.3, 21.7, 24.12); // And she spent hers... walking me back.
const BACK = r3(T + 0.35);
T = place("theo", BACK + 0.4, 24.15, 26.55); // "Grandma... I can't reach you!"
T = place("grandma", T + 0.45, 0.0, 1.5); // "Then we meet in the middle."
T = place("mind", T + 0.4, 26.56, 28.76); // If I walk, I hit zero.
const POINT = r3(T + 0.3);
T = place("grandma", POINT + 0.4, 2.2, 4.72); // "Zero isn't the end, sweetheart."
const BENCH = r3(T + 0.15);
T = place("grandma", BENCH + 0.25, 4.76, 6.6); // "You just... stay."
const COUNT = r3(T + 0.6);
T = place("theo", COUNT + 0.2, 28.8, 29.6); // "Three..."
const COUNT2 = r3(T + 0.15);
T = place("grandma", COUNT2 + 0.2, 6.85, 8.1); // "Two..."
const COUNT3 = r3(T + 0.15);
T = place("theo", COUNT3 + 0.2, 30.0, 30.75); // "One."
const WALK = r3(T + 0.25);
const WALK_START = r3(WALK + 0.45); // first step (scene beat)
const HUG = r3(WALK_START + 3.0); // the hug shot starts right before the last step lands
const FREEZE = r3(WALK_START + 4.35); // flash: they stay
const VOICE_START = r3(FREEZE + 3.2);
const VOICE_END = place("mind", VOICE_START, 30.76, 33.1); // So now we stay. Together.
const CTA = r3(VOICE_END + 0.5);
const TOTAL = r3(CTA + 4.2);

const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const idx = (word, n = 1) => {
  let c = 0;
  for (let i = 0; i < words.length; i++) if (clean(words[i].text) === clean(word) && ++c === n) return i;
  throw new Error(`anchor not found: ${word}#${n}`);
};
const at = (word, n = 1) => words[idx(word, n)].start;
const cut = (word, n = 1) => {
  const i = idx(word, n);
  return i === 0 ? 0 : r3(Math.min(words[i].start - 0.04, (words[i - 1].end + words[i].start) / 2));
};

const QUIET = { type: "smooth-fade", durationSec: 0.3, sfx: "none", sfxVolume: 0 };
const BLUR = { type: "cross-blur", durationSec: 0.6, sfx: "none", sfxVolume: 0 }; // into and out of the flashback
const FLASH = { type: "flash", durationSec: 0.25, sfx: "none", sfxVolume: 0 }; // they stay

const S = (cutAt, shot, name, opts = {}) => ({ cutAt, shot, name, ...opts });
const plan = [
  S(0, "ms-hook", "01 Rua principal: todo mundo parado na esteira, contadores no peito (gancho)", {
    overlays: [{ type: "hook", at: 0.15, until: cut("Nobody", 1) - 0.1, position: "upper-third", eyebrow: "IN THIS WORLD", title: "You're born with 1,000,000 steps.", highlightWord: "1,000,000 steps.", sfx: "none" }],
  }),
  S(cut("one", 1), "ms-baby", "02 Bebe no carrinho: 1,000,000"),
  S(cut("Nobody", 1), "ms-walkway", "03 Esteira rolante: ninguem anda"),
  S(cut("Everybody"), "ms-chair", "04 O cara na cadeira de escritorio puxada pelo cachorro"),
  S(cut("And", 1), "ms-statue", "05 O homem congelado no meio do passo, pombo na cabeca"),
  S(cut("nobody", 3), "ms-statue-close", "06 Close: rosto parado, contador 0 apagado"),
  S(cut("I'm"), "ms-theo-chest", "07 Theo: do rosto ao peito, contador 3"),
  S(cut("My", 1), "ms-grandma", "08 A avo na frente da casa dela: 2"),
  S(cut("Five"), "ms-top", "09 De cima: as 5 pedras acendem uma a uma", { beats: [at("Five") + 0.1] }),
  S(FB, "ms-fb-day", "10 Flashback: o Theo pequeno indo pra casa dela todo dia", { transitionIn: BLUR }),
  S(cut("And", 3), "ms-fb-rain", "11 Mesmo caminho na chuva: ela o leva de volta"),
  S(BACK, "ms-theo-call", "12 De volta: Grandma... I can't reach you!", { transitionIn: BLUR }),
  S(cut("Then"), "ms-grandma-reply", "13 A avo: Then we meet in the middle"),
  S(cut("If"), "ms-fear", "14 Close do Theo com medo: se eu andar, chego a zero"),
  S(POINT, "ms-point", "15 A avo aponta o banco: Zero isn't the end", { beats: [at("Zero", 3) - 0.2] }),
  S(BENCH, "ms-bench", "16 REVELACAO: o casal congelado ha 40 anos, flores em volta"),
  S(COUNT, "ms-count-theo", "17 Theo: Three..."),
  S(COUNT2, "ms-count-grandma", "18 Avo: Two..."),
  S(COUNT3, "ms-count-theo", "19 Theo: One."),
  S(WALK, "ms-walk", "20 Os cinco passos: 3 dele, 2 dela", { beats: [WALK_START] }),
  S(HUG, "ms-hug", "21 O abraco: os contadores chegam a 0", { beats: [WALK_START] }),
  S(FREEZE, "ms-frozen", "22 Ficaram: luz dourada, alguem para e deixa uma flor", { transitionIn: FLASH, beats: [WALK_START] }),
  S(r3(VOICE_START - 0.35), "ms-frozen-end", "23 Os dois parados, abracados; So now we stay. Together.; CTA", {
    beats: [WALK_START],
    overlays: [{ type: "cta", at: CTA, until: TOTAL, position: "upper-third", eyebrow: "IN THIS WORLD", title: "Who would you spend your last step on?", highlightWord: "last step", subtitle: "Send this to them 👣", buttonText: "PART 2?", sfx: "none", animation: "pop" }],
  }),
];
for (let i = 1; i < plan.length; i++) {
  if (plan[i].cutAt <= plan[i - 1].cutAt + 0.5) throw new Error(`scene ${i + 1} (${plan[i].shot}) too short: ${plan[i - 1].cutAt} -> ${plan[i].cutAt}`);
}

const scenes = plan.map((sc, i) => {
  const tIn = sc.transitionIn ?? (i === 0 ? null : QUIET);
  const next = plan[i + 1];
  const tOut = next ? next.transitionIn ?? QUIET : null;
  const start = i === 0 ? 0 : r3(sc.cutAt - tIn.durationSec / 2);
  const end = next ? r3(next.cutAt + tOut.durationSec / 2) : TOTAL;
  const dur = r3(end - start);
  const talk = words
    .filter((w) => w.spoken && w.end > start && w.start < end)
    .map((w) => ({ who: w.who, startSec: r3(Math.max(0, w.start - start)), endSec: r3(Math.min(dur, w.end - start)) }));
  const beats = (sc.beats ?? []).map((bt) => r3(bt - start));
  const overlays = (sc.overlays ?? []).map(({ at: oAt, until, ...rest }) => {
    const s = r3(Math.max(0, oAt - start));
    return { ...rest, startSec: s, durationSec: r3(Math.max(0.4, Math.min(dur - s, until - oAt))) };
  });
  const scene = {
    id: `scene-${String(i + 1).padStart(2, "0")}-${sc.shot}`,
    name: sc.name,
    durationSec: dur,
    layout: "full",
    proceduralBackground: { preset: "million-3d", shot: sc.shot, faces: {}, talk, beats, speed: 1 },
    overlays,
  };
  if (i > 0) scene.transition = tIn; // the editor reads `transition`
  return scene;
});

const emphasis = new Set(["world", "million", "steps", "runs", "dances", "saves", "zero", "three", "two", "five", "exactly", "every", "back", "grandma", "reach", "middle", "end", "stay", "together", "one"]);
const captionWords = words.map((w) => ({ text: w.text, startSec: w.start, endSec: w.end, emphasis: emphasis.has(clean(w.text)) }));

const project = {
  version: "1.0",
  title: "One Million Steps",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#0EA5E9", secondaryColor: "#F59E0B", accentColor: "#FACC15", backgroundColor: "#070b14", surfaceColor: "#111827", textColor: "#FAFAFA", mutedTextColor: "#CBD5E1", channelName: "Remotion AI Studio", channelHandle: "@remotionstudio" },
  look: { preset: "cinematic", brightness: 1.03, contrast: 1.05, saturation: 1.08, vignette: 0.18, filmGrain: 0.03, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "smooth-fade", defaultTransitionDurationSec: 0.3, overrideCuts: false, cameraDrift: 0.35 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: captionWords },
  audio: {
    voiceover: clips.map((c) => ({ ...c, playbackRate: 1, fadeInSec: 0.02, fadeOutSec: 0.04 })),
    music: { src: "music/million-trilha.wav", startSec: 0, trimStartSec: 0, volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 0.6, ducking: { enabled: true, duckToVolume: 0.55, attackSec: 0.12, releaseSec: 0.3 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/one-million-steps.json", JSON.stringify(project, null, 2) + "\n");

const cutOf = (shot, n = 1) => plan.filter((p) => p.shot === shot)[n - 1].cutAt;
const mix = {
  total: TOTAL,
  baby: cutOf("ms-baby"),
  chair: cutOf("ms-chair"),
  statue: cutOf("ms-statue"),
  chest: cutOf("ms-theo-chest"),
  top: cutOf("ms-top"),
  fb: FB,
  back: BACK,
  bench: BENCH,
  count: COUNT,
  walk: WALK_START,
  freeze: FREEZE,
  cta: CTA,
};
const mixArgs = Object.values(mix).map((n) => r3(n)).join(" ");
console.log(JSON.stringify({ ok: true, scenes: scenes.length, totalSec: TOTAL, revealPct: `${Math.round((BENCH / TOTAL) * 100)}%`, mixKeys: Object.keys(mix).join(" "), mixArgs }, null, 2));
