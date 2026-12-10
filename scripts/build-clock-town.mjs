// "The Clock Town" — ElevenLabs voices (Leo: Chase, dad: Nick; eleven_v4) + clock-town-3d preset.
// World rule: the town is built on a giant clock counting down to zero. Every hour the tower's shadow
// sweeps Main Street; whoever touches the ground is pulled under to push the gears back. Leo's dad
// (missing poster planted at 10 s) is down there. Only open mystery: what happens at zero.
// Rules applied: VIRAL_PLAYBOOK 10.10 / 10.12 / 10.13 (no editor SFX, 2 marked transitions, scare = hard cut).
import fs from "node:fs";

const r3 = (n) => Math.round(n * 1000) / 1000;
const leoW = JSON.parse(fs.readFileSync("public/voz/words/ct-leo.json", "utf8")).map(([text, s, e]) => ({ text, s, e }));
const dadW = JSON.parse(fs.readFileSync("public/voz/words/ct-dad.json", "utf8")).map(([text, s, e]) => ({ text, s, e }));

// voice segments: [voice, src, trimStart, trimEnd, gapAfter]
const LEO_A_END = 38.2; // "...three years ago."
const LEO_B_END = 41.24; // "Above us, the bell rings... once."
const SEGS = [
  ["leo", "voz/ct-leo.mp3", 0, LEO_A_END, 0.45],
  ["dad", "voz/ct-dad.mp3", 0.1, 8.72, 0.45],
  ["leo", "voz/ct-leo.mp3", LEO_A_END, LEO_B_END, 0],
];
const START = 0.3;
const clips = [];
const words = [];
let t = START;
for (const [who, src, a, b, gap] of SEGS) {
  clips.push({ src, startSec: r3(t), trimStartSec: a, durationSec: r3(b - a), volume: who === "dad" ? 1.05 : 1.0 });
  const W = who === "dad" ? dadW : leoW;
  for (const w of W) if (w.s >= a && w.s < b) words.push({ who, text: w.text, start: r3(t + w.s - a), end: r3(t + Math.min(w.e, b) - a) });
  t += b - a + gap;
}
const END_VOICE = r3(t);
const ONCE = words.find((w) => w.text === "once.").start;
const SIL = r3(ONCE + 1.7); // bell decays, then total silence
const CTA = r3(SIL + 1.6);
// "Comment ZERO for part two." spoken over the CTA card
clips.push({ src: "voz/ct-leo.mp3", startSec: r3(CTA + 0.15), trimStartSec: LEO_B_END, durationSec: r3(43.3 - LEO_B_END), volume: 1.0 });
for (const w of leoW) if (w.s >= LEO_B_END) words.push({ who: "leo", text: w.text, start: r3(CTA + 0.15 + w.s - LEO_B_END), end: r3(CTA + 0.15 + w.e - LEO_B_END) });
const TOTAL = r3(CTA + 0.15 + (43.3 - LEO_B_END) + 1.4);

// anchors
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const idx = (word, n = 1, who = null) => {
  let c = 0;
  for (let i = 0; i < words.length; i++) if ((!who || words[i].who === who) && clean(words[i].text) === clean(word) && ++c === n) return i;
  throw new Error(`anchor not found: ${word}#${n}`);
};
const at = (word, n = 1, who = null) => words[idx(word, n, who)].start;
const cut = (word, n = 1, who = null) => {
  const i = idx(word, n, who);
  return i === 0 ? 0 : r3(Math.min(words[i].start - 0.04, (words[i - 1].end + words[i].start) / 2));
};

// transitions (10.13): quiet smooth-fades; only 2 marked (action whip + reveal flash); the scare is a hard cut
const QUIET = { type: "smooth-fade", durationSec: 0.3, sfx: "none", sfxVolume: 0 };
const WHIP = { type: "whip-right", durationSec: 0.32, sfx: "none", sfxVolume: 0 }; // action: the shadow is coming
const CUT = { type: "cut", durationSec: 0, sfx: "none", sfxVolume: 0 }; // scare: the shadow hits
const FLASH = { type: "flash", durationSec: 0.25, sfx: "none", sfxVolume: 0 }; // reveal: it's my dad

