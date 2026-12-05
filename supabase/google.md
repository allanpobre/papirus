# Ligar o "Continuar com o Google" (uns 10 minutos, sem código)

O botão **Continuar com o Google** já está no app, mas **só aparece depois que o Google é ligado no seu projeto Supabase**. O app pergunta ao Supabase; ligou, o botão aparece sozinho (pode levar um minuto). Sem ligar, nada muda para ninguém.

São duas partes: criar o acesso no Google e colar duas coisas no Supabase. Os nomes dos menus mudam de vez em quando; se algum estiver diferente, procure pelo parecido.

> **O "segredo do cliente" do Google é uma senha.** Cole só no painel do Supabase. Não mande no chat, não ponha no código nem no repositório.

## 1. No Google (console.cloud.google.com)

1. Entre com a sua conta Google e crie um **projeto** (nome: Papirus). Se já tem um, use.
2. Abra **Google Auth Platform** (ou **APIs e serviços → Tela de permissão OAuth**) e toque em **Começar**:
   - Nome do app: **Papirus**. E-mail de suporte: o seu.
   - Público: **Externo**. E-mail de contato: o seu.
3. Em **Acesso a dados** (Scopes), confira que estão **openid**, **email** e **profile** (são os padrão; não peça mais nada).
4. Em **Clientes**, toque em **Criar cliente**:
   - Tipo: **Aplicativo da Web**. Nome: Papirus.
   - Em **URIs de redirecionamento autorizados**, cole o endereço que o Supabase mostra no passo 2 (termina em `/auth/v1/callback`; tem a forma `https://SEU-PROJETO.supabase.co/auth/v1/callback`).
5. Ao criar, o Google mostra o **ID do cliente** e o **Segredo do cliente**. Deixe essa janela aberta para o passo 2.
6. Em **Público** (Audience), toque em **Publicar o app** (status "Em produção"). Sem isso, só entram as pessoas que você listar como "usuários de teste". Com só esses três itens, o Google não pede verificação.

## 2. No Supabase

1. Seu projeto → **Authentication** → **Sign In / Providers** (ou **Providers**) → **Google**.
2. Ligue **Enable Sign in with Google**.
3. Copie o **Callback URL (for OAuth)** que aparece ali e cole no passo 1.4 (se ainda não colou).
4. Cole o **ID do cliente** e o **Segredo do cliente** nos dois campos. **Save**.
5. **Authentication → URL Configuration** (é o mesmo ajuste dos e-mails): em **Redirect URLs** devem estar `https://allanpobre.github.io/papirus/app/` e `https://allanpobre.github.io/papirus/**` (troque pelo endereço do seu Papirus, se for outro).

## Conferir

1. Abra o Papirus → **Entrar**: tem que aparecer **Continuar com o Google** (também em **Criar conta**; em "Entrar sem senha" não aparece, de propósito).
2. Toque, escolha a conta Google, volte ao app: aparece "Você entrou como …" e, em **Sua conta**, o perfil já vem com o seu **nome do Google** e um **@ tirado do e-mail** (dá para trocar).

Se o botão não aparecer: confirme que o **Enable** está ligado e salvo, e recarregue o Papirus.
Se aparecer "O login com o Google não funcionou": quase sempre é o endereço de redirecionamento do passo 1.4 diferente do Callback URL do Supabase, ou o app ainda em "Teste" no Google.

## Bom saber

- Quem já tem conta com **e-mail e senha** e entra pelo Google **com o mesmo e-mail** cai na mesma conta (é o comportamento padrão do Supabase de ligar contas de e-mail igual; confirme no primeiro teste).
- Para tirar o botão de novo: **desligue** o Google no Supabase (Enable). O app esconde sozinho.
