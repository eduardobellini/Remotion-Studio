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
- **Instagram (11/12/2026: o usuário não conseguiu postar a V4):** o render sai em `yuvj420p` (faixa de cor "JPEG"), sem cor bt709 e a 60 fps, e o Instagram recusa ou trava. Antes de entregar, gere sempre a cópia `out/<Nome>-Insta.mp4`:
  `npx remotion ffmpeg -i out/<Nome>.mp4 -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -profile:v high -level 4.2 -crf 18 -maxrate 12M -bufsize 24M -r 30 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:a aac -b:a 160k -ar 48000 -movflags +faststart out/<Nome>-Insta.mp4`
  Confira com `ffprobe` (`pix_fmt=yuv420p`, `bt709`, 30 fps) e abra um quadro para ver se a cor não mudou.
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

---

## 10. Historinhas Fictícias Animadas (formato "monstro na minha cidade")

Pesquisa completa (reels analisados, links, 4 histórias originais prontas): **`docs/guia-reels-animacao-viral.md`** (reunida em 08/12/2026 pelo agente Muse a pedido do usuário). Este é o formato que o usuário mais quer produzir — diferente da curiosidade (seção 9): a força está na **história**, não no fato real.

### 10.1 A fórmula (juntando a seção 1 com o guia)
1. **Gancho (0–3 s) em texto gigante na tela + narração:** regra absurda ou situação que gera uma pergunta. Ex.: *"Na minha cidade mora um monstro. Todo mundo tem que fazer uma pergunta pra ele. Se ele acertar a resposta, você morre."* / *"My school has one rule: never open locker 13."*
2. **Pessoal em < 10 s:** a regra vira problema do narrador ("hoje é a minha vez").
3. **Uma pergunta nova a cada ~10 s:** cada cena responde uma dúvida e abre outra (suspeitas erradas, tentativas que falham).
4. **Reviravolta nos últimos 5–10 s que reinterpreta tudo:** o vilão protegia, a árvore que bloqueou salvou, a foto foi tirada de dentro do armário.
5. **Final:** cliffhanger "PARTE 2?", votação nos comentários ("ABRE" ou "CORRE"), ou frase emocional + "manda pra alguém que…".
6. **Legenda do post** reforça a emoção e pede compartilhamento.

### 10.2 Formato e produção
- 30–60 s, 9:16, 1ª pessoa ou diálogo direto, flashbacks curtos.
- **1 cenário por episódio e 1–3 personagens fixos** (descrição sempre igual: idade, roupa, cabelo, traço) → vira **série** com episódios numerados.
- Mesmo com cenário único, **a câmera/enquadramento muda a cada 1–3 s** (close no rosto, plano geral, POV, detalhe de objeto) — a regra de variedade da seção 9.5 continua valendo.
- Visual simples e legível: 3D low-poly/Roblox, 3D massinha ou 2D cartoon/palito; contraste forte de luz e sombra. Rostos com expressões trocáveis (medo, choque, alívio, choro, sorriso) — ver seção 6.
- **Entende-se no mudo:** legenda o tempo todo + texto grande no gancho + balões de fala quando houver diálogo.
- Som como ferramenta: ambiente (chuva, passos, respiração, motor), piano suave nos emocionais, **silêncio total nos 2–3 s antes/na revelação**.
- Temas que mais funcionam: terror/POV com regra, fé e consolo, drama familiar, acusação injusta/fofoca, luto e saudade, humor com reviravolta, "lore" de cidade fictícia.

### 10.3 Ideias do usuário e prontas
- **Do usuário:** o monstro da cidade a quem todos precisam fazer uma pergunta; se ele acertar, a pessoa morre.
- **Prontas no guia:** "O último ônibus", "The Locker That Was Never Opened", "A marmita da Dona Cida", "The Letter She Never Sent".
- Sempre criar história **original** (copiar só a mecânica, nunca personagens/enredo de outro criador).

### 10.4 Primeiro episódio produzido: "O último ônibus" (08/12/2026)
Arquivos: `projects/ultimo-onibus.json`, `out/UltimoOnibus.mp4` (51 s, 17 cenas), `scripts/build-ultimo-onibus.mjs`, `scripts/mix-ultimo-onibus.mjs`, `src/components/three/BusScene3D.tsx`.
- **Cenário 3D de história = preset próprio** (`proceduralBackground: { preset: "bus-3d", shot, faces, talk, beats }`):
  - `faces`: expressão de cada personagem na cena (`neutral`, `tired`, `sad`, `surprised`, `gentle`, `shock`, `cry`, `smile-cry`, `shy`, `hopeful`, `happy`).
  - `talk`: janelas `{who, startSec, endSec}` que mexem a boca só de quem fala.
  - `beats`: segundos (relativos à cena) de ações sincronizadas à fala (porta abre, desenho aparece, "VÔ" surge).
  - Tema novo = copiar `BusScene3D.tsx`, trocar cenário e shots e reaproveitar `Head` / `Arm` / personagens.
- **Visual massinha:** `MeshStandardMaterial` com `roughness` de ~0,8 + `bumpMap` de ruído + `RoundedBoxGeometry`, com luz quente amarela por dentro e azul-escuro com chuva por fora.
- **Duas vozes (diálogo):** um mp3 por personagem. No projeto, cada fala é um clipe de `voiceover` com `trimStartSec` + `durationSec` + `startSec`, intercalando as vozes. Vozes usadas: Manoel Lopes (motorista de 62 anos) e Yasmin Alves (menina de 8).
- **Ambiente sonoro (chuva, motor, porta, freio) vai "assado" na trilha** (`scripts/mix-ultimo-onibus.mjs`), porque o SFX do editor é limitado a 3 s. O mesmo script zera a música na revelação ("Mariana" → "minha filha") e a traz de volta mais alta no abraço: silêncio na revelação.
- **Enquadramento 9:16:**
  - O FOV horizontal é estreito (~29° com 50° vertical). Por isso a câmera é posicionada pela **largura em metros** que deve caber na tela (`frameBy`), e não por distância chutada.
  - Rosto inteiro precisa de ~0,8–0,9 m de largura, e plano conjunto de ~2 m.
- **QA pegou (corrigido):**
  1. Câmera fora do ônibus: o para-brisa, o limpador ou o painel ficavam na frente do rosto. Para cada câmera, confira se ela fica DENTRO do cenário. Para planos de frente, estacione o limpador.
  2. Volante tapando o crachá: fazer o close de cima.
  3. Plano conjunto impossível de frente num corredor estreito: usar câmera por cima do ombro da menina, vendo o motorista ao fundo.
  4. Close tão apertado que cortava o rosto.
  5. Placa espelhada (girar o plano) e poste atravessando o texto da placa.
- **Legenda do post (modelo):** frase emocional + "marca alguém que…" + pergunta para comentar ("PARTE 2?").

### 10.5 Segundo episódio: "A marmita da Dona Cida" (08/12/2026)
Arquivos: `projects/marmita-cida.json`, `out/MarmitaCida.mp4` (56 s, 18 cenas), `scripts/build-marmita.mjs`, `scripts/mix-marmita.mjs`, `src/components/three/CidaScene3D.tsx` (preset `marmita-3d`).
- **Voz única em 1ª pessoa (idosa):** Ester (`tafm7ExcoJRarAhYvRDv`), `eleven_v4`, ~770 créditos.
- **Silêncio na revelação:** a fala foi dividida em 2 clipes de `voiceover` e ganhou 1,5 s de silêncio antes de "Eu conheço…". A trilha (`mix-marmita.mjs`) zera a música nesse trecho e só volta em "Meu filho".
- **Vários cenários num preset só:** cada cenário fica numa origem distante (corredor em 0,0,0; escada em z 40; cozinha em x 40 etc.). O shot escolhe qual grupo renderizar. Assim dá para ter 5 locais sem que um vaze para dentro do outro.
- **Personagens reaproveitáveis:**
  - `Head` (exportado do `BusScene3D.tsx`) agora tem os tipos `old`, `kid`, `grandma`, `man` e `woman`, com `skinColor`/`hairColor`.
  - `Person` (do `CidaScene3D.tsx`) monta o corpo inteiro a partir de um `PersonCfg`: roupa, avental, touca, boné, chef. Para um tema novo, copie o `CidaScene3D.tsx` e troque os cenários.
- **Suspeitos errados com X:** o carimbo X aparece na palavra "não era" (`beats`) e o plano dele SEMPRE gira de frente para a câmera (`atan2(cam - x)`). Visto de lado, o X vira um risco fino.
- **QA pegou (corrigido):**
  1. Metal sem env map fica marrom-escuro: usar cinza claro com `metalness` baixo (~0,15).
  2. Câmera fora do corredor estreito (2,5 m) mostrava só a parede: usar FOV 70 em corredores, ou largura menor.
  3. Personagem de costas com cabelo e touca escuros vira uma bola preta contra a luz: touca colorida e cabelo menos escuro. Melhor ainda, filmar de lado ou de 3/4 com uma luz quente no rosto.
  4. Fundo vazio atrás do personagem no patamar: fechar o cenário com parede atrás de toda câmera reversa.
  5. A partícula (farinha) saía longe do objeto: calcular a posição do mundo a partir do grupo rotacionado.
  6. Pegadas brancas sobre piso claro sumiam: sombra escura por baixo e opacidade mínima de 0,45.
  7. Texto de tela de celular estourando a largura: frases curtas ("visto há 2 anos").
- **Legenda do post:** emoção + "manda pra alguém que você tá com saudade" + "PARTE 2?".

