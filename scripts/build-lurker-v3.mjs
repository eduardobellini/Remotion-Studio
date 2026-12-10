// "The Lurker V3" — ElevenLabs voice (Jordan, eleven_v4) + rich 6-location chase (VIRAL_PLAYBOOK 10.10 + 10.12).
// World rule: the man in the top hat is Sam from the future (same silver watch, scarred face).
// Something waits in Sam's kitchen tonight, so he keeps standing between Sam and his house.
// Only open mystery: what is in the kitchen.
//
// 1) Sam's take (lk3-sam.mp3) is cut at real silences between words and the long pauses are
//    shortened (never inside a word, so whispered words survive).
// 2) The future-Sam whisper (lk3-lurker.wav, glass filter) is inserted after "...under my door."
// 3) Every scene cut sits in the pause before an anchor word.
import fs from "node:fs";

const r3 = (n) => Math.round(n * 1000) / 1000;
const samW = JSON.parse(fs.readFileSync("public/voz/words/lk3-sam.json", "utf8")).map(([text, s, e]) => ({ text, s, e }));
const lurkW = JSON.parse(fs.readFileSync("public/voz/words/lk3-lurker.json", "utf8")).map(([text, s, e]) => ({ text, s, e }));

// silences measured on lk3-sam.mp3 (peak < 700 for > 0.25 s)
const SILENCES = [
  [3.68, 4.14], [5.18, 5.56], [7.42, 7.96], [10.02, 10.54], [13.82, 14.36], [14.76, 15.26], [16, 16.42], [17.1, 17.66],
  [18.08, 18.4], [21.14, 21.56], [23.08, 23.54], [26.22, 26.64], [27.7, 28.18], [28.8, 29.46], [29.62, 30.38], [31.36, 32.1],
  [33.86, 34.54], [35.42, 35.76], [37.1, 37.82], [39, 39.7], [40.98, 41.28], [42.22, 42.66], [43.14, 43.58], [44.78, 45.48],
  [46.62, 47.28], [48.96, 49.74],
];
const SAM_END = 52.0;
// a silence is a valid cut only if no word starts inside it (protects quiet/whispered words)
const cuts = SILENCES.filter(([a, b]) => b - a > 0.4 && !samW.some((w) => w.s > a + 0.02 && w.s < b - 0.04));

// gap (output) after the segment that ends at a given cut, by the next word
const GAP_DEFAULT = 0.3;
const gapBefore = { "No!": 0.16, "He's#lifting": 0.42, "And#the": 0.55, "Fine,": 0.2 };
const nextWord = (t) => samW.find((w) => w.s >= t);

// build sam segments [srcStart, srcEnd]
const segs = [];
let cur = 0.0;
for (const [a, b] of cuts) {
  segs.push({ s: cur, e: a + 0.06 });
  cur = b - 0.05;
}
segs.push({ s: cur, e: SAM_END });

// timeline
const START = 0.3;
const LURK_TRIM = 0.5;
const LURK_END = 3.0;
const clips = [];
const words = [];
let t = START;
let lurkStart = null;
segs.forEach((sg, i) => {
  const dur = r3(sg.e - sg.s);
  clips.push({ src: "voz/lk3-sam.mp3", startSec: r3(t), trimStartSec: r3(sg.s), durationSec: dur, volume: 1.0 });
  for (const w of samW) if (w.s >= sg.s && w.s < sg.e) words.push({ who: "sam", text: w.text, start: r3(t + w.s - sg.s), end: r3(t + Math.min(w.e, sg.e) - sg.s) });
  t += dur;
  const last = samW.filter((w) => w.s >= sg.s && w.s < sg.e).pop();
  if (last && last.text === "door.") {
    // future Sam whispers through the glass
    t += 0.5;
    lurkStart = r3(t);
    clips.push({ src: "voz/lk3-lurker.wav", startSec: lurkStart, trimStartSec: LURK_TRIM, durationSec: r3(LURK_END - LURK_TRIM), volume: 1.15 });
    for (const w of lurkW) words.push({ who: "lurker", text: w.text, start: r3(t + w.s - LURK_TRIM), end: r3(t + w.e - LURK_TRIM) });
    t += LURK_END - LURK_TRIM + 0.4;
    return;
  }
  if (i + 1 < segs.length) {
    const nw = nextWord(segs[i + 1].s + 0.04);
    const nn = samW[samW.indexOf(nw) + 1];
    const key2 = nw && nn ? `${nw.text}#${nn.text.replace(/[^a-z]/gi, "")}` : "";
    const g = gapBefore[key2] ?? gapBefore[nw?.text] ?? GAP_DEFAULT;
    t += g;
  }
});
const END_VOICE = r3(t);
const SIL = r3(END_VOICE + 0.9); // lights die -> total silence
const CTA = r3(SIL + 2.2);
const TOTAL = r3(CTA + 3.8);

