import React, { useMemo } from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type {
  BrandTheme,
  CaptionWord,
  CaptionsConfig,
} from "../../schema/project";
import { getUiScale } from "../../utils/timeline";

interface CaptionEngineProps {
  config: CaptionsConfig;
  brand: BrandTheme;
}

interface CaptionGroup {
  words: CaptionWord[];
  startSec: number;
  endSec: number;
}

function buildCaptionGroups(
  words: CaptionWord[],
  maxWordsPerGroup: number,
): CaptionGroup[] {
  if (words.length === 0) {
    return [];
  }
  const groups: CaptionGroup[] = [];
  let current: CaptionWord[] = [];

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const prev = current[current.length - 1];
    const hasPause = prev && word.startSec - prev.endSec > 0.45;
    const prevEndedSentence = prev && /[.!?][”"']?$/.test(prev.text.trim());

    if (
      current.length > 0 &&
      (current.length >= maxWordsPerGroup || hasPause || prevEndedSentence)
    ) {
      groups.push({
        words: current,
        startSec: current[0].startSec,
        endSec: current[current.length - 1].endSec,
      });
      current = [];
    }
    current.push(word);
  }

  if (current.length > 0) {
    groups.push({
      words: current,
      startSec: current[0].startSec,
      endSec: current[current.length - 1].endSec,
    });
  }

  return groups;
}

