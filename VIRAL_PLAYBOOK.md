# Viral Storytelling & Production Playbook — O que Aprendemos

Aprendizados consolidados da produção dos vídeos animados virais (7 e 8 de dezembro de 2026): análise de 9 vídeos virais (5 TikToks e 4 Reels), 4 histórias originais e produção em 2D (giz de cera) e 3D (blocos estilo Roblox), integrados ao **Remotion AI Video Studio**.

---

## 1. Por que os vídeos de referência viralizaram

### Os números

| Vídeo | Formato | Views | Curtidas | Destaque |
|---|---|---|---|---|
| Golfinho gigante (EN) | Roblox / low-poly | 7,3 mi | 567 mil | 39 mil compartilhamentos, o maior de todos |
| O muro | Roblox | 3,8 mi | 401 mil | 21 mil salvamentos |
| Os anjos | Roblox | 1,5 mi | 271 mil | 18% de curtidas por view |
| Monstro escolhe a idade (PT 3) | Desenho 2D | 990 mil | 121 mil | Parte de uma série |
| Stand do JoJo (EN) | Desenho 2D | 965 mil | 94 mil | Explica um personagem conhecido |
| Deus e a prova | 3D tipo massinha | — | 71 mil | Pede para ser compartilhado |
| Árvore no caminho | Low-poly | — | 65 mil | Série 5/31 |
| Montanha-russa (Part 1) | 3D, 1ª pessoa | — | 15 mil | Termina com uma votação |
| "Vô, você não entende" | 2D | — | 5,7 mil | Meme já batido, sem gancho |

*(O Instagram esconde as views para quem não está logado, por isso os Reels só têm curtidas.)*

### A fórmula que se repete nos maiores

1. **A primeira frase traz uma regra absurda ou fato estranho.** ("Nessa cidade…", "In my city…"). Os 4 vídeos com mais views começam assim.
2. **O problema vira pessoal em menos de 10 segundos.** A regra deixa de ser do mundo e passa a ser do narrador: "a idade da minha mãe", "eu tô na metade do muro", "o meu tem dentes".
3. **Uma virada inverte a premissa.** O vilão vira protetor, ou o herói descobre que fazia parte do problema. É isso que segura a retenção até o último segundo.
4. **O final fica aberto.** Cliffhanger, "PARTE 2", "quem você escolhe?", ou pergunta emocional fácil de responder. O comentário vem quase de graça.
5. **O pedido de compartilhamento está dentro da história.** Nos vídeos emocionais/cristãos, o próprio personagem pensa em mandar o vídeo para um amigo.
6. **Produção simples, ritmo rápido.** Roblox, low-poly ou 2D simples. Narração em 1ª pessoa, legenda na tela o tempo todo (funciona sem som) e mudança visual constante (a cada 0,3 a 1,2 s ou sincronizada às frases-chave). A força está no roteiro, não só no visual.

### O que derrubou o alcance
- Formato de meme já batido, sem pergunta, gancho ou pedido para compartilhar (ex.: o do avô).
- Parte 1 longa demais (2min11 na montanha-russa).

---

## 2. Como escrever as histórias virais

- **Não copiar as referências.** Copie apenas a mecânica (fato estranho na 1ª frase → perigo/conflito pessoal em <10s → virada → final aberto). Troque todo o resto: tema, cenário, personagem e até a frase de abertura.
- **Exemplos validados de aberturas originais:**
  - **O carteiro:** *"Faz onze anos que eu entrego cartas num endereço que não existe."* (mistério + viagem no tempo)
  - **O Paçoca:** *"Durante nove anos, o meu cachorro latiu normal. Ontem ele falou uma palavra."* (suspense → emoção)
  - **O despertador:** *"Comprei um despertador por cinco reais que toca dez minutos antes de algo ruim."* (tensão crescente)
  - **A mesa única:** *"Trabalho num restaurante com uma mesa só…"* (emotiva + pergunta fácil no final: *"qual comida da sua vida?"*)
