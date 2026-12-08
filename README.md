# Remotion AI Video Studio

A professional, **AI-ready non-linear video editing studio** built on Remotion 4 + Zod v4 for creating viral **Short-Form videos (9:16 TikTok, Reels, Shorts)** and editing **Long-Form videos (16:9 / 4K YouTube, Tutorials, Documentaries, Podcasts)**.

---

## What's Inside

- **Universal Multi-Track JSON Timeline Engine** (`src/engine/TimelineComposition.tsx` + `src/schema/project.ts`):
  - **5 Formats**: `short-9x16`, `long-16x9`, `long-4k`, `square-1x1`, `feed-4x5` (dynamic resolution, fps & duration via `calculateMetadata`).
  - **Smart Media & Reframe**: Video/image trim, playback rate, focal-point auto-reframe, Ken Burns / zoom / pan / jump-cut punch-in motion.
  - **Multi-Layer Layouts**: Fullscreen, Split-Screen (vertical & horizontal), Picture-in-Picture (4 corners), and Floating B-Roll Card.
  - **12 GPU-Smooth Transitions**: `cut`, `fade`, `slide-*`, `wipe-*`, `zoom-*`, `flash`, `blur` with optional auto-synced SFX.
  - **10 Motion Graphic Overlays**: Viral Hooks, Cinematic Title Cards, Lower Thirds, Animated KPI Stat Counters, Callouts, Animated Checklists, Highlighted Code Blocks, Social Cards, CTA End Cards, and Image Overlays.
  - **6 Word-Level Caption Styles**: `hormozi`, `mrbeast`, `minimal`, `karaoke-glow`, `cinema`, `typewriter` (imports `.srt`, `.vtt`, and Whisper `.json`).
  - **Multi-Track Audio + Smart Auto-Ducking**: Voiceover, SFX (8 built-in WAV effects in `public/sfx/`), and Background Music that automatically ducks whenever speech is active.
  - **Pro Finishing**: 8 Color Grade presets, vignette, film grain, 2.39:1 letterbox, YouTube Chapter Progress Bar, Progress Bar, Speech-Reactive Waveform, Watermark, and toggleable **Platform Safe Zone Guides**.
- **AI Studio CLI** (`scripts/studio.mjs`):
  - Uses Remotion's bundled `ffmpeg` / `ffprobe` out of the box (no manual ffmpeg installation needed).
  - Media probing, automatic silence detection & jump-cut generation (`auto-cut`), long-to-short highlight clipping (`clip`), SRT/VTT/Whisper caption importing, Zod + asset validation, keyframe PNG visual QA previews (`preview --safe-zones`), and multi-quality MP4 rendering.
- **AI Playbooks**: [`AI_EDITOR_GUIDE.md`](./AI_EDITOR_GUIDE.md) and [`AGENTS.md`](./AGENTS.md) so any AI agent can operate the studio like a pro editor immediately.

---

## Quick Start

### 1. Open Visual Remotion Studio
```bash
npm run dev
```
Browse `AI-Studio-Engine` and `Templates` (`Short-ViralHook`, `Short-PodcastClip`, `Long-YouTubePro`) and edit any timeline property live in the visual props panel!

### 2. AI Studio CLI Commands
```bash
# Show all commands
npm run studio -- help

# Create a new Short or Long-Form project JSON
npm run studio -- create short-viral my-short --title="My Short"
npm run studio -- create long-youtube my-video --title="My YouTube Episode"

# Auto-cut silences from a raw recording inside public/
npm run studio -- auto-cut public/raw.mp4 --name=episode-01 --speaker="Host"

# Clip a highlight from a long video into a 9:16 Short
npm run studio -- clip public/raw.mp4 --start=30 --end=60 --format=short-9x16 --name=short-01

# Import SRT / VTT / Whisper JSON captions into a project
npm run studio -- import-captions public/captions.srt --into=projects/my-short.json

# Validate schema, local files & pacing
npm run studio -- validate projects/demo-short-viral.json

# Render visual QA keyframe PNGs (with Safe Zone overlay)
npm run studio -- preview projects/demo-short-viral.json --count=4 --safe-zones

# Render final MP4 video (draft | medium | high)
npm run studio -- render projects/demo-short-viral.json --quality=high
```

### 3. Code Quality Check
```bash
npm run lint
```
