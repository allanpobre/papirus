---
name: entregar
description: Leva uma mudança do Papirus até o main, com testes ligados em paralelo, revisão, PR em português, CI verde, merge e o recado final ao dono. Usar quando a mudança está feita e falta entregar, ou quando o dono disser "entrega", "manda", "abre o PR" ou "junta".
---

# Entregar uma mudança

Um pacote por vez. Se já há PR aberto (`gh api repos/{owner}/{repo}/pulls -q '.[].number'`), terminar esse antes.

## 1. Antes de testar

- `git diff --stat origin/main`: só tem o que é deste pacote? README, changelog e versão ficam de fora.
- Se algo que se vê mudou: passar por `/conferir-tela`.
- **Mudou de lugar ou de nome:** entrada em `novidades/moved.ts` e `<MovedHint>` no lugar antigo. **O usuário percebe:** Novidade em `novidades/novidades.ts`, com o dia de hoje em `when` e um id maior que o último. **Tela nova:** passeio e Guia.
- `docs/mapa-do-codigo.md` e `docs/decisoes-de-produto.md` ainda dizem a verdade?

## 2. Testar o que a mudança toca

- `npm run check` (procurar erros; os avisos `only-export-components` são normais).
- **Achar os testes de tela ligados:** `grep -l` em `e2e/` pelos textos, papéis e ajudantes que mudaram, e não só os arquivos com o nome da tela. Mudou o caminho até uma tela? Todos os que passam por ele contam.
- Rodar em até 4 partes ao mesmo tempo (a máquina tem 4 núcleos):

  ```bash
  .claude/skills/entregar/e2e.sh "inicio voltar" "mundo mural fichas" "rpg jornada-mestre" "a11y ajuda"
  ```

- Falhou: descobrir se o teste descreve a tela antiga (atualizar) ou se achou um defeito (consertar). Nunca pular, desligar nem afrouxar um teste para passar.
- Mudança de jornada: as personas ligadas (`node scripts/personas/rodar.mjs lia duda`).

## 3. Revisar

`/code-review`, corrigir o que for de verdade e rodar de novo os testes do que foi corrigido.

## 4. Abrir o PR

- Commit e push no ramo `produto/<nome>`; PR para o `main`.
- Descrição em português simples: **O que muda** (e para quem), **Mudou de lugar**, **Para desfazer**, **Testes**, **Não testado**. O não testado é honesto: celular de verdade, duas pessoas ao vivo, nuvem.

## 5. CI e juntar

- Esperar em segundo plano: `.claude/skills/entregar/ci.sh <sha do commit>`. Sai com erro se algo falhar.
- **Vermelho:** achar a causa. Um job se roda de novo no máximo uma vez, e “instável” não é causa.
- **Verde, sem conflito e sem depender de outro PR:** juntar com squash, preso ao commit testado (`-f merge_method=squash -f sha=<sha>`). O `CLAUDE.md` já autoriza isso.
- Desligar o servidor e os avisos que foram ligados aqui.

## 6. Contar ao dono

Curto, em português comum, sem nome de arquivo: o que ele vai ver, o que mudou de lugar, o que foi decidido sozinho e como desfazer, o que não foi testado, e **o que experimentar no celular** em 2 ou 3 passos. Sem pergunta no fim, a não ser que caia no “Parar e perguntar só quando” do `CLAUDE.md`: se há um próximo passo combinado, seguir para ele. Pacote grande terminado: sugerir uma conversa nova para o próximo.
