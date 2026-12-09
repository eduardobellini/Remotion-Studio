// "The Button B2" — builds projects/elevador-b2.json anchored to exact spoken words.
// Follows VIRAL_PLAYBOOK.md (10.1–10.11):
// - Clear world rule, 4 questions before ~70% twist, every prop paid off, 1 open mystery.
// - Intentional transitions (10.10): 14 quiet smooth-fade (0.35s, no whoosh) + ONLY 4 marked transitions:
//   whip-up (elevator drops), morph-zoom (bare hand reveal), cross-blur (B2 -> warm Floor 7), flash (door 704 voice).
// - Native 60fps + Flow Engine + 2.35s total silence before CTA!
// usage: node scripts/build-elevador-b2.mjs
import fs from "node:fs";

const load = (name, who) =>
  JSON.parse(fs.readFileSync(`public/voz/words/${name}.json`, "utf8")).map(([text, start, end]) => ({
    who,
    text,
    start,
    end,
  }));

const RATE = 1.16; // crisp viral thriller pace (~50s voice + silence + CTA = ~56s total)
const lucasWords = load("b2-lucas", "lucas").map((w) => ({
  ...w,
  start: Math.round((w.start / RATE) * 1000) / 1000,
  end: Math.round((w.end / RATE) * 1000) / 1000,
}));
const copiaWords = load("b2-copia", "copia");
const r3 = (n) => Math.round(n * 1000) / 1000;

const lucasDur = lucasWords[lucasWords.length - 1].end + 0.12;
const copiaDur = copiaWords[copiaWords.length - 1].end + 0.12;

const LUCAS_START = 0.25;
const COPIA_START = r3(LUCAS_START + lucasDur + 0.42);
const END_VOICE = r3(COPIA_START + copiaDur);
const SIL = r3(END_VOICE + 0.45); // lights snap off -> total silence
const CTA = r3(SIL + 2.35); // 2.35s absolute silence before final impact & CTA!
const TOTAL = r3(CTA + 3.8);

const words = [
  ...lucasWords.map((w) => ({
    who: "lucas",
    text: w.text,
    start: r3(LUCAS_START + w.start),
    end: r3(LUCAS_START + w.end),
  })),
  ...copiaWords.map((w) => ({
    who: "copia",
    text: w.text,
    start: r3(COPIA_START + w.start),
    end: r3(COPIA_START + w.end),
  })),
];

const clean = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

const idx = (who, word, n = 1) => {
  const target = clean(word);
  let c = 0;
  for (let i = 0; i < words.length; i++) {
    if (words[i].who === who && clean(words[i].text) === target && ++c === n) return i;
  }
  throw new Error(`anchor not found: ${who}:${word}#${n}`);
};

const at = (who, word, n = 1) => words[idx(who, word, n)].start;
const cut = (who, word, n = 1) => {
  const i = idx(who, word, n);
  return i === 0 ? 0 : r3((words[i - 1].end + words[i].start) / 2);
};

// Intentional transitions (playbook 10.10): mostly quiet smooth-fade, ONLY 4 marked transitions!
const QUIET = { type: "smooth-fade", durationSec: 0.35, sfx: "none", sfxVolume: 0 };
const WHIP = { type: "whip-up", durationSec: 0.4, sfx: "whoosh", sfxVolume: 0.35 };
const ZOOM = { type: "morph-zoom", durationSec: 0.65, sfx: "none", sfxVolume: 0 };
const BLUR = { type: "cross-blur", durationSec: 0.85, sfx: "none", sfxVolume: 0 };
const FLASH = { type: "flash", durationSec: 0.28, sfx: "boom", sfxVolume: 0.3 };

