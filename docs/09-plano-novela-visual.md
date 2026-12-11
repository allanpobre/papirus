# Plano 09 — Ler o livro como novela visual

**Estado (11/12/2026):** **plano completo.** As decisões D1 a D6 seguiram as recomendações (seção 9). As seis fases estão no app (seções 13 e 14). Sobra só o que ficou na fila (seção 14, no fim).

## Resumo

- **A ideia (do dono):** ler o livro do jeito dos jogos de novela visual. O fundo mostra o lugar da cena, o texto vem numa caixa embaixo, um trecho por toque, e, quando alguém fala, aparecem o retrato e o nome dessa pessoa. É **um jeito de ler**, não um jogo: sem escolhas e sem caminhos diferentes. A história é a mesma do livro.
- **O Papirus já tem quase tudo:**
  - o retrato de cada ficha;
  - o lugar de cada cena;
  - as falas com travessão;
  - o leitor, com o "Ouvir" e sem os segredos.
- **O difícil é saber quem fala.** Medi no Oz:
  - o nome no inciso ("— perguntou Dorothy") acerta quase sempre;
  - os outros palpites erram bastante.
  - **Regra do plano:** sem certeza, a fala fica **sem rosto**, porque um rosto errado é pior que nenhum. O autor corrige.
  - **A conversa a dois sem nome** (o jeito do dono; o nome literário mais próximo é *esticomitia*) se resolve pela alternância: uma fala com nome, ou uma marcação do autor, dá o rosto de todas (seção 5).
- **Sem IA para adivinhar quem fala,** de propósito: mandar o livro para uma IA vai contra a promessa da pesquisa de mercado ("a IA nunca lê o seu texto sem você pedir").
- **Seis fases,** uma por PR, com a medição antes da primeira tela.

---

## 1. O que a pessoa vê

No celular (390 px):

```
┌────────────────────────────┐
│ ✕  O ciclone   ◀  Texto  ⋯ │  alto do leitor, fino
│                            │
│      (fundo: o lugar       │
│       da cena, Kansas)     │
│                            │
│   ╭───────╮                │
│   │ retra-│  quem fala     │
│   │  to   │                │
│   ╰───────╯                │
│ ┌─ Dorothy ──────────────┐ │
│ │ — Ai, meu Deus! Ai,    │ │  a caixa: um trecho
│ │ meu Deus! — exclamou   │ │  por toque
│ │ Dorothy.            ▼  │ │
│ └────────────────────────┘ │
└────────────────────────────┘
```

**Como funciona:**
- **Um toque** em qualquer lugar mostra o próximo trecho. **◀ Voltar** mostra o trecho anterior. No teclado, Espaço, Enter e → avançam, e ← volta.
- **Narração:** a caixa sem nome e sem retrato.
- **Fala:** a etiqueta com o nome e o retrato logo acima da caixa. Numa conversa a dois, um rosto fica à esquerda e o outro à direita, como nos jogos.
- **Fim da cena:** um cartão com "Próxima cena". É o mesmo "Novo no caderno" do leitor, se a pessoa usa o caderno.
- **"Texto"** volta ao leitor de sempre **no mesmo parágrafo**. É também o "histórico" dos jogos, para reler o que passou.
- **Sem imagens,** que é o caso da maioria dos universos e dos dois exemplos:
  - o retrato vira a inicial do nome, num círculo com a cor da pessoa (a cor tirada do nome, como a capa gerada);
  - o fundo vira um degradê suave, com o nome do lugar num canto.
  - Precisa ficar bonito assim, porque é o caso comum.
- **Imagem no meio do texto da cena** (as figuras que o autor põe): vira o fundo inteiro por um toque, como as ilustrações dos jogos.
- **Onde aparece:** um botão **"Novela visual"** no alto do leitor (D1). O leitor é o mesmo em todo lugar, então o botão aparece:
  - na prévia do autor (Publicar);
  - no link de leitura;
  - na estante da Comunidade.

  O aparelho lembra se a pessoa prefere assim.

## 2. O que já existe (e onde)

