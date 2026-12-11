Crie um vídeo curto 3D de curiosidade (9:16, 60fps) sobre:

$ARGUMENTS

Siga a seção 9 de `VIRAL_PLAYBOOK.md` (formato validado da viúva negra) e a direção de animação da seção 11 + `docs/base-conhecimento-animacao.md` (movimento já no quadro 1, luz de três pontos com contraluz, lente com motivo, peso e física críveis):
1. Se vier uma lista, escolha a melhor curiosidade (9.1) e diga o porquê.
2. Escreva o roteiro com gancho forte nos 3 primeiros segundos, escala do dia a dia, apelido/imagem mental, recorde, virada e final aberto com "Comenta PARTE 2" (9.2). Números só verdadeiros, com fonte. Mostre o roteiro ao usuário.
3. Gere a voz (Paulo ou Marx, `eleven_v4`, `generations_count: 1`), salve o mp3 em `public/voz/<slug>.mp3` e os tempos das palavras em `public/voz/words/<slug>.json`.
4. Pesquise referências reais antes de modelar o 3D; reutilize os shots de `space-3d` e crie novos quando o tema pedir — cada cena com uma ação diferente (9.5).
5. Monte o projeto com uma cópia adaptada de `scripts/build-anchored.mjs` (cortes ancorados em palavras).
6. `validate`, `preview` de um quadro por cena, abra os PNGs com Read e corrija (9.6). Rode `npm run lint` se mexeu em `src/`.
7. Renderize em `out/<Nome>.mp4` (nome sem acento) e registre no `VIRAL_PLAYBOOK.md` qualquer aprendizado novo.
