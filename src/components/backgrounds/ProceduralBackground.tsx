import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type {
  BrandTheme,
  ProceduralBackground as ProceduralBgConfig,
} from "../../schema/project";
import { SpaceScene3D, type SpaceShot } from "../three/SpaceScene3D";
import { BusScene3D, type BusShot } from "../three/BusScene3D";
import { LockerScene3D, type LockerShot } from "../three/LockerScene3D";
import { LetterScene3D, type LetterShot } from "../three/LetterScene3D";
import { CidaScene3D, CidaShot } from "../three/CidaScene3D";
import { ElevatorScene3D, type ElevatorShot } from "../three/ElevatorScene3D";
import { Floor50Scene3D, type Floor50Shot } from "../three/Floor50Scene3D";
import { RobloxStepsScene3D, type RobloxStepsShot } from "../three/RobloxStepsScene3D";
import { RobloxLurkerScene3D, type RobloxLurkerShot } from "../three/RobloxLurkerScene3D";
import { RobloxLurkerV2Scene3D, type RobloxLurkerV2Shot } from "../three/RobloxLurkerV2Scene3D";
import { RobloxLurkerV3Scene3D, type RobloxLurkerV3Shot } from "../three/RobloxLurkerV3Scene3D";
import { ClockTownScene3D, type ClockTownShot } from "../three/ClockTownScene3D";
import { ComebackScene3D, type ComebackShot } from "../three/ComebackScene3D";
import { MillionScene3D, type MillionShot } from "../three/MillionScene3D";
import { FireflyScene3D, type FireflyShot } from "../three/FireflyScene3D";
import { MonsterScene3D, type MonsterShot } from "../three/MonsterScene3D";

interface ProceduralBackgroundProps {
  config?: ProceduralBgConfig;
  brand: BrandTheme;
  durationInFrames?: number;
}

const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  x: (i * 37 + 13) % 100,
  y: (i * 53 + 7) % 100,
  size: 4 + (i % 5) * 3.5,
  speedX: ((i % 7) - 3) * 0.8,
  speedY: -1.2 - (i % 4) * 0.6,
  opacity: 0.16 + (i % 5) * 0.1,
}));

const SHARDS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  baseX: ((i * 41 + 19) % 88) + 6,
  baseY: ((i * 29 + 11) % 84) + 8,
  size: 18 + (i % 6) * 14,
  rotSpeed: (i % 2 === 0 ? 1 : -1) * (14 + (i % 5) * 8),
  floatAmp: 12 + (i % 4) * 9,
  floatFreq: 0.55 + (i % 5) * 0.16,
  phase: i * 1.13,
  depth: 0.45 + (i % 5) * 0.14,
}));

interface Facet {
  coords: Array<[number, number]>;
  depth: number;
  fill: string;
  stroke: string;
}

