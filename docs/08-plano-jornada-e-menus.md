# Plano 08 — Jornada e menus: facilitar sem tirar

Escrito em 09/12/2026. É só o plano, sem código: cada fase vira um PR, um por vez.

**Estado (10/12/2026):** as cinco decisões (D1 a D5, seção 8) foram tomadas seguindo as recomendações. A próxima é a fase 0.

## Resumo

- **A queixa:** "tem muita coisa e eu me perco" (auditorias 23, 24 e 26; comparação com o World Anvil).
- **O que a medição mostrou:** dentro de um universo, **nenhuma tela fica a mais de 3 toques do Início**. O problema não é a distância. É **saber onde cada coisa está**: nomes que mudam, grupos que não batem com os modos, uma barra que troca de conteúdo, e uma primeira vez que não pergunta quem chegou.
- **O que a pesquisa diz:**
  - menus que se reorganizam sozinhos atrapalham;
  - menus fixos, ou que a própria pessoa ajusta, funcionam melhor;
  - perguntar o objetivo logo de cara ajuda, se for uma pergunta curta e der para pular;
  - depois de usar, as pessoas valorizam mais a facilidade do que a quantidade de funções.
- **O plano:** perfis na primeira vez, **um nome e um lugar** para cada coisa, o Menu com os mesmos grupos dos modos, a Mesa sem um terceiro nível e a busca à vista. **Nada sai do app.**

---

## 1. O que a pesquisa diz

| Achado | Fonte | O que vale para o Papirus |
|---|---|---|
| O World Anvil pergunta no cadastro se a pessoa é **escritor, mestre, jogador de RPG ou construtor de mundos**. A escolha liga ou desliga ferramentas, "não prende a pessoa", troca-se nas configurações, e para quem não sabe há uma opção geral. O jogador entra pelo convite do mestre e só escolhe o personagem. | Base de ajuda e Codex do World Anvil | A ideia do dono se confirma. O Papirus já faz a parte do jogador ("Qual é o seu personagem?"). |
| **Menus fixos são mais rápidos que menus que se adaptam sozinhos.** Menus que a pessoa ajusta empatam com os fixos e foram os preferidos. | Findlater e McGrenere, CHI 2004 (27 pessoas) | O perfil **escolhe onde se começa**, mas **não reordena o menu**. A ordem é uma só, para todos. |
| **Esconder a navegação principal reduz quase pela metade a chance de achar as coisas** (no celular o efeito é menor). Menus com nome ajudam mais que só o ícone. | Nielsen Norman Group | O que se usa sempre fica à vista. "Buscar em tudo" hoje está dentro do Menu. |
| **A barra de baixo serve para 3 a 5 destinos** de mesma importância, sem rolagem. | Material Design (Android) | A barra do Papirus tem 4 itens + Menu, dentro da regra. |
| **Largura moderada vence menus muito fundos ou muito largos.** Agrupar por tema e usar nomes claros pesa mais que o número de níveis. | Revisões sobre largura e profundidade (Bailey; Zaphiris; Microsoft Research) | Três níveis está bem. **Nome e grupo** são o que falta acertar. |
| **Modos geram erro quando não se vê em qual modo se está.** Recomenda-se nome escrito no seletor e o modo sempre evidente. | Nielsen Norman Group (modos) | O seletor de modos do Papirus tem nome e fica fixo no alto: está certo. O problema é a barra trocar inteira com o modo (o Início some fora da Escrita). |
| **Revelação progressiva:** o básico à vista e o avançado num caminho óbvio. O que importa é acertar o que é básico. | Nielsen Norman Group | O Simples/Completo já é isso. O perfil completa a ideia: começa no básico **de quem chegou**. |
| **"Cansaço de funções":** antes de usar, 66% escolhem o produto com mais funções. Depois de usar, 56% preferem o mais simples. | Thompson, Hamilton e Rust, 2005 | A regra "facilitar sem tirar" está certa: as funções ajudam a atrair, a facilidade ajuda a ficar. |
| **Pergunta de entrada:** o Canva mede de **10% a 12% a mais de pessoas que chegam a usar de fato** com entradas pensadas para o uso de cada um. Guias de mercado pedem **1 ou 2 perguntas**, cada uma mudando algo de verdade, e com opção de pular. | Capítulo de uma pessoa do time de crescimento do Canva; Appcues; Candu | Uma pergunta só, com o "Pular" à vista e dizendo para que serve. Números maiores (30% a 50%) circulam sem fonte e ficaram de fora. |
| O Campfire separa tudo em **módulos que se compram à parte**. | Resenhas (Reedsy, selfpublishing.com) | O Papirus faz o mesmo de graça, com o Simples/Completo e as áreas escondíveis. Vale mostrar isso na primeira vez. |