// anchors
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const idx = (word, n = 1, who = null) => {
  let c = 0;
  for (let i = 0; i < words.length; i++) if ((!who || words[i].who === who) && clean(words[i].text) === clean(word) && ++c === n) return i;
  throw new Error(`anchor not found: ${word}#${n}`);
};
const at = (word, n = 1, who = null) => words[idx(word, n, who)].start;
const endOf = (word, n = 1, who = null) => words[idx(word, n, who)].end;
const cut = (word, n = 1, who = null) => {
  const i = idx(word, n, who);
  return i === 0 ? 0 : r3(Math.min(words[i].start - 0.04, (words[i - 1].end + words[i].start) / 2));
};

// transitions (10.10): quiet smooth-fade everywhere; exactly 4 marked ones, each with one meaning
const QUIET = { type: "smooth-fade", durationSec: 0.3, sfx: "none", sfxVolume: 0 };
const WHIP = { type: "whip-right", durationSec: 0.32, sfx: "none", sfxVolume: 0 }; // action: he starts to run
const WHIP2 = { type: "cut", durationSec: 0, sfx: "none", sfxVolume: 0 }; // shock: hard cut, he is already at the corner (no sound, no effect)
const ZOOM = { type: "smooth-fade", durationSec: 0.3, sfx: "none", sfxVolume: 0 }; // the note: quiet cut (only 2 marked transitions now)
const FLASH = { type: "flash", durationSec: 0.25, sfx: "none", sfxVolume: 0 }; // reveal: it's my face

