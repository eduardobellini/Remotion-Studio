import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { parseSrt, parseVtt } from "@remotion/captions";
import { generateAllSfx } from "./generate-sfx.mjs";

const ROOT = process.cwd();
const PROJECTS_DIR = path.join(ROOT, "projects");
const PUBLIC_DIR = path.join(ROOT, "public");
const SCHEMAS_DIR = path.join(ROOT, "schemas");
const OUT_DIR = path.join(ROOT, "out");

async function loadProjectSchema() {
  const schemaUrl = pathToFileURL(path.join(ROOT, "src", "schema", "project.ts")).href;
  const mod = await import(schemaUrl);
  return mod.TimelineProjectSchema;
}

function findBundledBinary(baseName) {
  const ext = process.platform === "win32" ? ".exe" : "";
  const remotionDir = path.join(ROOT, "node_modules", "@remotion");
  if (fs.existsSync(remotionDir)) {
    const entries = fs.readdirSync(remotionDir);
    for (const entry of entries) {
      if (entry.startsWith("compositor-")) {
        const candidate = path.join(remotionDir, entry, `${baseName}${ext}`);
        if (fs.existsSync(candidate)) {
          return candidate;
        }
      }
    }
  }
  return `${baseName}${ext}`;
}

function parseFlags(args) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const eqIdx = arg.indexOf("=");
      if (eqIdx !== -1) {
        const key = arg.slice(2, eqIdx);
        flags[key] = arg.slice(eqIdx + 1);
      } else {
        const key = arg.slice(2);
        const next = args[i + 1];
        if (!next || next.startsWith("--")) {
          flags[key] = true;
        } else {
          flags[key] = next;
          i++;
        }
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function resolveInputPath(p) {
  if (path.isAbsolute(p)) return p;
  if (fs.existsSync(path.resolve(ROOT, p))) return path.resolve(ROOT, p);
  if (fs.existsSync(path.resolve(PUBLIC_DIR, p))) return path.resolve(PUBLIC_DIR, p);
  return path.resolve(ROOT, p);
}

function runFfmpeg(args) {
  const bin = findBundledBinary("ffmpeg");
  return spawnSync(bin, args, { encoding: "utf8" });
}

function runFfprobe(args) {
  const bin = findBundledBinary("ffprobe");
  return spawnSync(bin, args, { encoding: "utf8" });
}

function runRemotionCli(args) {
  const cliJs = path.join(ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js");
  return spawnSync(process.execPath, [cliJs, ...args], {
    cwd: ROOT,
    stdio: "inherit",
  });
}

function probeMedia(filePath) {
  const abs = resolveInputPath(filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Media file not found: ${abs}`);
  }
  const res = runFfprobe([
    "-v",
    "error",
    "-print_format",
    "json",
    "-show_format",
    "-show_streams",
    abs,
  ]);
  if (res.status !== 0) {
    throw new Error(`ffprobe failed: ${res.stderr}`);
  }
  const data = JSON.parse(res.stdout);
  const videoStream = (data.streams || []).find((s) => s.codec_type === "video");
  const audioStream = (data.streams || []).find((s) => s.codec_type === "audio");

  let fps = null;
  if (videoStream?.avg_frame_rate && videoStream.avg_frame_rate.includes("/")) {
    const [num, den] = videoStream.avg_frame_rate.split("/").map(Number);
    if (den > 0) fps = Number((num / den).toFixed(3));
  }

  const width = videoStream?.width ?? null;
  const height = videoStream?.height ?? null;
  const durationSec = data.format?.duration ? Number(Number(data.format.duration).toFixed(3)) : null;

  return {
    file: path.relative(ROOT, abs).replace(/\\/g, "/"),
    durationSec,
    width,
    height,
    aspectRatio: width && height ? Number((width / height).toFixed(3)) : null,
    recommendedFormat:
      width && height
        ? height > width
          ? "short-9x16"
          : width === height
            ? "square-1x1"
            : "long-16x9"
        : "short-9x16",
    fps,
    videoCodec: videoStream?.codec_name ?? null,
    audioCodec: audioStream?.codec_name ?? null,
    hasAudio: Boolean(audioStream),
    sizeBytes: Number(data.format?.size ?? 0),
  };
}

function detectSilences(filePath, thresholdDb = "-32dB", minDurationSec = 0.45, padSec = 0.08) {
  const info = probeMedia(filePath);
  const abs = resolveInputPath(filePath);
  const res = runFfmpeg([
    "-i",
    abs,
    "-af",
    `silencedetect=noise=${thresholdDb}:d=${minDurationSec}`,
    "-f",
    "null",
    "-",
  ]);

  const stderr = res.stderr || "";
  const silences = [];
  let currentStart = null;

  for (const line of stderr.split(/\r?\n/)) {
    const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
    if (startMatch) {
      currentStart = Number(startMatch[1]);
    }
    const endMatch = line.match(/silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/);
    if (endMatch) {
      const end = Number(endMatch[1]);
      const duration = Number(endMatch[2]);
      silences.push({
        startSec: Number((currentStart ?? Math.max(0, end - duration)).toFixed(3)),
        endSec: Number(end.toFixed(3)),
        durationSec: Number(duration.toFixed(3)),
      });
      currentStart = null;
    }
  }
  if (currentStart !== null && info.durationSec !== null) {
    silences.push({
      startSec: Number(currentStart.toFixed(3)),
      endSec: info.durationSec,
      durationSec: Number(Math.max(0, info.durationSec - currentStart).toFixed(3)),
    });
  }

  const totalDur = info.durationSec ?? 0;
  const keepSegments = [];
  let cursor = 0;

  for (const s of silences) {
    const segEnd = Math.min(totalDur, s.startSec + padSec);
    if (segEnd - cursor > 0.25) {
      keepSegments.push({
        startSec: Number(cursor.toFixed(3)),
        endSec: Number(segEnd.toFixed(3)),
        durationSec: Number((segEnd - cursor).toFixed(3)),
      });
    }
    cursor = Math.max(cursor, s.endSec - padSec);
  }
  if (totalDur - cursor > 0.25) {
    keepSegments.push({
      startSec: Number(cursor.toFixed(3)),
      endSec: Number(totalDur.toFixed(3)),
      durationSec: Number((totalDur - cursor).toFixed(3)),
    });
  }

  const keptTotal = keepSegments.reduce((acc, s) => acc + s.durationSec, 0);

  return {
    file: info.file,
    originalDurationSec: totalDur,
    keptDurationSec: Number(keptTotal.toFixed(3)),
    removedSec: Number(Math.max(0, totalDur - keptTotal).toFixed(3)),
    silences,
    keepSegments,
  };
}

function buildAutoCutProject(mediaFile, flags) {
  const abs = resolveInputPath(mediaFile);
  const relPublic = path.relative(PUBLIC_DIR, abs).replace(/\\/g, "/");
  if (relPublic.startsWith("..")) {
    throw new Error(
      `For Remotion rendering, place source media inside public/ first (got: ${mediaFile}).`,
    );
  }

  const info = probeMedia(abs);
  const threshold = flags.threshold ?? "-32dB";
  const minSilence = Number(flags["min-duration"] ?? 0.45);
  const analysis = detectSilences(abs, threshold, minSilence);

  const format = flags.format ?? info.recommendedFormat ?? "long-16x9";
  const title = flags.title ?? path.basename(abs, path.extname(abs));
  const speaker = flags.speaker ?? "Host";
  const role = flags.role ?? "Creator";
  const punchIn = flags["no-punch-in"] ? false : true;

  const segments =
    analysis.keepSegments.length > 0
      ? analysis.keepSegments
      : [{ startSec: 0, endSec: info.durationSec ?? 5, durationSec: info.durationSec ?? 5 }];

  const scenes = segments.map((seg, idx) => {
    const isPunchScene = punchIn && idx % 2 === 1;
    const overlays = [];

    if (idx === 0) {
      overlays.push({
        type: "lower-third",
        startSec: 0.4,
        durationSec: Math.min(4.2, Math.max(1.5, seg.durationSec - 0.5)),
        position: "bottom-left",
        animation: "slide-left",
        title: speaker,
        subtitle: role,
      });
    }

    return {
      id: `cut-${String(idx + 1).padStart(3, "0")}`,
      name: `Cut ${idx + 1} (${seg.startSec.toFixed(1)}s–${seg.endSec.toFixed(1)}s)`,
      durationSec: Number(Math.max(0.4, seg.durationSec).toFixed(3)),
      chapterTitle: idx === 0 ? "Intro" : idx === segments.length - 1 ? "Wrap Up" : "Main",
      backgroundMedia: {
        src: relPublic,
        mediaType: "video",
        trimStartSec: seg.startSec,
        playbackRate: 1,
        preservePitch: true,
        volume: 1,
        muted: false,
        loop: false,
        objectFit: "cover",
        focalPoint: { x: 0.5, y: 0.35 },
        scale: isPunchScene ? 1.08 : 1,
        motion: isPunchScene ? "punch-in" : "none",
        motionIntensity: 0.35,
        blurPx: 0,
        dimOverlay: 0.08,
      },
      layout: "full",
      overlays,
    };
  });

  const project = {
    version: "1.0",
    title,
    format,
    fps: Math.round(info.fps || 30),
    look: {
      preset: format === "short-9x16" ? "vibrant-shorts" : "clean-tech",
      vignette: 0.22,
      filmGrain: 0,
      letterbox: false,
      showSafeZones: false,
    },
    chrome: {
      showProgressBar: format === "short-9x16",
      progressBarPosition: "top",
      showChapterBar: format !== "short-9x16" && scenes.length > 2,
      chapterBarPosition: "top",
      showWatermark: false,
      showWaveform: false,
    },
    scenes,
    captions: {
      enabled: true,
      style: format === "short-9x16" ? "hormozi" : "cinema",
      position: "bottom",
      maxWordsPerGroup: format === "short-9x16" ? 3 : 8,
      words: [],
    },
    audio: {
      voiceover: [],
      sfx: [],
    },
  };

  return { project, analysis };
}

function importCaptionsFile(filePath) {
  const abs = resolveInputPath(filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Caption file not found: ${abs}`);
  }
  const ext = path.extname(abs).toLowerCase();
  const raw = fs.readFileSync(abs, "utf8");
  const words = [];

  if (ext === ".json") {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.words)) {
      for (const w of parsed.words) {
        words.push({
          text: String(w.word ?? w.text ?? "").trim(),
          startSec: Number(w.start ?? w.startSec ?? (w.startMs != null ? w.startMs / 1000 : 0)),
          endSec: Number(w.end ?? w.endSec ?? (w.endMs != null ? w.endMs / 1000 : 0.2)),
        });
      }
    } else if (Array.isArray(parsed.segments)) {
      for (const seg of parsed.segments) {
        if (Array.isArray(seg.words) && seg.words.length > 0) {
          for (const w of seg.words) {
            words.push({
              text: String(w.word ?? w.text ?? "").trim(),
              startSec: Number(w.start ?? 0),
              endSec: Number(w.end ?? 0.2),
            });
          }
        } else if (seg.text) {
          const tokens = String(seg.text).trim().split(/\s+/).filter(Boolean);
          const dur = Math.max(0.1, Number(seg.end) - Number(seg.start));
          const step = dur / Math.max(1, tokens.length);
          tokens.forEach((tok, idx) => {
            words.push({
              text: tok,
              startSec: Number((Number(seg.start) + idx * step).toFixed(3)),
              endSec: Number((Number(seg.start) + (idx + 1) * step).toFixed(3)),
            });
          });
        }
      }
    } else if (Array.isArray(parsed)) {
      for (const w of parsed) {
        words.push({
          text: String(w.text ?? w.word ?? "").trim(),
          startSec: Number(w.startSec ?? w.start ?? (w.startMs != null ? w.startMs / 1000 : 0)),
          endSec: Number(w.endSec ?? w.end ?? (w.endMs != null ? w.endMs / 1000 : 0.2)),
        });
      }
    }
  } else if (ext === ".srt" || ext === ".vtt") {
    const parsed = ext === ".srt" ? parseSrt({ input: raw }) : parseVtt({ input: raw });
    for (const cap of parsed.captions) {
      const startSec = cap.startMs / 1000;
      const endSec = cap.endMs / 1000;
      const tokens = cap.text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
      const step = Math.max(0.06, (endSec - startSec) / Math.max(1, tokens.length));
      tokens.forEach((tok, idx) => {
        words.push({
          text: tok,
          startSec: Number((startSec + idx * step).toFixed(3)),
          endSec: Number((startSec + (idx + 1) * step).toFixed(3)),
        });
      });
    }
  } else {
    throw new Error(`Unsupported caption format: ${ext}. Use .srt, .vtt, or Whisper .json`);
  }

  return words.filter((w) => w.text.length > 0);
}

