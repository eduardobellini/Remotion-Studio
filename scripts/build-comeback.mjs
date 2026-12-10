// "Everything Comes Back in 24 Hours" — ElevenLabs voice (Max: Zeko, eleven_v4) + comeback-3d preset.
// World rule: whatever you do to someone happens to you exactly 24 h later — good things too.
// Max saves a man at 5:12, so tomorrow at 5:12 somebody has to pull HIM back. Only open mystery: from what (and who).
// Rules applied: VIRAL_PLAYBOOK 10.10 / 10.12 / 10.13 (no editor SFX, 2 marked transitions, scare = hard cut).
import fs from "node:fs";

const r3 = (n) => Math.round(n * 1000) / 1000;
// Inner voice (mouth closed) = ev-max.mp3, clean, no echo; real speech (mouth moves) = ev-max-say.wav. He only speaks when he reacts.
const maxW = JSON.parse(fs.readFileSync("public/voz/words/ev-max.json", "utf8")).map(([text, s, e]) => ({ text, s, e }));

const sayW = JSON.parse(fs.readFileSync("public/voz/words/ev-max-say.json", "utf8")).map(([text, s, e]) => ({ text, s, e }));
const clips = [];
const words = [];
/** place source seconds a..b of a voice at `start`; returns the end time */
const place = (who, start, a, b) => {
  clips.push({ src: who === "max" ? "voz/ev-max-say.wav" : "voz/ev-max.mp3", startSec: r3(start), trimStartSec: a, durationSec: r3(b - a), volume: 1.0 });
  const list = (who === "max" ? sayW : maxW).filter((w) => w.s >= a - 0.01 && w.s < b);
  list.forEach((w, i) => words.push({ who, text: who === "max" ? `${i === 0 ? "“" : ""}${w.text}${i === list.length - 1 ? "”" : ""}` : w.text, start: r3(start + w.s - a), end: r3(start + Math.min(w.e, b) - a) }));
  return r3(start + b - a);
};
let T = place("mind", 0.3, 0, 13.5); // ... the sprinklers turned on, only above me.
T = place("max", T + 0.1, 0.04, 1.56); // "Hey! Why only me?!"
T = place("mind", T + 0.3, 13.9, 21.95); // So I checked ... Run!
T = place("max", T + 0.85, 1.9, 3.28); // "I'm so sorry, man!"
T = place("mind", T + 0.2, 23.55, 26.25); // I carry ... drops his wallet.
const CHASE = r3(T + 0.05);
T = place("max", T + 0.1, 3.58, 4.7); // "Sir! Wait!"
const GIVE = r3(T + 0.02);
T = place("max", T + 0.12, 4.72, 5.55); // "Your wallet!"
const DUE = r3(T + 0.45);
T = place("mind", DUE + 0.1, 28.22, 28.95); // 4:10...
const TRIP = r3(T + 0.15); // no narration over the fall: the picture and the "PA!" tell it
const GROUND = r3(TRIP + 1.2);
T = place("max", GROUND + 0.2, 5.76, 7.45); // "Oww... my head."
const SITUP = r3(T + 0.1);
T = place("max", SITUP + 0.1, 8.1, 10.5); // (sigh) "Okay... I deserved that."
T = place("mind", T + 0.3, 33.46, 36.28); // Then, 5:12, a man steps into the road.
const TRUCK = r3(T + 0.1);
const SHOUT = r3(TRUCK + 0.4);
place("max", SHOUT, 10.8, 11.65); // "WATCH OUT!"
const PULLCUT = r3(SHOUT + 0.22);
const PULL = r3(PULLCUT + 0.95);
const CLAPS = r3(PULL + 0.95);
const END_VOICE = place("mind", CLAPS + 0.1, 38.96, 49.12); // Everybody claps ... From what?
const SIL = r3(END_VOICE + 0.35);
const CTA = r3(SIL + 1.5);
const TOTAL = r3(place("mind", CTA + 0.15, 49.38, 51.15) + 1.4);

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
const WHIP = { type: "whip-right", durationSec: 0.32, sfx: "none", sfxVolume: 0 }; // action: RUN
const CUT = { type: "cut", durationSec: 0, sfx: "none", sfxVolume: 0 }; // scare: the truck
const FLASH = { type: "flash", durationSec: 0.25, sfx: "none", sfxVolume: 0 }; // reveal: tomorrow at 5:12

