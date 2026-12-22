---
name: conferir-tela
description: Fotografa uma tela do Papirus no celular (360 e 390 px, claro e escuro) e põe ao lado do desenho aprovado, para ver se ficou igual e se algo corta ou rola demais. Usar depois de toda mudança que se vê na tela, antes de dizer que ficou boa, e quando o dono disser que algo está estranho, poluído ou diferente do desenho.
argument-hint: "[Seção > Parte]"
---

# Conferir uma tela

Existe porque uma rodada inteira foi dada por pronta com os testes passando, e o dono disse: “não se parece ainda com o da apresentação”. O erro foi perguntar “tem a peça?” em vez de olhar as duas telas juntas.

1. **Servidor de pé** em `localhost:5179`. Se não estiver, ligar em segundo plano (`node_modules/.bin/vite --port 5179 --strictPort`, sem `npx`, que deixa o servidor vivo quando se manda parar) e desligar no fim só o que foi ligado aqui.
2. **Achar o desenho** em `docs/desenhos/indice.md`. Sem desenho para a tela, comparar com a foto de antes da mudança (tirar uma no `main`, com outra `--saida`).
3. **Fotografar** (uns 15 segundos):

   ```bash
   PW_CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/conferir-tela.mjs "Mundo > Fichas" --desenho=w-fichas
   ```

   O caminho usa os nomes da barra do celular. `--tocar="Nome do botão"` abre algo antes da foto. Universo novo ou campanha vazia, o roteiro não alcança: fotografar à parte quando a mudança os toca.
4. **Abrir a `folha.png` e olhar**, sem confiar só nos números. Responder, por escrito:
   - Quais são as **três diferenças mais visíveis** entre a foto e o desenho? (Moldura, cor, tamanho do texto, espaço vazio, imagem apagada.) “Já está perto” não é resposta.
   - O que está na foto e **não está no desenho**? Cada coisa a mais precisa de um motivo; sem motivo, vai para trás de um toque, com dica de onde foi parar.
   - Cortou nome, rolou de lado ou rola mais telas do que antes? O roteiro avisa em MAIÚSCULAS. Um nome cortado de propósito, com “…”, também aparece: julgar.
   - Dá para saber **onde se está** e **como voltar**?
   - No escuro, lê-se tudo?
5. **Arrumar e fotografar de novo** até as diferenças que sobrarem serem escolhas, não esquecimentos.
6. **Contar ao dono** o que ainda difere do desenho e por quê. Mudança grande de cara: mandar a folha.

Regras que valem sempre: trocar em vez de somar; função nenhuma some calada; o computador só muda se for pedido; a foto é de um navegador, não de um celular de verdade, e isso se diz.