const PRESS7 = at("lucas", "seven", 1);
const BLUE_FLIP = at("lucas", "blue", 1);
const DROP_AT = cut("lucas", "dropped", 1) - 0.55; // right before "The elevator dropped."
const OPEN_AT = cut("lucas", "When", 1);
const REVEAL_AT = cut("lucas", "Completely", 1); // "Completely bare. No bandage."
const COPY_AT = cut("lucas", "copy", 1) - 0.65; // right before "The elevator can't copy..."
const MASH_AT = cut("lucas", "slammed", 1) - 0.12; // right before "I slammed the close button..."
const WARM_AT = cut("lucas", "hallway", 1) - 0.14; // right before "The hallway light turned warm again."
const RUN_AT = cut("lucas", "sprinted", 1) - 0.12; // right before "I sprinted to my apartment door."

// [cutSec, shot, name, faces, absBeats, overlays, transitionIn]
const plan = [
  [
    0,
    "ext-panel",
    "01 - Hook: Button B2",
    { lucas: "neutral" },
    [],
    [
      {
        type: "hook",
        at: 0.12,
        until: cut("lucas", "Nobody", 1) - 0.1,
        position: "upper-third",
        eyebrow: "MY BUILDING ONLY HAS 1 BASEMENT",
        title: "Never press button B2.",
        highlightWord: "B2",
        sfx: "boom",
      },
    ],
    null,
  ],
  [cut("lucas", "Nobody", 1), "hall-rule", "02 - The building rule", { lucas: "neutral" }, [], [], QUIET],
  [cut("lucas", "Last", 1), "lucas-enter", "03 - Lucas rides late", { lucas: "tired" }, [at("lucas", "late", 1) + 0.1], [], QUIET],
  [
    cut("lucas", "I", 2),
    "bandage-hand",
    "04 - White bandage on left hand",
    { lucas: "neutral" },
    [PRESS7],
    [
      {
        type: "callout",
        at: at("lucas", "bandage", 1),
        until: cut("lucas", "Then", 1) - 0.08,
        position: "top",
        eyebrow: "DETAIL",
        title: "White bandage · Left hand",
        animation: "pop",
      },
    ],
    QUIET,
  ],
  [cut("lucas", "Then", 1), "lights-blue", "05 - Ceiling flickers blue", { lucas: "surprised" }, [BLUE_FLIP], [], QUIET],
  [cut("lucas", "Seven", 2), "panel-switch", "06 - B2 lights up alone", { lucas: "surprised" }, [at("lucas", "lit", 1)], [], QUIET],
  [DROP_AT, "elevator-drop", "07 - Elevator drops", { lucas: "shock" }, [], [], WHIP],
  [
    cut("lucas", "Seven", 3),
    "display-count",
    "08 - Display 7 -> 4 -> 1 -> B1 -> B2",
    { lucas: "shock" },
    [at("lucas", "Four", 1), at("lucas", "One", 2), at("lucas", "Basement", 2), at("lucas", "B", 3)],
    [
      {
        type: "callout",
        at: at("lucas", "B", 3),
        until: OPEN_AT - 0.05,
        position: "top",
        title: "FLOOR B2",
        animation: "pop",
      },
    ],
    QUIET,
  ],
  [OPEN_AT, "doors-open-b2", "09 - Doors open on B2", { lucas: "shock", copy: "happy" }, [OPEN_AT + 0.1], [], QUIET],
  [cut("lucas", "wasnt", 1) - 0.14, "same-hall-b2", "10 - Identical 7th floor (blue light)", { lucas: "surprised" }, [], [], QUIET],
  [cut("lucas", "Except", 1), "copy-standing", "11 - Standing outside was me", { lucas: "shock", copy: "happy" }, [], [], QUIET],
  [cut("lucas", "Smiling", 1), "copy-key", "12 - Holding key 704", { lucas: "shock", copy: "happy" }, [], [], QUIET],
  [cut("lucas", "He", 1), "copy-wave", "13 - He raises his left hand", { lucas: "shock", copy: "happy" }, [at("lucas", "raised", 1)], [], QUIET],
  [
    REVEAL_AT,
    "hand-reveal",
    "14 - Reveal: bare hand, no bandage",
    { lucas: "shock", copy: "happy" },
    [],
    [
      {
        type: "callout",
        at: REVEAL_AT + 0.12,
        until: COPY_AT - 0.1,
        position: "top",
        eyebrow: "THE PROOF",
        title: "Left hand · NO bandage",
        animation: "pop",
      },
    ],
    ZOOM,
  ],
  [COPY_AT, "lights-blue", "15 - Realization: it came to switch places", { lucas: "shock", copy: "happy" }, [COPY_AT - 10], [], QUIET],
  [MASH_AT, "mash-close", "16 - Slams close button", { lucas: "shock", copy: "happy" }, [MASH_AT + 0.55], [], QUIET],
  [WARM_AT, "same-hall-warm", "17 - Back on Floor 7 (warm light)", { lucas: "surprised" }, [], [], BLUR],
  [RUN_AT, "run-704", "18 - Sprinting to 704", { lucas: "surprised" }, [], [], QUIET],
  [
    cut("lucas", "Before", 1),
    "door-704-end",
    "19 - Hand freezes at door 704 + voice inside",
    { lucas: "shock" },
    [COPIA_START, 999],
    [
      {
        type: "callout",
        at: COPIA_START,
        until: END_VOICE + 0.25,
        position: "upper-third",
        eyebrow: "FROM INSIDE 704",
        title: "\"Mom, lock the door! That's not me!\"",
        animation: "pop",
      },
    ],
    FLASH,
  ],
  [
    SIL,
    "door-704-end",
    "20 - Lights out silence + CTA",
    { lucas: "shock" },
    [0, SIL + 0.05],
    [
      {
        type: "cta",
        at: CTA,
        until: TOTAL - 0.1,
        position: "center",
        eyebrow: "TWO VOICES. ONE DOOR.",
        title: "Who do you let in?",
        highlightWord: "Who",
        subtitle: "Comment OPEN or LOCK 👇",
        buttonText: "PART 2?",
        sfx: "boom",
      },
    ],
    QUIET,
  ],
];