| Peça | Onde | Serve para |
|---|---|---|
| Retrato da ficha | `entity.image` (`schema.ts`), mostrado por `Picture` (`images/Picture.tsx`) | o rosto de quem fala |
| Lugar da cena | `scene.placeId`, escolhido em Escrever › Detalhes da cena › "Local" (`WriteView.tsx`) | o fundo |
| Ponto de vista | `scene.povId` | (não entra na v1) |
| Leitor sem segredos | `logic/reader.ts` (`readerBook` tira as fichas secretas; `readerText` tira os trechos `[segredo]`) e `share/readerCopy.ts` | a novela usa o mesmo livro do leitor e não vaza nada novo |
| Nomes e apelidos no texto | `MentionMatcher` (`logic/detection.ts`), que já acha "a menina" como Dorothy | achar quem fala no inciso |
| Ouvir | `reader/useReadAloud.ts` (lê parágrafo por parágrafo, pelo DOM) | o "Automático" com voz (fase 3) |
| Juntar fichas | `logic/mergeEntities.ts` troca o id em todo o universo, também dentro do texto | a correção do autor (fase 2) segue a ficha que fica, sem código novo |
| Capa gerada | `ui/GeneratedCover.tsx` | o jeito do retrato e do fundo sem imagem |

**O que falta nos exemplos:**
- **No Oz:** as cenas não têm lugar e as fichas não têm retrato. Por isso a fase 4 cuida do exemplo.
- **No Alienista:** não conferi.

## 3. Pesquisa

**Como as novelas visuais funcionam** (blogs de quem faz os jogos e guias de interface):
- **A caixa de texto** é o centro: o leitor passa quase todo o tempo olhando para ela, então o contraste e a letra importam mais que tudo.
- **O nome** de quem fala fica numa etiqueta presa à caixa. A narração usa a mesma caixa, sem nome.
- **Um toque** termina o "letra por letra"; o seguinte avança.
- **Os controles de sempre:**
  - histórico (reler);
  - automático, com tempo ajustável e pausa;
  - pular só o que já foi lido;
  - velocidade do texto, com a opção "inteiro de uma vez".
- **Acessibilidade:** em novela visual, a velocidade do texto, o tamanho da letra e o pular valem mais que em outros jogos, porque tudo passa pela caixa.

**Histórias contadas toque a toque** (apps de "chat fiction", como o Hooked e o Tap, do Wattpad):
- histórias de 1.000 a 1.300 palavras, cerca de 5 minutos, com um toque para cada linha;
- o Hooked diz ter tido 20 milhões de downloads, com quase 70% dos leitores abaixo de 25 anos (dados da própria empresa, de 2017);
- a crítica é que o formato "não é uma leitura de verdade".
- **Para o Papirus:** o formato prende quem lê no celular, mas deve ser **uma escolha do leitor**, e o texto de sempre fica a um toque. É o que este plano faz.

**Adivinhar quem fala** (estudos sobre romances em inglês):
- **com regras** (2010): cerca de **83%** de acerto;
- **com IA** (modelos de linguagem): acima de 90%.
- **Para o Papirus:** as regras dão conta do caso fácil (o nome no inciso). A IA fica de fora (D6), e o resto vira "sem rosto" mais a correção do autor.

**Acessibilidade na web** (WCAG 2.2.2):
- o que se mexe sozinho precisa poder parar: o "Automático" para com um toque;
- o leitor de tela não pode ouvir letra por letra: o texto inteiro fica na página para ele, e a caixa avisa uma vez por trecho;
- com "menos movimento" ligado no aparelho, o texto aparece inteiro.

**Mercado no Brasil:** achei poucas novelas visuais brasileiras e nenhum número de público. Não dá para dizer que existe uma demanda medida. A ideia se apoia no gosto do dono e no formato toque a toque, que prende no celular.

## 4. A medição no Oz (antes de parar de programar)

Rodei um primeiro jeito de cortar as cenas e adivinhar quem fala nos **24 capítulos** de "O Mágico de Oz". O código foi apagado; fica só o resultado.

- **1.375 trechos:** 626 de narração e cerca de 725 falas.
- **De onde veio o palpite de quem fala:**

| Palpite | Falas | O que vi numa amostra de ~60 falas dos primeiros capítulos (conferi à mão) |
|---|---|---|
| **Nome no inciso** ("— perguntou Dorothy") | 423 (58%) | quase sempre certo |
| **Conversa a dois** (sem nome: fala quem falou antes do último) | 63 (9%) | certo em todas da amostra |
| **O personagem do parágrafo de antes** | 119 (16%) | **errou cerca de 4 em 10** |
| **Sem palpite** (fica sem rosto) | 120 (17%) | — |

**Os erros que apareceram, e a regra que corrige cada um:**
1. **O nome de quem ouve.** Em "— disse ela **a Totó**", o rosto saiu como Totó.
   - *Regra:* nome depois de "a", "ao", "à", "para" ou "com" não fala.
2. **O inciso que continua como narração.** Em "— disse ela. E Totó olhou…", o rosto também saiu como Totó.
   - *Regra:* o inciso vai só até o fim da primeira frase.
