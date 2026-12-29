import { durationLabel } from '../rpg/sessionLife'
import { nightDate, type Night } from '../rpg/story'
import { esc } from './bookDesign'

const paragraphs = (text: string) =>
  text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)

/**
 * A história num arquivo que abre em qualquer navegador (e dali se imprime ou salva em PDF). É para o grupo: só os
 * resumos publicados, os lugares que eles conhecem e o que já descobriram. As estrelas ficam com o mestre.
 */
export function storyHtml(groupName: string, nights: Night[]): string {
  const title = `A história até aqui — ${groupName}`
  const body = nights.map((n) => {
    const head = [nightDate(n.session.playedOn), n.minutes !== null && durationLabel(n.minutes), n.place?.known && n.place.name].filter((x): x is string => !!x)
    return [
      '<section>',
      `<h2>${n.number}. ${esc(n.name ?? `Sessão ${n.number}`)}</h2>`,
      head.length ? `<p class="m">${esc(head.join(' · '))}</p>` : '',
      n.who.length ? `<p class="m">Com ${esc(n.who.join(', '))}</p>` : '',
      ...(n.recap?.from === 'publicado' ? paragraphs(n.recap.text).map((p) => `<p>${esc(p)}</p>`) : []),
      n.found.length ? `<h3>O que descobriram</h3><ul>${n.found.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : '',
      '</section>',
    ]
      .filter(Boolean)
      .join('\n')
  })
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
body { max-width: 38rem; margin: 0 auto; padding: 2rem 1.25rem; font: 1.05rem/1.6 Georgia, serif; color: #1c2333; background: #fff; overflow-wrap: anywhere; }
h1 { font-size: 1.7rem; line-height: 1.2; }
h2 { margin: 2.2rem 0 0.2rem; font-size: 1.25rem; line-height: 1.3; }
h3 { margin: 1rem 0 0.2rem; font-size: 0.95rem; }
p { margin: 0.5rem 0; }
ul { margin: 0; padding-left: 1.2rem; }
.m { margin: 0; color: #566; font-size: 0.92rem; }
section { break-inside: avoid-page; }
</style>
</head>
<body>
<h1>${esc(title)}</h1>
${body.join('\n')}
</body>
</html>
`
}