const S = (cutAt, shot, name, opts = {}) => ({ cutAt, shot, name, ...opts });
const plan = [
  S(0, "ct-tower", "01 Praca: torre do relogio 11:59, feira, Leo e Biscuit de costas (gancho)", {
    overlays: [{ type: "hook", at: 0.15, until: cut("clock") - 0.1, position: "upper-third", eyebrow: "MY TOWN HAS ONE RULE", title: "Never touch the ground at the bell.", highlightWord: "ground", sfx: "none" }],
  }),
  S(cut("clock"), "ct-shadow-street", "02 Vista alta: a sombra da torre varre a Main Street"),
  S(cut("When"), "ct-jump", "03 Lateral: as pessoas pulam em onda quando a sombra passa"),
  S(cut("Nobody"), "ct-leo-look", "04 Close do Leo olhando a torre, Biscuit sentado", { faces: { leo: "nervous" } }),
  S(cut("whoever's"), "ct-posters", "05 Mural de desaparecidos (pista: TOM REED, 3 anos)"),
  S(cut("Twelve"), "ct-bell", "06 Relogio bate 12:00, o sino balanca, pombos voam", { beats: [at("bell")] }),
  S(cut("I'm"), "ct-market-walk", "07 Leo atravessa a feira com o Biscuit na coleira"),
  S(cut("shadow's"), "ct-shadow-coming", "08 Por cima do ombro: a sombra vindo rapido, gente pulando", { transitionIn: WHIP }),
  S(cut("Jump"), "ct-jump-dog", "09 Leo pula gritando, o Biscuit nao", { beats: [at("Jump") - 0.15] }),
  S(cut("He", 1), "ct-grab", "10 Leo agarra o Biscuit"),
  S(cut("and", 1), "ct-grate", "11 O pe preso no bueiro, a sombra a 1 metro"),
  S(cut("The", 6), "ct-hit", "12 A sombra engole os dois (corte seco)", { transitionIn: CUT }),
  S(cut("The", 7), "ct-open", "13 A rua abre como uma boca, brilho laranja", { beats: [at("opens")] }),
  S(cut("I", 2), "ct-fall", "14 Queda pelo poco, luz do dia ficando pequena"),
  S(cut("Gears"), "ct-gears", "15 A caverna: engrenagens gigantes debaixo da cidade"),
  S(cut("And", 2), "ct-people", "16 Centenas de pessoas empurrando as engrenagens pra tras"),
  S(cut("A", 3), "ct-man-turns", "17 Um homem de costas se vira", { beats: [at("turns")] }),
  S(cut("It's", 1, "leo"), "ct-dad", "18 O rosto do pai (barba, o mesmo do cartaz)", { transitionIn: FLASH }),
  S(cut("He", 2), "ct-leo-shock", "19 Leo em choque, abracando o Biscuit"),
  S(cut("Leo", 1, "dad"), "ct-dad-talk", "20 O pai fala com o Leo"),
  S(cut("Every", 1, "dad"), "ct-dial", "21 O mostrador do ZERO na parede da caverna"),
  S(cut("It's", 1, "dad"), "ct-dial-close", "22 Close: o ponteiro a 1 minuto do ZERO"),
  S(cut("Above"), "ct-bell-once", "23 Olhando pro buraco: o sino toca uma vez; tudo para; CTA", {
    beats: [at("once"), SIL],
    overlays: [{ type: "cta", at: CTA, until: TOTAL, position: "upper-third", eyebrow: "ONE MINUTE TO ZERO", title: "What happens at zero?", highlightWord: "zero?", subtitle: "Comment ZERO 👇", buttonText: "PART 2?", sfx: "none", animation: "pop" }],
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
    .filter((w) => w.end > start && w.start < end)
    .map((w) => ({ who: w.who, startSec: r3(Math.max(0, w.start - start)), endSec: r3(Math.min(dur, w.end - start)) }));
  const beats = (sc.beats ?? []).map((bt) => r3(Math.max(0.05, bt - start)));
  const overlays = (sc.overlays ?? []).map(({ at: oAt, until, ...rest }) => {
    const s = r3(Math.max(0, oAt - start));
    return { ...rest, startSec: s, durationSec: r3(Math.max(0.4, Math.min(dur - s, until - oAt))) };
  });
  const scene = {
    id: `scene-${String(i + 1).padStart(2, "0")}-${sc.shot}`,
    name: sc.name,
    durationSec: dur,
    layout: "full",
    proceduralBackground: { preset: "clock-town-3d", shot: sc.shot, faces: sc.faces ?? {}, talk, beats, speed: 1 },
    overlays,
  };
  if (i > 0) scene.transition = tIn; // the editor reads `transition` (missing -> flow default + whoosh-soft)
  return scene;
});

const emphasis = new Set(["shadow", "jumps", "disappears", "twelve", "bell", "biscuit", "jump", "stuck", "grate", "mouth", "dark", "gears", "hundreds", "backwards", "dad", "vanished", "clock", "zero", "once"]);
const captionWords = words.map((w) => ({
  text: clean(w.text) === "twelve" ? "12" : clean(w.text) === "three" ? "3" : w.text,
  startSec: w.start,
  endSec: w.end,
  emphasis: emphasis.has(clean(w.text)),
}));

const project = {
  version: "1.0",
  title: "The Clock Town",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#C9A227", secondaryColor: "#EF4444", accentColor: "#FACC15", backgroundColor: "#0b0906", surfaceColor: "#17120c", textColor: "#FAFAFA", mutedTextColor: "#E7DCC8", channelName: "Remotion AI Studio", channelHandle: "@remotionstudio" },
  look: { preset: "cinematic", brightness: 1.03, contrast: 1.06, saturation: 1.08, vignette: 0.2, filmGrain: 0.03, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "smooth-fade", defaultTransitionDurationSec: 0.3, overrideCuts: false, cameraDrift: 0.35 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: captionWords },
  audio: {
    voiceover: clips.map((c) => ({ ...c, playbackRate: 1, fadeInSec: 0.02, fadeOutSec: 0.04 })),
    music: { src: "music/clock-town-trilha.wav", startSec: 0, trimStartSec: 0, volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 0.6, ducking: { enabled: true, duckToVolume: 0.55, attackSec: 0.12, releaseSec: 0.3 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/clock-town.json", JSON.stringify(project, null, 2) + "\n");

const cutOf = (shot) => plan.find((p) => p.shot === shot).cutAt;
const mix = {
  total: TOTAL,
  street: cutOf("ct-shadow-street"),
  jumpS: cutOf("ct-jump"),
  bell: at("bell"),
  market: cutOf("ct-market-walk"),
  coming: cutOf("ct-shadow-coming"),
  jump: at("Jump") - 0.15,
  stuck: at("stuck"),
  hit: cutOf("ct-hit"),
  open: at("opens"),
  fall: cutOf("ct-fall"),
  gears: cutOf("ct-gears"),
  turns: at("turns"),
  dad: at("It's", 1, "leo"),
  once: ONCE,
  sil: SIL,
  cta: CTA,
};
const mixArgs = Object.values(mix).map((n) => r3(n)).join(" ");
console.log(JSON.stringify({ ok: true, scenes: scenes.length, totalSec: TOTAL, voiceEnd: END_VOICE, revealPct: `${Math.round((mix.dad / TOTAL) * 100)}%`, clips: clips.length, mixKeys: Object.keys(mix).join(" "), mixArgs }, null, 2));
