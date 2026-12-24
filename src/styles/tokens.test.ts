import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Os temas de cores (03/12/2026): Vinho e ouro e Noite (o padrão desde 24/12/2026), no claro e no escuro, com contraste de verdade.
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x! + 0.05) / (y! + 0.05)
}
/** O primeiro bloco que começa com este seletor (exato), com as variáveis dele. */
const block = (selector: string) => {
  const i = css.indexOf(`${selector} {`)
  if (i < 0) throw new Error(`sem o bloco ${selector}`)
  const body = css.slice(i, css.indexOf('}', i))
  return (name: string) => {
    const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(body)
    if (!m) throw new Error(`${selector} sem --${name}`)
    return m[1]!
  }
}

const TEMAS: [string, string][] = [
  ['Vinho e ouro, claro', ":root:not([data-accent])"],
  ['Vinho e ouro, escuro', ":root[data-theme='dark']:not([data-accent])"],
  ['Noite, claro', ":root[data-accent='noite']"],
  ['Noite, escuro', ":root[data-theme='dark'][data-accent='noite']"],
]

describe.each(TEMAS)('%s', (_nome, selector) => {
  const t = block(selector)
  it('texto, texto secundário e apagado passam de 4,5:1 em todos os fundos', () => {
    for (const fg of ['ink', 'ink-2', 'muted']) for (const bg of ['bg', 'surface', 'surface-2', 'surface-3', 'paper']) expect(ratio(t(fg), t(bg)), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(4.5)
  })
  it('o destaque se lê como texto e o botão cheio se lê por dentro', () => {
    for (const bg of ['bg', 'surface', 'paper']) expect(ratio(t('accent'), t(bg)), `accent sobre ${bg}`).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t('accent-ink'), t('accent'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t('ink'), t('accent-soft'))).toBeGreaterThanOrEqual(4.5)
  })
  it('o ocre (o que o app notou no texto) se lê sobre o papel e sobre o fundo dele', () => {
    expect(ratio(t('ochre'), t('surface'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t('ink'), t('ochre-soft'))).toBeGreaterThanOrEqual(4.5)
  })
})

describe.each(TEMAS.filter(([n]) => n.startsWith('Vinho')))('%s: a moldura vinho', (_nome, selector) => {
  const t = block(selector)
  it('o texto da moldura e o apagado se leem sobre o vinho, e o item aberto (amarelo) também', () => {
    for (const bg of ['frame', 'frame-2', 'frame-3']) {
      expect(ratio(t('frame-ink'), t(bg)), `frame-ink sobre ${bg}`).toBeGreaterThanOrEqual(4.5)
      expect(ratio(t('frame-muted'), t(bg)), `frame-muted sobre ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
    expect(ratio(t('frame-hi-ink'), t('frame-hi'))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('tipos de ficha em tinta antiga', () => {
  const KINDS = ['personagem', 'lugar', 'reino', 'faccao', 'cultura', 'religiao', 'magia', 'artefato', 'especie', 'conceito', 'documento']
  it('no claro, cada cor de tipo se lê como texto sobre o papel creme', () => {
    const k = block(":root:not([data-accent='floresta'])")
    const paper = block(':root:not([data-accent])')('surface')
    for (const kind of KINDS) expect(ratio(k(`kind-${kind}`), paper), kind).toBeGreaterThanOrEqual(4.5)
  })
  it('no escuro, cada cor de tipo se lê como texto sobre o vinho e sobre a noite', () => {
    const k = block(":root[data-theme='dark']:not([data-accent='floresta'])")
    const vinho = block(":root[data-theme='dark']:not([data-accent])")('surface-3')
    const noite = block(":root[data-theme='dark'][data-accent='noite']")('surface-3')
    for (const kind of KINDS) {
      expect(ratio(k(`kind-${kind}`), vinho), `${kind} no vinho`).toBeGreaterThanOrEqual(4.5)
      expect(ratio(k(`kind-${kind}`), noite), `${kind} na noite`).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('o escuro repete o claro: mesmas variáveis nos dois blocos (senão o claro vaza no escuro)', () => {
    const vars = (sel: string) => {
      const i = css.indexOf(`${sel} {`)
      return [...css.slice(i, css.indexOf('}', i)).matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]).sort()
    }
    expect(vars(":root[data-theme='dark']:not([data-accent])")).toEqual(vars(':root:not([data-accent])'))
    expect(vars(":root[data-theme='dark'][data-accent='noite']")).toEqual(vars(":root[data-accent='noite']"))
    expect(vars(":root[data-theme='dark']:not([data-accent='floresta'])")).toEqual(vars(":root:not([data-accent='floresta'])"))
  })
})

describe('as telas sempre escuras (Casa, Início, menu do celular e a abertura da apresentação)', () => {
  // O bloco das --noite-* é o último de cada seletor.
  const noite = (selector: string) => {
    const body = css.slice(css.lastIndexOf(`${selector} {`))
    return (name: string) => new RegExp(`--noite-${name}:\\s*(#[0-9a-f]{6})`).exec(body.slice(0, body.indexOf('}')))![1]!
  }
  it.each([['ameixa (Vinho e Floresta)', ':root'], ['azul-tinta (Noite)', ":root[data-accent='noite']"]])('%s: letra e botão se leem', (_nome, selector) => {
    const t = noite(selector)
    for (const fg of ['luz', 'luz-tinta-2', 'luz-apagada']) for (const bg of ['fundo', 'cartao', 'sup-2', 'sup-3', 'pilula', 'janela', 'janela-sup-2']) expect(ratio(t(fg), t(bg)), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t('tinta'), '#f2c14e')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('#fff4e8', t('secao'))).toBeGreaterThanOrEqual(4.5)
    for (const fg of ['menu-tinta', 'menu-apagada']) expect(ratio(t(fg), t('menu'))).toBeGreaterThanOrEqual(4.5)
  })
  it('os dois blocos têm as mesmas variáveis', () => {
    const nomes = (selector: string) => {
      const body = css.slice(css.lastIndexOf(`${selector} {`))
      return [...body.slice(0, body.indexOf('}')).matchAll(/--noite-[\w-]+/g)].map((m) => m[0])
    }
    expect(nomes(":root[data-accent='noite']")).toEqual(nomes(':root'))
    expect(nomes(':root').length).toBeGreaterThan(30)
  })
})
