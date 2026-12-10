// "The Lurker" — Cinematic Roblox R6 Psychological Horror Short.
// 2 distinct voices: Sam (am_adam) + The Lurker / Future Sam (am_onyx through-glass whisper).
// Calibrated retention (Muse pillars + Playbook 10.8-10.11 + Instagram TV readability):
// - 0-3s hook: "In this town, there's a tall yellow creature in a black top hat. It only moves when you aren't looking."
// - 4 escalating questions before the ~68% identity reinterpretation twist (it's HIM from 2029!)
// - Intentional transitions: 11 quiet smooth-fade + ONLY 4 marked transitions (whip-up, cross-blur, morph-zoom, flash)
// - Native 60fps + full overlap compensation + 2.0s total dead silence before CTA!
import fs from "node:fs";

const RATE_SAM = 1.12;
const RATE_LURKER = 1.02;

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
const wA = load("lk-sam-a", "sam", RATE_SAM);
const wL = load("lk-lurker", "lurker", RATE_LURKER);
const wB = load("lk-sam-b", "sam", RATE_SAM);

const durA = wA[wA.length - 1].end + 0.1;
const durL = wL[wL.length - 1].end + 0.1;
const durB = wB[wB.length - 1].end + 0.1;

const START_A = 0.2;
const START_L = r3(START_A + durA + 0.22);
const START_B = r3(START_L + durL + 0.28);
const END_VOICE = r3(START_B + durB);
const SIL = r3(END_VOICE + 0.65); // lights snap off in dark hallway -> 2.0s total silence!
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

// Intentional transitions (Playbook 10.10): quiet smooth-fade by default + ONLY 4 marked transitions!
const QUIET = { type: "smooth-fade", durationSec: 0.35, sfx: "none", sfxVolume: 0 };
const WHIP = { type: "whip-up", durationSec: 0.35, sfx: "whoosh", sfxVolume: 0.35 };
const BLUR = { type: "cross-blur", durationSec: 0.55, sfx: "none", sfxVolume: 0 };
const ZOOM = { type: "morph-zoom", durationSec: 0.65, sfx: "none", sfxVolume: 0 };
const FLASH = { type: "flash", durationSec: 0.26, sfx: "boom", sfxVolume: 0.32 };

// Strictly monotonic word anchors
const T_TONIGHT = cut("sam", "tonight", 1) - 0.14;
const T_EVERY = cut("sam", "Every", 1);
const T_PHONE = cut("sam", "phone", 1) - 0.35;
const T_BLINK = at("sam", "blink", 1);
const T_JUMPED = cut("sam", "jumped", 1) - 0.12;
const T_SPRINT = cut("sam", "sprinted", 1) - 0.12;
const T_PORCH = cut("sam", "porch", 1) - 0.35;
const T_LOCKED = cut("sam", "locked", 1) - 0.25;
const T_SLID = cut("sam", "slid", 1) - 0.32;
const T_GLASS = cut("sam", "Through", 1);
const T_WHISPER = cut("sam", "whispering", 1) - 0.22;
const T_HATLIFT = cut("sam", "Slowly", 1);
const T_NOTEREAD = cut("sam", "looked", 1) - 0.14;
const T_HUNTING = cut("sam", "hunting", 1) - 0.42;
const T_KITCHEN = cut("sam", "kitchen", 2) - 0.55;
const T_DARK = r3(SIL - 0.35);

