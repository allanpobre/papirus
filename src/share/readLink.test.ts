import { describe, expect, it } from 'vitest'
import { createUniverse } from '../model/universe'
import { bookDesignSchema } from '../model/schema'
import { readLinkMessage } from './linkMessage'
import { parseReadLink, readLink } from './sharing'

const server = { url: 'https://abc.supabase.co', anonKey: 'eyJ.chave-publica' }
const token = 'a1'.repeat(24)

describe('link de leitura', () => {
  it('o livro entra por /ler/, a wiki e o universo por /mundo/, e o código volta igual', () => {
    for (const [mode, page] of [['livro', 'ler'], ['wiki', 'mundo'], ['universo', 'mundo']] as const) {
      const link = readLink('https://exemplo.github.io/papirus/', server, token, mode)
      expect(link.startsWith(`https://exemplo.github.io/papirus/${page}/?ler=${token}`)).toBe(true)
      expect(readLink('https://exemplo.github.io/papirus/app/', server, token, mode)).toBe(link)
      expect(parseReadLink(new URL(link).search)).toEqual({ token, server, mode })
    }
  })

  it('o recado leva o nome da obra', () => {
    const u = createUniverse('Ostria')
    expect(readLinkMessage(u, 'livro')).toBe('Leia “Ostria”:')
    expect(readLinkMessage(u, 'universo')).toBe('Conheça o mundo de “Ostria”:')
    expect(readLinkMessage({ ...u, settings: { ...u.settings, wiki: { title: 'Guia de Ostria' } } }, 'wiki')).toBe('Conheça o mundo de “Guia de Ostria”:')
  })

  it('o título do livro só vale quando ele é a obra inteira do link, e sem o que é segredo', () => {
    const u = createUniverse('Ostria')
    const story = u.stories[0] ?? { id: 'h1', title: 'Contos' }
    const stories = [story, { ...story, id: 'h2', title: 'Outra' }] as typeof u.stories
    const book = (over: object) => bookDesignSchema.parse({ title: 'O Farol', author: 'Ana', ...over })
    // O livro do formato antigo também conta.
    expect(readLinkMessage({ ...u, book: book({}) }, 'livro')).toBe('Leia “O Farol”, de Ana:')
    expect(readLinkMessage({ ...u, stories, book: book({ storyIds: [story.id] }) }, 'livro')).toBe('Leia “Ostria”:')
    expect(readLinkMessage({ ...u, stories, book: book({ storyIds: [story.id, 'h2'] }) }, 'livro')).toBe('Leia “O Farol”, de Ana:')
    expect(readLinkMessage({ ...u, book: book({ title: 'A Queda [segredo]de Kael[/segredo]' }) }, 'livro')).toBe('Leia “A Queda”, de Ana:')
  })
})