### 10.6 Terceiro episódio: "The Locker That Was Never Opened" (08/12/2026, inglês, terror)
Arquivos: `projects/locker-13.json`, `out/Locker13.mp4` (51 s, 17 cenas), `scripts/build-locker.mjs`, `scripts/mix-locker.mjs`, `src/components/three/LockerScene3D.tsx` (preset `locker-3d`).
- **Voz:** Tilly (`MkTSSXNgnBULS6ek4pon`), `eleven_v4`, com sussurro e ~665 créditos. As mensagens do celular **não vão na voz**: o texto falado pula as notificações, que aparecem só na tela do celular 3D (textura de canvas trocada por `beats`). Assim o vídeo funciona no mudo e a voz não fica lendo SMS.
- **Silêncio total antes do CTA:** a trilha tem um "gate". Tudo morre no fim da batida da porta, ficam 3 s de silêncio absoluto e o "PART 2?" entra com um impacto grave. No projeto, o CTA começa em `END + 3`.
- **Plano de POV "de dentro do armário":** câmera atrás das frestas reais da porta, que são lâminas escuras de verdade e não textura, olhando a personagem. A foto que aparece no celular usa o mesmo enquadramento desenhado em canvas, e é essa coerência que dá o arrepio.
- **QA pegou (corrigido):**
  1. Terror escuro demais virou tela preta. Mesmo no "escuro", mantenha ambient ~0,45 + hemisfério ~0,55 + luzes pontuais por cena, e a névoa começando a 8 m.
  2. `spotLight` sem `target` aponta para o nada e deixou um plano inteiro preto. Use `pointLight` perto do personagem.
  3. A tela do celular ficava preta antes da notificação. Tenha uma tela de bloqueio ("lock") como estado inicial.
  4. A câmera "de dentro" ficava perto demais das frestas: recuar e fechar o FOV (58).
  5. O rosto `shock` parecia sorriso nesse personagem. Teste cada expressão no close antes de usar; aqui `sad` funcionou melhor.
- **Legenda do post (EN):** "Would you open it? Comment OPEN or RUN 👇 PART 2?"

### 10.7 Quarto episódio: "The Letter She Never Sent" (08/12/2026, inglês, emotivo, 2 vozes)
Arquivos: `projects/the-letter.json`, `out/TheLetter.mp4` (52 s, 19 cenas), `scripts/build-letter.mjs`, `scripts/mix-letter.mjs`, `src/components/three/LetterScene3D.tsx` (preset `letter-3d`).
- **Vozes:**
  - June (narradora de 14 anos): Clara (`pabHCu8H1xbiAPTlGaft`), 457 créditos.
  - Avó lendo a carta: Grandma Maria (`A0g6t0RQc9zkMPsGNEIG`), 270 créditos.
  - O `build-letter.mjs` intercala os trechos (`SEGS0`: voz, início, fim, pausa) e calcula `trimStartSec`/`durationSec` sem vazar a palavra seguinte do mp3 de origem.
- **Carta revelada linha por linha na voz da avó:** `beats[0]` = ação da cena; `beats[1..]` = horário em que cada linha aparece. Os tempos são relativos à cena, e os negativos são linhas já escritas. Toda cena que mostra a carta recebe a lista inteira, então a carta é sempre coerente com a fala.
- **Silêncio antes da última linha:** 1,3 s sem voz e sem música antes de "I loved you before I met you". O piano volta mais cheio depois.
- **Flashback sem trocar de arquivo:** o mesmo cenário, com luz e névoa mais alaranjadas (sépia) e a avó jovem sentada na MESMA cadeira. No plano final as duas épocas aparecem juntas (vista de cima: a avó de costas, a June de frente).
- **Biblioteca com milhares de livros:** `InstancedMesh` com cor por instância (1 draw call por estante). As cartas aparecem como abas creme saindo do topo dos livros. Elas precisam ficar **de frente para a câmera**: uma placa fina de lado some.
- **`Person` ganhou `longHair`** (mechas laterais + traseira). Sem ela, a personagem feminina parecia menino de cabelo curto.
- **QA pegou (corrigido):**
  1. Luz quente demais estourou a pele e o suéter: ambient 0,38 + hemisfério 0,45 + key de rosto 0,6.
  2. A faixa de sol (caixa aditiva) passava na frente da câmera nos closes: só ligar nos planos abertos.
  3. A câmera "de cima da carta" ficava dentro da cabeça da June. Nos inserts da carta, esconda a personagem e use uma câmera quase vertical do lado de quem lê, senão o texto aparece de cabeça para baixo.
  4. O relógio ficou com fundo preto: textura circular precisa de `transparent: true`. Ponteiro das horas = `3 + min/60`, para chegar às 4:00 exatas na palavra "four".
  5. O livro azul ficou escondido atrás da coluna da estante: posicione a vaga no meio de um vão (as colunas ficam a cada `w/cols`).
  6. O CTA sem `buttonText` mostra "Subscribe & Follow". Sempre defina o botão ("Send it ♥", "PART 2?").
- **Legenda do post (EN):** "Some people love you before they even meet you. 💌 Send this to someone you miss."

### 10.8 Retenção: calibragem do roteiro (pesquisa do Muse, 08/12/2026)
Feedback do usuário depois dos 4 episódios: "as animações estão muito boas, só preciso de uma história mais interessante, que segure a pessoa no vídeo por mais tempo". **A animação já está resolvida; agora o gargalo é o roteiro.**

**Diagnóstico dos nossos episódios:** a Marmita e a Carta deixavam o final previsível cedo (na Carta, quando a avó acerta o suéter, o público já sabe o resto). O Locker segurou melhor porque cada cena abria uma dúvida nova.

**5 reels de referência analisados (segundos estimados):**

| Reel | Curtidas | Duração | Revelação | Perguntas antes dela |
|---|---|---|---|---|
| A Luz e o Davi (@aluzeodavi) | 72,9 mil | ~38 s | ~30 s (79%), "Você continua sendo meu" | 4 |
| Shelter For Souls | 70,8 mil | ~30 s | ~24 s (80%), a árvore que bloqueou o caminho o salvou | 3 |
| O passado do avô (@ferrera_visuals) | 5,7 mil | ~30 s | ~19 s (63%), a dor do avô diminui a dela | 3 |
| THE DROP Part 1 (@inspired_bolt) | 14,9 mil | ~50 s | sem revelação: cliffhanger aos ~35 s (a voz diz "STAY"), resposta só na Parte 2 | 4 |
| A cidade que não dorme | 130 mil | ~40 s | cedo, ~12 s (30%): um cachorro gigante dorme sobre os prédios; o resto explica o "como" do mundo | 2 |

**Regras de calibragem:**
- **Vídeo com reviravolta:** revelação entre 60% e 80% (média ~75%), com **3 a 4 perguntas novas antes dela**, cerca de 1 a cada 8–10 s. Num roteiro de 45 s, a revelação cai em **33–35 s** e há 4 perguntas no caminho.
- **Vídeo de lore/mundo:** pode revelar cedo (~30%) e segurar com o "como esse mundo funciona".
- **Cliffhanger:** adia a revelação e troca a resposta por votação/comentário (Parte 2).
- Uma pergunta que só se responde no fim, posta nos primeiros 3 s. Nunca deixar um momento de "já entendi tudo".
- A reviravolta precisa mudar o sentido do que veio antes, não só confirmar o que o público já desconfiava.
- Final que pede ação: o comentário vira parte da história (ex.: "comenta um nome, o mais curtido vira a Parte 2").
- Contador/número na tela cria tensão sem gastar fala.

**Saturação de ganchos no nicho:**
- **"3h07 / ligação das 3h33 / campainha de madrugada":** muito batido (dezenas de séries BR, quase meme, pouco engajamento). **Evitar.**
- **Monstro/criatura:** meio-termo, usável mas reconhecível ("I'm Not A Monster Part 1", 53 mil curtidas).
- **Gravação misteriosa** (fita, áudio antigo, câmera de segurança): **o menos usado**; nenhum reel viral de historinha animada com ela como gancho central. Cuidado: a gravação tem que ser o CENTRO da história, não só um celular tocando (isso já existe, ex.: a voz no celular do THE DROP).

**Próxima história escolhida (pelo Muse, guia seção 5, História 2 reescrita): "The Tape in Locker 13"**, em inglês, 45 s. A Mia toca uma fita com a PRÓPRIA voz avisando; a data da fita é amanhã; o sinal toca à noite; "This is the third time"; revelação aos ~34 s: a segunda fita no bolso, com a letra dela (ela está num loop). O armário abre com dezenas de fitas, "PART 2?" e votação PLAY / BURN IT. Notas de produção:
- Dá para reaproveitar o corredor e o armário do `LockerScene3D.tsx`.
- A voz da fita é a mesma atriz da Mia, com filtro de fita (passa-banda + chiado) aplicado no mix.
- O "Don't look at the stairs" fica como gancho aberto para a Parte 2.
- Produzido em 08/12/2026 (ver 10.9).

**Ideias pendentes (aguardando escolha do usuário; não produzir sem OK):**
- **A gravação** (gancho menos usado): *"Minha mãe me mandou um vídeo da câmera da sala. Sou eu, dormindo no sofá. O problema: eu tava viajando."* A "outra eu" olha para a câmera e escreve um bilhete na geladeira com a minha letra, avisando algo de amanhã. Final que emenda no começo.
- **O monstro das perguntas** (ideia do usuário): roteiro de ~150 palavras já escrito. Ela pergunta "Qual é o seu nome?", o monstro não sabe e chora; CTA "comenta um nome, o mais curtido vira a Parte 2".

