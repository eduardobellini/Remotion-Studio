import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Video } from "@remotion/media";
import type { MediaSource } from "../schema/project";
import { resolveMediaSrc } from "../utils/media";

interface MediaLayerProps {
  media: MediaSource;
  durationInFrames: number;
}

export const MediaLayer: React.FC<MediaLayerProps> = ({
  media,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const resolvedSrc = resolveMediaSrc(media.src);
  const progress = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const intensity = media.motionIntensity;
  let motionScale = media.scale;
  let panX = 0;
  let panY = 0;

  switch (media.motion) {
    case "zoom-in":
      motionScale *= interpolate(progress, [0, 1], [1, 1 + 0.16 * intensity]);
      break;
    case "zoom-out":
      motionScale *= interpolate(progress, [0, 1], [1 + 0.16 * intensity, 1]);
      break;
    case "pan-left":
      motionScale *= 1 + 0.12 * intensity;
      panX = interpolate(progress, [0, 1], [4 * intensity, -4 * intensity]);
      break;
    case "pan-right":
      motionScale *= 1 + 0.12 * intensity;
      panX = interpolate(progress, [0, 1], [-4 * intensity, 4 * intensity]);
      break;
    case "ken-burns":
      motionScale *= interpolate(progress, [0, 1], [1.02, 1.02 + 0.14 * intensity]);
      panX = interpolate(progress, [0, 1], [-2.5 * intensity, 2.5 * intensity]);
      panY = interpolate(progress, [0, 1], [1.5 * intensity, -1.5 * intensity]);
      break;
    case "punch-in": {
      const punch = spring({
        frame,
        fps,
        config: { damping: 18, stiffness: 180, mass: 0.7 },
      });
      motionScale *= interpolate(punch, [0, 1], [1, 1 + 0.1 * intensity]);
      break;
    }
    case "pulse": {
      const wave = Math.sin((frame / fps) * Math.PI * 1.4);
      motionScale *= 1 + 0.035 * intensity * (0.5 + 0.5 * wave);
      break;
    }
    case "none":
    default:
      break;
  }

  const objectPosition = `${Math.round(media.focalPoint.x * 100)}% ${Math.round(media.focalPoint.y * 100)}%`;

  const mediaStyle: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: media.objectFit,
    objectPosition,
    transform: `translate3d(${panX.toFixed(2)}%, ${panY.toFixed(2)}%, 0) scale(${motionScale.toFixed(4)})`,
    filter: media.blurPx > 0 ? `blur(${media.blurPx}px)` : undefined,
  };

  const trimBeforeFrames = Math.max(0, Math.round(media.trimStartSec * fps));

  const fadeEnvelope = (f: number) => {
    const fadeFrames = Math.min(Math.round(0.08 * fps), Math.floor(durationInFrames / 4));
    if (fadeFrames <= 0) {
      return media.volume;
    }
    const fadeIn = interpolate(f, [0, fadeFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.quad),
    });
    const fadeOut = interpolate(
      f,
      [durationInFrames - fadeFrames, durationInFrames],
      [1, 0],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.in(Easing.quad),
      },
    );
    return media.volume * fadeIn * fadeOut;
  };

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#000000" }}>
      {media.mediaType === "image" ? (
        <Img src={resolvedSrc} style={mediaStyle} />
      ) : (
        <Video
          src={resolvedSrc}
          trimBefore={trimBeforeFrames}
          playbackRate={media.playbackRate}
          preservePitch={media.preservePitch}
          muted={media.muted}
          loop={media.loop}
          volume={fadeEnvelope}
          objectFit={media.objectFit}
          style={mediaStyle}
        />
      )}
      {media.dimOverlay > 0 ? (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(0, 0, 0, ${media.dimOverlay})`,
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
