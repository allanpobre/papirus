import { describe, expect, it } from 'vitest'
import { ostriaUniverse as sampleUniverse } from '../model/sampleOstria'
import { buildArchivistContext } from './archivistContext'

const u = sampleUniverse()

describe('contexto do Archivist', () => {
  it('inclui as fichas citadas na pergunta e seus vizinhos', () => {
    const ctx = buildArchivistContext(u, 'O que Ilsa guardava?', { includeSecrets: false, includeManuscript: false })
    expect(ctx.text).toContain('### Ilsa')
    expect(ctx.text).toContain('### Torre de Marfim')
    expect(ctx.text).toContain('Ilsa guardiã de Torre de Marfim')
    // Relação com ficha secreta não vaza.
    const kael = buildArchivistContext(u, 'Kael', { includeSecrets: false, includeManuscript: false })
    expect(kael.text).toContain('### Mira')
    expect(kael.text).not.toContain('### Vaelor')
    expect(kael.text).not.toContain('desconfia de Vaelor')
  })

  it('deixa segredos de fora, a menos que o autor peça', () => {
    const fechado = buildArchivistContext(u, 'Quem é Vaelor?', { includeSecrets: false, includeManuscript: false })
    expect(fechado.text).not.toContain('### Vaelor')
    expect(fechado.text).not.toContain('sobreviveu à')
    expect(fechado.hiddenSecrets).toBeGreaterThan(0)

    const aberto = buildArchivistContext(u, 'Quem é Vaelor?', { includeSecrets: true, includeManuscript: false })
    expect(aberto.text).toContain('### Vaelor')
    expect(aberto.text).toContain('Vaelor sobreviveu à Queda')
  })

  it('nenhum trecho [segredo] sai sem o autor marcar, seja de qual campo for', () => {
    const s = (t: string) => `${t} [segredo]VAZOU ${t}[/segredo]`
    const kael = u.entities.find((e) => e.name.startsWith('Kael'))!
    const vaelor = u.entities.find((e) => e.name.startsWith('Vaelor'))!
    const m = {
      ...u,
      name: s('Ostria'),
      description: s('Um mundo'),
      entities: u.entities.map((e) => (e.id === kael.id ? { ...e, parentId: vaelor.id, summary: s('resumo'), description: s('descrição'), tags: [s('etiqueta')], fields: [{ ...e.fields[0], id: 'c1', key: 'Medo', value: s('fogo') }, { ...e.fields[0], id: 'c2', key: '[segredo]Pai[/segredo]', value: 'VAZOU o pai' }] } : e)),
      events: u.events.map((e) => ({ ...e, title: s(e.title), description: s('acontecimento') })),
      facts: u.facts.map((f) => ({ ...f, note: s('nota') })),
      seeds: u.seeds.map((x) => ({ ...x, title: s(x.title), description: s('trama'), entityIds: [kael.id] })),
      scenes: u.scenes.map((x) => ({ ...x, title: s(x.title), text: `[segredo]Kael VAZOU[/segredo] ${x.text}` })),
    }
    const fechado = buildArchivistContext(m, 'Kael', { includeSecrets: false, includeManuscript: true }).text
    expect(fechado).toContain('Medo: fogo')
    expect(fechado).toContain('## Linha do tempo')
    expect(fechado).toContain('## Trechos do manuscrito')
    expect(fechado).not.toContain('VAZOU')
    expect(fechado).not.toContain('Fica em: Vaelor')
    const aberto = buildArchivistContext(m, 'Kael', { includeSecrets: true, includeManuscript: true }).text
    expect(aberto).toContain('VAZOU fogo')
    expect(aberto).toContain('Fica em: Vaelor')
  })

  it('só envia texto do manuscrito quando pedido', () => {
    const sem = buildArchivistContext(u, 'Kael', { includeSecrets: false, includeManuscript: false })
    const com = buildArchivistContext(u, 'Kael', { includeSecrets: false, includeManuscript: true })
    expect(sem.text).not.toContain('## Trechos do manuscrito')
    expect(com.text).toContain('## Trechos do manuscrito')
    expect(com.text).toContain('Em “A chegada”')
  })
})
