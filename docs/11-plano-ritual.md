# Plano 11 — O ritual de criação (mega rework)

**Estado (17/12/2026):** plano escrito, nada feito. As decisões D1 a D7 estão no fim, cada uma com a recomendação e o jeito de desfazer.

**Pedido do dono:** “Não quero que seja apenas um app. Quero que seja uma experiência nova.” Das três ideias que ofereci (um lugar para entrar, um ritual de criação, a obra ganha vida), ele escolheu **o ritual**, e disse que **tudo pode mudar**, desde que nada do que a pessoa guardou se perca.

Este plano parte da pesquisa do `docs/10` (perder pesa mais que avançar, sequência que se conserta, presente no começo, prêmios com cuidado) e acrescenta o que se sabe sobre **rituais**, **sessões com começo e fim** e **jogos calmos**.

---

## 1. A ideia em uma frase

Hoje o Papirus é uma **ferramenta**: abre num painel com cartões, e a pessoa decide sozinha o que fazer. Depois do rework, cada vez que se abre um universo, o Papirus **conduz uma sessão curta, com começo, meio e fim**:

> **Chegar → Aquecer → Mergulhar → Fechar o dia**

Parece um jogo calmo, não um painel. Nada some: tudo o que o app faz hoje continua a um toque, na **Bancada** (o nome provisório para "todas as ferramentas").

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

1. **Convite, nunca portão.** Todo passo tem "Pular" à vista, e há "Ir direto para a Bancada". Quem prefere pode desligar o ritual (Duolingo: o caminho não prende).
2. **Sempre o mesmo começo, com nome.** A forma se repete; o conteúdo muda (Brooks; Hobson).
3. **Curto.** Chegar e aquecer cabem em **menos de 1 minuto**. O mergulho dura o que a pessoa quiser.
4. **Todo dia tem fim.** "Fechar o dia" é o pico e o fim (Kahneman; Cozy Grove).
5. **Nada morre, nada pune.** O que cresce nunca murcha; sumir uma semana não apaga nada (Forest ao contrário; `docs/10`).
6. **Celebrar o que se fez, não o número.** Palavras e medalhas viram detalhe; a cena, a ficha e a fala viram o destaque.
7. **Calmo durante o trabalho.** No mergulho, só a periferia (Weiser e Brown).
8. **Tudo no aparelho.** O ritual não manda nada para lugar nenhum; a retrospectiva só sai se a pessoa compartilhar (e sem segredos).
9. **Sem IA no ritual.** As perguntas do aquecer saem das regras do mundo (`worldGaps`, `tidy`), como no Organizar.

---

## 4. Como fica a experiência

### 4.1 Chegar (substitui o Início como primeira tela do universo)

Tela cheia, calma, com a capa do universo ao fundo e a **luz da hora do dia** (manhã clara, noite escura e quente).

- **"Bom te ver."** e, logo abaixo, **o bilhete que a pessoa deixou** ("Amanhã: Dorothy encontra o Espantalho") e as últimas linhas da cena.
- **"Hoje é dia de…"**, com 3 escolhas grandes, conforme o perfil e o universo:
  - **Escrever** (continua a cena do bilhete);
  - **Cuidar do mundo** (abre o aquecer com o mundo);
  - **Preparar a mesa** ou **Jogar** (numa campanha).
  - e uma linha pequena: **"Só quero olhar"** → Bancada.
- Na primeira vez num universo novo, a chegada vira a **primeira página** (o "presente no começo" do `docs/10`: o universo já criado aparece como passo feito).

### 4.2 Aquecer (opcional, 30 segundos)

Uma pergunta só, que **sai do próprio mundo**:
- "Do que a **Bruxa do Oeste** tem medo?" (ficha só com o nome) → a resposta vai para a ficha.
- "Onde **Dorothy** dormiu na noite passada?" (cena sem lugar) → liga o lugar.
- Para a mesa: "O que os jogadores lembram da última sessão?" → vira o resumo "Da última vez…".

Botões: **Responder**, **Outra pergunta**, **Pular**. A resposta conta como avanço do dia.

### 4.3 Mergulhar

O editor (ou as Fichas, ou a Mesa) **em modo foco**, com:
- uma **linha fina** na beirada que enche com o avanço da sessão (sem número no meio da tela);
- o sprint de 15 minutos, que já existe, como opção ("Mergulho de 15 minutos");
- o botão **"Fechar o dia"** sempre no mesmo lugar.

