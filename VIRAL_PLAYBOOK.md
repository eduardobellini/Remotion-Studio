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

**Transições com intenção (substitui "transição de 0,75–1,0 s em todo corte" nas historinhas):**
- **A maioria dos cortes (~70%) é discreta:** `smooth-fade` curto (0,3–0,4 s), sempre o MESMO tipo, e sem whoosh. Isso vale para cortes dentro do mesmo momento (close → plano geral → detalhe).
- **Transição marcada só quando a história muda,** no máximo 3–4 por vídeo, cada uma ligada a UM significado e sempre o mesmo:
  - `whip-left`/`whip-right` = ação brusca ou susto (sinal toca, começa a correr);
  - `cross-blur` lento (0,8–1,0 s) = passagem de tempo, flashback, troca de lugar;
  - `morph-zoom` = mergulho num detalhe que importa (etiqueta, bilhete);
  - `flash` curto = revelação (no máximo 1 por vídeo).
- **Nunca** coloque duas transições marcadas seguidas, nem uma transição marcada durante uma frase importante. A transição cai na pausa e o significado da cena manda no tipo.
- Whoosh só nas transições marcadas.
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
