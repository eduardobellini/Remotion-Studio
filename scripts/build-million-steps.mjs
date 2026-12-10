// "One Million Steps" — Authentic Cinematic Roblox R6 3D Short ("In This World" viral format).
// 2 warm neural voices: Leo (am_michael) + Grandma Rose (bf_emma).
// Calibrated retention (Muse pillars + Playbook 10.8-10.11 + Instagram TV readability):
// - 0-3s hook: "In this world, you're born with 1,000,000 steps. Today, I only have 3 left."
// - 4 escalating questions before the ~66-71% total reinterpretation twist
// - Universal emotion (grandson & grandma) inside an iconic Roblox world with neon chest counters
// - Intentional transitions: 11 quiet smooth-fade + ONLY 3 marked transitions (whip-left, cross-blur, morph-zoom)
// - Native 60fps + 1.65s golden silence breath before emotional CTA!
import fs from "node:fs";

const RATE_LEO = 1.06;
const RATE_GRANDMA = 1.02;

const load = (name, who, rate) => {
  const raw = JSON.parse(fs.readFileSync(`public/voz/words/${name}.json`, "utf8"));
  const arr = Array.isArray(raw) ? raw : raw.words;
  return arr.map(([text, start, end]) => ({
    who,
    text,
    start: Math.round((start / rate) * 1000) / 1000,
    end: Math.round((end / rate) * 1000) / 1000,
  }));
};

const r3 = (n) => Math.round(n * 1000) / 1000;
const wA = load("ms-leo-a", "leo", RATE_LEO);
const wG = load("ms-grandma", "grandma", RATE_GRANDMA);
const wB = load("ms-leo-b", "leo", RATE_LEO);

const durA = wA[wA.length - 1].end + 0.1;
const durG = wG[wG.length - 1].end + 0.1;
const durB = wB[wB.length - 1].end + 0.1;

const START_A = 0.2;
const START_G = r3(START_A + durA + 0.22);
const START_B = r3(START_G + durG + 0.26);
const END_VOICE = r3(START_B + durB);
const SIL = r3(END_VOICE + 0.45); // hug locks at 0 -> 1.65s quiet golden breath
const CTA = r3(SIL + 1.65);
const TOTAL = r3(CTA + 3.6);

const words = [
  ...wA.map((w) => ({ ...w, start: r3(START_A + w.start), end: r3(START_A + w.end) })),
  ...wG.map((w) => ({ ...w, start: r3(START_G + w.start), end: r3(START_G + w.end) })),
  ...wB.map((w) => ({ ...w, start: r3(START_B + w.start), end: r3(START_B + w.end) })),
];

const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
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

// Intentional transitions (10.10): quiet smooth-fade by default, ONLY 3 marked transitions!
const QUIET = { type: "smooth-fade", durationSec: 0.35, sfx: "none", sfxVolume: 0 };
const WHIP_L = { type: "whip-left", durationSec: 0.4, sfx: "whoosh-soft", sfxVolume: 0.3 };
const BLUR = { type: "cross-blur", durationSec: 0.55, sfx: "none", sfxVolume: 0 };
const ZOOM = { type: "morph-zoom", durationSec: 0.65, sfx: "chime", sfxVolume: 0.28 };

// Strictly monotonic word anchors
const T_TODAY = cut("leo", "Today", 1);
const T_WHEN = cut("leo", "When", 1);
const T_FREEZE = cut("leo", "You", 1); // "You freeze right where you stand, forever."
const T_MOST = cut("leo", "Most", 1);
const T_BURNED = cut("leo", "burned", 1) - 0.14;
const T_ACROSS = cut("leo", "Across", 1);
const T_HER_TWO = cut("leo", "Her", 1); // "Her counter says two."
const T_GRANDMA_CALL = r3(START_G - 0.12);
const T_STEPPED = cut("leo", "stepped", 1) - 0.14;
const T_WAIT = cut("leo", "Wait", 1);
const T_FOOTPRINTS = cut("leo", "Then", 1); // "Then I saw the glowing footprints behind her."
const T_SPENT = cut("leo", "spent", 1) - 0.16; // "She spent her last thousand steps..."
const T_CHEST = cut("leo", "looked", 1) - 0.14; // "I looked down at my chest. Three steps."
const T_ZERO_FINAL = at("leo", "Zero", 3); // final "Zero." -> hug embrace!

