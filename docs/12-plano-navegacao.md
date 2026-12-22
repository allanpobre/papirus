# Plano 12 — Navegação: cinco lugares que não saem do lugar

Escrito em 22/12/2026. **É só o plano: nada mudou no app.** Espera o sim do dono nas decisões da seção 7.

> **Em estudo:** o dono sugeriu que a barra dependa do perfil. O `docs/13` compara os métodos e propõe rever a D1 (quais lugares ficam na barra). O resto deste plano continua valendo.

## Resumo

- **A queixa do dono, usando no celular:** "achei a navegabilidade estranha, o jeito que está organizado as coisas"; "ter que rolar no início pra baixo não é muito intuitivo"; "tá bonitinho, só confuso".
- **A causa principal:** a barra de baixo **troca inteira** conforme a área. O primeiro botão é Início, Fichas, Preparar ou Arrumar, sempre no mesmo canto. E desde o PR #434 nada no alto diz em qual das quatro áreas se está.
- **A proposta, em três frases:**
  1. Embaixo ficam **cinco lugares fixos**: Início, Escrever, Mundo, Mesa e Menu.
  2. No alto ficam **as partes do lugar aberto** (no Mundo: Fichas, Ligações, Mapas, Tempo, Arrumar).
  3. O Início **cabe numa tela**, sem rolar.
- **Nenhuma função sai do app.** Cada coisa que muda de lugar está na seção 5, com o lugar novo.
- **O visual aprovado fica:** cores, retratos, papel amarelo, mapas ao fundo.

---

## 1. O que está errado hoje

Medido no app em 22/12/2026 (exemplo Terra de Oz, celular de 390 × 844).

### 1.1 A barra de baixo são quatro barras

| Onde se está | 1º | 2º | 3º | 4º | 5º |
|---|---|---|---|---|---|
| Escrita | Início | Escrever | História | Publicar | Menu |
| Mundo | Fichas | Ligações | Mapas | Tempo | Menu |
| Mesa | Preparar | Personagens | Codex | Regras | Menu |
| Organizar | Arrumar | Completar | Nomes | Trazer | Menu |
| Página do texto | (sem barra: ☰, palavras, Fechar o dia) | | | | |

O dedo aprende "o primeiro é o Início" e erra em três das quatro áreas. **O Início some** fora da Escrita: das Fichas até ele são 2 toques, passando pelo Menu.

**O mesmo Início tem barras diferentes.** Vindo das Fichas pelo Menu, ele abre com *Fichas, Ligações, Mapas, Tempo*: nenhum botão aceso, e o próprio Início fora da barra. Confirmado no app.

**Isto piorou por uma escolha minha.** O plano 08 (seção 1) já dizia que modos só funcionam com o nome do modo à vista, e que o seletor no alto estava certo. No #434 eu o guardei dentro do botão da capa para deixar o alto numa linha só. Ficou mais limpo e mais difícil de entender.

### 1.2 O Início tem duas telas e mostra a mesma coisa várias vezes

- **38 botões**, 17 deles na primeira tela.
- **Escrever** aparece no "Onde você parou", no botão dourado e na barra.
- **O mundo** aparece no botão Mundo, em "Cuidar do mundo", em "O seu mundo", em "O que falta no mundo" e no nível do mundo.
- O que está embaixo da dobra não avisa que existe, e quem não rola não vê.

### 1.3 O botão da capa faz três trabalhos

Trocar de área, trocar de livro e trocar de universo, tudo num desenho de 40 px sem nome.

### 1.4 Um nome no botão, outro na tela

- O botão "Mundo" do Início abre "Fichas". A barra não tem "Mundo".
- "Preparar" abre "Painel".
- "Personagens" é uma parte da Mesa e também um tipo de ficha do Mundo.
- "Organizar" é uma área, mas quase tudo nela é cuidar das fichas do Mundo.

### 1.5 O alto muda de tela para tela

Fichas tem quatro ícones sem nome; Mesa tem a busca, a ajuda e mais dois embaixo; o Início põe a busca e a ajuda no meio da página; a página do texto não tem busca.

---

## 2. O que a pesquisa diz

| Achado | Fonte | O que vale aqui |
|---|---|---|
| A barra de baixo é para 3 a 5 destinos de mesma importância, **iguais em todas as telas**. | Android (Jetpack Compose); Material Design | Os lugares não trocam. |
| Esconder a barra faz a pessoa **esquecer em que área está**. No celular, no máximo cinco itens. | Apple, Human Interface Guidelines | A página do texto também precisa da barra. |
| Esconder a navegação principal corta quase pela metade a chance de achar as coisas; no celular o efeito é menor. | Nielsen Norman Group (179 pessoas) | O que se usa sempre fica fora do Menu. |
| 57% do tempo de leitura fica na primeira tela, e a atenção cai forte logo depois. Se a primeira tela parece completa, a pessoa não rola. | Nielsen Norman Group (2018, no computador) | O Início cabe em uma tela, ou perde o que está embaixo. |
| O Spotify trocou o menu escondido por uma barra: 9% mais cliques no geral e 30% mais nos itens do menu. A mesma notícia diz que o tempo de uso não mudou. | TechCrunch (2016) | Ajuda a achar. Não promete que a pessoa fique mais. |
| Modos geram erro quando não se vê em qual se está. | Nielsen Norman Group (plano 08) | O lugar aberto fica sempre aceso na barra, com nome. |

