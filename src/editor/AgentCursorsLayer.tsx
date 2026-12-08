import React, { useEffect, useState } from "react";
import type { AgentCursorState } from "./types";

interface AgentCursorsLayerProps {
  cursors: AgentCursorState[];
}

interface ResolvedCursor {
  cursor: AgentCursorState;
  x: number;
  y: number;
  visible: boolean;
}

function resolveTargetPosition(
  target: string,
  offsetX: number,
  offsetY: number,
  agentIndex: number,
): { x: number; y: number } {
  const safeOffsetX = Math.max(0.08, Math.min(0.92, offsetX));
  const safeOffsetY = Math.max(0.15, Math.min(0.85, offsetY));

  const selector = `[data-cursor-target="${CSS.escape(target)}"]`;
  const el =
    document.querySelector(selector) ||
    (target.startsWith("scene:")
      ? document.querySelector('[data-cursor-target="track:scenes"]')
      : null) ||
    document.querySelector('[data-cursor-target="canvas"]');

  if (el) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: rect.left + rect.width * safeOffsetX,
        y: rect.top + rect.height * safeOffsetY,
      };
    }
  }

  return {
    x: window.innerWidth * (0.35 + agentIndex * 0.12),
    y: window.innerHeight * 0.42,
  };
}

export const AgentCursorsLayer: React.FC<AgentCursorsLayerProps> = ({
  cursors,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const [resolved, setResolved] = useState<ResolvedCursor[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const compute = () => {
      const next: ResolvedCursor[] = cursors.map((cursor, idx) => {
        const ageMs = Date.now() - cursor.updatedAt;
        const pos = resolveTargetPosition(
          cursor.target,
          cursor.offsetX,
          cursor.offsetY,
          idx,
        );
        return {
          cursor,
          x: pos.x,
          y: pos.y,
          visible: ageMs < 18000,
        };
      });
      setResolved(next);
    };

    compute();
    const raf = window.requestAnimationFrame(compute);
    window.addEventListener("resize", compute);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", compute);
    };
  }, [cursors, now]);

  return (
    <div className="cursors-layer" aria-hidden="true">
      {resolved.map(({ cursor, x, y, visible }) => {
        const ageMs = now - cursor.updatedAt;
        const showRipple = cursor.clicking && ageMs < 800;

        return (
          <div
            key={cursor.agentId}
            className="ai-cursor"
            style={{
              transform: `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`,
              opacity: visible ? 1 : 0,
              color: cursor.color,
            }}
          >
            {showRipple ? (
              <div
                key={`ripple-${cursor.updatedAt}`}
                className="cursor-ripple"
                style={{ borderColor: cursor.color }}
              />
            ) : null}

            {/* Crisp Figma-style SVG Mouse Pointer */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              style={{
                filter: `drop-shadow(0 3px 8px rgba(0,0,0,0.65)) drop-shadow(0 0 10px ${cursor.color}88)`,
              }}
            >
              <path
                d="M4.5 2.5L20.5 11.2L12.6 13.4L9.2 21L4.5 2.5Z"
                fill={cursor.color}
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>

            <div className="cursor-badge">
              <div
                className="cursor-name"
                style={{ backgroundColor: cursor.color }}
              >
                <span>{cursor.name}</span>
              </div>
              {cursor.action ? (
                <div className="cursor-action">{cursor.action}</div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};