---

## 2. Como é hoje

Visto no app (exemplo Terra de Oz, celular de 390 px) e no código, em 09/12/2026.

**No alto do celular, três faixas antes do conteúdo:**
1. o botão "Seus universos" e o seletor de modos: Escrita · Mundo · Mesa · Organizar (um toque troca);
2. o livro aberto ("Todos os livros · Trocar");
3. a faixa do exemplo, quando é o exemplo.

**A barra de baixo muda com o modo:**

| Modo | Barra | Mais um nível |
|---|---|---|
| Escrita | Início · Escrever · História · Publicar · Menu | Escrever: Estrutura · Página · Revisão. História: Pistas e mistérios · Quem sabe o quê · Linha do tempo |
| Mundo | Fichas · Ligações · Mapas · Tempo · Menu | botões Wiki e Rolar no alto |
| Mesa | Preparar · Personagens · Codex · Regras · Menu | **Preparar: Painel · Sessões. Regras: Sistemas · Dados e tabelas** |
| Organizar | Arrumar · Completar · Nomes · Trazer · Menu | — |

**O Menu do celular** tem "Buscar em tudo", "Seus universos" e o cartão da Oficina. Depois vêm os grupos **Escrever** (Início, Escrever, Publicar), **Mundo e História** (Mundo, História), **Mesa de RPG**, **Organizar** e **Ferramentas** (Ideias, Perguntar ao mundo, Guia, Ajustes e dados, Todas as ferramentas, Compartilhar, Novidades, Entrar).

**Fora do universo:** Biblioteca com os setores Escrita · Campanhas · Oficina · Comunidade.

### Toques a partir do Início do universo (celular)

| Tela | Toques |
|---|---|
| Escrever, História, Publicar, Fichas, Mesa (Painel), Organizar (Arrumar) | 1 |
| Estrutura, Revisão, Quem sabe o quê, Linha do tempo, Ligações, Mapas, Sessões, Personagens, Codex, Regras, Completar, Nomes, Trazer, Wiki, Ideias, Perguntar ao mundo, Guia, Ajustes, Buscar | 2 |
| Dados e tabelas; uma categoria dos Ajustes; uma ficha em Editar | 3 |

Contado pelo código e pela tela, não cronometrado. A fase 0 confere clicando.

### Os problemas

- **P1. A primeira vez não pergunta quem chegou.** Todos entram pela Escrita. O exemplo fica abaixo da dobra (aud. 24). A Duda cria um universo vazio só para achar o Trazer (aud. 26).
- **P2. Nomes que mudam para a mesma coisa:**
  - Arrumar / Para arrumar / Organizar;
  - Tempo / Linha do tempo;
  - Trama / História;
  - "Escrita" é setor da Biblioteca e também modo;
  - a aud. 23 (H4.3) ainda lista "Revisão" (aba e janela), "Mais" (menu e mapa), "Ligações" ×4 e "Wiki" ×4.
- **P3. O Menu não bate com os modos.** A História está no modo Escrita, mas no Menu fica em "Mundo e História". O grupo "Escrever" do Menu não tem a História.
- **P4. A Linha do tempo mora em dois modos** (Mundo e História).
- **P5. A barra troca inteira com o modo, e o Início só aparece na Escrita.**
- **P6. A Mesa tem um terceiro nível** (Preparar › Painel/Sessões; Regras › Sistemas/Dados e tabelas). É o único lugar assim.
- **P7. A busca existe, mas fica escondida e não alcança tudo.** Fica dentro do Menu no celular e não leva às partes da Mesa nem às categorias dos Ajustes (`commands.ts` só lista as áreas).
- **P8. Dois menus inteiros.** Desligar "Usar modos" traz o menu antigo: o dobro para manter, explicar e testar.
- **P9. Três faixas no alto do celular** antes do conteúdo (a do exemplo já estava na aud. 24).
- **P10. No Simples, a Mesa continua no seletor de modos** para quem só escreve.

*Correções do que eu disse na conversa:*
- o setor da Biblioteca se chama "Campanhas", e não "Mesa";
- o "organizar" da Estrutura é só um nome no código;
- **a busca existe no celular** ("Buscar em tudo", no Menu);
- "5 toques" era contando a partir da Biblioteca; do Início do universo, são no máximo 3.