### 10.9 Quinto episódio: "The Tape in Locker 13" (08/12/2026, inglês, terror em loop, calibragem 10.8 aplicada)
Arquivos: `projects/tape-locker-13.json`, `out/TapeLocker13.mp4` (55 s, 18 cenas), `scripts/build-tape.mjs`, `scripts/mix-tape.mjs`, `scripts/tape-filter.mjs`. Os shots novos ficam no próprio `LockerScene3D.tsx` (preset `locker-3d`): mesmo corredor e mesma Mia do episódio 10.6, o que dá cara de série.
- **Retenção aplicada:**
  - 4 perguntas antes da revelação: de quem é a voz? como foi gravada ontem? por que a data é amanhã? o que acontece quando o sinal tocar?
  - Revelação em ~37 s de 55 s (~67%): "Check your pocket", e a segunda fita está na letra dela.
  - Depois disso, o armário abre com dezenas de fitas datadas no futuro, ficam 3 s de silêncio total e entra "PART 2?" com a votação PLAY / BURN IT.
  - Contador na tela sem gastar fala: "ATTEMPT #3". Card "Today is DEC 8." na palavra "tomorrow".
- **Mesma atriz em dois registros:** Tilly (`MkTSSXNgnBULS6ek4pon`) gravou dois mp3, um da Mia ao vivo (443 créditos) e um da fita (281 créditos). O `build-tape.mjs` intercala os dois com `SEGS0` (o mesmo esquema do 10.7).
- **Efeito de fita cassete sem ffmpeg:** o `npx remotion ffmpeg` não tem os filtros `highpass`, `lowpass` nem `tile`. O `scripts/tape-filter.mjs` faz tudo em Node:
  - biquads (passa-alta 350 Hz + passa-baixa ~3,4 kHz);
  - wow/flutter (delay modulado);
  - saturação `tanh` e chiado.
  - Uso: decodificar o mp3 para wav com `npx remotion ffmpeg -i in.mp3 out.wav` e depois rodar `node scripts/tape-filter.mjs in.wav out.wav`.
- **Trilha (`mix-tape.mjs`):**
  - clique do walkman no play, chiado mais alto só nas falas da fita (`fitaSpans` vem do build);
  - sinal elétrico de escola, passos correndo, batimento acelerando do bolso até o armário, rangido da porta;
  - gate que zera TUDO 3 s antes do CTA.
- **Data impossível na tela:** o array de datas gerou "JAN 32" até "JAN 44". Gere datas com o limite de dias de cada mês e leia os rótulos na prévia.
- **QA pegou (corrigido):**
  1. Cinco cenas quase pretas (fita no chão, escada, sinal, corredor girando, close): cada plano precisa de uma `pointLight` própria perto do assunto, e o "olhar ao redor" precisa de uma luz presa à câmera.
  2. Close da Mia todo preto: a câmera ficava dentro da fileira de armários. A Mia fica a ~0,8 m dos armários; abra o FOV (66) e gire a direção para longe da parede.
  3. Duas cenas com o mesmo plano do walkman: a segunda virou o POV de dentro do armário (`from-inside-tape`, com walkman no lugar do celular). Esse plano é o mais arrepiante do vídeo.
  4. Porta da escada escura sobre o fundo preto: clareie a folha da porta e coloque uma luz rente a ela. O vão continua preto de propósito.

### 10.10 Feedback do usuário depois do 5º episódio (08/12/2026): sentido e transições
"As histórias têm que fazer mais sentido" e "as transições são boas, mas você usa demais, repete a mesma ou usa no momento errado". **Valem para toda historinha daqui em diante.**

**A história tem que fazer sentido (lógica interna):**
- Antes do roteiro, escreva em 1–2 frases **a regra do mundo** (por que aquilo acontece). Exemplo para The Tape: "toda noite que ela não obedece a fita, o dia recomeça e ela grava uma fita nova para si mesma".
- **Todo elemento estranho tem que ser pago** até o fim do vídeo. Se a cena não explica nem ajuda a entender a regra, corte. Na Tape sobraram mistérios soltos demais: o sinal à meia-noite, a lama no sapato, a escada e as 66 fitas sem explicação.
- **Só UM mistério fica aberto para a Parte 2.** O resto o espectador precisa conseguir explicar com as próprias palavras.
- Teste antes de gravar a voz: resuma a história em 3 frases (começo → virada → por que a virada faz sentido). Se não der, o roteiro não está pronto.
- A reviravolta tem que ser **inevitável olhando para trás**: as pistas estavam lá (ex.: a voz era dela, a data era amanhã), e não inventadas na hora.

**Transições com intenção (substitui "transição de 0,75–1,0 s em todo corte" nas historinhas).** *Atualizado em 10.13/10.15: no máximo 1 whip + 1 corte seco + 1 flash, e nenhum som de transição. A lista abaixo vale só para o significado de cada tipo.*
- **A maioria dos cortes (~70%) é discreta:** `smooth-fade` curto (0,3–0,4 s), sempre o MESMO tipo, e sem whoosh. Isso vale para cortes dentro do mesmo momento (close → plano geral → detalhe).
- **Transição marcada só quando a história muda,** no máximo 3–4 por vídeo, cada uma ligada a UM significado e sempre o mesmo:
  - `whip-left`/`whip-right` = ação brusca ou susto (sinal toca, começa a correr);
  - `cross-blur` lento (0,8–1,0 s) = passagem de tempo, flashback, troca de lugar;
  - `morph-zoom` = mergulho num detalhe que importa (etiqueta, bilhete);
  - `flash` curto = revelação (no máximo 1 por vídeo).
- **Nunca** coloque duas transições marcadas seguidas, nem uma transição marcada durante uma frase importante. A transição cai na pausa e o significado da cena manda no tipo.
- Nenhum whoosh, nem nas transições marcadas (10.13).
- Antes de renderizar, liste os cortes com tipo e motivo. Se não houver motivo, o corte é discreto.

### 10.11 Sexto episódio: "The Voice in Locker 13" (08/12/2026, inglês, terror com regra clara; primeiro com as regras 10.10)
Arquivos: `projects/voice-locker-13.json`, `out/VoiceLocker13.mp4` (~68 s, 20 cenas), `scripts/build-voice.mjs`, `scripts/mix-voice.mjs`, `scripts/muffle-filter.mjs`. Os shots novos (`v-empty`, `v-lights`) ficam no `LockerScene3D.tsx`.
- **Regra do mundo, escrita antes do roteiro:** quem abre o armário 13 faz o dia recomeçar. Só o que está no bolso volta junto. A coisa lá dentro imita a sua voz. **Mistério aberto: só um** (qual das duas vozes é a verdadeira). O resto se explica dentro do próprio vídeo.
- **Revelação** em ~46 s de 68 s (67%). O vídeo ficou mais longo que o plano de 45–50 s porque as tomadas de voz saíram lentas. Na próxima, peça um ritmo mais rápido na tag (`[tense, fast]`) ou corte frases.
- **Transições (10.10 aplicada):** 16 cortes discretos (`smooth-fade` de 0,35 s, sem whoosh) e só 4 marcados:
  - `flash` = o dia recomeçou;
  - `morph-zoom` = a etiqueta da fita;
  - `cross-blur` = entrada e saída do flashback;
  - `whip` = as batidas no armário.
- **Três registros com uma atriz só** (Tilly):
  - Mia ao vivo (mp3);
  - Mia na fita (`tape-filter.mjs`);
  - a "coisa" imitando a voz de dentro do armário. É o mp3 da Mia passado no `scripts/muffle-filter.mjs` (passa-baixa ~1 kHz, ressonância metálica e eco curto). O efeito custa zero crédito.
- **Flags de episódio dentro de `faces`:** `mood: "morning"`, `prop: "none"`, `empty: "1"`, `label`, `sub` e `scratches`. Assim o schema não muda, porque o preset lê o que precisa.
- **Modo manhã:** o "mesmo dia recomeçando" precisa ser OUTRA luz, não a mesma noite. Use painéis acesos sem piscar, fundo e névoa azul-acinzentados e ambient alto. Na 1ª prévia, manhã e noite pareciam iguais.
- **Flashback com o mesmo enquadramento:** o plano de dia e o de noite usam a mesma câmera (`stop-front`), só a luz muda. O público entende o loop sem explicação.
- **QA pegou (corrigido):**
  1. Uma cena mostrava o armário 30 enquanto a voz dizia "locker thirteen". Confira se o plano bate com a fala, não só se está bonito.
  2. Os riscos de contagem cobriam a palavra "ME" da etiqueta: passe o texto gerado para um canto livre.
  3. Uma cena ficou com 6,4 s parada: divida em duas.
  4. Mixers que recebem tempos por argumento precisam VALIDAR os argumentos. Rodar com valores errados sobrescreveu a trilha de outro episódio.
- **Legenda do post (EN):** "Two voices. One of them isn't her. 🔒 Which one do you trust? Comment OPEN or DON'T 👇 PART 2?"

**Aprovado pelo usuário (09/12/2026): "ficou muito bom".** Esta é a receita validada para as próximas historinhas:
1. Escrever a regra do mundo antes do roteiro.
2. Pagar todo elemento estranho dentro do vídeo e deixar só 1 mistério aberto.
3. Fazer a maioria dos cortes discretos e só 4 transições marcadas, cada uma com significado fixo.
4. Repetir o mesmo enquadramento no flashback, trocando só a luz.
5. Gravar uma voz "imitada" com filtro na mesma atriz.

Ponto a melhorar: o ritmo da voz (68 s ficou longo; mirar 45–55 s).

### 10.12 Feedback crítico do usuário (09/12/2026): Cenários Vivos, Ação Completa e Narração Reativa (**OBRIGATÓRIO**)
> *"A edição está muito boa, mas você não está acrescentando cenários nem detalhes. Quando o bicho persegue o cara, tem só 1 cena dele atrás — não tem perseguição de verdade, não tem o cara fugindo, virando pra outro lado, suando, tentando sair e vendo algo acontecer quando olha pra trás. Você está pensando só na edição e esquecendo dos cenários e da ação."*

**Regras obrigatórias para TODA historinha animada daqui em diante (valem acima de qualquer efeito de edição):**

1. **Edição boa é o básico — CENÁRIO + AÇÃO + ATUAÇÃO são o filme.**
   - Nunca sacrifique o desenvolvimento de uma perseguição, fuga ou tentativa de saída para correr direto para o próximo corte ou para a conclusão.
