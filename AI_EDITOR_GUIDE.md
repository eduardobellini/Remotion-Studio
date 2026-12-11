# AI Video Editor Playbook — Remotion Studio Pro

This studio is a **declarative, multi-track NLE (Non-Linear Video Editor)** built on Remotion 4 + Zod v4, designed so AI agents can direct, cut, caption, color-grade, and render **professional Short-Form (9:16)** and **Long-Form (16:9 / 4K)** videos without writing fragile boilerplate React code for every video.

> **Viral Storytelling, Voiceover (ElevenLabs) & Production Learnings**: Also consult `VIRAL_PLAYBOOK.md` whenever writing viral story scripts, generating PT-BR voiceovers (`Micael - Narrador`, `eleven_v4`, `generations_count: 1`, `eleven_scribe_v1`), framing vertical 3D/2D animations, or exporting deliverables (`-14 LUFS`, ASCII filenames).
>
> **Animation Direction (any animated video)**: consult `docs/base-conhecimento-animacao.md` (12 principles, lenses, three-point lighting with rim light, color, retention, sound design) and its studio translation in `VIRAL_PLAYBOOK.md` section 11. Act in key poses with `src/components/three/animKeys.ts`.

---

## 1. Golden AI Editing Loop (Always Follow)

1. **Inspect assets** (if editing existing footage/audio placed in `public/`):
   ```bash
   npm run studio -- probe public/raw-video.mp4
   ```
2. **Scaffold or Auto-Cut a Project JSON** inside `projects/`:
   - New Short from scratch:
     ```bash
     npm run studio -- create short-viral my-short --title="My Viral Short"
     ```
   - New Long-Form YouTube / Tutorial:
     ```bash
     npm run studio -- create long-youtube my-episode --title="Episode 01"
     ```
   - Auto-edit raw long recording (removes silences + adds punch-in jump cuts + lower third + chapters):
     ```bash
     npm run studio -- auto-cut public/raw-video.mp4 --name=episode-01 --format=long-16x9 --speaker="Name" --role="Host"
     ```
   - Slice a highlight from a long video into a 9:16 Short:
     ```bash
     npm run studio -- clip public/raw-video.mp4 --start=45 --end=78 --format=short-9x16 --name=short-01 --hook="The Secret Nobody Tells You"
     ```
3. **Import captions** from `.srt`, `.vtt`, or Whisper `.json`:
   ```bash
   npm run studio -- import-captions public/transcript.srt --into=projects/my-short.json
   ```
4. **Refine `projects/<name>.json`** (scenes, transitions, overlays, B-roll layouts, color grade, music + auto-ducking, SFX). Full JSON Schema is in `schemas/project.schema.json` and TypeScript source in `src/schema/project.ts`.
5. **Validate before rendering**:
   ```bash
   npm run studio -- validate projects/my-short.json
   ```
6. **Visual QA (CRITICAL — inspect your own frames!)**:
   ```bash
   npm run studio -- preview projects/my-short.json --count=4 --safe-zones
   ```
   Open the generated PNGs in `out/previews/<name>/` and verify:
   - No text or captions overlap platform UI danger zones (red zones in `--safe-zones`).
   - High contrast, balanced hierarchy, clean margins, no clipped titles.
7. **Render final video**:
   - Fast draft check:
     ```bash
     npm run studio -- render projects/my-short.json --quality=draft
     ```
   - Production MP4:
     ```bash
     npm run studio -- render projects/my-short.json --quality=high --out=out/final.mp4
     ```

---

## 2. Pro Directing Rules for Short-Form Videos (`short-9x16`, 1080×1920)

- **Rich Worlds, Real Action & Reactive Narration (MANDATORY for Story/3D Shorts — see `VIRAL_PLAYBOOK.md` 10.12)**: Never focus only on editing/transitions while leaving bare sets or skipping action. Never collapse a chase or escape into a single static shot — break action into real stages across **3–5 distinct micro-locations** (e.g., main street with shops/cars → alley shortcut with dumpsters/pipes → corner ambush → porch/doorway → furnished interior), animate physical character acting (**sweat drops, panting, trembling hands, real running across moving scenery, over-the-shoulder look-backs where something happens**), and write reactive in-the-moment narration (*"Wait, it's chasing me—I'm cutting through this alley!"*) rather than dry past-tense summaries.
- **0–3s Visual Hook**: Always open with a high-contrast `hook` overlay (`highlightWord` set to the strongest 1–2 words) + `boom` or `pop` SFX (not in animated stories: there the hook has no SFX, see `VIRAL_PLAYBOOK.md` 10.15).
- **Fluid Motion First (MANDATORY)**: NEVER leave abrupt hard cuts between scenes unless the user explicitly asks for raw jump cuts. Always keep `flow.enabled: true` (`cameraDrift: 0.45–0.65`) and use generous overlapping transitions (`0.75s–1.0s`) such as `morph-zoom`, `whip-left`, `whip-right`, `cross-blur`, and `smooth-fade` so the entire video feels like one continuous, silky shot.
- **Pacing / Pattern Interrupts**: Keep individual scenes between **2.0s and 4.5s**. Change layout, motion (`punch-in`, `zoom-in`, `ken-burns`), B-roll, or overlay card every 2–4 seconds.
- **Safe Zones**:
  - Top 10% = status bar / notch (avoid text).
  - Right 15% (middle-lower) = Like/Comment/Share buttons.
  - Bottom 18% = platform captions & description.
  - Our `CaptionEngine` and `OverlayRenderer` default positions respect these margins automatically; verify with `preview --safe-zones`.
