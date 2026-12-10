# Agent Instructions — Remotion AI Video Studio

When asked to create a short video, edit a long video, add captions, cut silences, or render videos in this repository:

1. **Read `AI_EDITOR_GUIDE.md` and `VIRAL_PLAYBOOK.md` first** for the full editing workflow, viral storytelling formula, ElevenLabs narration settings (`generations_count: 1`, `eleven_scribe_v1`), short-form/long-form directing standards, and component reference.
2. **Prefer the Declarative Timeline Engine** (`projects/*.json` validated by `src/schema/project.ts` and `schemas/project.schema.json`) over writing one-off React compositions from scratch.
3. **Use the built-in AI Studio CLI** (`npm run studio -- <command>`):
   - `probe <file>` — inspect media resolution, fps, duration, audio.
   - `detect-silences <file>` — find dead air & generate jump-cut segments.
   - `auto-cut <public/video.mp4>` — automatically cut silences and build an edited project JSON.
   - `clip <public/video.mp4> --start=S --end=E --format=short-9x16` — slice highlights from long videos into vertical Shorts.
   - `import-captions <file.srt|vtt|json> --into=projects/<name>.json` — import word-level synced captions.
   - `create <preset> <name>` — scaffold a new project (`short-viral`, `short-podcast`, `long-youtube`, `long-tutorial`, `square-promo`).
   - `validate <project.json>` — validate schema, local asset paths, and pacing warnings.
   - `preview <project.json> --count=4 --safe-zones` — render PNG keyframes to `out/previews/` for visual inspection before final render.
   - `render <project.json> --quality=draft|medium|high` — render MP4 output.
4. **Always build rich scenes, real action & reactive storytelling (not just editing)**: For animated/3D stories, never summarize an action (like a chase or escape) in 1 static shot or on an empty backdrop. Always design a multi-location progression (3–5 detailed micro-environments with props like cars, alleys, dumpsters, signs, puddles, furniture), show physical character reactions (running across moving scenery, sweat drops, trembling hands, looking back as something happens), and narrate live reactive decisions (see `VIRAL_PLAYBOOK.md` 10.12).
5. **Always make videos fluid (Zero Hard Cuts)**: Always keep `flow.enabled: true` (`cameraDrift: 0.45–0.65`) and use smooth overlapping transitions (`0.75s–1.0s`, e.g. `morph-zoom`, `cross-blur`, `whip-left`, `whip-right`, `whip-up`, `smooth-fade`) between every scene (animated stories are the exception: `smooth-fade` 0.3s almost everywhere, only 1 whip + 1 hard cut + 1 flash, and no transition/overlay SFX — see the validated recipe in `VIRAL_PLAYBOOK.md` 10.15).
6. **Always run Visual QA**: validate the JSON, render preview frames with `--safe-zones`, inspect the PNG images visually, fix any overlap/framing issues, then render the final MP4.
7. **Media placement**: All local videos, images, audio, and voiceovers referenced by a project must live inside `public/`. Built-in SFX (`whoosh`, `whoosh-soft`, `pop`, `ding`, `riser`, `click`, `boom`, `chime`) are already in `public/sfx/`.
8. After modifying any TypeScript/React code under `src/`, run `npm run lint` and verify zero errors.
