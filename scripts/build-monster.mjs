// "In This World: The Monster Under the Bridge" — ElevenLabs (Lily: Clara; Tom: Chase; teacher: Nick; Joe's wife: Grandma Maria; eleven_v4)
// + monster-3d preset. Recipe VIRAL_PLAYBOOK 10.15 + director checklist 10.19 + animation base (section 11).
// World rule: once a year the town picks someone to ask the monster under the old bridge ONE question. If it answers right, you vanish.
// It knows everything, but it never uses its own voice: it only knows what someone has already said out loud, so it answers
// in the voice of whoever said it. Lily asks the one thing nobody ever said out loud: its name. It can't answer, and it cries.
// Open mystery (the CTA): what will its name be?
import fs from "node:fs";

const r3 = (n) => Math.round(n * 1000) / 1000;
const load = (f) => JSON.parse(fs.readFileSync(f, "utf8")).map(([text, s, e]) => ({ text, s, e }));
const raw = (arr) => arr.map(([text, s, e]) => ({ text, s, e }));
const SRC = {
  mind: { src: "voz/mb-lily.mp3", words: load("public/voz/words/mb-lily.json"), who: "lily", spoken: false },
  lily: { src: "voz/mb-lily-say.mp3", words: load("public/voz/words/mb-lily-say.json"), who: "lily", spoken: true },
  // numbers joined back into digits for the caption (the voice says them in full)
  tom: { src: "voz/mb-tom.mp3", words: raw([["What's", 0.08, 0.32], ["7,382", 0.4, 2.32], ["times", 2.52, 2.72], ["41?", 2.8, 3.6]]), who: "tom", spoken: true },
  // the monster speaking with the teacher's voice / with Joe's wife's voice
  teacher: { src: "voz/mb-teacher.mp3", words: raw([["302,662.", 0.16, 3.6]]), who: "monster", spoken: true },
  wife: { src: "voz/mb-wife.mp3", words: load("public/voz/words/mb-wife.json"), who: "monster", spoken: true },
};
const VOL = { mind: 1.0, lily: 1.05, tom: 1.0, teacher: 1.0, wife: 1.1 };
const clips = [];
const words = [];
const place = (kind, start, a, b) => {
  const S = SRC[kind];
  clips.push({ src: S.src, startSec: r3(start), trimStartSec: a, durationSec: r3(b - a), volume: VOL[kind] });
  const list = S.words.filter((w) => w.s >= a - 0.01 && w.s < b);
  list.forEach((w, i) =>
    words.push({ who: S.who, spoken: S.spoken, text: S.spoken ? `${i === 0 ? "“" : ""}${w.text}${i === list.length - 1 ? "”" : ""}` : w.text, start: r3(start + Math.max(w.s, a) - a), end: r3(start + Math.min(w.e, b) - a) }),
  );
  return r3(start + b - a);
};
// source cut points measured in silences (energy probe of mb-lily.mp3)
let T = place("mind", 0.3, 0.0, 3.92); // In my town, a monster lives under the old bridge.
const SQUARE = r3(T + 0.05);
T = place("mind", SQUARE + 0.1, 3.92, 7.41); // Once a year, someone has to ask it one question.
const WALL = r3(T + 0.05);
T = place("mind", WALL + 0.1, 7.41, 10.3); // If it answers right... you vanish.
const BOARD = r3(T + 0.1);
T = place("mind", BOARD + 0.1, 10.3, 11.33); // This year...
const LAND = r3(T + 0.25); // the flip board settles on L-I-L-Y in the pause
const PICKED = r3(LAND + 0.65); // hold LILY long enough to read
T = place("mind", PICKED + 0.15, 11.33, 12.47); // they picked me.
const CROWD = r3(T + 0.05);
T = place("mind", CROWD + 0.1, 12.47, 13.97); // Nobody has ever won.
const TOM = r3(T + 0.15);
T = place("mind", TOM + 0.15, 14.21, 17.05); // Last year, Tom asked the hardest math he knew.
const TOMASK = r3(T + 0.05);
T = place("tom", TOMASK + 0.25, 0.0, 3.6); // "What's 7,382 times 41?"
const TANS = r3(T + 0.1);
const EYES_FLARE = r3(TANS + 0.3);
T = place("teacher", TANS + 0.5, 0.05, 3.6); // "302,662." (the teacher's voice)
const VANISH = r3(T + 0.15);
T = place("mind", VANISH + 0.45, 17.05, 17.83); // Gone.
const TEACH = r3(T + 0.05);
T = place("mind", TEACH + 0.1, 17.83, 19.79); // And that was our teacher's voice.
const JOE = r3(T + 0.15);
T = place("mind", JOE + 0.15, 19.79, 21.93); // Old Joe didn't even try to win.
const JOE2 = r3(T + 0.05);
T = place("mind", JOE2 + 0.1, 21.93, 24.3); // He asked for his wife's last words.
const JANS = r3(T + 0.1);
T = place("wife", JANS + 0.4, 0.05, 1.92); // "Take your umbrella, Joe." (his wife's voice)
const SMILE = r3(T + 0.1);
T = place("mind", SMILE + 0.3, 24.3, 26.9); // He smiled. Then he was gone too.
const GOT = r3(T + 0.1);
T = place("mind", GOT + 0.15, 26.9, 29.98); // That's when I got it. It never uses its own voice.
const HIGH = r3(T + 0.05);
T = place("mind", HIGH + 0.1, 29.98, 32.93); // It only knows what someone has already said out loud.
const RAIL = r3(T + 0.05);
T = place("mind", RAIL + 0.1, 32.93, 36.18); // So I need a question nobody here has ever answered.
const ASK = r3(T + 0.1);
const ASK_AT = r3(ASK + 0.6);
T = place("lily", ASK_AT, 0.15, 2.48); // "What's... your name?"
const SILENT = r3(T + 0.25); // hard cut to the eyes: the mouth opens, nothing comes out
T = place("mind", SILENT + 1.4, 36.52, 39.08); // Nothing. Nobody in this town ever asked it.
const LEVEL = r3(T + 0.05);
T = place("mind", LEVEL + 0.1, 39.08, 40.99); // So nobody ever told it.
const CRY = r3(T + 0.05);
T = place("mind", CRY + 0.1, 40.99, 42.8); // And now... it's crying.
const FINAL = r3(T + 0.35);
const CTA = r3(T + 1.5); // ~1.5 s of silence before the CTA line
T = place("mind", CTA, 42.88, 45.84); // Give it a name in the comments. Tomorrow, I'll tell it.
const TOTAL = r3(T + 1.3);

