# Estado e próximos passos

Retrato do Papirus na versão 1.6.0 (atualizado em 5 de dezembro de 2026). Serve para retomar o trabalho depois de uma pausa, sozinho ou com qualquer assistente. As regras do dia a dia estão no [CLAUDE.md](../CLAUDE.md).

## A Nova cara (desde 30/11/2026, para todos)

A navegação é uma só. A barra de baixo no celular é fixa (**Escrever, Mundo, História, Mesa ou Publicar, Menu**) e o resto mora no **Menu**, com uma frase em cada item. A **Trama virou História** e a **Linha do tempo** mora nela (com Pistas e mistérios e Quem sabe o quê); o **Mundo** tem Fichas, Ligações e Mapas, e abre no Atlas no celular quando há mapas. Cada mundo tem o seu **clima** (cores no app inteiro). As Fichas são cartas com rosto e os filtros ficam atrás de um botão; a ficha do personagem é uma tela com **abas** (Visão, Ligações, Poderes, Trajetória, Referências); o personagem novo abre num **criador em cartas**; as Ligações abrem num **mural da ficha** (o grafo completo está a um toque); os poderes são uma **constelação**. Uma faixa fixa no alto diz em qual **livro** se está (“Trocar livro”). A cara antiga foi apagada do código; as preferências antigas (`novaCara`, atalhos da barra) são ignoradas ao ler.

Também desde então: **atalhos de teclado** (`?` mostra todos; Alt+1…9 áreas; `[` `]` partes; J/K lista; E ler/editar), **tamanho da letra do app** (Ajustes › Aparência), nada só por cor, opção de **abas embaixo no celular**, **coleções de livros** (“Tales of Papilio” com “Tales of Malkai” dentro; cada livro numa coleção só; escolher “Todos de…” filtra as telas) e, na Mesa, o **Codex dentro do modo sessão**.

**Cores (03/12/2026): Vinho e ouro** é o padrão (`tokens.css`, fim do arquivo): no claro, papel creme e a **moldura** (menu, barra de baixo, faixa do livro, aviso do exemplo) em vinho, com o item aberto em amarelo (`shell.css`, fim: a moldura troca as variáveis por dentro); no escuro, tudo vinho. Tipos de ficha e áreas em **tinta antiga**. Três temas em Ajustes › Aparência (`prefs.accent`): `vinho` (sem `data-accent`), `floresta` (a cara verde de antes, intacta) e `noite`. As nove cores antigas são convertidas ao ler (`cleanAccent`). Backup do app de antes no ramo `backup/antes-do-vinho`. Contraste conferido em `src/styles/tokens.test.ts`.

**Modos (dez/2026):** Escrita / Mundo / Mesa (`shell/modes.ts`). O menu mostra só as partes do modo aberto: no computador, os modos no alto do menu do lado; no celular, os modos numa linha no alto (com o livro, `.phone-top`) e a barra de baixo com as partes do modo. A Mesa põe as quatro abas no menu por um portal (`modeSlot` do `useWorkspace()`); fora da Mesa, as partes levam de volta a ela (`openMesaPart`). O modo segue a tela (`modeOf`): Início, ferramentas e Ajustes ficam no modo de antes; a Linha do tempo é da História e do Mundo. O último modo fica guardado por universo (`modo:<id>`). Desligar: Ajustes › Menu e ajuda › "Usar modos" (`prefs.modos = false`, o menu de antes). Nos testes, `irPara(page, nome)` (`e2e/areas.ts`) troca de modo quando a área é de outro.

**Cara de livro (dez/2026):** só CSS, num bloco no fim de `styles/views.css` ("Cara de livro"): o Início como folha de rosto (centro, florão ❦, a capa gerada some e a de verdade fica emoldurada), a fita marcadora em "onde você parou" (`.home-next::before`), as fichas em cartas como retratos em arco (três por linha no celular, sem o resumo), o "+" das fichas como lacre de cera e os botões principais com um fio por dentro. Desfazer: apagar o bloco. Não testado num celular de verdade nem nos temas Floresta e Noite (só no Vinho e ouro, claro e escuro).