---

## 3. Princípios (tirados da pesquisa)

1. **O perfil escolhe o ponto de partida, nunca reorganiza o menu.** O menu tem uma ordem só, para todos.
2. **Um nome e um lugar para cada coisa.** Atalhos podem existir, mas levam à casa e usam o mesmo nome.
3. **O Menu tem os mesmos grupos e a mesma ordem dos modos.** Quem aprende um, aprende o outro.
4. **No máximo três níveis:** modo › área › parte.
5. **O que se usa sempre fica à vista:** o Início, a busca e o modo atual.
6. **Esconder, nunca apagar.** Tudo o que se esconde volta em Ajustes, como no Simples.
7. **Uma pergunta só na entrada**, com o "Pular" à vista e dizendo para que serve.

---

## 4. Os perfis

Na primeira vez (Biblioteca vazia), **dentro da própria tela de criar**, e não numa janela que trava:

> **O que você quer fazer no Papirus?** *Assim o app já abre no lugar certo. Dá para trocar depois, e nada fica trancado.*

| Perfil | Persona | Cria | Nível | Abre em | Primeiro passo | Esconde (volta em Ajustes) |
|---|---|---|---|---|---|---|
| **Escrever uma história** | Lia | universo de escrita | Simples | Escrita › Página | escrever a primeira cena | a Mesa (D5) |
| **Criar um mundo** | Duda | universo de escrita | Completo | Mundo › Fichas | "Trazer de outro app" ou Semente do mundo | — |
| **Mestrar RPG** | Rafa | campanha | Completo | Mesa › Preparar | escolher o sistema, sem vir marcado (aud. 26, R2) | o que a campanha já esconde |
| **Só quero conhecer** | — | nada | — | exemplo Terra de Oz | ao sair, a pergunta volta | — |