function getPresetTemplate(presetName, projectTitle) {
  const baseShort = {
    version: "1.0",
    title: projectTitle || "New Viral Short",
    format: "short-9x16",
    fps: 30,
    brand: {
      primaryColor: "#6366F1",
      secondaryColor: "#EC4899",
      accentColor: "#FACC15",
      backgroundColor: "#09090B",
      surfaceColor: "#18181B",
      textColor: "#FAFAFA",
      mutedTextColor: "#A1A1AA",
      channelHandle: "@yourhandle",
    },
    look: {
      preset: "vibrant-shorts",
      vignette: 0.28,
      filmGrain: 0.12,
      letterbox: false,
      showSafeZones: false,
    },
    chrome: {
      showProgressBar: true,
      progressBarPosition: "top",
      showChapterBar: false,
      showWatermark: true,
      watermarkPosition: "top-right",
      showWaveform: presetName === "short-podcast",
      waveformPosition: "bottom",
    },
    scenes: [
      {
        id: "hook",
        name: "01 - Hook (0-3s)",
        durationSec: 3.2,
        proceduralBackground: { preset: "dark-grid", speed: 1.2 },
        overlays: [
          {
            type: "hook",
            startSec: 0,
            position: "center",
            animation: "pop",
            eyebrow: "STOP SCROLLING",
            title: "Your Viral Hook Goes Here",
            highlightWord: "Viral Hook",
            subtitle: "Make the first 3 seconds impossible to skip",
            sfx: "boom",
          },
        ],
      },
      {
        id: "body",
        name: "02 - Core Value",
        durationSec: 4.5,
        transition: { type: "slide-left", durationSec: 0.35, sfx: "whoosh", sfxVolume: 0.55 },
        proceduralBackground: { preset: "mesh-gradient", speed: 1 },
        overlays: [
          {
            type: "checklist",
            startSec: 0.15,
            position: "center",
            animation: "slide-up",
            title: "3 Key Takeaways",
            items: ["Lead with visual tension", "Change visuals every 2-4s", "End with a clear CTA"],
            sfx: "pop",
          },
        ],
      },
      {
        id: "cta",
        name: "03 - CTA",
        durationSec: 3.0,
        transition: { type: "zoom-in", durationSec: 0.35, sfx: "chime", sfxVolume: 0.5 },
        proceduralBackground: { preset: "aurora", speed: 1.1 },
        overlays: [
          {
            type: "cta",
            startSec: 0.1,
            position: "center",
            animation: "pop",
            title: "Follow For Part 2",
            buttonText: "Follow & Save",
          },
        ],
      },
    ],
    captions: {
      enabled: true,
      style: presetName === "short-podcast" ? "mrbeast" : "hormozi",
      position: "bottom",
      maxWordsPerGroup: 3,
      words: [
        { text: "Hook", startSec: 0.1, endSec: 0.5, emphasis: true },
        { text: "viewers", startSec: 0.5, endSec: 0.95 },
        { text: "fast.", startSec: 0.95, endSec: 1.5, emphasis: true },
      ],
    },
    audio: { voiceover: [], sfx: [] },
  };

  if (presetName === "long-youtube" || presetName === "long-tutorial") {
    return {
      version: "1.0",
      title: projectTitle || "New YouTube Long-Form Video",
      format: "long-16x9",
      fps: 30,
      brand: {
        primaryColor: "#3B82F6",
        secondaryColor: "#8B5CF6",
        accentColor: "#38BDF8",
        backgroundColor: "#06080F",
        surfaceColor: "#111827",
        textColor: "#F8FAFC",
        mutedTextColor: "#94A3B8",
        channelName: "Your Channel",
        channelHandle: "@yourchannel",
      },
      look: {
        preset: "clean-tech",
        vignette: 0.3,
        filmGrain: 0.08,
        letterbox: false,
        showSafeZones: false,
      },
      chrome: {
        showProgressBar: false,
        showChapterBar: true,
        chapterBarPosition: "top",
        showWatermark: true,
        watermarkPosition: "bottom-right",
        showWaveform: false,
      },
      scenes: [
        {
          id: "intro",
          name: "01 - Cold Open & Title",
          chapterTitle: "Intro",
          durationSec: 4.5,
          proceduralBackground: { preset: "spotlight", speed: 0.8 },
          overlays: [
            {
              type: "title-card",
              startSec: 0.1,
              position: "center",
              animation: "scale",
              eyebrow: "DEEP DIVE",
              title: projectTitle || "Your Long-Form Video Title",
              subtitle: "Replace with your A-roll, B-roll, and voiceover",
              sfx: "riser",
            },
          ],
        },
        {
          id: "chapter-1",
          name: "02 - Speaker & Context",
          chapterTitle: "Context",
          durationSec: 5.5,
          transition: { type: "fade", durationSec: 0.45, sfx: "whoosh-soft", sfxVolume: 0.45 },
          proceduralBackground: { preset: "dark-grid", speed: 0.7 },
          overlays: [
            {
              type: "lower-third",
              startSec: 0.5,
              durationSec: 4.2,
              position: "bottom-left",
              animation: "slide-left",
              eyebrow: "HOST",
              title: "Speaker Name",
              subtitle: "Role or Channel Tagline",
            },
            ...(presetName === "long-tutorial"
              ? [
                  {
                    type: "code-block",
                    startSec: 0.4,
                    position: "center",
                    animation: "slide-up",
                    title: "example.ts",
                    language: "typescript",
                    highlightLines: [2],
                    code: `export function renderProVideo() {\n  return "Studio Ready";\n}`,
                  },
                ]
              : [
                  {
                    type: "callout",
                    startSec: 0.6,
                    position: "top-right",
                    animation: "slide-left",
                    eyebrow: "KEY POINT",
                    title: "Keep pacing dynamic",
                    body: "Add B-roll or graphic callouts every 8–15 seconds to hold retention.",
                  },
                ]),
          ],
        },
        {
          id: "outro",
          name: "03 - Outro CTA",
          chapterTitle: "Next Steps",
          durationSec: 4.5,
          transition: { type: "fade", durationSec: 0.45, sfx: "chime", sfxVolume: 0.5 },
          proceduralBackground: { preset: "aurora", speed: 0.85 },
          overlays: [
            {
              type: "cta",
              startSec: 0.2,
              position: "center",
              animation: "pop",
              title: "Watch the Next Episode",
              buttonText: "Subscribe",
            },
          ],
        },
      ],
      captions: {
        enabled: true,
        style: "cinema",
        position: "bottom",
        maxWordsPerGroup: 9,
        words: [],
      },
      audio: { voiceover: [], sfx: [] },
    };
  }

  if (presetName === "square-promo") {
    return { ...baseShort, format: "square-1x1", title: projectTitle || "New Square Promo" };
  }

  return baseShort;
}