function buildGlobeFacets(
  rotY: number,
  tiltX: number,
  radius: number,
  cx: number,
  cy: number,
): Facet[] {
  const latSteps = 10;
  const lonSteps = 18;
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const cosX = Math.cos(tiltX);
  const sinX = Math.sin(tiltX);

  const project = (lat: number, lon: number) => {
    const x0 = Math.cos(lat) * Math.cos(lon);
    const y0 = Math.sin(lat);
    const z0 = Math.cos(lat) * Math.sin(lon);

    // Rotate around Y
    const x1 = x0 * cosY + z0 * sinY;
    const z1 = -x0 * sinY + z0 * cosY;
    const y1 = y0;

    // Tilt around X
    const y2 = y1 * cosX - z1 * sinX;
    const z2 = y1 * sinX + z1 * cosX;
    const x2 = x1;

    const persp = 1 / (1 - z2 * 0.18);
    return {
      x: cx + x2 * radius * persp,
      y: cy - y2 * radius * persp,
      z: z2,
      nx: x2,
      ny: y2,
      nz: z2,
    };
  };

  const facets: Facet[] = [];
  const lx = -0.42;
  const ly = 0.55;
  const lz = 0.72;

  for (let i = 0; i < latSteps; i++) {
    const lat0 = -Math.PI / 2 + (i / latSteps) * Math.PI;
    const lat1 = -Math.PI / 2 + ((i + 1) / latSteps) * Math.PI;
    const midLat = (lat0 + lat1) * 0.5;

    for (let j = 0; j < lonSteps; j++) {
      const lon0 = (j / lonSteps) * Math.PI * 2;
      const lon1 = ((j + 1) / lonSteps) * Math.PI * 2;
      const midLon = (lon0 + lon1) * 0.5;

      const p00 = project(lat0, lon0);
      const p10 = project(lat1, lon0);
      const p11 = project(lat1, lon1);
      const p01 = project(lat0, lon1);

      const avgZ = (p00.z + p10.z + p11.z + p01.z) * 0.25;
      if (avgZ < -0.05) {
        continue;
      }

      const avgNx = (p00.nx + p10.nx + p11.nx + p01.nx) * 0.25;
      const avgNy = (p00.ny + p10.ny + p11.ny + p01.ny) * 0.25;
      const avgNz = (p00.nz + p10.nz + p11.nz + p01.nz) * 0.25;
      const diffuse = Math.max(0.14, avgNx * lx + avgNy * ly + avgNz * lz);

      const landSignal =
        Math.sin(midLon * 2.1 + 0.6) * Math.cos(midLat * 2.3) +
        0.5 * Math.cos(midLon * 3.7 - midLat * 1.9);
      const isPolar = Math.abs(midLat) > 1.18;
      const isLand = !isPolar && landSignal > 0.22;

      let r: number;
      let g: number;
      let b: number;
      if (isPolar) {
        r = Math.round(185 + 65 * diffuse);
        g = Math.round(215 + 38 * diffuse);
        b = Math.round(240 + 15 * diffuse);
      } else if (isLand) {
        const warm = landSignal > 0.58;
        r = Math.round((warm ? 215 : 72) * (0.45 + 0.65 * diffuse));
        g = Math.round((warm ? 142 : 162) * (0.45 + 0.65 * diffuse));
        b = Math.round((warm ? 76 : 118) * (0.45 + 0.65 * diffuse));
      } else {
        r = Math.round(24 + 46 * diffuse);
        g = Math.round(78 + 108 * diffuse);
        b = Math.round(158 + 92 * diffuse);
      }

      facets.push({
        depth: avgZ,
        coords: [
          [p00.x, p00.y],
          [p10.x, p10.y],
          [p11.x, p11.y],
          [p01.x, p01.y],
        ],
        fill: `rgb(${Math.min(255, r)}, ${Math.min(255, g)}, ${Math.min(255, b)})`,
        stroke: `rgba(255, 255, 255, ${(0.08 + diffuse * 0.14).toFixed(2)})`,
      });
    }
  }

  facets.sort((a, b) => a.depth - b.depth);
  return facets;
}

const GlobeCanvas: React.FC<{
  width: number;
  height: number;
  t: number;
  colorA: string;
  accentColor: string;
}> = ({ width, height, t, colorA, accentColor }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Render at crisp internal resolution capped to 960px on longest side for 60fps butter speed
  const renderScale = Math.min(1, 960 / Math.max(width, height));
  const cw = Math.round(width * renderScale);
  const ch = Math.round(height * renderScale);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, cw, ch);
    const cx = cw * 0.5;
    const cy = ch * 0.5;
    const radius = Math.min(cw, ch) * 0.33;

    // Atmospheric outer halo
    const grad = ctx.createRadialGradient(cx, cy, radius * 0.82, cx, cy, radius * 1.42);
    grad.addColorStop(0, `${colorA}70`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.42, 0, Math.PI * 2);
    ctx.fill();

    // Tilted orbital ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((-18 + Math.sin(t * 0.3) * 4) * Math.PI) / 180);
    ctx.strokeStyle = `${accentColor}66`;
    ctx.lineWidth = Math.max(1.2, 2 * renderScale);
    ctx.setLineDash([8 * renderScale, 8 * renderScale]);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.48, radius * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3D Low-Poly Sphere Facets
    const facets = buildGlobeFacets(
      t * 0.42,
      0.28 + Math.sin(t * 0.3) * 0.08,
      radius,
      cx,
      cy,
    );
    ctx.lineWidth = Math.max(0.75, renderScale);
    ctx.lineJoin = "round";
    for (let i = 0; i < facets.length; i++) {
      const f = facets[i];
      ctx.beginPath();
      ctx.moveTo(f.coords[0][0], f.coords[0][1]);
      ctx.lineTo(f.coords[1][0], f.coords[1][1]);
      ctx.lineTo(f.coords[2][0], f.coords[2][1]);
      ctx.lineTo(f.coords[3][0], f.coords[3][1]);
      ctx.closePath();
      ctx.fillStyle = f.fill;
      ctx.fill();
      ctx.strokeStyle = f.stroke;
      ctx.stroke();
    }
  }, [cw, ch, t, colorA, accentColor, renderScale]);

  return (
    <canvas
      ref={canvasRef}
      width={cw}
      height={ch}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
      }}
    />
  );
};