2. **Ação NUNCA se resume a 1 plano estático (Decupagem obrigatória em 4–5 etapas):**
   - Se a história envolve perseguição, fuga ou busca, **mostre o processo inteiro acontecendo em movimento**:
     1. **Percepção & Decisão:** personagem em um ambiente rico percebe a ameaça e reage em voz alta (*"Eita, ele tá me seguindo… vou dobrar por esse beco pra despistar"*).
     2. **Mudança Real de Cenário / Rota:** o personagem atravessa **múltiplos micro-cenários distintos** (ex.: rua principal com lojas/placas → esquina → beco estreito com lixeiras e muro → cruzamento com carro estacionado/poça → portão/escada/varanda → interior da casa). Nunca deixar a história inteira no mesmo fundo repetido.
     3. **Movimento & Reação Física Visível:** câmera acompanhando a corrida com o cenário passando atrás, plano lateral correndo, pés batendo no chão/poça, POV olhando por cima do ombro, **gotas de suor escorrendo no rosto, respiração ofegante, olhos arregalados checando os lados, mãos tremendo na chave/porta**.
     4. **Olhar para trás → Algo ACONTECE no cenário:** sempre que o personagem olha para trás ou vira uma esquina, **um micro-evento físico acontece** (a criatura cortou caminho e já apareceu na frente, a luz do poste estoura, o portão emperra, algo cai no beco, uma sombra cruza a parede).
     5. **Consequência / Chegada:** entrada no ambiente seguinte com ação física real (trancar o ferrolho tremendo, encostar ofegante, olhar pelo vidro/olho mágico).
3. **Narração Reativa no Momento ("Viver a cena", não resumir no passado):**
   - **Errado (resumo seco):** *"Corri direto para a varanda, bati a porta e tranquei."*
   - **Certo (vivido na hora):** *"Eita, ele tá me perseguindo. Virei à direita no beco pra despistar. Olhei pra trás — nada. Achei que tinha escapado… até dobrar a esquina e dar de cara com ele."*
   - O espectador precisa acompanhar o raciocínio do personagem tentando sobreviver/resolver o problema passo a passo.
4. **Cenários Cheios de Detalhes de Mundo (Zero "chão vazio com 2 caixas"):**
   - Todo cenário 3D/2D deve ter **props e camadas ambientais reais** que dão vida ao lugar:
     - **Rua / Bairro:** calçada com textura/studs, carros estacionados, postes de luz, placas de rua/PARE, lixeiras, bancos, fachadas de lojas com letreiro luminoso, árvores, cercas, poças refletindo luz.
     - **Beco / Atalho:** muros de tijolo/bloco, canos na parede, caçamba de lixo, portão/grade de ferro, lâmpada piscando, caixas empilhadas.
     - **Interior (casa/escola):** tapetes, quadros/fotos na parede, móveis (mesa, sofá, bancada), fechadura/maçaneta visível, interruptor, objetos cotidianos sobre a mesa.
5. **Storyboard de Cenários & Atuação ANTES de escrever JSON ou código:**
   - Antes de gerar voz ou montar cena, escreva obrigatoriamente um mini-mapa:
     - **Rota espacial (3 a 5 micro-cenários):** onde começa → para onde desvia → onde acontece o obstáculo → onde termina.
     - **Atuação física por plano:** o que o corpo/rosto faz (suor, tremor, corrida atravessando o cenário, tropeço, virada brusca de cabeça).
     - **Props do cenário:** pelo menos 4–5 elementos físicos visíveis em cada ambiente.
6. **Padrões Técnicos Consolidados do Motor Roblox R6 3D (`roblox-steps-3d`, `roblox-lurker-3d`):**
   - **Personagem:** hoje use o `ToonChar` (10.15). **Rostos:** sempre usar decal transparente curvado em `cylinderGeometry` aberto rente à cabeça cilíndrica (nunca `<Plane>` quadrado chapado).
   - **Compensação de overlap das transições:** nos scripts `build-*.mjs`, expandir cada cena em `start = cut - dIn/2` e `end = nextCut + dOut/2` para que o vídeo final tenha exatamente a duração da trilha/voz e zero dessincronia nas legendas.
   - **Render 3D no Windows:** usar `--concurrency=3` (já automático no `scripts/studio.mjs` para presets `*-3d`).

### 10.13 Sétimo episódio: "The Lurker V3" (09/12/2026, inglês, perseguição com as regras 10.12)
Arquivos: `projects/the-lurker-v3.json`, `out/TheLurkerV3.mp4` (~59 s, 23 cenas), `scripts/build-lurker-v3.mjs`, `scripts/mix-lurker-v3.mjs`, `scripts/glass-filter.mjs` e `src/components/three/RobloxLurkerV3Scene3D.tsx` (preset `roblox-lurker-v3-3d`). As V1 e V2 foram feitas pelo Gemini, sem ElevenLabs. A V3 refaz a história com voz de verdade e com perseguição de verdade.
- **Regra do mundo, reescrita antes da voz:** o Lurker é o próprio Sam do futuro. Ele não persegue o Sam: ele bloqueia todo caminho que leva para casa porque a coisa já está na cozinha. O bilhete tem a mesma letra da lista de compras ("— S."). Fica um mistério só: o que há na cozinha.
- **6 ambientes com props e a rota inteira (10.12 aplicada):**
  1. rua do centro: lojas com letreiro, carros, táxi, ponto de ônibus, hidrante, vapor de bueiro;
  2. beco: caçambas, escada de incêndio, varal, gato, lata que cai;
  3. esquina Maple St: placa, semáforo piscando, poste que estoura;
  4. quintal da casa 27: cerca, portão, caixa de correio;
  5. porta: chave tremendo, ferrolho;
  6. corredor mobiliado: mesinha, cabideiro, quadros e luz vermelha vazando por baixo da porta da cozinha (pista plantada cedo).
- **Etapas da perseguição:** percepção → desvio pelo beco → o Lurker acompanha do outro lado do muro → ele já está na frente na esquina, de braços abertos → o Sam dá a volta nele → corrida até a porta → ferrolho.
- **Voz (ElevenLabs, `eleven_v4`, `generations_count: 1`), 1.009 créditos no total:** a mesma voz faz o Sam e o Sam do futuro. O sussurro pelo vidro passa pelo `scripts/glass-filter.mjs` (passa-baixa + eco curto), sem gastar crédito. Quando o status da geração não trouxe os tempos das palavras, `creative_transcribe_audio` (scribe) resolveu.
- **Compressão segura de pausas:** só corte silêncios maiores que 0,4 s **em que nenhuma palavra começa**. Assim os sussurros, que têm pouca energia, não são cortados.
- **Transições (10.10):** a maioria é `smooth-fade` de 0,3 s. Só 4 são marcadas:
  - `whip-right`: o Sam começa a correr;
  - `whip-left`: o Lurker aparece na frente na esquina;
  - `morph-zoom`: o bilhete;
  - `flash`: o rosto revelado.
- **QA pegou (corrigido):**
  1. **Câmera dentro de um carro ou de um personagem:** no plano da rua, a câmera ficava dentro do carro vermelho. No plano da esquina, ficava dentro da cabeça do Sam. **Plano POV = esconda o narrador.**
  2. **Objeto entre a câmera e o assunto:** a árvore tapava a casa, a caixa de correio tapava o Sam no quintal e a caçamba tapava o muro. Antes de cada plano, trace a linha câmera → assunto e tire o que estiver no meio.
  3. **Plano aberto sem personagem:** a câmera alta da esquina mostrava só o chão. Confira os ângulos: o personagem precisa estar dentro de metade do FOV horizontal (~15° em 9:16 com FOV vertical de 50°). Para mostrar perseguidor e fugitivo juntos, ponha os dois no mesmo z (lado a lado) e recue a câmera.
  4. **Papel sumindo dentro do tapete:** a folha em y 0,016 ficava abaixo do capacho (topo em 0,026). Papel deitado sempre fica 1 cm acima da superfície em que está.
  5. **Duas folhas no mesmo lugar:** o bilhete cobria a lista de compras, então a comparação da letra não aparecia. Coloque as duas lado a lado, com a câmera do lado de quem lê.
  6. **Plano "consegui" sem o Sam:** a câmera ficava ao lado dele. Coloque o personagem encostado na porta com a câmera de frente. Na cena "percebi", use o ombro dele em primeiro plano e a porta da cozinha ao fundo.

**Feedback do usuário sobre a V3 (09/12/2026): "ficou muito bom".** Ele gostou da voz, da corrida, do suor e da volta para casa, e pediu duas coisas: (a) ambientes ainda melhores; (b) **"os sons das transições se repetem e incomodam"**. A regra abaixo vale daqui em diante:
- **Zero som de transição do editor nas historinhas:** whoosh/boom em `transition.sfx` e `overlay.sfx` ficam `"none"`, inclusive no gancho e no CTA. Os sons vêm só da trilha assada e **são da cena** (passos, poste estourando, ferrolho, porta). Antes de renderizar, conte os impactos e confira se algum toca em dobro: na V3, o boom do CTA e o da esquina saíam do editor E da trilha.
- **No máximo 2 transições marcadas** por vídeo: a que inicia a ação (whip) e a da revelação (flash). O susto funciona melhor como **corte seco** (`type: "cut"`), sem efeito nem som. O resto é `smooth-fade` de 0,3 s.
- **Ambiente vivo, de forma barata:**
  - **chuva fina determinística:** um `lineSegments` só, com as posições em função de `t`, centrado à frente da câmera (`Rain` em `RobloxLurkerV3Scene3D.tsx`). A chuva também aparece pelo vidro nas cenas de dentro de casa, e o chiado dela fica na trilha, abafado depois que a porta fecha;
  - **pessoas comuns ao fundo** que não percebem a ameaça (ponto de ônibus com celular, gente andando, alguém na porta do restaurante);
  - **profundidade nos vãos:** todo beco ou vão visível precisa de uma parede de fundo com uma luz, senão vira um buraco preto;
  - **interiores com textura:** papel de parede (`MeshStandardMaterial` + `canvasTex` em repeat), espelho, relógio, sapatos na porta e luminária de teto.