- **Captions**: Use `style: "hormozi"` or `"mrbeast"` with `maxWordsPerGroup: 2` or `3`, `position: "bottom"` (or `"center"` for faceless explainers). Mark punch words with `"emphasis": true`.
- **Reframing 16:9 Footage to 9:16**: Set `objectFit: "cover"` and tune `focalPoint: { "x": 0.5, "y": 0.32 }` to keep the speaker's face centered.
- **Audio**: Add `whoosh` / `whoosh-soft` on scene transitions, `pop` / `ding` on stats & checklists, and enable `audio.music.ducking.enabled: true` so music drops cleanly under speech. **Animated stories are the exception:** no editor SFX at all; every sound is baked into the scene track (`VIRAL_PLAYBOOK.md` 10.15).

---

## 3. Pro Directing Rules for Long-Form Videos (`long-16x9` / `long-4k`)

- **Cold Open (0–15s)**: Start with energy (best moment or dramatic `title-card` with `riser` SFX), not a slow greeting.
- **Silence Removal & Jump-Cut Rhythm**: Run `detect-silences` or `auto-cut` on raw talking-head footage. Alternate `scale: 1.0` and `scale: 1.08` (`motion: "punch-in"`) on consecutive cuts so jump cuts feel intentional and broadcast-grade.
- **Chapters**: Set `chapterTitle` on scenes and `chrome.showChapterBar: true`. Consecutive scenes with the same `chapterTitle` automatically merge into clean YouTube-style chapter segments!
- **Lower Thirds**: Introduce speakers during their first appearance with `type: "lower-third"`, `durationSec: 4`, `position: "bottom-left"`.
- **Visual Breaks Every 8–15s**: Use `bRoll` with `layout`:
  - `"pip-bottom-right"` / `"pip-top-right"` — speaker cam over screen recording or vice versa.
  - `"split-horizontal"` — side-by-side comparison.
  - `"card-float"` — floating B-roll card over dark/blurred backdrop.
  - Or insert `stat-card`, `callout`, `checklist`, `code-block`, or `social-card` overlays!
- **Captions**: Use `style: "cinema"` or `"minimal"` with `maxWordsPerGroup: 7` to `10`.
- **End Screen**: Close with a 4–6s `cta` overlay (`chime` SFX) and music fade-out (`fadeOutSec: 2.0`).

---

## 4. Built-In Capabilities Reference

| Feature | Supported Values |
|---|---|
| **Formats** | `short-9x16` (1080×1920), `long-16x9` (1920×1080), `long-4k` (3840×2160), `square-1x1` (1080×1080), `feed-4x5` (1080×1350) |
| **Scene Layouts** | `full`, `split-vertical`, `split-horizontal`, `pip-top-right`, `pip-bottom-right`, `pip-top-left`, `pip-bottom-left`, `card-float` |
| **Transitions** | `morph-zoom` (recommended seamless default), `cross-blur`, `smooth-fade`, `whip-left`, `whip-right`, `whip-up`, `slide-left`, `slide-right`, `slide-up`, `slide-down`, `wipe-left`, `wipe-right`, `zoom-in`, `zoom-out`, `flash`, `blur`, `fade`, `cut` |
| **Fluidity Engine (`flow`)** | `enabled: true` (default), `defaultTransition: "morph-zoom"`, `defaultTransitionDurationSec: 0.8`, `overrideCuts`, `cameraDrift: 0.45` (continuous breathing camera motion + zero hard cuts) |
| **Camera Motion** | `none`, `zoom-in`, `zoom-out`, `pan-left`, `pan-right`, `ken-burns`, `punch-in`, `pulse` |
| **Overlays (13)** | `hook`, `title-card`, `lower-third`, `stat-card`, `callout`, `checklist`, `code-block`, `social-card`, `cta`, `image-overlay`, `phone-mockup`, `browser-mockup`, `editorial-text` (supports `theme: "light"|"dark"`, `serif: true`, animated highlighter marker on `highlightWord`) |
| **Caption Styles (6)** | `hormozi`, `mrbeast`, `minimal`, `karaoke-glow`, `cinema`, `typewriter` |
| **Color Grades (8)** | `none`, `cinematic`, `warm-film`, `noir`, `vibrant-shorts`, `clean-tech`, `moody-dark`, `vintage` + vignette, grain, letterbox |
| **Procedural BGs** | `mesh-gradient`, `dark-grid`, `spotlight`, `particles`, `solid`, `aurora`, `globe-3d`, `cinema-shards`, `editorial-paper`, `space-3d`, `bus-3d`, `marmita-3d`, `locker-3d`, `letter-3d`, `elevator-3d`, `floor50-3d`, `roblox-steps-3d`, `roblox-lurker-3d`, `roblox-lurker-v3-3d`, `clock-town-3d`, `comeback-3d`, `million-3d` |
| **Built-In SFX (8)** | `whoosh`, `whoosh-soft`, `pop`, `ding`, `riser`, `click`, `boom`, `chime` (in `public/sfx/`) |
| **Audio Engine** | Multi-track `voiceover[]`, `music` with automatic speech-window ducking, and manual + auto-triggered `sfx[]` |

---

## 5. Extending With Custom React Compositions

If a video needs custom 3D, bespoke SVG data animations, or specialized effects beyond the JSON engine, create a new component in `src/components/` or register a custom `<Composition>` in `src/Root.tsx`. Always follow Remotion determinism rules:
- Drive all animations via `useCurrentFrame()`, `interpolate()`, and `spring()`.
- Never use CSS transitions/keyframes or `Math.random()`.
- Use `staticFile()` for assets inside `public/`.
- Run `npm run lint` (`eslint src && tsc`) after code changes.