const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const idx = (word, n = 1) => {
  let c = 0;
  for (let i = 0; i < words.length; i++) if (clean(words[i].text) === clean(word) && ++c === n) return i;
  throw new Error(`anchor not found: ${word}#${n}`);
};
const at = (word, n = 1) => words[idx(word, n)].start;

const QUIET = { type: "smooth-fade", durationSec: 0.3, sfx: "none", sfxVolume: 0 };
const WHIP = { type: "whip-right", durationSec: 0.35, sfx: "none", sfxVolume: 0 }; // her name lands: the town turns to her
const FLASH = { type: "flash", durationSec: 0.25, sfx: "none", sfxVolume: 0 }; // Tom vanishes: the rule is proven
const CUT = { type: "cut", durationSec: 0, sfx: "none", sfxVolume: 0 }; // after her question: straight onto the eyes

const S = (cutAt, shot, name, opts = {}) => ({ cutAt, shot, name, ...opts });
const plan = [
  S(0, "mb-hook", "01 Olhos gigantes abrem no escuro do arco da ponte (camera baixa, 26 mm)", {
    overlays: [{ type: "hook", at: 0.15, until: SQUARE - 0.1, position: "upper-third", eyebrow: "IN THIS WORLD", title: "Ask the monster ONE question.", highlightWord: "ONE", subtitle: "If it answers right… you vanish.", sfx: "none" }],
  }),
  S(SQUARE, "mb-square", "02 Praca, manha: faixa QUESTION DAY, multidao, bandeirinhas, pombos"),
  S(WALL, "mb-wall", "03 Mural dos sumidos: retratos, velas, flores (aproximacao lenta)"),
  S(BOARD, "mb-board", "04 Painel de sorteio girando as letras ate L-I-L-Y", { beats: [LAND] }),
  S(PICKED, "mb-picked", "05 Close 85 mm: a Lily gela, recua e aperta a alca da mochila", { transitionIn: WHIP, beats: [PICKED + 0.1] }),
  S(CROWD, "mb-crowd", "06 Por cima do ombro dela: a multidao vira para olhar"),
  S(TOM, "mb-tom", "07 Flashback sepia, mesmo enquadramento da ponte: Tom confiante contando nos dedos"),
  S(TOMASK, "mb-tom-ask", "08 Tom pergunta a conta, peito estufado", { beats: [TOMASK + 0.35] }),
  S(TANS, "mb-tom-answer", "09 O monstro responde com a voz do professor; o Tom arregala os olhos", { beats: [EYES_FLARE] }),
  S(VANISH, "mb-tom-vanish", "10 Flash: o Tom vira faiscas e some. Gone.", { transitionIn: FLASH, beats: [VANISH + 0.05] }),
  S(TEACH, "mb-teacher", "11 O professor na margem, mao na boca: era a voz dele"),
  S(JOE, "mb-joe", "12 Flashback na chuva fina: Joe velho com guarda-chuva fechado e uma foto"),
  S(JOE2, "mb-joe-photo", "13 Close 85 mm: a foto da esposa nas maos dele"),
  S(JANS, "mb-joe-answer", "14 Take your umbrella, Joe: a voz dela; ele sorri", { beats: [JANS + 0.4] }),
  S(SMILE, "mb-joe-vanish", "15 Ele abre o guarda-chuva sorrindo e vira luz; o guarda-chuva cai", { beats: [at("gone", 2) - 0.05] }),
  S(GOT, "mb-walk", "16 Rua ao entardecer: Lily andando ate a ponte (camera na mao leve)", { beats: [GOT + 1.2] }),
  S(HIGH, "mb-high", "17 Camera alta: ela pequena na margem, para, olha para tras e segue", { beats: [HIGH + 1.0] }),
  S(RAIL, "mb-rail", "18 Na pedra das perguntas: mao tremendo no corrimao (aproximacao lenta)"),
  S(ASK, "mb-ask", "19 What's... your name? (antecipacao antes de falar)", { beats: [ASK_AT] }),
  S(SILENT, "mb-eyes", "20 Corte seco: close dos olhos; a boca abre e nada sai. Nothing.", { transitionIn: CUT, beats: [SILENT + 0.35] }),
  S(LEVEL, "mb-level", "21 O monstro na altura dos olhos: azul-frio vira ambar"),
  S(CRY, "mb-cry", "22 Lagrimas enormes; ele baixa a cabeca; ela solta o corrimao e se aproxima", { beats: [CRY + 0.2] }),
  S(FINAL, "mb-reach", "23 Silencio: ela estende a mao para ele", { beats: [FINAL + 0.2] }),
  S(CTA, "mb-final", "24 Plano aberto: os dois na ponte; CTA", {
    overlays: [{ type: "cta", at: CTA + 0.1, until: TOTAL, position: "upper-third", eyebrow: "IN THIS WORLD", title: "Name the monster", highlightWord: "monster", subtitle: "Comment its name 👇 the top one is Part 2", buttonText: "PART 2?", sfx: "none", animation: "pop" }],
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
    proceduralBackground: { preset: "monster-3d", shot: sc.shot, faces: { cue: String(r3(sc.cutAt - start)) }, talk, beats, speed: 1 },
    overlays,
  };
  if (i > 0) scene.transition = tIn; // the editor reads `transition`
  return scene;
});