- **Causa real do "whoosh em todo corte" (achada depois):** o `build-lurker-v3.mjs` gravava `scene.transitionIn`, mas o editor só lê `scene.transition`. Toda cena ficava sem transição e caía no padrão do `flow`, que é um fade **com `whoosh-soft`** (`src/utils/timeline.ts`). Resultado: 22 whooshes, e nenhuma das transições planejadas era aplicada. O mesmo erro está no `build-lurker.mjs`, no `build-lurker-v2.mjs` e no `build-million-steps.mjs` (feitos pelo Gemini). **Antes de renderizar, liste `scenes[].transition` (tipo/sfx) no JSON gerado.** Se aparecer `NONE` em alguma cena depois da primeira, essa cena vai ter whoosh.

### 10.14 Oitavo e nono episódios: "The Clock Town" e "Everything Comes Back in 24 Hours" (10/12/2026, inglês)

| | The Clock Town | Everything Comes Back (**aprovado**) |
|---|---|---|
| Arquivos | `projects/clock-town.json`, `out/ClockTown.mp4` (57 s) | `projects/everything-comes-back.json`, **`out/EverythingComesBackV6.mp4`** (59 s, 25 cenas): versão final |
| Scripts | `build-clock-town.mjs`, `mix-clock-town.mjs` | `build-comeback.mjs`, `mix-comeback.mjs` |
| Preset | `clock-town-3d` (`ClockTownScene3D.tsx`, ainda com o `RobloxChar` antigo) | `comeback-3d` (`ComebackScene3D.tsx`, com `ToonChar`) |
| Vozes | Leo: Chase (`6AeMEyThQGg0j3LDTqnQ`); pai: Nick (`i7oCeRHIZbW2A6cmVWY9`) | Max: Zeko (`NbwUXrHWHf4AU3TvmqfP`) |
| Regra do mundo | A cidade fica em cima de um relógio em contagem regressiva; a cada hora a sombra leva quem toca o chão | Tudo o que você faz a alguém acontece com você 24 h depois, o bem também |
| Mistério aberto | O que acontece no zero | Do que ele precisará ser salvo (e por quem) |

Reação do usuário ao "Everything Comes Back" final: **"ficou incrível… isso aí mesmo"**. É o modelo atual de historinha; a receita está na 10.15.

### 10.15 RECEITA VALIDADA (10/12/2026): o padrão para toda historinha daqui em diante
Tudo abaixo saiu das 6 versões do "Everything Comes Back", com o feedback do usuário em cada uma. Vale junto com as regras de história (10.10: regra do mundo, 1 mistério aberto) e de cenário/ação (10.12).

**Personagens e atuação**
- **Estilo Roblox (pedido do usuário, 11/12/2026): use `src/components/three/RobloxR6.tsx`** (via `Person`; mesmas props do `ToonChar`). Corpo R6 de 6 blocos lisos, roupa pintada, cabeça direto no tronco, chão liso com textura de material (sem studs). O `ToonChar` (gola, pescoço, punhos) ficou com cara de Lego. Detalhes na 10.16.
- **Movimento vivo (feedback de 11/12/2026: "deixar os movimentos mais humanos"):** personagem parado nunca fica duro. O `RobloxR6` já faz, com `idle` (0 a 1) e `seed` diferente por pessoa: respiração, troca de peso no quadril, cabeça olhando em volta devagar, aceno de cabeça enquanto fala, braços levemente afastados do corpo e balançando, e ombros girando com a passada na caminhada. Quem está congelado (ou `t={0}`) recebe `idle={0}`. Isso é só movimento, sem acrescentar traços humanos ao boneco (mãos, dedos etc.).
- Gesto de contato precisa de corpo junto: no abraço, os dois se inclinam um para o outro (`tiltX`) e os braços envolvem na altura do ombro e das costas, não esticados retos para a frente.
- Acessórios fazem sentido: toalha sobre os ombros, sacola com alça na mão, o pé que derruba é a própria perna.
- Objeto com tela fica virado para quem usa (`HeldPhone` + `PHONE_ARM_L/R`): primeiro um plano de 3/4 com ele olhando o celular, depois corte para o ponto de vista dele (`hideHead`), com a tela legível.
- Contato físico de verdade: no resgate ele segura a jaqueta, os dois recuam e só então o caminhão passa (objeto perigoso amarrado ao `beat`).

**Voz: a narração é a MENTE do personagem**
- A maior parte é **pensamento**: boca fechada, a mesma voz limpa (sem eco nem filtro; o eco foi reprovado), legenda normal.
- Ele **fala de verdade só em reações curtas** (5 a 8 por vídeo): boca mexendo e legenda entre aspas. Exemplos: "Hey! Why only me?!", "I'm so sorry, man!", "Sir! Wait!", "Oww... my head.", "Okay... I deserved that.", "WATCH OUT!".
- Fala é o que alguém diria naquela hora (dor, susto, desculpa, chamar alguém); contexto, regra e conclusão ficam no pensamento.
- Não narre o que a imagem já mostra: no tombo e no resgate a voz some. A ordem é ação e som, depois a reação falada com atuação (mãos na cabeça no chão, sentado esfregando a cabeça).
- Susto durante pensamento = rosto `wide-shut` (olhos arregalados, boca fechada). Boca aberta sem fala só em queda ou resgate (`gasp`).
- Quem fala aparece de rosto (na corrida a câmera vai à frente dele).
- Gere as reações num mp3 separado da narração, com a mesma voz (~116 créditos), e intercale no build com `place("mind" | "max", ...)`.

**Toque de desenho animado, com equilíbrio**
- Kit visual `CartoonFx.tsx` (`hop`, `squash`, `shake`, `DustRing`, `RunDust`, `DizzyStars`) e kit de sons `scripts/cartoon-sfx.mjs` (`smack`, o "pá!", `bonk`, `boing`, `whistle`, `splash`, `scramble`, `skid`, `yoink`, `plop`, `birds`), sem crédito nem licença.
- Tombo: fica no ar ~0,5 s com os braços girando e um assobio, depois "pá!", poeira e 2 quiques, e estrelas e passarinhos no plano seguinte. Som e imagem usam o mesmo número (`HIT`).
- Só nas ações engraçadas. Da virada em diante, zero cartoon: o final fica sério.
- **Sem balões de quadrinho** (SPLASH!, BONK!): o som basta.

**Som: pouco e só o que a cena justifica**
- Nenhum som do editor (`transition.sfx` e `overlay.sfx` = `"none"`, inclusive no gancho e no CTA). Toda a trilha é assada no `mix-*.mjs`.
- Todo som pertence a uma ação visível: som de corrida exige o personagem correndo na tela desde o primeiro quadro.
- **Tique-taque só enquanto um relógio DE PONTEIRO está em destaque na tela.** Nada de tique-taque contínuo nem de badaladas (reprovado: "tá tocando toda hora"). Relógio de fundo e painel digital não fazem som.
- **Ambiente contínuo (ar, rua, passarinhos) quase inaudível:** `bed(..., 0.02)` no ar, `0.08` na rua. Num nível mais alto ele vira um chiado constante ("um shadow que toca toda hora").
- O "pá!" é o som mais alto e cai numa pausa da voz. Ganho fixo na trilha (não normalizar pelo pico).
- Silêncio total ~1,5 s antes do CTA. Depois do render, `node scripts/loudness.mjs out/<Nome>.mp4` (−14 LUFS).

**Montagem**
- Cortes: quase tudo `smooth-fade` de 0,3 s. Só **1 whip** (a ação começa), **1 corte seco** (o susto) e **1 flash** (a revelação).
- O campo no JSON é `transition` (não `transitionIn`). Liste `scenes[].transition` antes de renderizar.
- Quando a regra depende de horário, a hora aparece no cenário (relógio da escola, "MONDAY 3:00 PM", painel do banco 4:10 / 5:12 / "NEXT: WED 5:12"). Leia a hora de todo relógio na prévia e compare com a fala.
- Legenda: o grupo termina em `.`/`!`/`?` mesmo com aspas depois (`Wait!”` não pode juntar com `“Your wallet!”`).
- Final espelhado: alguém repete atrás dele o mesmo gesto do resgate, e entra o CTA "Who pulls him back? / PART 2?".

