Edite um vídeo longo profissional (16:9, 1920x1080) usando o estúdio Remotion com base em:

$ARGUMENTS

Siga exatamente o fluxo do estúdio:
1. Leia `AI_EDITOR_GUIDE.md` se ainda não tiver lido nesta sessão.
2. Se houver um vídeo bruto em `public/`, rode `npm run studio -- probe <arquivo>` e depois `npm run studio -- auto-cut <arquivo> --name=<slug> --format=long-16x9` para remover silêncios e criar os cortes com `punch-in`. Se for um vídeo do zero, rode `npm run studio -- create long-youtube <slug>`.
3. Se houver arquivo `.srt`, `.vtt` ou Whisper `.json`, importe com `npm run studio -- import-captions <legendas> --into=projects/<slug>.json`.
4. Refine `projects/<slug>.json` como um editor profissional de YouTube (em etapas incrementais para o Editor Ao Vivo em `http://localhost:3005`):
   - Ative `fps: 60` e `flow: { enabled: true, defaultTransition: "morph-zoom", defaultTransitionDurationSec: 0.85, cameraDrift: 0.5 }` e use transições fluidas (`morph-zoom`, `cross-blur`, `whip-left`, `smooth-fade`) entre as cenas.
   - Cold open com impacto e `title-card` ou `editorial-text` (SFX `riser`).
   - `chapterTitle` nas cenas com `chrome.showChapterBar: true`.
   - `lower-third` para apresentar quem fala.
   - Quebras visuais a cada 8–15s (`bRoll` com `pip-bottom-right`/`card-float`/`split-horizontal`, ou `phone-mockup`, `browser-mockup`, `callout`, `stat-card`, `code-block`, `checklist`, `globe-3d`, `cinema-shards`).
   - Música de fundo com `ducking.enabled: true` (se houver trilha em `public/`) e `cta` no final.
5. Rode `npm run studio -- validate projects/<slug>.json` e `npm run studio -- preview projects/<slug>.json --count=4 --safe-zones`.
6. Inspecione os PNGs com a ferramenta Read, ajuste se necessário, acione `npm run studio -- agent-play --project=<slug> --frame=0`, e renderize com `npm run studio -- render projects/<slug>.json --quality=high`.