function computeTotalDurationSec(project) {
  let cursor = 0;
  for (let i = 0; i < project.scenes.length; i++) {
    const scene = project.scenes[i];
    let overlap = 0;
    if (i > 0 && scene.transition && scene.transition.type !== "cut") {
      const prevDur = project.scenes[i - 1].durationSec;
      overlap = Math.min(
        scene.transition.durationSec ?? 0.35,
        Math.min(prevDur, scene.durationSec) * 0.45,
      );
    }
    cursor = Math.max(0, cursor - overlap) + scene.durationSec;
  }
  return Number(cursor.toFixed(3));
}

async function validateProjectFile(filePath) {
  const abs = resolveInputPath(filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Project file not found: ${abs}`);
  }
  const raw = JSON.parse(fs.readFileSync(abs, "utf8"));
  const schema = await loadProjectSchema();
  const result = schema.safeParse(raw);

  if (!result.success) {
    return {
      ok: false,
      file: path.relative(ROOT, abs).replace(/\\/g, "/"),
      errors: result.error.issues.map((iss) => ({
        path: iss.path.join("."),
        message: iss.message,
      })),
      warnings: [],
    };
  }

  const project = result.data;
  const warnings = [];
  const missingFiles = [];

  const checkLocalAsset = (src, label) => {
    if (!src || src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) {
      return;
    }
    const clean = src.replace(/^\/+/, "").replace(/^public\//, "");
    const full = path.join(PUBLIC_DIR, clean);
    if (!fs.existsSync(full)) {
      missingFiles.push({ label, expectedPath: `public/${clean}` });
    }
  };

  const sfxPresetNames = new Set([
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

  project.scenes.forEach((s, idx) => {
    if (s.backgroundMedia) {
      checkLocalAsset(s.backgroundMedia.src, `scenes[${idx}].backgroundMedia.src`);
    }
    if (s.bRoll) {
      checkLocalAsset(s.bRoll.src, `scenes[${idx}].bRoll.src`);
    }
    s.overlays.forEach((o, oi) => {
      if (o.imageSrc) {
        checkLocalAsset(o.imageSrc, `scenes[${idx}].overlays[${oi}].imageSrc`);
      }
    });
    if (project.format === "short-9x16" && s.durationSec > 10) {
      warnings.push(
        `Scene "${s.id}" is ${s.durationSec}s long in a 9:16 Short. Consider pattern interrupts or cuts every 2–5s for higher retention.`,
      );
    }
  });

  project.audio.voiceover.forEach((v, idx) =>
    checkLocalAsset(v.src, `audio.voiceover[${idx}].src`),
  );
  if (project.audio.music) {
    checkLocalAsset(project.audio.music.src, "audio.music.src");
  }
  project.audio.sfx.forEach((s, idx) => {
    if (sfxPresetNames.has(s.src)) {
      checkLocalAsset(`sfx/${s.src}.wav`, `audio.sfx[${idx}].src`);
    } else {
      checkLocalAsset(s.src, `audio.sfx[${idx}].src`);
    }
  });

  const totalDurationSec = computeTotalDurationSec(project);
  const totalFrames = Math.round(totalDurationSec * project.fps);

  if (project.captions.words.length > 0) {
    const lastWord = project.captions.words[project.captions.words.length - 1];
    if (lastWord.endSec > totalDurationSec + 0.5) {
      warnings.push(
        `Last caption word ends at ${lastWord.endSec}s, beyond video duration (${totalDurationSec}s).`,
      );
    }
  }

  return {
    ok: missingFiles.length === 0,
    file: path.relative(ROOT, abs).replace(/\\/g, "/"),
    title: project.title,
    format: project.format,
    fps: project.fps,
    sceneCount: project.scenes.length,
    totalDurationSec,
    totalFrames,
    missingFiles,
    warnings,
  };
}

function compositionIdForFormat(format) {
  if (format === "long-16x9" || format === "long-4k") return "Studio-Long-16x9";
  if (format === "square-1x1") return "Studio-Square-1x1";
  return "Studio-Short-9x16";
}

function printHelp() {
  console.log(`
Remotion AI Studio CLI — Professional Short & Long-Form Video Pipeline

Usage:
  npm run studio -- <command> [args] [flags]

Commands:
  schema                                Export JSON Schema to schemas/project.schema.json
  generate-sfx                          Generate built-in procedural WAV SFX in public/sfx/
  list-projects                         List all projects in projects/*.json
  create <preset> <name> [--title "..."]
      Presets: short-viral | short-podcast | long-youtube | long-tutorial | square-promo
  validate <project.json>               Validate schema, assets, and pacing warnings
  probe <mediaFile>                     Inspect video/audio/image metadata via ffprobe
  detect-silences <mediaFile> [--threshold -32dB] [--min-duration 0.45]
                                        Detect dead air & output jump-cut keepSegments JSON
  auto-cut <public/video.mp4> [--name=my-edit] [--format=long-16x9|short-9x16] [--speaker="Host"]
                                        Auto-cut silences & generate a complete edited timeline JSON
  clip <public/video.mp4> --start=10 --end=35 [--name=clip-1] [--format=short-9x16]
                                        Extract a highlight clip reframed for Shorts/Reels or 16:9
  import-captions <file.srt|vtt|json> [--into=projects/foo.json]
                                        Convert SRT/VTT/Whisper JSON to word-level CaptionWord[]
  preview <project.json> [--count 4] [--frames 15,90,180] [--safe-zones]
                                        Render keyframe PNGs to out/previews/<name>/ for visual QA
  render <project.json> [--out out/video.mp4] [--quality draft|medium|high]
                                        Render final MP4 video
  agent-cursor --agent=director|motion|captions|audio|colorist --target=canvas|track:scenes|track:overlays|track:captions|track:audio|scene:<id> --action="Texto" [--project=<nome>] [--frame=N] [--click]
                                        Send a live multiplayer cursor event to the Live Editor (localhost:3005)
  agent-play [--project=<nome>] [--frame=0]
                                        Move Director cursor to Play and start playback in the Live Editor
`);
}

async function main() {
  const [, , command, ...rest] = process.argv;
  const { positional, flags } = parseFlags(rest);

  if (!command || command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  if (command === "generate-sfx") {
    const files = generateAllSfx();
    console.log(JSON.stringify({ ok: true, generated: files }, null, 2));
    return;
  }

  if (command === "schema") {
    const schema = await loadProjectSchema();
    const jsonSchema = z.toJSONSchema(schema);
    fs.mkdirSync(SCHEMAS_DIR, { recursive: true });
    const outPath = path.join(SCHEMAS_DIR, "project.schema.json");
    fs.writeFileSync(outPath, JSON.stringify(jsonSchema, null, 2) + "\n");
    console.log(
      JSON.stringify(
        { ok: true, schemaPath: path.relative(ROOT, outPath).replace(/\\/g, "/") },
        null,
        2,
      ),
    );
    return;
  }

  if (command === "list-projects") {
    fs.mkdirSync(PROJECTS_DIR, { recursive: true });
    const files = fs
      .readdirSync(PROJECTS_DIR)
      .filter((f) => f.endsWith(".json"))
      .map((f) => {
        const full = path.join(PROJECTS_DIR, f);
        try {
          const data = JSON.parse(fs.readFileSync(full, "utf8"));
          return {
            file: `projects/${f}`,
            title: data.title,
            format: data.format,
            fps: data.fps ?? 30,
            scenes: Array.isArray(data.scenes) ? data.scenes.length : 0,
            durationSec: Array.isArray(data.scenes) ? computeTotalDurationSec(data) : 0,
          };
        } catch {
          return { file: `projects/${f}`, error: "Invalid JSON" };
        }
      });
    console.log(JSON.stringify({ ok: true, projects: files }, null, 2));
    return;
  }

  if (command === "create") {
    const [preset = "short-viral", rawName = "my-video"] = positional;
    const safeName = rawName.replace(/\.json$/i, "").replace(/[^a-zA-Z0-9_-]/g, "-");
    fs.mkdirSync(PROJECTS_DIR, { recursive: true });
    const outPath = path.join(PROJECTS_DIR, `${safeName}.json`);
    const project = getPresetTemplate(preset, flags.title);
    fs.writeFileSync(outPath, JSON.stringify(project, null, 2) + "\n");
    const validation = await validateProjectFile(outPath);
    console.log(JSON.stringify({ ok: true, created: `projects/${safeName}.json`, validation }, null, 2));
    return;
  }

  if (command === "validate") {
    const [file] = positional;
    if (!file) throw new Error("Provide a project JSON file path.");
    const report = await validateProjectFile(file);
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exitCode = 1;
    return;
  }

  if (command === "probe") {
    const [file] = positional;
    if (!file) throw new Error("Provide a media file path.");
    console.log(JSON.stringify({ ok: true, ...probeMedia(file) }, null, 2));
    return;
  }

  if (command === "detect-silences") {
    const [file] = positional;
    if (!file) throw new Error("Provide a media file path.");
    const threshold = flags.threshold ?? "-32dB";
    const minDur = Number(flags["min-duration"] ?? 0.45);
    const pad = Number(flags.pad ?? 0.08);
    console.log(
      JSON.stringify({ ok: true, ...detectSilences(file, threshold, minDur, pad) }, null, 2),
    );
    return;
  }

  if (command === "auto-cut") {
    const [file] = positional;
    if (!file) throw new Error("Provide a source video file inside public/.");
    const { project, analysis } = buildAutoCutProject(file, flags);
    const baseName = (
      flags.name ?? `${path.basename(file, path.extname(file))}-autocut`
    ).replace(/[^a-zA-Z0-9_-]/g, "-");
    fs.mkdirSync(PROJECTS_DIR, { recursive: true });
    const outPath = path.join(PROJECTS_DIR, `${baseName}.json`);
    fs.writeFileSync(outPath, JSON.stringify(project, null, 2) + "\n");
    console.log(
      JSON.stringify(
        {
          ok: true,
          projectFile: `projects/${baseName}.json`,
          originalDurationSec: analysis.originalDurationSec,
          editedDurationSec: analysis.keptDurationSec,
          removedSilenceSec: analysis.removedSec,
          sceneCount: project.scenes.length,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (command === "clip") {
    const [file] = positional;
    if (!file) throw new Error("Provide a source video file inside public/.");
    const abs = resolveInputPath(file);
    const relPublic = path.relative(PUBLIC_DIR, abs).replace(/\\/g, "/");
    if (relPublic.startsWith("..")) {
      throw new Error(`Place source video inside public/ first (got: ${file}).`);
    }
    const info = probeMedia(abs);
    const startSec = Math.max(0, Number(flags.start ?? 0));
    const endSec = Math.min(info.durationSec ?? startSec + 15, Number(flags.end ?? startSec + 15));
    const durationSec = Math.max(0.5, Number((endSec - startSec).toFixed(3)));
    const format = flags.format ?? "short-9x16";
    const focalX = Number(flags["focal-x"] ?? 0.5);
    const focalY = Number(flags["focal-y"] ?? 0.32);
    const baseName = (
      flags.name ?? `${path.basename(file, path.extname(file))}-clip-${Math.round(startSec)}s`
    ).replace(/[^a-zA-Z0-9_-]/g, "-");

    const project = {
      version: "1.0",
      title: flags.title ?? `Highlight Clip (${startSec}s–${endSec}s)`,
      format,
      fps: Math.round(info.fps || 30),
      look: {
        preset: format === "short-9x16" ? "vibrant-shorts" : "cinematic",
        vignette: 0.25,
        filmGrain: 0.08,
        letterbox: false,
        showSafeZones: false,
      },
      chrome: {
        showProgressBar: format === "short-9x16",
        progressBarPosition: "top",
        showChapterBar: false,
        showWatermark: false,
        showWaveform: false,
      },
      scenes: [
        {
          id: "highlight-01",
          name: `Highlight (${startSec}s–${endSec}s)`,
          durationSec,
          backgroundMedia: {
            src: relPublic,
            mediaType: "video",
            trimStartSec: startSec,
            playbackRate: 1,
            preservePitch: true,
            volume: 1,
            muted: false,
            loop: false,
            objectFit: "cover",
            focalPoint: { x: focalX, y: focalY },
            scale: 1,
            motion: "punch-in",
            motionIntensity: 0.3,
            blurPx: 0,
            dimOverlay: 0.12,
          },
          layout: "full",
          overlays: flags.hook
            ? [
                {
                  type: "hook",
                  startSec: 0,
                  durationSec: Math.min(3, durationSec),
                  position: "top",
                  animation: "pop",
                  variant: "glass",
                  title: flags.hook,
                  sfx: "pop",
                },
              ]
            : [],
        },
      ],
      captions: {
        enabled: true,
        style: format === "short-9x16" ? "hormozi" : "cinema",
        position: "bottom",
        maxWordsPerGroup: format === "short-9x16" ? 3 : 8,
        words: [],
      },
      audio: { voiceover: [], sfx: [] },
    };

    fs.mkdirSync(PROJECTS_DIR, { recursive: true });
    const outPath = path.join(PROJECTS_DIR, `${baseName}.json`);
    fs.writeFileSync(outPath, JSON.stringify(project, null, 2) + "\n");
    const validation = await validateProjectFile(outPath);
    console.log(
      JSON.stringify(
        {
          ok: true,
          projectFile: `projects/${baseName}.json`,
          startSec,
          endSec,
          durationSec,
          validation,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (command === "import-captions") {
    const [file] = positional;
    if (!file) throw new Error("Provide an .srt, .vtt, or Whisper .json file.");
    const words = importCaptionsFile(file);
    if (flags.into) {
      const projPath = resolveInputPath(flags.into);
      const proj = JSON.parse(fs.readFileSync(projPath, "utf8"));
      proj.captions = {
        ...(proj.captions || {}),
        enabled: true,
        words,
      };
      fs.writeFileSync(projPath, JSON.stringify(proj, null, 2) + "\n");
      console.log(
        JSON.stringify(
          {
            ok: true,
            wordCount: words.length,
            updatedProject: path.relative(ROOT, projPath).replace(/\\/g, "/"),
          },
          null,
          2,
        ),
      );
    } else {
      console.log(JSON.stringify({ ok: true, wordCount: words.length, words }, null, 2));
    }
    return;
  }

  if (command === "preview") {
    const [file] = positional;
    if (!file) throw new Error("Provide a project JSON file path.");
    const report = await validateProjectFile(file);
    if (!report.ok) {
      console.error(JSON.stringify(report, null, 2));
      process.exitCode = 1;
      return;
    }

    const abs = resolveInputPath(file);
    const proj = JSON.parse(fs.readFileSync(abs, "utf8"));
    let propsFile = abs;
    let tempPropsPath = null;

    if (flags["safe-zones"]) {
      proj.look = { ...(proj.look || {}), showSafeZones: true };
      fs.mkdirSync(path.join(OUT_DIR, "tmp"), { recursive: true });
      tempPropsPath = path.join(OUT_DIR, "tmp", `preview-safe-${Date.now()}.json`);
      fs.writeFileSync(tempPropsPath, JSON.stringify(proj, null, 2));
      propsFile = tempPropsPath;
    }

    const compId = compositionIdForFormat(report.format);
    const baseName = path.basename(abs, ".json");
    const previewDir = path.join(OUT_DIR, "previews", baseName);
    fs.mkdirSync(previewDir, { recursive: true });

    let frameList;
    if (flags.frames) {
      frameList = String(flags.frames)
        .split(",")
        .map((n) => Math.max(0, Math.min(report.totalFrames - 1, Number(n.trim()))))
        .filter((n) => !Number.isNaN(n));
    } else {
      const count = Math.max(1, Number(flags.count ?? 4));
      frameList = Array.from({ length: count }, (_, i) => {
        const frac = (i + 0.5) / count;
        return Math.min(report.totalFrames - 1, Math.floor(frac * report.totalFrames));
      });
    }

    const outputs = [];
    try {
      for (const f of frameList) {
        const outImg = path.join(previewDir, `frame-${String(f).padStart(5, "0")}.png`);
        const res = runRemotionCli([
          "still",
          compId,
          outImg,
          `--props=${propsFile}`,
          `--frame=${f}`,
        ]);
        if (res.status !== 0) {
          throw new Error(`remotion still failed on frame ${f}`);
        }
        outputs.push(path.relative(ROOT, outImg).replace(/\\/g, "/"));
      }
    } finally {
      if (tempPropsPath && fs.existsSync(tempPropsPath)) {
        fs.unlinkSync(tempPropsPath);
      }
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          compositionId: compId,
          safeZones: Boolean(flags["safe-zones"]),
          frames: frameList,
          files: outputs,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (command === "render") {
    const [file] = positional;
    if (!file) throw new Error("Provide a project JSON file path.");
    const report = await validateProjectFile(file);
    if (!report.ok) {
      console.error(JSON.stringify(report, null, 2));
      process.exitCode = 1;
      return;
    }

    const abs = resolveInputPath(file);
    const compId = compositionIdForFormat(report.format);
    const baseName = path.basename(abs, ".json");
    const quality = flags.quality ?? "high";
    const outPath = flags.out
      ? path.resolve(ROOT, flags.out)
      : path.join(OUT_DIR, `${baseName}.mp4`);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });

    const cliArgs = [
      "render",
      compId,
      outPath,
      `--props=${abs}`,
      "--codec=h264",
    ];

    if (quality === "draft") {
      cliArgs.push("--crf=28", "--scale=0.5", "--jpeg-quality=70");
    } else if (quality === "medium") {
      cliArgs.push("--crf=22", "--jpeg-quality=85");
    } else {
      cliArgs.push("--crf=18", "--jpeg-quality=92");
    }

    if (flags.concurrency) {
      cliArgs.push(`--concurrency=${flags.concurrency}`);
    } else {
      const rawJson = fs.readFileSync(abs, "utf8");
      if (/"(elevator-3d|floor50-3d|roblox-steps-3d|roblox-lurker-3d|roblox-lurker-v2-3d|roblox-lurker-v3-3d|clock-town-3d|comeback-3d|million-3d|firefly-3d|monster-3d|locker-3d|bus-3d|marmita-3d|letter-3d|space-3d)"/.test(rawJson)) {
        cliArgs.push("--concurrency=3");
      }
    }
    if (flags.gl) {
      cliArgs.push(`--gl=${flags.gl}`);
    }

    const res = runRemotionCli(cliArgs);
    if (res.status !== 0) {
      process.exitCode = res.status || 1;
      return;
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          output: path.relative(ROOT, outPath).replace(/\\/g, "/"),
          compositionId: compId,
          quality,
          durationSec: report.totalDurationSec,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (command === "agent-cursor" || command === "agent-play") {
    const port = Number(process.env.EDITOR_PORT || flags.port || 3005);
    const endpoint = `http://localhost:${port}/api/agent/event`;
    const payload =
      command === "agent-play"
        ? {
            command: "play",
            agentId: flags.agent || "director",
            projectName: flags.project ? String(flags.project).replace(/\.json$/i, "") : undefined,
            frame: flags.frame != null ? Number(flags.frame) : 0,
            action: flags.action || "Edição concluída! Dando Play no preview ▶",
            target: "play-btn",
            clicking: true,
          }
        : {
            agentId: flags.agent || "director",
            name: flags.name || undefined,
            color: flags.color || undefined,
            target: flags.target || "canvas",
            offsetX: flags.x != null ? Number(flags.x) : 0.5,
            offsetY: flags.y != null ? Number(flags.y) : 0.5,
            action: flags.action || "Editando projeto...",
            clicking: Boolean(flags.click),
            projectName: flags.project ? String(flags.project).replace(/\.json$/i, "") : undefined,
            seekFrame: flags.frame != null ? Number(flags.frame) : undefined,
          };

    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await resp.json();
      console.log(JSON.stringify({ ok: resp.ok, endpoint, payload, response: json }, null, 2));
    } catch {
      console.log(
        JSON.stringify(
          {
            ok: false,
            warning: `Live Editor não está aberto em ${endpoint}. Rode 'npm run editor' para ver os cursores ao vivo.`,
          },
          null,
          2,
        ),
      );
    }
    return;
  }

  throw new Error(`Unknown command: ${command}. Run 'npm run studio -- help' for usage.`);
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }, null, 2));
  process.exitCode = 1;
});
