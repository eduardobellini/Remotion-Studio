import {
  FORMAT_DIMENSIONS,
  type Scene,
  type SceneTransition,
  type TimelineProject,
} from "../schema/project";

export interface ComputedScene {
  scene: Scene;
  index: number;
  startFrame: number;
  durationInFrames: number;
  endFrame: number;
  enterTransition: SceneTransition | null;
  enterTransitionFrames: number;
  exitTransition: SceneTransition | null;
  exitTransitionFrames: number;
}

export interface ComputedChapter {
  title: string;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
}

export interface SpeechWindow {
  startFrame: number;
  endFrame: number;
}

export interface ScheduledSfx {
  id: string;
  src: string;
  startFrame: number;
  volume: number;
  playbackRate: number;
}

export interface ComputedTimeline {
  fps: number;
  width: number;
  height: number;
  isPortrait: boolean;
  scenes: ComputedScene[];
  totalDurationInFrames: number;
  totalDurationSec: number;
  chapters: ComputedChapter[];
  speechWindows: SpeechWindow[];
  sfxEvents: ScheduledSfx[];
}

export function getProjectDimensions(project: TimelineProject): {
  width: number;
  height: number;
} {
  const preset = FORMAT_DIMENSIONS[project.format];
  return {
    width: project.width ?? preset.width,
    height: project.height ?? preset.height,
  };
}

export function getUiScale(width: number, height: number): number {
  const minDim = Math.min(width, height);
  return minDim / 1080;
}

function mergeWindows(
  windows: SpeechWindow[],
  gapFrames: number,
): SpeechWindow[] {
  if (windows.length === 0) {
    return [];
  }
  const sorted = [...windows].sort((a, b) => a.startFrame - b.startFrame);
  const merged: SpeechWindow[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.startFrame <= prev.endFrame + gapFrames) {
      prev.endFrame = Math.max(prev.endFrame, curr.endFrame);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

export function computeTimeline(project: TimelineProject): ComputedTimeline {
  const fps = project.fps;
  const { width, height } = getProjectDimensions(project);
  const isPortrait = height > width;

  const computedScenes: ComputedScene[] = [];
  let cursorFrame = 0;

  const flow = project.flow;

  for (let i = 0; i < project.scenes.length; i++) {
    const scene = project.scenes[i];
    const durationInFrames = Math.max(1, Math.round(scene.durationSec * fps));

    let enterTransition: SceneTransition | null = null;
    if (i > 0) {
      if (scene.transition && scene.transition.type !== "cut") {
        enterTransition = scene.transition;
      } else if (
        flow.enabled &&
        flow.defaultTransition !== "cut" &&
        (!scene.transition || flow.overrideCuts)
      ) {
        enterTransition = {
          type: flow.defaultTransition,
          durationSec: flow.defaultTransitionDurationSec,
          sfx: scene.transition?.sfx ?? "whoosh-soft",
          sfxVolume: scene.transition?.sfxVolume ?? 0.35,
        };
      }
    }

    let overlapFrames = 0;
    if (enterTransition && i > 0) {
      const prev = computedScenes[i - 1];
      const requested = Math.round(enterTransition.durationSec * fps);
      const maxAllowed = Math.floor(
        Math.min(prev.durationInFrames, durationInFrames) * 0.48,
      );
      overlapFrames = Math.max(0, Math.min(requested, maxAllowed));
      prev.exitTransition = enterTransition;
      prev.exitTransitionFrames = overlapFrames;
    }

    const startFrame = Math.max(0, cursorFrame - overlapFrames);
    const endFrame = startFrame + durationInFrames;
    cursorFrame = endFrame;

    computedScenes.push({
      scene,
      index: i,
      startFrame,
      durationInFrames,
      endFrame,
      enterTransition,
      enterTransitionFrames: overlapFrames,
      exitTransition: null,
      exitTransitionFrames: 0,
    });
  }

  const totalDurationInFrames = Math.max(1, cursorFrame);
  const totalDurationSec = totalDurationInFrames / fps;

  // Build chapter spans from consecutive scenes with chapterTitle
  const chapters: ComputedChapter[] = [];
  for (const cs of computedScenes) {
    const title = cs.scene.chapterTitle?.trim();
    if (!title) {
      continue;
    }
    const last = chapters[chapters.length - 1];
    if (last && last.title === title) {
      last.endFrame = cs.endFrame;
      last.durationInFrames = last.endFrame - last.startFrame;
    } else {
      chapters.push({
        title,
        startFrame: cs.startFrame,
        endFrame: cs.endFrame,
        durationInFrames: cs.endFrame - cs.startFrame,
      });
    }
  }

  // Compute speech windows for smart BGM auto-ducking
  const rawSpeech: SpeechWindow[] = [];

  for (const vo of project.audio.voiceover) {
    const startFrame = Math.round(vo.startSec * fps);
    const endFrame = vo.durationSec
      ? startFrame + Math.round(vo.durationSec * fps)
      : totalDurationInFrames;
    rawSpeech.push({ startFrame, endFrame });
  }

  if (project.captions.enabled && project.captions.words.length > 0) {
    for (const word of project.captions.words) {
      rawSpeech.push({
        startFrame: Math.max(0, Math.round(word.startSec * fps)),
        endFrame: Math.max(1, Math.round(word.endSec * fps)),
      });
    }
  }

  for (const cs of computedScenes) {
    const bg = cs.scene.backgroundMedia;
    if (bg && bg.mediaType === "video" && !bg.muted && bg.volume > 0) {
      rawSpeech.push({
        startFrame: cs.startFrame,
        endFrame: cs.endFrame,
      });
    }
  }

  const speechWindows = mergeWindows(rawSpeech, Math.round(0.75 * fps));

  // Collect explicit + auto-triggered SFX events
  const sfxEvents: ScheduledSfx[] = [];

  project.audio.sfx.forEach((evt, idx) => {
    sfxEvents.push({
      id: `sfx-manual-${idx}`,
      src: evt.src,
      startFrame: Math.max(0, Math.round(evt.startSec * fps)),
      volume: evt.volume,
      playbackRate: evt.playbackRate,
    });
  });

  computedScenes.forEach((cs) => {
    if (cs.enterTransition && cs.enterTransition.sfx !== "none") {
      sfxEvents.push({
        id: `sfx-transition-${cs.scene.id}`,
        src: cs.enterTransition.sfx,
        startFrame: cs.startFrame,
        volume: cs.enterTransition.sfxVolume,
        playbackRate: 1,
      });
    }
    cs.scene.overlays.forEach((overlay, oIdx) => {
      if (overlay.sfx && overlay.sfx !== "none") {
        sfxEvents.push({
          id: `sfx-overlay-${cs.scene.id}-${oIdx}`,
          src: overlay.sfx,
          startFrame: cs.startFrame + Math.round(overlay.startSec * fps),
          volume: 0.45,
          playbackRate: 1,
        });
      }
    });
  });

  return {
    fps,
    width,
    height,
    isPortrait,
    scenes: computedScenes,
    totalDurationInFrames,
    totalDurationSec,
    chapters,
    speechWindows,
    sfxEvents,
  };
}
