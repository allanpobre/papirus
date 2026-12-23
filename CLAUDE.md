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
- **Não ficar esperando o dono:** coisa pequena, que dá para desfazer e cabe no que ele já pediu, se faz, se junta e se conta no fim. Defeito visto no caminho: consertar no mesmo pacote (se for pequeno) ou no seguinte, em vez de só anotar. Terminou um passo de uma ordem combinada: seguir para o próximo. Não fechar com "quer que eu faça?" quando a resposta é óbvia.
- **Parar e perguntar só quando:** tirar uma função ou mudar o jeito de andar pelo app inteiro; apagar dados, ramos ou algo que não volta; mexer em conta, dinheiro, nuvem, segredos ou no que outras pessoas veem dele; ou houver dois caminhos bem diferentes e só ele souber qual. Aí, uma pergunta só, com a recomendação. **"Calma", "planeja" ou "analisa"** é para não programar até ele dizer.
- **Pronto é:** PR aberto, testes ligados à mudança passando, sem conflito com os outros PRs abertos, e a descrição dizendo o que não foi testado. Só dizer "pronto" assim.
- **Antes de abrir o PR:** rodar `/code-review` na mudança e corrigir o que for de verdade.
- **Modelo:** trabalho repetitivo (migrar testes, ajustes em série) cabe no Sonnet; produto, desenho e análise, no Opus. Sugerir a troca quando a tarefa mudar de tipo.
- **Agentes:** sessões em paralelo só para pacotes que não mexem nos mesmos arquivos; nunca para coisa pequena ou encadeada.

## Como trabalhar

1. Cada mudança num ramo novo a partir do main: `git fetch -q origin main && git checkout -q -B produto/<nome> origin/main`.
2. Fazer, testar, commitar e dar push (`git push -u origin produto/<nome>`).
3. Abrir o pedido (PR) para o main e juntar quando puder (ver "Pode sem perguntar"). Mudança em PR ainda aberto vai para o mesmo ramo.
4. Descrição do PR em português: o que muda, para quem, e os testes que rodaram.
5. **Um pacote por vez:** abrir o PR e esperar ele entrar no main antes do próximo pacote (evita cadeias longas de PRs e conflitos). Se o dono pedir vários de uma vez, avisar o custo e propor a ordem.
6. Várias etapas que dependem uma da outra: cada ramo parte do anterior, todos os PRs para o main, e a descrição diz **"Juntar depois do #N"**. Antes de dar por pronto, conferir que nenhum par de PRs abertos conflita (`git merge-tree --write-tree origin/A origin/B`).

## Receitas (skills, em `.claude/skills/`)

- **`/conferir-tela`** — fotos no celular ao lado do desenho. Usar em toda mudança que se vê, antes de dizer que ficou boa.
- **`/entregar`** — da mudança feita ao main: testes ligados, revisão, PR, CI, juntar e contar ao dono.

## Comandos

- `npx tsc -b` — tipos (rápido).
- `npm run check` — tipos, oxlint, vitest e build. Os ~15 avisos `only-export-components` são normais; procurar erros.
- `npx vitest run <arquivo>` — testes de unidade de um arquivo.
- O CI (`.github/workflows/testes.yml`) roda tudo (check + e2e em 4 partes) em cada PR e toda noite: a bateria inteira fica para ele, não para a sessão.
- Personas: `node scripts/personas/rodar.mjs [lia duda rafa beto]` (servidor de pé; fotos em `personas-saida/`). As personas estão em `docs/07-personas.md`.
- e2e só dos arquivos ligados: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test e2e/<arquivo>.spec.ts --trace off --reporter=line` (servidor em `localhost:5179`; reaproveita um que já esteja de pé: `npx vite --port 5179 --strictPort`).
- Universos de exemplo: `/app/?exemplo` (Terra de Oz, o principal: "O Mágico de Oz" inteiro, traduzido), `/app/?exemplo=alienista` (O Alienista, o segundo) e `/app/?exemplo=ostria` (fantasia dos testes, com segredos, mapa, datas e ligações de período — bom para testar o Mundo).

## Mapa do código (`src/`)

Resumo. **Antes de mexer numa tela, ler a parte dela em `docs/mapa-do-codigo.md`** (arquivos, nomes internos que enganam, o que já existe).

- `model/` esquema, rótulos, operações do universo e exemplos · `logic/` regras sem tela (menções, segredos, Organizar, mundo) · `views/` as telas (`views/rpg/` a Mesa, `views/write/` o Escrever) · `ui/` peças comuns · `styles/` CSS por área (`views.css` é o maior; bloco novo no fim; cores em `tokens.css`).
- `shell/` a moldura: seções (`modes.ts`), áreas (`nav.ts`), barra e Menu do celular (`WorkspaceShell.tsx`), busca (`commands.ts`), passeios (`pageTours.ts`), a Casa (`LibraryScreen.tsx`).
- `state/` `useWorkspace()` e preferências · `persistence/` + `account/cloud.ts` salvar e nuvem · `share/`, `player/` compartilhar e o celular do jogador · `reader/` leitor e novela.
- `export/`, `book/` livro e wiki · `import/` trazer de outros apps · `rpg/` regras de jogo · `social/` Comunidade · `oficina/`, `treino/` Oficina · `landing/` apresentação · `novidades/` avisos e “mudou de lugar”.
- `e2e/` Playwright; navegar sempre pelos ajudantes de `areas.ts` (`irPara`, `abrirMenu`, `botaoSecao`, `openPart`, `verTudo`, `verMundo`, `escolherLivro`…).

Tela nova: entra em `View` (`state/workspace.tsx`), `nav.ts`, `modes.ts`, `toolsList.ts`, no Guia (`GuideView.tsx`) e ganha passeio.

## Decisões de produto

Uma linha de cada. **Antes de mexer no assunto, ler a decisão inteira em `docs/decisoes-de-produto.md`.**

- **Mundo dentro do universo:** não existe universo nem setor “só de mundo”.
- **Simples ou Completo** só esconde, nunca apaga. **Perfil** só escolhe onde se começa: nunca reordena nem esconde o menu.
- **No celular, toda seção começa por um Início;** o do universo e o do Mundo cabem numa tela, sem rolar (coisa nova no Início vai para “Ver tudo”).
- **Quem é** são itens que cada mundo cria (`settings.definers`); **lendas e documentos** são um tipo de ficha; **AU** é outro universo, com `derivedFrom`.
- **Livro:** igual à diagramação no 3D e no Folhear; o livro aberto é o `bookId`; as telas usam `bookScenes`/`bookOnly`.
- **Wiki:** o Personalizar mora só na página Wiki; a wiki tira os segredos sozinha.
- **RPG:** sem nome de jogo ou cenário comercial e sem texto de regra; bônus de espécie somam na leitura, editar mexe no valor base.
- **Trazer (JSON e outros apps)** nunca repete nem troca texto escrito. Campo novo do mundo que valha levar: pôr no exportar e no ler.
- **Organizar:** nada obrigatório, sem nota de “saúde do mundo”, **sem IA**, tudo com Desfazer.
- **Novela visual:** sem certeza de quem fala, sem rosto (o teste falha acima de 5% de erro).
- **Comunidade:** só números, nunca quem leu; sem o script do servidor, as partes novas não aparecem.
- **Tela refeita pelo desenho:** trocar em vez de somar, e só dar por pronta com a foto ao lado do desenho (`/conferir-tela`; desenhos em `docs/desenhos/`).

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