3. **O inciso diz quem fala, mas com um nome que não é ficha.** Em "— disse **um** —" e "— respondeu **a mulherzinha**", o palpite do parágrafo de antes pôs a Dorothy.
   - *Regra:* se o inciso tem verbo de fala, quem fala é quem está nele. Sem ficha, a fala fica **sem rosto**, sem chutar.
4. **"disse ela"** é pronome, sem nome.
   - *Regra:* vale a conversa a dois. O parágrafo de antes só entra se ele **começa** com o personagem ("O Leão rugiu.").

**Meta da fase 0:**
- **rosto errado em menos de 5%** das falas que ganham rosto;
- ficar sem rosto é aceitável.

A conta é feita numa amostra marcada à mão: 100 falas do Oz e 50 do Alienista.

**Um efeito bom:** "a velhinha" e "a mulherzinha" são a Bruxa do Norte, mas não estão nos apelidos da ficha. A novela dá ao autor um motivo para completar os apelidos, e isso melhora também os nomes no texto, o caderno do leitor e o Organizar.

## 5. Quem fala: a peneira

O jeito comum de resolver isso (Muzny e outros, 2017, e os estudos anteriores) é uma **peneira**: regras em fila, da mais certa para a menos certa. Cada fala passa pela fila e para na primeira regra que responde. As regras que mais acertam ficam no começo; as fracas só entram quando nada antes respondeu, e podem ser desligadas sem mexer nas outras. Entre as regras desses estudos estão as mesmas que aparecem aqui: o nome junto do verbo de fala, o **vocativo** e o **padrão da conversa** (as vozes se alternam). Este plano segue esse desenho, sem IA (D6).

### 5.1 Como se chama esse jeito de escrever

O dono escreve conversas de dois **alternando as falas sem dizer quem fala**, e põe o nome só de vez em quando. Não achei um nome único e consagrado para isso. Estes são os nomes das partes:

- **Esticomitia** (*stichomythia*): falas curtas e alternadas entre duas pessoas, em ritmo rápido. Vem do teatro grego e passou por Sêneca e Shakespeare. É o termo literário mais próximo, mas nasceu no teatro em verso, onde o nome de quem fala vem escrito.
- **Diálogo sem verbo de elocução** (ou sem inciso): o nome descritivo em português. O "— disse Dorothy" é o **inciso**, a intervenção do narrador entre travessões, e "disse" é um **verbo de elocução** (*verbo dicendi*).
- **Em inglês:** *untagged dialogue* (fala sem marcação), às vezes chamado de *ping-pong*. Quando um gesto ocupa o lugar do "disse" ("— Claro — Lia sorriu."), é um ***action beat***.
- **Na linguística:** **alternância de turnos**, a troca de vez numa conversa.

Os guias de escrita dizem o mesmo que o dono faz: na conversa a dois, o leitor acompanha pela alternância, e o nome volta de vez em quando para ninguém se perder. **Para a novela, isso basta:** uma fala com nome, em qualquer ponto da conversa, dá o rosto de todas as outras.

### 5.2 O que conta como fala

- **Parágrafo que começa com travessão** (—): o padrão no Brasil.
- **Meia-risca (–) ou hífen (-) no começo do parágrafo:** muita gente usa no lugar do travessão (o manual do Senado registra o erro). Contam como travessão.
- **Aspas ("…", “…”, «…») no parágrafo:** o jeito inglês e o de Portugal. O que está entre aspas é a fala; o resto do parágrafo é o inciso ou narração.
- **O trecho na tela é o parágrafo inteiro,** com inciso e tudo, como no livro. A novela não reescreve o texto.
- **Não são falas:** citação em bloco (carta, canção, placa), título e separador. Viram narração ou imagem.
- **Pensamento:** inciso com verbo de pensar (pensou, refletiu, imaginou) dá o rosto de quem pensa, com a caixa em itálico.
- **Grupo:** verbo no plural ("disseram todos", "gritaram os Munchkins") fica sem rosto.

### 5.3 A fila de regras

