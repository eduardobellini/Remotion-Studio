import { z } from "zod";

export const VideoFormatSchema = z.enum([
  "short-9x16", // 1080x1920 (TikTok, Reels, YouTube Shorts)
  "long-16x9", // 1920x1080 (YouTube, Tutorials, Documentaries)
  "long-4k", // 3840x2160 (4K Cinema / YouTube)
  "square-1x1", // 1080x1080 (Instagram / LinkedIn / X)
  "feed-4x5", // 1080x1350 (Instagram Feed)
]);

export type VideoFormat = z.infer<typeof VideoFormatSchema>;

export const FORMAT_DIMENSIONS: Record<
  VideoFormat,
  { width: number; height: number }
> = {
  "short-9x16": { width: 1080, height: 1920 },
  "long-16x9": { width: 1920, height: 1080 },
  "long-4k": { width: 3840, height: 2160 },
  "square-1x1": { width: 1080, height: 1080 },
  "feed-4x5": { width: 1080, height: 1350 },
};

export const BrandThemeSchema = z.object({
  primaryColor: z.string().default("#6366F1"),
  secondaryColor: z.string().default("#EC4899"),
  accentColor: z.string().default("#FACC15"),
  backgroundColor: z.string().default("#09090B"),
  surfaceColor: z.string().default("#18181B"),
  textColor: z.string().default("#FAFAFA"),
  mutedTextColor: z.string().default("#A1A1AA"),
  displayFont: z
    .string()
    .default(
      "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
    ),
  bodyFont: z
    .string()
    .default(
      "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
    ),
  monoFont: z
    .string()
    .default("'JetBrains Mono', 'Cascadia Code', 'Consolas', monospace"),
  channelName: z.string().optional(),
  channelHandle: z.string().optional(),
});

export type BrandTheme = z.infer<typeof BrandThemeSchema>;

export const ColorGradePresetSchema = z.enum([
  "none",
  "cinematic",
  "warm-film",
  "noir",
  "vibrant-shorts",
  "clean-tech",
  "moody-dark",
  "vintage",
]);

export type ColorGradePreset = z.infer<typeof ColorGradePresetSchema>;

export const LookConfigSchema = z.object({
  preset: ColorGradePresetSchema.default("none"),
  brightness: z.number().min(0.4).max(1.8).default(1),
  contrast: z.number().min(0.4).max(2).default(1),
  saturation: z.number().min(0).max(2.2).default(1),
  vignette: z.number().min(0).max(1).default(0.25),
  filmGrain: z.number().min(0).max(1).default(0),
  letterbox: z.boolean().default(false),
  showSafeZones: z.boolean().default(false),
});

export type LookConfig = z.infer<typeof LookConfigSchema>;

export const TransitionTypeSchema = z.enum([
  "cut",
  "fade",
  "smooth-fade",
  "morph-zoom",
  "cross-blur",
  "whip-left",
  "whip-right",
  "whip-up",
  "slide-left",
  "slide-right",
  "slide-up",
  "slide-down",
  "wipe-left",
  "wipe-right",
  "zoom-in",
  "zoom-out",
  "flash",
  "blur",
]);

export type TransitionType = z.infer<typeof TransitionTypeSchema>;

export const FlowConfigSchema = z.object({
  enabled: z.boolean().default(true),
  defaultTransition: TransitionTypeSchema.default("morph-zoom"),
  defaultTransitionDurationSec: z.number().min(0.2).max(2.0).default(0.8),
  overrideCuts: z.boolean().default(false),
  cameraDrift: z.number().min(0).max(1).default(0.45),
});

export type FlowConfig = z.infer<typeof FlowConfigSchema>;

export const SfxPresetSchema = z.enum([
  "none",
  "whoosh",
  "whoosh-soft",
  "pop",
  "ding",
  "riser",
  "click",
  "boom",
  "chime",
]);

export type SfxPreset = z.infer<typeof SfxPresetSchema>;

export const SceneTransitionSchema = z.object({
  type: TransitionTypeSchema.default("morph-zoom"),
  durationSec: z.number().min(0).max(2.5).default(0.8),
  sfx: SfxPresetSchema.default("none"),
  sfxVolume: z.number().min(0).max(1.5).default(0.55),
});

