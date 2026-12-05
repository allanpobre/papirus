import { describe, expect, it } from 'vitest'
import { addBook, updateBook } from '../export/shelf'
import { ostriaUniverse as sampleUniverse } from '../model/sampleOstria'
import { cleanHandle, draftFromMetadata, isHandle, profileLink, shelfRowOf, suggestHandle } from './social'

describe('social', () => {
  it('limpa o @ como a pessoa digitou', () => {
    expect(cleanHandle('@Ana Ribeiro')).toBe('ana_ribeiro')
    expect(cleanHandle('  João.Á ')).toBe('joao.a')
    expect(isHandle('ab')).toBe(false)
    expect(isHandle('ana_ribeiro')).toBe(true)
    expect(suggestHandle('Lu@x.com')).toBe('lul')
  })

  it('livro privado não vai; os outros vão só com a vitrine', () => {
    let [u, b] = addBook(sampleUniverse(), { title: 'A Maré' })
    expect(shelfRowOf(u, b, null)).toBeNull()
    u = updateBook(u, b.id, { shelfVisibility: 'amigos', blurb: 'Sinopse.' })
    b = u.books.find((x) => x.id === b.id)!
    const row = shelfRowOf(u, b, 'https://exemplo/app/?ler=1')!
    expect(row).toMatchObject({ id: `${u.id}:${b.id}`, title: 'A Maré', blurb: 'Sinopse.', visibility: 'amigos', universe_name: u.name })
    expect(row.words).toBeGreaterThan(0)
    expect(JSON.stringify(row)).not.toContain(u.scenes[0].text.slice(0, 40))
  })

  it('link do perfil aponta para o app', () => {
    expect(profileLink('https://allanpobre.github.io/papirus/', 'ana')).toBe('https://allanpobre.github.io/papirus/app/?perfil=ana')
  })
})

describe('perfil a partir da conta', () => {
  it('usa o @ e o nome escolhidos ao criar a conta', () => {
    expect(draftFromMetadata({ handle: 'Dani.Souza', name: 'Dani', bio: 'oi' })).toEqual({ handle: 'dani.souza', name: 'Dani', bio: 'oi' })
  })

  it('quem entrou com o Google ganha o @ do e-mail e o nome do Google', () => {
    const google = { iss: 'https://accounts.google.com', email: 'Ana.Ribeiro@gmail.com', full_name: 'Ana Ribeiro', avatar_url: 'https://x/y.png' }
    expect(draftFromMetadata(google)).toEqual({ handle: 'ana.ribeiro', name: 'Ana Ribeiro', bio: '' })
    expect(draftFromMetadata({ iss: 'https://accounts.google.com', email: 'bia@gmail.com', name: 'Bia' })).toEqual({ handle: 'bia', name: 'Bia', bio: '' })
  })

  it('conta de e-mail sem @ não ganha perfil sozinha (vai ao formulário)', () => {
    expect(draftFromMetadata({ email: 'caio@exemplo.com', email_verified: true, sub: 'x' })).toBeNull()
    expect(draftFromMetadata(null)).toBeNull()
  })
})

describe('avisos', () => {
  it('conta só o que é novo, e pedidos pendentes sempre', async () => {
    const { unseenCount } = await import('./social')
    const who = { user_id: 'x', handle: 'bia', name: '', bio: '', avatar: null }
    const list = [
      { kind: 'pedido' as const, at: '2026-01-01T00:00:00Z', who },
      { kind: 'comentario' as const, at: '2026-05-02T00:00:00Z', who },
      { kind: 'quero-ler' as const, at: '2026-04-01T00:00:00Z', who },
    ]
    expect(unseenCount(list, '2026-05-01T00:00:00Z')).toBe(2)
    expect(unseenCount(list, '2026-06-01T00:00:00Z')).toBe(1)
  })
})