| # | Regra | Exemplo | Rosto |
|---|---|---|---|
| 1 | **O autor marcou** (atributo `fala`, fase 2) | qualquer fala | o marcado, ou nenhum |
| 2 | **Nome no inciso:** verbo de fala com um personagem como sujeito, pelo nome ou por um apelido da ficha. O inciso vai até a primeira frase terminar. Nome depois de "a", "ao", "à", "para" ou "com" é de quem ouve. | "— Quem é a Tia Em? — perguntou a velhinha." | Bruxa do Norte |
| 3 | **Anúncio:** a narração logo antes (no mesmo parágrafo ou no anterior) tem um personagem com verbo de fala e termina em dois-pontos. | "…então Dorothy disse, hesitando:" | Dorothy |
| 4 | **Gesto no lugar do "disse":** o inciso não tem verbo de fala, mas começa com um personagem fazendo algo. | "— Claro — Lia sorriu. — Pode ir." | Lia |
| 5 | **Para aqui:** o inciso tem verbo de fala, mas o sujeito não é ficha ("disse um", "respondeu o guarda"). | "— A Leste há um deserto — disse um." | **nenhum**, sem chutar |
| 6 | **Vocativo:** quem é chamado pelo nome não é quem fala; na fala seguinte, é quem responde. | "— Teo." / "— Tá bom, eu busco." | Lia, depois Teo |
| 7 | **Conversa a dois (esticomitia):** numa sequência de falas com duas vozes, elas se alternam. Basta uma fala com rosto certo (regras 1 a 4 ou 6), antes ou depois, para dar o rosto das outras. | "— São o povo que vive nesta terra…" | a vez da outra |
| 8 | **Parágrafo de antes que começa com o personagem** ("O Leão rugiu.") | — | só entra se a fase 0 mostrar que acerta; hoje, fora |
| 9 | **Nada respondeu.** | "— Sério?" | nenhum; se a dupla é conhecida, os dois ficam no palco, apagados |

"**disse ela**" (pronome) não para a fila: segue para o vocativo e a conversa. Fichas não têm gênero, então o pronome não ajuda a escolher.

### 5.4 A conversa a dois, em detalhe

- **Uma conversa** é uma sequência de falas da mesma cena. Narração curta no meio (um gesto, "Lia riu.") não quebra; quebram:
  - a troca de cena ou um separador (⁂);
  - uma narração que põe um **terceiro** personagem como sujeito;
  - uma terceira voz com rosto certo.
- **A dupla** é conhecida quando:
  - a conversa tem falas certas de duas pessoas; ou
  - a cena tem exatamente dois personagens presentes (`presentIds`); ou
  - a narração que abre a conversa nomeia exatamente dois personagens.
- **A alternância vai para os dois lados** a partir de cada fala certa: para a frente e para trás.
- **Quando duas falas certas discordam da alternância** (alguém falou duas vezes seguidas, ou entrou uma terceira pessoa calada), as falas entre elas ficam sem rosto. Melhor sem rosto que um rosto errado (D3).
- **Sabe-se a dupla, mas não a vez:** os dois retratos ficam no palco e nenhum acende. A pessoa vê quem está na conversa, sem a novela afirmar quem disse o quê.
- **Corrigir uma, a conversa acompanha:** na prévia, marcar a primeira fala de uma conversa sem nenhuma pista dá o rosto a todas. A prévia mostra quais falas ganharam o rosto pela alternância (uma marquinha "segue a conversa"), para o autor ver o efeito de uma marcação só.
- **Fala longa em vários parágrafos da mesma pessoa:** em português, cada parágrafo com travessão costuma ser outra voz, mas há quem continue a mesma fala. Isso engana a alternância. Não há regra para isso: o autor marca. É um dos pontos que a fase 0 mede.

### 5.5 Por que cada fala guarda o "como"

Cada fala com rosto guarda a regra que deu o rosto (`marca`, `inciso`, `anuncio`, `gesto`, `vocativo`, `conversa`). Isso serve para:

- **a prévia do autor,** que mostra por que aquele rosto apareceu, como a página de apresentação faz;
- **a medição:** o acerto é contado por regra, e uma regra que erra demais sai sem mexer nas outras.

### 5.6 A medição (fase 0)

- **Amostra marcada à mão:**
  - 100 falas do Oz, sorteadas em todos os capítulos (sorteio com semente fixa, para repetir);
  - 50 falas do Alienista;
  - se o dono quiser, 30 falas de um texto dele, marcadas por ele (ficam só na sessão, fora do repositório).
- **A conta, por regra:** rosto certo, rosto errado, sem rosto.
- **Para entrar no app:**
  - **rosto errado abaixo de 5%** das falas com rosto, no total e em cada regra (a que passar disso sai);
  - **quantas falas ganham rosto:** sem meta obrigatória; o desejável é 3 em cada 4.
