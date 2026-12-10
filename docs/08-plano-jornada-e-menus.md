# Plano 08 — Jornada e menus: facilitar sem tirar

Escrito em 09/12/2026. É só o plano, sem código: cada fase vira um PR, um por vez.

**Estado (10/12/2026): plano fechado.** As cinco decisões (D1 a D5, seção 8) seguiram as recomendações, e as fases 0 a 6 estão feitas (seções 12 a 17). **Só uma coisa fica aberta: o teste da árvore com pessoas de verdade** (anexo A), que nenhuma fase podia fazer sozinha.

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
| Escrever, História, Publicar, Mundo (Fichas), Mesa (Painel), Organizar (Para arrumar) | 1 |
| Estrutura, Revisão, Quem sabe o quê, Linha do tempo (pela História ou pelo Mundo), Ligações, Mapas, Wiki, Sessões, Personagens, Codex, Regras, Completar, Nomes, Trazer, Ideias, Guia, Ajustes, Buscar em tudo | 2 |
| Dados e tabelas | 3 |
| **Voltar ao Início estando no Mundo, na Mesa ou no Organizar** | **2** (o modo Escrita abre em Escrever, e só depois vem o Início) |

Conferido clicando no exemplo Terra de Oz, num celular simulado de 390 px, em 10/12/2026: 28 caminhos, todos chegaram. Não conferi Perguntar ao mundo, as categorias dos Ajustes e a ficha em Editar (estimados em 2, 3 e 3).

### Os problemas

- **P1. A primeira vez não pergunta quem chegou.** Todos entram pela Escrita. O exemplo fica abaixo da dobra (aud. 24). A Duda cria um universo vazio só para achar o Trazer (aud. 26).
- **P2. Nomes que mudam para a mesma coisa:**
  - Arrumar / Para arrumar / Organizar;
  - Tempo / Linha do tempo;
  - Trama / História;
  - "Escrita" é setor da Biblioteca e também modo;
  - "Versões guardadas" (Biblioteca) e "Cópias guardadas" (Ajustes) para a mesma coisa;
  - o item "Organizar" dentro do grupo "Organizar" do Menu;
  - "Revisão", "Mais", "Ligações" e "Wiki", que a aud. 23 (H4.3) listava, foram conferidos na fase 0: só o "Mais" pede um ajuste pequeno (seção 12).
- **P3. O Menu não bate com os modos.** A História está no modo Escrita, mas no Menu fica em "Mundo e História". O grupo "Escrever" do Menu não tem a História.
- **P4. A Linha do tempo mora em dois modos** (Mundo e História).
- **P5. A barra troca inteira com o modo, e o Início só aparece na Escrita.** Fora da Escrita, voltar ao Início custa 2 toques (medido).
- **P6. A Mesa tem um terceiro nível** (Preparar › Painel/Sessões; Regras › Sistemas/Dados e tabelas). É o único lugar assim.
- **P7. A busca existe, mas fica escondida e não alcança tudo.** Fica dentro do Menu no celular e não leva às partes da Mesa nem às categorias dos Ajustes (`commands.ts` só lista as áreas).
- **P8. Dois menus inteiros.** Desligar "Usar modos" traz o menu antigo: o dobro para manter, explicar e testar.
- **P9. Três faixas no alto do celular** antes do conteúdo (a do exemplo já estava na aud. 24).
- **P10. No Simples, a Mesa continua no seletor de modos** para quem só escreve. *(Conferido na fase 1: num universo de escrita a Mesa já fica escondida até haver um grupo; o que aparece é o modo, não a área. Fica para a fase 2.)*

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

Conferido na fase 0 (o inventário inteiro está na seção 12):