const S = (cutAt, shot, name, opts = {}) => ({ cutAt, shot, name, ...opts });
const plan = [
  S(0, "cb-school", "01 Saida da escola, relogio 3:00 (gancho: a regra do mundo)", {
    overlays: [{ type: "hook", at: 0.15, until: cut("happens") - 0.1, position: "upper-third", eyebrow: "MY WORLD HAS ONE RULE", title: "Everything comes back in 24 hours.", highlightWord: "24 hours.", sfx: "none" }],
  }),
  S(cut("happens"), "cb-clock", "01b Close no relogio da escola: exatamente 24 horas depois"),
  S(cut("Monday"), "cb-pool", "02 Flashback segunda 3:00: Max empurra o garoto na piscina", { beats: [at("pushed")] }),
  S(cut("Tuesday"), "cb-sprinkler", "03 Terca 3:00: um irrigador so, so em cima dele", { beats: [at("sprinklers")] }),
  S(cut("only"), "cb-soaked", "03b Close: encharcado, os outros secos"),
  S(cut("So"), "cb-bench", "04 Max encharcado pegando o celular", { faces: { max: "nervous" } }),
  S(cut("What"), "cb-phone", "05 Celular: o diario de ontem (linha 4:10 aparece na fala)", { beats: [at("4:10", 1)] }),
  S(cut("4:10", 1) + 0.75, "cb-brother", "06 Flashback segunda 4:10: ele passa o pe no irmao", { beats: [at("tripped")] }),
  S(cut("Okay"), "cb-watch", "07 Relogio da escola 3:07: 'tenho ate 4:10'"),
  S(cut("Run"), "cb-sorry", "08 Corre e para pra pedir desculpa ao garoto da piscina", { transitionIn: WHIP }),
  S(cut("carry") - 0.1, "cb-groceries", "09 Carrega as compras da Sra. Ortiz (GROCERY)"),
  S(cut("guy") - 0.1, "cb-wallet", "10 Um cara deixa a carteira cair", { beats: [at("drops")] }),
  S(CHASE, "cb-chase", "11 Max corre atras dele gritando: Sir! Wait!"),
  S(GIVE, "cb-give", "12 Devolve a carteira: Your wallet!"),
  S(DUE, "cb-trip", "13 Painel do banco 4:10: tropeca no nada (sem narracao)", { beats: [TRIP] }),
  S(GROUND, "cb-ground", "14 No chao com as maos na cabeca: Oww... my head"),
  S(SITUP, "cb-situp", "14b Sentado esfregando a cabeca: Okay... I deserved that"),
  S(cut("Then", 1), "cb-crosswalk", "15 5:12, faixa de pedestre: o homem desce olhando o celular", { beats: [at("steps")] }),
  S(TRUCK, "cb-truck", "16 O caminhao (corte seco)", { transitionIn: CUT }),
  S(PULLCUT, "cb-pull", "17 WATCH OUT! Max puxa o homem pela jaqueta, o caminhao passa", { beats: [PULL] }),
  S(CLAPS, "cb-claps", "18 Todo mundo aplaude"),
  S(cut("Then", 2), "cb-math", "19 Close: ele faz a conta", { beats: [at("math")] }),
  S(cut("Good"), "cb-vision", "20 Painel: PROXIMO QUA 5:12, contagem 23:59:xx"),
  S(cut("Tomorrow"), "cb-tomorrow", "21 Amanha 5:12, entardecer: alguem atras dele estende a mao", { transitionIn: FLASH, beats: [at("pull", 1)] }),
  S(cut("From"), "cb-empty", "22 A rua vazia, semaforo piscando; silencio; CTA", {
    overlays: [{ type: "cta", at: CTA, until: TOTAL, position: "upper-third", eyebrow: "TOMORROW · 5:12", title: "Who pulls him back?", highlightWord: "back?", subtitle: "Comment WHO 👇", buttonText: "PART 2?", sfx: "none", animation: "pop" }],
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
    .filter((w) => w.who === "max" && w.end > start && w.start < end)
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
    proceduralBackground: { preset: "comeback-3d", shot: sc.shot, faces: sc.faces ?? {}, talk, beats, speed: 1 },
    overlays,
  };
  if (i > 0) scene.transition = tIn; // the editor reads `transition`
  return scene;
});