- **A amostra vira teste de unidade** (`logic/novela.amostra.ts`): se uma mudança nas regras piorar o acerto, o teste falha.
- **Os verbos de fala** vêm de uma lista de uns 60 verbos comuns (disse, perguntou, respondeu, exclamou, gritou, murmurou, sussurrou, retrucou, continuou, quis saber, explicou, acrescentou, insistiu…), no passado e no presente, conferida com o léxico de verbos de elocução da PUC-Rio.

## 6. Como funciona por dentro

- **Lógica sem tela** (`logic/novela.ts`), com testes de unidade:
  - `sceneBeats(doc, matcher, isPerson)` devolve os trechos da cena (`narra`, `fala` com `speakerId` e o tipo do palpite, `imagem`);
  - cada trecho guarda o número do parágrafo, para o "Texto" voltar ao mesmo lugar;
  - narração longa é cortada no fim das frases, em trechos de até cerca de 320 letras.
- **Quem pode ter rosto:** só fichas `personagem` que o leitor já conhece naquele ponto e que não são secretas. São as mesmas que o caderno mostra, então não aparece rosto de quem ainda é surpresa.
- **A tela** (`reader/NovelaStage.tsx`) fica dentro do `ReaderView`, no lugar da página, e usa o tema e a letra do "Como ler" (papel, sépia, noite).
- **A posição** fica no progresso do leitor que já existe (cena e parágrafo). Trocar entre texto e novela não perde o lugar.
- **Letra por letra:**
  - rápido, e um toque completa o trecho;
  - com "menos movimento" ligado no aparelho, o trecho aparece inteiro;
  - o leitor de tela recebe o trecho inteiro, uma vez.
- **Desempenho:** os trechos são calculados por cena, só quando ela abre.

## 7. O autor corrige quem fala (fase 2)

- **Onde se corrige:** na prévia de Publicar (só o autor; nunca no link nem na estante). Cada fala tem um "Quem fala?" com os personagens da cena e "Ninguém (sem rosto)".
- **Onde se guarda:** num atributo do parágrafo (`fala`: o id da ficha ou `ninguem`), dentro do próprio texto. Assim:
  - a correção acompanha o parágrafo quando o texto muda de lugar;
  - juntar fichas troca o id sozinho.

  O editor precisa conhecer esse atributo, senão o apaga ao editar.
- **Segredos:** um `fala` que aponta para ficha secreta é ignorado no leitor (sem rosto). A cópia do leitor (`readerCopy`) tira o atributo dessas falas.
- **Apelidos:** quando a fala ficou sem rosto e o inciso tem um nome que não é ficha ("a mulherzinha"), a prévia oferece "Pôr 'a mulherzinha' nos apelidos da Bruxa do Norte?".

## 8. O que fica de fora

- **Escolhas e caminhos** (a opção 2 da conversa, "criar um jogo"). Se um dia vier, será outro plano.
- Música e som de fundo.
- Expressões do rosto (feliz, bravo). A galeria da ficha poderia servir, mas é coisa para depois de ver se a v1 pega.
- A Mesa de RPG: o Palco da sessão poderia usar o mesmo jeito com os NPCs, mas fica para outro plano.
- Personagem visto pelo ponto de vista (`povId`) como "eu" na caixa.

## 9. Decisões do dono (com a minha recomendação)

**Decididas em 11/12/2026:** o dono deixou comigo (“o que você achar melhor”), e todas seguem a recomendação abaixo.

- **D1. O nome do botão.**
  - *Recomendo* **"Novela visual"** ("Novela" no celular, se faltar espaço).
  - Cuidado: no Brasil, "novela" sozinha lembra a da TV. Outras opções: "Ler com rostos" e "Modo jogo".
  - *Desfazer:* trocar o rótulo, uma linha.
- **D2. Letra por letra ligado por padrão.**
  - *Recomendo* **sim, rápido**, porque é a cara do formato. O "Como ler" tem "Inteiro de uma vez".
  - *Desfazer:* trocar o padrão.
- **D3. Sem certeza de quem fala, fica sem rosto.**
  - *Recomendo* **sim**: rosto errado tira o leitor da história.
  - *Desfazer:* ligar o palpite do parágrafo de antes.
- **D4. O autor pode desligar a novela no seu universo** (Ajustes › Universo).
  - *Recomendo* **ligada por padrão, com a opção de desligar**: a obra é do autor, e há prosa que não combina com ser picada.
  - *Desfazer:* tirar a opção.
- **D5. Retratos no exemplo do Oz** com as ilustrações originais de W. W. Denslow (1900), em domínio público.
  - *Recomendo* **sim, se couberem num tamanho pequeno**, porque o exemplo é a vitrine.
  - *Desfazer:* tirar as imagens do exemplo.
