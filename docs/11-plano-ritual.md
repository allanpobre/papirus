# Plano 11 — O ritual de criação (mega rework)

**Estado (22/12/2026):** as telas foram refeitas para ficar iguais aos desenhos; o que entrou está em “Segunda rodada (19 a 22/12)”, no fim desta página, e vale mais que as anotações “Feito” da seção 18. **Antes disso (18/12):** o ritual foi ao ar e o plano chegou ao fim do que dá para fazer e testar sozinho. **Feito:** a base visual e o alto único (fases 1 e 2), as telas de trabalho (3), Fechar o dia e a estante (4), as Boas-vindas (5), a Casa (6), Nomes um por vez e “cuidar do mundo” (7b), o atlas e a ficha onde parou (8a), o livro pronto na estante (9b), a mesa nas Boas-vindas (10a), a folga por semana (11b), o recomeço, a retrospectiva do ano e a carta da semana (13). **Não feito (de propósito, e por quê):** ver o quadro no fim desta página, em “Fechamento (18/12)”. A apresentação com os desenhos de todas as telas (hoje e depois) é a referência visual: https://claude.ai/artifact/Uq57JCnddH1B8xZdrEfSX3 (41 slides; privada, só o dono abre; ainda mostra “Bancada” e “Chegada”, que viraram Menu e Boas-vindas).

**Pedido do dono:** “Não quero que seja apenas um app. Quero que seja uma experiência nova.” Das três ideias que ofereci (um lugar para entrar, um ritual de criação, a obra ganha vida), ele escolheu **o ritual**, e disse que **tudo pode mudar**, desde que nada do que a pessoa guardou se perca. Depois de ver os desenhos, pediu: “é um rework! Coloque tudo o que for mudar”.

Este plano parte da pesquisa do `docs/10` (perder pesa mais que avançar, sequência que se conserta, presente no começo, prêmios com cuidado) e acrescenta o que se sabe sobre **rituais**, **sessões com começo e fim** e **jogos calmos**.

**Como ler:** as seções 1 a 6 dizem o que é o rework e as regras que valem para tudo; as seções 7 a 17 descrevem cada tela (o que muda, de onde vêm os dados e onde mora no código hoje); a seção 18 diz em que ordem fazer e qual modelo cabe em cada fase.

---

> **Nomes na tela (decisão do dono, 18/12):** "Chegada" aparece como **Boas-vindas** e o Menu segue **Menu**. Neste plano, "Chegada" é o nome interno do passo 1; "Aquecer", quando for feito, aparece como algo comum (**"Pergunta do dia"**).

## 1. A ideia em uma frase

Hoje o Papirus é uma **ferramenta**: abre num painel com cartões, e a pessoa decide sozinha o que fazer. Depois do rework, cada vez que se abre um universo, o Papirus **conduz uma sessão curta, com começo, meio e fim**:

> **Chegar → Aquecer → Mergulhar → Fechar o dia**

E **todas as telas mudam de cara**: não é uma camada a mais por cima do app, é o app inteiro com outra aparência e outro jeito de entrar e sair. O que **não** muda é o que cada ferramenta faz e tudo o que está guardado.

O ritual tem três sabores, um por uso (o mesmo esqueleto, outro assunto):

| Quem | Chegar | Mergulhar | O que cresce |
|---|---|---|---|
| Quem escreve | O bilhete e a última cena | O texto | **A estante** (um livro por dia) |
| Quem cria mundos | O mapa e a última ficha | Uma ficha em foco | **O atlas** (lugares que se acendem) |
| Quem mestra | Quanto falta para a sessão e o que ficou | Preparar ou jogar | **A estrada** (um trecho por sessão) |

O que não muda: o texto mora no aparelho, a nuvem é opcional, não há IA escondida, não há número de "saúde" e ninguém é punido por sumir.

---

## 2. O que a pesquisa diz sobre rituais

Nível de prova como no `docs/10`: **A** meta-análise ou vários estudos; **B** estudo publicado; **C** levantamento de empresa, enquete ou estudo pequeno; **D** blog, fórum ou relato.

### 2.1 Ritual acalma e melhora o desempenho, se for chamado de ritual

