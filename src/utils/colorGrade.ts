import type { ColorGradePreset, LookConfig } from "../schema/project";

interface GradeFilter {
  cssFilter: string;
  tintOverlay?: string;
  blendMode?: React.CSSProperties["mixBlendMode"];
}

const PRESET_GRADES: Record<ColorGradePreset, GradeFilter> = {
  none: {
    cssFilter: "",
  },
  cinematic: {
    cssFilter: "contrast(1.1) saturate(1.12) brightness(0.97)",
    tintOverlay:
      "linear-gradient(135deg, rgba(14, 116, 144, 0.14) 0%, rgba(234, 88, 12, 0.1) 100%)",
    blendMode: "soft-light",
  },
  "warm-film": {
    cssFilter: "contrast(1.06) saturate(1.08) sepia(0.14) brightness(1.02)",
    tintOverlay: "rgba(251, 191, 36, 0.08)",
    blendMode: "soft-light",
  },
  noir: {
    cssFilter: "grayscale(1) contrast(1.28) brightness(0.95)",
  },
  "vibrant-shorts": {
    cssFilter: "contrast(1.12) saturate(1.28) brightness(1.03)",
  },
  "clean-tech": {
    cssFilter: "contrast(1.06) saturate(1.04) brightness(1.01)",
    tintOverlay:
      "linear-gradient(180deg, rgba(59, 130, 246, 0.08) 0%, rgba(99, 102, 241, 0.06) 100%)",
    blendMode: "screen",
  },
  "moody-dark": {
    cssFilter: "contrast(1.18) saturate(0.85) brightness(0.9)",
    tintOverlay: "rgba(15, 23, 42, 0.2)",
    blendMode: "multiply",
  },
  vintage: {
    cssFilter: "sepia(0.28) contrast(0.96) saturate(0.88) brightness(1.02)",
    tintOverlay: "rgba(180, 83, 9, 0.08)",
    blendMode: "overlay",
  },
};

export function buildColorGradeStyle(look: LookConfig): {
  filter: string | undefined;
  tintOverlay?: string;
  blendMode?: React.CSSProperties["mixBlendMode"];
} {
  const preset = PRESET_GRADES[look.preset];
  const parts: string[] = [];

  if (preset.cssFilter) {
    parts.push(preset.cssFilter);
  }
  if (Math.abs(look.brightness - 1) > 0.001) {
    parts.push(`brightness(${look.brightness.toFixed(3)})`);
  }
  if (Math.abs(look.contrast - 1) > 0.001) {
    parts.push(`contrast(${look.contrast.toFixed(3)})`);
  }
  if (Math.abs(look.saturation - 1) > 0.001) {
    parts.push(`saturate(${look.saturation.toFixed(3)})`);
  }

  return {
    filter: parts.length > 0 ? parts.join(" ") : undefined,
    tintOverlay: preset.tintOverlay,
    blendMode: preset.blendMode,
  };
}
