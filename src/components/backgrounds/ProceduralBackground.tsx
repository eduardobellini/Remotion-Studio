import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrandTheme, ProceduralBackground as ProceduralBgConfig } from "../../schema/project";

interface ProceduralBackgroundProps {
  config?: ProceduralBgConfig;
  brand: BrandTheme;
}

const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  x: ((i * 37 + 13) % 100),
  y: ((i * 53 + 7) % 100),
  size: 4 + (i % 5) * 3.5,
  speedX: ((i % 7) - 3) * 0.8,
  speedY: -1.2 - (i % 4) * 0.6,
  opacity: 0.16 + (i % 5) * 0.1,
}));

export const ProceduralBackground: React.FC<ProceduralBackgroundProps> = ({
  config,
  brand,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const preset = config?.preset ?? "mesh-gradient";
  const colorA = config?.colorA ?? brand.primaryColor;
  const colorB = config?.colorB ?? brand.secondaryColor;
  const colorC = config?.colorC ?? brand.backgroundColor;
  const speed = config?.speed ?? 1;

  const t = (frame / fps) * speed;

  if (preset === "solid") {
    return <AbsoluteFill style={{ backgroundColor: colorC }} />;
  }

  if (preset === "mesh-gradient") {
    const x1 = 22 + Math.sin(t * 0.55) * 16;
    const y1 = 24 + Math.cos(t * 0.42) * 14;
    const x2 = 78 + Math.cos(t * 0.48) * 15;
    const y2 = 72 + Math.sin(t * 0.62) * 16;
    const x3 = 50 + Math.sin(t * 0.35 + 1.4) * 20;
    const y3 = 48 + Math.cos(t * 0.5 + 0.7) * 18;

    return (
      <AbsoluteFill
        style={{
          backgroundColor: colorC,
          backgroundImage: `
            radial-gradient(circle at ${x1.toFixed(1)}% ${y1.toFixed(1)}%, ${colorA}55 0%, transparent 52%),
            radial-gradient(circle at ${x2.toFixed(1)}% ${y2.toFixed(1)}%, ${colorB}4A 0%, transparent 54%),
            radial-gradient(circle at ${x3.toFixed(1)}% ${y3.toFixed(1)}%, ${brand.accentColor}22 0%, transparent 45%)
          `,
        }}
      />
    );
  }

  if (preset === "aurora") {
    const shift1 = Math.sin(t * 0.45) * 18;
    const shift2 = Math.cos(t * 0.38) * 22;
    return (
      <AbsoluteFill style={{ backgroundColor: colorC, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            inset: "-25%",
            background: `linear-gradient(${125 + shift1}deg, transparent 15%, ${colorA}50 40%, ${colorB}45 60%, transparent 85%)`,
            transform: `translate3d(${shift2}%, ${shift1 * 0.5}%, 0) rotate(${shift1 * 0.4}deg)`,
            filter: "blur(90px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: "-20%",
            background: `radial-gradient(ellipse at ${50 - shift2 * 0.6}% 25%, ${brand.accentColor}30 0%, transparent 55%)`,
            filter: "blur(70px)",
          }}
        />
      </AbsoluteFill>
    );
  }

  if (preset === "dark-grid") {
    const gridOffset = (t * 28) % 64;
    const glowX = 50 + Math.sin(t * 0.4) * 20;
    const glowY = 35 + Math.cos(t * 0.35) * 14;

    return (
      <AbsoluteFill style={{ backgroundColor: colorC, overflow: "hidden" }}>
        <AbsoluteFill
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)
            `,
            backgroundSize: "64px 64px",
            backgroundPosition: `0px ${gridOffset.toFixed(1)}px`,
          }}
        />
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at ${glowX.toFixed(1)}% ${glowY.toFixed(1)}%, ${colorA}45 0%, ${colorB}20 38%, transparent 72%)`,
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 50%, transparent 45%, rgba(0,0,0,0.68) 100%)",
          }}
        />
      </AbsoluteFill>
    );
  }

  if (preset === "spotlight") {
    const cx = 50 + Math.sin(t * 0.45) * 14;
    const cy = 38 + Math.cos(t * 0.35) * 10;
    return (
      <AbsoluteFill
        style={{
          backgroundColor: colorC,
          backgroundImage: `
            radial-gradient(ellipse 68% 58% at ${cx.toFixed(1)}% ${cy.toFixed(1)}%, ${colorA}48 0%, ${colorA}15 40%, transparent 75%),
            radial-gradient(circle at 50% 100%, ${colorB}28 0%, transparent 55%)
          `,
        }}
      />
    );
  }

  // particles
  return (
    <AbsoluteFill
      style={{
        backgroundColor: colorC,
        backgroundImage: `radial-gradient(circle at 50% 35%, ${colorA}38 0%, transparent 65%)`,
        overflow: "hidden",
      }}
    >
      {PARTICLES.map((p) => {
        const px = ((p.x + t * p.speedX * 4) % 110 + 110) % 110 - 5;
        const py = ((p.y + t * p.speedY * 4) % 110 + 110) % 110 - 5;
        const color = p.id % 3 === 0 ? colorA : p.id % 3 === 1 ? colorB : brand.accentColor;
        return (
          <div
            key={p.id}
            style={{
              position: "absolute",
              left: `${px.toFixed(2)}%`,
              top: `${py.toFixed(2)}%`,
              width: p.size,
              height: p.size,
              borderRadius: "9999px",
              backgroundColor: color,
              opacity: p.opacity,
              boxShadow: `0 0 ${p.size * 3}px ${color}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
