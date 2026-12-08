import {
  TimelineProjectSchema,
  type TimelineProject,
} from "../schema/project";

interface RspackRequireContext {
  keys(): string[];
  (id: string): unknown;
}

declare const require: {
  context(
    directory: string,
    useSubdirectories?: boolean,
    regExp?: RegExp,
  ): RspackRequireContext;
};

export interface LiveProjectEntry {
  id: string;
  fileName: string;
  project: TimelineProject;
}

function toCompositionId(fileName: string): string {
  const base = fileName
    .replace(/^\.\//, "")
    .replace(/\.json$/i, "")
    .replace(/[^a-zA-Z0-9-]/g, "-");
  return `Project-${base}`;
}

/**
 * Dynamically loads all JSON files inside `projects/*.json` via Rspack's static
 * `require.context`. Whenever an AI or user creates or edits a project JSON,
 * Remotion Studio hot-reloads the composition in real time.
 */
export function loadLiveProjects(): LiveProjectEntry[] {
  const entries: LiveProjectEntry[] = [];

  try {
    const ctx = require.context("../../projects", false, /\.json$/);
    const keys = ctx.keys().sort();

    for (const key of keys) {
      try {
        const mod = ctx(key);
        const raw =
          mod && typeof mod === "object" && "default" in mod
            ? (mod as { default: unknown }).default
            : mod;
        const parsed = TimelineProjectSchema.safeParse(raw);
        if (parsed.success) {
          entries.push({
            id: toCompositionId(key),
            fileName: key.replace(/^\.\//, ""),
            project: parsed.data,
          });
        }
      } catch {
        // Ignore transient JSON/schema errors while an AI is mid-edit
      }
    }
  } catch {
    // Fallback if not running under Rspack/Webpack
  }

  return entries;
}