| Hoje | Fica |
|---|---|
| Organizar / Para arrumar / Arrumar | **Para arrumar** é o nome da tela (título, passeio, Guia e o item do Menu); "Arrumar" só como nome curto na barra do celular; "Organizar" fica só como nome do modo |
| Tempo / Linha do tempo | **Linha do tempo**. "Tempo" só como nome curto na barra e nas abas do celular (como hoje) |
| Trama / História | **História**. "Trama" ainda aparece em 4 textos (passeio, Ajustes e dois avisos): trocar |
| Setor "Escrita" da Biblioteca | **Histórias** (D4) |
| Linha do tempo no Mundo e na História | **mora no Mundo**; a História ganha o atalho "Ver na linha do tempo" (D3) |
| Cópias guardadas (Ajustes) / Versões guardadas (Biblioteca e faixa) | **Versões guardadas** em todo lugar |
| "Mais áreas" (dica do botão do celular) | **Menu**, como está escrito no botão |
| "Revisão", "Ligações", "Wiki", "Mesa", "Oficina" | ficam: o mesmo nome para a mesma coisa, em mais de uma porta (seção 12) |

### 5.3 Menos camadas e mais à vista

- **Mesa sem o terceiro nível:** Preparar vira uma página (Painel em cima, Sessões embaixo) e Regras também (Sistema em cima, Dados e tabelas embaixo). O modo Jogo da sessão (Roteiro · Palco · Grupo) é outra tela e fica como está.
- **Início em todos os modos:** tocar no modo que já está aberto volta ao Início. Assim não se perde um lugar na barra. Hoje o Início custa 2 toques fora da Escrita (medido na fase 0). Se tocar no modo aberto não for descoberto, vira um item no alto do Menu.
- **Busca à vista e completa:** uma lupa no alto do celular, na faixa do livro, e a busca levando também às partes da Mesa e às categorias dos Ajustes (`commands.ts`, usando as `words` que já existem).
- **Faixas do alto:** a do exemplo passa a recolher (já sugerido na aud. 24).

---

## 6. Fases (um PR por vez, nesta ordem)

| Fase | O que | Tamanho | Onde mexe | Cuidado |
|---|---|---|---|---|
| **0** | ✅ **Feita em 10/12/2026.** Medir e conferir: toques clicados, nomes repetidos levantados (seção 12) e o teste da árvore preparado (anexo A). O app não mudou | pequeno | este documento | o teste da árvore só vale com pessoas: falta 2 ou 3 amigos responderem |
| **1** | ✅ **Feita em 10/12/2026** (seção 13). **Perfis** | médio | `LibraryScreen`, `prefs`, `modes.firstModo`, `kind` (áreas escondidas), Início e Primeiros passos, Ajustes, passeios e Guia | os e2e começam da Biblioteca vazia: a pergunta fica na tela de criar, com "Pular", e o ajudante do e2e pula |
| **2** | ✅ **Feita em 10/12/2026** (seção 14). **Menu = modos + um nome só** | médio | `WorkspaceShell` (`MORE_GROUPS`), `nav.ts`, `labels`, `AreaModes`, Biblioteca | `MovedHint` e `moved.ts` em cada coisa que muda de nome ou de lugar |
| **3** | ✅ **Decidida em 10/12/2026: a Mesa não empilha** (seção 15). **Mesa sem o terceiro nível** | médio | `rpg/mesaParts.ts`, `RpgView` | os testes da Mesa (`openPart` e as abas) |
| **4** | ✅ **Feita em 10/12/2026** (seção 15). **Busca à vista e completa + Início em todo modo** | pequeno | `commands.ts`, `PhoneNav`, `ModeSwitch`, `BookBand` | caber a 360 px |
| **5** | ✅ **Feita em 10/12/2026** (seção 16). **Um menu só** (D2) | médio | `WorkspaceShell` (o menu sem modos, `NOVA_PLACES`), `prefs.modos` | limpar o `modos` guardado sem quebrar |
| **6** | ✅ **Feita em 10/12/2026** (seção 17), menos o teste da árvore, que espera pessoas. **Personas de novo, teste da árvore de novo, fechar** | pequeno | este documento e `docs/04` | comparar com a fase 0 e a aud. 26 |

**Em toda fase:**
- Guia e passeios atualizados, `MovedHint` no lugar antigo e uma Novidade;
- só os e2e ligados à mudança. A navegação dos testes passa pelos ajudantes de `e2e/areas.ts` (`irPara` com 327 usos, `openPart` com 101): muda-se o ajudante, não os testes.

