import React from "react";
import {
  AbsoluteFill,
  Easing,
  getRemotionEnvironment,
  interpolate,
  useCurrentFrame,
} from "remotion";
import type { TransitionType } from "../schema/project";

interface SceneTransitionProps {
  durationInFrames: number;
  enterType: TransitionType | null;
  enterFrames: number;
  exitType: TransitionType | null;
  exitFrames: number;
  children: React.ReactNode;
}

const SMOOTH_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
const WHIP_IN_OUT = Easing.bezier(0.76, 0, 0.24, 1);
const DISSOLVE_EASE = Easing.bezier(0.45, 0, 0.55, 1);

/**
 * High-FPS GPU-composited transition engine.
 * Uses pure compositor-thread properties (transform3d, opacity, clip-path,
 * optical glow/streak layers) during live browser playback so FPS stays locked,
 * while optionally adding subtle optical blur during offline MP4 renders.
 */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  durationInFrames,
  enterType,
  enterFrames,
  exitType,
  exitFrames,
  children,
}) => {
  const frame = useCurrentFrame();
  const isOfflineRender = getRemotionEnvironment().isRendering;

  let opacity = 1;
  let translateX = 0;
  let translateY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let blurPx = 0;
  let clipPath: string | undefined;
  let flashOpacity = 0;
  let veilOpacity = 0;
  let whipStreak: { dir: "x" | "y"; opacity: number } | null = null;
  let wipeGlow: { edgePct: number; opacity: number } | null = null;

  // Incoming scene sits on top in DOM order during overlap.
  if (enterType && enterType !== "cut" && enterFrames > 0 && frame < enterFrames) {
    const rawT = interpolate(frame, [0, enterFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const smoothT = SMOOTH_IN_OUT(rawT);
    const whipT = WHIP_IN_OUT(rawT);
    const dissolveT = DISSOLVE_EASE(rawT);
    const midBell = Math.sin(rawT * Math.PI);

    switch (enterType) {
      case "fade":
      case "smooth-fade": {
        const s = interpolate(smoothT, [0, 1], [0.975, 1]);
        opacity *= dissolveT;
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "morph-zoom": {
        const s = interpolate(smoothT, [0, 1], [0.89, 1]);
        opacity *= dissolveT;
        scaleX *= s;
        scaleY *= s;
        veilOpacity = Math.max(veilOpacity, midBell * 0.16);
        if (isOfflineRender) {
          blurPx += interpolate(smoothT, [0, 1], [8, 0]);
        }
        break;
      }

      case "cross-blur":
      case "blur": {
        const s = interpolate(smoothT, [0, 1], [1.05, 1]);
        opacity *= dissolveT;
        scaleX *= s;
        scaleY *= s;
        veilOpacity = Math.max(veilOpacity, midBell * 0.22);
        if (isOfflineRender) {
          blurPx += interpolate(smoothT, [0, 1], [14, 0]);
        }
        break;
      }

      case "whip-left":
        translateX += interpolate(whipT, [0, 1], [100, 0]);
        // Anamorphic velocity stretch mimics directional motion blur at 60fps
        scaleX *= 1 + midBell * 0.08;
        scaleY *= 1 - midBell * 0.03;
        whipStreak = { dir: "x", opacity: midBell * 0.24 };
        break;

      case "whip-right":
        translateX += interpolate(whipT, [0, 1], [-100, 0]);
        scaleX *= 1 + midBell * 0.08;
        scaleY *= 1 - midBell * 0.03;
        whipStreak = { dir: "x", opacity: midBell * 0.24 };
        break;

      case "whip-up":
        translateY += interpolate(whipT, [0, 1], [100, 0]);
        scaleY *= 1 + midBell * 0.08;
        scaleX *= 1 - midBell * 0.03;
        whipStreak = { dir: "y", opacity: midBell * 0.22 };
        break;

      case "slide-left": {
        const s = 1 - midBell * 0.025;
        translateX += interpolate(smoothT, [0, 1], [100, 0]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "slide-right": {
        const s = 1 - midBell * 0.025;
        translateX += interpolate(smoothT, [0, 1], [-100, 0]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "slide-up": {
        const s = 1 - midBell * 0.025;
        translateY += interpolate(smoothT, [0, 1], [100, 0]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "slide-down": {
        const s = 1 - midBell * 0.025;
        translateY += interpolate(smoothT, [0, 1], [-100, 0]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "wipe-left": {
        const leftPct = (1 - smoothT) * 100;
        clipPath = `inset(0 0 0 ${leftPct.toFixed(2)}%)`;
        translateX += interpolate(smoothT, [0, 1], [4, 0]);
        wipeGlow = { edgePct: leftPct, opacity: midBell * 0.65 };
        break;
      }

      case "wipe-right": {
        const rightPct = (1 - smoothT) * 100;
        clipPath = `inset(0 ${rightPct.toFixed(2)}% 0 0)`;
        translateX += interpolate(smoothT, [0, 1], [-4, 0]);
        wipeGlow = { edgePct: 100 - rightPct, opacity: midBell * 0.65 };
        break;
      }

      case "zoom-in": {
        const s = interpolate(smoothT, [0, 1], [0.88, 1]);
        opacity *= dissolveT;
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "zoom-out": {
        const s = interpolate(smoothT, [0, 1], [1.14, 1]);
        opacity *= dissolveT;
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "flash":
        opacity *= interpolate(rawT, [0.25, 0.7], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: DISSOLVE_EASE,
        });
        flashOpacity = Math.max(flashOpacity, midBell * 0.85);
        break;
    }
  }

  // Outgoing scene stays fully opaque behind dissolving transitions (zero black dip)
  // and slides in exact lockstep on directional pushes/whips (zero seam).
  const exitStart = durationInFrames - exitFrames;
  if (exitType && exitType !== "cut" && exitFrames > 0 && frame >= exitStart) {
    const rawT = interpolate(frame, [exitStart, durationInFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const smoothT = SMOOTH_IN_OUT(rawT);
    const whipT = WHIP_IN_OUT(rawT);
    const midBell = Math.sin(rawT * Math.PI);

    switch (exitType) {
      case "fade":
      case "smooth-fade": {
        const s = interpolate(smoothT, [0, 1], [1, 1.035]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "morph-zoom": {
        const s = interpolate(smoothT, [0, 1], [1, 1.15]);
        scaleX *= s;
        scaleY *= s;
        if (isOfflineRender) {
          blurPx += interpolate(smoothT, [0, 1], [0, 8]);
        }
        break;
      }

      case "cross-blur":
      case "blur": {
        const s = interpolate(smoothT, [0, 1], [1, 1.055]);
        scaleX *= s;
        scaleY *= s;
        if (isOfflineRender) {
          blurPx += interpolate(smoothT, [0, 1], [0, 14]);
        }
        break;
      }

      case "whip-left":
        translateX += interpolate(whipT, [0, 1], [0, -100]);
        scaleX *= 1 + midBell * 0.08;
        scaleY *= 1 - midBell * 0.03;
        whipStreak = { dir: "x", opacity: midBell * 0.24 };
        break;

      case "whip-right":
        translateX += interpolate(whipT, [0, 1], [0, 100]);
        scaleX *= 1 + midBell * 0.08;
        scaleY *= 1 - midBell * 0.03;
        whipStreak = { dir: "x", opacity: midBell * 0.24 };
        break;

      case "whip-up":
        translateY += interpolate(whipT, [0, 1], [0, -100]);
        scaleY *= 1 + midBell * 0.08;
        scaleX *= 1 - midBell * 0.03;
        whipStreak = { dir: "y", opacity: midBell * 0.22 };
        break;

      case "slide-left": {
        const s = 1 - midBell * 0.025;
        translateX += interpolate(smoothT, [0, 1], [0, -100]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "slide-right": {
        const s = 1 - midBell * 0.025;
        translateX += interpolate(smoothT, [0, 1], [0, 100]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "slide-up": {
        const s = 1 - midBell * 0.025;
        translateY += interpolate(smoothT, [0, 1], [0, -100]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "slide-down": {
        const s = 1 - midBell * 0.025;
        translateY += interpolate(smoothT, [0, 1], [0, 100]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "wipe-left": {
        const s = interpolate(smoothT, [0, 1], [1, 0.98]);
        translateX += interpolate(smoothT, [0, 1], [0, -4]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "wipe-right": {
        const s = interpolate(smoothT, [0, 1], [1, 0.98]);
        translateX += interpolate(smoothT, [0, 1], [0, 4]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "zoom-in": {
        const s = interpolate(smoothT, [0, 1], [1, 1.14]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "zoom-out": {
        const s = interpolate(smoothT, [0, 1], [1, 0.9]);
        scaleX *= s;
        scaleY *= s;
        break;
      }

      case "flash":
        flashOpacity = Math.max(flashOpacity, midBell * 0.85);
        break;
    }
  }

  const transforms: string[] = [];
  if (translateX !== 0 || translateY !== 0) {
    transforms.push(
      `translate3d(${translateX.toFixed(2)}%, ${translateY.toFixed(2)}%, 0)`,
    );
  }
  if (Math.abs(scaleX - 1) > 0.0005 || Math.abs(scaleY - 1) > 0.0005) {
    transforms.push(`scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`);
  }

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: transforms.length > 0 ? transforms.join(" ") : "translate3d(0,0,0)",
        filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
        clipPath,
        overflow: "hidden",
        backfaceVisibility: "hidden",
        willChange: "transform, opacity",
      }}
    >
      {children}

      {/* Pure GPU optical bloom veil for silky morph/cross-blur without blur lag */}
      {veilOpacity > 0.01 ? (
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.45) 0%, rgba(199,210,254,0.22) 55%, transparent 100%)",
            opacity: veilOpacity,
            pointerEvents: "none",
          }}
        />
      ) : null}

      {/* Pure GPU directional speed streak for 60fps whip-pans */}
      {whipStreak && whipStreak.opacity > 0.01 ? (
        <AbsoluteFill
          style={{
            background:
              whipStreak.dir === "x"
                ? "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.35) 28%, rgba(255,255,255,0.6) 50%, rgba(255,255,255,0.35) 72%, transparent 100%)"
                : "linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.35) 28%, rgba(255,255,255,0.6) 50%, rgba(255,255,255,0.35) 72%, transparent 100%)",
            opacity: whipStreak.opacity,
            pointerEvents: "none",
          }}
        />
      ) : null}

      {/* Soft light edge for GPU wipe transitions */}
      {wipeGlow && wipeGlow.opacity > 0.01 ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${wipeGlow.edgePct.toFixed(2)}%`,
            width: 80,
            transform: "translateX(-50%)",
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.5) 50%, transparent 100%)",
            opacity: wipeGlow.opacity,
            pointerEvents: "none",
          }}
        />
      ) : null}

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
