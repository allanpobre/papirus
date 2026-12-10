# Papirus — guia rápido para o Claude

App (PWA) de escrita, mundo (worldbuilding) e RPG de mesa. React + TypeScript + Vite, dados locais (IndexedDB) com nuvem opcional (Supabase). Tudo em português do Brasil: código comentado, textos da interface e conversa.

## Regras do dono

- **Não mexer em README, changelog nem versão** (`package.json`), a não ser que peça.
- **Economizar tokens:** respostas curtas; rodar só os testes ligados à mudança (nada de bateria e2e inteira); poucas fotos de tela, em escala 1.
- Nunca pedir senha, token ou chave no chat.
- Linguagem simples na interface: nomes que o usuário entende ("Ligações", "Linha do tempo"), sem jargão técnico.
- Ser honesto no fim: dizer o que foi testado e o que **não** foi (ex.: formato real de exportações, duas pessoas ao vivo).
- **Decisões de produto:** decidir e contar no fim, dizendo como desfazer (tirar uma função, mudar o que o usuário vê, esconder algo). Nunca tirar algo calado.
- **Pode sem perguntar:** commit e push no ramo do PR; juntar (merge) um PR no main quando o CI (Testes) estiver verde e ele não depender de outro PR aberto.
- **Pronto é:** PR aberto, testes ligados à mudança passando, sem conflito com os outros PRs abertos, e a descrição dizendo o que não foi testado. Só dizer "pronto" assim.
- **Antes de abrir o PR:** rodar `/code-review` na mudança e corrigir o que for de verdade.
- **Modelo:** trabalho repetitivo (migrar testes, ajustes em série) cabe no Sonnet; produto, desenho e análise, no Opus. Sugerir a troca quando a tarefa mudar de tipo.
- **Agentes:** sessões em paralelo só para pacotes que não mexem nos mesmos arquivos; nunca para coisa pequena ou encadeada.

## Como trabalhar

1. Cada mudança num ramo novo a partir do main: `git fetch -q origin main && git checkout -q -B produto/<nome> origin/main`.
2. Fazer, testar, commitar e dar push (`git push -u origin produto/<nome>`).
3. Abrir o pedido (PR) para o main; o dono junta (merge). Mudança em PR ainda aberto vai para o mesmo ramo.
4. Descrição do PR em português: o que muda, para quem, e os testes que rodaram.
5. **Um pacote por vez:** abrir o PR e esperar ele entrar no main antes do próximo pacote (evita cadeias longas de PRs e conflitos). Se o dono pedir vários de uma vez, avisar o custo e propor a ordem.
6. Várias etapas que dependem uma da outra: cada ramo parte do anterior, todos os PRs para o main, e a descrição diz **"Juntar depois do #N"**. Antes de dar por pronto, conferir que nenhum par de PRs abertos conflita (`git merge-tree --write-tree origin/A origin/B`).

## Comandos