---

## 7. Como medir (sem espiar ninguém)

O Papirus não coleta dados de uso, e o plano não muda isso. As medidas:

1. **Toques até cada tela** (a tabela da seção 2), antes e depois.
2. **Teste da árvore:** uma lista com só os nomes do menu, sem o app, e 10 perguntas do tipo "onde você procuraria…" ("as tabelas de encontros", "o que um personagem sabe", "baixar o livro em PDF", "juntar duas fichas repetidas"…). Conta-se quantas a pessoa acerta de primeira. Vale com **2 ou 3 amigos que nunca viram o app**, por mensagem; o dono já sabe onde tudo fica e acertaria tudo. O texto pronto está no anexo A.
3. **Personas** (`scripts/personas/rodar.mjs`), comparando com a aud. 26: Lia 17 toques, Rafa 13, Duda 11, Beto 3.
4. **Primeira vez cronometrada:** do app aberto até a primeira cena escrita (Lia), a primeira ficha (Duda) e a primeira sessão preparada (Rafa).

---

## 8. Decisões (tomadas em 10/12/2026, seguindo as recomendações)

Cada uma diz como desfazer, caso o uso mostre que estava errada.

- **D1. O perfil é uma escolha só.** É o que o World Anvil faz, e cada pergunta a mais custa gente na entrada. *Desfazer:* deixar marcar mais de um (o valor guardado vira uma lista; como é lido sem quebrar, ninguém perde a escolha).
- **D2. Tirar o menu sem modos** (Ajustes › "Usar modos"), **na fase 5**, depois das outras: o menu com modos fica bom primeiro. *Desfazer:* reverter o PR da fase 5, que é um só, e a opção volta.
- **D3. A Linha do tempo mora no Mundo.** São os acontecimentos do mundo. A História ganha o atalho "Ver na linha do tempo". *Desfazer:* devolver a Linha do tempo para a História (o atalho continua levando a ela).
- **D4. O setor "Escrita" da Biblioteca vira "Histórias".** *Desfazer:* trocar o rótulo de volta (uma linha); o aviso "mudou de nome" (`MovedHint`) some sozinho depois de 6 a 8 semanas.
- **D5. O perfil "Escrever uma história" esconde a Mesa no primeiro universo** (ela volta em Ajustes, como no Simples). É o que o World Anvil faz, e a Lia não usa dados. *Desfazer:* tirar a Mesa da lista de áreas escondidas desse perfil (uma linha); quem já recebeu o universo reabre a Mesa em Ajustes. *(Fase 1: já era assim para todo universo de escrita, com ou sem perfil: a Mesa só aparece quando há um grupo. Não precisou de código.)*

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
- **Os toques foram conferidos clicando no exemplo, num celular simulado, e não cronometrados.** Faltam Perguntar ao mundo, as categorias dos Ajustes e a ficha em Editar.
- **O teste da árvore ainda não foi feito com ninguém.** O anexo A é só o roteiro.

## 12. Resultados da fase 0 (10/12/2026)

### Toques

Nenhuma das 28 telas conferidas passa de **3 toques** a partir do Início (tabela da seção 2). A única surpresa é o **Início**: estando no Mundo, na Mesa ou no Organizar, ele custa 2 toques, porque o modo Escrita abre em Escrever e só depois vem o Início. Isso reforça a fase 4.

### Nomes: o que é problema e o que está certo

O critério: é problema quando **a mesma palavra quer dizer coisas diferentes**, ou quando **uma coisa tem nomes diferentes**. O mesmo nome para a mesma coisa em várias portas está certo (é um nome e vários caminhos).

