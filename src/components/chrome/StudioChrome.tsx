import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { TimelineProject } from "../../schema/project";
import type { ComputedTimeline } from "../../utils/timeline";
import { getUiScale } from "../../utils/timeline";

interface StudioChromeProps {
  project: TimelineProject;
  timeline: ComputedTimeline;
}

const WAVEFORM_BARS = 36;

export const StudioChrome: React.FC<StudioChromeProps> = ({
  project,
  timeline,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = getUiScale(width, height);
  const isPortrait = height > width;

  const { chrome, brand, look } = project;
  const { totalDurationInFrames, chapters, speechWindows } = timeline;
  const globalProgress = Math.min(
    1,
    Math.max(0, frame / Math.max(1, totalDurationInFrames - 1)),
  );

  const isSpeechActive = speechWindows.some(
    (w) => frame >= w.startFrame && frame <= w.endFrame,
  );

  const activeChapter = chapters.find(
    (ch) => frame >= ch.startFrame && frame < ch.endFrame,
  );

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Vignette */}
      {look.vignette > 0 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 50%, transparent 48%, rgba(0, 0, 0, ${(look.vignette * 0.78).toFixed(3)}) 100%)`,
          }}
        />
      ) : null}

      {/* Deterministic Film Grain Overlay */}
      {look.filmGrain > 0 ? (
        <AbsoluteFill
          style={{
            opacity: look.filmGrain * 0.14,
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.6) 1px, transparent 0)",
            backgroundSize: `${Math.max(3, Math.round(4 * scale))}px ${Math.max(3, Math.round(4 * scale))}px`,
            backgroundPosition: `${(frame * 17) % 19}px ${(frame * 31) % 23}px`,
            mixBlendMode: "overlay",
          }}
        />
      ) : null}

      {/* Cinematic 2.39:1 Letterbox Bars (for 16:9 / 4K) */}
      {look.letterbox && !isPortrait ? (
        <>
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "11%",
              backgroundColor: "#000000",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: "11%",
              backgroundColor: "#000000",
            }}
          />
        </>
      ) : null}

      {/* YouTube-Style Chapter Progress Bar */}
      {chrome.showChapterBar && chapters.length > 0 ? (
        <div
          style={{
            position: "absolute",
            left: Math.round(44 * scale),
            right: Math.round(44 * scale),
            ...(chrome.chapterBarPosition === "top"
              ? { top: Math.round((isPortrait ? 100 : 28) * scale) }
              : { bottom: Math.round((isPortrait ? 130 : 26) * scale) }),
            display: "flex",
            flexDirection: "column",
            gap: Math.round(8 * scale),
          }}
        >
          <div
            style={{
              display: "flex",
              gap: Math.round(8 * scale),
              width: "100%",
            }}
          >
            {chapters.map((ch, idx) => {
              const weight = ch.durationInFrames / totalDurationInFrames;
              const chProgress = Math.min(
                1,
                Math.max(
                  0,
                  (frame - ch.startFrame) / Math.max(1, ch.durationInFrames),
                ),
              );
              const isCurrent = activeChapter?.title === ch.title;

              return (
                <div
                  key={`${ch.title}-${idx}`}
                  style={{
                    flex: weight,
                    display: "flex",
                    flexDirection: "column",
                    gap: Math.round(6 * scale),
                  }}
                >
                  <div
                    style={{
                      height: Math.max(5, Math.round(6 * scale)),
                      borderRadius: 9999,
                      backgroundColor: "rgba(255,255,255,0.22)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        transformOrigin: "left center",
                        transform: `scaleX(${chProgress.toFixed(4)})`,
                        background: isCurrent
                          ? `linear-gradient(90deg, ${brand.primaryColor}, ${brand.accentColor})`
                          : "rgba(255,255,255,0.8)",
                      }}
                    />
                  </div>
                  {!isPortrait || isCurrent ? (
                    <div
                      style={{
                        fontFamily: brand.monoFont,
                        fontSize: Math.round(14 * scale),
                        fontWeight: isCurrent ? 800 : 500,
                        color: isCurrent
                          ? "#FFFFFF"
                          : "rgba(255,255,255,0.55)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        textShadow: "0 2px 8px rgba(0,0,0,0.8)",
                      }}
                    >
                      {String(idx + 1).padStart(2, "0")} · {ch.title}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Continuous Sleek Progress Bar */}
      {chrome.showProgressBar ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            ...(chrome.progressBarPosition === "top"
              ? { top: 0 }
              : { bottom: 0 }),
            height: Math.max(6, Math.round(8 * scale)),
            backgroundColor: "rgba(255,255,255,0.16)",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              transformOrigin: "left center",
              transform: `scaleX(${globalProgress.toFixed(4)})`,
              background: `linear-gradient(90deg, ${brand.primaryColor}, ${brand.secondaryColor}, ${brand.accentColor})`,
            }}
          />
        </div>
      ) : null}

      {/* Watermark / Channel Handle */}
      {chrome.showWatermark && (brand.channelHandle || brand.channelName) ? (
        <div
          style={{
            position: "absolute",
            ...(chrome.watermarkPosition.includes("top")
              ? { top: Math.round((isPortrait ? 212 : 38) * scale) }
              : { bottom: Math.round((isPortrait ? 360 : 38) * scale) }),
            ...(chrome.watermarkPosition.includes("left")
              ? { left: Math.round((isPortrait ? 68 : 44) * scale) }
              : { right: Math.round((isPortrait ? 172 : 44) * scale) }),
            padding: `${Math.round(8 * scale)}px ${Math.round(16 * scale)}px`,
            borderRadius: 9999,
            backgroundColor: "rgba(9, 9, 11, 0.55)",
            border: "1px solid rgba(255,255,255,0.16)",
            fontFamily: brand.monoFont,
            fontSize: Math.round(18 * scale),
            fontWeight: 700,
            color: "rgba(255,255,255,0.86)",
          }}
        >
          {brand.channelHandle ?? brand.channelName}
        </div>
      ) : null}

      {/* Procedural Speech-Reactive Audio Waveform Visualizer */}
      {chrome.showWaveform ? (
        <div
          style={{
            position: "absolute",
            left: "12%",
            right: "12%",
            ...(chrome.waveformPosition === "top"
              ? { top: isPortrait ? "18%" : "12%" }
              : chrome.waveformPosition === "center"
                ? { top: "50%", transform: "translateY(-50%)" }
                : { bottom: isPortrait ? "34%" : "18%" }),
            height: Math.round(88 * scale),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: Math.round(7 * scale),
          }}
        >
          {Array.from({ length: WAVEFORM_BARS }, (_, i) => {
            const centerWeight =
              1 - Math.abs(i - WAVEFORM_BARS / 2) / (WAVEFORM_BARS / 2);
            const t = frame / fps;
            const wave =
              0.5 +
              0.3 * Math.sin(t * 9.5 + i * 0.65) +
              0.2 * Math.cos(t * 14.2 - i * 1.1);
            const activity = isSpeechActive ? 1 : 0.25;
            const barHeight =
              Math.max(10, Math.round(84 * scale * centerWeight * wave * activity));

            return (
              <div
                key={i}
                style={{
                  width: Math.max(5, Math.round(7 * scale)),
                  height: barHeight,
                  borderRadius: 9999,
                  background: `linear-gradient(180deg, ${brand.accentColor}, ${brand.primaryColor})`,
                  opacity: 0.88,
                }}
              />
            );
          })}
        </div>
      ) : null}

      {/* Safe Zone Visual Guide (AI & Human Visual QA Tool) */}
      {look.showSafeZones ? (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          {isPortrait ? (
            <>
              {/* Top status bar danger zone */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: "10%",
                  backgroundColor: "rgba(239, 68, 68, 0.22)",
                  borderBottom: "2px dashed #EF4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(20 * scale),
                  color: "#FCA5A5",
                  fontWeight: 700,
                }}
              >
                TOP UI ZONE (AVOID TEXT)
              </div>
              {/* Right TikTok/Reels/Shorts action buttons */}
              <div
                style={{
                  position: "absolute",
                  top: "42%",
                  right: 0,
                  width: "15%",
                  height: "36%",
                  backgroundColor: "rgba(239, 68, 68, 0.22)",
                  borderLeft: "2px dashed #EF4444",
                  borderTop: "2px dashed #EF4444",
                  borderBottom: "2px dashed #EF4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  writingMode: "vertical-rl",
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(18 * scale),
                  color: "#FCA5A5",
                  fontWeight: 700,
                }}
              >
                ICONS ZONE
              </div>
              {/* Bottom caption/description UI danger zone */}
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: "18%",
                  backgroundColor: "rgba(239, 68, 68, 0.22)",
                  borderTop: "2px dashed #EF4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(20 * scale),
                  color: "#FCA5A5",
                  fontWeight: 700,
                }}
              >
                BOTTOM PLATFORM UI (AVOID CAPTIONS HERE)
              </div>
              {/* Green Safe Content Box */}
              <div
                style={{
                  position: "absolute",
                  top: "10%",
                  bottom: "18%",
                  left: "6%",
                  right: "15%",
                  border: "2px solid rgba(34, 197, 94, 0.7)",
                }}
              />
            </>
          ) : (
            <>
              {/* 16:9 Action Safe (90%) */}
              <div
                style={{
                  position: "absolute",
                  inset: "5%",
                  border: "2px dashed rgba(234, 179, 8, 0.75)",
                }}
              />
              {/* 16:9 Title Safe (80%) */}
              <div
                style={{
                  position: "absolute",
                  inset: "10%",
                  border: "2px solid rgba(34, 197, 94, 0.75)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "10.5%",
                  left: "10.5%",
                  padding: "4px 10px",
                  backgroundColor: "rgba(34, 197, 94, 0.85)",
                  color: "#052E16",
                  fontFamily: brand.monoFont,
                  fontSize: Math.round(16 * scale),
                  fontWeight: 800,
                }}
              >
                TITLE SAFE (80%)
              </div>
            </>
          )}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