export type SceneTransition = z.infer<typeof SceneTransitionSchema>;

export const MotionPresetSchema = z.enum([
  "none",
  "zoom-in",
  "zoom-out",
  "pan-left",
  "pan-right",
  "ken-burns",
  "punch-in",
  "pulse",
]);

export type MotionPreset = z.infer<typeof MotionPresetSchema>;

export const MediaSourceSchema = z.object({
  src: z.string().min(1),
  mediaType: z.enum(["video", "image"]).default("video"),
  trimStartSec: z.number().min(0).default(0),
  playbackRate: z.number().min(0.25).max(4).default(1),
  preservePitch: z.boolean().default(true),
  volume: z.number().min(0).max(2).default(1),
  muted: z.boolean().default(false),
  loop: z.boolean().default(false),
  objectFit: z.enum(["cover", "contain"]).default("cover"),
  focalPoint: z
    .object({
      x: z.number().min(0).max(1).default(0.5),
      y: z.number().min(0).max(1).default(0.5),
    })
    .default({ x: 0.5, y: 0.5 }),
  scale: z.number().min(0.5).max(2.5).default(1),
  motion: MotionPresetSchema.default("none"),
  motionIntensity: z.number().min(0).max(1).default(0.5),
  blurPx: z.number().min(0).max(40).default(0),
  dimOverlay: z.number().min(0).max(0.92).default(0.2),
  label: z.string().optional(),
});

export type MediaSource = z.infer<typeof MediaSourceSchema>;

