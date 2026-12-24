import { describe, expect, it } from 'vitest'
import { cleanPlan, nextStart, planDays, planGoogleUrl, planIcs, planIsDue, planText, type WritePlan } from './writePlan'

const plano: WritePlan & { time: string } = { cue: 'Depois do café', minutes: 10, days: [1, 3, 5], time: '07:30' }
// Quinta-feira, 24 de dezembro de 2026, 12h.
const agora = new Date(2026, 11, 24, 12, 0)

describe('o combinado de escrever', () => {
  it('lê o que estava guardado e descarta o que não serve', () => {
    expect(cleanPlan({ cue: '  Depois   do café ', minutes: 10, days: [5, 1, 3, 9], time: '07:30' })).toEqual(plano)
    expect(cleanPlan({ cue: 'x', minutes: 999, days: [1], time: '25:00' })).toEqual({ cue: 'x', minutes: 10, days: [1] })
    for (const v of [null, 'x', {}, { cue: '', days: [1] }, { cue: 'x', days: [] }, { cue: 'x', days: 'seg' }]) expect(cleanPlan(v)).toBeUndefined()
  })

  it('diz a frase e os dias', () => {
    expect(planText({ cue: 'Depois do café,', minutes: 10 })).toBe('Depois do café, escrever 10 minutos')
    expect(planDays([0, 1, 2, 3, 4, 5, 6])).toBe('todo dia')
    expect(planDays([1, 2, 3, 4, 5])).toBe('de segunda a sexta')
    expect(planDays([1, 3, 5])).toBe('seg, qua e sex')
    expect(planDays([6])).toBe('sáb')
  })

  it('só lembra no dia certo e antes de escrever', () => {
    const sexta = new Date(2026, 11, 25, 9)
    expect(planIsDue(plano, 0, sexta)).toBe(true)
    expect(planIsDue(plano, 12, sexta)).toBe(false)
    expect(planIsDue(plano, 0, agora)).toBe(false)
    expect(planIsDue(undefined, 0, sexta)).toBe(false)
  })

  it('a próxima vez: hoje se a hora não passou; senão, o próximo dia escolhido', () => {
    expect(nextStart(plano, agora)).toEqual(new Date(2026, 11, 25, 7, 30))
    expect(nextStart({ ...plano, days: [4], time: '20:00' }, agora)).toEqual(new Date(2026, 11, 24, 20, 0))
    // O único dia é hoje e a hora já passou: a semana que vem.
    expect(nextStart({ ...plano, days: [4] }, agora)).toEqual(new Date(2026, 11, 31, 7, 30))
  })

  it('o arquivo da agenda repete nos dias, avisa na hora e aguenta vírgula e texto longo', () => {
    const ics = planIcs({ ...plano, cue: 'Depois do café, na varanda; antes de as crianças acordarem' }, 'https://exemplo.test/app/', agora)
    expect(ics).toContain('DTSTART:20261225T073000\r\nDTEND:20261225T074000\r\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR\r\n')
    expect(ics).toContain('TRIGGER:PT0M')
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    expect(ics.replace(/\r\n /g, '')).toContain('café\\, na varanda\\; antes de as crianças acordarem\\, escrever 10 minutos.\\nhttps://exemplo.test/app/')
  })

  it('para a Google Agenda não vai o que a pessoa escreveu', () => {
    const url = new URL(planGoogleUrl(plano, 'https://exemplo.test/app/', agora))
    expect(url.searchParams.get('dates')).toBe('20261225T073000/20261225T074000')
    expect(url.searchParams.get('recur')).toBe('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR')
    expect(decodeURIComponent(url.href)).not.toContain('café')
  })
})
