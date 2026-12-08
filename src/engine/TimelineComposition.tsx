import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  type CalculateMetadataFunction,
} from "remotion";
import {
  TimelineProjectSchema,
  type BrandTheme,
  type Scene,
  type TimelineProject,
} from "../schema/project";
import { buildColorGradeStyle } from "../utils/colorGrade";
import { computeTimeline, getUiScale } from "../utils/timeline";
import { ProceduralBackground } from "../components/backgrounds/ProceduralBackground";
import { CaptionEngine } from "../components/captions/CaptionEngine";
import { StudioChrome } from "../components/chrome/StudioChrome";
import { OverlayRenderer } from "../components/overlays/OverlayRenderer";
import { AudioEngine } from "./AudioEngine";
import { MediaLayer } from "./MediaLayer";
import { SceneTransition } from "./SceneTransition";

export const calculateTimelineMetadata: CalculateMetadataFunction<
  TimelineProject
> = ({ props }) => {
  const parsed = TimelineProjectSchema.parse(props);
  const timeline = computeTimeline(parsed);

  return {
    durationInFrames: timeline.totalDurationInFrames,
    fps: timeline.fps,
    width: timeline.width,
    height: timeline.height,
    props: parsed,
  };
};

const SceneCanvas: React.FC<{
  scene: Scene;
  sceneIndex: number;
  durationInFrames: number;
  brand: BrandTheme;
  cameraDrift: number;
}> = ({ scene, sceneIndex, durationInFrames, brand, cameraDrift }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const scale = getUiScale(width, height);
  const isPortrait = height > width;

  // Continuous subtle camera drift keeps every frame alive & cinematic
  const progress = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });
  const driftZoom =
    cameraDrift > 0
      ? sceneIndex % 2 === 0
        ? 1 + progress * 0.045 * cameraDrift
        : 1 + (1 - progress) * 0.045 * cameraDrift
      : 1;
  const driftPanX =
    cameraDrift > 0
      ? (sceneIndex % 2 === 0 ? 1 : -1) * (progress - 0.5) * 1.4 * cameraDrift
      : 0;
  const driftTransform =
    cameraDrift > 0
      ? `scale(${driftZoom.toFixed(4)}) translate3d(${driftPanX.toFixed(2)}%, 0, 0)`
      : undefined;

  const primaryBg = scene.backgroundMedia ? (
    <MediaLayer media={scene.backgroundMedia} durationInFrames={durationInFrames} />
  ) : (
    <ProceduralBackground
      config={scene.proceduralBackground}
      brand={brand}
      durationInFrames={durationInFrames}
    />
  );

  const bRollEntrance = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 180, mass: 0.7 },
  });

  const renderBRollBox = (
    boxStyle: React.CSSProperties,
    rounded = true,
  ): React.ReactNode => {
    if (!scene.bRoll) {
      return null;
    }
    return (
      <div
        style={{
          position: "absolute",
          overflow: "hidden",
          borderRadius: rounded ? Math.round(24 * scale) : 0,
          border: rounded ? "2px solid rgba(255,255,255,0.22)" : "none",
          boxShadow: rounded ? "0 24px 64px rgba(0,0,0,0.6)" : "none",
          ...boxStyle,
        }}
      >
        <MediaLayer media={scene.bRoll} durationInFrames={durationInFrames} />
        {scene.bRoll.label ? (
          <div
            style={{
              position: "absolute",
              top: Math.round(14 * scale),
              left: Math.round(14 * scale),
              padding: `${Math.round(6 * scale)}px ${Math.round(14 * scale)}px`,
              borderRadius: 9999,
              backgroundColor: "rgba(9,9,11,0.78)",
              border: "1px solid rgba(255,255,255,0.18)",
              fontFamily: brand.monoFont,
              fontSize: Math.round(16 * scale),
              fontWeight: 700,
              color: "#FFFFFF",
            }}
          >
            {scene.bRoll.label}
          </div>
        ) : null}
      </div>
    );
  };

  let visualLayer: React.ReactNode = primaryBg;

  if (scene.bRoll && scene.layout === "split-vertical") {
    visualLayer = (
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "50%",
            overflow: "hidden",
          }}
        >
          {primaryBg}
        </div>
        {renderBRollBox(
          {
            bottom: 0,
            left: 0,
            right: 0,
            height: "50%",
            borderTop: `3px solid ${brand.primaryColor}`,
          },
          false,
        )}
      </AbsoluteFill>
    );
  } else if (scene.bRoll && scene.layout === "split-horizontal") {
    visualLayer = (
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: "50%",
            overflow: "hidden",
          }}
        >
          {primaryBg}
        </div>
        {renderBRollBox(
          {
            top: 0,
            bottom: 0,
            right: 0,
            width: "50%",
            borderLeft: `3px solid ${brand.primaryColor}`,
          },
          false,
        )}
      </AbsoluteFill>
    );
  } else if (scene.bRoll && scene.layout === "card-float") {
    visualLayer = (
      <AbsoluteFill>
        {primaryBg}
        {renderBRollBox({
          top: isPortrait ? "18%" : "14%",
          left: isPortrait ? "7%" : "12%",
          right: isPortrait ? "7%" : "12%",
          height: isPortrait ? "44%" : "68%",
          transform: `scale(${(0.92 + 0.08 * bRollEntrance).toFixed(4)})`,
          opacity: bRollEntrance,
        })}
      </AbsoluteFill>
    );
  } else if (scene.bRoll && scene.layout.startsWith("pip-")) {
    const pipW = isPortrait ? "38%" : "30%";
    const pipH = isPortrait ? "24%" : "32%";
    const marginX = Math.round(40 * scale);
    const marginTop = Math.round((isPortrait ? 150 : 64) * scale);
    const marginBottom = Math.round((isPortrait ? 310 : 72) * scale);

    const cornerPos: React.CSSProperties =
      scene.layout === "pip-top-right"
        ? { top: marginTop, right: marginX }
        : scene.layout === "pip-top-left"
          ? { top: marginTop, left: marginX }
          : scene.layout === "pip-bottom-left"
            ? { bottom: marginBottom, left: marginX }
            : { bottom: marginBottom, right: marginX };

    visualLayer = (
      <AbsoluteFill>
        {primaryBg}
        {renderBRollBox({
          width: pipW,
          height: pipH,
          ...cornerPos,
          transform: `scale(${(0.85 + 0.15 * bRollEntrance).toFixed(4)})`,
          opacity: bRollEntrance,
        })}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: driftTransform }}>
        {visualLayer}
      </AbsoluteFill>
      <OverlayRenderer
        overlays={scene.overlays}
        sceneDurationFrames={durationInFrames}
        brand={brand}
      />
    </AbsoluteFill>
  );
};

