import React, { useEffect, useMemo, useRef, useState } from "react";
import type { PlayerRef } from "@remotion/player";
import type { TimelineProject } from "../schema/project";
import type { ComputedTimeline } from "../utils/timeline";
import type { AgentCursorState } from "./types";

interface TimelineTracksProps {
  project: TimelineProject;
  timeline: ComputedTimeline;
  currentFrame: number;
  playerRef: React.RefObject<PlayerRef | null>;
  selectedSceneId: string | null;
  activeCursors: AgentCursorState[];
  onSeek: (frame: number) => void;
  onSelectScene: (sceneId: string, startFrame: number) => void;
}

const WaveformStrip: React.FC<{ widthPx: number; color: string; seed: number }> =
  React.memo(({ widthPx, color, seed }) => {
    const barCount = Math.max(10, Math.min(140, Math.floor(widthPx / 6)));
    return (
      <div
        style={{
          position: "absolute",
          inset: "2px 4px",
          display: "flex",
          alignItems: "center",
          gap: 2,
          opacity: 0.42,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        {Array.from({ length: barCount }, (_, i) => {
          const h =
            22 +
            Math.abs(Math.sin(i * 0.65 + seed) * 45) +
            Math.abs(Math.cos(i * 1.4 - seed * 0.7) * 28);
          return (
            <div
              key={i}
              style={{
                flex: 1,
                minWidth: 2,
                height: `${Math.min(95, Math.round(h))}%`,
                borderRadius: 2,
                backgroundColor: color,
              }}
            />
          );
        })}
      </div>
    );
  });

const StaticTrackLanes = React.memo<{
  project: TimelineProject;
  timeline: ComputedTimeline;
  pxPerSec: number;
  timelineWidth: number;
  selectedSceneId: string | null;
  editingTargets: Set<string>;
  captionBlocks: Array<{ text: string; startSec: number; endSec: number }>;
  onSeek: (frame: number) => void;
  onSelectScene: (sceneId: string, startFrame: number) => void;
}>(
  ({
    project,
    timeline,
    pxPerSec,
    timelineWidth,
    selectedSceneId,
    editingTargets,
    captionBlocks,
    onSeek,
    onSelectScene,
  }) => {
    const totalSec = Math.max(1, timeline.totalDurationSec);
    return (
      <>
        {/* Track 1: V1 Scenes / A-Roll */}
        <div className="timeline-track-row" style={{ height: 46 }}>
          <div className="track-label">
            <span style={{ color: "#6366f1" }}>●</span> V1 CENAS
          </div>
          <div
            className="track-lane"
            style={{ width: timelineWidth }}
            data-cursor-target="track:scenes"
          >
            {timeline.scenes.map((cs, idx) => {
              const left = (cs.startFrame / timeline.fps) * pxPerSec;
              const width = Math.max(
                28,
                (cs.durationInFrames / timeline.fps) * pxPerSec - 2,
              );
              const isSelected = selectedSceneId === cs.scene.id;
              const isAiEditing = editingTargets.has(`scene:${cs.scene.id}`);
              const hasMedia = Boolean(cs.scene.backgroundMedia);

              return (
                <div
                  key={cs.scene.id}
                  data-cursor-target={`scene:${cs.scene.id}`}
                  className={`clip-block ${isSelected ? "selected" : ""} ${isAiEditing ? "ai-editing" : ""}`}
                  onClick={() => onSelectScene(cs.scene.id, cs.startFrame)}
                  style={{
                    left,
                    width,
                    background: hasMedia
                      ? "linear-gradient(135deg, rgba(79,70,229,0.72), rgba(124,58,237,0.68))"
                      : "linear-gradient(135deg, rgba(59,130,246,0.6), rgba(99,102,241,0.58))",
                  }}
                >
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {String(idx + 1).padStart(2, "0")} ·{" "}
                    {cs.scene.name || cs.scene.id}
                  </span>
                  <span
                    style={{
                      fontSize: 9.5,
                      opacity: 0.8,
                      fontFamily: "JetBrains Mono, monospace",
                    }}
                  >
                    {cs.scene.durationSec.toFixed(1)}s
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Track 2: Overlays & Motion Graphics */}
        <div className="timeline-track-row" style={{ height: 38 }}>
          <div className="track-label">
            <span style={{ color: "#ec4899" }}>●</span> MOTION
          </div>
          <div
            className="track-lane"
            style={{ width: timelineWidth }}
            data-cursor-target="track:overlays"
          >
            {timeline.scenes.flatMap((cs) =>
              cs.scene.overlays.map((ov, oIdx) => {
                const startSec = cs.startFrame / timeline.fps + ov.startSec;
                const durSec =
                  ov.durationSec ??
                  Math.max(0.5, cs.scene.durationSec - ov.startSec);
                const left = startSec * pxPerSec;
                const width = Math.max(26, durSec * pxPerSec - 2);
                return (
                  <div
                    key={`${cs.scene.id}-ov-${oIdx}`}
                    className="clip-block"
                    onClick={() =>
                      onSeek(Math.round(startSec * timeline.fps))
                    }
                    style={{
                      left,
                      width,
                      background:
                        "linear-gradient(135deg, rgba(219,39,119,0.65), rgba(190,24,93,0.6))",
                    }}
                  >
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {ov.type}: {ov.title || ov.eyebrow || ov.body || "overlay"}
                    </span>
                  </div>
                );
              }),
            )}
          </div>
        </div>

        {/* Track 3: Captions */}
        <div className="timeline-track-row" style={{ height: 36 }}>
          <div className="track-label">
            <span style={{ color: "#f59e0b" }}>●</span> LEGENDAS
          </div>
          <div
            className="track-lane"
            style={{ width: timelineWidth }}
            data-cursor-target="track:captions"
          >
            {captionBlocks.map((g, idx) => {
              const left = g.startSec * pxPerSec;
              const width = Math.max(
                20,
                (g.endSec - g.startSec) * pxPerSec - 2,
              );
              return (
                <div
                  key={`cap-${idx}`}
                  className="clip-block"
                  onClick={() =>
                    onSeek(Math.round(g.startSec * timeline.fps))
                  }
                  style={{
                    left,
                    width,
                    background: "rgba(217, 119, 6, 0.55)",
                    borderColor: "rgba(251, 191, 36, 0.45)",
                    fontSize: 10,
                  }}
                >
                  <span
                    style={{ overflow: "hidden", textOverflow: "ellipsis" }}
                  >
                    {g.text}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Track 4: Audio (Voiceover + Auto-Ducked BGM + Waveforms + SFX) */}
        <div className="timeline-track-row" style={{ height: 48 }}>
          <div className="track-label">
            <span style={{ color: "#10b981" }}>●</span> ÁUDIO / SFX
          </div>
          <div
            className="track-lane"
            style={{ width: timelineWidth }}
            data-cursor-target="track:audio"
          >
            {project.audio.music
              ? (() => {
                  const musicW = Math.max(
                    60,
                    (totalSec - project.audio.music.startSec) * pxPerSec,
                  );
                  return (
                    <div
                      className="clip-block"
                      style={{
                        left: project.audio.music.startSec * pxPerSec,
                        width: musicW,
                        background: "rgba(16, 185, 129, 0.22)",
                        borderColor: "rgba(16, 185, 129, 0.55)",
                        top: 22,
                        bottom: 3,
                        fontSize: 9.5,
                      }}
                    >
                      <WaveformStrip widthPx={musicW} color="#34D399" seed={2.1} />
                      <span style={{ position: "relative", zIndex: 1 }}>
                        ♫ {project.audio.music.src}{" "}
                        {project.audio.music.ducking.enabled ? "(auto-duck)" : ""}
                      </span>
                    </div>
                  );
                })()
              : null}

            {project.audio.voiceover.map((vo, idx) => {
              const dur = vo.durationSec ?? totalSec - vo.startSec;
              const voW = Math.max(30, dur * pxPerSec);
              return (
                <div
                  key={`vo-${idx}`}
                  className="clip-block"
                  onClick={() =>
                    onSeek(Math.round(vo.startSec * timeline.fps))
                  }
                  style={{
                    left: vo.startSec * pxPerSec,
                    width: voW,
                    background: "rgba(5, 150, 105, 0.62)",
                    top: 3,
                    bottom: project.audio.music ? 22 : 4,
                    fontSize: 10,
                  }}
                >
                  <WaveformStrip
                    widthPx={voW}
                    color="#A7F3D0"
                    seed={idx * 1.7 + 0.5}
                  />
                  <span style={{ position: "relative", zIndex: 1 }}>
                    🎙 {vo.src}
                  </span>
                </div>
              );
            })}

            {timeline.sfxEvents.map((sfx) => (
              <div
                key={sfx.id}
                title={`SFX: ${sfx.src} @ ${(sfx.startFrame / timeline.fps).toFixed(2)}s`}
                onClick={() => onSeek(sfx.startFrame)}
                style={{
                  position: "absolute",
                  left: (sfx.startFrame / timeline.fps) * pxPerSec,
                  top: 4,
                  padding: "1px 5px",
                  borderRadius: 4,
                  background: "#06b6d4",
                  color: "#042f2e",
                  fontSize: 9,
                  fontWeight: 900,
                  cursor: "pointer",
                  zIndex: 3,
                }}
              >
                ⚡{sfx.src}
              </div>
            ))}
          </div>
        </div>
      </>
    );
  },
);

export const TimelineTracks: React.FC<TimelineTracksProps> = ({
  project,
  timeline,
  currentFrame,
  playerRef,
  selectedSceneId,
  activeCursors,
  onSeek,
  onSelectScene,
}) => {
  const lanesRef = useRef<HTMLDivElement | null>(null);
  const playheadRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);

  const totalSec = Math.max(1, timeline.totalDurationSec);
  const basePxPerSec = Math.max(24, Math.min(72, 1100 / totalSec));
  const pxPerSec = basePxPerSec * zoom;
  const timelineWidth = Math.max(900, Math.round(totalSec * pxPerSec));

  // Drive playhead directly at 60fps via DOM ref without triggering React re-renders
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      if (playheadRef.current) {
        const px = (e.detail.frame / timeline.fps) * pxPerSec;
        playheadRef.current.style.transform = `translate3d(${px.toFixed(1)}px, 0, 0)`;
      }
    };
    player.addEventListener("frameupdate", onFrame);
    return () => {
      player.removeEventListener("frameupdate", onFrame);
    };
  }, [playerRef, timeline.fps, pxPerSec, project.title, project.format]);

  const editingTargets = useMemo(() => {
    const now = Date.now();
    return new Set(
      activeCursors
        .filter((c) => now - c.updatedAt < 4000)
        .map((c) => c.target),
    );
  }, [activeCursors]);

  const captionBlocks = useMemo(() => {
    const words = project.captions.words || [];
    if (words.length === 0) return [];
    const maxW = Math.max(1, project.captions.maxWordsPerGroup || 3);
    const groups: Array<{ text: string; startSec: number; endSec: number }> = [];
    for (let i = 0; i < words.length; i += maxW) {
      const slice = words.slice(i, i + maxW);
      groups.push({
        text: slice.map((w) => w.text).join(" "),
        startSec: slice[0].startSec,
        endSec: slice[slice.length - 1].endSec,
      });
    }
    return groups;
  }, [project.captions]);

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const sec = relX / pxPerSec;
    const frame = Math.max(
      0,
      Math.min(timeline.totalDurationInFrames - 1, Math.round(sec * timeline.fps)),
    );
    onSeek(frame);
  };

  const playheadLeftPx = (currentFrame / timeline.fps) * pxPerSec;

  const tickStepSec = pxPerSec > 55 ? 1 : totalSec > 45 ? 5 : totalSec > 20 ? 2 : 1;
  const ticks: number[] = [];
  for (let s = 0; s <= Math.ceil(totalSec); s += tickStepSec) {
    ticks.push(s);
  }

  return (
    <div className="timeline-dock">
      <div className="timeline-scroll" ref={lanesRef}>
        <div style={{ minWidth: timelineWidth + 122, position: "relative" }}>
          {/* Timecode Ruler + Zoom Controls */}
          <div
            className="timeline-track-row"
            style={{ height: 30, background: "#12121a" }}
          >
            <div
              className="track-label"
              style={{
                color: "#e4e4e7",
                justifyContent: "space-between",
                padding: "0 8px",
              }}
            >
              <span>ZOOM</span>
              <div style={{ display: "flex", gap: 3 }}>
                <button
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  style={{
                    width: 20,
                    height: 18,
                    borderRadius: 4,
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "#1c1c26",
                    color: "#e4e4e7",
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                >
                  −
                </button>
                <button
                  onClick={() => setZoom(1)}
                  style={{
                    padding: "0 4px",
                    height: 18,
                    borderRadius: 4,
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "#1c1c26",
                    color: "#a1a1aa",
                    fontSize: 9.5,
                    cursor: "pointer",
                  }}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  style={{
                    width: 20,
                    height: 18,
                    borderRadius: 4,
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "#1c1c26",
                    color: "#e4e4e7",
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                >
                  +
                </button>
              </div>
            </div>
            <div
              className="track-lane"
              style={{ width: timelineWidth, cursor: "ew-resize" }}
              onClick={handleRulerClick}
            >
              {ticks.map((s) => (
                <div
                  key={s}
                  style={{
                    position: "absolute",
                    left: s * pxPerSec,
                    top: 0,
                    bottom: 0,
                    borderLeft: "1px solid rgba(255,255,255,0.12)",
                    paddingLeft: 4,
                    fontSize: 10,
                    fontFamily: "JetBrains Mono, monospace",
                    color: "#71717a",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {s}s
                </div>
              ))}
            </div>
          </div>

          <StaticTrackLanes
            project={project}
            timeline={timeline}
            pxPerSec={pxPerSec}
            timelineWidth={timelineWidth}
            selectedSceneId={selectedSceneId}
            editingTargets={editingTargets}
            captionBlocks={captionBlocks}
            onSeek={onSeek}
            onSelectScene={onSelectScene}
          />

          {/* GPU-Accelerated Playhead Needle */}
          <div
            ref={playheadRef}
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 122,
              transform: `translate3d(${playheadLeftPx.toFixed(1)}px, 0, 0)`,
              width: 2,
              background: "#f43f5e",
              boxShadow: "0 0 12px rgba(244, 63, 94, 0.9)",
              pointerEvents: "none",
              willChange: "transform",
              zIndex: 12,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: -5,
                width: 12,
                height: 12,
                background: "#f43f5e",
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
