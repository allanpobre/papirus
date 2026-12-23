import { describe, expect, it } from 'vitest'
import { addBook } from '../export/shelf'
import { withAU } from '../logic/au'
import { ostriaUniverse } from '../model/sampleOstria'
import type { Universe } from '../model/schema'
import { shelfTextOf } from '../social/shelfText'
import { readerCopy } from './readerCopy'
import { liveChannelName } from './sharing'

/** Um AU: guarda o e-mail de quem fez o mundo original, para poder mostrar o AU a essa pessoa. */
const au: Universe = {
  ...withAU(ostriaUniverse(), 'resumo-de-um-email', true),
  derivedFrom: { ownerId: 'dono', ownerEmail: 'ana@exemplo.com', universeId: 'u0', name: 'Original', at: '2026-01-01', items: {} },
}

describe('o e-mail de ninguém sai junto do que se compartilha', () => {
  it('a cópia de leitura de um AU não leva o e-mail do dono do original', () => {
    for (const segredos of [true, false]) {
      const copy = readerCopy(au, segredos)
      expect(JSON.stringify(copy)).not.toContain('ana@exemplo.com')
      // O original continua reconhecível (o dono dele acha os AUs do seu mundo por aqui).
      expect(copy.derivedFrom).toMatchObject({ ownerId: 'dono', universeId: 'u0' })
    }
  })

  it('as versões guardadas das cenas ficam com o autor (o nome delas diz quem escreveu)', () => {
    const [cena, ...resto] = au.scenes
    const u = { ...au, scenes: [{ ...cena, versions: [{ id: 'v', name: 'Versão de ana · 12/12 10:30', at: '2026-12-12T10:30:00.000Z', doc: cena.doc, text: 'rascunho velho' }] }, ...resto] }
    for (const segredos of [true, false]) {
      const json = JSON.stringify(readerCopy(u, segredos))
      expect(json).not.toContain('Versão de ana')
      expect(json).not.toContain('rascunho velho')
    }
  })

  it('quem lê pelo link não entra no canal de quem está aqui agora', () => {
    expect(liveChannelName('u1', null)).toBeNull()
    expect(liveChannelName('u1', 'dono')).toContain('dono')
  })

  it('o livro da estante não leva de que mundo veio nem quem pode criar AU', () => {
    const [comLivro, livro] = addBook(au, { title: 'Livro', storyIds: [au.stories[0].id] })
    const json = JSON.stringify(shelfTextOf(comLivro, livro))
    expect(json).toContain('Livro')
    expect(json).not.toContain('ana@exemplo.com')
    expect(json).not.toContain('resumo-de-um-email')
  })
})
