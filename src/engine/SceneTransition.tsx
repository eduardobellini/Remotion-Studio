import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import type { TransitionType } from "../schema/project";

interface SceneTransitionProps {
  durationInFrames: number;
  enterType: TransitionType | null;
  enterFrames: number;
  exitType: TransitionType | null;
  exitFrames: number;
  children: React.ReactNode;
}

export const SceneTransition: React.FC<SceneTransitionProps> = ({
  durationInFrames,
  enterType,
  enterFrames,
  exitType,
  exitFrames,
  children,
}) => {
  const frame = useCurrentFrame();

  let opacity = 1;
  let translateX = 0;
  let translateY = 0;
  let scale = 1;
  let blurPx = 0;
  let clipPath: string | undefined;
  let flashOpacity = 0;

  if (enterType && enterType !== "cut" && enterFrames > 0 && frame < enterFrames) {
    const t = interpolate(frame, [0, enterFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });

    switch (enterType) {
      case "fade":
        opacity *= t;
        break;
      case "slide-left":
        translateX += interpolate(t, [0, 1], [100, 0]);
        break;
      case "slide-right":
        translateX += interpolate(t, [0, 1], [-100, 0]);
        break;
      case "slide-up":
        translateY += interpolate(t, [0, 1], [100, 0]);
        break;
      case "slide-down":
        translateY += interpolate(t, [0, 1], [-100, 0]);
        break;
      case "wipe-left":
        clipPath = `inset(0 0 0 ${((1 - t) * 100).toFixed(2)}%)`;
        break;
      case "wipe-right":
        clipPath = `inset(0 ${((1 - t) * 100).toFixed(2)}% 0 0)`;
        break;
      case "zoom-in":
        opacity *= t;
        scale *= interpolate(t, [0, 1], [1.18, 1]);
        break;
      case "zoom-out":
        opacity *= t;
        scale *= interpolate(t, [0, 1], [0.86, 1]);
        break;
      case "flash":
        opacity *= interpolate(t, [0, 0.35, 1], [0, 1, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        flashOpacity = Math.max(
          flashOpacity,
          interpolate(t, [0, 0.25, 1], [0.95, 0.85, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        );
        break;
      case "blur":
        opacity *= t;
        blurPx += interpolate(t, [0, 1], [22, 0]);
        break;
    }
  }

  const exitStart = durationInFrames - exitFrames;
  if (exitType && exitType !== "cut" && exitFrames > 0 && frame >= exitStart) {
    const t = interpolate(frame, [exitStart, durationInFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    });

    switch (exitType) {
      case "fade":
        opacity *= 1 - t;
        break;
      case "slide-left":
        translateX += interpolate(t, [0, 1], [0, -30]);
        opacity *= interpolate(t, [0, 0.8, 1], [1, 1, 0.7]);
        break;
      case "slide-right":
        translateX += interpolate(t, [0, 1], [0, 30]);
        opacity *= interpolate(t, [0, 0.8, 1], [1, 1, 0.7]);
        break;
      case "slide-up":
        translateY += interpolate(t, [0, 1], [0, -25]);
        break;
      case "slide-down":
        translateY += interpolate(t, [0, 1], [0, 25]);
        break;
      case "zoom-in":
        scale *= interpolate(t, [0, 1], [1, 1.12]);
        opacity *= 1 - t;
        break;
      case "zoom-out":
        scale *= interpolate(t, [0, 1], [1, 0.92]);
        opacity *= 1 - t;
        break;
      case "flash":
        flashOpacity = Math.max(
          flashOpacity,
          interpolate(t, [0.5, 1], [0, 0.85], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        );
        break;
      case "blur":
        blurPx += interpolate(t, [0, 1], [0, 18]);
        opacity *= 1 - t * 0.6;
        break;
      case "wipe-left":
      case "wipe-right":
        // Incoming scene covers outgoing scene via clipPath
        break;
    }
  }

  const transforms: string[] = [];
  if (translateX !== 0 || translateY !== 0) {
    transforms.push(`translate3d(${translateX.toFixed(2)}%, ${translateY.toFixed(2)}%, 0)`);
  }
  if (Math.abs(scale - 1) > 0.0005) {
    transforms.push(`scale(${scale.toFixed(4)})`);
  }

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: transforms.length > 0 ? transforms.join(" ") : undefined,
        filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
        clipPath,
        overflow: "hidden",
      }}
    >
      {children}
      {flashOpacity > 0.01 ? (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            opacity: flashOpacity,
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