| Nome | Onde aparece hoje | Veredito |
|---|---|---|
| **Organizar / Para arrumar / Arrumar** | modo "Organizar"; no Menu do celular, o grupo "Organizar" tem um item também chamado "Organizar"; a tela se chama "Para arrumar" (título, passeio e Guia) e "Arrumar" (barra do celular) | **Problema.** Três nomes para uma tela, e o item repete o nome do grupo. Fica **Para arrumar**, com "Arrumar" só como nome curto na barra (como "Tempo" é curto de Linha do tempo) |
| **Trama** | passeio ("A Trama"), Ajustes ("A Trama no menu", na lista do que o Simples esconde) e dois avisos ("Trama apagada" e "Virou pista em Trama › Pistas e mistérios") | **Problema.** A área já se chama História, e "Trama" sobrou em 4 textos. Trocar por "História" ou "Pistas e mistérios", conforme o caso |
| **Cópias / Versões** | "Cópias guardadas" (Ajustes) e "Versões guardadas" (Biblioteca e a faixa de quando se abre uma) | **Problema.** Fica **Versões guardadas**. A `CopiesCard` trata de outra coisa (cópias de cenas) e não muda |
| **Escrita** | setor da Biblioteca e modo | **Problema**, já decidido em D4: o setor vira "Histórias" |
| **Linha do tempo** | no modo Mundo (barra: "Tempo") e na História | **Problema**, já decidido em D3: mora no Mundo, com atalho na História |
| **Tempo** | nome curto da Linha do tempo; aba "Tempo" da ficha em Editar (arco, fatos, versões); "Tempo de viagem" (mapa); "Tempo de jogo" (sessão) | **Deixar.** Quatro coisas com a mesma palavra, mas cada uma dentro do seu contexto. O teste da árvore diz se confunde |
| **Mais** | o botão do celular diz "Menu" (a dica, "Mais áreas", diz outra coisa); "Mais ações", "Mais opções", "Mais detalhes" e o "Mais" da sessão da Mesa | **Quase tudo bem:** "Mais…" como menu de três pontos é conhecido. Só a dica do botão do celular passa a dizer "Menu" |
| **Revisão** | aba de Escrever; janela "Revisão" (da cena); "Margem da Revisão"; trilha da Oficina | **Deixar.** Não confirmei se a aba e a janela são o mesmo recurso em escalas diferentes; o teste da árvore e a fase 2 conferem |
| **Wiki** | botão no alto do Mundo, a página, o link de leitura e o arquivo baixado | **Está certo:** um nome, várias portas para a mesma coisa |
| **Ligações** | parte do Mundo (o mapa de ligações) e a lista dentro de cada ficha | **Está certo:** é o mesmo conceito, visto no mundo todo e numa ficha |
| **Mesa, Oficina** | "Mesa" é modo, área e parte; "Oficina" é setor, cartão do Menu e item de Ferramentas | **Está certo:** mesma coisa, mesmo nome |

### O que a fase 0 mudou no plano

1. **"Arrumar" virou "Para arrumar"** como nome da tela. O plano antes propunha "Arrumar" no título; o inventário mostrou que o título, o passeio e o Guia já dizem "Para arrumar", então a mudança é menor assim.
2. **Há menos nomes errados do que a aud. 23 temia.** Wiki, Ligações e Revisão não pedem mudança. O trabalho de nomes da fase 2 é pequeno: Para arrumar, Trama (4 textos), Versões guardadas, o setor "Histórias", a dica "Menu" e a Linha do tempo.
3. **Os toques não são o problema** (no máximo 3). O que confunde é **onde** cada coisa está e **como se chama**, e é isso que o teste da árvore mede.

*Decisão de produto desta fase (nome "Para arrumar"):* *para desfazer*, é trocar o rótulo de volta, uma linha em `nav.ts`.

---

## 13. Fase 1 feita: os perfis (10/12/2026)

