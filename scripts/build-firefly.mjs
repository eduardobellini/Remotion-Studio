// "In This World: Animal Bites Give You Powers" (the firefly) — ElevenLabs (Leo: Zeko, uncle: Nick, eleven_v4) + firefly-3d preset.
// World rule: an animal bite gives you its power for one day, until midnight. A firefly bite = you see 10 seconds ahead.
// Every vision of the accident is dark: the rider (eyes on his phone, dead headlight) never sees Leo. Running can't fix it.
// Fireflies don't run, they shine. Open mystery: what he saw at 11:59. Recipe VIRAL_PLAYBOOK 10.15.
import fs from "node:fs";

const r3 = (n) => Math.round(n * 1000) / 1000;
const load = (f) => JSON.parse(fs.readFileSync(f, "utf8")).map(([text, s, e]) => ({ text, s, e }));
const SRC = {
  mind: { src: "voz/fb-leo.mp3", words: load("public/voz/words/fb-leo.json"), who: "leo", spoken: false },
  leo: { src: "voz/fb-leo-say.mp3", words: load("public/voz/words/fb-leo-say.json"), who: "leo", spoken: true },
  uncle: { src: "voz/fb-uncle.mp3", words: load("public/voz/words/fb-uncle.json"), who: "uncle", spoken: true },
};
const clips = [];
const words = [];
const place = (kind, start, a, b) => {
  const S = SRC[kind];
  clips.push({ src: S.src, startSec: r3(start), trimStartSec: a, durationSec: r3(b - a), volume: kind === "uncle" ? 1.1 : 1.0 });
  const list = S.words.filter((w) => w.s >= a - 0.01 && w.s < b);
  list.forEach((w, i) =>
    words.push({ who: S.who, spoken: S.spoken, text: S.spoken ? `${i === 0 ? "“" : ""}${w.text}${i === list.length - 1 ? "”" : ""}` : w.text, start: r3(start + Math.max(w.s, a) - a), end: r3(start + Math.min(w.e, b) - a) }),
  );
  return r3(start + b - a);
};
// source cut points sit inside measured silences
let T = place("mind", 0.3, 0.1, 3.3); // In this world, if an animal bites you, you get its power.
T = place("mind", T + 0.15, 3.3, 4.4); // For one day.
const LION = r3(T + 0.15);
T = place("mind", LION + 0.25, 4.45, 6.2); // A lion bite? Super strength.
const MOS = r3(T + 0.15);
T = place("mind", MOS + 0.25, 6.25, 7.95); // A mosquito? You shrink.
const UNCLE = r3(T + 0.15);
T = place("mind", UNCLE + 0.25, 8.1, 10.0); // My uncle got bitten by a cat.
const MEOW = r3(T + 0.2);
T = place("uncle", MEOW, 0.3, 1.12); // "Meow!"
T = place("mind", T + 0.2, 10.05, 10.95); // It's been a week.
const PARK = r3(T + 0.35);
T = place("mind", PARK + 0.4, 11.0, 13.02); // Last night, a firefly bit me.
const BITE = r3(T + 0.1);
const BITE_AT = r3(BITE + 0.45);
T = place("leo", BITE_AT + 0.02, 0.12, 1.05); // "Ow!"
const EYES = r3(T + 0.3);
T = place("mind", EYES + 0.3, 13.03, 14.95); // Now I see ten seconds into the future.
const CONE_V = r3(T + 0.3);
const CONE_V_AT = r3(CONE_V + 0.45);
const CONE_R = r3(CONE_V + 1.6);
const CONE_R_AT = r3(CONE_R + 0.4);
T = place("leo", CONE_R_AT + 0.6, 1.72, 2.7); // "Nice!"
const BALL = r3(T + 0.15);
const BALL_AT = r3(BALL + 0.15);
T = place("mind", BALL + 0.5, 15.0, 16.5); // Best power ever.
const VCROSS = r3(T + 0.3);
T = place("mind", VCROSS + 0.35, 16.6, 18.4); // Then I saw this.
const BLACK = r3(T + 0.75);
const PANIC = r3(BLACK + 0.45);
T = place("leo", PANIC + 0.25, 2.8, 4.2); // "No, no, no..."
const TURN = r3(T + 0.2);
T = place("mind", TURN + 0.25, 18.6, 19.35); // Okay.
T = place("mind", T + 0.05, 19.35, 20.6); // Don't go to the crosswalk.
const TURN_AT = r3(T + 0.05);
const RUN = r3(TURN_AT + 0.7);
const AVIS = r3(RUN + 1.6);
const STOP = r3(AVIS + 1.4);
T = place("leo", STOP + 0.3, 4.32, 5.12); // "What?!"
const HIDE = r3(T + 0.3);
T = place("mind", HIDE + 0.35, 20.6, 23.0); // Every way I run, it finds me.
T = place("mind", T + 0.15, 23.0, 24.3); // Then I noticed.
const RIDER = r3(T + 0.15);
T = place("mind", RIDER + 0.3, 24.3, 26.4); // In every vision, it's dark.
T = place("mind", T + 0.1, 26.4, 27.75); // He never sees me.
const STAND = r3(T + 0.2);
T = place("mind", STAND + 0.3, 27.75, 29.2); // Fireflies don't run.
const SHINE = r3(T + 0.15);
T = place("mind", SHINE + 0.15, 29.2, 30.28); // They shine.
const BRAKE = r3(T + 0.55);
const BRAKE_AT = r3(BRAKE + 0.45);
const ROOM = r3(BRAKE + 2.6);
T = place("mind", ROOM + 0.5, 30.29, 32.03); // The power ends at midnight.
const WINDOW = r3(T + 0.2);
T = place("mind", WINDOW + 0.3, 32.03, 34.72); // At 11:59, I saw one more vision.
const EYE = r3(T + 0.15);
const CTA = r3(T + 1.3); // ~1.5 s of silence before the question
const TOTAL = r3(CTA + 3.6);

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
const WHIP = { type: "whip-right", durationSec: 0.35, sfx: "none", sfxVolume: 0 }; // he starts running
const CUT = { type: "cut", durationSec: 0, sfx: "none", sfxVolume: 0 }; // the vision goes black -> back to reality
const FLASH = { type: "flash", durationSec: 0.25, sfx: "none", sfxVolume: 0 }; // he shines

