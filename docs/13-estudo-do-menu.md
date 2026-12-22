# Estudo 13 — Qual é o melhor menu para o Papirus?

Escrito em 22/12/2026, a pedido do dono: "dependeria daquele perfil o menu; tem que ser intuitivo; que tal analisarmos e estudarmos para ver qual seria o melhor método possível?". **Nada mudou no app.** Este estudo revê a decisão D1 do plano 12.

## Resposta curta

- **O maior ganho é a barra parar de trocar.** Hoje cada caminho custa em média 1,5 toque; com qualquer barra fixa, cerca de 1,1.
- **O perfil ajuda, mas pouco em toques** (de 0 a 6% além da barra fixa igual para todos). O ganho dele é outro: quem só escreve não vê a Mesa todo dia.
- **O perfil errado sai caro:** quem escreve e recebe a barra de quem mestra faz 56% mais toques que com a barra certa.
- **Recomendação: a barra pertence ao universo, e nasce do perfil.** Três dos cinco botões são iguais para todos; só dois mudam. Depois de escolhida, ela nunca se mexe sozinha.
- **O que falta saber só gente responde:** se os nomes são os que as pessoas esperam. Para isso há um teste de 3 minutos (seção 6).

---

## 1. O que a pesquisa diz sobre menu por perfil

| Achado | Fonte | Força | Para o Papirus |
|---|---|---|---|
| Menus que **mudam sozinhos** foram mais lentos que os fixos. Os que **a pessoa ajusta** não foram piores que os fixos, e a maioria preferiu esses. | Findlater e McGrenere, CHI 2004 | Experimento, 27 pessoas | Pode variar de pessoa para pessoa. Não pode variar sozinho. |
| Menu por **tipo de público** costuma atrapalhar: a pessoa se encaixa em mais de um grupo, ou em nenhum, e fica com medo de estar perdendo algo. Só vale quando o conteúdo é mesmo exclusivo do grupo. | Nielsen Norman Group | Prática e testes, em sites | É o maior risco da ideia do perfil. O dono é o exemplo: escreve e mestra. |
| Em sistemas de trabalho, ajustar pelo **papel** funcionou bem; por indivíduo, menos. É preciso deixar a pessoa corrigir. | Nielsen Norman Group (intranets) | Prática; li só o resumo | O perfil serve como ponto de partida, com troca fácil. |
| **Lugar fixo cria memória:** posições estáveis foram bem mais rápidas que uma ordem que muda com o uso. | Tak, Cockburn e outros, 2009; Scarr e outros, 2012 | Experimentos, com janelas e comandos | O mesmo botão no mesmo canto, em todo perfil, sempre que der. |
| **Quase ninguém mexe nos ajustes:** menos de 5% no estudo do Word. | Jared Spool | Um programa, antigo | "Cada um monta a sua" não basta. A barra que vem pronta tem de estar certa. |
| O Todoist deixa montar a barra segurando o dedo nela. | Ajuda do Todoist | Exemplo de mercado | Existe um jeito conhecido de oferecer a troca. |
| O World Anvil mudou a navegação e recebeu muita queixa; parte de quem usa pede a antiga de volta. | Quadro de sugestões deles | Queixas soltas, não é medida | Mudar uma vez só, bem explicado, e não em cinco etapas. |
| Quem acerta o **primeiro toque** quase sempre chega. Os números variam muito entre estudos (87% contra 46% num, diferença pequena noutro). | Bailey e Wolfson; MeasuringU | Discutida | O teste mais útil é: "onde você tocaria primeiro?" |

**Onde a pesquisa não ajuda:** não achei comparação direta entre "menu por perfil" e "menu igual" em aplicativo de celular. Também não consegui ver como são hoje as barras do Campfire e do World Anvil no celular. Li resumos de busca, não os estudos inteiros.

---

## 2. Os métodos comparados

- **A. Hoje:** a barra troca inteira conforme a área.
- **B. Cinco iguais para todos:** Início, Escrever, Mundo, Mesa, Menu (plano 12).
- **C. Por perfil:** Início e Menu fixos, o meio depende do que se faz.
- **D. Portas:** sem barra. O Início tem portas grandes, e cada lugar tem a volta.
- **E. Só o Menu:** tudo num botão.

### 2.1 Toques por caminho

Montei os caminhos do dia a dia das personas (`docs/07`), com pesos, e contei o caminho mais curto em cada método.

| Método | Lia (escreve) | Duda (cria mundos) | Rafa (mestra) |
|---|---|---|---|
| A. Hoje | 1,50 | 1,51 | 1,55 |
| B. Cinco iguais | 1,05 | 1,14 | 1,07 |
| **C. Por perfil** | **1,02** | **1,07** | **1,07** |
| D. Portas | 1,34 | 1,18 | 1,43 |
| E. Só o Menu | 1,40 | 1,51 | 1,55 |

Os pesos são palpite meu, então sorteei 4.000 combinações deles, cada um variando de um terço a três vezes. **C ficou em primeiro em todas**, empatado com B no caso do Rafa. A ordem não depende do palpite, mas a distância entre B e C é pequena.

### 2.2 E quem cai no perfil errado?

| Tarefas de | Na barra de | Toques | Com a barra certa |
|---|---|---|---|
| Lia | Rafa (sem Escrever) | **1,59** | 1,02 |
| Rafa | Lia ou Duda (sem Mesa) | **1,39** | 1,07 |
| Lia | Duda | 1,05 | 1,02 |
| Duda | Lia | 1,14 | 1,07 |

Escrever e criar mundos convivem bem na mesma barra. **O que separa é a Mesa.** Quem escreve e mestra não cabe em um perfil só.