- **Brooks e colegas (2016)**, em vários experimentos (cantar em público, prova de matemática): fazer um ritual antes da tarefa **baixou a ansiedade**, medida no corpo e por relato, e **melhorou o desempenho**. Os mesmos gestos, chamados de "movimentos aleatórios", não ajudaram. O efeito apareceu **quando a tarefa dava ansiedade** (nível **B**). [OBHDP](https://ideas.repec.org/a/eee/jobhdp/v137y2016icp71-85.html); [PDF](https://static1.squarespace.com/static/5c171ac1710699e060ed3d94/t/5c7affe5fa0d60728a773fd1/1551564774337/dont-stop-believing.pdf); [BPS](https://www.bps.org.uk/research-digest/power-rituals-they-calm-nerves-and-boost-performance).
- **Vohs, Wang, Gino e Norton (2013)**, quatro experimentos: um ritual antes de comer chocolate ou tomar limonada deixou a experiência **mais gostosa**, porque a pessoa **se envolve** mais. Ver outra pessoa fazer o ritual não adiantou. O efeito do primeiro estudo foi por pouco (p = 0,053), com cerca de 50 pessoas (nível **B**). [PDF](https://carlsonschool.umn.edu/sites/carlsonschool.umn.edu/files/2026-01/vohs-et-al-2013-rituals-enhance-consumption.pdf).
- **Hobson e colegas (2018)**, revisão: rituais servem a três coisas — **regular a emoção**, **preparar para um objetivo** e **ligar pessoas**. Funcionam de baixo para cima (os gestos repetidos) e de cima para baixo (o significado que se dá a eles) (nível **A**, revisão). [PSPR](https://journals.sagepub.com/doi/10.1177/1088868317734944); [PDF](https://escholarship.org/uc/item/88p7357w).

**Para o Papirus:** a página em branco dá ansiedade. Um começo sempre igual, **com nome de ritual**, e feito pela própria pessoa (não só assistido), é o que a pesquisa sustenta. Ritual também é **mesa**: o terceiro papel (ligar pessoas) é a abertura e o fechamento da sessão de RPG.

### 2.2 Parar sabendo o que vem depois

- **Hemingway (1935, Esquire):** "pare quando estiver indo bem e souber o que vai acontecer em seguida". O "parar no meio da frase" é relato de terceiros (nível **D**). [fs.blog](https://fs.blog/ernest-hemingway-three-tips-on-how-to-write-fiction/).
- **Leroy e Glomb (2018):** quem é interrompido carrega um **resto de atenção** para a próxima tarefa. Um **plano para retomar** ("ready-to-resume"), escrito antes de sair, desfaz esse resto e melhora o desempenho na tarefa seguinte (nível **B**). [Leroy](https://www.uwb.edu/business/faculty/sophie-leroy/attention-residue).
- O `docs/10` já mostrou o **efeito Ovsiankina** confirmado: tarefa interrompida puxa a pessoa de volta.

**Para o Papirus:** o **bilhete para amanhã** (`NextNote`) já existe, mas é opcional e fica escondido. No ritual, ele vira o **fechamento** de toda sessão e a **primeira coisa** que se vê na próxima.

### 2.3 O fim pesa mais que o meio

- **Regra do pico e do fim** (Kahneman e colegas, 1993): a lembrança de uma experiência é feita do momento mais forte e do final; a duração quase não conta. Só vale para experiências com começo e fim claros (nível **B**). [NN/g](https://www.nngroup.com/articles/peak-end-rule/); [Laws of UX](https://lawsofux.com/peak-end-rule/).

**Para o Papirus:** hoje a sessão não termina: a pessoa fecha a aba. O ritual dá **um fim bonito** ("Fechar o dia"), e o momento forte é ver **o que se fez hoje**.

### 2.4 Celebrar logo depois

- **Fogg (Tiny Habits):** o hábito se firma pela **emoção logo depois** do gesto, não pela repetição. Celebrar é qualquer coisa que dê essa sensação na hora. É o método dele, com pouca prova independente (nível **C/D**). [TED Ideas](https://www.ted.com/ideas/how-you-can-use-the-power-of-celebration-to-make-new-habits-stick/).
- **Deci, Koestner e Ryan (1999)** (no `docs/10`): prêmio **esperado** tira o gosto; elogio informativo e surpresa não tiram (nível **A**).

**Para o Papirus:** celebrar **o que a pessoa fez** ("Dorothy chegou a Oz hoje"), não um número a bater. Sem medalha prometida.

### 2.5 Fluxo

- **Csikszentmihalyi:** fluxo pede objetivo claro, desafio do tamanho da habilidade e retorno imediato. Na escrita, o retorno é lento, então o app pode ajudar só com o primeiro e o terceiro: **um passo claro** e um **sinal discreto de avanço** (nível **B**, a ponte com o app é minha). [Wikipedia](https://www.wikipedia.org/wiki/Flow_state).

### 2.6 Jogos calmos (cozy)

- **Três pilares** citados no design de jogos calmos: **acolhimento** (sem pressão para desempenhar), **ritual** (gestos repetidos que viram familiares) e **estações** (o tempo passando traz coisas novas) (nível **D**, textos de designers). [Kitfox](https://medium.com/kitfox-games/designing-for-coziness-d33d2519a59e); [80.lv](https://80.lv/articles/using-coziness-in-game-design).
- **Cozy Grove** foi feito para caber em uns **20 minutos por dia** e **diz para o jogador sair** quando acaba o dia (nível **D**). [Vice](https://www.vice.com/en/article/bvx9vw/cozy-grove-is-ok-telling-players-to-log-off-its-delightful).
- **Animal Crossing** avisa quando a tarefa do dia acabou e tem coisas que só aparecem uma vez por dia (nível **D**).

**Para o Papirus:** **um dia tem fim**. O app pode dizer "por hoje está ótimo", em vez de prender a pessoa.

### 2.7 Tecnologia calma

- **Weiser e Brown (1995):** a boa tecnologia mora na **periferia** da atenção e só vem para o centro quando precisa (nível **B/C**, ensaio clássico). [Wikipedia](https://en.wikipedia.org/wiki/Calm_technology).

**Para o Papirus:** durante o mergulho, nada pisca, nada pede. O avanço aparece numa linha fina, na beirada.

### 2.8 Apps que fazem ritual (e o que evitar)

| App | O que faz | O que vale | O que evitar |
|---|---|---|---|
| **stoic.** (diário) | Manhã: como estou e a prioridade do dia. Noite: a noite pergunta sobre a manhã | O fim do dia **conversa** com o começo | Perguntas repetidas cansam (reclamação comum) |
| **Finch** (bichinho de autocuidado) | Tarefas pequenas fazem o bichinho viver aventuras; à noite ele volta com novidades. Sem punição e sem ranking | Algo que **vive e cresce** com a pessoa; recompensa na volta | Retenção estimada por terceiros (D1 54%, D7 37%), nível **D** |
| **Duolingo** (caminho único, 2022) | Trocou a árvore de escolhas por um caminho só, para "menos confusão" | Um próximo passo claro | Veteranos reclamaram de perder a escolha: **o caminho não pode prender** |
| **Forest** | A árvore cresce enquanto você não mexe no celular, e **morre** se sair | Ver algo crescer | **Culpa** como motor (o `docs/10` mostrou que culpa piora a volta) |
| **Spotify Wrapped** | Uma retrospectiva anual que vira conversa | Olhar para trás com orgulho; **estação** | Dados que saem do aparelho |

Fontes: [stoic.](https://apps.apple.com/us/app/stoic/id1312926037); [Finch (Deconstructor of Fun)](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl); [Duolingo](https://blog.duolingo.com/new-duolingo-home-screen-design); [NBC](https://www.nbcnews.com/tech/tech-news/duolingos-update-redesign-luis-von-ahn-interview-rcna44655); [Forest e culpa](https://uxdesign.cc/the-ux-behind-screen-time-guilt-f4d4dfaca1e8); [Wrapped (UVA)](https://news.virginia.edu/node/385601).

### 2.9 Rituais da mesa de RPG

- **Sessão zero:** combinar o tom e os limites antes de começar (nível **D**, guias). [Roll20](https://pages.roll20.net/how-to-run-session-zero).
- **Estrelas e desejos:** no fim da sessão, cada um diz do que gostou (estrela) e o que quer ver (desejo). Veio da comunidade The Gauntlet e não mexe em regra nenhuma (nível **D**). [itch.io](https://itch.io/post/2718149).
- **"Da última vez…":** o resumo no começo da sessão é costume, mas não achei fonte que o estude.

### 2.10 Rotinas de escritores

- **Currey (Daily Rituals, 2013),** 161 rotinas: o que mais se repete é **começar cedo e ir direto ao trabalho**, mas as rotinas variam muito (nível **D**, compilação). [fs.blog](https://fs.blog/daily-routines-of-famous-creatives-artists-writers-composers).
- **Páginas matinais (Cameron):** nunca foram testadas diretamente; a escrita expressiva de Pennebaker, que tem prova, é outra coisa (sobre emoções difíceis) (nível **D**). [Scientific American](https://www.scientificamerican.com/article/the-power-of-the-pen/).

**Para o Papirus:** o ritual não pode impor **hora** nem **forma**. Ele dá o mesmo começo, onde e quando a pessoa quiser.

---

## 3. Princípios do ritual

1. **Convite, nunca portão.** Todo passo tem "Pular" à vista, e há "Ir direto para o Menu". Quem prefere pode desligar o ritual (Duolingo: o caminho não prende).
2. **Sempre o mesmo começo, com nome.** A forma se repete; o conteúdo muda (Brooks; Hobson).
3. **Curto.** Chegar e aquecer cabem em **menos de 1 minuto**. O mergulho dura o que a pessoa quiser.
4. **Todo dia tem fim.** "Fechar o dia" é o pico e o fim (Kahneman; Cozy Grove).
5. **Nada morre, nada pune.** O que cresce nunca murcha; sumir uma semana não apaga nada (Forest ao contrário; `docs/10`).
6. **Celebrar o que se fez, não o número.** Palavras e medalhas viram detalhe; a cena, a ficha e a fala viram o destaque.
7. **Calmo durante o trabalho.** No mergulho, só a periferia (Weiser e Brown).
8. **Calmo não é vazio.** A riqueza vem da obra da própria pessoa: o lugar da cena no fundo, os rostos, o mapa, a frase que ela escreveu. A primeira versão dos desenhos “parecia app para idosos” porque confundiu calma com tela vazia; os jogos calmos são cheios de detalhe.
9. **Tudo no aparelho.** O ritual não manda nada para lugar nenhum; a carta e a retrospectiva só saem se a pessoa compartilhar (e sem segredos).
10. **Sem IA no ritual.** As perguntas do aquecer saem das regras do mundo (`worldGaps`, `tidy`), como no Organizar.

---

## 4. O rework inteiro: o que muda, o que entra, o que sai, o que fica

### 4.1 Muda a cara (substitui o que existe)

| Hoje | Depois | Seção |
|---|---|---|
| Biblioteca (formulário de criar no alto; Histórias e Campanhas separadas) | **A Casa**: “Continuar” no alto, universos como objetos, uma casa só | 13 |
| Início do universo (painel de cartões) | **A Chegada** | 7.1 |
| Menu dos modos | **O Menu** (mesmos grupos do plano 08) | 5.2 |
| Trocar de universo pelo Menu › Seus universos › Biblioteca | **Uma folha** que sobe do nome do universo, de qualquer tela | 13.2 |
| Sessão sem fim | **Fechar o dia** | 7.4 |
| Três faixas no alto de cada tela (modos, livro, aviso) | **Um topo só** + partes embaixo | 6 |
| Fichas em lista | **Cartões** com retrato e “o que quer” | 11.1 |
| Ficha em abas e formulário de Editar | **Retrato grande, blocos curtos, editar no lugar** | 11.2 |
| Ligações em grafo de pontos | **Constelação** em volta da ficha | 11.3 |
| Mapa com ferramentas à vista | **Mapa em tela cheia**, “você parou aqui” | 11.4 |
| Linha do tempo com a Máquina no meio | **Eras como faixas**, a Máquina no alto | 11.5 |
| Estrutura em lista | **Capítulos em cartões** com a cor do lugar e os rostos | 11.6 |
| Quem sabe o quê em três abas | **Uma tabela de rostos** | 11.7 |
| Ficha de jogo em campos | **Painel de botões**: tocar para rolar | 12.3 |
| Busca de fichas e telas | Busca que acha também **trechos do livro**, com atalhos | 11.8 |
| Publicar (lista de saídas) | **O seu livro**: a capa, a trilha e o próximo passo | 8 |
| Diagramação por formulário | **Escolher vendo a página** | 8.3 |
| Revisão numa janela longa | **Uma cena por vez**, com “Parar por hoje” | 8.4 |
| Organizar como lista de avisos | **Cuidar do mundo**: três coisas pequenas, uma por vez | 14.1 |
| Trazer como lista longa | **A mudança**: caixas por tipo | 14.2 |
| Oficina (trilhas e técnicas) | **O treino do dia**, com os seus personagens | 13.3 |
| Comunidade | **A estante dos amigos** | 13.4 |
| Mundo que cresce (Vila, Império, Continente) | **Estante, atlas e estrada** | 7.5, 10.3, 12.4 |

### 4.2 Novo de verdade

- **Aquecer:** uma pergunta por dia, tirada do próprio mundo.
- **Fechar o dia**, com o que se fez, a frase do dia e o bilhete.
- **Estante, atlas e estrada.**
- **Estrelas e desejos** no fim da sessão da mesa; **Preparar em 15 minutos**.
- **Carta da semana** e **retrospectiva do ano**.
- **Ajustes › O seu ritual** e o **convite** para quem já usa.

### 4.3 Sai do caminho (continua existindo, no Menu ou na busca)

- O painel de cartões do Início (vira a primeira página da Escrita no Menu).
- As três faixas do alto.
- Vila, Império e Continente (`WorldStage`, `continentCanvas`).
- Medalhas, nível e pontos em destaque (vão para “Seu ritmo”).
- Histórias e Campanhas como setores separados (o tipo do universo continua existindo).

### 4.4 Fica igual

- O que cada ferramenta faz e todos os dados guardados (nenhum campo novo obrigatório; nada é migrado à força).
- Os modos e grupos do plano 08 (Escrita, Mundo, Mesa, Organizar).
- Segredos fora de tudo que se publica; o livro igual à diagramação; RPG sem nome de jogo comercial; Desfazer em tudo.
- Sem IA no texto nem no Organizar.

---

## 5. Navegação: duas portas, nenhum labirinto

### 5.1 As duas portas

1. **Ao abrir o universo:** Casa → toque no universo → **Chegada** (uma vez por sessão) → “Hoje é dia de…” → trabalhando. **No máximo 2 toques** da Casa ao texto.
2. **De qualquer tela:** o botão do **Menu**, sempre no mesmo canto → um dos 4 blocos → a parte. **Qualquer tela a 2 toques**, ou pela busca (a lupa e Ctrl+K).

### 5.2 Regras

- **A Chegada aparece uma vez por sessão:** na primeira abertura do dia, ou depois de algumas horas fora (proposta: 4 horas; D9). No resto do tempo, o universo abre **onde a pessoa estava**.
- **Ritual desligado:** o universo abre direto no Menu (ou na tela do perfil, como hoje).
- **O Menu continua Menu** (nome de hoje) e ganha outra cara: os 4 blocos grandes (Escrita, Mundo, Mesa, Organizar), cada um com os seus números; embaixo, “Seu ritmo” e os atalhos. O bloco do Mundo usa o mapa do universo como fundo (sem mapa, a cor do Mundo). Nada fica mais fundo do que hoje.
- **Os nomes do plano 08 não mudam.** “Cuidar do mundo” é o nome do **dia** no ritual; o modo continua sendo **Organizar** (um nome para cada coisa).
- **Para medir:** repetir o teste da árvore do plano 08 (anexo A do `docs/08`) com o ritual ligado.

**No código hoje:** `shell/WorkspaceShell.tsx` (barra, Menu, `modeMenuGroups`), `shell/modes.ts`, `shell/nav.ts`, `views/AreaModes.tsx` (`NOVA_PARTS`), `shell/SearchPalette.tsx` + `shell/commands.ts` (busca), `views/AllTools.tsx`.

---

## 6. A base visual (vale para todas as telas)

Esta é a peça que as outras usam. **Fazer primeiro**, com cuidado: um erro aqui se repete em cada tela.

### 6.1 Quatro regras das telas de trabalho

1. **Um topo só:** o chip do universo (“Oz ▾”, que também troca de universo e de livro), o nome da tela, a lupa e o botão do Menu. Substitui as três faixas de hoje (modos, `BookBand`, aviso do exemplo). Na foto de hoje, as faixas ocupam um quarto da tela do celular.
2. **As partes do bloco embaixo**, numa barra de pílulas ao alcance do polegar (hoje são as partes de `NOVA_PARTS` no alto).
3. **Rostos e a cor do lugar** em toda lista, mapa e linha: o retrato da ficha ou, sem imagem, **a inicial com a cor da ficha** (sempre a mesma para cada um); o lugar da cena dá a cor do cartão.
4. **Editar no lugar:** tocar no bloco abre a edição ali mesmo; o formulário que troca a ficha inteira sai.

### 6.2 Peças comuns (componentes)

| Peça | O que é | Base de hoje |
|---|---|---|
| `Rosto` | Retrato redondo ou inicial colorida, em 3 tamanhos | `ui/KindPortrait.tsx`, `social/Avatar.tsx` |
| `FundoDoLugar` | A imagem do lugar; sem imagem, um fundo gerado do nome e do tipo (janelas acesas, lanternas, padrão pela cor) | `ui/GeneratedCover.tsx`, `ui/coverLook.ts` |
| `TopoUnico` | A barra fina do alto (6.1) | `ui/ViewTop.tsx`, `BookBand` |
| `BarraDePartes` | As pílulas de baixo | `AreaModes.tsx` |
| `Constelação` | Ficha no centro, ligações em volta, com o nome de cada fio | `ui/MiniGraph.tsx`, `views/GraphView.tsx` |
| `Bilhete` | O papel escrito à mão (letra Caveat), usado na Chegada, no Fechar, na Casa | `views/NextNote.tsx` |
| `Folha` | Painel que sobe de baixo (trocar universo, lugar no mapa) | `shell/PeekDrawer.tsx` |
| `Trilha` | Passos em fila com o atual destacado (livro, preparar) | `ui/StoryPointBar.tsx` |

### 6.3 Cores, letras e luz

- **Letras:** as de hoje continuam (`Young Serif` nos títulos, `Instrument Sans` na interface, `Literata` no texto) e entra a **Caveat** só para bilhetes e anotações à mão (D10).
- **Cores:** as de `tokens.css` continuam (`--area-*`, `--kind-*`); entram tons de **papel** e de **noite** para a Chegada e o Fechar, com versão escura.
- **Luz da hora do dia** só na Chegada e no Fechar (manhã clara, noite quente); o resto segue o tema escolhido (D5).
- **Movimento:** transições curtas entre os passos; tudo respeita “reduzir movimento” do aparelho.
- **Celular primeiro:** cada tela desenhada para 360–390 px; letras de no mínimo 16 px no texto corrido.

---

## 7. O ritual de quem escreve

### 7.1 Chegar (substitui o Início como primeira tela do universo)

Tela cheia, com o **lugar da última cena** ao fundo (a imagem do lugar, ou o fundo gerado) e a **luz da hora do dia**.

- **"Bom te ver."** e, logo abaixo, **o bilhete que a pessoa deixou** ("Amanhã: Dorothy encontra o Espantalho"), as últimas linhas da cena e **os rostos de quem estava nela**.
- **"Hoje é dia de…"**, com 3 escolhas grandes, conforme o perfil e o universo:
  - **Escrever** (continua a cena do bilhete);
  - **Cuidar do mundo** (abre o aquecer ou o dia de cuidar, seção 14);
  - **Preparar a mesa** ou **Jogar** (numa campanha).
  - e uma linha pequena: **"Só quero olhar"** → Menu.

**Dados:** o lugar da cena (`placeId`), os presentes, `NextNote` (o bilhete de hoje), o perfil (`prefs.perfil`). **Hoje:** `views/HomeView.tsx`, `CreateToday.tsx`, `NextNote.tsx`, `FocusMural.tsx`.

### 7.2 Aquecer (opcional, 30 segundos)

Uma pergunta só, que **sai do próprio mundo**:
- "Do que a **Bruxa do Oeste** tem medo?" (ficha muito citada com pouco escrito) → a resposta vai para a ficha, marcada como “entrou hoje”.
- "Onde **Dorothy** dormiu na noite passada?" (cena sem lugar) → liga o lugar.
- Para a mesa: "O que os jogadores lembram da última sessão?" → vira o resumo "Da última vez…".

Botões: **Responder**, **Outra pergunta**, **Pular**. A resposta conta como avanço do dia. Uma pergunta respondida ou pulada não volta por 30 dias. **Dados:** `logic/worldGaps.ts`, `logic/tidy.ts`, segredos fora (`canon: 'secreto'` não vira pergunta).

### 7.3 Mergulhar

O editor em **modo foco**, com:
- uma **linha fina** na beirada que enche com o avanço da sessão (sem número no meio da tela);
- o sprint de 15 minutos, que já existe, como "Mergulho de 15 minutos";
- o botão **"Fechar o dia"** sempre no mesmo lugar;
- o topo único (6.1) e o Menu a um toque.

**Hoje:** `views/write/`, o modo Foco e o sprint do `HomeView`.

### 7.4 Fechar o dia

Ao tocar em "Fechar o dia" (ou ao sair depois de trabalhar):
1. **O que você fez hoje**, em frases e rostos: "Escreveu 1 cena (Dorothy e o Espantalho)", "Deu vida a 2 fichas", "Ligou o Leão à Floresta", com os rostos de quem apareceu.
2. **"Hoje virou 3 páginas"**, com a página já diagramada (seção 8.3).
3. **A frase do dia:** uma frase da sessão (a pessoa troca, se quiser). É o pico.
4. **O bilhete para amanhã:** "O que acontece depois?" (Hemingway; Leroy), com "Ainda não sei".
5. **O que cresceu:** a estante ganha um livro (ou o atlas acende, ou a estrada anda).
6. **"Por hoje está ótimo."**

**Dados:** as mudanças da sessão (cenas tocadas, fichas que ganharam resumo, ligações novas), comparando o universo no começo e no fim da sessão; a página vem da mesma diagramação do PDF (`book/pagedDocument.ts`). **Novo:** `logic/dayClose.ts` (o resumo do dia) e a tela.

### 7.5 A estante

Cada dia de trabalho vira **um livro na estante** do universo, com a cor do lugar da cena do dia; o livro terminado entra **maior** que os livros dos dias. Nunca murcha: uma pausa só deixa a estante como está. **Guardado no aparelho** (como as versões automáticas), por universo; **substitui** o mundo que cresce (`ui/WorldStage.tsx`, Vila/Império/Continente) no destaque.

---

## 8. O livro e a diagramação

O livro aparece **todo dia**, não só no fim.

### 8.1 Ver no livro

Ao fechar o dia, a cena de hoje aparece **na página**, já com a cara escolhida.

### 8.2 O seu livro (substitui a tela Publicar)

- A **capa em 3D** (a do `BookView` de hoje, com a capa gerada quando não há uma), as páginas, os capítulos e a série.
- A **trilha** com os quatro passos que o Publicar já mostra em “Antes de publicar”: **Texto → Revisar → Leitores → Diagramar**, com o atual destacado.
- **"Hoje é dia de…"** Revisar, Folhear ou escolher a cara.

### 8.3 A cara: escolher vendo a página

Em vez de um formulário, a **mesma página trocando de estilo** (Romance clássico, Fantasia, Contemporâneo, Livro de bolso, Manuscrito para editora, os que já existem) e o tamanho em etiquetas (14 × 21, A5, bolso, para editora). O que se vê é o que sai: igual no PDF, no EPUB e no Folhear. **Hoje:** `book/BookLooks.tsx`, `export/bookDesign.ts`.

### 8.4 Revisar e terminar

- A revisão de hoje (“O Papirus arruma” e “Vale olhar”) vira uma **fila calma, uma cena por vez**, com progresso e **“Parar por hoje”**; cada apontamento tem **“É de propósito”**. **Hoje:** `book/ReviewDialog.tsx`.
- **O livro pronto** ganha a tela mais bonita da jornada: a capa brilhando, os dias que levou e as saídas (PDF, EPUB, link de leitura, novela visual). “Pôr na estante” fecha. Segredos fora de todas as saídas, como hoje.

---

## 9. O Menu

Descrita em 5.2. Ele **absorve o Início-painel**. O painel de hoje (meta, Para quando der, O seu mundo) vira a primeira página da Escrita dentro do Menu; o cartão de ritmo (calendário, prazo, nível, medalhas) vai para **“Seu ritmo”**, com `MovedHint`. **Hoje:** `WorkspaceShell` (Menu), `HomeView`, `PlayCards.tsx`, `WritingCalendar.tsx`.

---

## 10. O ritual de quem cria mundos

Para o perfil “Criar um mundo” ou um universo sem cenas. Quem escreve e cria mundo escolhe no “Hoje é dia de…”.

### 10.1 Chegar e fechar

- **Chegar:** o **mapa** do universo ao fundo, “onde você parou” é a **última ficha mexida**, e o “Hoje é dia de…” oferece **Explorar o mapa**, **Uma ficha nova**, **Ligar fichas** ou **Linha do tempo**.
- **Fechar o dia:** “Hoje Oz ganhou 3 fichas e 2 ligações. A Bruxa do Oeste agora tem medo de água.”

### 10.2 Uma ficha em foco (o mergulho)

A ficha abre como uma página: o **retrato grande**, **“Quem é” em etiquetas** no alto (Espécie, onde mora), **o que entrou pelo Aquecer marcado**, e as **ligações numa pequena constelação** (ficha sem imagem vira inicial colorida). Nada sai da ficha de hoje: os campos, o “Mostrar tudo” e o Editar continuam. **Hoje:** `views/EntityReader.tsx`, `views/WhoIs.tsx`.

### 10.3 O atlas que se acende (no lugar da estante)

- Um lugar **acende** quando tem resumo **e** aparece numa cena ou ligação (a mesma regra do Organizar), e não apaga mais.
- O que falta fica **em névoa**, com “Começar por uma?”: convite, nunca cobrança (lógica de `worldGaps`). No Oz, o norte e o sul ficam em névoa.
- **Sem mapa desenhado,** o atlas vira uma **planta**: lugares dentro de lugares, pelo “fica em” (`parentId`), como no Alienista (Rua Nova, Botica, Câmara e Matriz em Itaguaí).

**Hoje:** `views/AtlasView.tsx`, `logic/regions.ts`, `MapGlimpse.tsx`.

---

## 11. As telas de trabalho

Todas seguem a base visual (seção 6). Nenhuma perde função.

### 11.1 Fichas (a lista)
Os tipos à vista com contagem (Personagens 33, Lugares 18…); cada cartão com o **rosto**, o nome, **o que a pessoa quer** (o campo que muitas fichas já têm; sem ele, o resumo) e em quantas cenas aparece; os rascunhos marcados de leve. **Hoje:** `views/EntitiesView.tsx`, `EntityTable.tsx`.

### 11.2 A ficha
O **retrato grande** no alto (arco dourado, imagem inteira, sem cortar), as abas de hoje (**Visão, Ligações, Trajetória**) mais **“No livro”**, “Quem é” e as ligações em blocos curtos, e uma **faixa colorida das cenas** onde a pessoa aparece. **Editar no lugar** substitui o botão Editar que troca a ficha inteira por formulário. **Hoje:** `EntityReader.tsx`, `DescriptionFields.tsx`, `ContentBlocks.tsx`.

### 11.3 Ligações
A **constelação** com a ficha escolhida no centro e o nome de cada fio, sobre fundo escuro. As abas de hoje (Mural, Família, Árvores, Diplomacia) continuam **como filtros**. **Hoje:** `GraphView.tsx`, `GraphParts.tsx`, `FamilyTree.tsx`.

### 11.4 Mapas
O mapa em **tela cheia**; as ferramentas de desenhar num **botão de lápis**; tocar num lugar sobe uma **folha** com o cartão do lugar; **“você parou aqui”** mostra o retrato de quem está na cena em que você parou. **Hoje:** `AtlasView.tsx` e o editor de mapas.

### 11.5 Linha do tempo
A **Máquina do tempo vira a pergunta principal**, no alto: “como está o mundo neste ano?”, com uma frase montada do que ela já calcula (quem está vivo, quem governa). As **eras como faixas coloridas**, os fatos com o **rosto de quem estava lá**, e o que vem depois do ano escolhido **esmaecido**. As festas continuam como filtro. **Hoje:** `TimelineView.tsx`, `TimelineLanes.tsx`, `TimeMachine.tsx`, `logic/timeMachine.ts`.

### 11.6 Estrutura
Modos de ver: **capítulos, mural, por lugar, por pessoa**; cada capítulo em cartão com a **cor do lugar**, os **rostos** e as palavras; “você está aqui” no capítulo atual. **Hoje:** `OrganizeView.tsx` (a Estrutura) e `views/write/`.

### 11.7 História (Quem sabe o quê, Pistas)
**Quem sabe o quê vira uma tabela de rostos:** os fatos nas linhas, as pessoas (e o leitor) nas colunas; as três visões de hoje (Fatos, Por personagem, O que o leitor sabe) cabem de uma vez. As sementes e pistas ganham o mesmo cartão. **Hoje:** `KnowledgeView.tsx`, `SeedsView.tsx`.

### 11.8 Busca
A lupa e o Ctrl+K acham **fichas, telas e trechos do livro** num lugar só; cada resultado traz atalhos (ligações, mapa, “quem sabe”) e o trecho com a palavra marcada. **Hoje:** `SearchPalette.tsx`, `commands.ts`.

---

## 12. O ritual de quem mestra

### 12.1 Chegar
“Bom te ver, mestre. **A sessão 2 é sábado.**” O resumo da última vez, as **pistas que o grupo ainda não achou** e o bilhete. O “Hoje é dia de…” vira **Preparar**, **Jogar** ou **Mundo**. Personagens dos jogadores sem retrato aparecem como iniciais coloridas.

### 12.2 Preparar em 15 minutos
Seis passos curtos, um embaixo do outro, com um **relógio que não cobra**: um começo forte e as cenas possíveis em etiquetas; segredos e pistas (de Pistas e mistérios); quem aparece, os lugares e os monstros (fichas, atlas e bestiário, com retrato). Os campos já existem na parte Preparar da Mesa, soltos; o ritual os põe em ordem e marca o que foi feito. Os **desejos** da sessão passada aparecem aqui. **Hoje:** `views/rpg/Roteiro.tsx`, `Secrets.tsx`, `Bestiary.tsx`, `GmTab.tsx`.

### 12.3 Jogar: três telas, uma mesa
- **Todos:** o “Da última vez…” no celular de cada um.
- **Mestre:** a cena, a **ordem de ação** com quem está na vez, o dado e o botão **Revelar**, numa tela mais enxuta.
- **Jogador:** a própria ficha como **painel de botões** (atributos em peças, PV e CA no alto, cada ataque e perícia é um botão que rola) e o que o mestre mostrou, que vai para o Codex. O bônus “Do mundo” (`worldBonuses`) aparece marcado.

Revelar passa pelo mesmo filtro de segredos. **Hoje:** `LiveTable.tsx`, `InitiativeTracker.tsx`, `RevealControl.tsx`, `SheetPlay.tsx`, `player/`.

### 12.4 Fechar e a estrada
Fechar a sessão começa pelas **Estrelas e desejos**, no celular de cada um. Cada sessão desenha **um trecho da estrada** no mapa da campanha (data, tempo, pistas achadas, a estrela da noite); sem mapa, uma linha das sessões. Faltou sessão? A estrada só espera. **Hoje:** `SessionsTab.tsx`, `Journal.tsx`, `Attendance.tsx`.

---

## 13. A Casa e os lugares de fora do universo

### 13.1 A Casa (substitui a Biblioteca)
- O primeiro cartão é sempre **“Continuar”**: o fundo do lugar da última cena, os rostos e “Entrar em Oz”.
- Cada universo tem a cara do que é: **um livro** com a capa (história), **um atlas** com os lugares acesos (mundo), **o dado** com as iniciais do grupo e o dia da sessão (campanha).
- **Histórias e Campanhas viram uma casa só** (D8), com **Oficina** e **Comunidade** ao lado. Criar um universo novo fica no fim da fila e no “Trocar”.

**Hoje:** `shell/LibraryScreen.tsx`, `ui/BookShelf.tsx`, `ui/sectorClimate.ts`. O setor guardado em `prefs` precisa ser limpo ao ler (lição do setor "Mundos").

### 13.2 Trocar de universo
Um toque no chip do universo, de qualquer tela, sobe uma **folha** com os universos e onde cada um parou. Antes de sair, um **bilhete opcional** para o que fica (o mesmo bilhete para amanhã). O outro universo abre com a Chegada dele, ou onde se estava, se for o mesmo dia. A campanha avisa o que vem (“Sessão 3 é sábado · preparar?”).

### 13.3 Oficina: o treino do dia
A Oficina já tem trilhas, técnicas e arquétipos; muda a entrada: **um treino por dia**, com um minuto de leitura e dez de escrita, **usando os personagens do seu universo** (“Dorothy pede algo ao Mágico, sem nenhum disse”). O que se escreveu pode virar uma ideia no universo. **Hoje:** `oficina/OficinaHome.tsx`, `craft.ts`, `guides.ts`.

### 13.4 Comunidade: a estante dos amigos
A mesma estante do ritual, com as lombadas de cada amigo. Continua **sem curtidas e sem mostrar quem leu**. **Hoje:** `social/CommunityParts.tsx`, `ShelfBook.tsx`.

---

## 14. Organizar e Trazer

### 14.1 Cuidar do mundo
Um dia por semana (escolhido em Ajustes) pode ser **“dia de cuidar de Oz”**: **dez minutos, três coisas pequenas**, tiradas dos avisos de hoje em ordem de utilidade (um nome sem ficha, uma ficha solta, um lugar fora do mapa). Os **Nomes um por vez**, com o trecho de onde o nome saiu (como o Completar). A **constelação** de Oz ganha um fio a cada ligação. O Organizar inteiro (Para arrumar, Completar, Nomes, Trazer) continua no Menu. Sem nota de saúde e sem IA, como hoje. **Hoje:** `TidyView.tsx`, `CompleteQueue.tsx`, `NamesView.tsx`, `logic/tidy.ts`.

### 14.2 A mudança (Trazer)
Trazer do World Anvil, do Kanka ou do Obsidian vira **desempacotar caixas, uma por tipo de ficha**: cada caixa diz o que traz (novas, só com o nome, iguais); “parece com…” pede um olhar; uma caixa inteira pode ficar de fora. As regras de hoje ficam: nada escrito é trocado, com Desfazer. O cartão “Chegou do arquivo” vira o convite para o Cuidar do mundo. **Hoje:** `TrazerView.tsx`, `ForeignImport.tsx`, `WorldList.tsx`, `import/worldJson.ts`.

---

## 15. Casos de borda

### 15.1 A primeira vez
Um universo vazio também tem Chegada: o **fundo nasce do nome** do universo (como a capa gerada), e há **um passo só, com três portas**: a primeira frase, um nome, um lugar (o perfil escolhe qual vem primeiro). “Passear por Oz” abre o exemplo. O primeiro Fechar o dia termina com **um livro na estante** e o primeiro bilhete. **Hoje:** `FirstSteps.tsx`, `BirthFlow.tsx`, `shell/ProfileQuestion.tsx`.

### 15.2 Sem nenhuma imagem
É o caso da maioria. O fundo é **desenhado a partir do lugar** (a Casa Verde vira janelas acesas; lugar sem forma conhecida ganha um padrão pela cor do tipo); os rostos viram **iniciais com a cor da ficha**; o atlas vira **planta**. Referência: O Alienista, que não tem nenhum retrato.

| Na tela | De onde vem | Sem imagem |
|---|---|---|
| O fundo | A imagem do lugar da última cena | A cor do lugar, com textura |
| Os rostos | O retrato de cada ficha | A inicial com a cor da ficha |
| O mapa | O mapa do universo | Uma lista ou planta dos lugares |
| A frase do dia | O que se escreveu hoje | Igual |
| A estante | Os dias e o lugar de cada cena | A cor do tipo de lugar |

### 15.3 Quem só lê e quem só joga
- **O leitor** (link de leitura, sem conta, sem segredos): onde parou, ler **como livro ou como novela**, e “quem é quem até aqui”, sem spoiler. **Hoje:** `reader/`, `share/`.
- **O jogador entre as sessões:** a próxima sessão, “da última vez”, o Codex e um **diário que só ele e o mestre leem**. **Hoje:** `player/`.

### 15.4 Quem já usa
Recebe o ritual **como convite, uma vez** (Novidade): “Nada saiu do lugar, nada foi apagado, dá para voltar.” Duas respostas: **Experimentar** ou **Continuar como antes** (abre direto no Menu). Tudo o que muda de lugar ganha `MovedHint` e entrada em `novidades/moved.ts`.

### 15.5 Ajustes › O seu ritual
A Chegada (ligada ou não), o **dia de cuidar do mundo**, a **pausa sem culpa** (uma folga por semana não quebra a sequência; a “sequência gentil” do `docs/10`), o lembrete (vem desligado) e a luz da hora do dia. As metas e os sons já existem e só mudam de lugar. **Hoje:** `SettingsView.tsx`, `settingsCategories.ts`, `state/prefs.ts`.

### 15.6 No computador
O Menu **fica aberto à esquerda**, o texto no meio, e o ritual vira **uma coluna “Hoje” à direita** (o bilhete, quem está na cena, o botão de fechar o dia). A Chegada e o Fechar continuam telas inteiras. O modo Foco esconde as duas colunas.

### 15.7 Tablet
Fica para depois (pedido do dono).

---

## 16. Estações

- **Recomeços** (`docs/10`, P10): no começo do mês ou depois de uma pausa longa, a Chegada diz "Começo de mês: quer escolher um objetivo pequeno?". Sem cobrar a pausa.
- **A carta da semana:** no primeiro acesso de domingo, um cartão-postal do que nasceu no universo e uma sugestão de onde começar (a mesma lógica do Organizar: uma ficha muito citada com pouco escrito). Some com um toque.
- **A retrospectiva do ano** (como o Wrapped, mas local): em dezembro, "O ano de Oz": quem mais apareceu, os dias, as palavras, a frase do ano. Compartilhar como imagem passa pelo filtro de segredos da wiki.

---

## 17. O que muda nos dados

Pouco, e nada obrigatório (regra de campo novo opcional; enums com `.catch(undefined)`):

- **No aparelho, não no universo:** os dias da estante/atlas/estrada, a última Chegada, as perguntas do aquecer já feitas, a carta da semana vista (como `completar:<universo>` e as versões automáticas). Vão no backup.
- **No universo (opcional):** a frase do dia guardada por dia, as estrelas e desejos da sessão (na nota da sessão que já existe) e a marca “entrou pelo aquecer” (pode ser só local).
- **Nas preferências:** `prefs.ritual` (ligado, dia de cuidar, pausa, lembrete, luz) e o convite visto. Os setores Histórias/Campanhas guardados viram a Casa ao ler (`prefs.ts`).
- **Gravação:** sempre por `storedFile`/`repo.toFile`.

---

## 18. Fases (um PR por vez)

Cada fase é um PR que funciona sozinho; o app nunca fica pela metade. A coluna **Modelo** segue a regra do `CLAUDE.md`: produto, desenho e análise no Opus; trabalho repetitivo no Sonnet.

| Fase | O que entra | Modelo | Teste |
|---|---|---|---|
| **1. Base visual** | O `Rosto` (retrato ou inicial na cor da pessoa: `ui/Rosto.tsx`, `ui/rosto.ts`, `--face-0` a `--face-7`) e a primeira tela no visual novo: **Fichas** (cartões com o papel e as cenas embaixo, os tipos à vista com a contagem, rascunho de borda tracejada). **Feita.** As outras peças (`FundoDoLugar`, `TopoUnico`, `BarraDePartes`, `Constelação`, `Bilhete`, `Folha`, `Trilha`) e a letra Caveat entram na fase em que uma tela usa a peça pela primeira vez, para não haver peça sem uso | **Opus** | Unidade do rosto; e2e das Fichas no celular e no computador; acessibilidade |
| **2. Topo único e partes embaixo** ✅ | Feito só no celular: as três faixas do alto (modos com o botão de sair, o livro e o aviso do exemplo) viraram uma linha (o chip do universo e os modos); o chip abre a folha com os livros, o aviso, “Ler como livro” e “Sair”. Até 430 px o chip mostra só a capa (os quatro modos cabem inteiros). O título da tela (`ViewTop`) continua numa segunda linha: o alto foi de 4 linhas para 2. As partes embaixo já existiam (a barra do celular). **Ficou para depois:** o computador (o trilho lateral já faz o papel do Menu) e juntar o título na mesma linha. | Opus | e2e: `areas.ts` ganhou `abrirUniverso`, `sairDoUniverso` e `lerComoLivro`; `escolherLivro` usa o chip no celular |
| **3. Telas de trabalho, uma por vez** | 3a Fichas e ficha (editar no lugar) ✅ · 3b Ligações ✅ · 3c Mapas ✅ · 3d Linha do tempo ✅ · 3e Estrutura e História ✅ · 3f Busca ✅ · 3g Ficha de jogo ✅. **Achado ao começar (3a e 3b):** a ficha já tinha o retrato grande, as abas, o “No livro” com a faixa das cenas e a edição bloco a bloco no lugar, e as Ligações já eram um mural em foco com o rosto e o nome de cada fio; o que faltava era só a cor da pessoa: o retrato sem imagem da ficha (`KindPortrait` sem `id`), as bolinhas do grafo completo e o mural (que usava a capa gerada) passaram a usar a mesma cor das Fichas. **Decidi não pôr** a cor do lugar na faixa das cenas: ela já usa cor para o papel (ponto de vista, presente, local, mencionada), e duas cores juntas confundiriam. **3c (Mapas):** o mapa já abria em tela cheia (“Ampliar”), com a gaveta de lugares e o cartão do lugar ao tocar; faltava só o **“Você parou aqui”** (uma faixa com quem estava na cena e o marcador do lugar com um anel; o Início e o mapa usam a mesma regra, `logic/lastScene.ts`). **Decidi não fazer** o botão de lápis que esconde “Marcar lugar”, “Rota” e “Mais”: as ferramentas já cabem numa linha e escondê-las custaria um toque a mais para quem desenha. **3d (Linha do tempo):** a Máquina do tempo já era a primeira coisa da tela; ganhou a **frase do ano** (“Neste ano: Oz governa a Cidade das Esmeraldas, 4 pessoas vivas, 2 acontecimentos.”, `worldSentence`), o rosto em “Quem mandava” e “Quem vivia”, o rosto de quem estava em cada fato e o **futuro esmaecido** (os anos depois do escolhido, voltam ao normal ao passar o mouse). **Decidi não fazer** as eras como faixas coloridas novas: as faixas (aba “Faixas”) já existem. **3e (Estrutura e História):** o cartão da cena na Estrutura ganhou os **rostos** de quem está nela (o ponto de vista primeiro, até 3), a **cor do lugar** (um ponto, na paleta das pessoas), as **palavras** e a etiqueta **“Você está aqui”** na cena em que se parou (a mesma regra do Início e do mapa); em “Quem sabe o quê”, cada etiqueta de quem sabe leva o **rosto** da pessoa. **Decidi não fazer** os modos “mural, por lugar, por pessoa” da Estrutura nem a tabela de rostos de “Quem sabe o quê”: num celular de 390 px a tabela exigiria rolar de lado, e a Estrutura já tem Cenas, Presença e Ritmo. Fica na fila para o computador. | **Sonnet** (com este plano e as peças prontas) | e2e de cada tela; personas Duda e Rafa | **3f (Busca):** a busca já achava fichas, cenas, eventos, fatos, pistas e sessões, com trecho da cena; entrou só a palavra marcada, o rosto na ficha e os atalhos “Ligações” e “No mapa” no resultado ativo (Ctrl+Enter e Alt+Enter no teclado). Ficou na fila o atalho “Quem sabe”, porque Quem sabe o quê não abre numa ficha escolhida. **3g (Ficha de jogo):** a ficha da Mesa já era o painel de botões do desenho (atributos em peças que rolam, PV e CA no alto, ataques e perícias que rolam, bônus “Do mundo” marcado); entrou só a cor do rosto no retrato vazio (a mesma das fichas do Mundo, pela ficha de onde veio ou pelo id da ficha de jogo).
| **4. Fechar o dia** | O resumo do dia, a página do dia, a frase, o bilhete, a estante. Começa pelo fim porque é o que mais pesa na lembrança | Opus | Unidade do resumo do dia; e2e no celular | **Feito (4, 1ª parte):** `logic/dayClose.ts` (o resumo do dia sai das datas de alteração que o universo já guarda, sem “retrato do começo do dia”; mais as frases do dia e a estante) e a janela “Fechar o dia” (Início e Ctrl+K): o que você fez, a frase do dia (“Outra frase”), o bilhete para amanhã (o de `settings.nextNote`) e a estante, guardada no aparelho (`estante:<universo>`), um livro por dia fechado, na cor do lugar da cena. **Ficou para depois:** “Hoje virou 3 páginas” com a página diagramada (junto com “O seu livro”, fase 9), a linha fina de avanço no editor e o botão sempre no mesmo lugar (fase 5/6), e a estante no lugar do “mundo que cresce” do Início (fase 5). **Limite:** “fichas mexidas” conta qualquer alteração do dia (inclusive juntar duas fichas).
| **5. Chegar e Menu** | A Chegada (luz da hora, rostos, “Hoje é dia de…”), a regra de uma vez por sessão, o Menu continua Menu (D3), o Início vira página, “Seu ritmo”, `MovedHint` | Opus | Personas Lia, Duda e Rafa; teste da árvore | **Feito (5a, a Chegada):** `logic/arrival.ts` (quando aparece: outro dia ou 4 horas fora, D9; a luz e a saudação; as escolhas por perfil) e a tela `ArrivalScreen`/`ArrivalHost` no `WorkspaceShell`, com `prefs.chegada` e a chave em Ajustes › Menu e ajuda. O aparelho guarda quando a pessoa esteve aqui por último (`visto:<universo>`) e a sessão lembra que já recebeu (`sessionStorage`). Não aparece em exemplos, em universo só de leitura, nem logo depois de criar um universo. **Feito (5b, o convite único, D2):** na primeira vez que as boas-vindas aparecem num aparelho, uma linha diz quando elas aparecem e oferece “Não mostrar mais” (desliga a preferência); depois disso a linha não volta (`boas-vindas:convite`, guardado no aparelho). “Continuar como antes” é o próprio “Só quero olhar”. “Seu ritmo” já existia no Início. **Feito (5c, a estante no Início):** o cartão “A sua estante” aparece no Início assim que há um dia fechado (a peça é a mesma da janela “Fechar o dia”, agora em `ui/Estante.tsx`) e se atualiza na hora. **Decidi não tirar** o nível do mundo (Semente a Lenda): ele mede as fichas do mundo, e a estante mede os dias de escrita; são coisas diferentes, então a D4 (“no lugar do mundo que cresce”) virou “ao lado”. Para tirar o nível, basta esconder o `WorldStage` do `WorldCard`. **Ficou para depois:** o Início virar página, `MovedHint`; “Aquecer” é a fase 7 e aparece como “Pergunta do dia”. (Texto antigo, já tratado: o Menu virar Menu, o Início virar página, “Seu ritmo” (medalhas fora do destaque), `MovedHint`, o convite único para quem já usa (D2: hoje a Chegada vale para todos, desligável em Ajustes) e o “Aquecer” (7.2). **Limite:** a imagem do lugar ao fundo só aparece se a ficha do lugar tem imagem; sem imagem, vale o fundo da hora (o fundo gerado do plano ainda não existe).
| **6. A Casa** | Casa com “Continuar”, universos como objetos, Histórias e Campanhas juntas, Oficina e Comunidade ao lado | Opus | e2e da Biblioteca; `perfis.spec.ts` **Feito (6a, “Continuar” diz onde parou):** a Biblioteca já tinha o cartão “Continuar escrevendo”; agora ele ganha “Você parou em “A ponte quebrada””. O aparelho guarda o título da última cena (`parou:<universo>`, no `ArrivalHost`: ao abrir, a cada 2 minutos, ao sair da aba e ao sair do universo). **Decidi não fazer ainda:** trocar “Biblioteca” por “Casa” (o dono pediu nomes simples, 18/12) e juntar Histórias e Campanhas (D8): muda o menu de setores, que quase todo e2e usa; fica como proposta para depois do teste com pessoas. Os rostos e o fundo do lugar no cartão pedem guardar mais coisas no índice da Biblioteca. |
| **7. Aquecer e Cuidar do mundo** | As perguntas, o dia de cuidar, os Nomes um por vez, a constelação que ganha fio | Opus | Unidade das perguntas; nada secreto vira pergunta **Feito (7a, a Pergunta do dia):** `logic/dailyQuestion.ts` (a pergunta sai da fila do Completar, as fichas sem resumo mais citadas primeiro; segredo, “Está bom assim” e quem já tem resumo ficam de fora; respondida ou pulada, não volta por 30 dias; a resposta só entra se o resumo estiver vazio) e o cartão nas Boas-vindas, com Responder, Outra pergunta e Pular (`views/DailyQuestionCard.tsx`, o registro fica no aparelho em `pergunta:<universo>`). Aparece como “Pergunta do dia”, não “Aquecer”. **Ficou para depois:** perguntas de cena sem lugar e da mesa (“O que os jogadores lembram da última sessão?”), o dia de cuidar do mundo, os Nomes um por vez e a constelação que ganha fio.  **Feito (7b, Cuidar do mundo):** `logic/care.ts` e `CareCard` nas boas-vindas: até três coisas pequenas, uma por vez (o nome do texto sem ficha mais citado, uma ficha solta, um lugar fora do mapa; se falta algum, entram mais nomes); criar a ficha, “é outro nome de…”, ignorar, abrir ou pular, tudo com Desfazer; “Dia de cuidar do mundo” em Ajustes › Menu e ajuda (`prefs.cuidar`, 0 a 6): nesse dia o cartão vem em destaque. Respeita o Simples (`organizeShown`). **Decidi não fazer** ainda a constelação que ganha um fio por ligação (mora no ritual do Mundo, fase 8). Para desfazer, basta reverter o PR. |
| **8. Ritual do Mundo** | Chegar e Fechar do mundo, a ficha em foco, o atlas (com mapa e em planta) | Opus | Personas Duda; exemplo Ostria e Alienista **Feito (8a, o atlas e a chegada do mundo):** `logic/atlas.ts` e `AtlasCard` no Início de quem escolheu “Crio mundos” (recolhido, para o Início não crescer): cada lugar com resumo que aparece numa cena ou ligação acende, os outros ficam em névoa, e o que acendeu nunca apaga (`atlas:<universo>`, no aparelho); nas boas-vindas, sem cena com texto, “Você parou na ficha de…” e “Cuidar do mundo” volta à ficha. **Decidi** mostrar o atlas só no perfil “Crio mundos” (quem escreve tem a estante); para mudar, basta tirar a condição em `HomeView`. **Não fiz ainda:** a ficha em foco (a leitura já tem retrato grande) e o atlas com mapa desenhado ou planta; o “Fechar o dia” do mundo já conta fichas e ligações novas. Para desfazer, basta reverter o PR.  |
| **9. O seu livro** | A trilha, a cara vendo a página, a revisão uma cena por vez, a festa do fim | Sonnet | e2e de Publicar; o PDF igual à página **Feito (9a, “Hoje é dia de…” em Publicar):** a tela Publicar já tinha a capa em 3D, a trilha de quatro passos e as saídas; ganhou a faixa **“Hoje é dia de…”** (`bookToday` em `export/bookPath.ts`): o primeiro passo que pede olhar, depois revisar ou escolher a cara, e, quando nada pede nada, **“O seu livro está pronto para sair”**. **Decidi manter o nome “Publicar”** (o plano dizia “O seu livro”; nomes simples) e **não fazer ainda** a cara vendo a página, a revisão uma cena por vez e a festa do fim (pedem tela nova e mexem no PDF/Folhear).  **Feito (9b, o livro pronto vai para a estante):** quando a trilha não pede mais nada, o aviso “está pronto” ganha o botão “Pôr na estante” (`views/BookDone.tsx`): o livro entra na estante do Início como um livro maior (`ShelfBook.done`, ao lado do livro do dia, nunca no lugar), uma vez por livro (`livro:<universo>:<livro>`, no aparelho). **Decidi não fazer** a revisão uma cena por vez e a cara vendo a página: pedem tela nova e mexem no PDF/Folhear. Para desfazer, basta reverter o PR. |
| **10. Ritual da Mesa** | Chegar do mestre, Preparar em 15 min, a tela enxuta do mestre, a ficha de botões, Estrelas e desejos, a estrada | Opus | e2e da Mesa com dois aparelhos simulados; **teste com duas pessoas de verdade** **Feito (10a, `rpg/mesaArrival.ts` + `views/MesaCard.tsx`):** as Boas-vindas de um universo com mesa mostram a próxima sessão, o que o roteiro já tem e “Da última vez…” (as notas do registro, sem rolagens), com um botão para a Mesa. Falta: Preparar em 15 minutos, Estrelas e desejos e a estrada. |
| **11. Bordas** | Primeira vez, convite para quem já usa, Ajustes › O seu ritual, computador | Sonnet | `perfis.spec.ts`; e2e dos Ajustes **Feito (11a, desligar só a pergunta):** em Ajustes › Menu e ajuda, “Incluir a pergunta do dia nas boas-vindas” (`prefs.pergunta`, limpo ao ler; some junto com as boas-vindas). **Decidi não criar** uma categoria “O seu ritual” nos Ajustes (nomes simples; as opções ficam onde a pessoa já olha, em Menu e ajuda). **Ficou:** o dia de cuidar do mundo (quando existir) e a primeira vez no computador.  **Feito (11b, a pausa sem culpa):** `currentStreak(days, { grace })` (`logic/stats.ts`): uma folga a cada 7 dias não quebra a sequência, o dia de folga não conta como escrito e só vale se houver dia escrito antes dele; vale para a frase do Início e para o calendário (também a “melhor” sequência); em Ajustes › Menu e ajuda dá para desligar (`prefs.folga`, ligada por padrão). Para desfazer, basta reverter o PR ou desligar em Ajustes. |
| **12. Trazer, Oficina, Comunidade, leitor e jogador** | A mudança em caixas, o treino do dia, a estante dos amigos, “onde parou” do leitor, o jogador entre sessões | Sonnet | e2e de cada um **Conferido (18/12):** a maior parte **já existia**. O Trazer já agrupa as fichas por tipo, cada grupo recolhido numa caixa (`WorldList.tsx`, com “Marcar todas”). A Oficina já tem o “treino do dia”, o “passo de hoje” e a sequência (`OficinaHome.tsx`). O leitor já lembra onde a pessoa parou (`ReaderView`), e a Comunidade já tem “Continuar lendo” (`CommunityParts.tsx`). **Não feito:** a estante dos amigos (precisa do servidor e de pessoas de verdade; sem como testar aqui) e o jogador entre sessões (precisa de duas pessoas ao vivo na Mesa). |
| **13. Estações** | Recomeços, carta da semana, retrospectiva | Sonnet | Unidade das datas e dos resumos **Feito (13a, “A sua semana”):** `logic/weekLetter.ts` e o cartão `WeekLetterCard` nas boas-vindas: no primeiro acesso de cada domingo, palavras e dias escritos, fichas novas e ligações dos últimos 7 dias; “Entendi” tira até o próximo domingo (`semana:<universo>`, no aparelho); sem nada na semana, não aparece. **Decidi chamar de “A sua semana”** (o plano dizia “carta”; nomes simples). **Feito (13b):** o cartão diz “Por onde começar” (a ficha mais citada sem resumo, a regra da Pergunta do dia); `logic/seasons.ts` e `SeasonCards`: o **recomeço** (primeira abertura de um mês novo ou volta depois de 14 dias; oferece 100, 300 ou 500 palavras por dia, “Agora não” não muda nada) e **“O ano de…”** em dezembro (palavras, dias, fichas, ligações, quem mais apareceu e uma frase; uma vez por ano e por universo, `ano:<universo>:<ano>`). **Decidi não fazer** o compartilhar como imagem (nada sai do aparelho); a frase pula trechos `[segredo]` e as fichas secretas não entram nos rostos. Para desfazer, basta reverter o PR. |
| **14. Fechamento** | Personas de novo, comparar com antes, teste da árvore, escrever o resultado | Opus | Personas; pessoas reais, se der **Feito (18/12):** as quatro personas foram até o fim no main com tudo junto (veja “Fechamento”). Falta o teste da árvore com pessoas de verdade, que só o dono pode fazer. |

**Ordem:** a base (1 e 2) vem antes de tudo, porque toda tela depende dela. As telas de trabalho (3) vêm antes do ritual porque são o que a pessoa mais usa: o app fica mais bonito já, mesmo sem o ritual. O ritual começa pelo **fim** (4), depois a porta (5).

**Protótipo tocável (a antiga fase 0):** dispensado. O dono viu e aprovou os desenhos; a fase 1 já prova a base no app de verdade (D7).

**Como saber se funcionou, sem coletar dados:** contas guardadas só no aparelho, que a própria pessoa vê em "Seu ritmo": dias com sessão fechada, sessões que começaram pelo bilhete, voltas depois de uma pausa. E as personas, o teste da árvore e pessoas reais.

**Custo:** é o maior pacote até hoje: 14 fases, quase todas as telas. Um pacote por vez, como manda o `CLAUDE.md`.

---

## 19. Riscos

- **Virar mais uma camada.** O ritual tem de **substituir** o Início, não somar a ele. Meta: do toque no universo ao texto, **no máximo 2 toques**.
- **Cansar quem já usa.** Convite, não surpresa; “Continuar como antes” deixa tudo como está (D2).
- **Bonito no Oz, feio no resto.** Todo desenho tem de funcionar sem imagem (15.2). Cada fase testa também no Alienista.
- **O rework quebrar os testes.** O topo único muda como os e2e chegam às telas (`e2e/areas.ts`); a fase 2 ajusta os ajudantes antes de mexer nas telas. A Chegada precisa de um jeito de ser pulada no e2e (como o perfil).
- **Virar culpa.** Nenhuma frase do ritual fala do dia perdido. Revisão de texto na fase 4.
- **Repetição.** Perguntas do aquecer não voltam por 30 dias.
- **Desempenho.** Fundos, rostos e constelações em listas longas: imagens pequenas, carregar só o que aparece.
- **Celular.** Tudo desenhado primeiro para 360–390 px; conferir em aparelho de verdade (nunca foi feito).
- **Escopo.** 14 fases são muitas. Se o dono quiser parar no meio, cada fase entregue já vale sozinha.

---

## 20. Decisões (recomendação entre parênteses)

Decididas pelas recomendações; o dono pode trocar qualquer uma. Cada uma diz como desfazer.

- **D1. Nome do ritual** para a pessoa. (**"Ritual" só nos Ajustes e no Guia; nas telas, os nomes dos passos**: Chegar, Aquecer, Fechar o dia.) Desfazer: trocar os rótulos.
- **D2. Ligado para quem já usa?** (**Ligado para quem chega; para quem já usa, um convite único**, com volta em Ajustes.) Desfazer: inverter o padrão.
- **D3. O nome "Menu"** para o lugar das ferramentas. (**Não — decisão do dono em 18/12: nomes inventados estranham; o Menu continua "Menu" e a Chegada aparece como "Boas-vindas".** Regra para todo nome novo: o que a pessoa já entende, sem inventar.) Desfazer: trocar o rótulo.
- **D4. O que cresce:** (**estante para quem escreve, atlas para quem cria mundos, estrada para a campanha**; os dias contados são os mesmos.) Desfazer: usar a estante para todos.
- **D5. Luz da hora do dia** (**só na Chegada e no Fechar**; o editor segue o tema.) Desfazer: um item de Ajustes.
- **D6. Medalhas e nível** saem do destaque para "Seu ritmo". (**Sim**, continuam existindo.) Desfazer: devolver o cartão.
- **D7. Protótipo tocável antes?** (**Não**: os desenhos foram aprovados; a fase 1 prova a base no app.) Desfazer: fazer o protótipo antes da fase 3.
- **D8. Histórias e Campanhas viram uma casa só.** (**Sim**; o tipo do universo continua.) Desfazer: devolver as abas da Casa.
- **D9. Quando a Chegada aparece de novo.** (**Primeira abertura do dia, ou depois de 4 horas fora.**) Desfazer: mudar o número ou deixar só “uma vez por dia”.
- **D10. Letra à mão (Caveat)** só nos bilhetes. (**Sim.**) Desfazer: usar a letra da interface.
- **D11. Editar no lugar** em vez do formulário de Editar. (**Sim**, com o Editar completo ainda à mão para campos raros.) Desfazer: voltar o botão Editar como padrão.
- **D12. Ordem: telas de trabalho antes do ritual.** (**Sim**: é o que mais se usa, e a base precisa ser provada em telas de verdade.) Desfazer: trocar as fases 3 e 4–5 de lugar.

---

## 21. Limites deste plano

- Rituais foram estudados em canto, prova de matemática e comida; a ponte com escrever é minha.
- Muitas fontes sobre apps e jogos são textos de designers ou estimativas de terceiros (nível **D**).
- Ninguém de fora foi ouvido; os desenhos foram vistos só pelo dono.
- Os desenhos são de celular (e uma tela de computador); o tablet ficou de fora.
- Alguns números dos desenhos são ilustrativos (outros tipos de ficha, PV atuais da Tila, palavras por capítulo, a mudança, os amigos da Comunidade); os nomes e trechos do Oz e do Alienista são reais.
- Não abri o Finch, o stoic., o Forest nem os jogos citados; li sobre eles.
- A mesa ao vivo com duas pessoas nunca foi testada; a fase 10 depende disso.

## Fontes

Além das do `docs/10`:
- BROOKS, A. W. et al. Don't stop believing: Rituals improve performance by decreasing anxiety. *OBHDP*, 137, 2016. [Resumo](https://ideas.repec.org/a/eee/jobhdp/v137y2016icp71-85.html); [PDF](https://static1.squarespace.com/static/5c171ac1710699e060ed3d94/t/5c7affe5fa0d60728a773fd1/1551564774337/dont-stop-believing.pdf).
- VOHS, K. D.; WANG, Y.; GINO, F.; NORTON, M. I. Rituals enhance consumption. *Psychological Science*, 2013. [PDF](https://carlsonschool.umn.edu/sites/carlsonschool.umn.edu/files/2026-01/vohs-et-al-2013-rituals-enhance-consumption.pdf).
- HOBSON, N. M. et al. The psychology of rituals: An integrative review and process-based framework. *PSPR*, 22(3), 2018. [DOI](https://journals.sagepub.com/doi/10.1177/1088868317734944); [PDF](https://escholarship.org/uc/item/88p7357w).
- LEROY, S.; GLOMB, T. Tasks interrupted: How anticipating time pressure on resumption of an interrupted task causes attention residue and low performance on interrupting tasks and how a "ready-to-resume" plan mitigates the effects. *Organization Science*, 2018. [Página](https://www.uwb.edu/business/faculty/sophie-leroy/attention-residue).
- Regra do pico e do fim: [NN/g](https://www.nngroup.com/articles/peak-end-rule/); [Laws of UX](https://lawsofux.com/peak-end-rule/).
- Fogg, celebração: [TED Ideas](https://www.ted.com/ideas/how-you-can-use-the-power-of-celebration-to-make-new-habits-stick/).
- Fluxo: [Wikipedia](https://www.wikipedia.org/wiki/Flow_state).
- Tecnologia calma: [Wikipedia](https://en.wikipedia.org/wiki/Calm_technology).
- Jogos calmos: [Kitfox](https://medium.com/kitfox-games/designing-for-coziness-d33d2519a59e); [80.lv](https://80.lv/articles/using-coziness-in-game-design); [Cozy Grove (Vice)](https://www.vice.com/en/article/bvx9vw/cozy-grove-is-ok-telling-players-to-log-off-its-delightful).
- Hemingway: [fs.blog](https://fs.blog/ernest-hemingway-three-tips-on-how-to-write-fiction/).
- Currey: [fs.blog](https://fs.blog/daily-routines-of-famous-creatives-artists-writers-composers).
- Pennebaker e páginas matinais: [Scientific American](https://www.scientificamerican.com/article/the-power-of-the-pen/).
- Apps: [stoic.](https://apps.apple.com/us/app/stoic/id1312926037); [Finch](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl); [Duolingo](https://blog.duolingo.com/new-duolingo-home-screen-design); [NBC sobre o Duolingo](https://www.nbcnews.com/tech/tech-news/duolingos-update-redesign-luis-von-ahn-interview-rcna44655); [Forest e culpa](https://uxdesign.cc/the-ux-behind-screen-time-guilt-f4d4dfaca1e8); [Spotify Wrapped (UVA)](https://news.virginia.edu/node/385601).
- Mesa: [Roll20, sessão zero](https://pages.roll20.net/how-to-run-session-zero); [Estrelas e desejos](https://itch.io/post/2718149).

---

## Fechamento (18/12)

**O que foi testado.** Em cada PR: tipos, lint, unidade, build e os e2e das telas tocadas, e o CI completo (check + e2e em 4 partes) antes de juntar. No fim, as quatro personas (`scripts/personas`, no main com tudo junto) foram **até o último passo, sem nenhum passo falhando**:

| Persona | Passos | Resultado |
|---|---|---|
| Lia (escreve) | apresentação, nome do universo, escrever, digitar, selecionar, Revisão, Mundo, Início pelo Menu, novela | 9 de 9 |
| Duda (mundo) | importar .zip, Ligações, atalhos, filtros, Obsidian, Wiki, coleções | 10 de 10 |
| Rafa (mesa) | criar campanha, começar sessão, Codex, rolagem rápida | 5 de 5 |
| Beto (leitor) | novela | 1 de 1 |

**O que mudou para quem usa.** A pergunta “O que você quer fazer?” na primeira vez; as Boas-vindas (uma vez por sessão: bilhete, onde parou, “Hoje é dia de…”, a Pergunta do dia, a mesa, a carta da semana, o recomeço depois de uma pausa e a retrospectiva do ano em dezembro); o Fechar o dia com a estante; um alto só no celular; cartões das Fichas com o rosto de cada pessoa; “Você parou aqui” no mapa; o atlas para quem cria mundos; o livro pronto na estante; e uma folga por semana na sequência de dias.

**O que não foi feito, e como desfazer o que foi.**

| Item | Situação | Por quê |
|---|---|---|
| A estante dos amigos (Comunidade) | não feito | precisa do servidor e de pessoas de verdade |
| O jogador entre as sessões | não feito | precisa de duas pessoas ao vivo na Mesa |
| Preparar em 15 minutos, Estrelas e desejos, a estrada do grupo (fase 10) | feito na segunda rodada | — |
| Atlas com mapa desenhado ou em planta, ficha em foco (fase 8) | não feito | a leitura da ficha já tem retrato grande; o atlas hoje é uma lista de lugares |
| Computador e tablet | só o celular foi pensado | decisão do dono (tablet fica para depois) |
| Telas de Oficina, Comunidade e Casa com a cara dos desenhos | feito na segunda rodada | — |

**Para desfazer:** cada fase é um PR, então basta reverter o PR dela. Em Ajustes dá para desligar as Boas-vindas, a Pergunta do dia, a folga da sequência e o dia de cuidar do mundo, cada um sozinho.

**O que ninguém testou, e só o dono pode fazer.**
1. **O teste da árvore** (anexo A de `docs/08`) com 2 ou 3 amigos que nunca viram o app: é o que diz se o menu e as Boas-vindas ficaram mais claros para quem chega.
2. **Um celular de verdade**, com o modo escuro: tudo foi visto só em navegador simulado (360 e 390 px) e com a acessibilidade medida no claro.
3. **Dois aparelhos ao vivo na Mesa** (mestre e jogador), e a Mesa com uma campanha de várias sessões escritas: a parte “Da última vez…” foi testada só em unidade.
4. **Dias de uso de verdade:** a carta da semana, a retrospectiva do ano, o recomeço depois de uma pausa e a folga da sequência foram testados com datas simuladas.
5. **O site publicado depois do deploy** (os retratos do Oz e as telas novas).


## Segunda rodada (19 a 22/12): igual ao desenho

O dono olhou o app e disse: “não se parece ainda com o da apresentação”. Tinha razão. A primeira rodada **somou** peças novas dentro das telas velhas e fechou fases porque os testes passavam. As regras desta rodada, que ficam para as próximas:

1. **Trocar em vez de somar.** Peça nova entra no lugar de uma velha; o que sai da vista continua a um toque, com dica de onde foi parar.
2. **Pronto é visual.** Só fecha com a foto ao lado do desenho, em 390 e 360 px, claro e escuro.
3. **O ritual aparece também no exemplo.** Quem conhece o app pelo Oz tem de ver a novidade.

| Tela | O que ficou | PR |
|---|---|---|
| Alto do celular, Mesa, Busca, Ligações, Linha do tempo, Mapa, Publicar, ficha | uma linha só no alto; cada tela refeita pelo desenho; “Preparar em 15 minutos” | #434 a #438 |
| Casa e Oficina | os universos em capas, Histórias e Campanhas juntas na **Casa**, o treino escrito ali mesmo | #439 a #443 |
| Conta do dia | o que se traz de fora não conta como feito hoje (“Deu vida a 75 fichas”) | #444 |
| Escrever | a página limpa, com uma linha fina de avanço | #445 |
| Fechar o dia e a estante | o dia contado como história, a página do dia e a estante grande | #446 |
| Início | as Boas-vindas e o Início são **uma tela só**, que aparece também no exemplo | #447 |
| Menu | quatro blocos coloridos no celular | #448 |
| Estrutura | Lista, Mural, Por lugar, Por pessoa | #449 |
| Organizar | “Dez minutos por…” com a constelação, Nomes um por vez, Trazer em caixas, “Para onde agora?” | #450 |
| Mesa | Estrelas e desejos, a estrada do grupo, “O mestre mostrou” | #451 |
| Painel da Mesa | “Bom te ver, mestre”, o mapa parado onde o grupo parou, a preparação no papel amarelo, “Hoje é dia de…”; segredos e mistérios numa linha que abre; sistema e grupos recolhidos (`views/rpg/GmHero.tsx`) | #452 |

**A Mesa, por dentro.** `rpg/road.ts` (a estrada e as vozes), `views/rpg/Road.tsx`, `player/PlayerVoice.tsx`. A sessão ganhou `endedAt`, `placeId` (onde o grupo parou) e `voices` (estrelas e desejos), todos opcionais. O celular manda a estrela pelo canal da mesa (evento `voz`, **sem script novo no servidor**) e repete até o mestre confirmar; as estrelas não entram no Codex, então um jogador não vê a do outro. “O mestre mostrou” usa o mesmo filtro do Codex (revelou só o nome, mostra só o nome).

**O que continua diferente do desenho, de propósito.**
- A Mesa fica sempre no escuro no celular (o desenho da estrada é claro): é a decisão de 18/12.
- Os jogadores não veem a estrada: só o mestre. Mostrá-la pede decidir quais lugares já são conhecidos.
- O tablet e a estante dos amigos continuam de fora.

**O que falta de verdade** não é código: um celular de verdade, uma sessão com duas pessoas e 2 ou 3 pessoas de fora usando o app (as listas de “só o dono pode fazer”, acima, continuam valendo).
