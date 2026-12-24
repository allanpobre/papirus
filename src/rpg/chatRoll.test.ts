import { expect, it } from 'vitest'
import { chatOutcome, chatRoll } from './chatRoll'
import { aimAt, resolveRoll } from './rolls'

const regras = { resolution: 'total' as const, successTarget: 6 }

it('a rolagem para o chat: quem, o quê, o total, a leitura e os dados', () => {
  expect(chatRoll({ who: 'Brisa', label: 'Furtividade', total: 17, verdict: 'Sucesso', expression: '1d20+5', faces: [12] })).toBe('🎲 Brisa · Furtividade: 17 (Sucesso) — 1d20+5 [12]')
  expect(chatRoll({ label: '2d6', total: 7, verdict: null, expression: '2d6', faces: [3, 4], physical: true })).toBe('🎲 2d6: 7 — 2d6 [3, 4] · dado físico')
})

it('a Defesa do alvo não vai para o chat', () => {
  const ataque = aimAt(resolveRoll(regras, 'Espada longa', '1d20+5', undefined, () => 0.5), { target: { id: 'g', name: 'Goblin', defense: 13, defenseLabel: 'Defesa' } })
  const texto = chatOutcome(ataque, 'Brisa')
  expect(texto).toContain('Goblin')
  expect(texto).not.toMatch(/Defesa|13/)
})
