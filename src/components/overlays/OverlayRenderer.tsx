import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Video } from "@remotion/media";
import type {
  BrandTheme,
  OverlayPosition,
  SceneOverlay,
} from "../../schema/project";
import { resolveMediaSrc } from "../../utils/media";
import { getUiScale } from "../../utils/timeline";

interface OverlayRendererProps {
  overlays: SceneOverlay[];
  sceneDurationFrames: number;
  brand: BrandTheme;
}

function getDefaultPosition(
  type: SceneOverlay["type"],
  isPortrait: boolean,
): OverlayPosition {
  switch (type) {
    case "hook":
      return isPortrait ? "upper-third" : "center";
    case "title-card":
    case "stat-card":
    case "code-block":
    case "social-card":
    case "checklist":
    case "cta":
    case "image-overlay":
    case "phone-mockup":
    case "browser-mockup":
    case "editorial-text":
      return "center";
    case "lower-third":
      return "bottom-left";
    case "callout":
      return isPortrait ? "top" : "top-right";
  }
}

function getPositionWrapperStyle(
  position: OverlayPosition,
  isPortrait: boolean,
  scale: number,
): React.CSSProperties {
  const padLeft = Math.round((isPortrait ? 68 : 88) * scale);
  const padRight = Math.round((isPortrait ? 168 : 88) * scale);
  const padTop = Math.round((isPortrait ? 215 : 108) * scale);
  const padBottom = Math.round((isPortrait ? 365 : 108) * scale);

  const base: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    paddingLeft: padLeft,
    paddingRight: padRight,
    paddingTop: padTop,
    paddingBottom: padBottom,
    pointerEvents: "none",
  };

  switch (position) {
    case "top":
      return { ...base, justifyContent: "center", alignItems: "flex-start" };
    case "upper-third":
      return {
        ...base,
        justifyContent: "center",
        alignItems: "flex-start",
        paddingTop: Math.round((isPortrait ? 310 : 160) * scale),
      };
    case "center":
      return { ...base, justifyContent: "center", alignItems: "center" };
    case "lower-third":
      return {
        ...base,
        justifyContent: "center",
        alignItems: "flex-end",
        paddingBottom: Math.round((isPortrait ? 400 : 140) * scale),
      };
    case "bottom":
      return { ...base, justifyContent: "center", alignItems: "flex-end" };
    case "top-left":
      return {
        ...base,
        justifyContent: "flex-start",
        alignItems: "flex-start",
      };
    case "top-right":
      return { ...base, justifyContent: "flex-end", alignItems: "flex-start" };
    case "bottom-left":
      return { ...base, justifyContent: "flex-start", alignItems: "flex-end" };
    case "bottom-right":
      return { ...base, justifyContent: "flex-end", alignItems: "flex-end" };
  }
}