**O que pesa contra esta proposta:** o Material Design avisa que **juntar abas no alto com barra embaixo pode confundir**, porque fica pouco claro o que cada uma comanda. Aceito o risco com três cuidados: a barra tem ícones e nunca muda; as abas são só texto, coladas no nome do lugar; e **nunca há uma terceira fileira**. O Papirus tem cerca de vinte partes, e com uma fileira só elas voltariam para dentro do Menu.

**Limites da pesquisa:** foi por busca na internet, e li resumos, não os estudos inteiros. O dado sobre rolar a tela é de computador. Os números do Spotify vêm de notícia.

---

## 3. Como fica

### 3.1 O mapa inteiro

| Lugar (embaixo, fixo) | Partes (no alto) |
|---|---|
| **Início** | nenhuma: uma tela só |
| **Escrever** | Página · Estrutura · Revisão · História · Publicar |
| **Mundo** | Fichas · Ligações · Mapas · Tempo · Arrumar |
| **Mesa** | Painel · Sessões · Personagens · Codex · Regras |
| **Menu** | a busca, o mapa de tudo, Oficina, Ideias, Perguntar ao mundo, Guia, Ajustes |

**As regras:**
1. **Os lugares nunca trocam de posição** dentro de um universo.
2. **Cada lugar lembra a parte aberta.** Voltar ao Mundo abre os Mapas, se era neles que se estava.
3. **Tocar de novo no lugar aberto** volta à primeira parte dele, no alto da página.
4. **O nome do botão é o nome da tela.** Quem toca em Mundo lê "Mundo" no alto.
5. **O alto é igual em todo lugar:** a capa, o nome, a lupa e o "…". A ajuda e os botões de cada tela vão para o "…", com nome escrito.
6. **A capa troca só de livro e de universo.** Área é com a barra.

**Numa campanha** (sem Escrever): Início · Mesa · Mundo · Menu. A História é uma parte do Mundo, como hoje.
**No Simples:** Arrumar continua escondido, com as regras de hoje.
**Quem esconde a Mesa** nos Ajustes fica com quatro lugares.

### 3.2 O Início em uma tela

De cima para baixo:
1. **Onde você parou:** o lugar da cena ao fundo, os rostos, o trecho e um botão grande **Continuar**.
2. **O bilhete** no papel amarelo, se houver um.
3. **Uma sugestão só**, a mais útil do dia, nesta ordem: sessão nos próximos três dias; pergunta do dia; dez minutos pelo mundo; carta da semana.
4. **Uma linha:** as palavras de hoje e "Fechar o dia".

Os botões Escrever, Mundo e Mesa de "Hoje é dia de…" saem do Início, porque estariam logo abaixo, na barra. "Ler" vai para Publicar e para o "…".

Meta: caber sem rolar em 390 × 844 e em 360 × 740. Em celular mais baixo o trecho encolhe primeiro.

### 3.3 A página do texto

- Ao abrir, a barra dos lugares está lá.
- **Ao tocar no texto para escrever, ela some** e fica só a pílula de hoje: palavras e Fechar o dia.
- Ao fechar o teclado ou voltar ao alto, a barra volta.

O foco continua sendo só o texto, e ninguém fica sem saída.

### 3.4 Arrumar, dentro do Mundo

Para arrumar, Completar, Nomes e Trazer viram **uma página**: o "Próximo passo" no alto e os quatro como linhas com a contagem ("Nomes sem ficha: 88"). Tocar abre a tela que já existe, com a volta no alto.

### 3.5 No computador

O trilho da esquerda mostra **os mesmos lugares na mesma ordem**, com as partes do lugar aberto logo abaixo. É a mesma ideia do celular, com espaço para mostrar as duas coisas juntas.

---

## 4. Quantos toques

Contados no mapa de hoje e no proposto.

| De | Para | Hoje | Proposta |
|---|---|---|---|
| Fichas | Início | 2 | **1** |
| Fichas | Voltar a escrever | 2 | **1** |
| Página do texto | Fichas | 2 | **1** |
| Mesa | Fichas | 2 | **1** |
| Início | Linha do tempo | 2 | 2 |
| Início | Publicar | 1 | 2 (**pior**) |
| Início | História | 1 | 2 (**pior**) |
| Fichas | Nomes | 2 | 2 |

Ir de um lugar a outro melhora. Publicar e História ficam a um toque a mais. Pelo Menu, tudo continua a 2 toques.

---

## 5. Para onde vai cada coisa