// Merge "B" + "two" -> "B2" and "seven" + "oh" + "four" -> "704" in captions for punchy readability
const emphasisSet = new Set([
  "basement",
  "b2",
  "never",
  "bandage",
  "blue",
  "dropped",
  "froze",
  "me",
  "smiling",
  "704",
  "bare",
  "switch",
  "screamed",
  "lock",
  "not",
]);

const scenes = plan.map(([c, shot, name, faces, absBeats, ovs, tr], i) => {
  const dIn = tr ? tr.durationSec : 0;
  const dOut = i + 1 < plan.length && plan[i + 1][6] ? plan[i + 1][6].durationSec : 0;
  const start = i === 0 ? 0 : Math.max(0, r3(c - dIn / 2));
  const end = i + 1 < plan.length ? r3(plan[i + 1][0] + dOut / 2) : TOTAL;
  const durationSec = r3(Math.max(0.8, end - start));

  const talk = words
    .filter((w) => w.who === "lucas" && w.end > start && w.start < end)
    .map((w) => ({
      who: "lucas",
      startSec: r3(Math.max(0, w.start - start)),
      endSec: r3(Math.min(durationSec, w.end - start)),
    }));

  const overlays = ovs.map((o) => {
    const startSec = r3(Math.max(0, o.at - start));
    const durSec = r3(Math.max(0.35, o.until - o.at));
    const copy = { ...o, startSec, durationSec: durSec };
    delete copy.at;
    delete copy.until;
    return copy;
  });

  const scene = {
    id: `s${String(i + 1).padStart(2, "0")}`,
    name,
    durationSec,
    proceduralBackground: {
      preset: "elevator-3d",
      shot,
      faces,
      talk,
      beats: absBeats.map((bt) => r3(bt - start)),
    },
    layout: "full",
    overlays,
  };
  if (tr) scene.transition = tr;
  return scene;
});