- `npx tsc -b` — tipos (rápido).
- `npm run check` — tipos, oxlint, vitest e build. Os ~15 avisos `only-export-components` são normais; procurar erros.
- `npx vitest run <arquivo>` — testes de unidade de um arquivo.
- O CI (`.github/workflows/testes.yml`) roda tudo (check + e2e em 4 partes) em cada PR e toda noite: a bateria inteira fica para ele, não para a sessão.
- Personas: `node scripts/personas/rodar.mjs [lia duda rafa beto]` (servidor de pé; fotos em `personas-saida/`). As personas estão em `docs/07-personas.md`.
- e2e só dos arquivos ligados: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test e2e/<arquivo>.spec.ts --trace off --reporter=line` (servidor em `localhost:5179`; reaproveita um que já esteja de pé: `npx vite --port 5179 --strictPort`).
- Universos de exemplo: `/app/?exemplo` (Terra de Oz, o principal: "O Mágico de Oz" inteiro, traduzido), `/app/?exemplo=alienista` (O Alienista, o segundo) e `/app/?exemplo=ostria` (fantasia dos testes, com segredos, mapa, datas e ligações de período — bom para testar o Mundo).

## Mapa do código (`src/`)

- `model/` — esquema (zod, `schema.ts`), rótulos (`labels.ts`), tipo do universo e nível do Mundo (`kind.ts`), operações do universo (`universe.ts`), exemplos (`sample*.ts`: `sampleOz.ts` + `ozTexto.ts` (livro 1) + `ozOutros.ts` (trechos dos livros 2 e 3 e de "A Rainha Zixi de Ix", do mesmo mundo sem ligar às histórias) + `sampleOzMap.ts` é o principal; `sample.ts` tem O Alienista e escolhe qual abrir).
- `logic/` — regras sem tela: menções, segredos, leitor sem spoiler (`reader.ts`), frases de ligação (`relations.ts`, com o "é" de papéis), campos derivados e o worldbuilding:
  - `tidy.ts` (o Organizar: a fila do Completar e os avisos do Para arrumar), `tidyNames.ts` (nomes do texto sem ficha e pares de nomes parecidos), `mergeEntities.ts` (juntar duas fichas), `worldGaps.ts` (o que falta no mundo), `worldSeed.ts` (Semente do mundo), `timeMachine.ts` (o mundo num ano), `domino.ts` (e se a ficha sumir), `regions.ts` (mapa político).
- `views/` — telas. Áreas: Início, Escrever, Publicar, Mundo (Fichas, Ligações, Mapas, Linha do tempo), História (Pistas e mistérios, Quem sabe o quê; era a Trama; com os modos, num universo de escrita, tem só um atalho para a Linha do tempo, que mora no Mundo), Mesa (RPG), Ajustes. `AreaModes.tsx` = topo do Mundo/História (com o botão Wiki; as partes de cada área em `NOVA_PARTS`). A **Nova cara** é a única: não existe mais a cara antiga nem `prefs.novaCara`.
  - Organizar (4º modo; ids internos `arrumar`, `completar`, `nomes` e `trazer`, porque `organizar` já é a Estrutura): `TidyView.tsx` (Para arrumar), `CompleteQueue.tsx` (Completar), `NamesView.tsx` (Nomes; a linha de cada nome é `write/CandidateRow.tsx`, a mesma da Revisão da cena) e `TrazerView.tsx` (Trazer: `ForeignImport` em página, com a lista das fichas em `WorldList.tsx`; `TrazerShortcut.tsx` é o atalho dos Ajustes).
  - Mundo: `WorldCard.tsx` (cartão no Início), `SeedDialog.tsx`, `TimeMachine.tsx` (na Linha do tempo), `DominoDialog.tsx` (na leitura da ficha), `GameRules.tsx` ("No jogo" de espécie/cultura), `ForeignImport.tsx`, `TogetherHere.tsx`, `WikiCard.tsx` (baixar; nas janelas, só o atalho) + `WikiView.tsx` (página Wiki: prévia ao vivo e Personalizar; o botão Wiki do Mundo leva para lá).
- `shell/` — moldura do app, lista de universos e setores (Histórias, Campanhas, Oficina, Comunidade; o id do primeiro continua `escrita`), navegação (`nav.ts`; os **modos** Escrita/Mundo/Mesa/Organizar em `modes.ts`, com o menu mostrando só as partes do modo aberto; o "Menu" do celular tem os mesmos grupos dos modos (`modeMenuGroups` em `WorkspaceShell.tsx`, com as partes da Mesa e as Ferramentas), e sem os modos os grupos de antes, `MORE_GROUPS`; sem os modos, a barra de baixo é `NOVA_PLACES` em `WorkspaceShell.tsx`; atalhos de teclado em `keys.ts`; a busca (a lupa do alto de cada tela e Ctrl+K) acha também as abas da Mesa e as categorias dos Ajustes, em `commands.ts`), tours (`pageTours.ts`). O **Guia** (`views/GuideView.tsx`) lista todas as áreas e partes e mostra o texto dos passeios de cada tela: tela nova ganha passeio e entra no Guia.
- `state/` — `useWorkspace()` (`universe`, `update`, `go`, `others`…) e preferências (`prefs.ts`).
- `persistence/` + `account/cloud.ts` — salvar local, versões e nuvem (duplas local/nuvem, conflitos).
- `export/` — livro, wiki do mundo (`wiki.ts`: site, .md e .json; personalizável em `settings.wiki`, com 4 estilos em `wikiLook`), downloads.
- `book/` — diagramação com Paged.js (`pagedDocument.ts`) e Folhear (`flip.ts` + `BookFlip.tsx`). O livro 3D fica em `views/BookView.tsx`.
- `import/` — trazer de outros apps (`foreignWorld.ts`: Obsidian/Markdown, Kanka, World Anvil, .zip via `fflate`).
- `rpg/` — sistemas, fichas de jogo, rolagens, combate; `worldBonuses.ts` leva os bônus da espécie/cultura para a ficha de jogo.
- `player/`, `share/` — celular do jogador, canal da mesa, compartilhar e presença ao vivo (`useLiveSync.ts`, com a ficha aberta).
- `landing/` — a apresentação (`/`): `Landing.tsx`, telinhas em `Demos.tsx`, Mundo e Livro em `WorldDemos.tsx`.
- `ui/` — peças comuns (`ViewTop`, `Modal`, capa gerada…). `styles/` — CSS por área (`views.css` é o maior; blocos novos vão no fim). Cores de cada área e tipo de ficha em `tokens.css` (`--area-*`, `--kind-*`, com versão escura).
- `e2e/` — Playwright; `areas.ts` tem `irPara(page, 'Publicar')` (vai pelo menu e troca de modo se precisar), `openPart(page, 'Ligações')`, `openGraph`, `abrirFiltros`, `fecharCriador`, `abaFicha` e `escolherLivro`; `mundos.spec.ts` cobre o cartão do mundo.

## Decisões de produto

- **O worldbuilding mora dentro de cada universo** (escrita ou campanha). Não existe universo nem setor "só de mundo" (existiu do #91 ao #100 e foi desfeito).
- **Simples ou Completo** (`settings.worldLevel`) vale para qualquer universo, em Ajustes › Universo; o padrão é Completo, menos o **primeiro universo de escrita de quem chega**, que nasce no Simples (com “Mostrar tudo” nos Primeiros passos). Simples só esconde (ficha e Trama), nunca apaga; "Mostrar tudo nesta ficha" abre o resto.
- **Quem é** (o que define alguém): cada mundo cria os seus itens em `settings.definers` ("Espécie", "Corpo", "Lua de nascimento"; vale para os tipos em `appliesTo`, como personagem, facção e reino). As opções são fichas do tipo do item; escolher é entrar na lista da opção marcada com `definer`, e a herança é o "o que todos têm" das listas. Exceção é campo próprio com `exception`. "No jogo" vale para as opções de qualquer item. Lógica em `logic/definers.ts`, telas em `views/WhoIs.tsx`.
- **Lendas e documentos** são um tipo de ficha (`documento`), não uma estrutura nova: assim herdam ligações, wiki, Codex e datas.
- **Universo alternativo (AU)** é outro universo, com `derivedFrom` (de quem, qual universo e um resumo de cada coisa que veio do original). Mudou o resumo, "Mudou no AU". Histórias e cenas do original são lore: só leitura. Quem pode criar fica em `settings.au.allowed` (SHA-256 do e-mail; no servidor é "ver"). Lógica em `logic/au.ts`; telas em `views/AUBanner.tsx` e `share/AUsOfMyWorld.tsx`. Sem script novo no servidor.
- **O livro não se personaliza no 3D nem no Folhear:** é sempre igual à diagramação.
- **Wiki:** o Personalizar mora na página Wiki; Ajustes e Publicar têm só o atalho “Personalizar e ver como fica”.
- **RPG sem nome de jogo comercial:** os modelos de sistema (`rpg/systems.ts`) se chamam pelo jeito de rolar e trazem só a estrutura (atributos, perícias, fórmulas, condições), nunca texto de regra nem nome de jogo ou cenário comercial (nos modelos, nas telas da Mesa, na apresentação e nos exemplos; citar um livro nas leituras da Oficina é outra coisa). Graus de treino são `skillGrades` (opcional).
- **Bônus de espécie** ficam na ficha de jogo como `bonuses` (sincronizados com o Mundo) e são somados onde o atributo é lido (`attributeOf`, rolagens, Codex). Editar mexe no valor base.
- **Livro no alto:** num universo com mais de um livro (história), `bookId` do `useWorkspace()` diz em qual se está (guardado no aparelho, por universo). As telas usam `bookScenes`/`bookOnly` (`model/universe.ts`) ou `useBookUniverse()`; a faixa fixa no alto é `BookBand` e as capas/coleções ficam em `ui/BookShelf.tsx` (`BookCovers`; “Agrupar em coleções” em `ui/CollectionsEditor.tsx`). **Coleções:** `universe.collections` (com `parentId`) e `story.collectionId` (uma casa só); escolher uma coleção vira a série guardada de `bookId` (ids separados por vírgula, em `model/universe.ts`: `collectionBookId`, `collectionOfBook`).
- **Wiki com link** é o link de leitura com `modo=wiki` (`share/WikiLinkPage.tsx`): sem script novo no servidor; a wiki tira os segredos sozinha.
- **Mundo em JSON** (`import/worldJson.ts`, formato `papirus-mundo`): fichas (com "Quem é", listas, idioma, festas, poderes, "No jogo"), ligações, linha do tempo, histórias e cenas (texto puro com _itálico_), pistas, fatos e quem sabe, bestiário e tabelas, com nomes no lugar dos ids (cena pelo título; repetido, "História › Cena"), na página **Trazer** do Organizar (`views/TrazerView.tsx` + `ForeignImport.tsx`; o cartão do mundo e Ajustes levam para lá; com um modelo para baixar, `worldJsonModel`). Antes de trazer, a prévia lista as fichas por tipo (`WorldReport.items`: nova, só com o nome, completa; as iguais só contam; "parece com…" vem de `logic/similarNames.ts`) com uma caixa em cada: `applyWorldJson(u, plan, { createMissing, skip })` deixa de fora os nomes de `skip` (e o que os cita cai, contado em `lost`). Trazer nunca repete nem troca texto escrito (só completa o que falta). Nome citado sem ficha: a prévia oferece criar só com o nome (marcado por padrão; o tipo vem de onde ele aparece, em `missingNames`) e, desmarcado, diz quanto fica de fora. O texto pode vir colado ("Colar o JSON") e `parseWorldText` aceita cerca de código, texto em volta e vírgula sobrando (cortado ou com erro, diz o quê). Campo novo do mundo que valha levar: pôr no exportar e no ler.
- **Perfis** (plano 08, fase 1): quem chega sem universo seu vê "O que você quer fazer no Papirus?" no lugar do formulário (`shell/ProfileQuestion.tsx`): Escrever uma história, Criar um mundo, Mestrar RPG, Só quero conhecer, e "Pular". A resposta é `prefs.perfil` (`logic/perfil.ts`) e escolhe **só onde se começa**: nunca reordena nem esconde o menu (menus que mudam sozinhos atrapalham). "Crio mundos" faz os universos novos nascerem no Completo, nas Fichas; os outros seguem a regra de antes. Os botões da apresentação já respondem (`?escrever`, `?mestrar`); troca-se em Ajustes › Menu e ajuda. No e2e, o ajudante pula a pergunta (`perfil: 'nenhum'`); só `perfis.spec.ts` a vê.
- **Comunidade** é um setor do início do app (`SocialDialog` com `inline`; o "Sua conta" continua janela). Seguir (sem ser amigo), Continuar lendo (lugar no servidor), "Seus livros" (só números, nunca quem), bloquear, denunciar e pedir AU pelo perfil. Servidor em `supabase/comunidade.sql` (depois de contas, compartilhar e social); sem o script, as partes novas só não aparecem. Lógica em `social/community.ts`, telas em `social/CommunityParts.tsx` e `share/AURequests.tsx`.

- **Organizar** (4º modo, `arrumar` + `completar` + `trazer`): as partes chatas de cuidar do mundo, sem ser obrigatório. *Para arrumar* é uma página de avisos em grupos (só com o nome, rascunho, pronta sem resumo, `worldGaps`, ideias paradas), cada um com "Revisar" e um olho para esconder; *Completar* leva as fichas em Rascunho **uma por vez**, em modo foco (só com o nome primeiro, depois sem resumo; em cada grau, as mais citadas em cenas e ligações): nome e frase no alto, “O que já se sabe” em 3 linhas com “Ver tudo”, “Mais detalhes” fechado (tipo, onde fica, quem é), barra fixa embaixo com Pular e Pronta (“Quase pronta” e “Está bom assim” no “Mais”), contador por etapa (“Só com o nome: 3 de 23”, com `Slot`/`runOf` em `CompleteQueue.tsx`) e “Filtrar” (tipo; “Só as que aparecem nas cenas”, com `QueueItem.scenes`). A fila é uma foto de quando se abre (nada some no meio), a pulada vai para o fim e fica guardada no aparelho (`completar:<universo>`), "Está bom assim" tira a ficha da fila sem mudar o "Quão pronta" (`settings.tidyDismissed`, chaves `ficha:<id>`, `grupo:<chave>` e `par:<idA>|<idB>`), e o Desfazer volta o último passo. Fica escondido no nível Simples (`SIMPLE_HIDDEN`; a página Trazer aberta pelo cartão do mundo aparece mesmo assim), **a não ser que o universo tenha 5 ou mais fichas só com o nome** (`MANY_BARE`, `bareCount`/`organizeShown` em `logic/tidy.ts`; `WorkspaceShell` passa `{ organize }` ao `hiddenViewsFor`), e aparece na campanha. Trazer um mundo (JSON) com o Organizar à mão leva ao *Para arrumar*, que mostra o cartão **“Chegou do arquivo”** (resumo guardado no aparelho por universo, `ARRIVAL_KEY`; “Entendi” tira) e o **“Próximo passo”** em destaque (o primeiro aviso, com “Começar”), com os outros avisos em linhas curtas. *Nomes* mostra o que as cenas citam e não tem ficha (criar a ficha, “é outro nome de…”, ignorar, deixar em aberto; palavras que o livro também escreve com minúscula, como “Então”, ficam escondidas, com “Mostrar mesmo assim”) e as fichas do mesmo tipo com nomes quase iguais (“São diferentes” dispensa o par; “Juntar…” junta as duas: `logic/mergeEntities.ts` troca o id da que sai pelo da que fica em todo o universo, de propósito geral — campo novo com id de ficha entra sozinho —, nada escrito se perde, a que sai vai para a Lixeira e, se sobrar qualquer referência a ela, a junção não acontece; tela em `views/MergeDialog.tsx`). Tudo com Desfazer. Sem nota de "saúde do mundo" e **sem IA no Organizar**, de propósito (princípios 1 e 5 de `docs/01`). *Trazer* é o importador numa página inteira. O plano do Organizar (`docs/04`) está completo; sobra só o que ficou na fila.

## Cuidados

- **O que se grava é `storedFile`** (`model/stored.ts`, formato 3): sem o texto puro da cena (`scene.text` só existe na memória; `migrate` tira do documento ao abrir) e sem as versões "Guardada sozinha", que moram no aparelho (`repo.keepAutoVersion`/`autoVersionsOf`) e vão no backup. Gravar ou enviar um universo: sempre por `storedFile`/`repo.toFile`, nunca o objeto da memória.
- Segredos (`canon: 'secreto'`, trechos `[segredo]`) nunca saem em wiki, leitor ou compartilhar (`share/readerCopy.ts`).
- Campo novo no esquema: opcional, para não quebrar universos antigos; enums com `.catch(undefined)`, para um valor desconhecido (de outra versão) não derrubar o universo.
- **Mudou de lugar ou de nome** (botão, aba, seção): entrada em `novidades/moved.ts` (`since` = id da Novidade da mudança, `until` ≈ 6–8 semanas) e `<MovedHint id>` no lugar antigo, levando ao novo. Só quem já usava antes vê; apagar as vencidas.
- **Ao tirar algo que fica guardado** (setor, passeio, área do menu, tipo): limpar o valor antigo ao ler as preferências (`prefs.ts`) e não quebrar se ele aparecer. Já aconteceu: o setor "Mundos" guardado derrubava o app.
- `<input type="file">`: copiar `Array.from(files)` antes de limpar `value` (limpar esvazia a lista).
- Celular é prioridade: conferir em 360–390 px de largura. A faixa de partes do Mundo é apertada (no celular "Linha do tempo" vira "Tempo").
- No e2e, a ficha pode abrir em "Editar": clicar em "Ler" antes de procurar botões da leitura.
- Link `#x` dentro de iframe com `srcdoc` vai para o endereço do app: tratar o clique no próprio documento (como na wiki).

## Estado e fila

`docs/04-estado-e-proximos-passos.md`: o que está pronto, o que não foi testado de verdade e as ideias que ficaram na fila.