export const ProceduralBackgroundSchema = z.object({
  preset: z
    .enum([
      "mesh-gradient",
      "dark-grid",
      "spotlight",
      "particles",
      "solid",
      "aurora",
      "globe-3d",
      "cinema-shards",
      "editorial-paper",
      "space-3d",
      "bus-3d",
      "marmita-3d",
      "locker-3d",
      "letter-3d",
      "elevator-3d",
      "floor50-3d",
      "roblox-steps-3d",
      "roblox-lurker-3d",
      "roblox-lurker-v2-3d",
      "roblox-lurker-v3-3d",
      "clock-town-3d",
      "comeback-3d",
      "million-3d",
      "firefly-3d",
      "monster-3d",
    ])
    .default("mesh-gradient"),
  shot: z
    .enum([
      "galaxy-zoom",
      "devour",
      "city",
      "lighthouse",
      "spoon-drop",
      "chunk-ride",
      "orbit-top",
      "spider",
      "compress",
      "gravity-well",
      "collapse",
      "black-hole",
      "earth",
      "spin",
      "spoon",
      "stream",
      "widow",
      "mass",
      "bus-ext-rain",
      "driver-close",
      "dash-clock",
      "empty-seat",
      "door-open",
      "lara-seat",
      "driver-gentle",
      "lara-close",
      "two-shot",
      "lara-name",
      "driver-shock",
      "badge",
      "bus-stop",
      "backpack",
      "drawing",
      "hug",
      "bus-end",
      "hall-mat",
      "cida-door",
      "lunch-open",
      "note-close",
      "suspect-jorge",
      "suspect-moca",
      "suspect-delivery",
      "flour",
      "footprints",
      "stairs-chase",
      "stairs-back",
      "cida-recognize",
      "photo",
      "cida-phone",
      "rafael-cook",
      "cida-note-door",
      "rafael-reads",
      "breakfast-end",
      "hall-wide",
      "locker13",
      "mia-phone",
      "walk-behind",
      "phone-open-it",
      "look-around",
      "stop-front",
      "knock",
      "mia-ask",
      "phone-dont-ask",
      "open",
      "inside-phone",
      "photo-reveal",
      "from-inside",
      "turn-around",
      "door-slam",
      "end-dark",
      "lib-wide",
      "shelf-letters",
      "envelope-name",
      "envelope-inscription",
      "june-face",
      "empty-chair",
      "letter-open",
      "june-sweater",
      "blue-book",
      "flashback-writing",
      "flashback-hand",
      "window-sun",
      "june-look-up",
      "clock-four",
      "two-eras",
      "last-line",
      "pocket",
      "book-back",
      "end-wide",
      "tape-floor",
      "walkman-play",
      "mia-listen",
      "mia-voice",
      "walkman-reels",
      "tape-label",
      "stairs-door",
      "bell",
      "run",
      "shoes",
      "mia-pocket",
      "pocket-tape",
      "locker-tapes",
      "tapes-close",
      "from-inside-tape",
      "v-empty",
      "v-lights",
      "ext-panel",
      "hall-rule",
      "lucas-enter",
      "bandage-hand",
      "lights-blue",
      "panel-switch",
      "elevator-drop",
      "display-count",
      "doors-open-b2",
      "same-hall-b2",
      "copy-standing",
      "copy-key",
      "copy-wave",
      "hand-reveal",
      "mash-close",
      "same-hall-warm",
      "run-704",
      "door-704-end",
      "f50-display-24",
      "f50-elena-up",
      "f50-panel-7",
      "f50-elena-sad",
      "f50-phone-dead",
      "f50-mirror-fog",
      "f50-mirror-hands",
      "f50-intercom-on",
      "f50-elena-shock",
      "f50-mash-close",
      "f50-display-49",
      "f50-panel-glow",
      "f50-mirror-words",
      "f50-intercom-dead",
      "f50-elena-realize",
      "f50-doors-void",
      "f50-void-cta",
      "rs-hook-chest",
      "rs-born-million",
      "rs-frozen-street",
      "rs-frozen-close",
      "rs-flashback-run",
      "rs-leo-regret",
      "rs-grandma-porch",
      "rs-grandma-counter",
      "rs-grandma-call",
      "rs-grandma-freeze",
      "rs-leo-question",
      "rs-footprints-twist",
      "rs-flashback-rain",
      "rs-leo-steps",
      "rs-final-hug",
      "rl-hook-street",
      "rl-sam-walk",
      "rl-lurker-still",
      "rl-phone-cam",
      "rl-lurker-closer",
      "rl-sam-sprint",
      "rl-porch-door",
      "rl-inside-lock",
      "rl-note-floor",
      "rl-lurker-glass",
      "rl-lurker-whisper",
      "rl-hat-lift",
      "rl-note-read",
      "rl-sam-realize",
      "rl-kitchen-door",
      "rl-dark-cta",
      "lv2-store-walk",
      "lv2-glance-statue",
      "lv2-cut-alley",
      "lv2-alley-chase",
      "lv2-alley-lookback",
      "lv2-corner-ambush",
      "lv2-puddle-sprint",
      "lv2-key-tremble",
      "lv2-bolt-lock",
      "lv2-inside-pant",
      "lv2-lurker-point",
      "lv2-lurker-whisper",
      "lv2-hat-lift",
      "lv2-note-read",
      "lv2-sam-realize",
      "lv2-kitchen-creak",
      "lv2-dark-cta",
      "lv3-street-walk",
      "lv3-street-pov",
      "lv3-alley-turn",
      "lv3-alley-run",
      "lv3-alley-wall",
      "lv3-alley-end",
      "lv3-corner-block",
      "lv3-corner-face",
      "lv3-corner-around",
      "lv3-yard-sprint",
      "lv3-key",
      "lv3-bolt",
      "lv3-made-it",
      "lv3-glass",
      "lv3-note-slide",
      "lv3-whisper",
      "lv3-note-read",
      "lv3-handwriting",
      "lv3-hat-lift",
      "lv3-face",
      "lv3-realize",
      "lv3-kitchen",
      "lv3-dark",
      "ct-tower",
      "ct-shadow-street",
      "ct-jump",
      "ct-leo-look",
      "ct-posters",
      "ct-bell",
      "ct-market-walk",
      "ct-shadow-coming",
      "ct-jump-dog",
      "ct-grab",
      "ct-grate",
      "ct-hit",
      "ct-open",
      "ct-fall",
      "ct-gears",
      "ct-people",
      "ct-man-turns",
      "ct-dad",
      "ct-leo-shock",
      "ct-dad-talk",
      "ct-dial",
      "ct-dial-close",
      "ct-bell-once",
      "cb-school",
      "cb-clock",
      "cb-pool",
      "cb-sprinkler",
      "cb-soaked",
      "cb-bench",
      "cb-phone",
      "cb-brother",
      "cb-watch",
      "cb-sorry",
      "cb-groceries",
      "cb-wallet",
      "cb-chase",
      "cb-give",
      "cb-trip",
      "cb-ground",
      "cb-situp",
      "cb-crosswalk",
      "cb-truck",
      "cb-pull",
      "cb-claps",
      "cb-math",
      "cb-vision",
      "cb-tomorrow",
      "cb-empty",
      "ms-hook",
      "ms-baby",
      "ms-walkway",
      "ms-chair",
      "ms-statue",
      "ms-statue-close",
      "ms-theo-chest",
      "ms-grandma",
      "ms-top",
      "ms-fb-day",
      "ms-fb-rain",
      "ms-theo-call",
      "ms-grandma-reply",
      "ms-fear",
      "ms-point",
      "ms-bench",
      "ms-count-theo",
      "ms-count-grandma",
      "ms-walk",
      "ms-hug",
      "ms-frozen",
      "ms-frozen-end",
      "ff-hook",
      "ff-lion",
      "ff-mosquito",
      "ff-uncle",
      "ff-park",
      "ff-bite",
      "ff-eyes",
      "ff-cone-vision",
      "ff-cone-real",
      "ff-ball",
      "ff-vision-cross",
      "ff-panic",
      "ff-turn",
      "ff-alley-run",
      "ff-alley-vision",
      "ff-alley-stop",
      "ff-hide",
      "ff-rider",
      "ff-stand",
      "ff-shine",
      "ff-brake",
      "ff-room",
      "ff-window",
      "ff-eye",
      "mb-hook",
      "mb-square",
      "mb-wall",
      "mb-board",
      "mb-picked",
      "mb-crowd",
      "mb-tom",
      "mb-tom-ask",
      "mb-tom-answer",
      "mb-tom-vanish",
      "mb-teacher",
      "mb-joe",
      "mb-joe-photo",
      "mb-joe-answer",
      "mb-joe-vanish",
      "mb-walk",
      "mb-high",
      "mb-rail",
      "mb-ask",
      "mb-eyes",
      "mb-level",
      "mb-cry",
      "mb-reach",
      "mb-final",
    ])
    .optional(),
  /** Character expressions for story presets, e.g. { antonio: "tired", lara: "shy" } */
  faces: z.record(z.string(), z.string()).optional(),
  /** Lip-flap windows (scene-relative seconds) per character */
  talk: z.array(z.object({ who: z.string(), startSec: z.number(), endSec: z.number() })).optional(),
  /** Scene-relative story beats (door opens, reveal, ...) */
  beats: z.array(z.number()).optional(),
  colorA: z.string().optional(),
  colorB: z.string().optional(),
  colorC: z.string().optional(),
  speed: z.number().min(0).max(3).default(1),
});