const emphasis = new Set(["everything", "twentyfour", "hours", "pool", "sprinklers", "above", "yesterday", "tripped", "brother", "run", "sorry", "groceries", "wallet", "three", "blocks", "trip", "nothing", "deserve", "road", "truck", "jacket", "hero", "math", "good", "tomorrow", "me", "what", "hey", "head", "deserved", "watch", "out", "wait"]);
const captionWords = words.map((w) => ({
  text: clean(w.text) === "twentyfour" ? "24" : clean(w.text) === "three" ? "3" : w.text,
  startSec: w.start,
  endSec: w.end,
  emphasis: emphasis.has(clean(w.text)),
}));

const project = {
  version: "1.0",
  title: "Everything Comes Back",
  format: "short-9x16",
  fps: 60,
  brand: { primaryColor: "#1D4ED8", secondaryColor: "#EF4444", accentColor: "#FACC15", backgroundColor: "#070b14", surfaceColor: "#111827", textColor: "#FAFAFA", mutedTextColor: "#CBD5E1", channelName: "Remotion AI Studio", channelHandle: "@remotionstudio" },
  look: { preset: "cinematic", brightness: 1.03, contrast: 1.06, saturation: 1.1, vignette: 0.18, filmGrain: 0.03, letterbox: false, showSafeZones: false },
  flow: { enabled: true, defaultTransition: "smooth-fade", defaultTransitionDurationSec: 0.3, overrideCuts: false, cameraDrift: 0.35 },
  chrome: { showProgressBar: true, progressBarPosition: "top", showChapterBar: false, showWatermark: false, showWaveform: false },
  scenes,
  captions: { enabled: true, style: "hormozi", position: "bottom", maxWordsPerGroup: 3, highlightColor: "#FACC15", words: captionWords },
  audio: {
    voiceover: clips.map((c) => ({ ...c, playbackRate: 1, fadeInSec: 0.02, fadeOutSec: 0.04 })),
    music: { src: "music/comeback-trilha.wav", startSec: 0, trimStartSec: 0, volume: 0.9, loop: false, fadeInSec: 0.2, fadeOutSec: 0.6, ducking: { enabled: true, duckToVolume: 0.55, attackSec: 0.12, releaseSec: 0.3 } },
    sfx: [],
  },
};
fs.writeFileSync("projects/everything-comes-back.json", JSON.stringify(project, null, 2) + "\n");

const cutOf = (shot) => plan.find((p) => p.shot === shot).cutAt;
const mix = {
  total: TOTAL,
  clock: cutOf("cb-clock"),
  pool: cutOf("cb-pool"),
  push: at("pushed"),
  tuesday: cutOf("cb-sprinkler"),
  sprinkler: at("sprinklers"),
  brother: at("tripped"),
  watch: cutOf("cb-watch"),
  run: cutOf("cb-sorry"),
  groceries: cutOf("cb-groceries"),
  wallet: at("drops"),
  chase: cutOf("cb-chase"),
  due410: cutOf("cb-trip"),
  trip: TRIP,
  ground: cutOf("cb-ground"),
  crosswalk: cutOf("cb-crosswalk"),
  truck: cutOf("cb-truck"),
  pull: PULL,
  claps: cutOf("cb-claps"),
  math: at("math"),
  tomorrow: cutOf("cb-tomorrow"),
  sil: SIL,
  cta: CTA,
};
const mixArgs = Object.values(mix).map((n) => r3(n)).join(" ");
console.log(JSON.stringify({ ok: true, scenes: scenes.length, totalSec: TOTAL, voiceEnd: END_VOICE, revealPct: `${Math.round((at("math") / TOTAL) * 100)}%`, mixKeys: Object.keys(mix).join(" "), mixArgs }, null, 2));
