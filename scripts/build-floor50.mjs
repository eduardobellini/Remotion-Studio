// "Floor 50" (Never Count the Floors) — builds projects/floor50.json.
// 2 distinct voices: Elena (af_heart Grade A) + Intercom Entity (am_onyx muffled).
// Follows ALL rules of VIRAL_PLAYBOOK.md + Muse's 3 pillars:
// - 0-3s impossible question ("7 floors... going UP for 3 minutes?")
// - 4 escalating questions every ~8s before 74% total reinterpretation twist
// - Universal emotion (fighting with mom, lonely ride home) inside a surreal horror world
// - Intentional transitions: 13 quiet smooth-fade + ONLY 4 marked transitions (whip-up, morph-zoom, cross-blur, flash)
// - Native 60fps + Flow Engine + 2.2s dead silence before CTA!
import fs from "node:fs";

const RATE = 1.07; // crisp ~45s voice + 2.2s silence + 3.6s CTA = ~52s total!
const load = (name, who, rate = RATE) =>
  JSON.parse(fs.readFileSync(`public/voz/words/${name}.json`, "utf8")).map(([text, start, end]) => ({
    who,
    text,
    start: Math.round((start / rate) * 1000) / 1000,
    end: Math.round((end / rate) * 1000) / 1000,
  }));

const r3 = (n) => Math.round(n * 1000) / 1000;
const wA = load("f50-elena-a", "elena", RATE);
const wIC = load("f50-intercom", "intercom", 1.04);
const wB = load("f50-elena-b", "elena", RATE);

const durA = wA[wA.length - 1].end + 0.1;
const durIC = wIC[wIC.length - 1].end + 0.1;
const durB = wB[wB.length - 1].end + 0.1;

const START_A = 0.2;
const START_IC = r3(START_A + durA + 0.25);
const START_B = r3(START_IC + durIC + 0.3);
const END_VOICE = r3(START_B + durB);
const SIL = r3(END_VOICE + 0.75); // lights die in Floor 50 void -> absolute silence
const CTA = r3(SIL + 2.2);
const TOTAL = r3(CTA + 3.7);