- **Tamanho ideal:** cerca de **150 palavras** (~45 a 50 s de narração; ~1 minuto com gancho de "Parte 2").
- **Fechamento:** *"Comenta PARTE 2"* (ou pergunta direta pessoal) funciona ao mesmo tempo como CTA de comentário e gancho de série.
- **Texto para voz (TTS):** frases inteiras e fluidas, em 1ª pessoa, sem texto picado artificialmente.
- **Revelação sincronizada:** textos/bilhetes/revelações visuais NUNCA devem aparecer antes da voz ler — revele linha por linha ou cena a cena exatamente no timestamp da fala.

---

## 3. Analisar vídeos de TikTok e Instagram

- Ambientes em nuvem/sandbox normalmente bloqueiam download direto de TikTok, Instagram e ElevenLabs.
- **Abordagem via navegador autenticado (JavaScript na página):**
  - **TikTok:** JSON `__UNIVERSAL_DATA_FOR_REHYDRATION__` → `webapp.video-detail.itemInfo.itemStruct` traz views, curtidas, salvamentos, data, música e `subtitleInfos` (transcrição automática em WebVTT). O `playAddr` baixa o vídeo na própria página com `credentials: 'include'`.
  - **Instagram:** `<script type="application/json">` contém `video_versions`, `caption`, `like_count` e `comment_count`. O MP4 do `fbcdn` baixa direto na página.
- **Inspeção visual ("frame a frame"):** desenhar quadros em `<canvas>` na página e montar folha de contato (até 24 quadros por print). Para Reels com legenda embutida, recortar a faixa de 60%–75% da altura e empilhar para ler o roteiro completo.
- **Medição de ritmo de cortes:** comparar quadros reduzidos (32×56) a cada 0,25 s; diferença média > 22 conta como mudança visual (em gameplay 3D/Roblox sai inflado pelo movimento constante de câmera).
- **Limite:** análise visual/transcrição não substitui escutar música e entonação real.

---

## 4. Narração com a ElevenLabs (MCP)

- **Voz principal validada:** `"Micael - Narrador"` (`DDQwwYQ5htFHhLVJu0HS`) — jovem, PT-BR, excelente para mistério e storytelling.
- **Modelo:** `eleven_v4` (aceita tags de emoção em inglês inline: `[mysterious]`, `[whispering]`, `[tense]`, `[emotional, quiet]`).
- **Regra obrigatória de custo:** passar SEMPRE `generations_count: 1` (o padrão é 2 e cobra o dobro!). Custo médio: ~900 créditos por narração de 45–50 s.
- **Legendas sincronizadas palavra por palavra:** usar `eleven_scribe_v1` / `creative_transcribe_audio` (saiu gratuito na transcrição) ligado ao áudio da fala — devolve timestamps exatos por palavra. **Nunca estimar timestamps só pela energia do áudio** (erro médio > 1 s).
- **Download do áudio:** quando o link assinado não baixa direto via CLI/nuvem, abrir o `preview_url` no navegador → menu `⋮` do player → "Baixar" e conferir a pasta antes de baixar novamente (`a.click()` via JS pode falhar silenciosamente).

---

## 5. Produção 2D (Giz de Cera — Lemo-Opuscar / `crayon-book`)

- **Vertical 9:16:** ajustar `W, H` para `1080x1920` em `gl.js` e `crayon.js`, e `CAM` para `{x: 540, y: 960}`.
- **Sincronia por palavra:** disparar cada cena exatamente numa palavra-chave da narração (`at: 'Rua das Acácias'`).
- **Cuidados visuais:**
  - Fechar contornos à parte com `[...poly, poly[0]]` para evitar risco diagonal em retângulos.
  - Cera branca sobre fundo vermelho quase some — preferir amarelo ou tinta escura de alto contraste.
  - Aguada noturna precisa cobrir 100% da tela desde o 1º quadro (evitar borda entrando pela lateral).
  - Close-ups precisam de `pre` maior para já entrarem preenchidos/coloridos.

