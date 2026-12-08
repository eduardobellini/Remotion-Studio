import React, { useMemo, useState } from "react";

interface CurveGraphProps {
  sceneProgress: number; // 0..1 within current scene
  accentColor?: string;
}

type CurvePreset = "spring" | "cinematic" | "whip" | "bounce";

const PRESETS: Record<
  CurvePreset,
  { label: string; d: string; evalY: (t: number) => number }
> = {
  spring: {
    label: "Spring Pop",
    d: "M 14 106 C 36 106, 44 10, 118 22 C 154 28, 176 20, 236 22",
    evalY: (t) => 1 - Math.exp(-6.2 * t) * Math.cos(10 * t),
  },
  cinematic: {
    label: "Cinematic",
    d: "M 14 106 C 85 106, 130 22, 236 22",
    evalY: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  },
  whip: {
    label: "Whip Fast",
    d: "M 14 106 C 30 106, 45 22, 236 22",
    evalY: (t) => 1 - Math.pow(1 - t, 4),
  },
  bounce: {
    label: "Bounce",
    d: "M 14 106 C 48 106, 62 12, 114 26 C 148 36, 166 16, 236 22",
    evalY: (t) => 1 - Math.exp(-4.5 * t) * Math.cos(13 * t),
  },
};

export const CurveGraph: React.FC<CurveGraphProps> = ({
  sceneProgress,
  accentColor = "#6366F1",
}) => {
  const [preset, setPreset] = useState<CurvePreset>("spring");
  const active = PRESETS[preset];

  const dot = useMemo(() => {
    const t = Math.max(0, Math.min(1, sceneProgress));
    const yNorm = Math.max(-0.15, Math.min(1.18, active.evalY(t)));
    return {
      x: 14 + t * 222,
      y: 106 - yNorm * 84,
    };
  }, [active, sceneProgress]);

  return (
    <div
      data-cursor-target="curve-graph"
      style={{
        background: "#0a0a10",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 10,
        padding: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <span
          style={{
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#a1a1aa",
          }}
        >
          Curva de Animação
        </span>
        <div style={{ display: "flex", gap: 4 }}>
          {(Object.keys(PRESETS) as CurvePreset[]).map((key) => (
            <button
              key={key}
              onClick={() => setPreset(key)}
              style={{
                padding: "2px 6px",
                borderRadius: 5,
                border:
                  preset === key
                    ? `1px solid ${accentColor}`
                    : "1px solid rgba(255,255,255,0.1)",
                background:
                  preset === key ? `${accentColor}30` : "rgba(255,255,255,0.03)",
                color: preset === key ? "#fff" : "#a1a1aa",
                fontSize: 9.5,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <svg
        width="100%"
        height="118"
        viewBox="0 0 250 120"
        style={{ display: "block" }}
      >
        {/* Grid */}
        {[22, 50, 78, 106].map((y) => (
          <line
            key={y}
            x1={14}
            y1={y}
            x2={236}
            y2={y}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={1}
          />
        ))}
        {[14, 70, 125, 180, 236].map((x) => (
          <line
            key={x}
            x1={x}
            y1={12}
            x2={x}
            y2={108}
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={1}
          />
        ))}

        {/* Bezier guide handles */}
        <line
          x1={14}
          y1={106}
          x2={56}
          y2={24}
          stroke="rgba(236,72,153,0.4)"
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        <circle cx={56} cy={24} r={3.5} fill="#EC4899" />

        {/* Curve stroke */}
        <path
          d={active.d}
          fill="none"
          stroke={accentColor}
          strokeWidth={2.5}
          strokeLinecap="round"
        />

        {/* Animated Playhead Dot */}
        <line
          x1={dot.x}
          y1={12}
          x2={dot.x}
          y2={108}
          stroke="rgba(244,63,94,0.45)"
          strokeWidth={1}
        />
        <circle
          cx={dot.x}
          cy={dot.y}
          r={5}
          fill="#F43F5E"
          stroke="#FFFFFF"
          strokeWidth={1.8}
        />
      </svg>
    </div>
  );
};
