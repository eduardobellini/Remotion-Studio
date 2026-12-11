Crie um vídeo curto profissional e ultra-fluido (9:16, 1080x1920, 60fps) para Reels/TikTok/YouTube Shorts sobre:

$ARGUMENTS

Siga exatamente o fluxo do estúdio:
1. Leia `AI_EDITOR_GUIDE.md`, `VIRAL_PLAYBOOK.md` (seção 11 para qualquer animação) e `docs/base-conhecimento-animacao.md` se ainda não tiver lido nesta sessão (aplique a fórmula viral: fato estranho na 1ª frase → pessoal em <10s → virada → final aberto / "Comenta PARTE 2", revelação de textos sincronizada à fala e nomes de arquivo sem acento).
2. Crie o projeto com `npm run studio -- create short-viral <slug>` (ou use mídia fornecida em `public/` após rodar `probe`).
3. Edite `projects/<slug>.json` em etapas incrementais (cenas → overlays → legendas → áudio → look) para o usuário ver os agentes trabalhando ao vivo em `http://localhost:3005`:
   - Use `fps: 60` e `flow: { enabled: true, defaultTransition: "morph-zoom", defaultTransitionDurationSec: 0.85, overrideCuts: true, cameraDrift: 0.55 }`.
   - Gancho forte nos primeiros 0–3s (`hook` ou `editorial-text` com `highlightWord` + SFX `boom` ou `pop`).
   - Cenas dinâmicas de 2.8s a 4.5s com transições fluidas sobrepostas de `0.8s` a `0.95s` (`morph-zoom`, `whip-left`, `whip-right`, `whip-up`, `cross-blur`, `smooth-fade`) e SFX (`whoosh`, `whoosh-soft`, `pop`, `ding`, `riser`).
   - Overlays variados (`editorial-text`, `phone-mockup`, `browser-mockup`, `stat-card`, `checklist`, `callout`, `social-card`, `cta`) e fundos (`editorial-paper`, `globe-3d`, `cinema-shards`, `dark-grid`).
   - Legendas sincronizadas palavra por palavra estilo `hormozi` ou `mrbeast` (`maxWordsPerGroup: 3`).
4. Valide com `npm run studio -- validate projects/<slug>.json`.
5. Renderize frames de QA com `npm run studio -- preview projects/<slug>.json --count=4 --safe-zones`.
6. Abra e inspecione visualmente os PNGs gerados com a ferramenta Read; corrija qualquer sobreposição nas Safe Zones.
7. Acione o preview ao vivo com `npm run studio -- agent-play --project=<slug> --frame=0`, e renderize o MP4 final com `npm run studio -- render projects/<slug>.json --quality=high` informando o caminho do arquivo final.