**Faxina (dez/2026), primeira passada:** Fichas sem a grade no alto (`QuickKinds` e `AlsoCreate` em `views/CreateToday.tsx`, dentro da `NewEntityDialog`; no computador, o botão "Mais jeitos de criar"; nos testes, `abrirCriar(page)`); a régua da história atrás do olho (`useRulerEye` em `ui/StoryPointBar.tsx`, na ficha e no mural; guardado em `regua`; nos testes, `abrirRegua(page)`); Pistas no celular como lista do estado escolhido (grupo "Estado das tramas"); a Máquina do tempo sem o parágrafo. **Segunda passada (dez/2026), feita:** "Nova trama" e "Novo evento" atrás de um "+" no celular (a lista vem primeiro; `SeedsView.tsx`, `TimelineView.tsx`); o Menu do celular sem a frase nos itens que já estão na barra de baixo (`WorkspaceShell.tsx`, `TOOL_HINTS`); e o **mapa grande no celular**: em Mapas, "Ampliar" abre a tela cheia já aproximada, "Lugares (N)" abre a gaveta com os nomes (tocar leva o mapa até o lugar) e "Reduzir" volta (`AtlasView.tsx`: `toggleBig`, `focusPin`; `.atlas.is-big` e `.places-sheet` no fim de `views.css`). O padrão continua o mapa inteiro com a lista de baixo.

**Quantas coisas dá para tocar por tela (celular de 390 x 844, sem rolar; meta: até uns 12 controles).** Medido com `node scripts/contar-toques.mjs` (servidor de pé; `--detalhes` lista os nomes) no exemplo de Oz. A **moldura** (alto com os modos e o livro, faixa do exemplo, barra de baixo) são 13 em toda tela e não entram. **Conteúdo** são cartas, marcadores e itens de lista (conta aparte, regra aproximada).

| Tela | Controles | Conteúdo |
| --- | ---: | ---: |
| Início | 5 | 6 |
| Escrever | 10 | 4 |
| Publicar | 8 | 0 |
| Fichas | 7 | 6 |
| Ligações | 18 (6 são os itens do mural) | 0 |
| Mapas | 11 | 21 |
| Linha do tempo | 16 (3 são as faixas) | 2 |
| Pistas e mistérios | 13 | 2 |
| Quem sabe o quê | 12 | 5 |
| Mesa | 7 | 4 |

Lendo com cuidado, **só Linha do tempo, Pistas e Ligações ficam um ou dois acima da meta**, e nenhuma passa de 13 controles de verdade. Os repetidos em toda tela são "Buscar em tudo" e "Como usar" (2 por tela), e as três telas da História repetem as 3 partes no alto. **Não mexi em nada por causa da contagem** (a meta está quase cumprida e tirar busca ou ajuda seria decisão de produto). Candidatos, se quiser baixar mais: juntar "Buscar em tudo" e "Como usar" num só botão "⋯" no alto da tela; na Linha do tempo, esconder "Ano antes / Ir para o ano / Ano depois" atrás de "Filtros"; em Pistas, juntar os quatro estados (Aberta, Parcial, Resolvida, Abandonada) num seletor só. Rodar o script de novo depois de mexer numa tela.