**Regras:**
- **"Pular" faz tudo como é hoje.**
- **Uma escolha só (D1).** Quem faz duas coisas escolhe a principal; a outra continua em "Criar universo" e no Menu.
- **Fica em `prefs.perfil`.** Um valor de outra versão é ignorado sem quebrar (`prefs.ts`). Troca-se em Ajustes, numa linha "O que você faz no Papirus".
- **O perfil não esconde nada sozinho.** Só o primeiro universo nasce com o nível e as áreas da tabela, usando o mecanismo de áreas escondidas que já existe (`menus` por tipo de universo).
- **Quem já tem universo não vê a pergunta.** Ganha a linha nos Ajustes e uma Novidade.
- **Quem chega por link nunca vê a pergunta:** leitor, wiki, celular do jogador ou Codex.
- **Não existe universo só de mundo** (decisão do #91 ao #100): a Duda cria um universo de escrita no Completo.

---

## 5. Os menus

### 5.1 O Menu com os grupos dos modos

| Grupo (igual ao modo) | Itens, na ordem da barra |
|---|---|
| **Escrita** | Início · Escrever · História · Publicar |
| **Mundo** | Fichas · Ligações · Mapas · Linha do tempo · Wiki |
| **Mesa** | Preparar · Personagens · Codex · Regras |
| **Organizar** | Arrumar · Completar · Nomes · Trazer |
| **Ferramentas** | Ideias · Perguntar ao mundo · Oficina · Guia · Ajustes |

No alto do Menu ficam "Buscar em tudo" e "Seus universos", como hoje. Compartilhar, Novidades e Entrar vão para o pé do Menu.

### 5.2 Um nome só

Proposta, a conferir na fase 0:

| Hoje | Fica |
|---|---|
| Arrumar / Para arrumar | **Arrumar** (na barra e no título). "Organizar" é só o nome do modo |
| Tempo / Linha do tempo | **Linha do tempo**. "Tempo" só na barra, se não couber a 360 px (como hoje), com o mesmo ícone |
| Trama / História | **História** (a aud. 23 viu "Trama" ainda solta; conferir) |
| Setor "Escrita" da Biblioteca | **Histórias** (D4) |
| Linha do tempo no Mundo e na História | **mora no Mundo**; a História ganha o atalho "Ver na linha do tempo" (D3) |
| "Revisão", "Mais", "Ligações" ×4, "Wiki" ×4 (aud. 23) | um nome por coisa, decidido na fase 0 com a lista na mão |

### 5.3 Menos camadas e mais à vista

- **Mesa sem o terceiro nível:** Preparar vira uma página (Painel em cima, Sessões embaixo) e Regras também (Sistema em cima, Dados e tabelas embaixo). O modo Jogo da sessão (Roteiro · Palco · Grupo) é outra tela e fica como está.
- **Início em todos os modos:** tocar no modo que já está aberto volta ao Início. Assim não se perde um lugar na barra. A fase 0 confere se alguém descobre isso sozinho; se não, vira um item no alto do Menu.
- **Busca à vista e completa:** uma lupa no alto do celular, na faixa do livro, e a busca levando também às partes da Mesa e às categorias dos Ajustes (`commands.ts`, usando as `words` que já existem).
- **Faixas do alto:** a do exemplo passa a recolher (já sugerido na aud. 24).

---

## 6. Fases (um PR por vez, nesta ordem)

| Fase | O que | Tamanho | Onde mexe | Cuidado |
|---|---|---|---|---|
| **0** | **Medir e conferir:** clicar e contar os toques de cada tela; levantar todos os nomes repetidos; fazer o teste da árvore (abaixo). O app não muda | pequeno | este documento | — |
| **1** | **Perfis** | médio | `LibraryScreen`, `prefs`, `modes.firstModo`, `kind` (áreas escondidas), Início e Primeiros passos, Ajustes, passeios e Guia | os e2e começam da Biblioteca vazia: a pergunta fica na tela de criar, com "Pular", e o ajudante do e2e pula |
| **2** | **Menu = modos + um nome só** | médio | `WorkspaceShell` (`MORE_GROUPS`), `nav.ts`, `labels`, `AreaModes`, Biblioteca | `MovedHint` e `moved.ts` em cada coisa que muda de nome ou de lugar |
| **3** | **Mesa sem o terceiro nível** | médio | `rpg/mesaParts.ts`, `RpgView` | os testes da Mesa (`openPart` e as abas) |
| **4** | **Busca à vista e completa + Início em todo modo** | pequeno | `commands.ts`, `PhoneNav`, `ModeSwitch`, `BookBand` | caber a 360 px |
| **5** | **Um menu só** (D2) | médio | `WorkspaceShell` (o menu sem modos, `NOVA_PLACES`), `prefs.modos` | limpar o `modos` guardado sem quebrar |
| **6** | **Personas de novo, teste da árvore de novo, fechar** | pequeno | este documento e `docs/04` | comparar com a fase 0 e a aud. 26 |

**Em toda fase:**
- Guia e passeios atualizados, `MovedHint` no lugar antigo e uma Novidade;
- só os e2e ligados à mudança. A navegação dos testes passa pelos ajudantes de `e2e/areas.ts` (`irPara` com 327 usos, `openPart` com 101): muda-se o ajudante, não os testes.

---

## 7. Como medir (sem espiar ninguém)

O Papirus não coleta dados de uso, e o plano não muda isso. As medidas:

1. **Toques até cada tela** (a tabela da seção 2), antes e depois.
2. **Teste da árvore:** uma lista com só os nomes do menu, sem o app, e 10 perguntas do tipo "onde você procuraria…" ("as tabelas de encontros", "o que um personagem sabe", "baixar o livro em PDF", "juntar duas fichas repetidas"…). Conta-se quantas a pessoa acerta de primeira. Dá para fazer com o dono e mais 2 ou 3 amigos, por mensagem.
3. **Personas** (`scripts/personas/rodar.mjs`), comparando com a aud. 26: Lia 17 toques, Rafa 13, Duda 11, Beto 3.
4. **Primeira vez cronometrada:** do app aberto até a primeira cena escrita (Lia), a primeira ficha (Duda) e a primeira sessão preparada (Rafa).

---

## 8. Decisões (tomadas em 10/12/2026, seguindo as recomendações)

Cada uma diz como desfazer, caso o uso mostre que estava errada.

- **D1. O perfil é uma escolha só.** É o que o World Anvil faz, e cada pergunta a mais custa gente na entrada. *Desfazer:* deixar marcar mais de um (o valor guardado vira uma lista; como é lido sem quebrar, ninguém perde a escolha).
- **D2. Tirar o menu sem modos** (Ajustes › "Usar modos"), **na fase 5**, depois das outras: o menu com modos fica bom primeiro. *Desfazer:* reverter o PR da fase 5, que é um só, e a opção volta.
- **D3. A Linha do tempo mora no Mundo.** São os acontecimentos do mundo. A História ganha o atalho "Ver na linha do tempo". *Desfazer:* devolver a Linha do tempo para a História (o atalho continua levando a ela).
- **D4. O setor "Escrita" da Biblioteca vira "Histórias".** *Desfazer:* trocar o rótulo de volta (uma linha); o aviso "mudou de nome" (`MovedHint`) some sozinho depois de 6 a 8 semanas.
- **D5. O perfil "Escrever uma história" esconde a Mesa no primeiro universo** (ela volta em Ajustes, como no Simples). É o que o World Anvil faz, e a Lia não usa dados. *Desfazer:* tirar a Mesa da lista de áreas escondidas desse perfil (uma linha); quem já recebeu o universo reabre a Mesa em Ajustes.

## 9. O que não muda

- Nenhuma tela, função ou tipo de ficha sai do app.
- O Simples/Completo continua igual.
- O Ctrl+K e os atalhos de teclado continuam.
- A ordem do menu é a mesma para todos os perfis.

## 10. Riscos

- **Mudar coisas de lugar confunde quem já usa**, a começar pelo dono. Por isso há o `MovedHint`, a Novidade e uma fase por vez.
- **Os e2e começam da Biblioteca vazia.** Se a pergunta trava a tela, quebra muitos testes de uma vez. Por isso ela fica na tela de criar, com "Pular".
- **Perfil errado na primeira vez:** troca-se em Ajustes, e nada some.
- **Tocar no modo aberto para voltar ao Início** pode passar despercebido. A fase 0 e o teste da árvore dizem.

## 11. Limites desta pesquisa

- **Ninguém de fora testou.** A base é o app aberto num celular simulado, o código e as auditorias, que também são simulações.
- **O World Anvil, o Notion, o Canva e o Campfire não foram abertos.** O que está aqui vem das páginas de ajuda e de resenhas, que podem estar velhas.
- **Os números do Canva são de um capítulo de livro escrito por alguém da empresa**, e não de um estudo independente.
- **A pesquisa sobre menus é de laboratório** (tarefas curtas e isoladas). Uso de verdade é mais bagunçado.
- **Os toques foram contados, não cronometrados.**

## Fontes

- World Anvil: [criar a conta](https://www.worldanvil.com/learn/interface/create-account) · [Codex](https://www.worldanvil.com/w/WorldAnvilCodex) · [fluxo do mestre](https://www.worldanvil.com/learn/workflows/gm-workflow) · [jogador entra na campanha](https://www.worldanvil.com/learn/player/join-campaign)
- Findlater e McGrenere, [*A Comparison of Static, Adaptive, and Adaptable Menus*](https://www.cs.ubc.ca/labs/edapt/papers/findlater2004.pdf) (CHI 2004)
- Nielsen Norman Group: [navegação escondida](https://www.nngroup.com/articles/hamburger-menus/) · [padrões de navegação no celular](https://www.nngroup.com/articles/mobile-navigation-patterns/) · [modos](https://nngroup.com/articles/modes/) · [revelação progressiva](https://www.nngroup.com/articles/progressive-disclosure/)
- Largura × profundidade: [Human Factors International](https://humanfactors.com/newsletters/breadth_vs_depth_we_revisit_this_question.asp) · [Zaphiris](https://www.cs.umd.edu/users/ben/papers/Zaphiris2002Expandable.pdf) · [Microsoft Research](https://www.microsoft.com/en-us/research/publication/web-page-design-implications-memory-structure-scent-information-retrieval/)
- [Android: layout e navegação](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- Thompson, Hamilton e Rust, *Feature Fatigue* (2005): [resumo da Universidade de Maryland](https://www.rhsmith.umd.edu/news/feature-fatigue-research-proves-simpler-products-are-better-manufacturers-advised-lose-extra) · [MSI](https://msi.org/working-papers/feature-fatigue-when-product-capabilities-become-too-much-of-a-good-thing)
- Primeira vez: [capítulo sobre o Canva (Clearbit)](https://clearbit.com/books/data-driven-marketing/onboarding) · [Appcues](https://www.appcues.com/blog/user-onboarding-surveys) · [Candu](https://docs.candu.ai/en/articles/8420914-questions-to-include-in-your-onboarding-flow-survey) · [Personalized Onboarding (PLG Handbook)](https://plghandbook.com/personalized-onboarding/)
- Campfire: [resenha da Reedsy](https://reedsy.com/blog/campfire-write-review/) · [os módulos explicados](https://selfpublishing.com/campfire-writing-review/)
- Auditorias do Papirus: 01, 23, 24 e 26 (`docs/auditoria/`)
