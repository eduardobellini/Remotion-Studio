import React from "react";
import { Sequence, interpolate } from "remotion";
import { Audio } from "@remotion/media";
import type { TimelineProject } from "../schema/project";
import type { ComputedTimeline, SpeechWindow } from "../utils/timeline";
import { resolveMediaSrc, resolveSfxSrc } from "../utils/media";

interface AudioEngineProps {
  project: TimelineProject;
  timeline: ComputedTimeline;
}

function computeDuckMultiplier(
  globalFrame: number,
  speechWindows: SpeechWindow[],
  attackFrames: number,
  releaseFrames: number,
  duckRatio: number,
): number {
  if (speechWindows.length === 0) {
    return 1;
  }
  let minMult = 1;
  for (const w of speechWindows) {
    if (globalFrame >= w.startFrame && globalFrame <= w.endFrame) {
      return duckRatio;
    }
    // Attack: ramp down just before speech starts
    if (globalFrame >= w.startFrame - attackFrames && globalFrame < w.startFrame) {
      const m = interpolate(
        globalFrame,
        [w.startFrame - attackFrames, w.startFrame],
        [1, duckRatio],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      );
      minMult = Math.min(minMult, m);
    }
    // Release: ramp back up after speech ends
    if (globalFrame > w.endFrame && globalFrame <= w.endFrame + releaseFrames) {
      const m = interpolate(
        globalFrame,
        [w.endFrame, w.endFrame + releaseFrames],
        [duckRatio, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      );
      minMult = Math.min(minMult, m);
    }
  }
  return minMult;
}

export const AudioEngine: React.FC<AudioEngineProps> = ({
  project,
  timeline,
}) => {
  const { fps, totalDurationInFrames, speechWindows, sfxEvents } = timeline;
  const { voiceover, music } = project.audio;

  return (
    <>
      {/* Voiceover Track */}
      {voiceover.map((clip, idx) => {
        const startFrame = Math.max(0, Math.round(clip.startSec * fps));
        const durationInFrames = clip.durationSec
          ? Math.max(1, Math.round(clip.durationSec * fps))
          : Math.max(1, totalDurationInFrames - startFrame);
        const trimBefore = Math.max(0, Math.round(clip.trimStartSec * fps));
        const fadeInFrames = Math.round(clip.fadeInSec * fps);
        const fadeOutFrames = Math.round(clip.fadeOutSec * fps);

        return (
          <Sequence
            key={`vo-${idx}`}
            from={startFrame}
            durationInFrames={durationInFrames}
            premountFor={startFrame > 0 ? Math.round(fps * 1.5) : 0}
            name={`Voiceover ${idx + 1}`}
          >
            <Audio
              src={resolveMediaSrc(clip.src)}
              trimBefore={trimBefore}
              playbackRate={clip.playbackRate}
              volume={(f) => {
                const fadeIn =
                  fadeInFrames > 0
                    ? interpolate(f, [0, fadeInFrames], [0, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })
                    : 1;
                const fadeOut =
                  fadeOutFrames > 0
                    ? interpolate(
                        f,
                        [durationInFrames - fadeOutFrames, durationInFrames],
                        [1, 0],
                        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                      )
                    : 1;
                return clip.volume * fadeIn * fadeOut;
              }}
            />
          </Sequence>
        );
      })}

      {/* Background Music Track with Smart Auto-Ducking */}
      {music ? (() => {
        const startFrame = Math.max(0, Math.round(music.startSec * fps));
        const durationInFrames = Math.max(1, totalDurationInFrames - startFrame);
        const trimBefore = Math.max(0, Math.round(music.trimStartSec * fps));
        const fadeInFrames = Math.round(music.fadeInSec * fps);
        const fadeOutFrames = Math.round(music.fadeOutSec * fps);
        const attackFrames = Math.max(1, Math.round(music.ducking.attackSec * fps));
        const releaseFrames = Math.max(1, Math.round(music.ducking.releaseSec * fps));
        const duckRatio =
          music.volume > 0
            ? Math.min(1, music.ducking.duckToVolume / music.volume)
            : 0;

        return (
          <Sequence
            from={startFrame}
            durationInFrames={durationInFrames}
            premountFor={startFrame > 0 ? Math.round(fps * 1.5) : 0}
            name="Background Music"
          >
            <Audio
              src={resolveMediaSrc(music.src)}
              trimBefore={trimBefore}
              loop={music.loop}
              volume={(localFrame) => {
                const globalFrame = startFrame + localFrame;
                const fadeIn =
                  fadeInFrames > 0
                    ? interpolate(localFrame, [0, fadeInFrames], [0, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })
                    : 1;
                const fadeOut =
                  fadeOutFrames > 0
                    ? interpolate(
                        localFrame,
                        [durationInFrames - fadeOutFrames, durationInFrames],
                        [1, 0],
                        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                      )
                    : 1;
                const duckMult = music.ducking.enabled
                  ? computeDuckMultiplier(
                      globalFrame,
                      speechWindows,
                      attackFrames,
                      releaseFrames,
                      duckRatio,
                    )
                  : 1;

                return music.volume * fadeIn * fadeOut * duckMult;
              }}
            />
          </Sequence>
        );
      })() : null}

      {/* Sound Effects Track (Manual + Auto-Triggered on Transitions/Overlays) */}
      {sfxEvents.map((evt) => {
        const resolved = resolveSfxSrc(evt.src);
        if (!resolved || evt.startFrame >= totalDurationInFrames) {
          return null;
        }
        return (
          <Sequence
            key={evt.id}
            from={evt.startFrame}
            durationInFrames={Math.min(
              Math.round(3 * fps),
              totalDurationInFrames - evt.startFrame,
            )}
            premountFor={evt.startFrame > 0 ? Math.round(fps * 1.5) : 0}
            name={`SFX: ${evt.src}`}
          >
            <Audio
              src={resolved}
              volume={evt.volume}
              playbackRate={evt.playbackRate}
            />
          </Sequence>
        );
      })}
    </>
  );
};
