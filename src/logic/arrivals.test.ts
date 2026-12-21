import { describe, expect, it } from 'vitest'
import { applyForeign } from '../import/foreignWorld'
import { applyWorldJson, exportWorldJson, readWorldJson } from '../import/worldJson'
import { ostriaUniverse } from '../model/sampleOstria'
import { sampleFor } from '../model/sample'
import { addScene, createUniverse, draftEntity, insert, patch, updateScene } from '../model/universe'
import { arrivalStart, markArrival } from './arrivals'
import { dayClose } from './dayClose'
import { restoreTrash, track } from './history'
import { yearReview } from './seasons'
import { todayKey, withDailyStart, wordsByDay, wordsToday } from './stats'
import { weekLetter } from './weekLetter'

const later = () => new Promise((r) => setTimeout(r, 3))

describe('o que chega de uma vez não é trabalho do dia', () => {
  it('um mundo trazido não conta no dia, na semana nem no ano', async () => {
    const start = withDailyStart(createUniverse('Meu mundo'))
    const u = applyWorldJson(start, readWorldJson(exportWorldJson(ostriaUniverse()))!).universe
    expect(u.entities.length).toBeGreaterThan(5)
    expect(wordsToday(u)).toBe(0)
    expect(dayClose(u).counts).toEqual([])
    expect(weekLetter(u)).toBeNull()
    expect(yearReview(u)).toBeNull()

    // O que a pessoa faz depois conta: uma ficha nova e uma das que chegaram, editada.
    await later()
    const [mais] = insert(u, 'entities', draftEntity('personagem', 'Nara'))
    const feito = patch(mais, 'entities', u.entities[0].id, { summary: 'Mudou hoje.' })
    expect(dayClose(feito).counts).toEqual(['1 ficha nova', '1 ficha cuidada'])
    expect(dayClose(feito).title).toBe('Hoje Meu mundo ganhou 1 ficha.')
    expect(weekLetter(feito)?.newEntities).toBe(1)
  })

  it('as palavras que chegaram não viram palavras de ontem', () => {
    const ontem = new Date()
    ontem.setDate(ontem.getDate() - 1)
    const start = { ...createUniverse('Meu mundo'), dailyStart: { [todayKey(ontem)]: 0, [todayKey()]: 0 } }
    const u = applyWorldJson(start, readWorldJson(exportWorldJson(ostriaUniverse()))!).universe
    expect(wordsByDay(u, 2).map((d) => d.words)).toEqual([0, 0])
  })

  it('trazer de outro app também não conta, e trazer nada não anota nada', () => {
    const vazio = createUniverse('Meu mundo')
    const nota = { name: 'Mira', kind: 'personagem', summary: '', description: '', aliases: [], tags: [], fields: [] }
    const world = { entities: [nota] } as unknown as Parameters<typeof applyForeign>[1]
    const u = applyForeign(vazio, world).universe
    expect(u.entities).toHaveLength(1)
    expect(dayClose(u).empty).toBe(true)
    expect(applyForeign(u, world).universe).toBe(u)
  })

  it('apagar o que chegou não come as palavras do dia, e recuperar não as inventa', () => {
    const start = withDailyStart(createUniverse('Meu mundo'))
    let [u, minha] = addScene(start, null, 'Minha')
    u = updateScene(u, minha.id, { text: 'uma duas três quatro' })
    const trazido = applyWorldJson(u, readWorldJson(exportWorldJson(ostriaUniverse()))!).universe
    expect(wordsToday(trazido)).toBe(4)
    const apagado = track(trazido, { ...trazido, scenes: trazido.scenes.filter((s) => s.id === minha.id) }, null)
    expect(wordsToday(apagado)).toBe(4)
    expect(wordsToday(restoreTrash(apagado, apagado.trash[0].id, null))).toBe(4)
  })

  it('a cena da pessoa que o arquivo só completou continua no dia', async () => {
    let [u, minha] = addScene(createUniverse('Meu mundo'), null, 'Minha')
    u = updateScene(u, minha.id, { text: 'uma duas três quatro' })
    await later()
    const from = arrivalStart()
    const depois = markArrival(u, updateScene(u, minha.id, { title: 'Título do arquivo' }), from)
    expect(dayClose(depois).sceneId).toBe(minha.id)
  })

  it('o exemplo abre sem trabalho de hoje', async () => {
    expect(dayClose(withDailyStart(await sampleFor(null))).empty).toBe(true)
  })
})