export type ProceduralBackground = z.infer<typeof ProceduralBackgroundSchema>;

export const SceneLayoutSchema = z.enum([
  "full",
  "split-vertical",
  "split-horizontal",
  "pip-top-right",
  "pip-bottom-right",
  "pip-top-left",
  "pip-bottom-left",
  "card-float",
]);

export type SceneLayout = z.infer<typeof SceneLayoutSchema>;

export const OverlayPositionSchema = z.enum([
  "top",
  "upper-third",
  "center",
  "lower-third",
  "bottom",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
]);

export type OverlayPosition = z.infer<typeof OverlayPositionSchema>;

export const OverlayAnimationSchema = z.enum([
  "pop",
  "slide-up",
  "slide-left",
  "fade",
  "scale",
  "none",
]);

export type OverlayAnimation = z.infer<typeof OverlayAnimationSchema>;

export const SceneOverlaySchema = z.object({
  id: z.string().optional(),
  type: z.enum([
    "hook",
    "title-card",
    "lower-third",
    "stat-card",
    "callout",
    "checklist",
    "code-block",
    "social-card",
    "cta",
    "image-overlay",
    "phone-mockup",
    "browser-mockup",
    "editorial-text",
  ]),
  startSec: z.number().min(0).default(0),
  durationSec: z.number().min(0.2).optional(),
  position: OverlayPositionSchema.optional(),
  animation: OverlayAnimationSchema.default("pop"),
  variant: z.string().optional(),
  theme: z.enum(["dark", "light"]).optional(),
  serif: z.boolean().optional(),
  // Shared text fields
  eyebrow: z.string().optional(),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  body: z.string().optional(),
  highlightWord: z.string().optional(),
  accentColor: z.string().optional(),
  // Stat card fields
  value: z.number().optional(),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
  trend: z.string().optional(),
  // Checklist fields
  items: z.array(z.string()).optional(),
  // Code block fields
  code: z.string().optional(),
  language: z.string().optional(),
  highlightLines: z.array(z.number().int().min(1)).optional(),
  // Social card fields
  authorName: z.string().optional(),
  authorHandle: z.string().optional(),
  metricText: z.string().optional(),
  // CTA fields
  buttonText: z.string().optional(),
  // Image / Mockup media fields
  imageSrc: z.string().optional(),
  mediaSrc: z.string().optional(),
  mediaType: z.enum(["video", "image"]).optional(),
  url: z.string().optional(),
  imageWidthPct: z.number().min(10).max(95).optional(),
  sfx: SfxPresetSchema.optional(),
});

