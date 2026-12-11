Crie um reel animado de historinha fictícia (9:16, 60fps, 30–60 s) a partir de:

$ARGUMENTS

Siga a seção 10 de `VIRAL_PLAYBOOK.md` e o guia `docs/guia-reels-animacao-viral.md`. **O modelo aprovado é o "Everything Comes Back" (`out/EverythingComesBackV6.mp4`, receita na seção 10.15)**: comece copiando `scripts/build-comeback.mjs`, `scripts/mix-comeback.mjs` e `src/components/three/ComebackScene3D.tsx`.

1. **História:** antes do roteiro, escreva em 1–2 frases a regra do mundo. Gancho de regra absurda em texto gigante (0–3 s), pessoal em < 10 s, uma pergunta nova a cada ~10 s, revelação a ~70% do vídeo e final com "PARTE 2?" ou votação. Pague todo elemento estranho e deixe só 1 mistério aberto (10.10). Planeje 3–5 micro-cenários com props e ação física de verdade (10.12). No storyboard, escreva o verbo do corpo de cada personagem em cada plano (10.18: ninguém fica estátua), a lente/ângulo com motivo e a luz de três pontos com contraluz (seção 11 + `docs/base-conhecimento-animacao.md`); anime em poses-chave com `animKeys.ts` (10.19) e releia a lista "Erros já vistos" da 10.15 antes de produzir. Mostre roteiro + storyboard ao usuário e espere o OK.
2. **Voz (ElevenLabs `eleven_v4`, `generations_count: 1`, nunca repetir geração):**
   - narração = **pensamento** do personagem, em 1ª pessoa, voz limpa e sem eco;
   - num mp3 separado, com a mesma voz, as **falas de verdade**: só reações curtas (dor, susto, desculpa, chamar alguém), 5 a 8 por vídeo;
   - salve em `public/voz/<slug>.mp3` e os tempos em `public/voz/words/<slug>.json`.
   - antes de montar, meça a energia do áudio (janelas de 20 ms) em volta de cada ponto de corte e corte só no silêncio: os tempos do scribe às vezes pegam a respiração ou a palavra seguinte (10.20). Pausas de 0,05–0,15 s entre trechos bastam; mire 45–60 s.
3. **Montagem (receita 10.15):**
   - Personagens no estilo Roblox com `RobloxR6` (via `Person`), chão liso com textura (sem studs) e movimento vivo (`idle`/`seed`: respiração, peso, cabeça olhando em volta; `idle={0}` em quem está congelado). A boca só mexe nas falas (`talk`); no pensamento fica fechada, e o susto usa `wide-shut`. Fala tem legenda entre aspas e rosto visível.
   - Não narre o que a imagem mostra: nos tombos e resgates, ação e som primeiro, reação falada depois.
   - Toque de desenho só nas partes engraçadas (`CartoonFx.tsx` + `scripts/cartoon-sfx.mjs`: "pá!", quique, poeira, estrelas), **sem balões de quadrinho**. Da virada em diante, sério.
   - Celular com a tela para quem lê (`HeldPhone`), depois corte para o ponto de vista dele.
   - Cortes: quase tudo `smooth-fade` de 0,3 s. Só 1 whip (ação), 1 corte seco (susto) e 1 flash (revelação). O campo é `transition`, não `transitionIn`.
   - **Som:** nenhum som do editor (sfx `"none"` em transições, gancho e CTA). A trilha assada tem só sons de ações visíveis. Tique-taque só com relógio de ponteiro em destaque. Ambiente contínuo quase inaudível (`bed` ~0,02). Silêncio antes do CTA.
   - Cenas de 2 a 4,5 s, câmera mudando a cada 1–3 s, legenda hormozi, textos revelados só quando a voz fala. Se a regra depende de horário, a hora aparece no cenário.
   - CTA: sempre defina `buttonText` (senão aparece "Subscribe & Follow").
4. **QA e entrega:**
   - `npm run lint` se mexeu em `src/`, depois `validate`;
   - prévia de cada cena (e antes/durante/depois dos beats de ação), lida com Read via `scripts/contact-sheet.ps1`, e um close em resolução cheia de cada personagem. Confira o encaixe cabeça/tronco, objetos apoiados em personagens (nada flutuando), se a legenda ou um HUD cobre algum número ou rosto, se janelas/portas têm vão de verdade na parede e se personagem pequeno/grande tem referência de escala no quadro. Antes da prévia, calcule se o corpo cabe na largura do 9:16 (`2·d·tan(hfov/2)`, travelling de corpo inteiro a ≥ 5,5 m) e trace a linha câmera → rosto passando por braços, figurantes e corrimãos;
   - checklist da base de animação (seção 11.4): silhueta legível no 9:16 fora das zonas de UI, peso e física críveis (antecipação, pouso, nada linear), personagem separado do fundo (contraluz/cor), movimento já no 1º quadro, final que convida a rever ou compartilhar; confira cada pose NO PICO da ação;
   - render em `out/<Nome>.mp4` (sem acento), depois `node scripts/loudness.mjs out/<Nome>.mp4` (−14 LUFS) e confira quadros do MP4 final;
   - gere também `out/<Nome>-Insta.mp4` (yuv420p, bt709, 30 fps; comando na seção 7 do playbook).
5. Entregue a legenda do post e registre aprendizados novos no `VIRAL_PLAYBOOK.md` (e tire de lá o que o usuário reprovar).