| Hoje | Vai para |
|---|---|
| Início › "Hoje é dia de…" (Escrever, Mundo, Mesa) | a barra de baixo |
| Início › Ler | Escrever › Publicar, e o "…" do Início |
| Início › Buscar e ajuda | a lupa e o "…" do alto, como em toda tela |
| Início › Ideia | o "…" do Início e o Menu › Ideias |
| Início › Cuidar do mundo | a sugestão do dia, e Mundo › Arrumar |
| Início › Para quando der | a sugestão do dia mostra a primeira; a lista inteira em Mundo › Arrumar (o que é do mundo) e em Escrever › Revisão (as perguntas) |
| Início › O seu mundo (75 fichas, 1 mapa…) | os números do Menu, em cada quadro |
| Início › O que falta no mundo, e o nível do mundo | Mundo › Arrumar |
| Início › A sua estante e o progresso (prazo, calendário) | uma página "Seu progresso", ao tocar nas palavras de hoje |
| Início › Primeiros passos | continua no Início enquanto houver passos, no lugar da sugestão |
| Início › O atlas de quem cria mundos | Mundo › Mapas |
| Início › avisos de guardar e de nuvem | continuam no alto do Início, só quando precisam |
| Barra › História, Publicar | partes do Escrever |
| Barra › Preparar | Mesa › Painel (o nome que a tela já usa) |
| Área Organizar | Mundo › Arrumar |
| A capa › Escrita, Mundo, Mesa, Organizar | a barra de baixo |
| Fichas › Rolar, Wiki, Mural | o "…" do Mundo, com nome; Wiki também no Menu |

Cada mudança que quem já usa pode procurar no lugar antigo ganha a dica de "mudou de lugar" e entra numa Novidade só, com o mapa novo.

---

## 6. As fases

Um PR por vez. **Nenhuma fase está pronta sem a foto ao lado do protótipo**, em 390 e 360 px.

| Fase | O que entra | Por que nesta ordem |
|---|---|---|
| **0. Protótipo** | O dono toca no protótipo e diz o que ainda estranha | Muda-se um desenho antes de mudar o app |
| **1. Os lugares fixos** | A barra única, as partes no alto, Arrumar dentro do Mundo, a memória de cada lugar | É a causa principal, e o Início só pode encolher depois dela |
| **2. O Início em uma tela** | A seção 3.2, a página "Seu progresso" | É a queixa direta do dono |
| **3. O alto igual e a página do texto** | Capa, nome, lupa e "…" em todas; a barra que some ao escrever; o Menu mais curto | Tira o resto da surpresa |
| **4. O computador** | O trilho com os mesmos lugares | Uma ideia só nos dois tamanhos |
| **5. Conferir** | As quatro personas, o teste da árvore com 2 ou 3 amigos, o Guia e os passeios | Só gente de fora diz se ficou claro |

**O custo:** a fase 1 é a maior. 135 arquivos de teste andam pelo menu usando o mesmo ajudante (`e2e/areas.ts`), e 22 clicam no Menu direto. Arrumar o ajudante resolve a maior parte.

**Para desfazer:** cada fase é um PR, e revertê-lo volta ao de antes. Nada do que está guardado muda.

---

## 7. Decisões do dono

| | Pergunta | Recomendação | A alternativa |
|---|---|---|---|
| **D1** | Que lugares ficam fixos? | Início, Escrever, Mundo, Mesa, Menu | Trocar a Mesa por Publicar, para quem só escreve |
| **D2** | "Hoje é dia de…" sai do Início? | Sai: a barra já faz isso | Fica, e o Início volta a rolar em celular baixo |
| **D3** | Organizar vira parte do Mundo? | Vira, com o nome Arrumar | Continua uma área, só no Menu |
| **D4** | A barra some ao escrever? | Some ao tocar no texto, volta sozinha | Fica sempre, e o texto perde uma linha e meia |

## 8. Como saber se deu certo

1. **O dono**, usando uma semana, não precisa do Menu para trocar de lugar.
2. **O Início** não rola em 390 × 844 nem em 360 × 740 (teste automático).
3. **A barra** tem os mesmos itens na mesma ordem em todas as telas do universo (teste automático).
4. **Dois ou três amigos** respondem ao teste da árvore (anexo A do plano 08). É a única medida que não vem de quem já conhece o app.

## 9. Fontes

- [Android: barra de navegação](https://developer.android.com/develop/ui/compose/components/navigation-bar)
- [Material Design: navegação embaixo](https://material.io/components/bottom-navigation)
- [Apple HIG: barras de abas](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)
- [NN/g: menus escondidos](https://www.nngroup.com/articles/hamburger-menus/) e o [método do estudo](https://www.nngroup.com/articles/hidden-navigation-methodology/)
- [NN/g: rolagem e atenção](https://www.nngroup.com/articles/scrolling-and-attention/)
- [A ilusão de que acabou (St Andrews)](https://digitalcommunications.wp.st-andrews.ac.uk/2020/09/21/scrolling-and-the-illusion-of-completeness/)
- [TechCrunch: o Spotify troca o menu escondido por abas](https://techcrunch.com/?p=1316422)
