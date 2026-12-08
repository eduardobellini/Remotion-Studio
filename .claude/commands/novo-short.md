Crie um vídeo curto profissional (9:16, 1080x1920, 30fps) para Reels/TikTok/YouTube Shorts sobre:

$ARGUMENTS

Siga exatamente o fluxo do estúdio:
1. Leia `AI_EDITOR_GUIDE.md` se ainda não tiver lido nesta sessão.
2. Crie o projeto com `npm run studio -- create short-viral <slug>` (ou use mídia fornecida em `public/` após rodar `probe`).
3. Edite `projects/<slug>.json` com padrão profissional de retenção:
   - Gancho forte nos primeiros 0–3s (`hook` com `highlightWord` + SFX `boom` ou `pop`).
   - Cenas dinâmicas de 2.5s a 4.5s com transições (`slide-left`, `wipe-left`, `zoom-in`) e SFX (`whoosh`, `pop`, `ding`).
   - Overlays variados (`stat-card`, `checklist`, `callout`, `social-card`, `cta`).
   - Legendas sincronizadas palavra por palavra estilo `hormozi` ou `mrbeast` (`maxWordsPerGroup: 3`).
4. Valide com `npm run studio -- validate projects/<slug>.json`.
5. Renderize frames de QA com `npm run studio -- preview projects/<slug>.json --count=4 --safe-zones`.
6. Abra e inspecione visualmente os PNGs gerados com a ferramenta Read; corrija qualquer sobreposição nas Safe Zones.
7. Só depois do QA visual aprovado, renderize o MP4 final com `npm run studio -- render projects/<slug>.json --quality=high` e informe o caminho do arquivo final.