const captionWords = [];
for (let i = 0; i < words.length; i++) {
  const w = words[i];
  const next = words[i + 1];
  const next2 = words[i + 2];
  if (clean(w.text) === "b" && next && clean(next.text) === "two") {
    const punct = next.text.replace(/[a-zA-Z0-9]/g, "");
    captionWords.push({ text: `B2${punct}`, startSec: w.start, endSec: next.end, emphasis: true });
    i++;
    continue;
  }
  if (clean(w.text) === "seven" && next && clean(next.text) === "oh" && next2 && clean(next2.text) === "four") {
    const punct = next2.text.replace(/[a-zA-Z0-9]/g, "");
    captionWords.push({ text: `704${punct}`, startSec: w.start, endSec: next2.end, emphasis: true });
    i += 2;
    continue;
  }
  captionWords.push({
    text: w.text,
    startSec: w.start,
    endSec: w.end,
    emphasis: emphasisSet.has(clean(w.text)),
  });
}

const project = {
  version: "1.0",
  title: "The Button B2",
  format: "short-9x16",
  fps: 60,
  brand: {
    primaryColor: "#3B82F6",
    secondaryColor: "#EF4444",
    accentColor: "#FACC15",
    backgroundColor: "#05070C",
    surfaceColor: "#141824",
    textColor: "#FAFAFA",
    mutedTextColor: "#A1A1AA",
    channelName: "Remotion AI Studio",
    channelHandle: "@remotionstudio",
  },
  look: {
    preset: "cinematic",
    brightness: 1.02,
    contrast: 1.05,
    saturation: 1.08,
    vignette: 0.24,
    filmGrain: 0.04,
    letterbox: false,
    showSafeZones: false,
  },
  flow: {
    enabled: true,
    defaultTransition: "smooth-fade",
    defaultTransitionDurationSec: 0.35,
    overrideCuts: false,
    cameraDrift: 0.35,
  },
  chrome: {
    showProgressBar: true,
    progressBarPosition: "top",
    showChapterBar: false,
    showWatermark: false,
    showWaveform: false,
  },
  scenes,
  captions: {
    enabled: true,
    style: "hormozi",
    position: "bottom",
    maxWordsPerGroup: 3,
    highlightColor: "#FACC15",
    words: captionWords,
  },
  audio: {
    voiceover: [
      {
        src: "voz/b2-lucas.wav",
        startSec: LUCAS_START,
        durationSec: r3(lucasDur),
        trimStartSec: 0,
        volume: 1.05,
        playbackRate: RATE,
        fadeInSec: 0.04,
        fadeOutSec: 0.08,
      },
      {
        src: "voz/b2-copia-abafada.wav",
        startSec: COPIA_START,
        durationSec: r3(copiaDur),
        trimStartSec: 0,
        volume: 1.18,
        playbackRate: 1,
        fadeInSec: 0.03,
        fadeOutSec: 0.08,
      },
    ],
    music: {
      src: "music/elevador-b2-trilha.wav",
      startSec: 0,
      trimStartSec: 0,
      volume: 0.92,
      loop: false,
      fadeInSec: 0.3,
      fadeOutSec: 0.8,
      ducking: {
        enabled: true,
        duckToVolume: 0.55,
        attackSec: 0.2,
        releaseSec: 0.4,
      },
    },
    sfx: [],
  },
};

fs.writeFileSync("projects/elevador-b2.json", JSON.stringify(project, null, 2) + "\n");

const mixArgs = [TOTAL, PRESS7, BLUE_FLIP, DROP_AT, OPEN_AT, REVEAL_AT, MASH_AT, WARM_AT, RUN_AT, COPIA_START, SIL, CTA]
  .map((n) => r3(n))
  .join(" ");

console.log(
  JSON.stringify(
    {
      ok: true,
      project: "projects/elevador-b2.json",
      scenes: scenes.length,
      totalSec: TOTAL,
      revealPct: `${Math.round((REVEAL_AT / TOTAL) * 100)}%`,
      mixArgs,
    },
    null,
    2,
  ),
);