A Bancada continua a um toque, para quem quer as ferramentas.

### 4.4 Fechar o dia

Ao tocar em "Fechar o dia" (ou ao sair depois de trabalhar):
1. **O que você fez hoje**, em frases, não em números: "Escreveu 1 cena (Dorothy e o Espantalho)", "Deu vida a 2 fichas", "Ligou o Leão à Floresta".
2. **A frase do dia:** o app mostra uma frase da sessão (a pessoa troca por outra, se quiser). É o pico.
3. **O bilhete para amanhã:** "O que acontece depois?" (Hemingway; Leroy). Com um atalho "Ainda não sei".
4. **O universo cresceu:** a imagem que acumula ganha um pedaço (ver 4.5).
5. **"Por hoje está ótimo."** e o app volta à capa.

### 4.5 O universo que cresce

Uma imagem por universo que **acumula** cada dia de trabalho e **nunca murcha**. Opções (D4):
- **A estante:** cada dia vira uma lombada de livro na estante do universo;
- **O mapa que se acende:** cada lugar citado na sessão ganha luz;
- **A árvore** (cuidado com o Forest: ela nunca seca).

Recomendo **a estante**: combina com o livro, funciona para escrita, mundo e mesa, e não lembra a culpa do Forest.

### 4.6 Estações

- **Recomeços** (`docs/10`, P10): no começo do mês ou depois de uma pausa longa, a chegada diz "Começo de mês: quer escolher um objetivo pequeno?". Sem cobrar a pausa.
- **A carta da semana:** no domingo, um resumo curto da semana do universo (o que nasceu, quem apareceu mais).
- **A retrospectiva do ano** (Wrapped, mas local): em dezembro, "O ano de Oz": cenas, fichas que nasceram, o personagem mais citado, a frase do ano. Dá para compartilhar como imagem, **sem segredos**.

### 4.7 O ritual da mesa

- **Abrir a sessão:** "Da última vez…", montado com as notas e o aquecer, para o mestre ler em voz alta ou mostrar no celular dos jogadores (o canal da mesa já existe).
- **Fechar a sessão:** **Estrelas e desejos**, que cada jogador responde no celular; vira nota da sessão.
- **Preparar em 15 minutos** (`docs/10`, P8) entra como o "aquecer" do mestre.

### 4.8 A Bancada (onde mora todo o resto)

O que hoje é o menu dos modos (Escrita, Mundo, Mesa, Organizar) vira a **Bancada**: a mesma organização do plano 08, sem perder nada. Ela abre por um botão fixo e pela busca. O cartão de ritmo (calendário, prazo, nível, medalhas) vai para uma página "Seu ritmo" na Bancada, com `MovedHint`.

---

## 5. O que muda em relação a hoje

| Hoje | Depois |
|---|---|
| Abre no Início, um painel com cartões | Abre na **Chegada**, uma tela calma com o bilhete e "Hoje é dia de…" |
| "Onde você parou", bilhete, sprint e meta espalhados no Início | Viram os passos **Chegar**, **Mergulhar** e **Fechar o dia** |
| A sessão não acaba | **Fechar o dia** com o que se fez, a frase do dia e o bilhete |
| Sequência de dias e medalhas em destaque | A **estante que cresce** em destaque; números ficam em "Seu ritmo" |
| Organizar é um modo à parte | As perguntas do **Aquecer** levam o Organizar para o dia a dia (sem tirar o modo) |
| Mesa sem começo nem fim | **"Da última vez…"** e **Estrelas e desejos** |
| Menus dos modos na frente | **Bancada**, a um toque |

Nada é apagado: o Início atual vira a primeira página da Bancada.

---

## 6. Fases (um PR por vez)

