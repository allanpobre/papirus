# E-mails do Papirus (Supabase), em português, com link e código

O Supabase manda três e-mails que importam: **confirmar a conta**, **entrar sem senha** e **esqueci a senha**. Por padrão eles vêm em inglês e só com link. Trocando os modelos, cada e-mail passa a trazer **o link e um código de 6 números**.

O código resolve o caso do iPhone: o link do e-mail abre no Safari, e não no app da tela inicial. Com o código, a pessoa volta ao app, digita os 6 números e entra ali mesmo.

**Para o app funcionar com o código, o modelo precisa ter `{{ .Token }}`.** Sem isso o app continua funcionando só com o link, como hoje.

## Onde colar

Supabase → seu projeto → **Authentication** → **Emails** (ou **Email Templates**). Em cada um dos três modelos abaixo: troque o **Subject** (assunto) e cole o **corpo** inteiro no campo da mensagem (modo HTML). Salve.

Os nomes entre `{{ }}` são do próprio Supabase: **não mude**.

Também confira em Authentication → **Providers → Email** que "Confirm email" está do jeito que você quer, e o tempo do código (**Email OTP Expiration**, 3600 s por padrão; 10 a 30 minutos é mais seguro).

---

## 1. Confirmar a conta ("Confirm signup")

**Assunto:** `Confirme sua conta no Papirus`

```html
<div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #2b1a1f;">
  <h2 style="margin: 0 0 12px; color: #6b1c30;">Bem-vindo ao Papirus</h2>
  <p>Para ativar a sua conta, toque no botão abaixo:</p>
  <p style="margin: 20px 0;">
    <a href="{{ .ConfirmationURL }}" style="background: #6b1c30; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none;">Confirmar minha conta</a>
  </p>
  <p>Está no app instalado no celular e o link abriu no navegador? Sem problema: volte ao Papirus e digite este código:</p>
  <p style="font-size: 28px; letter-spacing: 6px; font-weight: bold; margin: 12px 0;">{{ .Token }}</p>
  <p style="font-size: 13px; color: #6f5a60;">O link e o código valem uma vez só e por pouco tempo. Se não foi você quem criou a conta, pode ignorar este e-mail.</p>
</div>
```

## 2. Entrar sem senha ("Magic Link")

**Assunto:** `Seu acesso ao Papirus`

```html
<div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #2b1a1f;">
  <h2 style="margin: 0 0 12px; color: #6b1c30;">Entrar no Papirus</h2>
  <p>Toque no botão para entrar:</p>
  <p style="margin: 20px 0;">
    <a href="{{ .ConfirmationURL }}" style="background: #6b1c30; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none;">Entrar</a>
  </p>
  <p>Ou, no aparelho em que você quer entrar, digite este código no Papirus:</p>
  <p style="font-size: 28px; letter-spacing: 6px; font-weight: bold; margin: 12px 0;">{{ .Token }}</p>
  <p style="font-size: 13px; color: #6f5a60;">O link e o código valem uma vez só e por pouco tempo. Se não foi você quem pediu, pode ignorar este e-mail: nada acontece sem o código.</p>
</div>
```

## 3. Esqueci a senha ("Reset Password")

**Assunto:** `Escolha uma senha nova no Papirus`

```html
<div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #2b1a1f;">
  <h2 style="margin: 0 0 12px; color: #6b1c30;">Senha nova</h2>
  <p>Pediram para trocar a senha da sua conta no Papirus. Toque no botão para escolher a nova:</p>
  <p style="margin: 20px 0;">
    <a href="{{ .ConfirmationURL }}" style="background: #6b1c30; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none;">Escolher a senha nova</a>
  </p>
  <p>Ou digite este código no Papirus:</p>
  <p style="font-size: 28px; letter-spacing: 6px; font-weight: bold; margin: 12px 0;">{{ .Token }}</p>
  <p style="font-size: 13px; color: #6f5a60;">Se não foi você, pode ignorar este e-mail: a sua senha continua a mesma.</p>
</div>
```

---

## Depois de colar

1. No Papirus, peça "Entrar sem senha" com o seu e-mail: tem que chegar um e-mail em português, com o botão e os 6 números.
2. No app, digite os 6 números no campo "Código do e-mail".

Se chegar o e-mail antigo (em inglês), o modelo não foi salvo, ou é de outro projeto Supabase.