**QA que pegou problemas reais**
- Folha de contato: `powershell -File scripts/contact-sheet.ps1 out/previews/<nome>` (6 quadros por imagem). Em cena de ação, gere quadros antes, durante e depois do beat. Abra um close em resolução cheia de cada personagem (roupa torta some na folha).
- Erros já vistos:
  - piscina sem água (buraco no chão = piso em 4 placas);
  - painel visto de lado (câmera na direção da normal);
  - câmera dentro de prédio ou colada num figurante;
  - pessoa deitada fora do quadro (`tiltX` −90° leva a cabeça para −z);
  - braços cruzando o corpo (z positivo em `armL` leva a mão para dentro);
  - mãos tapando a tela;
  - chave de `canvasTex` que não inclui tudo o que muda;
  - texto maior que a textura;
  - letreiro atrás do texto do gancho;
  - cenas acima de 4,5 s (divida em plano geral + close);
  - **cabeça separada do corpo:** a base arredondada da cabeça só encostava no centro e deixava um vão na borda. A borda da cabeça tem de ficar rente ao topo do tronco, e quando a cabeça inclina ela sobe o quanto a borda afundaria (`RobloxR6` já faz);
  - **objeto flutuando:** ao trocar o modelo de personagem, recalcule tudo o que fica apoiado nele (pombo na cabeça, guarda-chuva, mochila, contador no peito). Altura nova = topo da cabeça × escala. Feche um close em cada um desses apoios antes do render;
  - painel com cantos arredondados em textura sem `transparent` (triângulos pretos nos cantos);
  - legenda em cima de um número importante: a câmera mira abaixo dele, para ele ficar acima da faixa da legenda.
  - **objeto segurado flutuando (carro acima das mãos):** nunca chute a altura de algo que o personagem segura ou levanta. Calcule pela ponta da mão (`r6HandTip(lado, rotaçãoDoBraço) × escala`) ou ponha o objeto DENTRO da mão (`handL`/`handR` do `RobloxR6`), e ele acompanha o braço sozinho;
  - **objeto segurado escondido dentro do braço:** logo acima da ponta da mão fica o próprio bloco do braço. Casquinha, celular ou copo saem para a FRENTE do punho (+z ~0,24);
  - **personagem parado como estátua:** todo personagem em cena tem uma ação própria do plano (andar de verdade, pular, segurar a cabeça, olhar em volta), não só o `idle`. Ver 10.18;
  - **pernas de personagem sentado viradas para a câmera:** viram dois blocos enormes na frente. Filme quem está sentado de lado ou de 3/4;
  - **mãos na cabeça tapando o rosto:** braços quase na vertical (`armX ≈ −3,0`) e pouco fechados (`z ≈ ±0,42`), para as mãos ficarem em cima do boné;
  - **janela sem buraco na parede:** moldura na frente de parede inteira esconde o que está lá fora. Parede em 4 peças em volta do vão; confira também o que a barra do meio cobre;
  - **coisa minúscula sem escala:** precisa de referência gigante no quadro (sapato, moeda, hidrante);
  - **HUD em cima do rosto:** contador e selos ficam acima da cabeça; a câmera mira mais alto;
  - **andar sem sair do lugar (moonwalk):** se as pernas fazem passada, a posição muda junto (`x = velocidade × t`).
  - **pose conferida só no começo do plano:** depois de dar ação forte (recuo, salto, inclinação), gere a prévia NO PICO da ação: o rosto pode sair do quadro, as pernas podem virar para a câmera, o corpo pode entrar na frente do assunto;
  - **movimento atuado feito com seno contínuo:** parece flutuante e mecânico. Use poses-chave com pausa (`keyed`, 10.19); seno só para respirar, vento e ciclos de andar/correr.
  - **personagem cortado no 9:16:** um corpo R6 é largo, e a largura que cabe no quadro é `2 · d · tan(hfov/2)`, com `hfov = 2 · atan(tan(fov/2) · 9/16)`. Com fov 42, uma criança (escala 0,8) a 3,3 m ocupa 80% da largura, e o `cameraDrift` do editor ainda corta ~5% das bordas. Em travelling de corpo inteiro, deixe ≥ 5,5 m. Vale também para texto no cenário: uma palavra de 2,8 m precisa de ~8 m de distância com fov 46;
  - **figurante entre a câmera e o assunto:** em cena de multidão, suba a câmera acima das cabeças (y ≥ 2,5) ou confira a linha até o assunto passando por cada posição da multidão;
  - **braço erguido tapando o rosto:** o braço do lado da câmera é o que tapa. Ponha a câmera do lado do braço que está baixo; e quando o gesto precisa aparecer (estender a mão, apontar), use o braço do lado da câmera;
  - **mão na boca de bloco R6 cobre metade do rosto:** para susto, use as duas mãos erguidas na altura do peito;
  - **close de algo seguro no peito (foto, carta):** esconda a cabeça (`hideHead`) e ponha a câmera onde ela estava, olhando para baixo. Por cima do ombro, o boné e o ombro entram na frente;
  - **olhar para trás só com a cabeça:** girar a cabeça 2 rad vira coruja. Gire o corpo (~1,2 rad) e a cabeça (~1,0), com a cabeça chegando depois;
  - **braços "segurando a alça" na caminhada:** o R6 não tem cotovelo, então o braço reto para a frente parece zumbi. Deixe o balanço natural do andar;
  - **nome ou revelação escrita no cenário:** fica legível ≥ 0,6 s antes do corte;
  - **quadro de conferência dentro de uma transição:** mostra o plano seguinte em fusão ("fantasma"). Escolha os quadros de QA fora das sobreposições.

**Reprovado: não repetir**
- Balões de quadrinho.
- Eco ou filtro na voz do pensamento (`mind-filter.mjs`).
- Personagem narrando a história toda de boca mexendo.
- Tique-taque contínuo e badaladas.
- Chiado de ambiente alto.
- Whoosh em transição.
- Mais de 3 transições marcadas.

### 10.16 Décimo episódio: "In This World: 1,000,000 Steps" (10/12/2026, inglês, regra do mundo + emoção, receita 10.15)
Arquivos: `projects/one-million-steps.json`, `out/OneMillionSteps.mp4` (~59 s, 23 cenas), `scripts/build-million.mjs`, `scripts/mix-million.mjs`, `src/components/three/MillionScene3D.tsx` (preset `million-3d`).
- **Regra do mundo:** todo mundo nasce com 1.000.000 de passos, mostrados num contador no peito. No zero a pessoa não morre: fica congelada para sempre no lugar. Fica um mistério só (o que os congelados sentem / "PART 2?").
- **Vozes (384 créditos):** Theo = Chase (`6AeMEyThQGg0j3LDTqnQ`), um mp3 só com pensamento + falas; avó = Grandma Maria (`A0g6t0RQc9zkMPsGNEIG`).
- **Contador no peito:** plano em z ≥ 0,17 (a faixa do `jacketOver` vai até 0,165 e tapava o número). Fonte = `min(100, floor(285/(len*0.6)))` para "1,000,000" caber. Cor: ciano > 5, âmbar ≤ 5, cinza no 0.
- **Relógio de caminhada compartilhado:** vários planos seguidos (`ms-walk` → `ms-hug` → `ms-frozen` → `ms-frozen-end`) usam `tw = t − beats[0]`, então os passos, a contagem e o figurante continuam do mesmo ponto em cada corte. Som de passo + blip no mesmo instante do pouso (+0,47 s).
- **Âncoras com número de ocorrência:** `cut("nobody",3)` / `at("Zero",3)`: a palavra aparece mais de uma vez, e a primeira ocorrência (às vezes com maiúscula) cai no lugar errado.
- **QA pegou (corrigido):** grade da esteira rolante escondendo as pessoas (câmera acima da grade); hidrante na frente do homem congelado; close do contador com a legenda em cima do número (mire a câmera abaixo do contador, para ele ficar acima do centro); plano final de 8,8 s (dividido em dois).
- **Legenda do post (EN):** "Some people spend their whole life walking toward you. 👣 Send this to who you'd spend your last step on."
- **Feedback do usuário (11/12/2026): "tá muito Lego, não tá Roblox" + cantos pretos no contador.** Corrigido na V2 (`out/OneMillionStepsV2.mp4`):
  - **O que entregava "Lego":** pinos (studs) em todo chão e calçada, pele amarela de bonequinho, pescoço com gola redonda, tronco estreito com mangas e punhos saltados, mãos separadas.
  - **Visual Roblox = `src/components/three/RobloxR6.tsx`** (mesmas props do `ToonChar`, é só trocar o componente): corpo R6 clássico de 6 blocos com 1 stud = 0,36 m; pernas 1×2×1, tronco 2×2×1 largo, braços 1×2×1 colados no tronco, cabeça cilíndrica arredondada direto no tronco (sem pescoço); roupa "pintada" em blocos rentes (manga, cinto, sapato), nada saltado; tons de pele variados (não amarelo).
  - **Chão Roblox = liso com textura de material** (`surfMat` em `MillionScene3D.tsx`: grama com fiapos, concreto em placas, asfalto granulado), nunca `studsMat`. A chave do `canvasTex` precisa incluir o `repeat`, senão materiais com repetições diferentes dividem a mesma textura.
  - **Painel com cantos arredondados em textura:** canvas com `clearRect` + material `transparent: true, alphaTest`. Sem isso, os cantos fora do retângulo arredondado aparecem como triângulos pretos.
  - **Fonte de UI Roblox:** sans pesada (`Arial Black`) com contorno preto, no lugar da monoespaçada.
  - Corpo R6 é mais largo: afaste personagens lado a lado (banco) e confira de novo os closes no peito, porque o contador mudou de altura. A câmera mira abaixo do contador, para ele ficar acima da legenda.
- **Feedback sobre a V2 (11/12/2026): "melhorou bastante, ficou muito bom"**, mas com 3 cuidados, corrigidos na V3 (`out/OneMillionStepsV3.mp4`):
  - cabeças um pouco separadas do corpo;
  - pombo flutuando acima da cabeça do homem congelado (a altura dele ainda era a do boneco antigo);
  - movimentos duros. Agora o `RobloxR6` tem movimento vivo (`idle`/`seed`), e o abraço é com inclinação e braços envolvendo.
  As regras gerais estão na receita 10.15 (Personagens e QA).
- **Bebê (pedido de 11/12/2026: "o bebê tá meio ruinzinho"), corrigido na V4 final (`out/OneMillionStepsV4.mp4`):** o bebê era uma bola com 2 pontinhos dentro de uma caixa azul. Agora é o `BabyPram` em `MillionScene3D.tsx`, um bebê Roblox de verdade:
  - cabeça cilíndrica arredondada no mesmo formato do R6, com rosto próprio de bebê (olhos grandes com brilho, bochecha rosada, sorriso aberto);
  - cachinho de cabelo deitado na testa (de pé, parece argola);
  - macacão, um bracinho acenando e o outro sacudindo um chocalho, cobertor e cabeça mexendo;
  - carrinho com capota listrada, alça e rodas com calota.
  Regra geral: personagem secundário que aparece em close (bebê, animal) merece o mesmo cuidado do protagonista: rosto próprio e movimento. Nunca deixe uma forma básica com pontinhos.