- **D6. Sem IA para adivinhar quem fala.**
  - *Recomendo* **sim, sem IA**.
  - *Desfazer:* não há o que desfazer; se um dia quiser, é outro plano, com o botão do autor.

## 10. Fases (uma por PR, na ordem)

| Fase | O quê | Tamanho | Onde | Como saber que deu certo |
|---|---|---|---|---|
| **0** | **Medir:** `logic/novela.ts` com a peneira da seção 5 e a amostra marcada à mão (Oz e Alienista) nos testes | pequeno | `logic/novela.ts` + teste | rosto errado abaixo de 5% |
| **1** | **O leitor:** botão, palco, caixa, retrato e fundo (com e sem imagem), toque e teclado, fim de cena, "Texto" no mesmo lugar, letra por letra, acessibilidade, passeio, Guia e Novidade | médio | `reader/`, CSS do leitor | e2e a 390 px (ler uma cena inteira, ir ao texto e voltar), axe no claro e no escuro, sem nenhum rosto de ficha secreta |
| **2** | **O autor corrige:** "Quem fala?" na prévia, o atributo `fala`, segredos e a sugestão de apelido | médio | editor (parágrafo), `readerCopy`, prévia | a correção sobrevive a editar o texto e a juntar fichas; o link não mostra o botão |
| **3** | **Automático e Ouvir:** o automático avança sozinho (com tempo pelo tamanho do trecho e um toque para parar); com o "Ouvir", a voz lê cada trecho e avança no fim | pequeno | `useReadAloud` | para com um toque; segue na cena seguinte |
| **4** | **O exemplo bonito:** o lugar de cada cena do Oz e, com D5, os retratos | médio | `sampleOz.ts` (e as imagens, carregadas só quando o exemplo abre) | o exemplo abre sem ficar mais lento; o tamanho das imagens fica medido no PR |
| **5** | **Personas e fechar:** o Beto (leitor) lê uma cena como novela, a Lia corrige uma fala, e fecho este documento e o `docs/04` | pequeno | `scripts/personas`, docs | as personas vão até o fim |

**Em toda fase:** passeio e Guia atualizados, uma Novidade, só os e2e ligados à mudança e `/code-review` antes do PR.

## 11. Riscos

- **Rosto errado.** É o que mais estraga a experiência. Contra ele: as regras conservadoras (D3), a meta medida da fase 0 e a correção do autor.
- **Prosa picada.** Um parágrafo literário longo, cortado em pedaços, pode ficar pior de ler. Contra isso: o corte só no fim das frases, o "Texto" sempre a um toque e o autor podendo desligar (D4).
- **Sem imagens, fica sem graça.** A maioria dos universos não tem retratos. O jeito sem imagem precisa ser bonito por si (fase 1), e o exemplo mostra o jeito com imagem (fase 4).
- **Imagens no link de leitura.** Não conferi se os retratos aparecem para quem lê pelo link (as imagens "img:" moram no aparelho do autor). Isso se confere na fase 1, antes de prometer.
- **O nome "novela"** pode confundir (D1).

## 12. Limites desta pesquisa

- A medição é de **um livro só** (uma tradução de 1900, cheia de "disse ela"). A conferência foi minha, numa amostra pequena, e não foi uma marcação cega.
- **Não abri nenhum jogo** de novela visual, nem o Hooked ou o Tap. As convenções vêm de blogs de quem faz os jogos, de guias de interface e de reportagens de 2017.
- Os números de acerto dos estudos são de **romances em inglês**. Em português, com travessão, o caso fácil (o inciso) é ainda mais comum, mas não medi isso fora do Oz.
- **Ninguém de fora** viu a ideia. As personas vão ver na fase 5.

## 13. Resultado da fase 0 (11/12/2026)

As regras estão em `logic/novela.ts` (`quemFala` e `paragrafosDe`), sem tela. A amostra marcada à mão está em `logic/novela.amostra.ts` e é medida em `logic/novela.test.ts`: se uma mudança nas regras fizer o erro passar de 5%, o teste falha.

**Na amostra (150 falas: 100 do Oz e 50 do Alienista):**

| Regra | Rostos | Errados |
|---|---|---|
| Nome no inciso | 78 | 0 |
| Anúncio com dois-pontos | 3 | 0 |
| Conversa a dois | 3 | 0 |
| **Total** | **84 (56% das falas)** | **0** |