**O que entrou:**
- **A pergunta** fica no lugar do formulário de criar, para quem ainda não tem universo seu e nunca respondeu (`shell/ProfileQuestion.tsx`). São quatro caminhos e um "Pular esta pergunta" à vista. A resposta fica em `prefs.perfil` (`logic/perfil.ts`): `escrever`, `mundo`, `mesa` ou `nenhum` (pulou); um valor desconhecido é tirado ao ler.
- **Escrever uma história:** formulário de sempre. O primeiro universo nasce no Simples, como já nascia. Abre no Início, com os Primeiros passos que levam à primeira cena; a tabela da seção 4 dizia Página, mas os Primeiros passos já fazem esse caminho e os testes da jornada contam com eles.
- **Criar um mundo:** título "Comece seu mundo". O universo nasce no Completo e abre nas Fichas.
- **Mestrar RPG:** Biblioteca nas Campanhas, sem sistema marcado (já era assim).
- **Só quero conhecer:** abre Terra de Oz. Ao voltar, a pergunta continua lá, com "Voltar ao exemplo".
- **Escolher outro caminho:** antes do primeiro universo, um botão volta à pergunta.
- **Ajustes › Menu e ajuda:** a linha "O que você faz no Papirus" (Escrevo histórias, Crio mundos, Mestro RPG, Um pouco de tudo), mais uma Novidade e um passo no passeio da Biblioteca.
- **Os botões da apresentação já respondem:** "Começar a escrever" vira `escrever` e "Começar a mestrar" vira `mesa`, para ninguém ouvir a mesma pergunta duas vezes. Quem já respondeu fica com a resposta.

**Decisões desta fase e como desfazer:**
- *O perfil não muda nada sozinho depois do primeiro universo* (seção 4), com uma exceção: com "Crio mundos", todo universo novo de escrita nasce no Completo e abre nas Fichas. Desfazer: em `newWritingLevel` e no `create()` da `LibraryScreen`, passar a valer só no primeiro universo (`firstTime`).
- *"Começar a escrever" responde por quem clica.* Por isso quem chega pela apresentação para criar um mundo entra como escritor; o "Escolher outro caminho" fica à vista até o primeiro universo. Desfazer: tirar o `?escrever` do botão em `landing/Landing.tsx`.

**O que não foi testado:** ninguém de fora viu a pergunta. Não medimos se mais gente chega ao primeiro universo (seção 7). Os textos das quatro opções são palpite, e o teste da árvore ainda espera respostas.

---

## 14. Fase 2 feita: o Menu com a cara dos modos e um nome só (10/12/2026)

**O que entrou:**
- **O Menu do celular tem os grupos dos modos** (`modeMenuGroups` em `WorkspaceShell.tsx`):
  - Escrita: Início, Escrever, História e Publicar;
  - Mundo: Fichas, Ligações, Mapas, Linha do tempo e Wiki;
  - Mesa: Preparar, Personagens, Codex e Regras (`openMesaPart`);
  - Organizar: Para arrumar, Completar, Nomes e Trazer;
  - Ferramentas, no fim.

  Os grupos são montados das mesmas listas da barra (`modeViews`), então não se desencontram. Os grupos dos modos ficam em duas colunas, só com o nome, e as Ferramentas mantêm a frase de cada uma. Escolher "Fichas" no Menu abre as Fichas mesmo quando o mundo tem mapa: a barra ainda troca pelo Atlas, como antes.
- **A Linha do tempo mora no Mundo (D3).** Com os modos, num universo de escrita, a História mostra só Pistas e mistérios e Quem sabe o quê, mais um botão "Linha do tempo" e, por algumas semanas, a dica de que ela mudou (`MovedHint` `linha-do-tempo`). Abrir a Linha do tempo de qualquer lugar leva ao modo Mundo (`modeOf`). O Guia e os passeios voltaram a dizer "Fichas, Ligações, Linha do tempo e Mapas": saíram as trocas de `novaWords`.
- **Um nome só:**
  - "Para arrumar" é o item do Menu, dos Ajustes e da busca;
  - "História" ficou no lugar de "Trama" (Ajustes, passeio, avisos e busca; a pista apagada diz "Pista apagada");
  - "Versões guardadas" ficou no lugar de "Cópias guardadas" nos Ajustes ("Abrir como cópia" ficou, porque abre mesmo uma cópia);
  - o setor "Escrita" da Biblioteca virou "Histórias" (D4), com a dica `setor-historias`;
  - a dica do botão do celular diz "Menu".