const plan = [
  [
    0,
    "rl-hook-street",
    "01 - Hook: Tall yellow creature in a black top hat",
    {},
    [],
    [
      {
        type: "hook",
        at: 0.1,
        until: T_TONIGHT - 0.08,
        position: "upper-third",
        eyebrow: "NEVER LOOK BACK",
        title: "It only moves when you don't look.",
        highlightWord: "moves",
        sfx: "boom",
      },
    ],
    null,
  ],
  [T_TONIGHT, "rl-sam-walk", "02 - Sam walking home nervously", { sam: "nervous" }, [], [], QUIET],
  [T_EVERY, "rl-lurker-still", "03 - Lurker frozen completely still under streetlamp", { sam: "nervous" }, [], [], QUIET],
  [T_PHONE, "rl-phone-cam", "04 - Phone selfie-cam: one blink, jumps closer", {}, [T_BLINK], [], QUIET],
  [T_JUMPED, "rl-lurker-closer", "05 - Towering Lurker 30 feet closer, lamp flickering", {}, [], [], WHIP],
  [T_SPRINT, "rl-sam-sprint", "06 - Sam sprints full speed down wet studded street", { sam: "terrified" }, [], [], QUIET],
  [T_PORCH, "rl-porch-door", "07 - Sam rushes onto porch and slams front door", { sam: "terrified" }, [], [], QUIET],
  [T_LOCKED, "rl-inside-lock", "08 - Inside dark entryway, leaning against locked door", { sam: "terrified" }, [], [], QUIET],
  [T_SLID, "rl-note-floor", "09 - Crumpled note slides under the front door", {}, [], [], QUIET],
  [T_GLASS, "rl-lurker-glass", "10 - Through frosted glass: Lurker pointing past Sam!", {}, [], [], BLUR],
  [
    T_WHISPER,
    "rl-lurker-whisper",
    "11 - Lurker whispers Sam's name through glass (silver watch clue)",
    {},
    [],
    [
      {
        type: "callout",
        at: START_L,
        until: START_L + durL + 0.15,
        position: "top",
        eyebrow: "WHISPER THROUGH GLASS",
        title: "\"Sam... look at the kitchen...\"",
        animation: "pop",
      },
    ],
    QUIET,
  ],
  [T_HATLIFT, "rl-hat-lift", "12 - TWIST: Lurker lifts top hat -> Sam's OWN scarred older face!", {}, [at("sam", "raised", 1)], [], ZOOM],
  [T_NOTEREAD, "rl-note-read", "13 - Note close-up: DON'T GO INSIDE — YOU (2029)", {}, [], [], QUIET],
  [T_HUNTING, "rl-sam-realize", "14 - Realization: It was trying to STOP him from coming home", { sam: "shocked" }, [], [], QUIET],
  [T_KITCHEN, "rl-kitchen-door", "15 - Kitchen door creaks open revealing glowing red eyes!", {}, [at("sam", "creaked", 1) - 0.15], [], FLASH],
  [
    T_DARK,
    "rl-dark-cta",
    "16 - Lights out (2.0s silence) + glowing red eyes + CTA",
    {},
    [SIL],
    [
      {
        type: "cta",
        at: CTA,
        until: TOTAL,
        position: "upper-third",
        eyebrow: "THE LURKER WAS WARNING HIM",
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

// Verify strictly monotonic cuts
for (let i = 1; i < plan.length; i++) {
  if (plan[i][0] <= plan[i - 1][0] + 0.3) {
    throw new Error(`Non-monotonic scene ${i} (${plan[i][1]}): ${plan[i][0]} <= ${plan[i - 1][0]} (${plan[i - 1][1]})`);
  }
}

const scenes = plan.map(([c, shot, name, faces, absBeats, absOverlays, transitionIn], i) => {
  // Overlap compensation so visual timeline locks 100% to audio/captions!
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
      preset: "roblox-lurker-3d",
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
  "moves",
  "looking",
  "froze",
  "blink",
  "30",
  "closer",
  "slammed",
  "locked",
  "note",
  "lurker",
  "pointing",
  "kitchen",
  "name",
  "face",
  "older",
  "scarred",
  "handwriting",
  "inside",
  "2029",
  "hunting",
  "stop",
  "creaked",
  "open",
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
  if (clean(w.text) === "thirty") {
    captionWords.push({ text: "30", startSec: w.start, endSec: w.end, emphasis: true });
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
  title: "The Lurker",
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
    saturation: 1.08,
    vignette: 0.28,
    filmGrain: 0.04,
    letterbox: false,
    showSafeZones: false,
  },
  flow: {
    enabled: true,
    defaultTransition: "smooth-fade",
    defaultTransitionDurationSec: 0.35,
    overrideCuts: false,
    cameraDrift: 0.36,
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
        src: "voz/lk-sam-a.wav",
        startSec: START_A,
        durationSec: r3(durA),
        trimStartSec: 0,
        volume: 1.08,
        playbackRate: RATE_SAM,
        fadeInSec: 0.03,
        fadeOutSec: 0.06,
      },
      {
        src: "voz/lk-lurker.wav",
        startSec: START_L,
        durationSec: r3(durL),
        trimStartSec: 0,
        volume: 1.24,
        playbackRate: RATE_LURKER,
        fadeInSec: 0.03,
        fadeOutSec: 0.06,
      },
      {
        src: "voz/lk-sam-b.wav",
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
      src: "music/lurker-trilha.wav",
      startSec: 0,
      trimStartSec: 0,
      volume: 0.94,
      loop: false,
      fadeInSec: 0.3,
      fadeOutSec: 0.8,
      ducking: {
        enabled: true,
        duckToVolume: 0.56,
        attackSec: 0.16,
        releaseSec: 0.32,
      },
    },
    sfx: [],
  },
};

fs.writeFileSync("projects/the-lurker.json", JSON.stringify(project, null, 2) + "\n");

const mixArgs = [
  TOTAL,
  T_BLINK,
  T_JUMPED,
  T_SPRINT,
  T_LOCKED,
  T_SLID,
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
      project: "projects/the-lurker.json",
      scenes: scenes.length,
      totalSec: TOTAL,
      revealPct: `${Math.round((T_HATLIFT / TOTAL) * 100)}%`,
      mixArgs,
    },
    null,
    2,
  ),
);
