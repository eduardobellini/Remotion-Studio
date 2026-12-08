import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import {
  TimelineProjectSchema,
  type CaptionStyle,
  type ColorGradePreset,
  type TimelineProject,
  type TransitionType,
} from "../schema/project";
import { TimelineComposition } from "../engine/TimelineComposition";
import { computeTimeline } from "../utils/timeline";
import { AgentCursorsLayer } from "./AgentCursorsLayer";
import { CurveGraph } from "./CurveGraph";
import { TimelineTracks } from "./TimelineTracks";
import type { AgentCursorState, AgentLogEntry, ProjectMeta } from "./types";

function formatTimecode(frame: number, fps: number): string {
  const totalSec = frame / Math.max(1, fps);
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const remFrames = Math.floor(frame % fps);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(remFrames).padStart(2, "0")}`;
}

const MemoizedPlayerStage = React.memo<{
  playerRef: React.RefObject<PlayerRef | null>;
  project: TimelineProject;
  durationInFrames: number;
  fps: number;
  compositionWidth: number;
  compositionHeight: number;
  playbackRate: number;
  boxWidth: number;
  boxHeight: number;
  canvasAiFocused: boolean;
}>(
  ({
    playerRef,
    project,
    durationInFrames,
    fps,
    compositionWidth,
    compositionHeight,
    playbackRate,
    boxWidth,
    boxHeight,
    canvasAiFocused,
  }) => {
    const playerStyle = useMemo(
      () => ({ width: boxWidth, height: boxHeight }),
      [boxWidth, boxHeight],
    );

    return (
      <div
        data-cursor-target="canvas"
        className={`player-frame ${canvasAiFocused ? "ai-focused" : ""}`}
        style={playerStyle}
      >
        <Player
          ref={playerRef}
          component={TimelineComposition}
          inputProps={project}
          durationInFrames={durationInFrames}
          fps={fps}
          compositionWidth={compositionWidth}
          compositionHeight={compositionHeight}
          playbackRate={playbackRate}
          style={playerStyle}
          controls={false}
          loop
        />
      </div>
    );
  },
);

export const EditorApp: React.FC = () => {
  const playerRef = useRef<PlayerRef | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const [connected, setConnected] = useState(false);
  const [projects, setProjects] = useState<ProjectMeta[]>([]);
  const [activeName, setActiveName] = useState<string | null>(null);
  const [project, setProject] = useState<TimelineProject | null>(null);
  const [cursorsMap, setCursorsMap] = useState<Record<string, AgentCursorState>>(
    {},
  );
  const [logs, setLogs] = useState<AgentLogEntry[]>([]);

  const [currentFrame, setCurrentFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [followAi, setFollowAi] = useState(true);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState({ width: 720, height: 480 });
  const [rendering, setRendering] = useState(false);
  const [rightTab, setRightTab] = useState<"inspector" | "json">("inspector");
  const [changedJsonLines, setChangedJsonLines] = useState<Set<number>>(
    () => new Set(),
  );
  const prevJsonLinesRef = useRef<string[]>([]);

  const followAiRef = useRef(followAi);
  followAiRef.current = followAi;
  const activeNameRef = useRef(activeName);
  activeNameRef.current = activeName;

  const parseSafe = useCallback((raw: unknown): TimelineProject | null => {
    const res = TimelineProjectSchema.safeParse(raw);
    return res.success ? res.data : null;
  }, []);

  const loadProjectByName = useCallback(
    async (name: string) => {
      try {
        const res = await fetch(`/api/projects/${encodeURIComponent(name)}`);
        const data = await res.json();
        if (data.ok && data.project) {
          const parsed = parseSafe(data.project);
          if (parsed) {
            setActiveName(name);
            setProject(parsed);
            setSelectedSceneId(parsed.scenes[0]?.id ?? null);
            setCurrentFrame(0);
            playerRef.current?.seekTo(0);
          }
        }
      } catch {
        // ignore transient network errors
      }
    },
    [parseSafe],
  );

  // SSE Live Sync with Editor Server
  useEffect(() => {
    const es = new EventSource("/api/events");

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);

    es.addEventListener("init", (ev) => {
      const data = JSON.parse((ev as MessageEvent).data);
      setConnected(true);
      setProjects(data.projects || []);
      if (data.activeProjectName && data.activeProject) {
        const parsed = parseSafe(data.activeProject);
        if (parsed) {
          setActiveName(data.activeProjectName);
          setProject(parsed);
          setSelectedSceneId(parsed.scenes[0]?.id ?? null);
        }
      }
      if (Array.isArray(data.cursors)) {
        const nextMap: Record<string, AgentCursorState> = {};
        for (const c of data.cursors) nextMap[c.agentId] = c;
        setCursorsMap(nextMap);
      }
      if (Array.isArray(data.logs)) {
        setLogs(data.logs);
      }
    });

    es.addEventListener("projects-list", (ev) => {
      const list = JSON.parse((ev as MessageEvent).data);
      setProjects(list);
    });

    es.addEventListener("project-updated", (ev) => {
      const payload = JSON.parse((ev as MessageEvent).data);
      const parsed = parseSafe(payload.project);
      if (!parsed) return;

      const isCurrent = payload.name === activeNameRef.current;
      if (isCurrent || (followAiRef.current && payload.changedBy === "ai")) {
        setActiveName(payload.name);
        setProject(parsed);
      }
    });

    es.addEventListener("agent-cursor", (ev) => {
      const cursor = JSON.parse((ev as MessageEvent).data) as AgentCursorState;
      setCursorsMap((prev) => ({ ...prev, [cursor.agentId]: cursor }));

      if (
        followAiRef.current &&
        cursor.projectName &&
        cursor.projectName !== activeNameRef.current
      ) {
        void loadProjectByName(cursor.projectName);
      }
      if (followAiRef.current && typeof cursor.seekFrame === "number") {
        playerRef.current?.seekTo(cursor.seekFrame);
        setCurrentFrame(cursor.seekFrame);
      }
    });

    es.addEventListener("agent-log", (ev) => {
      const entry = JSON.parse((ev as MessageEvent).data) as AgentLogEntry;
      setLogs((prev) => [entry, ...prev].slice(0, 80));
      if (entry.message.includes("Render concluído") || entry.message.includes("Erro no render")) {
        setRendering(false);
      }
    });

    es.addEventListener("player-command", (ev) => {
      const cmd = JSON.parse((ev as MessageEvent).data);
      if (
        followAiRef.current &&
        cmd.projectName &&
        cmd.projectName !== activeNameRef.current
      ) {
        void loadProjectByName(cmd.projectName);
      }
      if (typeof cmd.frame === "number") {
        playerRef.current?.seekTo(cmd.frame);
        setCurrentFrame(cmd.frame);
      }
      if (cmd.command === "play") {
        playerRef.current?.play();
      } else if (cmd.command === "pause") {
        playerRef.current?.pause();
      }
    });

    return () => {
      es.close();
    };
  }, [loadProjectByName, parseSafe]);

  // Measure center viewport for crisp aspect-ratio scaling
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        setViewportSize({
          width: Math.max(200, rect.width - 36),
          height: Math.max(200, rect.height - 36),
        });
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const timeline = useMemo(
    () => (project ? computeTimeline(project) : null),
    [project],
  );

  // Sync Player frame & play state (throttle React UI ticks to ~10fps during playback
  // so the Player runs at locked 60fps with near-zero main-thread React overhead!)
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    let lastSyncMs = 0;
    const onFrame = (e: { detail: { frame: number } }) => {
      const now = performance.now();
      if (!player.isPlaying() || now - lastSyncMs >= 95) {
        lastSyncMs = now;
        setCurrentFrame(e.detail.frame);
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => {
      setPlaying(false);
      setCurrentFrame(player.getCurrentFrame());
    };
    const onEnded = () => setPlaying(false);

    player.addEventListener("frameupdate", onFrame);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    player.addEventListener("ended", onEnded);

    return () => {
      player.removeEventListener("frameupdate", onFrame);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
      player.removeEventListener("ended", onEnded);
    };
  }, [activeName, project?.format, project?.fps]);

  // Spacebar / Arrow keys shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        playerRef.current?.toggle();
      } else if (e.code === "ArrowRight" && timeline) {
        e.preventDefault();
        const next = Math.min(
          timeline.totalDurationInFrames - 1,
          currentFrame + (e.shiftKey ? 15 : 1),
        );
        playerRef.current?.seekTo(next);
        setCurrentFrame(next);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        const next = Math.max(0, currentFrame - (e.shiftKey ? 15 : 1));
        playerRef.current?.seekTo(next);
        setCurrentFrame(next);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentFrame, timeline]);

  const handleSeek = useCallback((frame: number) => {
    playerRef.current?.seekTo(frame);
    setCurrentFrame(frame);
  }, []);

  const handleSelectScene = useCallback((sceneId: string, startFrame: number) => {
    setSelectedSceneId(sceneId);
    playerRef.current?.seekTo(startFrame);
    setCurrentFrame(startFrame);
  }, []);

  const persistProjectUpdate = useCallback(
    async (nextProject: TimelineProject) => {
      setProject(nextProject);
      if (!activeName) return;
      try {
        await fetch(`/api/projects/${encodeURIComponent(activeName)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextProject),
        });
      } catch {
        // ignore
      }
    },
    [activeName],
  );

  const triggerSwarmDemo = async () => {
    if (!activeName) return;
    await fetch("/api/agent/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectName: activeName }),
    });
  };

  const triggerRender = async () => {
    if (!activeName || rendering) return;
    setRendering(true);
    await fetch(`/api/render/${encodeURIComponent(activeName)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quality: "high" }),
    });
  };

  const activeCursors = useMemo(() => Object.values(cursorsMap), [cursorsMap]);
  const canvasAiFocused = useMemo(() => {
    const now = Date.now();
    return activeCursors.some(
      (c) => c.target === "canvas" && now - c.updatedAt < 3500,
    );
  }, [activeCursors]);

  // Fit Player cleanly inside stage viewport
  const playerBox = useMemo(() => {
    if (!timeline) return { width: 320, height: 568 };
    const aspect = timeline.width / timeline.height;
    let w = viewportSize.width;
    let h = w / aspect;
    if (h > viewportSize.height) {
      h = viewportSize.height;
      w = h * aspect;
    }
    return {
      width: Math.max(180, Math.floor(w)),
      height: Math.max(180, Math.floor(h)),
    };
  }, [timeline, viewportSize]);

  const activeScene = useMemo(() => {
    if (!timeline) return null;
    return (
      timeline.scenes.find(
        (cs) =>
          currentFrame >= cs.startFrame && currentFrame < cs.endFrame,
      ) ?? timeline.scenes[0] ?? null
    );
  }, [timeline, currentFrame]);

  const sceneProgress = useMemo(() => {
    if (!activeScene) return 0;
    const local = Math.max(0, currentFrame - activeScene.startFrame);
    return Math.min(1, local / Math.max(1, activeScene.durationInFrames));
  }, [activeScene, currentFrame]);

  const jsonLines = useMemo(
    () => (project ? JSON.stringify(project, null, 2).split("\n") : []),
    [project],
  );

  useEffect(() => {
    const prev = prevJsonLinesRef.current;
    if (prev.length > 0 && jsonLines.length > 0) {
      const diffs = new Set<number>();
      for (let i = 0; i < jsonLines.length; i++) {
        if (prev[i] !== jsonLines[i]) {
          diffs.add(i);
        }
      }
      if (diffs.size > 0 && diffs.size < jsonLines.length * 0.85) {
        setChangedJsonLines(diffs);
      }
    }
    prevJsonLinesRef.current = jsonLines;
  }, [jsonLines]);

  const hudTasks = useMemo(() => {
    const now = Date.now();
    const isWorking = (id: string) =>
      activeCursors.some((c) => c.agentId === id && now - c.updatedAt < 6500);

    return [
      {
        id: "director",
        label: "montando sequência",
        color: "#6366F1",
        active: isWorking("director"),
        done: Boolean(project && project.scenes.length > 0),
      },
      {
        id: "motion",
        label: "overlays, motion & 3D",
        color: "#EC4899",
        active: isWorking("motion"),
        done: Boolean(
          project && project.scenes.some((s) => s.overlays.length > 0),
        ),
      },
      {
        id: "captions",
        label: "alinhando legendas",
        color: "#F59E0B",
        active: isWorking("captions"),
        done: Boolean(project && project.captions.words.length > 0),
      },
      {
        id: "audio",
        label: "mixando SFX & ducking",
        color: "#10B981",
        active: isWorking("audio"),
        done: Boolean(
          project &&
            (Boolean(project.audio.music) ||
              project.audio.voiceover.length > 0 ||
              (timeline?.sfxEvents.length ?? 0) > 0),
        ),
      },
      {
        id: "colorist",
        label: "calibrando luz & look",
        color: "#06B6D4",
        active: isWorking("colorist"),
        done: Boolean(project && project.look.preset !== "none"),
      },
    ];
  }, [activeCursors, project, timeline]);

  return (
    <div className="editor-shell">
      {/* Top Studio Bar */}
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-pill">
            <span className={`live-dot ${connected ? "" : "offline"}`} />
            <span>REMOTION AI LIVE</span>
          </div>

          <select
            className="select-input"
            value={activeName ?? ""}
            onChange={(e) => void loadProjectByName(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}.json ({p.format} · {p.sceneCount} cenas)
              </option>
            ))}
          </select>
        </div>

        <div className="topbar-center">
          <div className="agent-avatars">
            {activeCursors.length === 0 ? (
              <span style={{ fontSize: 11.5, color: "#71717a" }}>
                Aguardando edições do Claude em projects/*.json...
              </span>
            ) : (
              activeCursors.map((c) => (
                <div
                  key={c.agentId}
                  className="agent-chip working"
                  style={{ borderColor: `${c.color}88` }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 99,
                      background: c.color,
                      boxShadow: `0 0 8px ${c.color}`,
                    }}
                  />
                  <span>{c.name.replace("Claude · ", "")}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="topbar-right">
          <button
            className={`btn ${followAi ? "active" : ""}`}
            onClick={() => setFollowAi((v) => !v)}
            title="Acompanhar automaticamente o arquivo e a cena que o Claude editar"
          >
            {followAi ? "● Seguindo IA" : "○ Seguir IA"}
          </button>

          {project ? (
            <button
              className={`btn ${project.look.showSafeZones ? "active" : ""}`}
              onClick={() =>
                void persistProjectUpdate({
                  ...project,
                  look: {
                    ...project.look,
                    showSafeZones: !project.look.showSafeZones,
                  },
                })
              }
            >
              Safe Zones
            </button>
          ) : null}

          <button className="btn swarm" onClick={() => void triggerSwarmDemo()}>
            ✨ Testar Cursores IA
          </button>

          <button
            className="btn primary"
            disabled={rendering || !activeName}
            onClick={() => void triggerRender()}
          >
            {rendering ? "Renderizando..." : "⬇ Render MP4"}
          </button>
        </div>
      </header>

      {/* Main 3-Column Workspace */}
      <div className="workspace-main">
        {/* Left: Scenes + Live AI Activity Feed */}
        <aside className="panel">
          <div className="panel-header">
            <span>Cenas ({timeline?.scenes.length ?? 0})</span>
            <span style={{ color: "#6366f1" }}>
              {timeline ? `${timeline.totalDurationSec.toFixed(1)}s` : ""}
            </span>
          </div>
          <div className="panel-scroll" style={{ flex: "0 0 48%" }}>
            {timeline?.scenes.map((cs, idx) => {
              const isCurrent = activeScene?.scene.id === cs.scene.id;
              return (
                <div
                  key={cs.scene.id}
                  className={`scene-row ${isCurrent ? "active" : ""}`}
                  onClick={() => handleSelectScene(cs.scene.id, cs.startFrame)}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      fontWeight: 700,
                      marginBottom: 2,
                    }}
                  >
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {String(idx + 1).padStart(2, "0")}.{" "}
                      {cs.scene.name || cs.scene.id}
                    </span>
                    <span
                      style={{
                        fontFamily: "JetBrains Mono, monospace",
                        fontSize: 11,
                        color: "#a1a1aa",
                      }}
                    >
                      {cs.scene.durationSec.toFixed(1)}s
                    </span>
                  </div>
                  <div style={{ fontSize: 10.5, color: "#a1a1aa" }}>
                    {cs.scene.backgroundMedia
                      ? `Mídia (${cs.scene.backgroundMedia.motion})`
                      : `Fundo ${cs.scene.proceduralBackground?.preset ?? "mesh"}`}{" "}
                    · {cs.scene.overlays.length} overlays
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="panel-header"
            style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
          >
            <span>HUD Agentes · Pipeline</span>
            <span style={{ color: "#22c55e" }}>{logs.length}</span>
          </div>
          <div style={{ padding: "8px 10px 4px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            {hudTasks.map((task) => (
              <div
                key={task.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "4px 8px",
                  marginBottom: 4,
                  borderRadius: 6,
                  background: task.active
                    ? `${task.color}24`
                    : "rgba(255,255,255,0.025)",
                  border: task.active
                    ? `1px solid ${task.color}88`
                    : "1px solid rgba(255,255,255,0.05)",
                  fontSize: 11,
                  fontFamily: "JetBrains Mono, monospace",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 99,
                      background: task.active
                        ? task.color
                        : task.done
                          ? "#22c55e"
                          : "#52525b",
                      boxShadow: task.active ? `0 0 8px ${task.color}` : "none",
                    }}
                  />
                  <span style={{ color: task.active ? "#fff" : "#d4d4d8" }}>
                    {task.label}
                  </span>
                </span>
                <span
                  style={{
                    fontSize: 9.5,
                    color: task.active
                      ? task.color
                      : task.done
                        ? "#4ade80"
                        : "#71717a",
                    fontWeight: 700,
                  }}
                >
                  {task.active ? "LIVE" : task.done ? "OK" : "—"}
                </span>
              </div>
            ))}
          </div>
          <div className="panel-scroll">
            {logs.length === 0 ? (
              <div style={{ fontSize: 11.5, color: "#71717a", padding: 6 }}>
                Clique em <strong>✨ Testar Cursores IA</strong> ou peça para o
                Claude editar um arquivo em <code>projects/</code> para ver os
                cursores trabalhando ao vivo.
              </div>
            ) : (
              logs.map((entry) => (
                <div
                  key={entry.id}
                  className="feed-item"
                  style={{ borderLeftColor: entry.color }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 2,
                    }}
                  >
                    <strong style={{ color: entry.color, fontSize: 11 }}>
                      {entry.agentName}
                    </strong>
                    <span
                      style={{
                        fontSize: 10,
                        color: "#71717a",
                        fontFamily: "JetBrains Mono, monospace",
                      }}
                    >
                      {entry.timestamp}
                    </span>
                  </div>
                  <div style={{ color: "#e4e4e7" }}>{entry.message}</div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Center: Live @remotion/player Canvas + Transport */}
        <main className="stage-area">
          <div className="stage-viewport" ref={viewportRef}>
            {project && timeline ? (
              <MemoizedPlayerStage
                playerRef={playerRef}
                project={project}
                durationInFrames={timeline.totalDurationInFrames}
                fps={timeline.fps}
                compositionWidth={timeline.width}
                compositionHeight={timeline.height}
                playbackRate={playbackRate}
                boxWidth={playerBox.width}
                boxHeight={playerBox.height}
                canvasAiFocused={canvasAiFocused}
              />
            ) : (
              <div style={{ color: "#a1a1aa", fontSize: 14 }}>
                Nenhum projeto encontrado em <code>projects/</code>
              </div>
            )}
          </div>

          {/* Transport Bar */}
          <div className="transport-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                className="btn"
                onClick={() => handleSeek(0)}
                title="Voltar ao início"
              >
                ⏮
              </button>
              <button
                data-cursor-target="play-btn"
                className="btn primary"
                onClick={() => playerRef.current?.toggle()}
              >
                {playing ? "⏸ Pausar" : "▶ Play"}
              </button>
              <select
                className="select-input"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1.0x</option>
                <option value={1.5}>1.5x</option>
                <option value={2}>2.0x</option>
              </select>
            </div>

            <div className="timecode">
              {timeline
                ? `${formatTimecode(currentFrame, timeline.fps)} / ${formatTimecode(timeline.totalDurationInFrames, timeline.fps)}`
                : "00:00.00 / 00:00.00"}
            </div>

            <div
              style={{
                fontSize: 11.5,
                color: "#a1a1aa",
                fontFamily: "JetBrains Mono, monospace",
              }}
            >
              {timeline
                ? `${timeline.width}×${timeline.height} · ${timeline.fps}fps · F${currentFrame}`
                : ""}
            </div>
          </div>
        </main>

        {/* Right: Live Inspector + Easing Curve + Live JSON */}
        <aside className="panel right" data-cursor-target="inspector">
          <div className="panel-header" style={{ gap: 6 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                onClick={() => setRightTab("inspector")}
                style={{
                  padding: "3px 8px",
                  borderRadius: 6,
                  border:
                    rightTab === "inspector"
                      ? "1px solid #6366f1"
                      : "1px solid transparent",
                  background:
                    rightTab === "inspector"
                      ? "rgba(99,102,241,0.22)"
                      : "transparent",
                  color: rightTab === "inspector" ? "#fff" : "#a1a1aa",
                  fontSize: 10.5,
                  fontWeight: 800,
                  cursor: "pointer",
                  textTransform: "uppercase",
                }}
              >
                Inspetor
              </button>
              <button
                onClick={() => setRightTab("json")}
                style={{
                  padding: "3px 8px",
                  borderRadius: 6,
                  border:
                    rightTab === "json"
                      ? "1px solid #06b6d4"
                      : "1px solid transparent",
                  background:
                    rightTab === "json"
                      ? "rgba(6,182,212,0.22)"
                      : "transparent",
                  color: rightTab === "json" ? "#fff" : "#a1a1aa",
                  fontSize: 10.5,
                  fontWeight: 800,
                  cursor: "pointer",
                  textTransform: "uppercase",
                }}
              >
                JSON Ao Vivo
              </button>
            </div>
            <span style={{ color: "#06b6d4" }}>{project?.format ?? ""}</span>
          </div>

          {rightTab === "json" ? (
            <div
              data-cursor-target="json-view"
              className="panel-scroll"
              style={{
                background: "#08080c",
                fontFamily: "JetBrains Mono, Consolas, monospace",
                fontSize: 10.5,
                lineHeight: 1.48,
                padding: 8,
                userSelect: "text",
              }}
            >
              {jsonLines.map((line, idx) => {
                const isChanged = changedJsonLines.has(idx);
                return (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      gap: 8,
                      padding: "0 4px",
                      borderRadius: 3,
                      background: isChanged
                        ? "rgba(34, 197, 94, 0.18)"
                        : "transparent",
                      borderLeft: isChanged
                        ? "2px solid #22c55e"
                        : "2px solid transparent",
                    }}
                  >
                    <span
                      style={{
                        color: "#52525b",
                        minWidth: 26,
                        textAlign: "right",
                        userSelect: "none",
                      }}
                    >
                      {idx + 1}
                    </span>
                    <span
                      style={{
                        color: isChanged ? "#86efac" : "#d4d4d8",
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word",
                      }}
                    >
                      {line}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="panel-scroll">
              {project ? (
                <>
                  <div className="inspector-group">
                    <CurveGraph
                      sceneProgress={sceneProgress}
                      accentColor={project.brand.primaryColor}
                    />
                  </div>

                  <div className="inspector-group">
                    <span className="inspector-label">Projeto</span>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 800,
                      marginBottom: 4,
                    }}
                  >
                    {project.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: "#a1a1aa" }}>
                    {project.scenes.length} cenas ·{" "}
                    {project.captions.words.length} palavras de legenda ·{" "}
                    {timeline?.sfxEvents.length ?? 0} SFX
                  </div>
                </div>

                <div className="inspector-group">
                  <span className="inspector-label">Fluidez & Transições</span>
                  <div className="inspector-row">
                    <span>Taxa (FPS)</span>
                    <select
                      className="select-input"
                      value={project.fps}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          fps: Number(e.target.value),
                        })
                      }
                    >
                      <option value={30}>30 fps</option>
                      <option value={60}>60 fps (ultra fluido)</option>
                    </select>
                  </div>
                  <div className="inspector-row">
                    <span>Modo Fluido</span>
                    <input
                      type="checkbox"
                      checked={project.flow.enabled}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          flow: {
                            ...project.flow,
                            enabled: e.target.checked,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="inspector-row">
                    <span>Transição Padrão</span>
                    <select
                      className="select-input"
                      value={project.flow.defaultTransition}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          flow: {
                            ...project.flow,
                            defaultTransition: e.target.value as TransitionType,
                          },
                        })
                      }
                    >
                      <option value="morph-zoom">morph-zoom</option>
                      <option value="cross-blur">cross-blur</option>
                      <option value="smooth-fade">smooth-fade</option>
                      <option value="whip-left">whip-left</option>
                      <option value="whip-right">whip-right</option>
                      <option value="whip-up">whip-up</option>
                      <option value="slide-left">slide-left</option>
                      <option value="wipe-left">wipe-left</option>
                      <option value="zoom-in">zoom-in</option>
                    </select>
                  </div>
                  <div className="inspector-row">
                    <span>Suavizar Cortes</span>
                    <input
                      type="checkbox"
                      checked={project.flow.overrideCuts}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          flow: {
                            ...project.flow,
                            overrideCuts: e.target.checked,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="inspector-row">
                    <span>Duração ({project.flow.defaultTransitionDurationSec.toFixed(2)}s)</span>
                    <input
                      type="range"
                      min={0.4}
                      max={1.4}
                      step={0.05}
                      value={project.flow.defaultTransitionDurationSec}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          flow: {
                            ...project.flow,
                            defaultTransitionDurationSec: Number(e.target.value),
                          },
                        })
                      }
                      style={{ width: 96 }}
                    />
                  </div>
                  <div className="inspector-row">
                    <span>Camera Drift ({Math.round(project.flow.cameraDrift * 100)}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={project.flow.cameraDrift}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          flow: {
                            ...project.flow,
                            cameraDrift: Number(e.target.value),
                          },
                        })
                      }
                      style={{ width: 96 }}
                    />
                  </div>
                </div>

                <div className="inspector-group">
                  <span className="inspector-label">Color Grade & Look</span>
                  <div className="inspector-row">
                    <span>Preset</span>
                    <select
                      className="select-input"
                      value={project.look.preset}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          look: {
                            ...project.look,
                            preset: e.target.value as ColorGradePreset,
                          },
                        })
                      }
                    >
                      <option value="none">none</option>
                      <option value="cinematic">cinematic</option>
                      <option value="vibrant-shorts">vibrant-shorts</option>
                      <option value="clean-tech">clean-tech</option>
                      <option value="warm-film">warm-film</option>
                      <option value="moody-dark">moody-dark</option>
                      <option value="noir">noir</option>
                      <option value="vintage">vintage</option>
                    </select>
                  </div>
                </div>

                <div className="inspector-group">
                  <span className="inspector-label">Legendas</span>
                  <div className="inspector-row">
                    <span>Estilo</span>
                    <select
                      className="select-input"
                      value={project.captions.style}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          captions: {
                            ...project.captions,
                            style: e.target.value as CaptionStyle,
                          },
                        })
                      }
                    >
                      <option value="hormozi">hormozi</option>
                      <option value="mrbeast">mrbeast</option>
                      <option value="minimal">minimal</option>
                      <option value="karaoke-glow">karaoke-glow</option>
                      <option value="cinema">cinema</option>
                      <option value="typewriter">typewriter</option>
                    </select>
                  </div>
                  <div className="inspector-row">
                    <span>Ativadas</span>
                    <input
                      type="checkbox"
                      checked={project.captions.enabled}
                      onChange={(e) =>
                        void persistProjectUpdate({
                          ...project,
                          captions: {
                            ...project.captions,
                            enabled: e.target.checked,
                          },
                        })
                      }
                    />
                  </div>
                </div>

                {activeScene ? (
                  <div className="inspector-group">
                    <span className="inspector-label">Cena Atual</span>
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                      {activeScene.scene.name || activeScene.scene.id}
                    </div>
                    <div className="inspector-row">
                      <span>Duração</span>
                      <span style={{ fontFamily: "JetBrains Mono, monospace" }}>
                        {activeScene.scene.durationSec.toFixed(2)}s
                      </span>
                    </div>
                    <div className="inspector-row">
                      <span>Transição</span>
                      <span>{activeScene.scene.transition?.type ?? "cut"}</span>
                    </div>
                    <div className="inspector-row">
                      <span>Layout</span>
                      <span>{activeScene.scene.layout}</span>
                    </div>
                    <div className="inspector-row">
                      <span>Overlays</span>
                      <span>{activeScene.scene.overlays.length}</span>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
          )}
        </aside>
      </div>

      {/* Bottom Multi-Track Visual NLE Timeline */}
      {project && timeline ? (
        <TimelineTracks
          project={project}
          timeline={timeline}
          currentFrame={currentFrame}
          playerRef={playerRef}
          selectedSceneId={selectedSceneId ?? activeScene?.scene.id ?? null}
          activeCursors={activeCursors}
          onSeek={handleSeek}
          onSelectScene={handleSelectScene}
        />
      ) : null}

      {/* Figma-Style Multiplayer AI Cursors Layer */}
      <AgentCursorsLayer cursors={activeCursors} />
    </div>
  );
};