**Decisões desta fase e como desfazer:**
- *Na campanha e sem os modos, a Linha do tempo continua dentro da História:* lá a História já mora no Mundo, e o menu sem modos sai na fase 5. Desfazer o D3 inteiro: em `AreaModes.tsx`, usar sempre `NOVA_PARTS.trama` e tirar o botão; em `modes.ts`, voltar o `modeOf('timeline')`.
- *Os grupos dos modos sem a frase de cada parte,* para o Menu não dobrar de tamanho. Desfazer: em `PhoneNav`, passar `hint` também quando o grupo não é o das Ferramentas.
- *A pista apagada diz "Pista apagada"*, e não "Trama apagada".

**O que não foi testado:** ninguém de fora viu o Menu novo, e o teste da árvore (anexo A) ainda espera respostas para comparar. As dicas "mudou de lugar" só aparecem para quem usava antes, e só as conferi pelo código.

---

## 15. Fases 3 e 4: a Mesa fica com as abas, e a busca chega nelas (10/12/2026)

**Medido antes de mexer:** a altura de cada aba da Mesa, no celular de 390 × 844, no exemplo de Oz.

| Aba | Altura |
|---|---|
| Preparar › Painel | 1.707 px (2 telas) |
| Preparar › Sessões | 2.815 px |
| Regras › Sistemas | 3.442 px (4 telas) |
| Regras › Dados e tabelas | 1.688 px |

**Decisão da fase 3:** **não empilhar.** Com Painel e Sessões numa página só, as Sessões começariam depois de 2 telas. Com Sistemas e Dados e tabelas juntos, as tabelas começariam depois de 4 telas, e são o que mais se usa durante o jogo. As duas abas de Preparar e de Regras já ficam à vista, no alto (não ficam escondidas num menu). Então o terceiro nível é um custo pequeno, e empilhar enterraria o que se procura. O que faltava era **chegar nelas sem adivinhar**, e isso foi para a busca. *Se o teste da árvore (pergunta 5) mostrar que ninguém acha "Dados e tabelas" dentro de "Regras", a próxima tentativa é o nome da parte, não empilhar.*

**Fase 4, o que entrou:** a busca (`commands.ts`) leva também às seis abas da Mesa (por exemplo, "Mesa › Regras › Dados e tabelas", achada por "tabelas", "encontros" ou "bestiário") e às categorias dos Ajustes ("Ajustes › Aparência", achada por "tema" ou "cor"). Essas entradas ficam no fim da lista, para não passar na frente de uma ação: "tema escuro" continua trocando o tema.

**O que a fase 4 achou e não precisou mudar:**
- **A busca já estava à vista no celular:** a lupa fica no alto de cada tela, ao lado do (?) (`ViewTop`). Eu tinha dito que ela só ficava no Menu; estava errado.
- **Tocar no modo aberto já volta ao começo do modo** (Fichas, no Mundo), como os apps fazem com as abas. Trocar isso para ir ao Início quebraria o costume, então ficou como está. O Início continua no grupo Escrita do Menu e, na campanha, sozinho no alto do Menu (fase 2).
- **A faixa do exemplo** já tem o × para fechar.

**Desfazer:** as entradas novas da busca saem tirando o último `out.push` de `commands()`.

**O que não foi testado:** se as palavras da busca são as que as pessoas usam de verdade (só o teste da árvore e o uso vão dizer).

---

## 16. Fase 5 feita: um menu só (10/12/2026)

**O que saiu:** a chave "Usar modos" (Ajustes › Menu e ajuda) e o menu que voltava com ela desligada: as áreas todas juntas no menu do lado, a barra de baixo fixa (Escrever, Fichas, História e Mesa ou Publicar) e o Menu do celular com os grupos de antes ("Mundo e Trama", "Mesa de RPG"…). Agora há **um menu só, o dos modos**, igual no computador e no celular. Nenhuma tela saiu: toda área continua no Menu e na busca.