const words = [
  ...wA.map((w) => ({ ...w, start: r3(START_A + w.start), end: r3(START_A + w.end) })),
  ...wIC.map((w) => ({ ...w, start: r3(START_IC + w.start), end: r3(START_IC + w.end) })),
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

// Intentional transitions (10.10): quiet smooth-fade by default, ONLY 4 marked transitions!
const QUIET = { type: "smooth-fade", durationSec: 0.35, sfx: "none", sfxVolume: 0 };
const WHIP = { type: "whip-up", durationSec: 0.35, sfx: "whoosh", sfxVolume: 0.35 };
const ZOOM = { type: "morph-zoom", durationSec: 0.65, sfx: "none", sfxVolume: 0 };
const BLUR = { type: "cross-blur", durationSec: 0.8, sfx: "none", sfxVolume: 0 };
const FLASH = { type: "flash", durationSec: 0.28, sfx: "boom", sfxVolume: 0.32 };

// Unique word anchors (verified strictly monotonic!)
const HANDS_AT = cut("elena", "Two", 1); // "Two pale handprints..."
const IC_CUT = cut("elena", "Thats", 1); // "That's when the red emergency speaker..."
const SHOCK_AT = cut("elena", "How", 1); // "How did it know my name?"
const MASH_AT = cut("elena", "mashed", 1) - 0.14;
const COUNT_AT = cut("elena", "Forty", 1); // "Forty seven. Forty eight. Forty nine."
const FASTER_AT = cut("elena", "Every", 1); // "Every time I hit close..."
const LOOK_AT = cut("elena", "looked", 1) - 0.35; // "Then I looked back..."
const WORDS_AT = cut("elena", "Dont", 1); // "Don't press."
const RIP_AT = cut("elena", "ripped", 1) - 0.14; // "I ripped open the intercom panel..."
const REALIZE_AT = cut("elena", "saving", 1) - 0.5; // "The voice wasn't saving me..."
const DOORS_AT = cut("elena", "fifty", 1) - 0.25; // "Floor fifty. The steel doors slid open."

const plan = [
  [
    0,
    "f50-display-24",
    "01 - Hook: 7 floors, going UP for 3 min",
    { elena: "surprised" },
    [at("elena", "minutes", 1) - 0.4],
    [
      {
        type: "hook",
        at: 0.1,
        until: cut("elena", "Its", 1) - 0.08,
        position: "upper-third",
        eyebrow: "MY BUILDING ONLY HAS 7 FLOORS",
        title: "Why am I at floor 24?",
        highlightWord: "24?",
        sfx: "boom",
      },
    ],
    null,
  ],
  [cut("elena", "Its", 1), "f50-panel-7", "02 - Panel max floor is 7", { elena: "surprised" }, [], [], QUIET],
  [cut("elena", "fight", 1) - 0.65, "f50-elena-sad", "03 - Fight with mom (universal emotion)", { elena: "sad" }, [], [], QUIET],
  [cut("elena", "phone", 1) - 0.18, "f50-phone-dead", "04 - Phone dies, no signal", { elena: "sad" }, [at("elena", "died", 1)], [], QUIET],
  [cut("elena", "mirror", 1) - 0.32, "f50-mirror-fog", "05 - Mirror fogs from inside", { elena: "surprised" }, [at("elena", "fogging", 1)], [], QUIET],
  [HANDS_AT, "f50-mirror-hands", "06 - Two pale handprints slam glass", { elena: "shock" }, [at("elena", "slammed", 1)], [], WHIP],
  [
    IC_CUT,
    "f50-intercom-on",
    "07 - Red emergency intercom speaks",
    { elena: "shock" },
    [],
    [
      {
        type: "callout",
        at: START_IC,
        until: START_IC + durIC + 0.15,
        position: "top",
        eyebrow: "EMERGENCY INTERCOM",
        title: "\"Elena! Keep pressing CLOSE!\"",
        animation: "pop",
      },
    ],
    QUIET,
  ],
  [SHOCK_AT, "f50-elena-shock", "08 - How did it know my name?", { elena: "shock" }, [], [], QUIET],
  [MASH_AT, "f50-mash-close", "09 - Mashes red CLOSE button", { elena: "shock" }, [], [], QUIET],
  [
    COUNT_AT,
    "f50-display-49",
    "10 - Display 47 -> 48 -> 49",
    { elena: "shock" },
    [at("elena", "eight", 1), at("elena", "nine", 1)],
    [],
    QUIET,
  ],
  [FASTER_AT, "f50-panel-glow", "11 - Every press jumps faster", { elena: "shock" }, [], [], QUIET],
  [LOOK_AT, "f50-elena-up", "12 - Looks back at mirror", { elena: "surprised" }, [], [], QUIET],
  [
    WORDS_AT,
    "f50-mirror-words",
    "13 - REVEAL 1: Handprints wrote DON'T PRESS",
    { elena: "shock" },
    [],
    [
      {
        type: "callout",
        at: WORDS_AT + 0.08,
        until: RIP_AT - 0.1,
        position: "top",
        eyebrow: "THE WARNING",
        title: "They weren't chasing her.",
        animation: "pop",
      },
    ],
    ZOOM,
  ],
  [
    RIP_AT,
    "f50-intercom-dead",
    "14 - REVEAL 2: Intercom has NO WIRES",
    { elena: "shock" },
    [],
    [
      {
        type: "callout",
        at: at("elena", "Empty", 1),
        until: REALIZE_AT - 0.08,
        position: "top",
        eyebrow: "DISCONNECTED",
        title: "No wires. Dead for years.",
        animation: "pop",
      },
    ],
    BLUR,
  ],
  [REALIZE_AT, "f50-elena-realize", "15 - Every press pulled me higher to it", { elena: "shock" }, [], [], QUIET],
  [DOORS_AT, "f50-doors-void", "16 - FLOOR 50 surreal floating doors void", { elena: "shock" }, [DOORS_AT + 0.2], [], FLASH],
  [
    SIL - 0.45,
    "f50-void-cta",
    "17 - Entity + 2.2s silence + CTA",
    { elena: "shock" },
    [SIL],
    [
      {
        type: "cta",
        at: CTA,
        until: TOTAL - 0.1,
        position: "center",
        eyebrow: "FLOOR 50 · DOORS OPEN",
        title: "What do you do?",
        highlightWord: "do?",
        subtitle: "Comment STEP OUT or PRESS DOWN 👇",
        buttonText: "PART 2?",
        sfx: "boom",
      },
    ],
    QUIET,
  ],
];

// Verify strict monotonic cut order!
for (let i = 1; i < plan.length; i++) {
  if (plan[i][0] <= plan[i - 1][0]) {
    throw new Error(`Non-monotonic cut at scene ${i + 1} (${plan[i][2]}): ${plan[i][0]} <= ${plan[i - 1][0]}`);
  }
}

const scenes = plan.map(([c, shot, name, faces, absBeats, ovs, tr], i) => {
  const dIn = tr ? tr.durationSec : 0;
  const dOut = i + 1 < plan.length && plan[i + 1][6] ? plan[i + 1][6].durationSec : 0;
  const start = i === 0 ? 0 : Math.max(0, r3(c - dIn / 2));
  const end = i + 1 < plan.length ? r3(plan[i + 1][0] + dOut / 2) : TOTAL;
  const durationSec = r3(Math.max(0.8, end - start));

  const talk = words
    .filter((w) => w.who === "elena" && w.end > start && w.start < end)
    .map((w) => ({
      who: "elena",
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
      preset: "floor50-3d",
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

// Merge spoken numbers ("twenty four" -> "24", "forty seven" -> "47", etc.) for crisp viral captions
const emphasisSet = new Set([
  "seven",
  "up",
  "24",
  "died",
  "inside",
  "handprints",
  "slammed",
  "elena",
  "fifty",
  "50",
  "close",
  "name",
  "47",
  "48",
  "49",
  "faster",
  "dont",
  "press",
  "empty",
  "wires",
  "dead",
  "saving",
  "higher",
  "open",
]);

const numPairs = {
  "twenty four": "24",
  "forty seven": "47",
  "forty eight": "48",
  "forty nine": "49",
};

const captionWords = [];
for (let i = 0; i < words.length; i++) {
  const w = words[i];
  const next = words[i + 1];
  const pairKey = next ? `${clean(w.text)} ${clean(next.text)}` : "";
  if (numPairs[pairKey]) {
    const punct = next.text.replace(/[a-zA-Z0-9]/g, "");
    captionWords.push({ text: `${numPairs[pairKey]}${punct}`, startSec: w.start, endSec: next.end, emphasis: true });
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
  title: "Floor 50",
  format: "short-9x16",
  fps: 60,
  brand: {
    primaryColor: "#EF4444",
    secondaryColor: "#3B82F6",
    accentColor: "#FACC15",
    backgroundColor: "#030206",
    surfaceColor: "#141620",
    textColor: "#FAFAFA",
    mutedTextColor: "#A1A1AA",
    channelName: "Remotion AI Studio",
    channelHandle: "@remotionstudio",
  },
  look: {
    preset: "cinematic",
    brightness: 1.02,
    contrast: 1.07,
    saturation: 1.08,
    vignette: 0.28,
    filmGrain: 0.05,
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
        src: "voz/f50-elena-a.wav",
        startSec: START_A,
        durationSec: r3(durA),
        trimStartSec: 0,
        volume: 1.05,
        playbackRate: RATE,
        fadeInSec: 0.03,
        fadeOutSec: 0.06,
      },
      {
        src: "voz/f50-intercom-fx.wav",
        startSec: START_IC,
        durationSec: r3(durIC),
        trimStartSec: 0,
        volume: 1.18,
        playbackRate: 1.04,
        fadeInSec: 0.02,
        fadeOutSec: 0.06,
      },
      {
        src: "voz/f50-elena-b.wav",
        startSec: START_B,
        durationSec: r3(durB),
        trimStartSec: 0,
        volume: 1.06,
        playbackRate: RATE,
        fadeInSec: 0.03,
        fadeOutSec: 0.08,
      },
    ],
    music: {
      src: "music/floor50-trilha.wav",
      startSec: 0,
      trimStartSec: 0,
      volume: 0.94,
      loop: false,
      fadeInSec: 0.3,
      fadeOutSec: 0.8,
      ducking: {
        enabled: true,
        duckToVolume: 0.58,
        attackSec: 0.18,
        releaseSec: 0.35,
      },
    },
    sfx: [],
  },
};

fs.writeFileSync("projects/floor50.json", JSON.stringify(project, null, 2) + "\n");

const mixArgs = [TOTAL, HANDS_AT, START_IC, START_IC + durIC, MASH_AT, WORDS_AT, RIP_AT, DOORS_AT, SIL, CTA]
  .map((n) => r3(n))
  .join(" ");

console.log(
  JSON.stringify(
    {
      ok: true,
      project: "projects/floor50.json",
      scenes: scenes.length,
      totalSec: TOTAL,
      revealPct: `${Math.round((WORDS_AT / TOTAL) * 100)}%`,
      mixArgs,
    },
    null,
    2,
  ),
);
