# A prévia do link com título e capa

Sem este serviço, o link de leitura já tem uma prévia própria (`/ler/` e `/mundo/`), igual para todas as obras. Com ele, a prévia mostra **o título, a autoria, a sinopse e a capa** de cada uma.

## Como funciona

- Os apps de conversa leem só o HTML que o endereço devolve, sem rodar a página. O GitHub Pages devolve o mesmo HTML para todos, e o Supabase só serve HTML com domínio próprio (pago). Por isso o serviço (`previa/worker.ts`) roda no Cloudflare Workers, no plano grátis (100 mil acessos por dia).
- O app guarda, ao lado da cópia de leitura, um cartão com os nomes e a capa em miniatura (`src/share/linkCard.ts`), **sempre sem os segredos**, mesmo quando quem lê pode vê-los.
- O serviço pede ao Supabase só esse cartão, monta a prévia e manda quem abre para o app. Se o Supabase falhar, sai a prévia geral e o link abre do mesmo jeito.
- Nenhuma chave fica no Cloudflare: o serviço lê o endereço do servidor no site publicado (`servidor.json`, com o que já é público no código do app).
- Só o link copiado em Compartilhar passa pelo serviço. O da estante da Comunidade continua direto.

## Ligar (uma vez, uns 10 minutos)

1. Criar uma conta grátis em <https://dash.cloudflare.com/sign-up>. Não precisa de cartão nem de domínio.
2. Em **Workers & Pages**, **Create application**, escolher importar um repositório do GitHub e autorizar só o `papirus`.
3. No projeto, conferir: nome **`papirus`**, *Root directory* e *Build command* vazios (o `wrangler.toml` da raiz diz o que publicar), *Deploy command* `npx wrangler deploy`. Publicar.
4. Abrir o endereço que aparece no fim, parecido com `https://papirus.SEU-NOME.workers.dev`. Ele deve levar ao site do Papirus.
5. Pôr esse endereço em `.github/workflows/pages.yml` (`VITE_PAPIRUS_LINK_URL`) ou na variável `PAPIRUS_LINK_URL` do GitHub, que vale mais. Não é segredo. Ao juntar no main, o site se publica com ele.
6. No Papirus, abrir o universo (a cópia do link se refaz sozinha), copiar o link em Compartilhar e colar numa conversa.

## Desligar

Tirar o endereço de `pages.yml` (e a variável, se houver) e publicar de novo: os links novos voltam a ir direto. **Não apagar o serviço no Cloudflare** enquanto houver links dele circulando, porque eles param de abrir.

## Bom saber

- As conversas guardam a prévia por um tempo: um link já mandado pode continuar com a antiga. Trocar a capa também demora a aparecer.
- Quem vê a mensagem vê título, sinopse e capa sem abrir o link.
- O serviço está ligado desde 25/12/2026, e a página de privacidade diz o que passa por ele.