**Campanha, Oficina e salvar (dez/2026):** numa **campanha** (sem Escrever e Publicar) os modos são só Mundo | Mesa, a História mora no Mundo no lugar do atalho "Linha do tempo" (`shell/modes.ts`: `modeOf(view, before, writing)`, `modeViews`, `markedView`, `hasWriting`), e no alto do celular o botão "Sair deste universo" leva a "Seus universos" (#339). A **Oficina** ganhou arquétipos (`oficina/arquetipos.ts`: Herói e quem o guia, Quem complica, Formatos de enredo, Motivação e falha), uma prática por lição e 18 trilhas; "Um arquétipo" é uma opção da pergunta inicial (`sectionsFor(forTable)` em `look.ts`) (#340). **Salvar:** ao fechar a página no meio de uma gravação, o `useUniverse` guarda a cópia de emergência do que ainda não terminou de gravar (#341), e a gravação e a cópia levam a **marca da última mudança** (`changeAt`, só cresce): a mais nova vence, mesmo quando a mudança (nome, ajustes) não mexe na data do universo; sem marca, vale a data, como antes (`rescueIsNewer` em `persistence/repository.ts`) (#345).

**Dois aparelhos, cores e "O que mudou" (dez/2026, a partir da foto do celular do dono):** 1) **Sem falso conflito (#347):** abrir uma cena não grava mais nada (`SceneEditor`: `onUpdate` só com `transaction.docChanged`; `setEditable(editable, false)`), então entrar e sair não cria "outro aparelho". Ao juntar duas versões (`mergeUniverse` em `share/merge.ts`) o app vai **campo a campo** (`mergeFields`): título mudado de um lado e texto do outro juntam sem perguntar; só o **mesmo campo de texto mudado dos dois lados** vira versão guardada da cena (ou cópia "(versão de …)" nos outros tipos). O histórico das duas pontas é unido por id (`mergeHistory`). `resolveConflict` em `account/cloud.ts` devolve `{copies, versions}` para a mensagem dizer o que aconteceu. 2) **Cores (#348):** cada modo (`--modo-escrita/mundo/mesa`) e cada parte do Mundo e da Mesa (`.rail-item[data-tour]`, `[data-parte]` em `styles/shell.css`) tem cor própria, só na letra e no ícone; `e2e/cores-por-parte.spec.ts` mede o contraste nos 6 temas (mínimo 4,5:1). 3) **"O que mudou" (#349), tipo GitHub:** em Ajustes › Lixeira e histórico, cada mudança diz quem, de que aparelho (`logic/device.ts`: celular, tablet, computador; guardado em `via` na entrada do histórico) e quando, e ao tocar mostra as palavras que entraram (sublinhadas) e saíram (riscadas) na cena, ou o antes e o depois de cada campo (`logic/changes.ts`, `views/WhatChanged.tsx`), com "Voltar a como estava". Quando outro aparelho ou pessoa muda algo com o universo aberto, `useLiveSync` mostra "Do seu celular: …" com o botão "Ver o que mudou" (`showChanges` do `useWorkspace()`; também no Ctrl K). 4) **Cópias de conflitos (#350):** as cópias "(versão de …)" que conflitos antigos deixaram ganham o cartão "Cópias de conflitos" no mesmo lugar (`logic/copies.ts`, `views/CopiesCard.tsx`): mostra o que difere da original (a mesma comparação do "O que mudou"), e deixa apagar (vai para a Lixeira), guardar o texto como versão da cena, ficar com a cópia (original sumiu) ou apagar de uma vez as iguais; um aviso por universo em cada abertura do app leva até lá. Para desfazer o aviso: tirar o `useEffect` das cópias em `WorkspaceShell.tsx`; para esconder o cartão: tirar `<CopiesCard />` de `SettingsView.tsx`.

**Entrar e criar conta (dez/2026, #352–#354):** 1) **Cara nova (#352):** a janela de entrar (`account/AccountDialog.tsx`, bloco "entrar e criar conta" no fim de `styles/shell.css`) tem lacre, título em letra de livro e campos grandes; no celular é tela cheia. Criar conta é um passo só (e-mail, senha e o nome, se quiser; o @ sai do e-mail e o perfil nasce do `user_metadata`). "Esqueci a senha" logo abaixo da senha; "Mandar o e-mail de novo" na tela de confirmar; a janela diz quantos universos vão junto. `?entrar` e `?criar` abrem a janela (a apresentação tem "Entrar"); convite discreto no Início (`prefs.contaConvite`). 2) **Código do e-mail (#353):** depois de pedir o e-mail (entrar sem senha, esqueci a senha, confirmar a conta), o campo "Código do e-mail" (`CodeBox`) entra com `verifyOtp` (`verifyCode` em `auth.ts`), sem abrir o link: é o jeito certo no iPhone, onde o link cai no Safari. **Só funciona depois que o dono colar os modelos de `supabase/emails.md`** (com `{{ .Token }}`) no Supabase. 3) **Google (#354):** "Continuar com o Google" aparece só se o Supabase disser que o Google está ligado (`googleEnabled`, `/auth/v1/settings`); o perfil nasce com o nome do Google e o @ do e-mail (`draftFromMetadata`). **Depende do dono:** `supabase/google.md`. Novidade do Google fica para quando ele for ligado.

**Texto da cena nova que ia para o título (dez/2026):** ao criar uma cena com "Nova cena depois desta", um laço de até ~2 s devolvia o foco ao título se o editor o pegasse sozinho, mas não distinguia isso de a pessoa tocar no texto: quem tocava no texto logo de cara tinha o resto do que digitava jogado no título. Agora o laço para no primeiro toque ou tecla (`newSceneAfter` em `views/write/WriteView.tsx`); o e2e "cena nova: tocar no texto logo de cara…" (`escrita.spec.ts`) falhava 3 de 3 sem a correção.

**Publicar mais curto (dez/2026):** no celular, a primeira tela era só capa (a estante e a mesma capa grande de novo) e as ações repetiam (Diagramar e Baixar eram botão e passo). Agora: estante em tira de capinhas com o nome (só com mais de um livro), a capa pequena ao lado do título, "Baixar o livro" como botão principal (com Ler, Folhear e o "⋯") e "Antes de publicar" com quatro linhas tocáveis (texto, revisar, leitores, diagramar; ✓ pronto, ! vale olhar). "Importar um texto" foi para o "⋯" do livro (e fica à vista com a estante vazia). Tudo em `views/BookView.tsx`; CSS no bloco "Livro: o caminho" de `views.css`.

**A nuvem dizia "Sincronizado" sem ter enviado (dez/2026):** a nuvem e o outro aparelho decidem o que enviar pela data do universo (`updatedAt`), mas só as mudanças em cena e ficha (`patch`/`remove` em `model/universe.ts`) mexiam nela. O nome, a descrição, os ajustes, as coleções, quase toda a Mesa (combate, sessões, escudo), as Ideias e as listas ficavam só no aparelho, e a conta dizia "Sincronizado". Agora toda mudança mexe na data, num lugar só (`update` em `persistence/useUniverse.ts`, com `laterThan`): a data nova nunca empata nem volta, mesmo com o relógio atrasado ou ao desfazer (que traz a data de antes); só fica a data que já vem mais nova (a junção com outro aparelho). A arrumação que o app faz sozinho ao abrir (a meta do dia, a lixeira velha) usa `{ keepDate: true }`, para dois aparelhos abertos no mesmo dia não parecerem em conflito. Novidade "Tudo vai para a nuvem". O e2e `nuvem-tudo-sobe.spec.ts` falhava sem a correção. **Limite:** o que já tinha ficado preso num aparelho só sobe na próxima mudança daquele universo, naquele aparelho.

**Referências com cara de mural (dez/2026):** o mural da ficha (aba Referências) está em colunas, como num Pinterest: a imagem inteira, o texto embaixo, o trecho em cartão. Um endereço de imagem ou de vídeo do YouTube vira figura na faixa, no mural e na referência aberta (`logic/refPreview.ts`; a figura vem direto do site, sem mandar de onde veio, e se não carregar fica o cartão do link). A janela da referência é uma só para a faixa e o mural (`RefDialog` em `views/ReferencesView.tsx`). CSS no bloco "Referências com cara de mural" de `views.css`. Ficou para depois (o dono não escolheu agora): o quadrado vazio no alto de toda ficha, editar nome e texto na janela, e um mural do universo inteiro.

**Fichas no computador (dez/2026):** sem ficha aberta, a galeria ocupa a tela e "O mundo até aqui" fica numa coluna estreita à direita; com a ficha aberta, a lista estreita mostra três retratos por linha, sem o resumo (CSS no fim de `views.css`, só a partir de 861 px). O resumo da carta não passa mais da largura dela (antes, centrado, uma frase longa abria rolagem de lado). Em Editar a faixa de referências saiu: o "Referências" embaixo já mostra e edita tudo (ela fica em Ler, na aba Visão, e no nascimento da ficha).

**Capa das músicas e nada em dobro nas Referências (dez/2026):** um link do Spotify, do SoundCloud ou do Vimeo mostra a capa e o nome: o app pergunta ao site (oEmbed; esses três deixam o navegador perguntar) e guarda a resposta neste aparelho (`views/useRefMeta.ts`, chave `papirus:capas-de-links`, até 300), nunca no universo. Sem resposta, fica o cartão do link. O Pinterest não deixa o navegador ler a resposta, então link de página do Pinterest continua sem figura. A faixa do alto da ficha aparece só na aba Visão; a aba Referências tem só o mural, com o seu "Nova referência" (`RefQuickAdd`). Não testado: as respostas de verdade do Spotify, do SoundCloud e do Vimeo (no e2e o teste responde no lugar do site; conferido com `curl` que os três dão ao navegador a permissão de ler).

**Comunidade para quem chega (dez/2026):** o dono escolheu três coisas. 1) **Quem chega:** sem conta, a Comunidade mostra um convite, os livros abertos para ler e "Quem escreve aqui" (`Discover` em `social/CommunityParts.tsx`; `openBooks` aceita `me` nulo e lê só o que o servidor já deixa ler sem conta: a estante pública e o perfil de quem tem livro nela). Com conta, a Atividade vazia, o Lendo vazio e o Pessoas sem amigos mostram o mesmo. 2) **Perfil de verdade:** a aba Perfil é o `PersonView` do próprio perfil, com "Editar perfil" no lugar do "Você"; o formulário só aparece ao editar. 3) **Nomes:** "Novidades" da Comunidade virou "Atividade" (e na janela "Sua conta"); "Seus livros" virou "Seus leitores"; os textos que falavam de "Pôr na estante" e da "página Livro" agora dizem Publicar › "Quem vê no seu perfil". CSS no fim de `styles/book.css`.