export const CaptionEngine: React.FC<CaptionEngineProps> = ({
  config,
  brand,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const groups = useMemo(
    () => buildCaptionGroups(config.words, config.maxWordsPerGroup),
    [config.words, config.maxWordsPerGroup],
  );

  if (!config.enabled || groups.length === 0) {
    return null;
  }

  const currentSec = frame / fps;
  const activeGroup = groups.find(
    (g) => currentSec >= g.startSec && currentSec <= g.endSec + 0.14,
  );

  if (!activeGroup) {
    return null;
  }

  const scale = getUiScale(width, height);
  const isPortrait = height > width;
  const highlightColor = config.highlightColor ?? brand.accentColor;

  const groupStartFrame = Math.round(activeGroup.startSec * fps);
  const localGroupFrame = Math.max(0, frame - groupStartFrame);
  const enterSpring = spring({
    frame: localGroupFrame,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.6 },
  });

  // Safe positioning (keeps clear of TikTok/Reels bottom UI in 9:16!)
  let positionStyle: React.CSSProperties;
  if (config.position === "center") {
    positionStyle = {
      top: "50%",
      transform: "translateY(-50%)",
    };
  } else if (config.position === "upper-third") {
    positionStyle = {
      top: isPortrait ? "24%" : "18%",
    };
  } else {
    positionStyle = {
      bottom: isPortrait ? "22%" : "8.5%",
    };
  }

  const baseFontSize =
    config.fontSize ??
    Math.round(
      (config.style === "cinema"
        ? isPortrait
          ? 44
          : 38
        : config.style === "minimal"
          ? isPortrait
            ? 50
            : 42
          : isPortrait
            ? 68
            : 54) * scale,
    );

  const shouldUppercase =
    config.uppercase ??
    (config.style === "hormozi" || config.style === "mrbeast");

  const containerTransform =
    config.style === "cinema" || config.style === "typewriter"
      ? undefined
      : `scale(${interpolate(enterSpring, [0, 1], [0.88, 1]).toFixed(4)})`;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: isPortrait ? "6%" : "10%",
          right: isPortrait ? "15%" : "10%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          ...positionStyle,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "baseline",
            columnGap: `${Math.round(baseFontSize * 0.46)}px`,
            rowGap: `${Math.round(baseFontSize * 0.14)}px`,
            maxWidth: "100%",
            transform: containerTransform,
            padding:
              config.style === "minimal"
                ? `${Math.round(14 * scale)}px ${Math.round(28 * scale)}px`
                : config.style === "cinema"
                  ? `${Math.round(10 * scale)}px ${Math.round(24 * scale)}px`
                  : config.style === "typewriter"
                    ? `${Math.round(12 * scale)}px ${Math.round(24 * scale)}px`
                    : `${Math.round(8 * scale)}px ${Math.round(16 * scale)}px`,
            borderRadius:
              config.style === "minimal"
                ? Math.round(20 * scale)
                : config.style === "cinema" || config.style === "typewriter"
                  ? Math.round(10 * scale)
                  : 0,
            backgroundColor:
              config.style === "minimal"
                ? "rgba(9, 9, 11, 0.78)"
                : config.style === "cinema"
                  ? "rgba(0, 0, 0, 0.72)"
                  : config.style === "typewriter"
                    ? "rgba(9, 9, 11, 0.88)"
                    : "transparent",
            border:
              config.style === "minimal"
                ? "1px solid rgba(255,255,255,0.14)"
                : config.style === "typewriter"
                  ? `1px solid ${highlightColor}66`
                  : "none",
            boxShadow:
              config.style === "minimal"
                ? "0 12px 36px rgba(0,0,0,0.45)"
                : "none",
          }}
        >
          {activeGroup.words.map((word, idx) => {
            const nextWord = activeGroup.words[idx + 1];
            const effectiveEnd = nextWord
              ? Math.min(word.endSec, nextWord.startSec)
              : word.endSec + 0.08;
            const isActive =
              currentSec >= word.startSec && currentSec < effectiveEnd;
            const isPast = currentSec >= effectiveEnd;
            const wordStartFrame = Math.round(word.startSec * fps);
            const wordSpring = spring({
              frame: Math.max(0, frame - wordStartFrame),
              fps,
              config: { damping: 12, stiffness: 320, mass: 0.5 },
            });

            if (config.style === "typewriter" && currentSec < word.startSec) {
              return null;
            }

            const displayText = shouldUppercase
              ? word.text.toUpperCase()
              : word.text;

            let wordStyle: React.CSSProperties = {
              fontFamily:
                config.style === "typewriter"
                  ? brand.monoFont
                  : brand.displayFont,
              fontSize: baseFontSize,
              lineHeight: 1.12,
              fontWeight:
                config.style === "cinema" || config.style === "minimal"
                  ? 700
                  : 900,
              letterSpacing:
                config.style === "hormozi" || config.style === "mrbeast"
                  ? "-0.02em"
                  : "0em",
              display: "inline-block",
              whiteSpace: "pre",
            };

            if (config.style === "hormozi") {
              const wordScale = isActive
                ? interpolate(wordSpring, [0, 1], [1.12, 1.05])
                : 1;
              wordStyle = {
                ...wordStyle,
                color:
                  isActive || word.emphasis ? highlightColor : "#FFFFFF",
                transform: `scale(${wordScale.toFixed(3)})`,
                WebkitTextStroke: `${Math.max(2, Math.round(baseFontSize * 0.07))}px #000000`,
                paintOrder: "stroke fill",
                textShadow: `0 ${Math.round(6 * scale)}px ${Math.round(16 * scale)}px rgba(0,0,0,0.85)`,
              };
            } else if (config.style === "mrbeast") {
              const popScale = isActive
                ? interpolate(wordSpring, [0, 1], [1.26, 1.1])
                : 1;
              const pillBg = isActive
                ? highlightColor
                : word.emphasis
                  ? brand.secondaryColor
                  : "transparent";
              wordStyle = {
                ...wordStyle,
                color: isActive ? "#09090B" : "#FFFFFF",
                backgroundColor: pillBg,
                padding: isActive || word.emphasis ? `2px ${Math.round(12 * scale)}px` : "2px 2px",
                borderRadius: Math.round(12 * scale),
                transform: `scale(${popScale.toFixed(3)}) rotate(${isActive ? (idx % 2 === 0 ? -1.5 : 1.5) : 0}deg)`,
                textShadow: isActive
                  ? "none"
                  : `0 ${Math.round(4 * scale)}px 0 #000000, 0 ${Math.round(8 * scale)}px ${Math.round(18 * scale)}px rgba(0,0,0,0.8)`,
              };
            } else if (config.style === "karaoke-glow") {
              wordStyle = {
                ...wordStyle,
                color: isActive
                  ? highlightColor
                  : isPast
                    ? "#FFFFFF"
                    : "rgba(255,255,255,0.48)",
                textShadow: isActive
                  ? `0 0 ${Math.round(24 * scale)}px ${highlightColor}, 0 4px 14px rgba(0,0,0,0.85)`
                  : "0 4px 12px rgba(0,0,0,0.75)",
                transform: isActive
                  ? `scale(${interpolate(wordSpring, [0, 1], [1.14, 1.05]).toFixed(3)})`
                  : "scale(1)",
              };
            } else if (config.style === "minimal") {
              wordStyle = {
                ...wordStyle,
                color: isActive ? highlightColor : "#FAFAFA",
                opacity: isActive || isPast ? 1 : 0.65,
              };
            } else if (config.style === "cinema") {
              wordStyle = {
                ...wordStyle,
                fontWeight: 600,
                color: word.emphasis ? highlightColor : "#F4F4F5",
                textShadow: "0 2px 6px rgba(0,0,0,0.85)",
              };
            } else if (config.style === "typewriter") {
              wordStyle = {
                ...wordStyle,
                fontWeight: 700,
                color: isActive ? highlightColor : "#E4E4E7",
              };
            }

            return (
              <span key={`${word.startSec}-${idx}`} style={wordStyle}>
                {displayText}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
