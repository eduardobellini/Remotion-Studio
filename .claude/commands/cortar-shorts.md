Recorte melhores momentos de um vídeo longo em Shorts verticais (9:16) prontos para TikTok/Reels/YouTube Shorts:

$ARGUMENTS

Siga exatamente o fluxo do estúdio:
1. Leia `AI_EDITOR_GUIDE.md` se ainda não tiver lido nesta sessão.
2. Rode `npm run studio -- probe <public/video.mp4>` para ver duração, resolução e FPS.
3. Use `npm run studio -- clip <public/video.mp4> --start=<inicio> --end=<fim> --format=short-9x16 --name=<slug> --hook="<Gancho>"` para gerar cada corte com auto-reframe (`focalPoint`).
4. Importe legendas com `import-captions` (se fornecidas) ajustando os tempos para o recorte, ou adicione legendas estilo `hormozi` / `mrbeast`.
5. Valide, gere `preview --count=4 --safe-zones`, inspecione os PNGs com Read para garantir enquadramento perfeito do rosto e zero invasão das Safe Zones, e renderize em `--quality=high`.
