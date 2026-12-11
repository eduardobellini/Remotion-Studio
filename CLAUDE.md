# Remotion AI Video Studio — Claude Code Instructions

@AI_EDITOR_GUIDE.md
@VIRAL_PLAYBOOK.md
@docs/base-conhecimento-animacao.md

## Regras Rápidas para o Claude Code

1. **Use o Motor Declarativo (`projects/*.json`)** validado por `src/schema/project.ts` e `schemas/project.schema.json` antes de criar composições React avulsas.
2. **Comandos do Estúdio (`npm run studio -- <cmd>`)**:
   - `probe <arquivo>` — inspeciona resolução, FPS, duração e áudio.
   - `detect-silences <arquivo>` — encontra silêncios e gera segmentos de corte.
   - `auto-cut <public/video.mp4> --name=<nome> --format=long-16x9 --speaker="<Nome>" --role="<Cargo>"` — remove silêncios automaticamente e gera timeline editada com zoom `punch-in`, lower third e capítulos.
   - `clip <public/video.mp4> --start=S --end=E --format=short-9x16 --name=<nome> --hook="<Gancho>"` — recorta trecho de vídeo longo para Short 9:16 com auto-reframe.
   - `import-captions <arquivo.srt|vtt|json> --into=projects/<nome>.json` — importa legendas sincronizadas palavra por palavra.
   - `create <short-viral|short-podcast|long-youtube|long-tutorial|square-promo> <nome>` — cria projeto inicial.
   - `validate <projects/nome.json>` — valida schema Zod, arquivos em `public/` e avisos de ritmo.
   - `preview <projects/nome.json> --count=4 --safe-zones` — gera PNGs em `out/previews/<nome>/`.
   - `render <projects/nome.json> --quality=draft|medium|high` — renderiza MP4 em `out/`.
3. **Cenários Vivos, Ação Completa e Narração Reativa (Obrigatório em historinhas animadas — ver `VIRAL_PLAYBOOK.md` 10.12)**:
   - Nunca foque só na edição/transição deixando o cenário vazio ou resumindo uma perseguição/fuga em 1 plano parado.
   - Planeje **3 a 5 micro-cenários detalhados** por onde o personagem passa (rua com lojas/placas/carros → beco com lixeiras/canos/muro → esquina/cruzamento → porta/varanda → interior mobiliado).
   - Mostre **ação e atuação física de verdade**: corrida com cenário passando atrás, personagem virando de rota, **suando**, ofegante, mão tremendo, olhando para trás enquanto **algo concreto acontece** no cenário.
   - Narração vivida no momento (*"Eita, ele tá me seguindo, vou cortar por esse beco..."*) em vez de resumo frio no passado.
4. **QA Visual Obrigatório**:
   - Sempre rode `validate` e `preview --count=4 --safe-zones`.
   - Use sua ferramenta **Read** para abrir e inspecionar visualmente os PNGs gerados em `out/previews/<nome>/`.
   - Confirme que nenhum texto, card ou legenda invade as zonas vermelhas de UI (Safe Zones) antes de renderizar o MP4 final.
5. **Editor Visual Ao Vivo com Cursores Multiplayer (`npm run editor` → `http://localhost:3005`)**:
   - O usuário acompanha seu trabalho ao vivo no navegador vendo **cursores coloridos de IA** (`director`, `motion`, `captions`, `audio`, `colorist`) mexendo na timeline e no canvas em tempo real.
   - Sempre que você salva `projects/<nome>.json`, o servidor detecta o diff e move os cursores automaticamente.
   - **Regra Obrigatória de Fluidez Contínua (`flow` + 60fps)**: TODO vídeo criado no estúdio deve ser fluido e contínuo, sem cortes secos visíveis. Prefira `fps: 60`, mantenha `flow.enabled: true` (`cameraDrift: 0.45–0.65`) e use transições cinematográficas sobrepostas de **`0.75s` a `1.0s`** (`morph-zoom`, `cross-blur`, `whip-left`, `whip-right`, `whip-up`, `smooth-fade`) entre todas as cenas. **Exceção para historinhas animadas (feedback do usuário, ver `VIRAL_PLAYBOOK.md` 10.15, receita validada):** quase todo corte é `smooth-fade` de 0,3 s, com só 1 whip + 1 corte seco + 1 flash, e **nenhum som de transição ou overlay** (o som vem da trilha da cena).
   - **Para vídeos estilo comercial Apple/SaaS ou 3D cinematográfico**, aproveite os presets avançados:
     - Fundos procedurais: `editorial-paper` (claro minimalista), `globe-3d` (planeta 3D giratório) e `cinema-shards` (fragmentos 3D luminosos com feixe de luz).
     - Overlays: `editorial-text` (`theme: "light"|"dark"`, `serif: true`, marca-texto animado no `highlightWord`), `phone-mockup` (celular iPhone com mídia + texto) e `browser-mockup` (janela macOS/app flutuante).
   - **Para mostrar múltiplos agentes trabalhando ao vivo durante a edição**, salve em etapas incrementais (cenas → overlays → legendas → áudio) e envie eventos de cursor com:
     - `npm run studio -- agent-cursor --agent=director --project=<nome> --target=scene:<id> --action="Ajustando gancho 0-3s" --click`
     - `npm run studio -- agent-cursor --agent=motion --project=<nome> --target=canvas --action="Posicionando overlay" --click`
     - `npm run studio -- agent-cursor --agent=captions --project=<nome> --target=track:captions --action="Sincronizando legendas Hormozi" --click`
     - `npm run studio -- agent-cursor --agent=audio --project=<nome> --target=track:audio --action="Aplicando SFX whoosh + ducking" --click`
   - Ao terminar a edição, acione o Play no editor do usuário:
     - `npm run studio -- agent-play --project=<nome> --frame=0`
   - (O Remotion Studio padrão em `http://localhost:3000` também atualiza `Live-Projects` automaticamente.)
6. **Arquivos de mídia**: Vídeos, imagens, músicas e locuções devem ficar dentro de `public/`. Os 8 SFX embutidos (`whoosh`, `whoosh-soft`, `pop`, `ding`, `riser`, `click`, `boom`, `chime`) já estão em `public/sfx/`.
7. Se alterar código em `src/`, rode `npm run lint` e garanta zero erros.
8. **Direção de animação (todo vídeo animado):** consulte `docs/base-conhecimento-animacao.md` (12 princípios, lente, luz de três pontos com contraluz, cor, retenção, som) e a tradução dela para este estúdio em `VIRAL_PLAYBOOK.md` seção 11 (+ 10.18/10.19). Atuação em poses-chave com `src/components/three/animKeys.ts` (antecipação, passar do ponto, continuação, sem braços gêmeos), nunca seno contínuo.