export type SceneOverlay = z.infer<typeof SceneOverlaySchema>;

export const SceneSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  durationSec: z.number().min(0.4).max(3600),
  chapterTitle: z.string().optional(),
  transition: SceneTransitionSchema.optional(),
  backgroundMedia: MediaSourceSchema.optional(),
  proceduralBackground: ProceduralBackgroundSchema.optional(),
  layout: SceneLayoutSchema.default("full"),
  bRoll: MediaSourceSchema.optional(),
  overlays: z.array(SceneOverlaySchema).default([]),
});

export type Scene = z.infer<typeof SceneSchema>;

export const CaptionWordSchema = z.object({
  text: z.string(),
  startSec: z.number().min(0),
  endSec: z.number().min(0),
  emphasis: z.boolean().optional(),
});

export type CaptionWord = z.infer<typeof CaptionWordSchema>;

export const CaptionStyleSchema = z.enum([
  "hormozi",
  "mrbeast",
  "minimal",
  "karaoke-glow",
  "cinema",
  "typewriter",
]);

export type CaptionStyle = z.infer<typeof CaptionStyleSchema>;

export const CaptionsConfigSchema = z.object({
  enabled: z.boolean().default(true),
  style: CaptionStyleSchema.default("hormozi"),
  position: z.enum(["bottom", "center", "upper-third"]).default("bottom"),
  maxWordsPerGroup: z.number().int().min(1).max(16).default(3),
  highlightColor: z.string().optional(),
  fontSize: z.number().min(20).max(120).optional(),
  uppercase: z.boolean().optional(),
  words: z.array(CaptionWordSchema).default([]),
});

export type CaptionsConfig = z.infer<typeof CaptionsConfigSchema>;

export const VoiceoverClipSchema = z.object({
  src: z.string().min(1),
  startSec: z.number().min(0).default(0),
  durationSec: z.number().min(0.1).optional(),
  trimStartSec: z.number().min(0).default(0),
  volume: z.number().min(0).max(2).default(1),
  playbackRate: z.number().min(0.5).max(2).default(1),
  fadeInSec: z.number().min(0).max(3).default(0.05),
  fadeOutSec: z.number().min(0).max(3).default(0.1),
});

export type VoiceoverClip = z.infer<typeof VoiceoverClipSchema>;