function renderHighlightedTitle(
  text: string,
  highlightWord: string | undefined,
  accentColor: string,
): React.ReactNode {
  if (!highlightWord || !highlightWord.trim()) {
    return text;
  }
  const escaped = highlightWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, i) =>
    part.toLowerCase() === highlightWord.toLowerCase() ? (
      <span
        key={i}
        style={{
          color: accentColor,
          textShadow: `0 0 28px ${accentColor}66`,
        }}
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

const SingleOverlay: React.FC<{
  overlay: SceneOverlay;
  durationInFrames: number;
  brand: BrandTheme;
}> = ({ overlay, durationInFrames, brand }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const scale = getUiScale(width, height);
  const isPortrait = height > width;
  const accent = overlay.accentColor ?? brand.accentColor;

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150, mass: 0.85 },
  });

  const exitFrames = Math.min(Math.round(0.42 * fps), Math.floor(durationInFrames / 3));
  const exitProgress =
    exitFrames > 0
      ? interpolate(
          frame,
          [durationInFrames - exitFrames, durationInFrames],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.65, 0, 0.35, 1),
          },
        )
      : 0;
  const exitOpacity = 1 - exitProgress;

  // Subtle living float so overlays glide smoothly instead of feeling static
  const liveFloatY = Math.sin((frame / fps) * 1.45) * (3.5 * scale);
  const exitLiftY = -exitProgress * (16 * scale);
  const exitScale = 1 - exitProgress * 0.03;

  let animOpacity = exitOpacity;
  const transformParts: string[] = [];

  switch (overlay.animation) {
    case "pop":
      animOpacity *= interpolate(enter, [0, 0.45], [0, 1], {
        extrapolateRight: "clamp",
      });
      transformParts.push(
        `translate3d(0, ${(liveFloatY + exitLiftY).toFixed(1)}px, 0)`,
        `scale(${(interpolate(enter, [0, 1], [0.88, 1]) * exitScale).toFixed(4)})`,
      );
      break;
    case "slide-up":
      animOpacity *= interpolate(enter, [0, 0.55], [0, 1], {
        extrapolateRight: "clamp",
      });
      transformParts.push(
        `translate3d(0, ${(interpolate(enter, [0, 1], [44 * scale, 0]) + liveFloatY + exitLiftY).toFixed(1)}px, 0)`,
        `scale(${exitScale.toFixed(4)})`,
      );
      break;
    case "slide-left":
      animOpacity *= interpolate(enter, [0, 0.55], [0, 1], {
        extrapolateRight: "clamp",
      });
      transformParts.push(
        `translate3d(${interpolate(enter, [0, 1], [-58 * scale, 0]).toFixed(1)}px, ${(liveFloatY + exitLiftY).toFixed(1)}px, 0)`,
        `scale(${exitScale.toFixed(4)})`,
      );
      break;
    case "fade":
      animOpacity *= interpolate(frame, [0, Math.round(0.45 * fps)], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      });
      transformParts.push(
        `translate3d(0, ${(liveFloatY + exitLiftY).toFixed(1)}px, 0)`,
        `scale(${exitScale.toFixed(4)})`,
      );
      break;
    case "scale":
      animOpacity *= interpolate(enter, [0, 0.45], [0, 1], {
        extrapolateRight: "clamp",
      });
      transformParts.push(
        `translate3d(0, ${(liveFloatY + exitLiftY).toFixed(1)}px, 0)`,
        `scale(${(interpolate(enter, [0, 1], [1.12, 1]) * exitScale).toFixed(4)})`,
      );
      break;
    case "none":
      break;
  }

  const animTransform = transformParts.join(" ");

  const pos = overlay.position ?? getDefaultPosition(overlay.type, isPortrait);
  const wrapperStyle = getPositionWrapperStyle(pos, isPortrait, scale);

  const renderContent = (): React.ReactNode => {
    switch (overlay.type) {
      case "hook": {
        const isGlass = overlay.variant === "glass";
        return (
          <div
            style={{
              maxWidth: isPortrait ? "96%" : "82%",
              textAlign: "center",
              padding: isGlass
                ? `${Math.round(32 * scale)}px ${Math.round(42 * scale)}px`
                : `${Math.round(16 * scale)}px`,
              borderRadius: isGlass ? Math.round(28 * scale) : 0,
              backgroundColor: isGlass ? "rgba(9, 9, 11, 0.72)" : "transparent",
              border: isGlass ? "1px solid rgba(255,255,255,0.16)" : "none",
              boxShadow: isGlass ? "0 24px 60px rgba(0,0,0,0.45)" : "none",
            }}
          >
            {overlay.eyebrow ? (
              <div
                style={{
                  display: "inline-block",
                  padding: `${Math.round(8 * scale)}px ${Math.round(20 * scale)}px`,
                  borderRadius: 9999,
                  backgroundColor: `${brand.primaryColor}33`,
                  border: `1.5px solid ${brand.primaryColor}`,
                  color: "#FFFFFF",
                  fontFamily: brand.displayFont,
                  fontSize: Math.round(22 * scale),
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  marginBottom: Math.round(20 * scale),
                }}
              >
                {overlay.eyebrow}
              </div>
            ) : null}
            {overlay.title ? (
              <div
                style={{
                  fontFamily: brand.displayFont,
                  fontSize: Math.round((isPortrait ? 78 : 84) * scale),
                  fontWeight: 900,
                  lineHeight: 1.04,
                  letterSpacing: "-0.03em",
                  color: brand.textColor,
                  textShadow: "0 8px 32px rgba(0,0,0,0.75)",
                }}
              >
                {renderHighlightedTitle(
                  overlay.title,
                  overlay.highlightWord,
                  accent,
                )}
              </div>
            ) : null}
            {overlay.subtitle ? (
              <div
                style={{
                  marginTop: Math.round(22 * scale),
                  fontFamily: brand.bodyFont,
                  fontSize: Math.round((isPortrait ? 32 : 34) * scale),
                  fontWeight: 500,
                  lineHeight: 1.35,
                  color: "#E4E4E7",
                  textShadow: "0 4px 18px rgba(0,0,0,0.8)",
                }}
              >
                {overlay.subtitle}
              </div>
            ) : null}
          </div>
        );
      }

      case "title-card": {
        const lineProgress = interpolate(frame, [4, 24], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
        return (
          <div
            style={{
              maxWidth: isPortrait ? "92%" : "78%",
              textAlign: "center",
              padding: `${Math.round(44 * scale)}px ${Math.round(56 * scale)}px`,
              borderRadius: Math.round(28 * scale),
              background:
                "linear-gradient(145deg, rgba(24,24,27,0.86) 0%, rgba(9,9,11,0.92) 100%)",
              border: "1px solid rgba(255,255,255,0.14)",
              boxShadow: "0 30px 90px rgba(0,0,0,0.6)",
            }}
          >
            {overlay.eyebrow ? (
              <div
                style={{
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(20 * scale),
                  fontWeight: 700,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: accent,
                  marginBottom: Math.round(14 * scale),
                }}
              >
                {overlay.eyebrow}
              </div>
            ) : null}
            {overlay.title ? (
              <div
                style={{
                  fontFamily: brand.displayFont,
                  fontSize: Math.round((isPortrait ? 64 : 74) * scale),
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: "-0.025em",
                  color: brand.textColor,
                }}
              >
                {renderHighlightedTitle(
                  overlay.title,
                  overlay.highlightWord,
                  accent,
                )}
              </div>
            ) : null}
            <div
              style={{
                width: `${Math.round(140 * scale * lineProgress)}px`,
                height: Math.max(4, Math.round(5 * scale)),
                borderRadius: 9999,
                margin: `${Math.round(24 * scale)}px auto`,
                background: `linear-gradient(90deg, ${brand.primaryColor}, ${brand.secondaryColor}, ${accent})`,
              }}
            />
            {overlay.subtitle ? (
              <div
                style={{
                  fontFamily: brand.bodyFont,
                  fontSize: Math.round(28 * scale),
                  fontWeight: 500,
                  color: brand.mutedTextColor,
                  lineHeight: 1.4,
                }}
              >
                {overlay.subtitle}
              </div>
            ) : null}
          </div>
        );
      }

      case "lower-third": {
        const barGrow = spring({
          frame,
          fps,
          config: { damping: 18, stiffness: 180 },
        });
        return (
          <div
            style={{
              display: "flex",
              alignItems: "stretch",
              backgroundColor: "rgba(9, 9, 11, 0.86)",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: Math.round(16 * scale),
              overflow: "hidden",
              boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
              maxWidth: isPortrait ? "92%" : "58%",
            }}
          >
            <div
              style={{
                width: Math.max(8, Math.round(10 * scale)),
                background: `linear-gradient(180deg, ${brand.primaryColor}, ${accent})`,
                transform: `scaleY(${barGrow.toFixed(3)})`,
                transformOrigin: "bottom",
              }}
            />
            <div
              style={{
                padding: `${Math.round(18 * scale)}px ${Math.round(30 * scale)}px`,
              }}
            >
              {overlay.eyebrow ? (
                <div
                  style={{
                    fontFamily: brand.monoFont,
                    fontSize: Math.round(16 * scale),
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: accent,
                    marginBottom: Math.round(4 * scale),
                  }}
                >
                  {overlay.eyebrow}
                </div>
              ) : null}
              <div
                style={{
                  fontFamily: brand.displayFont,
                  fontSize: Math.round(34 * scale),
                  fontWeight: 800,
                  color: "#FFFFFF",
                  lineHeight: 1.15,
                }}
              >
                {overlay.title ?? "Speaker Name"}
              </div>
              {overlay.subtitle ? (
                <div
                  style={{
                    marginTop: Math.round(4 * scale),
                    fontFamily: brand.bodyFont,
                    fontSize: Math.round(22 * scale),
                    fontWeight: 500,
                    color: brand.mutedTextColor,
                  }}
                >
                  {overlay.subtitle}
                </div>
              ) : null}
            </div>
          </div>
        );
      }

      case "stat-card": {
        const target = overlay.value ?? 100;
        const countProgress = interpolate(frame, [4, Math.min(36, durationInFrames - 6)], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
        const currentVal = target * countProgress;
        const formatted = Number.isInteger(target)
          ? Math.round(currentVal).toLocaleString("en-US")
          : currentVal.toFixed(1);

        return (
          <div
            style={{
              minWidth: Math.round((isPortrait ? 520 : 480) * scale),
              maxWidth: "90%",
              padding: `${Math.round(34 * scale)}px ${Math.round(44 * scale)}px`,
              borderRadius: Math.round(28 * scale),
              background:
                "linear-gradient(155deg, rgba(24,24,27,0.92) 0%, rgba(9,9,11,0.96) 100%)",
              border: `1.5px solid ${accent}66`,
              boxShadow: `0 24px 70px rgba(0,0,0,0.55), 0 0 40px ${accent}22`,
              textAlign: "center",
            }}
          >
            {overlay.eyebrow ? (
              <div
                style={{
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(18 * scale),
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: brand.mutedTextColor,
                  marginBottom: Math.round(10 * scale),
                }}
              >
                {overlay.eyebrow}
              </div>
            ) : null}
            <div
              style={{
                fontFamily: brand.displayFont,
                fontSize: Math.round((isPortrait ? 104 : 112) * scale),
                fontWeight: 900,
                lineHeight: 1,
                letterSpacing: "-0.04em",
                color: accent,
                textShadow: `0 0 36px ${accent}55`,
              }}
            >
              {overlay.prefix ?? ""}
              {formatted}
              {overlay.suffix ?? ""}
            </div>
            {overlay.title ? (
              <div
                style={{
                  marginTop: Math.round(14 * scale),
                  fontFamily: brand.displayFont,
                  fontSize: Math.round(30 * scale),
                  fontWeight: 700,
                  color: brand.textColor,
                }}
              >
                {overlay.title}
              </div>
            ) : null}
            {overlay.trend ? (
              <div
                style={{
                  display: "inline-block",
                  marginTop: Math.round(14 * scale),
                  padding: `${Math.round(6 * scale)}px ${Math.round(16 * scale)}px`,
                  borderRadius: 9999,
                  backgroundColor: "rgba(34, 197, 94, 0.18)",
                  border: "1px solid rgba(34, 197, 94, 0.5)",
                  color: "#4ADE80",
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(20 * scale),
                  fontWeight: 700,
                }}
              >
                {overlay.trend}
              </div>
            ) : null}
          </div>
        );
      }

      case "callout": {
        return (
          <div
            style={{
              maxWidth: isPortrait ? "92%" : "52%",
              padding: `${Math.round(22 * scale)}px ${Math.round(30 * scale)}px`,
              borderRadius: Math.round(20 * scale),
              backgroundColor: "rgba(15, 15, 20, 0.9)",
              border: `1.5px solid ${accent}88`,
              boxShadow: "0 18px 46px rgba(0,0,0,0.5)",
            }}
          >
            {overlay.eyebrow ? (
              <div
                style={{
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(16 * scale),
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: accent,
                  marginBottom: Math.round(6 * scale),
                }}
              >
                {overlay.eyebrow}
              </div>
            ) : null}
            {overlay.title ? (
              <div
                style={{
                  fontFamily: brand.displayFont,
                  fontSize: Math.round(30 * scale),
                  fontWeight: 800,
                  color: "#FFFFFF",
                  lineHeight: 1.2,
                }}
              >
                {overlay.title}
              </div>
            ) : null}
            {overlay.body ? (
              <div
                style={{
                  marginTop: Math.round(8 * scale),
                  fontFamily: brand.bodyFont,
                  fontSize: Math.round(22 * scale),
                  color: "#D4D4D8",
                  lineHeight: 1.4,
                }}
              >
                {overlay.body}
              </div>
            ) : null}
          </div>
        );
      }

      case "checklist": {
        const items = overlay.items ?? [];
        return (
          <div
            style={{
              width: isPortrait ? "94%" : "68%",
              padding: `${Math.round(32 * scale)}px ${Math.round(38 * scale)}px`,
              borderRadius: Math.round(26 * scale),
              backgroundColor: "rgba(12, 12, 16, 0.9)",
              border: "1px solid rgba(255,255,255,0.14)",
              boxShadow: "0 24px 64px rgba(0,0,0,0.55)",
            }}
          >
            {overlay.title ? (
              <div
                style={{
                  fontFamily: brand.displayFont,
                  fontSize: Math.round(38 * scale),
                  fontWeight: 900,
                  color: "#FFFFFF",
                  marginBottom: Math.round(22 * scale),
                }}
              >
                {overlay.title}
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: Math.round(16 * scale),
              }}
            >
              {items.map((item, idx) => {
                const itemDelay = Math.round((0.25 + idx * 0.35) * fps);
                const itemSpring = spring({
                  frame: Math.max(0, frame - itemDelay),
                  fps,
                  config: { damping: 16, stiffness: 220 },
                });
                const isVisible = frame >= itemDelay;
                return (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: Math.round(16 * scale),
                      opacity: isVisible ? itemSpring : 0,
                      transform: `translateX(${interpolate(itemSpring, [0, 1], [-24 * scale, 0]).toFixed(1)}px)`,
                    }}
                  >
                    <div
                      style={{
                        width: Math.round(36 * scale),
                        height: Math.round(36 * scale),
                        borderRadius: Math.round(10 * scale),
                        backgroundColor: accent,
                        color: "#09090B",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: brand.displayFont,
                        fontWeight: 900,
                        fontSize: Math.round(22 * scale),
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </div>
                    <div
                      style={{
                        fontFamily: brand.bodyFont,
                        fontSize: Math.round(28 * scale),
                        fontWeight: 600,
                        color: "#F4F4F5",
                        lineHeight: 1.25,
                      }}
                    >
                      {item}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case "code-block": {
        const lines = (overlay.code ?? "").split("\n");
        const highlights = new Set(overlay.highlightLines ?? []);
        return (
          <div
            style={{
              width: isPortrait ? "95%" : "78%",
              borderRadius: Math.round(20 * scale),
              backgroundColor: "#0D1117",
              border: "1px solid rgba(255,255,255,0.16)",
              overflow: "hidden",
              boxShadow: "0 28px 75px rgba(0,0,0,0.65)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: `${Math.round(14 * scale)}px ${Math.round(22 * scale)}px`,
                backgroundColor: "#161B22",
                borderBottom: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div style={{ display: "flex", gap: Math.round(10 * scale) }}>
                <span style={{ width: 13 * scale, height: 13 * scale, borderRadius: 99, backgroundColor: "#FF5F56" }} />
                <span style={{ width: 13 * scale, height: 13 * scale, borderRadius: 99, backgroundColor: "#FFBD2E" }} />
                <span style={{ width: 13 * scale, height: 13 * scale, borderRadius: 99, backgroundColor: "#27C93F" }} />
              </div>
              <div
                style={{
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(18 * scale),
                  color: "#8B949E",
                  fontWeight: 600,
                }}
              >
                {overlay.title ?? overlay.language ?? "code"}
              </div>
            </div>
            <div
              style={{
                padding: `${Math.round(24 * scale)}px ${Math.round(26 * scale)}px`,
                fontFamily: brand.monoFont,
                fontSize: Math.round((isPortrait ? 22 : 24) * scale),
                lineHeight: 1.55,
              }}
            >
              {lines.map((line, i) => {
                const lineNum = i + 1;
                const isHl = highlights.has(lineNum);
                return (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      gap: Math.round(18 * scale),
                      backgroundColor: isHl ? `${accent}24` : "transparent",
                      borderLeft: isHl
                        ? `4px solid ${accent}`
                        : "4px solid transparent",
                      padding: `2px ${Math.round(10 * scale)}px`,
                      borderRadius: 6,
                    }}
                  >
                    <span
                      style={{
                        color: "#484F58",
                        minWidth: Math.round(28 * scale),
                        textAlign: "right",
                        userSelect: "none",
                      }}
                    >
                      {lineNum}
                    </span>
                    <span
                      style={{
                        color: isHl ? "#FFFFFF" : "#C9D1D9",
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word",
                      }}
                    >
                      {line || " "}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case "social-card": {
        return (
          <div
            style={{
              width: isPortrait ? "92%" : "62%",
              padding: `${Math.round(28 * scale)}px ${Math.round(34 * scale)}px`,
              borderRadius: Math.round(24 * scale),
              backgroundColor: "rgba(24, 24, 27, 0.94)",
              border: "1px solid rgba(255,255,255,0.16)",
              boxShadow: "0 24px 64px rgba(0,0,0,0.58)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: Math.round(16 * scale),
                marginBottom: Math.round(18 * scale),
              }}
            >
              <div
                style={{
                  width: Math.round(54 * scale),
                  height: Math.round(54 * scale),
                  borderRadius: 9999,
                  background: `linear-gradient(135deg, ${brand.primaryColor}, ${brand.secondaryColor})`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: brand.displayFont,
                  fontWeight: 900,
                  fontSize: Math.round(24 * scale),
                  color: "#FFFFFF",
                }}
              >
                {(overlay.authorName ?? "A").slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div
                  style={{
                    fontFamily: brand.displayFont,
                    fontSize: Math.round(24 * scale),
                    fontWeight: 800,
                    color: "#FFFFFF",
                  }}
                >
                  {overlay.authorName ?? "Creator"}
                </div>
                {overlay.authorHandle ? (
                  <div
                    style={{
                      fontFamily: brand.bodyFont,
                      fontSize: Math.round(18 * scale),
                      color: brand.mutedTextColor,
                    }}
                  >
                    {overlay.authorHandle}
                  </div>
                ) : null}
              </div>
            </div>
            <div
              style={{
                fontFamily: brand.bodyFont,
                fontSize: Math.round(28 * scale),
                fontWeight: 500,
                color: "#FAFAFA",
                lineHeight: 1.4,
              }}
            >
              {overlay.body ?? overlay.title ?? ""}
            </div>
            {overlay.metricText ? (
              <div
                style={{
                  marginTop: Math.round(18 * scale),
                  paddingTop: Math.round(14 * scale),
                  borderTop: "1px solid rgba(255,255,255,0.1)",
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(18 * scale),
                  color: accent,
                  fontWeight: 700,
                }}
              >
                {overlay.metricText}
              </div>
            ) : null}
          </div>
        );
      }

      case "cta": {
        const pulse = 1 + 0.03 * Math.sin((frame / fps) * Math.PI * 3);
        return (
          <div
            style={{
              maxWidth: isPortrait ? "92%" : "72%",
              textAlign: "center",
              padding: `${Math.round(38 * scale)}px ${Math.round(48 * scale)}px`,
              borderRadius: Math.round(30 * scale),
              background:
                "linear-gradient(145deg, rgba(24,24,27,0.92), rgba(9,9,11,0.96))",
              border: `1.5px solid ${brand.primaryColor}88`,
              boxShadow: "0 28px 80px rgba(0,0,0,0.65)",
            }}
          >
            {overlay.eyebrow ? (
              <div
                style={{
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(18 * scale),
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: accent,
                  marginBottom: Math.round(10 * scale),
                }}
              >
                {overlay.eyebrow}
              </div>
            ) : null}
            {overlay.title ? (
              <div
                style={{
                  fontFamily: brand.displayFont,
                  fontSize: Math.round((isPortrait ? 56 : 62) * scale),
                  fontWeight: 900,
                  lineHeight: 1.08,
                  color: "#FFFFFF",
                }}
              >
                {overlay.title}
              </div>
            ) : null}
            {overlay.subtitle ? (
              <div
                style={{
                  marginTop: Math.round(14 * scale),
                  fontFamily: brand.bodyFont,
                  fontSize: Math.round(26 * scale),
                  color: brand.mutedTextColor,
                }}
              >
                {overlay.subtitle}
              </div>
            ) : null}
            <div
              style={{
                display: "inline-block",
                marginTop: Math.round(28 * scale),
                padding: `${Math.round(18 * scale)}px ${Math.round(42 * scale)}px`,
                borderRadius: 9999,
                background: `linear-gradient(90deg, ${brand.primaryColor}, ${brand.secondaryColor})`,
                color: "#FFFFFF",
                fontFamily: brand.displayFont,
                fontSize: Math.round(28 * scale),
                fontWeight: 800,
                transform: `scale(${pulse.toFixed(4)})`,
                boxShadow: `0 12px 32px ${brand.primaryColor}66`,
              }}
            >
              {overlay.buttonText ?? "Subscribe & Follow"}
            </div>
          </div>
        );
      }

      case "image-overlay": {
        if (!overlay.imageSrc) {
          return null;
        }
        return (
          <div
            style={{
              width: `${overlay.imageWidthPct ?? 65}%`,
              borderRadius: Math.round(20 * scale),
              overflow: "hidden",
              border: "1.5px solid rgba(255,255,255,0.2)",
              boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
            }}
          >
            <Img
              src={resolveMediaSrc(overlay.imageSrc)}
              style={{ width: "100%", height: "auto", display: "block" }}
            />
          </div>
        );
      }

      case "editorial-text": {
        const isLight = overlay.theme === "light";
        const useSerif = Boolean(overlay.serif);
        const inkColor = isLight ? "#111827" : "#F8FAFC";
        const subColor = isLight ? "#4B5563" : "#CBD5E1";
        const markerColor = overlay.accentColor ?? (isLight ? "#C7D2FE" : `${brand.primaryColor}88`);
        const markerProgress = interpolate(frame, [6, 26], [0, 100], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
        const fontFamily = useSerif
          ? "'Georgia', 'Times New Roman', serif"
          : brand.displayFont;

        const renderEditorialHighlight = (text: string) => {
          if (!overlay.highlightWord?.trim()) return text;
          const escaped = overlay.highlightWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const parts = text.split(new RegExp(`(${escaped})`, "gi"));
          return parts.map((part, idx) =>
            part.toLowerCase() === overlay.highlightWord?.toLowerCase() ? (
              <span
                key={idx}
                style={{
                  position: "relative",
                  display: "inline-block",
                  padding: `0 ${Math.round(12 * scale)}px`,
                  borderRadius: Math.round(10 * scale),
                  background: `linear-gradient(90deg, ${markerColor} ${markerProgress.toFixed(1)}%, transparent ${markerProgress.toFixed(1)}%)`,
                  color: isLight ? "#1E1B4B" : "#FFFFFF",
                }}
              >
                {part}
              </span>
            ) : (
              <React.Fragment key={idx}>{part}</React.Fragment>
            ),
          );
        };

        return (
          <div
            style={{
              maxWidth: isPortrait ? "94%" : "78%",
              textAlign: "center",
              padding: `${Math.round(24 * scale)}px ${Math.round(32 * scale)}px`,
            }}
          >
            {overlay.eyebrow ? (
              <div
                style={{
                  display: "inline-block",
                  padding: `${Math.round(6 * scale)}px ${Math.round(16 * scale)}px`,
                  borderRadius: 9999,
                  backgroundColor: isLight
                    ? "rgba(17, 24, 39, 0.07)"
                    : "rgba(255, 255, 255, 0.1)",
                  color: isLight ? "#4F46E5" : accent,
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(18 * scale),
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  marginBottom: Math.round(18 * scale),
                }}
              >
                {overlay.eyebrow}
              </div>
            ) : null}
            {overlay.title ? (
              <div
                style={{
                  fontFamily,
                  fontSize: Math.round((isPortrait ? 66 : 78) * scale),
                  fontWeight: useSerif ? 600 : 800,
                  fontStyle: useSerif ? "italic" : "normal",
                  lineHeight: 1.12,
                  letterSpacing: useSerif ? "-0.01em" : "-0.03em",
                  color: inkColor,
                  textShadow: isLight ? "none" : "0 8px 34px rgba(0,0,0,0.65)",
                }}
              >
                {renderEditorialHighlight(overlay.title)}
              </div>
            ) : null}
            {overlay.subtitle ? (
              <div
                style={{
                  marginTop: Math.round(20 * scale),
                  fontFamily: useSerif ? "'Georgia', serif" : brand.bodyFont,
                  fontSize: Math.round((isPortrait ? 30 : 32) * scale),
                  fontWeight: 500,
                  lineHeight: 1.4,
                  color: subColor,
                }}
              >
                {overlay.subtitle}
              </div>
            ) : null}
          </div>
        );
      }

      case "phone-mockup": {
        const isLight = overlay.theme === "light";
        const src = overlay.mediaSrc ?? overlay.imageSrc;
        const isVideo =
          overlay.mediaType === "video" ||
          Boolean(src && /\.(mp4|webm|mov)$/i.test(src));
        const tilt = interpolate(enter, [0, 1], [10, 0]);
        const phoneW = Math.round((isPortrait ? 380 : 310) * scale);
        const phoneH = Math.round(phoneW * 1.92);

        return (
          <div
            style={{
              display: "flex",
              flexDirection: isPortrait ? "column" : "row",
              alignItems: "center",
              justifyContent: "center",
              gap: Math.round((isPortrait ? 28 : 56) * scale),
              maxWidth: "94%",
            }}
          >
            {/* iPhone Device Frame */}
            <div
              style={{
                width: phoneW,
                height: phoneH,
                borderRadius: Math.round(46 * scale),
                padding: Math.round(12 * scale),
                background: "linear-gradient(145deg, #27272A, #09090B)",
                boxShadow:
                  "0 30px 75px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.18)",
                transform: `perspective(1200px) rotateY(${tilt.toFixed(2)}deg)`,
                flexShrink: 0,
                position: "relative",
              }}
            >
              {/* Dynamic Island */}
              <div
                style={{
                  position: "absolute",
                  top: Math.round(22 * scale),
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: Math.round(92 * scale),
                  height: Math.round(22 * scale),
                  borderRadius: 99,
                  backgroundColor: "#000000",
                  zIndex: 5,
                }}
              />
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: Math.round(36 * scale),
                  overflow: "hidden",
                  background: `linear-gradient(160deg, ${brand.primaryColor}, ${brand.secondaryColor})`,
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {src ? (
                  isVideo ? (
                    <Video
                      src={resolveMediaSrc(src)}
                      muted
                      loop
                      objectFit="cover"
                      style={{
                        width: "100%",
                        height: "100%",
                      }}
                    />
                  ) : (
                    <Img
                      src={resolveMediaSrc(src)}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  )
                ) : (
                  <div
                    style={{
                      padding: Math.round(24 * scale),
                      textAlign: "center",
                      color: "#FFFFFF",
                      fontFamily: brand.displayFont,
                      fontWeight: 800,
                      fontSize: Math.round(26 * scale),
                    }}
                  >
                    {overlay.eyebrow ?? "REELS PREVIEW"}
                  </div>
                )}
              </div>
            </div>

            {/* Companion Copy Block */}
            {overlay.title || overlay.subtitle ? (
              <div
                style={{
                  maxWidth: isPortrait ? "92%" : Math.round(540 * scale),
                  textAlign: isPortrait ? "center" : "left",
                }}
              >
                {overlay.eyebrow ? (
                  <div
                    style={{
                      fontFamily: brand.monoFont,
                      fontSize: Math.round(18 * scale),
                      fontWeight: 700,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: isLight ? "#4F46E5" : accent,
                      marginBottom: Math.round(10 * scale),
                    }}
                  >
                    {overlay.eyebrow}
                  </div>
                ) : null}
                {overlay.title ? (
                  <div
                    style={{
                      fontFamily: brand.displayFont,
                      fontSize: Math.round((isPortrait ? 48 : 58) * scale),
                      fontWeight: 900,
                      lineHeight: 1.08,
                      letterSpacing: "-0.03em",
                      color: isLight ? "#111827" : "#FFFFFF",
                    }}
                  >
                    {renderHighlightedTitle(
                      overlay.title,
                      overlay.highlightWord,
                      isLight ? "#4F46E5" : accent,
                    )}
                  </div>
                ) : null}
                {overlay.subtitle ? (
                  <div
                    style={{
                      marginTop: Math.round(14 * scale),
                      fontFamily: brand.bodyFont,
                      fontSize: Math.round(24 * scale),
                      lineHeight: 1.4,
                      color: isLight ? "#4B5563" : "#D4D4D8",
                    }}
                  >
                    {overlay.subtitle}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      }

      case "browser-mockup": {
        const isLight = overlay.theme === "light";
        const src = overlay.mediaSrc ?? overlay.imageSrc;
        const isVideo =
          overlay.mediaType === "video" ||
          Boolean(src && /\.(mp4|webm|mov)$/i.test(src));
        const tilt = interpolate(enter, [0, 1], [6, 0]);

        return (
          <div
            style={{
              width: isPortrait ? "94%" : "78%",
              borderRadius: Math.round(22 * scale),
              overflow: "hidden",
              backgroundColor: isLight ? "#FFFFFF" : "#11131A",
              border: isLight
                ? "1px solid rgba(15,23,42,0.12)"
                : "1px solid rgba(255,255,255,0.16)",
              boxShadow: "0 32px 90px rgba(0,0,0,0.42)",
              transform: `perspective(1200px) rotateX(${tilt.toFixed(2)}deg)`,
            }}
          >
            {/* Browser Top Chrome */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: Math.round(14 * scale),
                padding: `${Math.round(14 * scale)}px ${Math.round(20 * scale)}px`,
                backgroundColor: isLight ? "#F3F4F6" : "#181B24",
                borderBottom: isLight
                  ? "1px solid rgba(15,23,42,0.08)"
                  : "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <div style={{ display: "flex", gap: Math.round(8 * scale) }}>
                <span style={{ width: 12 * scale, height: 12 * scale, borderRadius: 99, backgroundColor: "#FF5F56" }} />
                <span style={{ width: 12 * scale, height: 12 * scale, borderRadius: 99, backgroundColor: "#FFBD2E" }} />
                <span style={{ width: 12 * scale, height: 12 * scale, borderRadius: 99, backgroundColor: "#27C93F" }} />
              </div>
              <div
                style={{
                  flex: 1,
                  padding: `${Math.round(6 * scale)}px ${Math.round(16 * scale)}px`,
                  borderRadius: 999,
                  backgroundColor: isLight ? "#FFFFFF" : "rgba(255,255,255,0.06)",
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(16 * scale),
                  color: isLight ? "#6B7280" : "#9CA3AF",
                  textAlign: "center",
                }}
              >
                {overlay.url ?? "studio.remotion.ai"}
              </div>
            </div>

            {/* Browser Viewport */}
            {src ? (
              <div style={{ width: "100%", aspectRatio: "16 / 9", overflow: "hidden" }}>
                {isVideo ? (
                  <Video
                    src={resolveMediaSrc(src)}
                    muted
                    loop
                    objectFit="cover"
                    style={{ width: "100%", height: "100%" }}
                  />
                ) : (
                  <Img
                    src={resolveMediaSrc(src)}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: `${Math.round(42 * scale)}px ${Math.round(44 * scale)}px`,
                  textAlign: "left",
                }}
              >
                {overlay.eyebrow ? (
                  <div
                    style={{
                      fontFamily: brand.monoFont,
                      fontSize: Math.round(16 * scale),
                      fontWeight: 700,
                      color: brand.primaryColor,
                      textTransform: "uppercase",
                      letterSpacing: "0.12em",
                      marginBottom: Math.round(10 * scale),
                    }}
                  >
                    {overlay.eyebrow}
                  </div>
                ) : null}
                <div
                  style={{
                    fontFamily: brand.displayFont,
                    fontSize: Math.round((isPortrait ? 38 : 48) * scale),
                    fontWeight: 900,
                    color: isLight ? "#111827" : "#FFFFFF",
                    lineHeight: 1.12,
                  }}
                >
                  {overlay.title ?? "AI Video Workspace"}
                </div>
                {overlay.body || overlay.subtitle ? (
                  <div
                    style={{
                      marginTop: Math.round(14 * scale),
                      fontFamily: brand.bodyFont,
                      fontSize: Math.round(24 * scale),
                      color: isLight ? "#4B5563" : "#A1A1AA",
                      lineHeight: 1.45,
                    }}
                  >
                    {overlay.body ?? overlay.subtitle}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        );
      }
    }
  };

  return (
    <div style={wrapperStyle}>
      <div
        style={{
          opacity: animOpacity,
          transform: animTransform || undefined,
          display: "flex",
          justifyContent: wrapperStyle.justifyContent,
          width: "100%",
        }}
      >
        {renderContent()}
      </div>
    </div>
  );
};

export const OverlayRenderer: React.FC<OverlayRendererProps> = ({
  overlays,
  sceneDurationFrames,
  brand,
}) => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {overlays.map((overlay, idx) => {
        const startFrame = Math.max(0, Math.round(overlay.startSec * fps));
        if (startFrame >= sceneDurationFrames) {
          return null;
        }
        const remaining = sceneDurationFrames - startFrame;
        const durationInFrames = overlay.durationSec
          ? Math.max(1, Math.min(remaining, Math.round(overlay.durationSec * fps)))
          : remaining;

        return (
          <Sequence
            key={overlay.id ?? `overlay-${idx}`}
            from={startFrame}
            durationInFrames={durationInFrames}
            name={`Overlay: ${overlay.type}`}
          >
            <SingleOverlay
              overlay={overlay}
              durationInFrames={durationInFrames}
              brand={brand}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