As outras **66 falas ficam sem rosto**. Ficar sem rosto é aceitável (D3), mas fica longe do desejável (3 em cada 4 com rosto). Quase todas são de três tipos:
- **"disse ele", "respondeu ela"** depois de uma narração;
- **apelidos que faltam na ficha** ("a mulherzinha", "a Voz", "a Fera", "o homenzinho" no Oz);
- **quem não tem ficha** (um Munchkin, a multidão): aí ficar sem rosto é o certo.

**O que a medição mudou nas regras:**
- **O Alienista põe o inciso entre vírgulas** ("— A ciência, disse ele, é o meu emprego"), o jeito do século XIX. As regras leem os dois jeitos, e "D." ou "Dr." não acabam a frase.
- **A conversa a dois errou 5 vezes no começo,** quase sempre com uma terceira pessoa falando com "ele". Agora a alternância só vale quando a dupla aparece **no próprio trecho de falas seguidas**: as duas vozes com nome ali, os dois presentes marcados na cena, ou a narração que abre a conversa (só no primeiro trecho). Fala de grupo ("bradaram todos") quebra a vez.
- **A regra 8 (o parágrafo de antes) continua desligada:** na amostra, acertou 4 e errou 3.

**Para a fase 1 e seguintes:**
- os apelidos que faltam no Oz entram com o lugar de cada cena (fase 4);
- a sugestão de apelido da prévia (fase 2) vai resolver boa parte do resto;
- marcar os presentes da cena também ajuda, porque dá a dupla.

**Limites:** a marcação foi minha, não cega, e a amostra tem só dois livros, os dois traduzidos ou antigos. Um texto de hoje, como o do dono, pode ter outra cara (mais "disse ela", menos inciso com nome).

## 14. Resultado das fases 1 a 5 (11/12/2026)

**O que está no app:**
- **Fase 1, o leitor** (`reader/NovelaStage.tsx`, `trechosDaCena` e `cortar` em `logic/novela.ts`): o botão "Novela visual" ("Novela" no celular), o palco com o lugar, a caixa com um trecho por toque (até ~320 letras, cortado no fim das frases), os rostos (imagem ou inicial numa cor), a letra por letra (um toque completa; com "menos movimento", o trecho vem inteiro), o teclado, o cartão do fim da cena e o "Texto" no mesmo parágrafo. Passeio, Guia e Novidade.
- **Fase 2, o autor corrige** (`editor/falaAttr.ts`, prévia em `shell/WorkspaceShell.tsx`): o "Quem fala?" na prévia do autor, guardado no próprio parágrafo (`fala`); segue a ficha ao juntar; a cópia do leitor tira a marca de ficha secreta; a sugestão de apelido ("Pôr “a mulherzinha” nos apelidos de…"); e a chave D4 em Ajustes › Universo (`settings.novela`).
- **Fase 3, sem as mãos:** "Automático" (o tempo de ler cada trecho, `tempoDeLer`) e "Ouvir" (a voz lê e avança). Um toque em qualquer lugar para; os dois seguem para a próxima cena.
- **Fase 4, o Oz bonito:** 11 retratos e a paisagem da Cidade das Esmeraldas, das ilustrações de Denslow (1900), em `public/oz/` (115 KB no total, carregam só quando aparecem); 9 apelidos que o texto usa nas falas.
- **Fase 5, personas:** o Beto lê a cena 2 como novela (rostos da Bruxa do Norte e da Dorothy, com retrato) e volta ao texto no mesmo parágrafo; a Lia corrige uma fala sem rosto e aceita o apelido. Os dois vão até o fim.

**A amostra depois dos apelidos:** 86 rostos e **nenhum errado** (eram 84); 64 falas sem rosto.

**O que as personas acharam (e foi corrigido na fase 5):**
- no celular, o **Esc com o caderno aberto** (ou com o "Como ler") fechava o leitor inteiro; agora fecha primeiro o que está por cima;
- quem veio da apresentação **só para ler** ("Ou só ler o livro") via o "Quem fala?", que é do autor; agora não vê.

**Na fila (não feito):**
- regra 8 (o parágrafo de antes) e "disse ele" depois de narração: a maior parte das falas sem rosto;
- o itálico se perde nos trechos (texto puro);
- retratos que mudam com o tempo (a ficha tem um só) e expressões;
- testar com voz de verdade, num celular de verdade e com outra pessoa.

## Fontes

