import { describe, expect, it } from 'vitest'
import { createUniverse, draftEntity, draftGroup, insert, patch } from '../model/universe'
import { universeSchema } from '../model/schema'
import { codexSnapshot } from '../share/snapshot'
import { autoScenery, beatScenery, knownScenery, mainDie, sceneryPlaces } from './scenery'
import { beginSession } from './sessionLife'
import { currentBeat, editBeat, improviseBeat } from './stage'

describe('o cenário da cena', () => {
  it('sai do nome da cena; o clima só vale quando o nome não diz nada', () => {
    expect(autoScenery('Os quarenta lobos')).toBe('floresta')
    expect(autoScenery('A ponte dos Kalidahs')).toBe('desfiladeiro')
    expect(autoScenery('O castelo amarelo', 'neve caindo')).toBe('castelo')
    expect(autoScenery('O encontro', 'Neve caindo sem parar')).toBe('neve')
    expect(autoScenery('Conversa com Marina')).not.toBe('mar') // “Marina” não é mar
    expect(autoScenery('Navegando até a ilha')).toBe('mar') // e não uma nave
    expect(autoScenery('A nave cai')).toBe('espaco')
    expect(autoScenery('Os camponeses da vila')).toBe('cidade')
    expect(autoScenery('A torrente', 'sala escura')).toBe('salao')
    expect(autoScenery('Xis')).toBe(autoScenery('Xis'))
  })

  it('um cenário que esta versão não conhece vira o automático, sem derrubar o universo', () => {
    expect(knownScenery('vulcao', 'A torre', '')).toBe('castelo')
    let u = createUniverse('X')
    let g, id
    ;[u, g] = insert(u, 'groups', draftGroup('Mesa'))
    ;[u, id] = beginSession(u, g.id, null)
    u = improviseBeat(u, id, 'A torre')
    const raw = JSON.parse(JSON.stringify(u))
    raw.sessions[0].beats[0].scenery = 'vulcao'
    const back = universeSchema.parse(raw)
    expect(back.sessions[0].beats[0].scenery).toBeUndefined()
    expect(back.sessions[0].beats[0].title).toBe('A torre')
  })

  it('o jogador recebe o cenário escolhido; um lugar secreto nunca vai', () => {
    let u = createUniverse('X')
    let g, place, id
    ;[u, g] = insert(u, 'groups', draftGroup('Mesa'))
    ;[u, place] = insert(u, 'entities', { ...draftEntity('lugar', 'Farol'), image: 'data:image/png;base64,AA' })
    ;[u, id] = beginSession(u, g.id, null)
    u = improviseBeat(u, id, 'Chegada')
    const beat = () => currentBeat(u.sessions.find((s) => s.id === id))!
    u = editBeat(u, id, beat().id, { scenery: 'mar', placeId: place.id })
    expect(codexSnapshot(u, g.id).scene).toEqual({ title: 'Chegada', mood: '', scenery: 'mar', image: 'data:image/png;base64,AA' })
    expect(sceneryPlaces(u)).toHaveLength(1)
    u = patch(u, 'entities', place.id, { canon: 'secreto' })
    expect(beatScenery(u, beat())).toEqual({ scenery: 'mar', image: null })
    expect(codexSnapshot(u, g.id).scene).toEqual({ title: 'Chegada', mood: '', scenery: 'mar' })
    expect(sceneryPlaces(u)).toHaveLength(0)
  })

  it('o dado do meio é o do sistema da mesa', () => {
    expect(mainDie(undefined)).toBe('1d20')
    expect(mainDie({ attributeFormula: '2d6+{atr}' })).toBe('2d6')
    expect(mainDie({ attributeFormula: '{atr}d10' })).toBe('1d10')
    expect(mainDie({ attributeFormula: 'd100' })).toBe('1d100')
  })
})