const S = (cutAt, shot, name, opts = {}) => ({ cutAt, shot, name, ...opts });
const plan = [
  S(0, "ff-hook", "01 Rua: o cara mordido por leao levantando um carro (gancho)", {
    overlays: [{ type: "hook", at: 0.15, until: LION - 0.1, position: "upper-third", eyebrow: "IN THIS WORLD", title: "Animal bites give you powers.", highlightWord: "powers.", sfx: "none" }],
  }),
  S(LION, "ff-lion", "02 Leao: forca, o carro balancando sobre a cabeca"),
  S(MOS, "ff-mosquito", "03 Mosquito: o cara minusculo acenando do lado do hidrante"),
  S(UNCLE, "ff-uncle", "04 Gato: o tio na varanda lambendo a mao, Meow!"),
  S(PARK, "ff-park", "05 Parque ao entardecer, vagalumes; um pousa na mao do Leo", { beats: [BITE_AT, BITE_AT + 0.4] }),
  S(BITE, "ff-bite", "06 Close: a mordida, Ow!", { beats: [BITE_AT - 0.7, BITE_AT] }),
  S(EYES, "ff-eyes", "07 Dia seguinte: brilho azul em volta dos olhos, 10 segundos"),
  S(CONE_V, "ff-cone-vision", "08 VISAO: a bola de sorvete cai e espatifa", { beats: [CONE_V_AT] }),
  S(CONE_R, "ff-cone-real", "09 Real: ele pega a bola com a casquinha, Nice!", { beats: [CONE_R_AT] }),
  S(BALL, "ff-ball", "10 Desvia da bola de futebol, Best power ever", { beats: [BALL_AT] }),
  S(VCROSS, "ff-vision-cross", "11 VISAO: faixa no escuro, a patinete sem farol vem, tela preta", { beats: [BLACK] }),
  S(PANIC, "ff-panic", "12 Corte seco: Leo na calcada, No no no, contador 10", { transitionIn: CUT }),
  S(TURN, "ff-turn", "13 Okay. Don't go to the crosswalk: vira e corre", { beats: [TURN_AT] }),
  S(RUN, "ff-alley-run", "14 Beco: corrida com o cenario passando (gato, poca, escada)", { transitionIn: WHIP }),
  S(AVIS, "ff-alley-vision", "15 VISAO: a patinete entra no beco na frente dele"),
  S(STOP, "ff-alley-stop", "16 Ele derrapa: What?!"),
  S(HIDE, "ff-hide", "17 Escondido atras do carro, ofegante; Then I noticed", { beats: [at("noticed.")] }),
  S(RIDER, "ff-rider", "18 VISAO de novo: poste apagado, o cara olhando o celular, sem farol"),
  S(STAND, "ff-stand", "19 Fireflies don't run: ele sai e para no meio da faixa"),
  S(SHINE, "ff-shine", "20 They shine: braços abertos, o corpo inteiro acende", { transitionIn: FLASH, beats: [at("shine.")] }),
  S(BRAKE, "ff-brake", "21 Silencio: a patinete freia a centimetros, o cara larga o celular", { beats: [BRAKE_AT] }),
  S(ROOM, "ff-room", "22 Quarto: relogio 11:59, o vagalume no pote"),
  S(WINDOW, "ff-window", "23 VISAO: um olho gigante se abre na janela", { beats: [at("vision.", 2) - 0.1] }),
  S(EYE, "ff-eye", "24 VISAO: close no olho piscando; silencio; CTA", {
    overlays: [{ type: "cta", at: CTA, until: TOTAL, position: "upper-third", eyebrow: "IN THIS WORLD", title: "What did he see at 11:59?", highlightWord: "11:59?", subtitle: "Comment what you think 👁️", buttonText: "PART 2?", sfx: "none", animation: "pop" }],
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
    proceduralBackground: { preset: "firefly-3d", shot: sc.shot, faces: { cdA: String(r3(PANIC - start)), cdB: String(r3(at("shine.") - start)) }, talk, beats, speed: 1 },
    overlays,
  };
  if (i > 0) scene.transition = tIn; // the editor reads `transition`
  return scene;
});