**Próximos pacotes da cara nova (combinados com o dono, um de cada vez):** o "O que vamos criar hoje?" saindo do alto das Fichas para o botão redondo ficou para a faxina; 3) **cara de livro** (Início como folha de rosto, fichas como retratos emoldurados três por linha, fita marcadora, botões com moldura, o "+" como lacre de cera); 4) **faxina tela por tela** (formulários atrás do botão de criar, conteúdo primeiro, a barra "Ver como o leitor" vira um olho no alto, explicações no (?), Pistas em lista no celular, mapa grande com os lugares numa gaveta, no máximo ~12 coisas para tocar por tela; tudo isso foi feito, ver a segunda passada acima).

## Onde o app está

| Parte | Estado |
| --- | --- |
| **Escrever** (Mapa, Página, Revisão) | Completo. Procurar e trocar, metas, treino e leitores beta. |
| **Mundo** (Fichas, Ligações, Mapas; a Linha do tempo está na História) | Completo. Simples/Completo, Semente, Máquina do tempo, mapa político, lendas, efeito dominó, “No jogo”, trazer de outros apps. Nas Ligações, as fichas são afastadas até nenhum nome encostar em outro (o desenho pode ficar maior que a tela; “Enquadrar” mostra tudo). |
| **Fichas: a história do personagem** | Rework de novembro. A ficha é uma página de **blocos** editada no lugar (sem Ler/Editar; o formulário inteiro fica em “⋯ › Editar tudo de uma vez”). A **régua da história** (“Até onde na história”) mostra a ficha como está numa cena, com “Ver como o leitor”. **Fases** (o personagem muda: nome, resumo, campos, retrato, com o porquê) e comparar fases. **Revelações**: o leitor descobre o Quem é, uma ligação, um trecho ou a ficha inteira numa cena, com máscara até lá e aviso de jogo limpo. **Aparece em** com o nome em destaque, papel na cena e tira de presença. **Referências** (só do autor). **Poderes e magia**: árvore por sistema (modelos prontos), aprende numa cena, de nascença pela espécie, acende pela régua e avisa o que não fecha. **Sugestões do texto** (só regras): apelido pelo primeiro nome e “Fulano, uma X” na margem; “Muda ou revela” na seleção. |
| **Universos alternativos (AU)** | Criar a partir de um mundo autorizado, lore só leitura, novidades do original e canonizar (fichas, ligações, datas, fatos e histórias inteiras, com as cenas). |
| **Wiki do mundo** | Completa. Site num arquivo, .md e .json, quatro estilos, página com prévia. Também por link: o link de leitura tem o jeito “Wiki do mundo”, que abre a wiki sem conta e sem segredos (botão “Pegar o link da wiki” na página Wiki). |
| **Vários livros no universo** | A faixa **Livro atual** no alto (só com mais de um livro) diz em qual se está, com “Trocar livro” (capas, e “Agrupar em coleções”). Início, Escrever, História, Mundo e Publicar mostram só ele; “Todos os livros” mostra tudo. Uma **coleção** junta livros (uma pode estar dentro de outra) e “Todos de…” mostra os da coleção. No computador, as capas ficam no Início; no celular, atrás do “Trocar livro”. A escolha fica no aparelho, por universo. Ainda **não** existe a escolha de dois ou três livros soltos (só por coleção). |
| **História** (era a Trama) | Pistas e mistérios, quem sabe o quê e a Linha do tempo. |
| **Publicar** | Livro em cinco passos, diagramação com Paged.js, livro 3D, Folhear, PDF, EPUB, Word e capa para gráfica. |
| **Mesa** | Escudo do mestre, combate com fila, cartão do jogador, Codex ao vivo, bestiário e diário. |
| **Oficina** | Trilhas, biblioteca, gerador de ideias e caderno. |
| **Conta e nuvem** | Opcional (Supabase). Cópias no aparelho e na nuvem, conflitos, amigos, estante e placar. |
| **Comunidade** | Setor no início do app: livros abertos e quem escreve aqui (também sem conta), Atividade, Lendo (continuar de qualquer aparelho, capítulos novos), Pessoas (seguir, bloquear), Seus leitores (até onde leram, só números), Perfil (como os outros veem, com Editar), denunciar comentário e pedir AU pelo perfil. Precisa de `supabase/comunidade.sql`. Testado só com o servidor de mentira. |
| **Exemplos** | O principal é a Terra de Oz: "O Mágico de Oz" (Baum, 1900) inteiro, traduzido para o Papirus, com os quatro países no mapa político, "Quem é" (Povo e Feito de, com exceção), segredos, linha do tempo e uma Mesa d20. Também traz trechos dos livros 2 (“A Maravilhosa Terra de Oz”: Tip é Ozma, e quem a escondeu foi o Mágico) e 3 (“Ozma de Oz”), e de “A Rainha Zixi de Ix”, do mesmo mundo mas sem personagem em comum, cada um com o seu livro na estante. Os dois exemplos marcam o papel de cada um na história. Quem abriu um exemplo antigo recebe o atual dele ao abrir (o Alienista antigo vira o Alienista, não o Oz). A tradução não teve revisão humana; `scripts/revisar-oz.mjs` procura inglês, nomes de dois jeitos, pontuação e frases repetidas (não achou erro claro). |