const plan = [
  [
    0,
    "rs-born-million",
    "01 - Hook: In this world, born with 1,000,000 steps",
    { leo: "worried", grandma: "gentle" },
    [],
    [
      {
        type: "hook",
        at: 0.1,
        until: T_TODAY - 0.08,
        position: "upper-third",
        eyebrow: "IN THIS WORLD",
        title: "Born with 1,000,000 steps.",
        highlightWord: "1,000,000",
        sfx: "none",
      },
    ],
    null,
  ],
  [
    T_TODAY,
    "rs-hook-chest",
    "02 - Leo chest counter: 3 STEPS LEFT",
    { leo: "worried" },
    [],
    [],
    QUIET,
  ],
  [
    T_WHEN,
    "rs-frozen-street",
    "03 - World rule: frozen Roblox citizens at 0",
    {},
    [],
    [],
    QUIET,
  ],
  [
    T_FREEZE,
    "rs-frozen-close",
    "04 - Close-up: freeze right where you stand forever",
    {},
    [],
    [],
    QUIET,
  ],
  [
    T_MOST,
    "rs-leo-regret",
    "05 - Most people save their steps for decades",
    { leo: "worried" },
    [],
    [],
    QUIET,
  ],
  [
    T_BURNED,
    "rs-flashback-run",
    "06 - Flashback: Leo running away burning 412 -> 3",
    { leo: "crying" },
    [],
    [],
    WHIP_L,
  ],
  [
    T_ACROSS,
    "rs-grandma-porch",
    "07 - Across the street: Grandma waiting on porch",
    { leo: "crying", grandma: "gentle" },
    [],
    [],
    QUIET,
  ],
  [
    T_HER_TWO,
    "rs-grandma-counter",
    "08 - Grandma chest counter glows amber: 2",
    { grandma: "gentle" },
    [],
    [],
    QUIET,
  ],
  [
    T_GRANDMA_CALL,
    "rs-grandma-call",
    "09 - Grandma calls out: Don't move, I'm coming!",
    { grandma: "gentle" },
    [],
    [
      {
        type: "callout",
        at: START_G,
        until: START_G + durG + 0.1,
        position: "top",
        eyebrow: "GRANDMA · 2 STEPS",
        title: "\"Save your steps — I'm coming!\"",
        animation: "pop",
      },
    ],
    QUIET,
  ],
  [
    T_STEPPED,
    "rs-grandma-freeze",
    "10 - Grandma steps off porch (2 -> 1 -> 0) and freezes!",
    { leo: "shocked", grandma: "gentle" },
    [at("leo", "One", 2), at("leo", "Zero", 2)],
    [],
    BLUR,
  ],
  [
    T_WAIT,
    "rs-leo-question",
    "11 - Leo asks: Why did she only have 2 steps left?",
    { leo: "shocked" },
    [],
    [],
    QUIET,
  ],
  [
    T_FOOTPRINTS,
    "rs-footprints-twist",
    "12 - TWIST: Endless glowing golden footprints behind her",
    { leo: "shocked" },
    [],
    [],
    ZOOM,
  ],
  [
    T_SPENT,
    "rs-flashback-rain",
    "13 - Flashback: Grandma walking the town in rain looking for Leo",
    { grandma: "worried" },
    [],
    [],
    QUIET,
  ],
  [
    T_CHEST,
    "rs-leo-steps",
    "14 - Leo takes his last 3 steps across the street (3 -> 2 -> 1 -> 0)",
    { leo: "crying" },
    [at("leo", "Three", 3), at("leo", "Two", 3), at("leo", "One", 3)],
    [],
    QUIET,
  ],
  [
    r3(T_ZERO_FINAL - 0.1),
    "rs-final-hug",
    "15 - Climax & CTA: Both freeze hugging at 0 in golden twilight",
    { leo: "smile", grandma: "frozen" },
    [r3(SIL)],
    [
      {
        type: "cta",
        at: CTA,
        until: TOTAL,
        position: "upper-third",
        eyebrow: "0 STEPS LEFT",
        title: "Some hugs are worth freezing for.",
        highlightWord: "freezing",
        subtitle: "Send this to someone you love ❤️",
        buttonText: "PART 2?",
        animation: "pop",
      },
    ],
    QUIET,
  ],
];

// Verify strictly monotonic start times
for (let i = 1; i < plan.length; i++) {
  if (plan[i][0] <= plan[i - 1][0] + 0.45) {
    throw new Error(`Non-monotonic scene ${i} (${plan[i][1]}): ${plan[i][0]} <= ${plan[i - 1][0]} (${plan[i - 1][1]})`);
  }
}

