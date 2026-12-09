# Plano 08 — Jornada e menus: facilitar sem tirar

Escrito em 09/12/2026. É só o plano, sem código: cada fase vira um PR, um por vez, na ordem abaixo.

## Por quê

- A queixa que mais se repete (auditorias 23, 24 e 26 e a comparação com o World Anvil) é **"tem muita coisa e eu me perco"**.
- Não falta função. O problema é **onde** cada coisa mora e **como** se chega lá.
- **A regra deste plano: nada sai do app.** Muda a ordem, o nome, o lugar e o ponto de partida.

## Como é hoje (contado no código em 09/12/2026)

**Fora do universo:** Biblioteca › setor (Escrita · Campanhas · Oficina · Comunidade) › universo.

**Dentro do universo, com os modos** (o padrão):

| Modo | Barra (celular) | Partes no alto | Abas dentro da parte |
|---|---|---|---|
| Escrita | Início · Escrever · História · Publicar | Escrever: Estrutura · Página · Revisão. História: Pistas e mistérios · Quem sabe o quê · Linha do tempo | — |
| Mundo | Fichas · Ligações · Mapas · Tempo | — | — |
| Mesa | Preparar · Personagens · Codex · Regras | — | Preparar: Painel · Sessões. Regras: Sistemas · Dados e tabelas |
| Organizar | Para arrumar · Completar · Nomes · Trazer | — | — |

O "Mais" do celular tem os grupos Escrever · Mundo e Trama · Mesa de RPG · Organizar · Ferramentas (Ideias, Perguntar ao mundo, Oficina, Guia, Ajustes).

### Os problemas

- **P1. Ninguém pergunta quem chegou.** Todos entram pela Escrita. O exemplo fica abaixo da dobra (aud. 24). A Duda precisa criar um universo vazio para achar o Trazer (aud. 26).
- **P2. Fundo demais na Mesa.** Para chegar a "Dados e tabelas": modo › Regras › aba. Contando Biblioteca, setor e universo, são 6 camadas.
- **P3. Nomes repetidos.** "Escrita" é setor da Biblioteca e também modo. A aud. 23 (H4.3) lista mais: "Revisão" (aba e janela), "Mais" (menu e mapa), "Ligações" ×4, "Wiki" ×4. E nomes diferentes para a mesma coisa: Tempo/Linha do tempo, Trama/História, versões/cópias. Conferir na fase 0 o que ainda vale.
- **P4. A Linha do tempo mora em dois modos** (Mundo e História).
- **P5. Dois menus inteiros.** Desligar "Usar modos" em Ajustes traz outro menu (Escrever · Mundo · História · Mesa/Publicar + Mais). É o dobro para manter, explicar e testar.
- **P6. O "Mais" do celular não bate com os modos:** os grupos e os nomes são outros.
- **P7. Procurar uma tela (Ctrl+K) só funciona com teclado.**

Fora deste plano, mas da mesma família: a ficha em Editar é uma parede (5,4 telas; aud. 23, item 7).

*Correção do que foi dito na conversa:* o setor da Biblioteca se chama "Campanhas", e não "Mesa". O "organizar" da Estrutura é só o nome interno no código; quem usa não vê.

## Aonde chegar

1. **Começar no lugar certo:** a primeira pergunta é o que a pessoa veio fazer (o perfil).
2. **No máximo três níveis dentro do universo:** modo › área › parte, sem abas dentro de uma parte.
3. **Um nome e um lugar para cada coisa.** Atalhos podem existir, mas levam à casa.
4. **Um menu só:** o mesmo desenho no computador e no celular, e o Menu do celular com os mesmos grupos dos modos.
5. **Procurar leva a qualquer tela**, também no celular.

**Como medir:**
- quantos toques do Início até cada tela (tabela da fase 0, antes e depois);
- as personas da aud. 26 rodadas de novo no fim (hoje: Lia 17 toques, Rafa 13, Duda 11, Beto 3).

## Os perfis (a peça principal)

Na primeira vez (Biblioteca vazia), no lugar da tela de texto e formulário:

**"O que você quer fazer no Papirus?"**

| Perfil | Persona | Cria | Nível | Abre em | Primeiro passo sugerido |
|---|---|---|---|---|---|
| Escrever uma história | Lia | universo de escrita | Simples | Escrita › Página | escrever a primeira cena |
| Criar um mundo | Duda | universo de escrita (o mundo mora dentro) | Completo | Mundo › Fichas | "Trazer de outro app" ou Semente do mundo |
| Mestrar RPG | Rafa | campanha | Completo | Mesa › Preparar | escolher o sistema (sem vir marcado; aud. 26, R2) |
| Só quero conhecer | — | nada | — | exemplo Terra de Oz | ao sair do exemplo, a pergunta volta |