Os testes automáticos cobrem tudo isso: 679 testes de unidade (`npm run check`) e 398 no navegador (`e2e/`, 134 arquivos). **O CI** (`.github/workflows/testes.yml`) roda tudo em cada pedido (PR) e toda noite (e2e em 4 partes); a sessão só roda os testes ligados à mudança.

O backup (Ajustes › Dados e backup) leva o universo, as imagens, as versões guardadas com nome e o livro escolhido no aparelho.

## Como continuar

1. Ramo novo a partir do main, mudança pequena, `npx tsc -b` e os testes e2e da área mexida (o CI roda o resto).
2. Pedido (PR) para o main, com a descrição em português: o que muda, para quem, o que foi testado e o que **não** foi. Um pacote por vez; com o CI verde e sem depender de outro PR, o Claude junta.
3. Conferir no celular (360–390 px): é onde a maioria usa.
4. **As personas** (`docs/07-personas.md`): `node scripts/personas/rodar.mjs` faz a Lia, a Duda, o Rafa e o Beto usarem o app desde a apresentação e salva fotos; é o jeito de pedir um novo retorno.
5. Nos testes e2e, use os ajudantes de `e2e/areas.ts`: `openPart`, `openGraph`, `abrirFiltros`, `fecharCriador`, `abaFicha`, `escolherLivro`.