const scenes = plan.map(([c, shot, name, faces, absBeats, absOverlays, transitionIn], i) => {
  // Compensate for overlapping transition durations so the visual timeline locks 100% to audio/captions!
  const dIn = transitionIn ? transitionIn.durationSec : 0;
  const dOut = i + 1 < plan.length && plan[i + 1][6] ? plan[i + 1][6].durationSec : 0;
  const start = i === 0 ? 0 : Math.max(0, r3(c - dIn / 2));
  const end = i + 1 < plan.length ? r3(plan[i + 1][0] + dOut / 2) : TOTAL;
  const dur = r3(Math.max(0.8, end - start));

  const talk = words
    .filter((w) => w.end > start && w.start < end)
    .map((w) => ({
      who: w.who,
      startSec: r3(Math.max(0, w.start - start)),
      endSec: r3(Math.min(dur, w.end - start)),
    }));

  const beats = (absBeats || []).map((b) => r3(Math.max(0.05, b - start)));
  const overlays = (absOverlays || []).map((o) => {
    const { at: oAt, until, ...rest } = o;
    const s = r3(Math.max(0, oAt - start));
    const d = r3(Math.max(0.4, Math.min(dur - s, until - oAt)));
    return { ...rest, startSec: s, durationSec: d };
  });

  const scene = {
    id: `scene-${String(i + 1).padStart(2, "0")}-${shot}`,
    name,
    durationSec: dur,
    layout: "full",
    proceduralBackground: {
      preset: "roblox-steps-3d",
      shot,
      faces,
      talk,
      beats,
      speed: 1,
    },
    overlays,
  };
  if (transitionIn) scene.transitionIn = transitionIn;
  return scene;
});

// High-impact word emphasis + clean numeral formatting (TV-readable!)
const emphasisSet = new Set([
  "million",
  "three",
  "3",
  "zero",
  "0",
  "freeze",
  "forever",
  "burned",
  "fight",
  "grandmas",
  "two",
  "2",
  "one",
  "1",
  "froze",
  "footprints",
  "thousand",
  "rain",
  "enough",
]);

const numMap = {
  "one million": "1,000,000",
};

const captionWords = [];
for (let i = 0; i < words.length; i++) {
  const w = words[i];
  const next = words[i + 1];
  const pair = next ? `${clean(w.text)} ${clean(next.text)}` : "";
  if (numMap[pair]) {
    captionWords.push({ text: numMap[pair], startSec: w.start, endSec: next.end, emphasis: true });
    i++;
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
  title: "One Million Steps",
  format: "short-9x16",
  fps: 60,
  brand: {
    primaryColor: "#38BDF8",
    secondaryColor: "#F59E0B",
    accentColor: "#FACC15",
    backgroundColor: "#0E1324",
    surfaceColor: "#141A2E",
    textColor: "#FAFAFA",
    mutedTextColor: "#CBD5E1",
    channelName: "Remotion AI Studio",
    channelHandle: "@remotionstudio",
  },
  look: {
    preset: "cinematic",
    brightness: 1.03,
    contrast: 1.06,
    saturation: 1.1,
    vignette: 0.22,
    filmGrain: 0.03,
    letterbox: false,
    showSafeZones: false,
  },
  flow: {
    enabled: true,
    defaultTransition: "smooth-fade",
    defaultTransitionDurationSec: 0.35,
    overrideCuts: false,
    cameraDrift: 0.38,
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
        src: "voz/ms-leo-a.wav",
        startSec: START_A,
        durationSec: r3(durA),
        trimStartSec: 0,
        volume: 1.08,
        playbackRate: RATE_LEO,
        fadeInSec: 0.03,
        fadeOutSec: 0.06,
      },
      {
        src: "voz/ms-grandma.wav",
        startSec: START_G,
        durationSec: r3(durG),
        trimStartSec: 0,
        volume: 1.12,
        playbackRate: RATE_GRANDMA,
        fadeInSec: 0.03,
        fadeOutSec: 0.06,
      },
      {
        src: "voz/ms-leo-b.wav",
        startSec: START_B,
        durationSec: r3(durB),
        trimStartSec: 0,
        volume: 1.08,
        playbackRate: RATE_LEO,
        fadeInSec: 0.03,
        fadeOutSec: 0.08,
      },
    ],
    music: {
      src: "music/million-steps-trilha.wav",
      startSec: 0,
      trimStartSec: 0,
      volume: 0.92,
      loop: false,
      fadeInSec: 0.35,
      fadeOutSec: 1.0,
      ducking: {
        enabled: true,
        duckToVolume: 0.56,
        attackSec: 0.18,
        releaseSec: 0.38,
      },
    },
    sfx: [],
  },
};

fs.writeFileSync("projects/million-steps.json", JSON.stringify(project, null, 2) + "\n");

const mixArgs = [
  TOTAL,
  T_BURNED,
  T_ACROSS,
  at("leo", "One", 2),
  at("leo", "Zero", 2),
  T_FOOTPRINTS,
  T_SPENT,
  T_CHEST,
  at("leo", "Three", 3),
  at("leo", "Two", 3),
  at("leo", "One", 3),
  T_ZERO_FINAL,
  SIL,
  CTA,
]
  .map((n) => r3(n))
  .join(" ");

console.log(
  JSON.stringify(
    {
      ok: true,
      project: "projects/million-steps.json",
      scenes: scenes.length,
      totalSec: TOTAL,
      revealPct: `${Math.round((T_FOOTPRINTS / TOTAL) * 100)}%`,
      mixArgs,
    },
    null,
    2,
  ),
);