- **Interface das novelas visuais:** [itch.io: Visual novel UI and accessibility](https://itch.io/blog/895918/visual-novel-ui-and-accessibility), [itch.io: Polishing your release](https://itch.io/blog/689356/polishing-your-release-the-little-features-that-could), [itch.io: Tips on making your VN more accessible](https://itch.io/devlog/415360/tips-on-making-your-vn-more-accessible.amp) e [VN Game Den: Let's talk about visual novel UIs](https://old.vngameden.com/lets-talk-about-visual-novel-uis/6080/).
- **Velocidade do texto e automático (Ren'Py):** [Preferências do Ren'Py (documentação antiga)](https://sources.debian.org/data/main/r/renpy/6.10.2.dfsg1-1/doc/reference/Preferences.html) e [velocidade padrão no itch.io](https://itch.io/post/5065475).
- **Chat fiction:** [TechCrunch: os apps de chat fiction](https://techcrunch.com/2017/06/13/the-chat-fiction-apps-that-teens-go-crazy-for/amp/), [The Ringer: Hooked](https://www.theringer.com/2017/4/27/16037290/hooked-tapped-text-message-stories-teens-reading-683714901b6), [Wikipedia: Hooked](https://en.wikipedia.org/wiki/Hooked_(app)), [Wikipedia: Chat fiction](https://en.wikipedia.org/wiki/Chat_fiction), [Medium: Prerna Gupta, como 10 milhões de adolescentes leram no celular](https://medium.com/@prernagupta/how-we-got-10-million-teens-to-read-fiction-on-their-phones-19a2a475084c), [TechCrunch: Wattpad Tap Originals](https://techcrunch.com/2017/07/28/wattpad-takes-chat-fiction-beyond-text-with-launch-of-tap-originals) e [Common Sense Media: Hooked](https://www.commonsensemedia.org/app-reviews/hooked-chat-stories).
- **Quem fala (estudos):** [Muzny et al., EACL 2017: a peneira em duas etapas](https://aclanthology.org/E17-1044/), [Vishnubhotla et al., 2023](https://arxiv.org/abs/2307.03734v1), [Project Dialogism Novel Corpus](https://arxiv.org/pdf/2204.05836v1.pdf), [Elson e McKeown, AAAI 2010](https://ojs.aaai.org/index.php/AAAI/article/view/7720/7581), [Michel et al., 2024 (LLaMa3)](https://arxiv.org/html/2406.11380v3) e [Fast and Accurate Quotation Attribution](https://arxiv.org/pdf/2608.02359) (não conferido).
- **O nome da técnica e o diálogo em português:** [Wikipedia: Stichomythia](https://en.wikipedia.org/wiki/Stichomythia), [Britannica: stichomythia](https://www.britannica.com/art/stichomythia), [Shakespeare Brasileiro: esticomitia](https://shakespearebrasileiro.org/esticomitia-2/), [Recanto das Letras: pontuação com verbos dicendi](https://www.recantodasletras.com.br/gramatica/6935922), [Dicio: discurso direto](https://www.dicio.com.br/discurso-direto-indireto-e-indireto-livre/), [Senado: travessão](https://www12.senado.leg.br/manualdecomunicacao/estilos/travessao), [Gazeta do Povo: reflexões sobre o travessão](https://www.gazetadopovo.com.br/vida-e-cidadania/reflexoes-sobre-o-travessao-2ckdfpoin6q8xdz5a0dcuvpzi), [PUC-Rio: léxico de verbos de elocução](https://www.maxwell.vrac.puc-rio.br/27758/27758.PDF), [Writer's Digest: beats no diálogo](https://writersdigest.com/write-better-fiction/using-beats-to-improve-dialogue-and-action-in-scenes), [Writers Helping Writers: story beats](https://writershelpingwriters.net/2026/03/story-beats/), [Fiveable: dialogue tags e action beats](https://fiveable.me/introduction-creative-writing/unit-6/dialogue-tags-action-beats/study-guide/ax9wqGaYDaulUWp1) e [L. Jagi Lamplighter: diálogo sem marcação](https://www.ljagilamplighter.com/?p=721).
- **Acessibilidade:** [W3C: WCAG 2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide) e [UGA: conteúdo que se atualiza sozinho](https://dash.uga.edu/accessibility-techniques/auto-updating-content/).
- **Brasil:** [Insider Gaming: Crisálida](https://insider-gaming.com/br/crisalida-jogo-brasileiro-sobre-luto-ja-esta-disponivel-na-steam/), [SBGames 2019: relatório da indústria](https://sbgames.org/sbgames2019/files/papers/IndustriaReport/199521.pdf) e [O Povo: que tipo de jogo se faz no Brasil](https://mais.opovo.com.br/jornal/dom/2024/07/14/que-tipo-de-jogo-se-faz-no-brasil.html).