---

## 6. Produção 3D (Blocos estilo Roblox — Three.js)

- **Rostos dinâmicos:** textura em `<canvas>` trocando expressões faciais por cena (`smile`, `shock`, `scared`, `cry`, `laugh`, `sleep`).
- **Iluminação cinematográfica:** luz hemisférica + sol com sombra suave, tone mapping `ACES`, e `normalBias` para eliminar manchas/shadow acne.
- **Tipografia em destaque:** legenda grossa branca com contorno escuro, palavra falada destacada em amarelo (estilo `hormozi` no Remotion Studio / fonte Sniglet), mais balões de fala em 2D quando fizer sentido.
- **Enquadramento vertical 9:16:** o FOV horizontal fica bem estreito (~23°), então a câmera precisa ficar mais distante (`camK = 1.5` funcionou como multiplicador global, com `k` por cena nos close-ups).

---

## 7. Entrega, Exportação & Boas Práticas no Remotion Studio

- **Caminho da Área de Trabalho neste PC:** `C:\Users\eduar\OneDrive\Desktop\...` (OneDrive — `~/Desktop` não aponta para o local real).
- **Nomes de arquivo limpos:** sempre sem acento nem caractere especial (ex.: `pacoca-3d.json`, `Pacoca.mp4`).
- **Áudio & Volume final:** alvo de **−14 LUFS**, AAC `160k`, música de fundo baixinha com **auto-ducking** (`audio.music.ducking.enabled: true`) sob a narração.
- **Bitrate / limite de 25 MB (quando precisar enviar por chat/nuvem):** calcular `bitrate = (22 * 8192 / duração) - 200 kbps`, H.264 `veryfast`.
- **Aplicação direta no Remotion Studio (`projects/*.json`):**
  - Usar `fps: 60` e `flow.enabled: true` (`cameraDrift: 0.45–0.65`, transições fluidas `0.75s–1.0s`: `morph-zoom`, `cross-blur`, `whip-left`, `smooth-fade`).
  - Importar os timestamps palavra por palavra do `eleven_scribe_v1` em `captions.words` com `style: "hormozi"` ou `"mrbeast"` (`maxWordsPerGroup: 2–3`) e `emphasis: true` nas palavras de impacto.
  - Revelar textos/cards no tempo exato da narração (`overlay.startSec`), nunca antes da fala.
  - Sempre assistir ao vídeo inteiro (ou inspecionar os frames críticos com `preview --safe-zones`) antes de postar.

---

## 8. Backlog de Próximos Experimentos

- Produzir as **Partes 2** das 4 histórias (`carteiro`, `pacoca`, `despertador`, `mesa`) aproveitando os ganchos em aberto.
- Adicionar trilha em alta, bem suave com auto-ducking, por baixo da narração.
- No vídeo do despertador (vídeo 3), revelar o bilhete **linha por linha no tempo exato da fala**.
- Testar A/B das versões **2D vs 3D** da mesma história para medir retenção e compartilhamento.

---

## 9. Vídeos de Curiosidade (formato validado em 08/12/2026)

Primeiro vídeo aprovado ("ficou muito bom, bem profissional"): **estrela viúva negra (PSR J0952-0607)**. Arquivos: `projects/viuva-negra-3d-paulo.json`, `projects/viuva-negra-3d-marx.json`, `out/ViuvaNegra3D-Paulo.mp4`, `out/ViuvaNegra3D-Marx.mp4`.

### 9.1 Escolher a curiosidade
Quando o usuário mandar uma lista, escolha a que tiver: (1) um fato que soa impossível, (2) um "vilão" ou perigo, (3) uma consequência que dá para deixar em aberto (Parte 2), (4) coisas que dá para MOSTRAR em várias cenas diferentes. Diga ao usuário por que escolheu.