const emphasis = new Set(["world", "animal", "power", "lion", "strength", "mosquito", "shrink", "cat", "week", "firefly", "10", "future", "best", "this", "crosswalk", "every", "finds", "dark", "never", "fireflies", "shine", "midnight", "1159", "vision", "ow", "nice", "what", "meow"]);
const captionWords = words.map((w) => ({ text: w.text, startSec: w.start, endSec: w.end, emphasis: emphasis.has(clean(w.text)) }));

const project = {
  version: "1.0",
  title: "Firefly Bite",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#84cc16", secondaryColor: "#38bdf8", accentColor: "#FACC15", backgroundColor: "#070b14", surfaceColor: "#111827", textColor: "#FAFAFA", mutedTextColor: "#CBD5E1", channelName: "Remotion AI Studio", channelHandle: "@remotionstudio" },
  look: { preset: "cinematic", brightness: 1.04, contrast: 1.05, saturation: 1.08, vignette: 0.16, filmGrain: 0.03, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "smooth-fade", defaultTransitionDurationSec: 0.3, overrideCuts: false, cameraDrift: 0.35 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: captionWords },
  audio: {
    voiceover: clips.map((c) => ({ ...c, playbackRate: 1, fadeInSec: 0.02, fadeOutSec: 0.04 })),
    music: { src: "music/firefly-trilha.wav", startSec: 0, trimStartSec: 0, volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 0.6, ducking: { enabled: true, duckToVolume: 0.55, attackSec: 0.12, releaseSec: 0.3 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/firefly-bite.json", JSON.stringify(project, null, 2) + "\n");

const mix = {
  total: TOTAL,
  lion: LION,
  mos: MOS,
  uncle: UNCLE,
  park: PARK,
  bite: BITE_AT,
  eyes: EYES,
  conev: CONE_V,
  conevAt: CONE_V_AT,
  coner: CONE_R,
  conerAt: CONE_R_AT,
  ball: BALL_AT,
  vcross: VCROSS,
  black: BLACK,
  panic: PANIC,
  turnAt: TURN_AT,
  run: RUN,
  avis: AVIS,
  stop: STOP,
  hide: HIDE,
  rider: RIDER,
  stand: STAND,
  shine: at("shine."),
  brake: BRAKE,
  brakeAt: BRAKE_AT,
  room: ROOM,
  window: WINDOW,
  eye: at("vision.", 2) - 0.1,
  cta: CTA,
};
const mixArgs = Object.values(mix).map((n) => r3(n)).join(" ");
console.log(JSON.stringify({ ok: true, scenes: scenes.length, totalSec: TOTAL, revealPct: `${Math.round((SHINE / TOTAL) * 100)}%`, mixKeys: Object.keys(mix).join(" "), mixArgs }, null, 2));