const emphasis = new Set(["monster", "bridge", "one", "question", "vanish", "me", "nobody", "won", "tom", "hardest", "gone", "teacher", "joe", "wife", "smiled", "voice", "own", "loud", "never", "name", "nothing", "told", "crying", "7382", "41", "302662", "umbrella"]);
const captionWords = words.map((w) => ({ text: w.text, startSec: w.start, endSec: w.end, emphasis: emphasis.has(clean(w.text)) }));

const project = {
  version: "1.0",
  title: "Monster Under the Bridge",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#ffb347", secondaryColor: "#5cc8ff", accentColor: "#FACC15", backgroundColor: "#0b1020", surfaceColor: "#111827", textColor: "#FAFAFA", mutedTextColor: "#CBD5E1", channelName: "Remotion AI Studio", channelHandle: "@remotionstudio" },
  look: { preset: "cinematic", brightness: 1.04, contrast: 1.05, saturation: 1.06, vignette: 0.16, filmGrain: 0.03, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "smooth-fade", defaultTransitionDurationSec: 0.3, overrideCuts: false, cameraDrift: 0.35 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: captionWords },
  audio: {
    voiceover: clips.map((c) => ({ ...c, playbackRate: 1, fadeInSec: 0.02, fadeOutSec: 0.04 })),
    music: { src: "music/monster-trilha.wav", startSec: 0, trimStartSec: 0, volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 0.6, ducking: { enabled: true, duckToVolume: 0.55, attackSec: 0.12, releaseSec: 0.3 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/monster-bridge.json", JSON.stringify(project, null, 2) + "\n");

const mix = {
  total: TOTAL,
  square: SQUARE,
  wall: WALL,
  board: BOARD,
  land: LAND,
  picked: PICKED,
  crowd: CROWD,
  tom: TOM,
  tomask: TOMASK,
  tans: TANS,
  flare: EYES_FLARE,
  vanish: VANISH,
  teach: TEACH,
  joe: JOE,
  jans: JANS,
  smile: SMILE,
  joeGone: at("gone", 2) - 0.05,
  got: GOT,
  high: HIGH,
  rail: RAIL,
  ask: ASK,
  askAt: ASK_AT,
  silent: SILENT,
  nothing: at("nothing"),
  level: LEVEL,
  cry: CRY,
  final: FINAL,
  cta: CTA,
};
const mixArgs = Object.values(mix).map((n) => r3(n)).join(" ");
console.log(JSON.stringify({ ok: true, scenes: scenes.length, totalSec: TOTAL, revealPct: `${Math.round((at("nothing") / TOTAL) * 100)}%`, durations: scenes.map((s) => s.durationSec).join(" "), mixKeys: Object.keys(mix).join(" "), mixArgs }, null, 2));