const S = (cutAt, shot, name, opts = {}) => ({ cutAt, shot, name, ...opts });
const plan = [
  S(0, "lv3-street-walk", "01 Rua: Sam andando, olhando pra frente (gancho)", {
    faces: { sam: "nervous" },
    overlays: [
      { type: "hook", at: 0.15, until: cut("Every") - 0.1, position: "upper-third", eyebrow: "TOP HAT. NO FACE.", title: "He's been watching me for 3 blocks.", highlightWord: "3 blocks.", sfx: "none" },
    ],
  }),
  S(cut("Every"), "lv3-street-pov", "02 POV: Lurker parado entre o Sam e a casa azul ao fundo"),
  S(cut("Nope"), "lv3-alley-turn", "03 Rua: Sam desvia e entra no beco", { transitionIn: WHIP }),
  S(cut("Come"), "lv3-alley-run", "04 Beco: corrida de frente (lixeiras, escada de incendio, varal)"),
  S(cut("I", 2) , "lv3-alley-wall", "05 Beco: cartola e olhos acompanhando por cima do muro"),
  S(cut("Okay"), "lv3-alley-end", "06 Fim do beco: olha pra tras, vazio; gato derruba a lata", { beats: [at("sign") , at("him", 2)] }),
  S(cut("No", 2), "lv3-corner-block", "07 Esquina MAPLE ST: Lurker bloqueando de bracos abertos; poste apaga", { transitionIn: WHIP2, beats: [at("No", 2) + 0.05] }),
  S(cut("blocking"), "lv3-corner-face", "08 Close do Sam apavorado"),
  S(cut("Fine"), "lv3-corner-around", "09 Plano alto: Sam corre em volta dele; o Lurker so vira a cabeca"),
  S(cut("Keys"), "lv3-yard-sprint", "10 Rua da casa: portao, gramado, varanda; Lurker parado ao longe"),
  S(cut("my", 3), "lv3-key", "11 Chave tremendo na fechadura", { beats: [at("Got") - 0.2] }),
  S(cut("Locked"), "lv3-bolt", "12 Trinco girando", { beats: [at("Locked")] }),
  S(cut("I", 3), "lv3-made-it", "13 Sam encostado na porta; luz vermelha embaixo da porta da cozinha", { faces: { sam: "relief" } }),
  S(cut("Wait"), "lv3-glass", "14 Pelo vidro: ele parado, nao tenta entrar"),
  S(cut("sliding"), "lv3-note-slide", "15 Bilhete deslizando por baixo da porta", { beats: [at("sliding") + 0.1] }),
  S(r3(lurkStart - 0.25), "lv3-whisper", "16 Sussurro pelo vidro: 'Sam... get out of the house.'"),
  S(cut("The", 6), "lv3-note-read", "17 Bilhete: IT'S IN YOUR KITCHEN", { transitionIn: ZOOM, beats: [at("It's", 1) - 0.05] }),
  S(cut("And", 2), "lv3-handwriting", "18 Bilhete ao lado da lista de compras: mesma letra"),
  S(cut("He's", 6), "lv3-hat-lift", "19 Ele levanta a cartola", { beats: [at("lifting")] }),
  S(cut("it's", 2), "lv3-face", "20 Rosto do Sam mais velho, com cicatrizes", { transitionIn: FLASH }),
  S(cut("He", 1), "lv3-realize", "21 Sam olha o proprio corredor ate a cozinha", { faces: { sam: "shocked" } }),
  S(cut("And", 3), "lv3-kitchen", "22 A porta da cozinha abre", { beats: [at("door", 2) - 0.1] }),
  S(r3(SIL - 0.35), "lv3-dark", "23 Luz apaga, silencio, CTA", {
    beats: [0.35],
    overlays: [
      { type: "cta", at: CTA, until: TOTAL, position: "upper-third", eyebrow: "HE WAS PROTECTING ME", title: "Do you run back outside?", highlightWord: "outside?", subtitle: "Comment OUTSIDE or HIDE 👇", buttonText: "PART 2?", sfx: "none", animation: "pop" },
    ],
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
  const beats = (sc.beats ?? []).map((bt, k) => (sc.shot === "lv3-dark" && k === 0 ? bt : r3(Math.max(0.05, bt - start))));
  const overlays = (sc.overlays ?? []).map(({ at: oAt, until, ...rest }) => {
    const s = r3(Math.max(0, oAt - start));
    return { ...rest, startSec: s, durationSec: r3(Math.max(0.4, Math.min(dur - s, until - oAt))) };
  });
  const scene = {
    id: `scene-${String(i + 1).padStart(2, "0")}-${sc.shot}`,
    name: sc.name,
    durationSec: dur,
    layout: "full",
    proceduralBackground: { preset: "roblox-lurker-v3-3d", shot: sc.shot, faces: sc.faces ?? {}, talk, beats, speed: 1 },
    overlays,
  };
  if (i > 0) scene.transition = tIn; // the editor reads `transition` (a missing one falls back to flow default + whoosh-soft)
  return scene;
});

const emphasis = new Set(["top", "hat", "three", "blocks", "house", "alley", "wall", "him", "corner", "blocking", "street", "around", "keys", "shaking", "locked", "made", "sliding", "door", "kitchen", "handwriting", "lifting", "face", "older", "scars", "chasing", "home", "opened", "out"]);
const captionWords = words.map((w) => ({
  text: clean(w.text) === "three" ? "3" : w.text,
  startSec: w.start,
  endSec: w.end,
  emphasis: emphasis.has(clean(w.text)),
}));

const project = {
  version: "1.0",
  title: "The Lurker V3",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#EAB308", secondaryColor: "#EF4444", accentColor: "#FACC15", backgroundColor: "#060811", surfaceColor: "#111524", textColor: "#FAFAFA", mutedTextColor: "#CBD5E1", channelName: "Remotion AI Studio", channelHandle: "@remotionstudio" },
  look: { preset: "cinematic", brightness: 1.04, contrast: 1.07, saturation: 1.1, vignette: 0.24, filmGrain: 0.04, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "smooth-fade", defaultTransitionDurationSec: 0.3, overrideCuts: false, cameraDrift: 0.35 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: captionWords },
  audio: {
    voiceover: clips.map((c) => ({ ...c, playbackRate: 1, fadeInSec: 0.02, fadeOutSec: 0.04 })),
    music: { src: "music/lurker-v3-trilha.wav", startSec: 0, trimStartSec: 0, volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 0.6, ducking: { enabled: true, duckToVolume: 0.55, attackSec: 0.12, releaseSec: 0.3 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/the-lurker-v3.json", JSON.stringify(project, null, 2) + "\n");

const C = (shot) => scenes.find((s) => s.proceduralBackground.shot === shot);
const startOf = (shot) => r3(scenes.slice(0, scenes.indexOf(C(shot))).reduce((a, s) => a + s.durationSec, 0) - scenes.slice(1, scenes.indexOf(C(shot)) + 1).reduce((a, s) => a + (s.transitionIn?.durationSec ?? 0), 0));
const mix = {
  total: TOTAL,
  alley: plan.find((p) => p.shot === "lv3-alley-turn").cutAt,
  run: plan.find((p) => p.shot === "lv3-alley-run").cutAt,
  stop: plan.find((p) => p.shot === "lv3-alley-end").cutAt,
  can: at("him", 2),
  corner: at("No", 2),
  around: plan.find((p) => p.shot === "lv3-corner-around").cutAt,
  yard: plan.find((p) => p.shot === "lv3-yard-sprint").cutAt,
  keyIn: at("Got") - 0.2,
  lock: at("Locked"),
  slide: at("sliding") + 0.1,
  whisper: lurkStart,
  face: at("it's", 2),
  door: at("door", 2) - 0.1,
  sil: SIL,
  cta: CTA,
};
void startOf;
const mixArgs = Object.values(mix).map((n) => r3(n)).join(" ");
console.log(JSON.stringify({ ok: true, scenes: scenes.length, totalSec: TOTAL, voiceEnd: END_VOICE, revealPct: `${Math.round((mix.face / TOTAL) * 100)}%`, clips: clips.length, mixKeys: Object.keys(mix).join(" "), mixArgs }, null, 2));