- **V4 aprovada pelo usuário (11/12/2026): "ficou top demais".** Estilo Roblox (`RobloxR6` + chão liso + movimento vivo) é o padrão visual das próximas historinhas.

### 10.17 Décimo primeiro episódio: "In This World: Animal Bites Give You Powers" (o vagalume, 11/12/2026, inglês, receita 10.15)
Arquivos: `projects/firefly-bite.json`, `out/FireflyBite.mp4` (~64 s, 24 cenas), `scripts/build-firefly.mjs`, `scripts/mix-firefly.mjs`, `src/components/three/FireflyScene3D.tsx` (preset `firefly-3d`).
- **Regra do mundo:** a mordida de um animal dá o poder dele por um dia, até a meia-noite. Vagalume = ver 10 s no futuro. Em toda visão está escuro (poste quebrado, patinete sem farol, o motoqueiro olhando o celular): por isso fugir não adianta. A virada é o próprio poder do animal: *"Fireflies don't run. They shine."* Mistério aberto: o olho gigante na janela às 11:59.
- **Final do usuário ajustado:** a ideia original ("não consegue mudar nada, só assistir") acabava sem sentido. A virada nova mantém o "não dá pra fugir", mas se explica pelas pistas plantadas (escuro, celular, farol morto).
- **Vozes (358 créditos):** Leo = Zeko (pensamento num mp3, reações "Ow!", "Nice!", "No, no, no…", "What?!" em outro); tio = Nick ("Meow!").
- **Visões com linguagem fixa:** tom azul + vinheta + selo "+10s" (HUD preso à câmera: grupo na posição da câmera com o `quaternion` de `Matrix4.lookAt`, planos a 0,3 m com `depthTest: false`). Toda visão começa com o mesmo brilho sonoro. O público aprende a regra na 1ª visão (o sorvete) antes da visão que importa.
- **Contador na tela (10 → 1) sem gastar fala:** `faces.cdA`/`faces.cdB` = segundos da cena em que ele vale 10 e 1; o valor é contínuo entre cortes. Tique só quando o número muda e só nos planos em que ele aparece.
- **Corte seco com sentido:** a visão da faixa termina em tela preta (plano preto no HUD) e o corte seco volta para o Leo: "No, no, no…".
- **QA pegou (corrigido):**
  1. **Parede sem vão:** a janela era só moldura na frente de uma parede inteira; o céu e o olho ficavam atrás dela. Janela = parede em 4 peças em volta do buraco.
  2. **Mullion na pupila:** a barra do meio da janela cobria exatamente a pupila do olho. Confira o que está no centro do quadro.
  3. **Personagem minúsculo sem escala:** com a câmera rente ao chão, o homem do mosquito parecia de tamanho normal. Precisa de referência gigante no quadro (sapato/perna de um adulto, moeda, hidrante).
  4. **Contador em cima do rosto/boné:** HUD a 0,33 da altura acima do centro e câmera mirando mais alto, para a cabeça ficar abaixo dele.
  5. **Câmera colada no personagem sentado:** as pernas para a frente viram dois blocos brancos enormes. Filme de 3/4.
  6. **Desviar de bola inclinando o corpo** parecia que ele voava: troque por um passo para o lado.

### 10.18 Movimento livre (feedback de 11/12/2026: "os personagens também são blocos, meio parados")
> *"A animação é de bloco, mas parece que o jeito dos personagens também são blocos… melhore essa movimentação, como se eles fossem mais livres. E o carro tá flutuando na mão do cara."*

**Os blocos podem ser blocos; o movimento não.** Corrigido na V2 (`out/FireflyBiteV2.mp4`).
- **`RobloxR6` agora tem camadas de movimento:** passada mais ampla (pernas/braços 1,1×, inclinação na corrida, quique e giro de ombro), quadril trocando o peso (o tronco desliza e rola), respiração, deriva suave do corpo, gestos de mão enquanto fala, um braço que mexe de vez em quando e cabeça que compensa o giro do ombro.
- **Props novas:** `bodyLean` (inclinar o corpo todo: susto para trás, determinação para a frente, ser jogado no freio), `handL`/`handR` (objeto preso na ponta do braço, acompanha tudo) e `chest` (coisa presa no peito, como o contador do 10.16). Exporta `r6HandTip(lado, rot)` para calcular onde a mão está.
- **Cada personagem, em cada plano, tem uma ação escrita:** o leão bombeia o carro para cima e para baixo; os figurantes pulam e seguram a cabeça; o homem-mosquito pula acenando; o tio se inclina no "Meow"; o Leo balança as pernas no banco, anda de verdade até a faixa, anda de um lado para o outro com as mãos na cabeça no pânico, ofega e espia por cima do ombro escondido, sai andando determinado e estufa o peito no "shine"; o motoqueiro é jogado para a frente na freada.
- **Regra:** no storyboard, além de câmera e fala, escreva o VERBO do corpo de cada personagem no plano. Se a coluna estiver vazia, o personagem vai parecer estátua.

### 10.19 Olhar de diretor de animação (checklist pedido pelo usuário em 11/12/2026)
Antes de animar, pense como diretor e não só como editor. Para cada plano, responda:
- **Intenção e peso:** o que o personagem quer neste plano e quanto pesa o que ele carrega ou sente? Peso aparece em antecipação (agachar antes de pular, recuar antes de levantar o carro) e em assentamento (o corpo afunda um pouco depois de pousar ou parar).
- **Pose → movimento → pausa:** movimento bom é pose-chave + transição com easing + segurar a pose (hold). Seno contínuo em tudo parece mecânico ("flutuante"). Use seno só para respiração, ambiente e ciclos (andar, correr).
- **Sobreposição:** as partes não param juntas. A cabeça e os braços chegam alguns quadros depois do tronco e passam um pouco do ponto (overshoot) antes de assentar.
- **Assimetria:** braços e pernas nunca fazem o mesmo movimento ao mesmo tempo (twinning). Defase um lado em ~0,1 s ou mude a amplitude.
- **Silhueta legível:** a pose tem que ser entendida só pelo contorno. Mão tapando o rosto ou braço na frente do objeto importante é erro de staging.
- **Exagero com medida:** cartoon só nas ações engraçadas (10.15); no drama, exagere a pausa, não o gesto.
- **Ambiente vivo em camadas:** cada cenário tem pelo menos 2 movimentos que não dependem do personagem (vento nas árvores, letreiro piscando, carro passando, partículas, vapor).
- **Roteiro de cor:** cada ato com uma temperatura (dia quente → entardecer roxo → noite azul com luz de sódio → visão ciano). A mudança de cor conta a história sem fala.
- **Câmera com motivo:** empurrar devagar na descoberta, câmera na mão (tremida leve) no pânico, travelling acompanhando a corrida, contra-plongée no momento heroico, plongée quando ele se sente pequeno.
- **Fluxo:** roteiro → storyboard (com a coluna do verbo do corpo, 10.18) → animatic (prévia em baixa com a voz) → layout (câmera e linha de visão livres) → blocking das poses → transições e polimento → luz → render → legenda e cor → mix.
- **Aplicado na V3 do vagalume (`out/FireflyBiteV3.mp4`), com `src/components/three/animKeys.ts`:**
  - `keyed`/`key1`: poses-chave com easing por trecho (`io`, `in`, `out`, `back` = passa do ponto e volta, `lin`) e pausa antes/depois;
  - `settle`: tremida amortecida depois de um evento (continuação do movimento: cabeça e braços seguem depois que o corpo para);
  - atraso: amostrar a mesma trilha alguns quadros depois (`key1(t - 0.08, ...)`) para a cabeça ou um braço chegar atrasado;
  - `jumpCycle`: pulo completo (agacha → estica na saída → ar → amassa no pouso → assenta);
  - `handheld`: câmera na mão determinística, só no pânico e na corrida;
  - `RobloxR6` ganhou `squash` (amassa/estica com volume, base nos pés): é o "esmagar e esticar" possível num boneco sem joelho.
- **O que cada plano ganhou:** o leão agacha, faz força e empurra o carro passando do ponto, com os braços defasados e o carro inclinando junto; o figurante pula com antecipação e pouso; o tio recua antes de avançar no "Meow"; a mão mordida puxa de volta e continua tremendo, com a cabeça chegando depois; o pânico vira anda → para → olha por cima do ombro (segura) → volta; antes de correr ele agacha e só então dispara, acelerando; a freada no beco deixa braços e cabeça seguirem para a frente; no "shine" ele primeiro se fecha (braços para dentro, cabeça baixa) e só então se abre, com um braço atrasado.
- **Ambiente vivo:** árvores com vento, carro passando na rua, vapor de bueiro, letreiro "OPEN 24/7" falhando, gota fazendo ondas na poça, cortina mexendo.
- **Câmera com motivo:** aproximação lenta na descoberta (olhos), câmera alta olhando para baixo no "every way I go", câmera baixa olhando para cima no "shine", câmera na mão no pânico e na corrida.
- **Erros desta rodada (já na lista da 10.15):** ação forte empurrou o rosto para fora do quadro ("Ow!"): confira o enquadramento NO PICO da ação, não no começo do plano; inclinação maior levou as pernas sentadas do tio para a câmera: plano de 3/4; personagem recuando entrou na linha câmera → olho da janela: câmera mais alta, por cima do ombro.

