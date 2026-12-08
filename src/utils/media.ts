import { staticFile } from "remotion";
import type { SfxPreset } from "../schema/project";

const SFX_PRESET_MAP: Record<Exclude<SfxPreset, "none">, string> = {
  whoosh: "sfx/whoosh.wav",
  "whoosh-soft": "sfx/whoosh-soft.wav",
  pop: "sfx/pop.wav",
  ding: "sfx/ding.wav",
  riser: "sfx/riser.wav",
  click: "sfx/click.wav",
  boom: "sfx/boom.wav",
  chime: "sfx/chime.wav",
};

export function isRemoteUrl(src: string): boolean {
  return (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("data:") ||
    src.startsWith("blob:")
  );
}

export function resolveMediaSrc(src: string): string {
  if (!src) {
    return "";
  }
  if (isRemoteUrl(src)) {
    return src;
  }
  const normalized = src.replace(/^\/+/, "").replace(/^public\//, "");
  return staticFile(normalized);
}

export function resolveSfxSrc(srcOrPreset: string): string | null {
  if (!srcOrPreset || srcOrPreset === "none") {
    return null;
  }
  if (srcOrPreset in SFX_PRESET_MAP) {
    const presetPath =
      SFX_PRESET_MAP[srcOrPreset as Exclude<SfxPreset, "none">];
    return staticFile(presetPath);
  }
  return resolveMediaSrc(srcOrPreset);
}