**Para quem tinha desligado os modos:** o valor guardado (`prefs.modos`) é limpo ao ler as preferências, sem quebrar, e o app abre com os modos. A Novidade "Um menu só" conta o que mudou e onde deixar o menu mais curto (esconder áreas em Ajustes › Menu e ajuda). O passeio dos modos trocou o passo "Prefere o menu de antes?" por "Menu mais curto", e o Guia diz o mesmo.

**O que ficou:** a opção "No celular, as partes de cada área ficam embaixo" (Ajustes › Aparência). Com os modos, as partes do Mundo já são a barra de baixo, mas as da História (Pistas e mistérios, Quem sabe o quê) continuam no alto da tela, e a opção vale para elas. O teste dela passou a usar a História.

**Também acertado:** o passo do passeio dos modos ainda dizia que a Linha do tempo "aparece nos dois" (História e Mundo); desde a fase 2 ela mora no Mundo, com um botão na História.

**No código:** `WorkspaceShell` perdeu `modesOn`, `navFor`, `MORE_GROUPS`, `groupsOf` e `NOVA_PLACES`; `PhoneNav` recebe sempre a barra do modo e os grupos do Menu; `DEFAULT_SHORTCUTS` e `CAMPAIGN_SHORTCUTS` saíram; o `mode` do `useWorkspace()` nunca é null.

**Desfazer:** reverter o PR desta fase (é um só): a chave e o menu de antes voltam.

**O que não foi testado:** quantas pessoas usavam o menu de antes (o app não mede isso, de propósito). Quem usava vai ver o menu dos modos sem pedir; a Novidade avisa, mas não há como voltar sem reverter.

---

## 17. Fase 6: personas de novo e o fechamento (10/12/2026)

**As personas com o menu novo** (`scripts/personas`, celular de 390 px para a Lia e o Rafa, computador para a Duda):

| Persona | Na fase 0 / aud. 26 | Agora |
|---|---|---|
| **Lia** (escreve no celular) | 6 toques do zero à primeira frase; se perdia entre Trama, História e Linha do tempo | **3 toques** até escrever, pelo roteiro de hoje (a aud. 26 contou de outro jeito, do zero à primeira frase, e não dá para comparar um a um; o que este plano garante é que o "Começar a escrever" já responde a pergunta do perfil e não acrescenta toque). No Mundo, só as Fichas e o aviso "Mais partes aparecem com o uso (Ligações, Mapas, Linha do tempo)", com "Mostrar todas" |
| **Duda** (constrói mundos) | o importador não estava na primeira tela (D2 da aud. 26) | "Já tenho um mundo em outro app" leva ao Trazer; o .zip do Obsidian entra, e a faixa oferece as 5 ligações escritas nas fichas |
| **Rafa** (mestre) | a Mesa já vinha montada | igual, e agora "Mestrar RPG" e o "Começar a mestrar" levam direto à Mesa; a busca chega em Sessões e em Dados e tabelas |
| **Beto** (leitor) | o leitor limpo | igual (o menu não mexe no leitor) |

**O que as personas acharam nesta fase:**
- *Dois roteiros estavam velhos,* não o app: a Duda procurava a janela "Trazer de outro app" (virou página do Organizar antes deste plano) e a Lia procurava a História na barra, que o Simples esconde de propósito. Os roteiros foram acertados: a Lia agora vai ao Mundo, onde a Linha do tempo mora (D3).
- *Um defeito de verdade, pequeno:* no Mundo, o aviso das partes que esperam o uso esquecia a Linha do tempo (ela é do Mundo desde a fase 2). Agora entra, na ordem da barra, e o teste `primeira-vez` confere o texto. Na campanha, ela continua esperando dentro da História.

**Os toques (seção 12):** continuam no máximo 3 a partir do Início. O Início, estando no Mundo, na Mesa ou no Organizar, custa 2 no celular (Menu › Início), como na fase 0: a fase 4 decidiu não mexer (seção 15).