### 9.2 Estrutura do roteiro (~130–150 palavras, 40–50 s)
1. **Gancho (0–3 s):** fato estranho + verbo forte, sem "você sabia". Ex.: *"Existe uma estrela aqui na nossa galáxia que está devorando a própria companheira."*
2. **Escala que dá para imaginar (3–12 s):** traduzir números em coisas do dia a dia (tamanho de uma cidade; uma colher de chá pesa bilhões de toneladas; 707 voltas por segundo).
3. **Apelido / imagem mental (12–25 s):** algo que vira cena e meme ("viúva negra, igual à aranha que devora o parceiro").
4. **Recorde / prova (25–35 s):** "a mais pesada que a gente já encontrou" — todo número tem que ser verdade e vir de fonte.
5. **Virada / perigo (35–45 s):** o que pode acontecer ("pode desabar e virar um buraco negro, em completo silêncio").
6. **Final aberto + CTA:** pergunta que puxa para nós ("E o que acontece com a gente quando isso acontecer?") + **"Comenta PARTE 2 que eu te conto."**
- Tags de emoção do `eleven_v4` no início de cada bloco: `[mysterious]`, `[tense]`, `[whispering]`, `[emotional, quiet]`. Elas também servem de âncora para os cortes.
- Escrever números por extenso na narração ("setecentas e sete") e juntar de novo na legenda ("707").

### 9.3 Vozes aprovadas (ElevenLabs, `eleven_v4`, `generations_count: 1`)
- **Paulo Radames** (`Qrdut83w0Cr152Yb4Xn3`) e **Marx Voice** (`r0pww5Dxn03F2O4cVXZU`) — preferidas pelo usuário; Micael (`DDQwwYQ5htFHhLVJu0HS`) também serve.
- `creative_get_flow_run_status` já devolve os tempos de cada palavra: salvar em `public/voz/words/<slug>.json` no formato `[[texto, inicio, fim], ...]`.

### 9.4 Montagem (editor + 3D)
- Base = editor declarativo (legendas, transições, cards, ducking, render). O 3D real vem do preset `proceduralBackground: { preset: "space-3d", shot: "<nome>" }` (`src/components/three/SpaceScene3D.tsx`).
- Shots prontos: `galaxy-zoom`, `devour`, `city`, `lighthouse`, `spoon-drop`, `chunk-ride`, `orbit-top`, `spider`, `compress`, `gravity-well`, `collapse`, `black-hole`, `earth`. Tema novo = criar shots novos no mesmo arquivo (e adicionar ao enum em `src/schema/project.ts` + `npm run studio:schema`).
- **Antes de modelar algo real, pesquisar referência** (NASA/ESA, fotos, artigos) e dizer ao usuário o que a referência mudou.
- Gerar o projeto com `scripts/build-anchored.mjs` (copiar o `plan` e adaptar): cada corte de cena cai no meio da pausa antes de uma palavra-âncora; cards aparecem na palavra exata. Funciona com qualquer voz.

### 9.5 Regra de variedade (feedback do usuário)
O usuário reclamou de "uma animação só, muitas cenas repetidas da estrela girando". Portanto:
- **Cada cena = ação diferente** (câmera, objeto e movimento novos). Nunca repetir o mesmo objeto girando com outro ângulo.
- ~1 cena nova a cada 3–4 s (13 cenas em 46 s funcionou).
- Misturar tipos: mergulho de câmera, comparação de escala (cidade, colher), câmera "pegando carona" num objeto, vista de cima, metáfora visual (aranha), transformação (dois Sóis espremidos → estrela), diagrama (malha de gravidade), explosão/colapso, plano final com a Terra.
- Cards curtos com números (`stat-card`/`callout`) só no topo, sincronizados à fala.

### 9.6 QA que pegou problemas reais
Ver uma prévia de CADA cena (`preview --frames=...`), não só 4. Problemas encontrados e corrigidos: galáxia rala demais (câmera perto demais), flash branco deixando a tela cinza (flash curto, ≤ 0,3 s), polo branco da Terra virado para a câmera, objeto preto sumindo no fundo preto (usar luz de contorno / brilho atrás).