export const MusicTrackSchema = z.object({
  src: z.string().min(1),
  startSec: z.number().min(0).default(0),
  trimStartSec: z.number().min(0).default(0),
  volume: z.number().min(0).max(1.5).default(0.28),
  loop: z.boolean().default(true),
  fadeInSec: z.number().min(0).max(6).default(1),
  fadeOutSec: z.number().min(0).max(8).default(1.8),
  ducking: z
    .object({
      enabled: z.boolean().default(true),
      duckToVolume: z.number().min(0).max(1).default(0.09),
      attackSec: z.number().min(0.05).max(1.5).default(0.22),
      releaseSec: z.number().min(0.05).max(2).default(0.45),
    })
    .default({
      enabled: true,
      duckToVolume: 0.09,
      attackSec: 0.22,
      releaseSec: 0.45,
    }),
});

export type MusicTrack = z.infer<typeof MusicTrackSchema>;

export const SfxEventSchema = z.object({
  src: z.string().min(1),
  startSec: z.number().min(0),
  volume: z.number().min(0).max(1.5).default(0.65),
  playbackRate: z.number().min(0.5).max(2).default(1),
});

export type SfxEvent = z.infer<typeof SfxEventSchema>;

export const AudioConfigSchema = z.object({
  voiceover: z.array(VoiceoverClipSchema).default([]),
  music: MusicTrackSchema.optional(),
  sfx: z.array(SfxEventSchema).default([]),
});

export type AudioConfig = z.infer<typeof AudioConfigSchema>;

export const ChromeConfigSchema = z.object({
  showProgressBar: z.boolean().default(false),
  progressBarPosition: z.enum(["top", "bottom"]).default("top"),
  showChapterBar: z.boolean().default(false),
  chapterBarPosition: z.enum(["top", "bottom"]).default("top"),
  showWatermark: z.boolean().default(false),
  watermarkPosition: z
    .enum(["top-left", "top-right", "bottom-left", "bottom-right"])
    .default("top-right"),
  showWaveform: z.boolean().default(false),
  waveformPosition: z.enum(["bottom", "center", "top"]).default("bottom"),
});

export type ChromeConfig = z.infer<typeof ChromeConfigSchema>;

export const TimelineProjectSchema = z.object({
  version: z.literal("1.0").default("1.0"),
  title: z.string().min(1).default("Untitled Studio Project"),
  format: VideoFormatSchema.default("short-9x16"),
  fps: z.number().int().min(12).max(120).default(30),
  width: z.number().int().min(320).max(7680).optional(),
  height: z.number().int().min(320).max(7680).optional(),
  brand: BrandThemeSchema.default({
    primaryColor: "#6366F1",
    secondaryColor: "#EC4899",
    accentColor: "#FACC15",
    backgroundColor: "#09090B",
    surfaceColor: "#18181B",
    textColor: "#FAFAFA",
    mutedTextColor: "#A1A1AA",
    displayFont:
      "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
    bodyFont:
      "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
    monoFont: "'JetBrains Mono', 'Cascadia Code', 'Consolas', monospace",
  }),
  look: LookConfigSchema.default({
    preset: "none",
    brightness: 1,
    contrast: 1,
    saturation: 1,
    vignette: 0.25,
    filmGrain: 0,
    letterbox: false,
    showSafeZones: false,
  }),
  flow: FlowConfigSchema.default({
    enabled: true,
    defaultTransition: "morph-zoom",
    defaultTransitionDurationSec: 0.8,
    overrideCuts: false,
    cameraDrift: 0.45,
  }),
  chrome: ChromeConfigSchema.default({
    showProgressBar: false,
    progressBarPosition: "top",
    showChapterBar: false,
    chapterBarPosition: "top",
    showWatermark: false,
    watermarkPosition: "top-right",
    showWaveform: false,
    waveformPosition: "bottom",
  }),
  scenes: z.array(SceneSchema).min(1),
  captions: CaptionsConfigSchema.default({
    enabled: true,
    style: "hormozi",
    position: "bottom",
    maxWordsPerGroup: 3,
    words: [],
  }),
  audio: AudioConfigSchema.default({
    voiceover: [],
    sfx: [],
  }),
});

export type TimelineProject = z.infer<typeof TimelineProjectSchema>;
export type TimelineProjectInput = z.input<typeof TimelineProjectSchema>;
