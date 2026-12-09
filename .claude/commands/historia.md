Crie um reel animado de historinha fictícia (9:16, 60fps, 30–60 s) a partir de:

$ARGUMENTS

Siga a seção 10 de `VIRAL_PLAYBOOK.md` e o guia `docs/guia-reels-animacao-viral.md`:
1. Escreva a história original: gancho de regra absurda em texto gigante (0–3 s), pessoal em < 10 s, uma pergunta nova a cada ~10 s, reviravolta nos últimos 5–10 s e final com "PARTE 2?", votação ou pedido de compartilhamento. Defina 1–3 personagens fixos (descrição exata) e 1 cenário. Mostre roteiro + storyboard ao usuário e espere o OK.
2. Voz em 1ª pessoa (Paulo ou Marx, `eleven_v4` com tags de emoção, `generations_count: 1`); salvar `public/voz/<slug>.mp3` e tempos em `public/voz/words/<slug>.json`.
3. Monte no editor com cenas 3D próprias (personagens com expressões trocáveis), cortes ancorados em palavras (`scripts/build-anchored.mjs`), câmera mudando a cada 1–3 s, legenda hormozi, texto/balões revelados só quando a voz fala, silêncio na revelação.
   - Modelo pronto de história com 2 vozes + cenário 3D: `scripts/build-ultimo-onibus.mjs` (projeto) + `scripts/mix-ultimo-onibus.mjs` (trilha com ambiente) + `src/components/three/BusScene3D.tsx` (preset `bus-3d`, com `faces`/`talk`/`beats`). Veja a seção 10.4 do playbook.
   - Modelo com 1 voz, vários cenários e personagens de corpo inteiro (`Person`): `scripts/build-marmita.mjs` + `scripts/mix-marmita.mjs` + `src/components/three/CidaScene3D.tsx` (preset `marmita-3d`). Veja a seção 10.5.
   - Terror com celular (notificações só na tela, 3 s de silêncio total antes do CTA): `scripts/build-locker.mjs` + `scripts/mix-locker.mjs` + `src/components/three/LockerScene3D.tsx` (preset `locker-3d`). Veja a seção 10.6.
   - Emotivo com 2 vozes intercaladas e carta revelada linha por linha (`beats[1..]`), flashback por luz: `scripts/build-letter.mjs` + `scripts/mix-letter.mjs` + `src/components/three/LetterScene3D.tsx` (preset `letter-3d`). Veja a seção 10.7.
   - Terror em loop com a mesma atriz em 2 registros (voz ao vivo + fita com filtro de cassete em Node), 4 perguntas antes da revelação: `scripts/build-tape.mjs` + `scripts/mix-tape.mjs` + `scripts/tape-filter.mjs`. Veja a seção 10.9.
   - Todo plano escuro precisa de uma luz própria perto do assunto; confira na prévia qualquer texto/data gerado por código.
   - **Seção 10.10 é obrigatória:** escreva a regra do mundo antes do roteiro, pague todo elemento estranho e deixe só 1 mistério aberto. Cortes discretos (`smooth-fade` 0,3–0,4 s, sem whoosh) na maioria das trocas; transição marcada (whip, cross-blur, morph-zoom, flash) só em 3–4 momentos da história, cada tipo com um significado fixo.
   - **Ep. 6 (The Voice, 10.11):** confira se cada plano bate com a fala (número do armário etc.); para "outra voz igual", use `scripts/muffle-filter.mjs` no mp3 da mesma atriz; para "o mesmo dia de novo", repita o enquadramento e troque só a luz.
   - CTA: sempre defina `buttonText` (senão aparece "Subscribe & Follow").
4. `validate`, preview de um quadro por cena com Read, `npm run lint` se mexeu em `src/`, render em `out/<Nome>.mp4` (sem acento).
5. Entregue também a legenda do post e registre aprendizados novos no `VIRAL_PLAYBOOK.md`.