**Regras:**
- O "Pular" fica sempre à vista. Pular deixa tudo como é hoje.
- O perfil só escolhe o ponto de partida. Não esconde nada além do que o Simples já esconde.
- Uma escolha só (D1). Quem faz duas coisas escolhe a principal; a outra continua no Menu e em "Criar universo".
- O perfil fica nas preferências (`prefs.perfil`), lido sem quebrar se vier um valor de outra versão. Troca-se em Ajustes.
- O perfil também ordena: o grupo dele vem primeiro no Menu, e o passeio oferecido é o dele.
- Quem já tem universo não vê a pergunta. Ganha a opção em Ajustes e uma Novidade contando.
- O leitor (Beto) nunca vê a pergunta: o link de leitura, a wiki e o celular do jogador não passam pela Biblioteca.
- Não existe universo "só de mundo" (decisão do #91 ao #100): a Duda cria um universo de escrita no Completo.

## Fases (um PR por vez, nesta ordem)

| Fase | O que | Tamanho | Onde mexe | Cuidado |
|---|---|---|---|---|
| 0 | **Medir:** toques até cada tela no celular e nomes repetidos (H4.3). O app não muda | pequeno | este documento | — |
| 1 | **Perfis** | médio | `LibraryScreen`, `prefs`, `modes` (`firstModo`), Início e Primeiros passos, Ajustes, passeios e Guia | os e2e que começam do zero: a pergunta não pode travá-los (ter o "Pular", ou o perfil já guardado no ajudante do e2e) |
| 2 | **Um nome, um lugar** | pequeno a médio | `labels`, `nav`, `AreaModes`, `MORE_GROUPS`, Biblioteca | `MovedHint` e `moved.ts` em cada mudança |
| 3 | **Mesa sem abas dentro das partes** | médio | `rpg/mesaParts.ts`, `RpgView` | Preparar: Painel em cima e Sessões embaixo, numa página só. Regras: Sistema em cima e Dados e tabelas embaixo. O modo Jogo da sessão (Roteiro · Palco · Grupo) é outra tela e fica como está |
| 4 | **Um menu só** | médio | `WorkspaceShell` (`PhoneNav`, `NOVA_PLACES`, `MORE_GROUPS`), `prefs.modos` | D2. Limpar o `modos` guardado sem quebrar (`prefs.ts`) |
| 5 | **Procurar no celular** | pequeno | `commands.ts`, `PhoneNav` | usar as `words` que os itens do menu já têm |
| 6 | **Personas de novo e fechar** | pequeno | este documento e `docs/04` | comparar com a aud. 26 |

**Em toda fase:**
- Guia e passeios atualizados;
- `MovedHint` no lugar antigo e uma Novidade;
- só os e2e ligados à mudança. A navegação dos testes passa pelos ajudantes de `e2e/areas.ts` (`irPara` com 327 usos, `openPart` com 101): muda-se o ajudante, não os testes.

## Decisões do dono (com a minha recomendação)

- **D1. O perfil é uma escolha só ou várias?** Recomendo **uma**: é mais fácil de explicar, e o resto continua no Menu.
- **D2. Tirar o menu sem modos (Ajustes › "Usar modos")?** Recomendo **sim, na fase 4**. Para desfazer, basta devolver a opção em Ajustes (o menu antigo fica no histórico do git).
- **D3. Onde mora a Linha do tempo: no Mundo ou na História?** Recomendo **no Mundo**, porque são os acontecimentos do mundo. A História ganha um atalho "Ver na linha do tempo".
- **D4. O setor "Escrita" da Biblioteca vira "Histórias"**, para não se confundir com o modo Escrita? Recomendo **sim**.

## O que não muda

- Nenhuma tela, função ou tipo de ficha sai do app.
- O Simples/Completo continua igual.
- O Ctrl+K e os atalhos de teclado continuam.

## Riscos

- **Mudar coisas de lugar confunde quem já usa**, a começar pelo dono. Por isso há o `MovedHint` e uma fase por vez.
- **Os e2e começam da Biblioteca vazia.** Se a pergunta do perfil for uma janela que trava a tela, ela quebra muitos testes de uma vez.
- **Alguém pode escolher o perfil errado.** Por isso dá para trocar, e nada some.

## Limites deste plano

- Feito a partir do código e das auditorias 23, 24 e 26, que são simulações. Ninguém de fora testou.
- O World Anvil não foi aberto: a ideia dos perfis vem do que o dono contou.
- As contagens de toques ainda não foram feitas (é a fase 0).