### 10.20 Décimo segundo episódio: "In This World: The Monster Under the Bridge" (11/12/2026, inglês, ideia original do usuário)
Arquivos: `projects/monster-bridge.json`, `out/MonsterBridge.mp4` (~68 s, 24 cenas), `scripts/build-monster.mjs`, `scripts/mix-monster.mjs`, `src/components/three/MonsterScene3D.tsx` (preset `monster-3d`).
- **Regra do mundo:** uma vez por ano a cidade sorteia alguém para fazer UMA pergunta ao monstro da ponte velha; se ele acertar, a pessoa some. Ele nunca usa a própria voz: só sabe o que alguém já disse em voz alta, e responde com a voz de quem disse. A Lily pergunta o nome dele, que ninguém nunca disse. Ele não consegue responder e chora. **Mistério aberto:** qual vai ser o nome (o CTA pede nos comentários; "o mais curtido vira a Parte 2").
- **Vozes (530 créditos):**
  - Lily: Clara (`pabHCu8H1xbiAPTlGaft`), um mp3 de pensamento e um de fala;
  - Tom: Chase (`6AeMEyThQGg0j3LDTqnQ`);
  - o monstro com a voz do professor: Nick (`i7oCeRHIZbW2A6cmVWY9`);
  - o monstro com a voz da esposa do Joe: Grandma Maria (`A0g6t0RQc9zkMPsGNEIG`).
- **Voz "emprestada":** cada voz que o monstro imita é um mp3 próprio com a voz da pessoa de verdade. No build, a fonte tem `who: "monster"`, então quem mexe a boca é o monstro e a legenda vai entre aspas.
- **Números na legenda:** a voz fala por extenso, e a fonte do build sobrescreve as palavras (`raw([["7,382", 0.4, 2.32], ...])`), então a legenda mostra "7,382 × 41" e "302,662".
- **Pontos de corte medidos na energia do áudio:** os tempos do scribe às vezes se sobrepõem ou pegam a respiração (ex.: "won." terminava em 14,24 e "Last" começava em 14,24 por energia). Antes de montar, decodifique o mp3 para wav e meça a energia em janelas de 20 ms em volta de cada corte. Corte só onde a energia está perto de zero.
- **Duração:** 5 vozes e 2 silêncios obrigatórios somam ~60 s de áudio. Pausas de 0,05–0,15 s entre os trechos bastam; com 0,25–0,6 s o vídeo foi a 71 s.
- **Flashback no mesmo enquadramento:** o plano por cima do ombro de quem pergunta é o mesmo para o Tom (sépia, de dia), para o Joe (sépia com chuva) e para a Lily (azul da noite). Só a luz muda, com o HUD sépia (tinta + vinheta) nos flashbacks.
- **Roteiro de cor:** praça de manhã quente → rua ao pôr do sol → ponte azul da noite → flashbacks em sépia → olhos do monstro passando de azul-frio para âmbar no plano na altura dos olhos dele (`warm`).
- **Peças novas no `MonsterScene3D.tsx`:**
  - `Monster`, com os parâmetros `open`, `mouth`, `warm`, `cry`, `bow`, `fwd`, `flare`, `tremble` e `look`. As pupilas seguem quem pergunta, e a boca abre para baixo;
  - `VanishFx` (brilho + faíscas subindo do volume do corpo), `Umbrella` (aberto 0..1), `FlipBoard` (letras girando até "LILY"), mural dos sumidos com retratos (`portraitTex`) e `Backpack` (via `chest` do R6);
  - arco de pedra = `Shape` com furo + `ExtrudeGeometry`. O UV sai em metros, então a textura de pedra usa repeat ~0,28.
- **Funções reaproveitáveis exportadas do `FireflyScene3D.tsx`:** `surfMat`, `glowMat`, `signTex`, `windowsTex`, `Hud`, `hudMat` e `SwayTree`.
- **Criatura de pedra escura dentro do arco escuro:** clareie a cor base e ponha uma luz de preenchimento do lado da água e uma de contorno por cima. Senão sobram só os olhos boiando no preto.
- **QA pegou (corrigido; regras gerais na lista da 10.15):**
  - figurante tapando o painel e o close da Lily;
  - braço do Tom na frente do rosto;
  - mão do professor cobrindo o rosto;
  - câmera dentro do boné do Joe no close da foto;
  - Lily cortada no travelling;
  - corrimão na frente da câmera;
  - braço que estende a mão do lado escondido;
  - olhar para trás de coruja;
  - "LILY" na tela só 0,4 s.
- **Legenda do post (EN):** "It knows every answer… except one. 🌉 Give it a name 👇 the most liked one is Part 2."

---

## 11. Base de conhecimento de animação 3D/2D (enviada pelo usuário em 11/12/2026)
O documento inteiro está em **`docs/base-conhecimento-animacao.md`** (carregado sempre pelo `CLAUDE.md`). Ele cobre os 12 princípios, o pipeline 3D/2D, lente, luz, cor, retenção, som e vocabulário para IA generativa. **Consulte antes de todo vídeo animado.** Esta seção traduz a base para as ferramentas deste estúdio (Three.js + Remotion). O que o usuário já tinha reprovado (whoosh em transição, whip como transição) foi retirado da base a pedido dele.

### 11.1 Os 12 princípios no nosso código
| Princípio | Ferramenta aqui | Observação |
|---|---|---|
| Comprimir e esticar | `squash` do `RobloxR6` (volume constante, base nos pés); `jumpCycle` | Objetos também: `squash()` do `CartoonFx` na batida |
| Antecipação | `keyed`/`key1` com uma pose contrária antes da ação | Ação rápida: 3–6 quadros a 24 fps = **0,1–0,25 s**. Esforço pesado (erguer carro) pode durar mais |
| Encenação | Câmera + luz | O cenário não pode disputar contraste/saturação com o personagem: fundo mais escuro ou menos saturado, luz de recorte no personagem |
| Pose a pose / direto | `keyed` para atuação; função de `t` para partículas, chuva, vapor, vagalumes | |
| Continuidade e sobreposição | `settle()` e atraso (`key1(t - 0.08, ...)`) | Acessórios (boné, cabelo, rabo, mochila) devem seguir com atraso: ainda falta no `RobloxR6` (backlog) |
| Acelerar e desacelerar | Easing `io`/`in`/`out`/`back`; nunca `lin` em atuação | |
| Arcos | Trilhas de x e y com easings diferentes, ou um `sin` de arco somado | Mão e cabeça em linha reta parecem robô. Ainda pouco usado (backlog) |
| Ação secundária | `idle` do `RobloxR6` (respiração, olhar, piscar) | Não pode roubar a cena |
| Timing | Render a 60 fps | Opção estilizada: "animação em 2" (12 fps) só num momento de impacto, quantizando `t` (`Math.floor(t*12)/12`). Experimento, não padrão |
| Exagero | Poses além do real | Só nas partes engraçadas (10.15); no drama, exagerar a pausa |
| Pose sólida, sem gêmeos | Defasar um lado (~0,06–0,1 s) ou mudar a amplitude | Contraposto: peso num quadril (`idle` já faz) |
| Apelo | `RobloxR6` + rostos expressivos | |

### 11.2 Lente: FOV do Three.js → milímetros (vertical 9:16)
No 9:16, a altura do quadro é o lado de 36 mm: `mm ≈ 18 / tan(fov/2)`.
- `fov 70` ≈ 26 mm (grande-angular: ação, POV, corredor, humor absurdo);
- `fov 50` ≈ 39 mm (padrão: narrativa, diálogo);
- `fov 30` ≈ 67 mm; `fov 24` ≈ 85 mm (close emocional, fundo comprimido).
Close de emoção = FOV fechado com a câmera mais longe, não FOV aberto colado no rosto (que distorce).

### 11.3 Luz, atmosfera e cor
- **Três pontos em todo plano com personagem:** key (~45°, quente no rosto), fill (mais fraca, temperatura oposta) e **rim/contraluz atrás do personagem** (indispensável: é o que resolve "personagem escuro sumindo no fundo escuro", erro que já se repetiu várias vezes).
- **Volumetria:** a névoa (`fog`) já existe. Raios de luz = plano aditivo só nos planos abertos (10.7: a faixa na frente da câmera estraga o close).
- **Cor:** teal & orange (sombras azul-petróleo, pele e luzes quentes) é o padrão da noite; *color pop* (tudo dessaturado e um elemento vibrante) serve para o objeto da história (vagalume, contador, bilhete). Roteiro de cor por ato (10.19).
- **Profundidade de campo:** ainda não temos pós-processamento de desfoque; até ter, separe planos com névoa, luz e cenário menos saturado (backlog: testar DoF no `@react-three/postprocessing`).

### 11.4 Retenção
- **Movimento já no quadro 1.** Nada de tela preta nem câmera parada esperando: o gancho começa com ação acontecendo (o leão já está erguendo o carro).
- Troca de ângulo ou micro-evento a cada 2–3 s (já é a nossa regra de 1–3 s).
- Final que convida a rever: quando der, a última imagem conversa com a primeira (loop), ou a pergunta do CTA faz voltar ao vídeo.
- Checklist da base (silhueta 9:16 e zonas seguras, peso e física, separação de planos, gancho em 1,5 s, loop/compartilhamento) entrou no QA do `/historia`.

### 11.5 Som
- **Foley** detalhado de toda ação visível (passos, tecido, clique, vento): já é a nossa regra.
- **Grave de impacto (40–80 Hz)** no quadro exato da colisão ou do achatamento dá peso no alto-falante do celular: usar no "pá!", na batida de porta e na freada.
- Som de passagem só quando um OBJETO passa rápido na tela (patinete, carro, bola), como parte da cena.

### 11.6 Escolhas do estúdio
- **Câmera:** a câmera tem deriva suave em todo plano (`lerpCam` + easing); a câmera na mão (`handheld`) fica só no pânico e na ação, para ter significado.
- **Estilos para IA generativa (Spider-Verse, cel shading, Pixar, massinha):** o vocabulário da seção 6 da base serve para pedir imagens/vídeos a outras IAs e para propor estilos novos ao usuário. O padrão aprovado continua sendo Roblox R6 (10.16).