| Fase | O que entra | Teste |
|---|---|---|
| **0. Protótipo** | Uma página navegável (fora do app) com Chegar, Aquecer, Mergulhar e Fechar no celular, para o dono usar e mostrar a 2 ou 3 pessoas | O dono e as pessoas dizem se dá vontade de voltar |
| **1. Fechar o dia** | Botão "Fechar o dia", o que se fez hoje (em frases), a frase do dia e o bilhete. Começa pelo fim porque é o que mais pesa na lembrança | Unidade do resumo do dia; e2e no celular |
| **2. Chegar** | A Chegada como primeira tela do universo, com luz da hora do dia; o Início vira página da Bancada (`MovedHint`) | Personas Lia, Duda e Rafa |
| **3. A estante** | A imagem que cresce por universo, guardada no aparelho; nunca murcha | Unidade (dias contados, pausa não apaga) |
| **4. Aquecer** | Perguntas do mundo a partir de `worldGaps`/`tidy`, com resposta que vai para a ficha | Unidade das perguntas; sem segredos vazando |
| **5. Mergulho calmo** | Linha de avanço na beirada, sprint como "mergulho", modo foco unificado | e2e no celular |
| **6. Ritual da mesa** | "Da última vez…", Estrelas e desejos no celular dos jogadores, preparar em 15 min | e2e da Mesa com dois aparelhos simulados |
| **7. Estações** | Recomeços, carta da semana, retrospectiva do ano (local, sem segredos) | Unidade das datas e dos resumos |
| **8. Fechamento** | Personas de novo, comparar com antes, escrever o resultado | Personas; teste com pessoas reais (se der) |

**Como saber se funcionou, sem coletar dados:** contas guardadas só no aparelho, que a própria pessoa vê em "Seu ritmo": dias com sessão fechada, sessões que começaram pelo bilhete, voltas depois de uma pausa. E as personas e pessoas reais.

**Custo:** é o maior pacote até hoje (8 fases, várias telas novas). Recomendo fazer **a fase 0 primeiro e decidir depois**: o protótipo é barato e mostra se o ritual dá a sensação que você quer antes de mexer no app.

---

## 7. Riscos

- **Virar mais uma camada.** O ritual tem de **substituir** o Início, não somar a ele. Se a pessoa precisar passar por 3 telas para escrever, o rework falhou. Meta: do toque no universo ao texto, **no máximo 2 toques**.
- **Cansar quem já usa.** Quem gosta do painel desliga o ritual em Ajustes e abre direto na Bancada (D2).
- **Virar culpa.** Nenhuma frase do ritual fala do dia perdido. Revisão de texto na fase 1.
- **Repetição.** Perguntas do aquecer que se repetem cansam (queixa do stoic.). Uma pergunta respondida ou pulada não volta por 30 dias.
- **Celular.** Tudo desenhado primeiro para 360–390 px.
- **Testes e2e.** A primeira tela muda; o ajudante dos testes precisará pular a Chegada (como faz com o perfil).

---

## 8. Decisões (recomendação entre parênteses)

- **D1. Nome do ritual** para a pessoa: "Sessão", "Ritual" ou nenhum nome visível? (**"Ritual" só no Ajustes e no Guia; nas telas, os nomes dos passos**: Chegar, Aquecer, Fechar o dia. Brooks mostra que chamar de ritual ajuda; o Guia explica.) Desfazer: trocar os rótulos.
- **D2. Ligado para quem já usa?** (**Ligado para quem chega; para quem já usa, um convite único** "Experimentar o novo jeito de abrir o universo", com volta em Ajustes.) Desfazer: inverter o padrão.
- **D3. O nome "Bancada"** para o lugar das ferramentas. (**Sim**, é curto e diz "onde se trabalha".) Desfazer: trocar o rótulo.
- **D4. A imagem que cresce:** estante, mapa ou árvore? (**Estante.**) Desfazer: trocar o desenho; os dias contados são os mesmos.
- **D5. Luz da hora do dia** na Chegada? (**Sim, só na Chegada e no Fechar**; o editor segue o tema escolhido.) Desfazer: um item de Ajustes.
- **D6. Medalhas e nível** saem do Início para "Seu ritmo"? (**Sim.** Continuam existindo; só deixam de ser o destaque.) Desfazer: devolver o cartão.
- **D7. Começar pela fase 0 (protótipo)?** (**Sim.**) Desfazer: pular para a fase 1.

---

## 9. Limites deste plano

- Rituais foram estudados em canto, prova de matemática e comida; a ponte com escrever é minha.
- Muitas fontes sobre apps e jogos são textos de designers ou estimativas de terceiros (nível **D**).
- Ninguém de fora foi ouvido. A fase 0 existe para isso.
- Não abri o Finch, o stoic., o Forest nem os jogos citados; li sobre eles.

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