export const ProceduralBackground: React.FC<ProceduralBackgroundProps> = ({
  config,
  brand,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  if (config?.preset === "space-3d") {
    return <SpaceScene3D shot={(config.shot ?? "devour") as SpaceShot} durationInFrames={durationInFrames} />;
  }
  if (config?.preset === "bus-3d") {
    return (
      <BusScene3D
        shot={(config.shot ?? "bus-ext-rain") as BusShot}
        durationInFrames={durationInFrames}
        faces={config.faces}
        talk={config.talk}
        beats={config.beats}
      />
    );
  }

  if (config?.preset === "marmita-3d") {
    return <CidaScene3D shot={(config.shot ?? "hall-mat") as CidaShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} />;
  }

  if (config?.preset === "letter-3d") {
    return <LetterScene3D shot={(config.shot ?? "lib-wide") as LetterShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }
  if (config?.preset === "locker-3d") {
    return <LockerScene3D shot={(config.shot ?? "hall-wide") as LockerShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }
  if (config?.preset === "elevator-3d") {
    return <ElevatorScene3D shot={(config.shot ?? "ext-panel") as ElevatorShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }
  if (config?.preset === "floor50-3d") {
    return <Floor50Scene3D shot={(config.shot ?? "f50-display-24") as Floor50Shot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }
  if (config?.preset === "roblox-steps-3d") {
    return <RobloxStepsScene3D shot={(config.shot ?? "rs-hook-chest") as RobloxStepsShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }
  if (config?.preset === "roblox-lurker-3d") {
    return <RobloxLurkerScene3D shot={(config.shot ?? "rl-hook-street") as RobloxLurkerShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }
  if (config?.preset === "roblox-lurker-v2-3d") {
    return <RobloxLurkerV2Scene3D shot={(config.shot ?? "lv2-store-walk") as RobloxLurkerV2Shot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }
  if (config?.preset === "roblox-lurker-v3-3d") {
    return <RobloxLurkerV3Scene3D shot={(config.shot ?? "lv3-street-walk") as RobloxLurkerV3Shot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }

  if (config?.preset === "clock-town-3d") {
    return <ClockTownScene3D shot={(config.shot ?? "ct-tower") as ClockTownShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }

  if (config?.preset === "comeback-3d") {
    return <ComebackScene3D shot={(config.shot ?? "cb-school") as ComebackShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }

  if (config?.preset === "monster-3d") {
    return <MonsterScene3D shot={(config.shot ?? "mb-hook") as MonsterShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }
  if (config?.preset === "firefly-3d") {
    return <FireflyScene3D shot={(config.shot ?? "ff-hook") as FireflyShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }

  if (config?.preset === "million-3d") {
    return <MillionScene3D shot={(config.shot ?? "ms-hook") as MillionShot} durationInFrames={durationInFrames} faces={config.faces} beats={config.beats} talk={config.talk} />;
  }

  const preset = config?.preset ?? "mesh-gradient";
  const colorA = config?.colorA ?? brand.primaryColor;
  const colorB = config?.colorB ?? brand.secondaryColor;
  const colorC = config?.colorC ?? brand.backgroundColor;
  const speed = config?.speed ?? 1;

  const t = (frame / fps) * speed;

  if (preset === "solid") {
    return <AbsoluteFill style={{ backgroundColor: colorC }} />;
  }

  if (preset === "editorial-paper") {
    const paperBg = config?.colorC ?? "#F6F5F0";
    const glow1 = config?.colorA ?? "#6366F1";
    const glow2 = config?.colorB ?? "#F59E0B";
    const gx = 20 + Math.sin(t * 0.5) * 14;
    const gy = 22 + Math.cos(t * 0.4) * 10;

    return (
      <AbsoluteFill style={{ backgroundColor: paperBg, overflow: "hidden" }}>
        <AbsoluteFill
          style={{
            backgroundImage: `
              radial-gradient(circle at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, ${glow1}1F 0%, transparent 48%),
              radial-gradient(circle at ${(85 - gx * 0.3).toFixed(1)}% ${(80 - gy * 0.3).toFixed(1)}%, ${glow2}22 0%, transparent 52%)
            `,
          }}
        />
        <AbsoluteFill
          style={{
            backgroundImage:
              "radial-gradient(rgba(15, 23, 42, 0.1) 1.25px, transparent 1.25px)",
            backgroundSize: "34px 34px",
          }}
        />
      </AbsoluteFill>
    );
  }

  if (preset === "globe-3d") {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: "#040712",
          backgroundImage: `radial-gradient(circle at 50% 50%, ${colorA}38 0%, #050918 48%, #020308 100%)`,
          overflow: "hidden",
        }}
      >
        {/* Starfield */}
        {PARTICLES.map((p) => (
          <div
            key={p.id}
            style={{
              position: "absolute",
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: Math.max(2, p.size * 0.35),
              height: Math.max(2, p.size * 0.35),
              borderRadius: 99,
              backgroundColor: "#FFFFFF",
              opacity: 0.22 + 0.35 * Math.abs(Math.sin(t * 1.4 + p.id)),
            }}
          />
        ))}

        {/* High-FPS Deterministic 2D Canvas 3D Globe */}
        <GlobeCanvas
          width={width}
          height={height}
          t={t}
          colorA={colorA}
          accentColor={brand.accentColor}
        />
      </AbsoluteFill>
    );
  }

  if (preset === "cinema-shards") {
    const beamX = 50 + Math.sin(t * 0.35) * 12;
    return (
      <AbsoluteFill
        style={{
          backgroundColor: "#04081A",
          backgroundImage: `
            radial-gradient(ellipse 80% 60% at ${beamX.toFixed(1)}% 20%, ${colorA}55 0%, transparent 65%),
            radial-gradient(circle at 50% 82%, ${colorB}44 0%, transparent 58%)
          `,
          overflow: "hidden",
        }}
      >
        {/* Volumetric Diagonal Light Shafts (pure soft gradient — zero GPU blur cost) */}
        <div
          style={{
            position: "absolute",
            inset: "-20%",
            background: `linear-gradient(${118 + Math.sin(t * 0.25) * 6}deg, transparent 16%, rgba(147,197,253,0.06) 34%, rgba(147,197,253,0.16) 47%, rgba(255,255,255,0.2) 51%, rgba(147,197,253,0.1) 58%, transparent 76%)`,
          }}
        />

        {/* Luminous Floating 3D Crystal Shards */}
        {SHARDS.map((s) => {
          const yOffset = Math.sin(t * s.floatFreq + s.phase) * s.floatAmp;
          const xOffset = Math.cos(t * s.floatFreq * 0.7 + s.phase) * (s.floatAmp * 0.5);
          const rot = s.phase * 40 + t * s.rotSpeed;
          const glint = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.6 + s.phase));

          return (
            <div
              key={s.id}
              style={{
                position: "absolute",
                left: `${s.baseX}%`,
                top: `${s.baseY}%`,
                width: s.size,
                height: s.size * 1.45,
                transform: `translate3d(${xOffset.toFixed(1)}px, ${yOffset.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) skewY(14deg)`,
                clipPath: "polygon(50% 0%, 100% 38%, 74% 100%, 16% 84%, 0% 28%)",
                background: `linear-gradient(145deg, rgba(255,255,255,${(0.75 * glint).toFixed(2)}) 0%, ${colorA}CC 45%, ${colorB}88 100%)`,
                opacity: s.depth * 0.88,
              }}
            />
          );
        })}

        {/* Horizon Glow (pure radial gradient — zero GPU blur cost) */}
        <div
          style={{
            position: "absolute",
            left: "8%",
            right: "8%",
            bottom: "9%",
            height: 26,
            borderRadius: 99,
            background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255,255,255,0.72) 0%, ${colorA}66 42%, transparent 76%)`,
            opacity: 0.85,
          }}
        />
      </AbsoluteFill>
    );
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
        const px = (((p.x + t * p.speedX * 4) % 110) + 110) % 110 - 5;
        const py = (((p.y + t * p.speedY * 4) % 110) + 110) % 110 - 5;
        const color =
          p.id % 3 === 0 ? colorA : p.id % 3 === 1 ? colorB : brand.accentColor;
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