export const TimelineComposition: React.FC<TimelineProject> = (rawProps) => {
  const project = useMemo(
    () => TimelineProjectSchema.parse(rawProps),
    [rawProps],
  );
  const timeline = useMemo(() => computeTimeline(project), [project]);
  const grade = useMemo(
    () => buildColorGradeStyle(project.look),
    [project.look],
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: project.brand.backgroundColor,
        fontFamily: project.brand.bodyFont,
      }}
    >
      {/* Graded Video & Scene Stack */}
      <AbsoluteFill
        style={{
          filter: grade.filter && grade.filter !== "none" ? grade.filter : undefined,
        }}
      >
        {timeline.scenes.map((cs) => (
          <Sequence
            key={cs.scene.id}
            from={cs.startFrame}
            durationInFrames={cs.durationInFrames}
            premountFor={cs.index > 0 ? Math.round(timeline.fps * 1.5) : 0}
            name={cs.scene.name ?? cs.scene.id}
          >
            <SceneTransition
              durationInFrames={cs.durationInFrames}
              enterType={cs.enterTransition?.type ?? null}
              enterFrames={cs.enterTransitionFrames}
              exitType={cs.exitTransition?.type ?? null}
              exitFrames={cs.exitTransitionFrames}
            >
              <SceneCanvas
                scene={cs.scene}
                sceneIndex={cs.index}
                durationInFrames={cs.durationInFrames}
                brand={project.brand}
                cameraDrift={project.flow.enabled ? project.flow.cameraDrift : 0}
              />
            </SceneTransition>
          </Sequence>
        ))}

        {/* Color Grade Tint Layer */}
        {grade.tintOverlay ? (
          <AbsoluteFill
            style={{
              background: grade.tintOverlay,
              mixBlendMode: grade.blendMode ?? "soft-light",
              pointerEvents: "none",
            }}
          />
        ) : null}
      </AbsoluteFill>

      {/* Captions Layer */}
      <CaptionEngine config={project.captions} brand={project.brand} />

      {/* Global Chrome, Vignette, Grain, Letterbox & Safe Zones */}
      <StudioChrome project={project} timeline={timeline} />

      {/* Multi-Track Audio Engine (Voiceover + Auto-Ducked BGM + SFX) */}
      <AudioEngine project={project} timeline={timeline} />
    </AbsoluteFill>
  );
};
