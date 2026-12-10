// "The Lurker V2" — 5-Environment Reactive Chase Roblox R6 Horror Short.
// Strictly follows VIRAL_PLAYBOOK.md 10.12 (Multi-environment chase, rich world props,
// animated sweat/panting/key-tremble acting, live reactive narration instead of dry summary!)
import fs from "node:fs";

const RATE_SAM = 1.08;
const RATE_LURKER = 1.0;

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
const wA = load("lk2-sam-a", "sam", RATE_SAM);
const wL = load("lk2-lurker", "lurker", RATE_LURKER);
const wB = load("lk2-sam-b", "sam", RATE_SAM);

const durA = wA[wA.length - 1].end + 0.1;
const durL = wL[wL.length - 1].end + 0.1;
const durB = wB[wB.length - 1].end + 0.1;

const START_A = 0.18;
const START_L = r3(START_A + durA + 0.18);
const START_B = r3(START_L + durL + 0.24);
const END_VOICE = r3(START_B + durB);
const SIL = r3(END_VOICE + 0.6); // lights snap off -> 2.0s total silence!
const CTA = r3(SIL + 2.0);
const TOTAL = r3(CTA + 3.6);

const words = [
  ...wA.map((w) => ({ ...w, start: r3(START_A + w.start), end: r3(START_A + w.end) })),
  ...wL.map((w) => ({ ...w, start: r3(START_L + w.start), end: r3(START_L + w.end) })),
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

// Intentional transitions (10.10): 12 quiet smooth-fade + ONLY 4 marked transitions!
const QUIET = { type: "smooth-fade", durationSec: 0.32, sfx: "none", sfxVolume: 0 };
const WHIP_R = { type: "whip-right", durationSec: 0.34, sfx: "whoosh", sfxVolume: 0.35 };
const WHIP_UP = { type: "whip-up", durationSec: 0.32, sfx: "boom", sfxVolume: 0.34 };
const ZOOM = { type: "morph-zoom", durationSec: 0.55, sfx: "none", sfxVolume: 0 };
const FLASH = { type: "flash", durationSec: 0.25, sfx: "boom", sfxVolume: 0.34 };

const T_EVERY = cut("sam", "Every", 1);
const T_NAH = cut("sam", "Nah", 1);
const T_COME = cut("sam", "Come", 1);
const T_LOOKBACK = cut("sam", "Look", 1) - 0.22;
const T_AMBUSH = cut("sam", "WHAT", 1) - 0.25;
const T_RUN = cut("sam", "Run", 1);
const T_KEY = cut("sam", "hands", 1) - 0.16;
const T_LOCK = cut("sam", "Lock", 1);
const T_MADE = cut("sam", "god", 1) - 0.24;
const T_POINT = cut("sam", "Why", 1) - 0.22;
const T_WHISPER = cut("sam", "whispering", 1) - 0.16;
const T_HATLIFT = cut("sam", "lifting", 1) - 0.35;
const T_NOTE = cut("sam", "note", 1) - 0.25;
const T_REALIZE = cut("sam", "chasing", 1) - 0.48;
const T_KITCHEN = cut("sam", "kitchen", 2) - 0.35;
const T_DARK = r3(SIL - 0.35);

const plan = [
  [
    0,
    "lv2-store-walk",
    "01 - Env 1: 24H Neon Store + Parked Red Car (Sam notices yellow top-hat guy)",
    {},
    [],
    [
      {
        type: "hook",
        at: 0.1,
        until: T_EVERY - 0.1,
        position: "upper-third",
        eyebrow: "DON'T LOOK BACK",
        title: "He's been behind me for 3 blocks.",
        highlightWord: "3 blocks.",
        sfx: "boom",
      },
    ],
    null,
  ],
  [T_EVERY, "lv2-glance-statue", "02 - Env 1: Glance back past red car taillights & STOP sign (frozen!)", {}, [], [], QUIET],
  [T_NAH, "lv2-cut-alley", "03 - Env 1->2: Sam swerves off sidewalk into narrow brick alley!", {}, [], [], WHIP_R],
  [T_COME, "lv2-alley-chase", "04 - Env 2: REAL CHASE running past dumpsters, crates & pipes (sweating!)", {}, [], [], QUIET],
  [T_LOOKBACK, "lv2-alley-lookback", "05 - Env 2: Over-shoulder look back down empty alley -> brief relief!", {}, [at("sam", "Nothing", 1)], [], QUIET],
  [T_AMBUSH, "lv2-corner-ambush", "06 - Env 3: Rounds corner -> lamp SNAPS OFF -> LURKER CUT HIM OFF by truck!", {}, [at("sam", "WHAT", 1)], [], WHIP_UP],
  [T_RUN, "lv2-puddle-sprint", "07 - Env 3: Low-angle panic sprint splashing through wet street puddles!", {}, [], [], QUIET],
  [T_KEY, "lv2-key-tremble", "08 - Env 4: Porch close-up — violently trembling hand jamming silver key in lock!", {}, [at("sam", "Got", 1)], [], QUIET],
  [T_LOCK, "lv2-bolt-lock", "09 - Env 5: Brass deadbolt slams locked inside furnished entryway!", {}, [at("sam", "Lock", 1)], [], QUIET],
  [T_MADE, "lv2-inside-pant", "10 - Env 5: Panting & sweating against door as crumpled note slides onto doormat", { sam: "relief" }, [], [], QUIET],
  [T_POINT, "lv2-lurker-point", "11 - Env 5: Frosted glass — Lurker pointing urgently inside furnished hallway!", {}, [], [], QUIET],
  [
    T_WHISPER,
    "lv2-lurker-whisper",
    "12 - Env 5: Lurker whispers Sam's name through glass (silver watch clue!)",
    {},
    [],
    [
      {
        type: "callout",
        at: START_L,
        until: START_L + durL + 0.14,
        position: "top",
        eyebrow: "WHISPER THROUGH GLASS",
        title: "\"Sam... look at the kitchen...\"",
        animation: "pop",
      },
    ],
    QUIET,
  ],
  [T_HATLIFT, "lv2-hat-lift", "13 - Env 5 TWIST: Lifts black top hat -> Sam's OWN scarred older face!", {}, [at("sam", "lifting", 1)], [], ZOOM],
  [T_NOTE, "lv2-note-read", "14 - Env 5: Crisp close-up of note: DON'T GO INSIDE — YOU (2029)", {}, [], [], QUIET],
  [T_REALIZE, "lv2-sam-realize", "15 - Env 5: Sweating shocked Sam realizes Lurker was trying to keep him OUT", { sam: "shocked" }, [], [], QUIET],
  [T_KITCHEN, "lv2-kitchen-creak", "16 - Env 5: 180° whip down furnished hallway -> crimson kitchen door creaks open!", {}, [at("sam", "opened", 1) - 0.15], [], FLASH],
  [
    T_DARK,
    "lv2-dark-cta",
    "17 - Env 5: Lights out (2.0s dead silence) + glowing red eyes + CTA",
    {},
    [SIL],
    [
      {
        type: "cta",
        at: CTA,
        until: TOTAL,
        position: "upper-third",
        eyebrow: "HE WAS TRYING TO SAVE HIM",
        title: "What do you do?",
        highlightWord: "do?",
        subtitle: "Comment RUN OUTSIDE or HIDE 👇",
        buttonText: "PART 2?",
        sfx: "boom",
        animation: "pop",
      },
    ],
    QUIET,
  ],
];

for (let i = 1; i < plan.length; i++) {
  if (plan[i][0] <= plan[i - 1][0] + 0.25) {
    throw new Error(`Non-monotonic scene ${i} (${plan[i][1]}): ${plan[i][0]} <= ${plan[i - 1][0]} (${plan[i - 1][1]})`);
  }
}

const scenes = plan.map(([c, shot, name, faces, absBeats, absOverlays, transitionIn], i) => {
  const dIn = transitionIn ? transitionIn.durationSec : 0;
  const dOut = i + 1 < plan.length && plan[i + 1][6] ? plan[i + 1][6].durationSec : 0;
  const start = i === 0 ? 0 : Math.max(0, r3(c - dIn / 2));
  const end = i + 1 < plan.length ? r3(plan[i + 1][0] + dOut / 2) : TOTAL;
  const dur = r3(Math.max(0.75, end - start));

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
      preset: "roblox-lurker-v2-3d",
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

const emphasisSet = new Set([
  "yellow",
  "hat",
  "blocks",
  "freezes",
  "statue",
  "alley",
  "footsteps",
  "empty",
  "lost",
  "what",
  "cut",
  "corner",
  "run",
  "shaking",
  "key",
  "lock",
  "pointing",
  "kitchen",
  "lifting",
  "my",
  "face",
  "scarred",
  "note",
  "2029",
  "chasing",
  "out",
  "opened",
]);

const captionWords = [];
for (let i = 0; i < words.length; i++) {
  const w = words[i];
  const w1 = words[i + 1];
  const w2 = words[i + 2];
  if (w1 && w2 && clean(w.text) === "twenty" && clean(w1.text) === "twenty" && clean(w2.text) === "nine") {
    captionWords.push({ text: "2029.", startSec: w.start, endSec: w2.end, emphasis: true });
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
  title: "The Lurker V2",
  format: "short-9x16",
  fps: 60,
  brand: {
    primaryColor: "#EAB308",
    secondaryColor: "#EF4444",
    accentColor: "#FACC15",
    backgroundColor: "#060811",
    surfaceColor: "#111524",
    textColor: "#FAFAFA",
    mutedTextColor: "#CBD5E1",
    channelName: "Remotion AI Studio",
    channelHandle: "@remotionstudio",
  },
  look: {
    preset: "cinematic",
    brightness: 1.03,
    contrast: 1.08,
    saturation: 1.09,
    vignette: 0.26,
    filmGrain: 0.04,
    letterbox: false,
    showSafeZones: false,
  },
  flow: {
    enabled: true,
    defaultTransition: "smooth-fade",
    defaultTransitionDurationSec: 0.32,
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
        src: "voz/lk2-sam-a.wav",
        startSec: START_A,
        durationSec: r3(durA),
        trimStartSec: 0,
        volume: 1.08,
        playbackRate: RATE_SAM,
        fadeInSec: 0.03,
        fadeOutSec: 0.05,
      },
      {
        src: "voz/lk2-lurker.wav",
        startSec: START_L,
        durationSec: r3(durL),
        trimStartSec: 0,
        volume: 1.25,
        playbackRate: RATE_LURKER,
        fadeInSec: 0.02,
        fadeOutSec: 0.05,
      },
      {
        src: "voz/lk2-sam-b.wav",
        startSec: START_B,
        durationSec: r3(durB),
        trimStartSec: 0,
        volume: 1.08,
        playbackRate: RATE_SAM,
        fadeInSec: 0.03,
        fadeOutSec: 0.08,
      },
    ],
    music: {
      src: "music/lurker-v2-trilha.wav",
      startSec: 0,
      trimStartSec: 0,
      volume: 0.94,
      loop: false,
      fadeInSec: 0.25,
      fadeOutSec: 0.8,
      ducking: {
        enabled: true,
        duckToVolume: 0.54,
        attackSec: 0.14,
        releaseSec: 0.3,
      },
    },
    sfx: [],
  },
};

fs.writeFileSync("projects/the-lurker-v2.json", JSON.stringify(project, null, 2) + "\n");

const mixArgs = [
  TOTAL,
  T_NAH,
  T_COME,
  T_LOOKBACK,
  T_AMBUSH,
  T_RUN,
  T_KEY,
  T_LOCK,
  START_L,
  T_HATLIFT,
  T_KITCHEN,
  SIL,
  CTA,
]
  .map((n) => r3(n))
  .join(" ");

console.log(
  JSON.stringify(
    {
      ok: true,
      project: "projects/the-lurker-v2.json",
      scenes: scenes.length,
      totalSec: TOTAL,
      revealPct: `${Math.round((T_HATLIFT / TOTAL) * 100)}%`,
      mixArgs,
    },
    null,
    2,
  ),
);