### 2.3 O que os toques não medem

| Pergunta | A | B | C | D | E |
|---|---|---|---|---|---|
| O botão está sempre no mesmo canto? | não | sim | sim, dentro do universo | sem barra | sim |
| Dá para ver onde se está? | pouco | sim | sim | sim | pouco |
| Mostra só o que a pessoa usa? | não | não | sim | não | não |
| Serve para quem faz de tudo? | sim | sim | só com a opção "Os dois" | sim | sim |
| Dá para explicar a um amigo onde fica? | não | sim | quase sempre | sim | sim |

---

## 3. A recomendação

**A barra é do universo, não da pessoa.** Quem escreve um romance e mestra uma campanha tem dois universos, e cada um pede a sua. Isso resolve o maior problema dos menus por público: ninguém precisa ser uma coisa só.

| Este universo é… | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| **Uma história** | Início | Escrever | Mundo | Publicar | Menu |
| **Um mundo** | Início | Escrever | Mundo | Arrumar | Menu |
| **Uma campanha** | Início | Mesa | Mundo | Arrumar | Menu |
| **Os dois** (escrever e jogar) | Início | Escrever | Mundo | Mesa | Menu |

Repare: **Início, Mundo e Menu ficam no mesmo canto nas quatro.** O segundo botão é o que se faz ali, e o quarto é o extra.

**As regras:**
1. **Nasce do perfil.** A resposta de "O que você quer fazer no Papirus?" escolhe a barra do primeiro universo. Campanha nasce com a de campanha. Quem pula recebe "Os dois".
2. **Nunca muda sozinha.** Nem com o uso, nem ao trocar de tela.
3. **Troca-se num lugar óbvio:** no fim do Menu, "Mudar a barra", com as quatro prontas e a opção de escolher os botões do meio.
4. **Nada some.** O que não está na barra está no Menu, com o mesmo nome. Aberto por lá, o alto diz onde se está.
5. **Os lugares por dentro são iguais para todos.** "Mundo" tem as mesmas partes em qualquer barra. Só a porta muda.

**Por que não B, que é mais simples?** B é uma boa escolha, quase empatada nos toques. Perde porque põe a Mesa todo dia na frente de quem nunca joga e deixa Publicar mais longe de quem escreve. Se o teste mostrar que as pessoas não ligam para isso, **B é o plano reserva**, com menos código e menos o que explicar.

**O que esta ideia muda no que já foi decidido:** o plano 08 dizia que o perfil nunca reordena o menu, por causa do estudo de 2004. Reli o achado: ele condena o menu que muda **sozinho**, não o que a pessoa escolhe. A regra passa a ser "nunca sozinho".

---

## 4. Os riscos

- **Mais uma pergunta e mais um ajuste.** Só vale se quase ninguém precisar mexer.
- **Ajudar um amigo fica mais difícil** quando as barras são diferentes. Os três botões iguais diminuem isso.
- **Quatro barras para testar** em vez de uma.
- **"Um mundo" não vira um tipo de universo.** O projeto já desfez isso uma vez (#91 ao #100). Aqui é só a barra.

## 5. O que continua valendo do plano 12

As partes no alto, o Início em uma tela, o alto igual em todas as telas, a barra que some ao escrever e "para onde vai cada coisa". Muda a D1 (quais lugares) e, na barra de quem cria mundos e na de campanha, **Arrumar** é um botão próprio; nas outras, uma parte do Mundo. **Publicar** é um botão na barra de história; nas outras, uma parte do Escrever.

## 6. O teste que falta

Nenhuma conta diz se "Quem sabe o quê" deve morar em Escrever ou em Mundo. O teste pergunta: o que você mais faz; onde procuraria 12 coisas; e que barra montaria.

**Como ler:**
- **Uma coisa com 3 ou mais respostas fora do lugar previsto** muda de lugar, ou de nome, antes de programar.
- **Barras parecidas entre os perfis** apontam para B. **Barras diferentes** apontam para C.
- **Quem marcar "mais de uma coisa"** diz se "Os dois" precisa vir como padrão.

**Quanta gente:** a Nielsen Norman recomenda 15 para esse tipo de teste. Com 5 já dá para ver os tropeços grandes, mas não para comparar números. A resposta do dono sozinha vale como opinião de quem conhece o app, não como prova.

## 7. Fontes

- [Findlater e McGrenere, 2004](https://www.cs.ubc.ca/labs/edapt/papers/findlater2004.pdf)
- [NN/g: navegação por público](https://www.nngroup.com/articles/audience-based-navigation/)
- [NN/g: customização e personalização](https://www.nngroup.com/articles/customization-personalization/)
- [NN/g: memória espacial](https://www.nngroup.com/articles/spatial-memory/)
- [Tak, Cockburn e outros: janelas em posição estável](https://research-portal.uu.nl/en/publications/improving-window-switching-interfaces/)
- [Jared Spool: as pessoas mudam os ajustes?](https://archive.uie.com/brainsparks/2011/09/14/do-users-change-their-settings/)
- [Todoist: montar a barra](https://www.todoist.com/help/articles/customize-the-todoist-navigation-bar-L4qpkI0xj)
- [World Anvil: pedidos sobre a navegação nova](https://www.worldanvil.com/community/voting/suggestion/a96453ff-e228-48aa-925c-177eb61ed763/view)
- [MeasuringU: o primeiro clique](https://measuringu.com/?p=193)
- [NN/g: quantas pessoas num teste de cartões](https://www.nngroup.com/articles/card-sorting-how-many-users-to-test/)