**O que o plano entregou, em uma linha por fase:**
1. Perfis na primeira vez, que escolhem só onde se começa (seção 13).
2. O Menu do celular com os mesmos grupos dos modos e um nome só para cada coisa (seção 14).
3. e 4. A Mesa mantém as abas (medido: empilhar enterraria as tabelas), e a busca chega nelas e nos Ajustes (seção 15).
5. Um menu só: saiu o menu sem os modos (seção 16).
6. Personas de novo, e o aviso da Linha do tempo acertado (esta seção).

**O que fica aberto:** o **teste da árvore** (anexo A) com 2 ou 3 pessoas que nunca viram o app, antes e depois. É o único jeito de saber se o menu ficou mais claro para quem chega: as personas sou eu fazendo de conta, e eu sei onde tudo fica. Se o teste mostrar hesitação, os primeiros candidatos são "Dados e tabelas" dentro de "Regras" (seção 15) e "Nomes" para juntar fichas (anexo A, tarefa 8).

---

## Anexo A — Teste da árvore (pronto para mandar)

**Para quem:** 2 ou 3 amigos que **nunca viram o Papirus**. Por mensagem, sem abrir o app. O dono não serve de resposta: já sabe onde tudo fica.

**Texto para mandar:**

```
Teste rápido (3 minutos, sem abrir app nenhum). Abaixo está o menu de um app de escrita e RPG de mesa. Para cada pergunta, me diga onde você tocaria primeiro. Se não souber, diga "não sei": não tem resposta errada, o teste é do menu, não de você.

ESCRITA: Início · Escrever (Estrutura, Página, Revisão) · História (Pistas e mistérios, Quem sabe o quê, Linha do tempo) · Publicar
MUNDO: Fichas · Ligações · Mapas · Linha do tempo
MESA: Preparar (Painel, Sessões) · Personagens · Codex · Regras (Sistemas, Dados e tabelas)
ORGANIZAR: Arrumar · Completar · Nomes · Trazer
MENU: Buscar em tudo · Ideias · Perguntar ao mundo · Oficina · Guia · Ajustes e dados

Onde você iria para…
1. baixar o livro em PDF?
2. ver quem é parente de quem?
3. ver o que aconteceu em cada ano da história?
4. saber o que cada personagem sabe sobre um segredo?
5. rolar uma tabela de encontros aleatórios?
6. fazer a ficha de jogo do personagem de um jogador?
7. trazer um mundo que você tinha no Obsidian?
8. juntar duas fichas que ficaram repetidas?
9. ver o que ainda falta no seu mundo?
10. fazer um backup?
```

**Respostas esperadas** (a árvore é a de hoje, com os nomes de hoje; serve de "antes"):

| # | Pergunta | Lugar certo | O que ela testa |
|---|---|---|---|
| 1 | PDF do livro | Publicar | — |
| 2 | Quem é parente de quem | Mundo › Ligações | — |
| 3 | O que aconteceu em cada ano | Linha do tempo (vale a do Mundo ou a da História) | D3: se a pessoa hesita entre as duas, é a prova de que duas portas confundem |
| 4 | O que cada um sabe | História › Quem sabe o quê | o nome é claro? |
| 5 | Tabela de encontros | Mesa › Regras › Dados e tabelas | o terceiro nível: acham dentro de "Regras"? |
| 6 | Ficha de jogo | Mesa › Personagens | confunde com Mundo › Fichas? |
| 7 | Trazer do Obsidian | Organizar › Trazer | "Trazer" fica dentro de "Organizar": faz sentido? |
| 8 | Juntar fichas repetidas | Organizar › Nomes | o nome "Nomes" diz "juntar"? |
| 9 | O que falta no mundo | Organizar › Arrumar | Arrumar × Organizar |
| 10 | Backup | Menu › Ajustes e dados | — |

**Como ler:** conta-se **acerto de primeira** (a pessoa aponta o lugar certo sem hesitar). Anotar também quando ela hesita entre dois lugares, porque é aí que o menu está confuso. Regra de bolso, **minha, sem estudo por trás**: 8 ou mais acertos em média é um menu legível; abaixo de 6, os nomes precisam mudar antes de qualquer outra coisa. Repetir com a árvore nova (nomes e grupos da fase 2) e comparar.

---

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