Ao pedir uma mudança a um assistente, ajuda mandar a foto da tela, dizer a área (“Mundo › Ligações”) e pedir uma coisa por vez.

## Ideias que ficaram na fila

Vieram do quiz de opinião e das conversas, mais ou menos em ordem de valor:

(As antigas “Achar as funções” e “Primeira vez mais curta” foram feitas: Menu em grupos, “Todas as ferramentas”, passeios e a Nova cara.)

1. (Feito: **Coleções em todo lugar.** Elas filtram as telas (`collectionBookId`); em Publicar o volume novo pode nascer com os livros de uma coleção (#310); a wiki pode ser só de uma coleção, no site, .md, .json e link, com ligações e fatos só entre quem também entra (#313); e o "Ler como livro" com uma coleção ou série lê só os livros dela, sem o leitor saber dos outros, enquanto com um livro só continua cumulativo (#321).)
2. (Feito: idiomas e nomes por cultura (`LanguageEditor`, “Sugerir nomes” no estilo de um povo, fim de nome de lugar e prefixo de família, dicionário na wiki) e linha do tempo por lugar e por região pintada no mapa.)
3. (Feito: a wiki, em todos os formatos e pelo link, traz a árvore de cada sistema e os poderes de cada personagem, sem spoiler.)
4. (Feito: a wiki do link já vai só até a cena escolhida em Compartilhar e na página Wiki; `settings.wiki.upToScene`.)
5. **Retorno das personas** que ficou: nada pendente (os 9 itens da última rodada entraram).

6. (Feito: **digitar logo depois do título numa cena nova**: era o laço que devolve o foco ao título; ver acima.)

**Plano depois da pesquisa dos concorrentes (dez/2026; guardado, um pacote de cada vez, na ordem):** as queixas que mais derrubam os outros apps são perder texto, "coisa demais" e a interface que muda o tempo todo. Já é argumento, não trabalho: o jogador entra na mesa sem conta, e o "Perguntar ao mundo" usa a chave da própria pessoa.

7. (Feito: **"Seu texto não some"**. `e2e/texto-nao-some.spec.ts` imita as falhas dos outros apps, e nenhuma perdeu texto:
   - fechar a aba logo depois de digitar (e recarregar na hora);
   - escrever sem internet com conta: fica no aparelho, sobrevive a recarregar e sobe quando a internet volta;
   - dois aparelhos ao mesmo tempo, cada um numa cena e depois na mesma cena: as duas frases ficam;
   - o Oz inteiro no celular.
   O lembrete de backup já existia (7 dias sem backup, com "Baixar toda semana sozinho"). A apresentação ganhou o princípio "Seu texto não some". Medido na versão de produção: cada tecla leva ~10 ms no computador e ~50 ms num celular 4× mais lento, igual num universo vazio e no Oz inteiro; o custo é redesenhar a tela de escrever a cada tecla, não o tamanho do universo. Fica na fila, sem pressa: com 6× mais lento passa de ~90 ms.)
8. ✅ **"A primeira hora no Simples"** (feito: o primeiro universo de escrita de quem chega nasce no Simples, com "Mostrar tudo" nos Primeiros passos; no Simples, a seleção fica sem "Fato" e "Muda ou revela" e a ficha sem "Nova versão", Fatos e "o que sabe"; `e2e/primeira-hora.spec.ts`): uma rodada das personas só com gente nova no celular, contando o que aparece na primeira hora; depois esconder no Simples o que sobra e deixar óbvio o primeiro caminho (criar, escrever, ver a ficha nascer).
9. ✅ **"Mudou de lugar"** (feito: `novidades/moved.ts` + `ui/MovedHint.tsx`; Importar no Publicar e os nomes da Comunidade; só quem usava antes vê, até 31/01/2027): quando algo muda de lugar, o lugar antigo mostra por algumas semanas uma dica que leva ao novo (ex.: "O Importar agora fica no ⋯"). Fica como regra para as próximas mudanças.
10. **A apresentação com os diferenciais:** abrir com o que os outros erram (o texto não some, o celular de verdade, a mesa sem conta, o livro com prévia, tudo em português).
11. **RPG nacional (Tormenta20, Ordem Paranormal):** só têm fichas de fãs dentro do Roll20 e do Foundry. **Depende do dono** decidir sobre as licenças; o caminho seguro é só o modelo de ficha (atributos e perícias), sem copiar texto de regra.

**Decisões do dono (sem código):** preço, se um dia houver (pela pesquisa: nunca cobrar pela privacidade nem pela exportação, avisar antes de renovar, cobrar em reais e, se der, ter compra única); e o teste num celular de verdade, que continua sendo o que mais falta (a seção seguinte lista o que nunca foi aberto fora do navegador simulado).

## O que ainda não foi testado de verdade

- Duas pessoas ao vivo, ao mesmo tempo: na Mesa, no Mundo a quatro mãos e com conflitos na nuvem.
- O AU com contas de verdade, no servidor de verdade (o teste usa um servidor de mentira), e uma história do AU que mistura cenas do original.
- A ficha de blocos com duas pessoas arrumando a mesma página ao mesmo tempo; a galeria de imagens num bloco (o e2e não sobe arquivo).
- Poderes na wiki: só conferido pelos testes de unidade e o HTML gerado, não aberto em Safari e Firefox.
- Sugestões do texto: o “Muda ou revela” na barra do celular só foi conferido pelos tipos; o padrão do Quem é só pega “Nome, um/uma/o/a Opção”.
- Backup: importar “como novo” dentro de Ajustes não traz as versões guardadas; backup do Oz inteiro com imagens.
- Os arquivos abertos em outros programas:
  - EPUB num leitor de e-book;
  - Word no Word;
  - .md no Obsidian;
  - a wiki no Safari e no Firefox;
  - o PDF numa gráfica.
- O app instalado (PWA) no iPhone, e o Folhear em celulares mais fracos.
- A Nova cara e as coleções num celular de verdade (os testes são num navegador simulado); as coleções com a nuvem e com dois aparelhos.
- A wiki pelo link com o servidor de verdade (o teste usa o servidor de mentira), com imagens, e aberta em Safari e Firefox.
- Arrastar e pinçar as Ligações grandes num Android de verdade.
- **Dois aparelhos da mesma conta de verdade** (celular e computador, servidor de verdade): a junção campo a campo, o aviso "Do seu celular: …" com "Ver o que mudou" e o fim do falso conflito ao entrar e sair. Tudo foi testado com o servidor de mentira (`e2e/contas.spec.ts`, `e2e/abrir-nao-grava.spec.ts`, `e2e/o-que-mudou.spec.ts`).
- As **cópias de conflitos**: no e2e elas foram feitas à mão (renomeando cenas); só cenas foram testadas na tela. Ficha, grupo, sessão e outros tipos usam as mesmas funções de apagar, mas não foram abertos no cartão. Cópias criadas de verdade por dois aparelhos também não.
- As **cores por parte** e por modo num celular de verdade e nos 6 temas a olho (o e2e mede só o contraste das letras, não se as cores se distinguem).
- **Entrar e criar conta** com o servidor de verdade: o e-mail com o código (depende dos modelos de `supabase/emails.md`), o "Continuar com o Google" (depende de `supabase/google.md`) e os dois no iPhone com o app na tela inicial (se o Google volta para o app ou cai no Safari). Tudo só rodou no servidor de mentira.
- O aviso "Do seu celular" e a lista "O que mudou" com muita mudança (centenas de entradas): só testados com poucas.
- As figuras das Referências vindas de sites de verdade (o e2e responde no lugar do site): links do Pinterest que não terminam em imagem não viram figura; Safari e Firefox não abertos.
- A Comunidade **sem conta** no servidor de verdade: o servidor de mentira não aplica as regras de quem pode ler; a regra que deixa ler a estante pública e o perfil de quem tem livro nela está em `supabase/social.sql`, mas não foi conferida com um servidor real.
- **Toda mudança sobe para a nuvem** (nome, ajustes, Mesa, Ideias…): só testado com o servidor de mentira e o nome e a descrição na tela (`nuvem-tudo-sobe.spec.ts`); não num computador e num celular de verdade, nem com a Mesa ao vivo.

## Cuidados que valem lembrar

- Os dados ficam no navegador: sem conta, o backup (Ajustes → Seus dados) é o que protege o trabalho.
- `src/styles/views.css` é grande: blocos novos vão no fim, com um título em comentário.
- Campo novo no esquema é sempre opcional, para universos antigos continuarem abrindo.
