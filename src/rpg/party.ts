import { fold } from '../logic/text'
import type { GameSystem, Sheet, Universe } from '../model/schema'
import { insert } from '../model/universe'
import { linkToWorld } from './oneCharacter'
import { draftSheet } from './sheets'

/*
 * Montar o grupo de uma vez: uma lista de nomes (com quem joga, se já souber) vira as fichas de jogo de todos, cada uma
 * ligada à ficha do Mundo, como quando se cria uma por vez.
 */
export interface NewCharacter {
  name: string
  player: string
}

/**
 * Uma lista colada: um por linha, com quem joga depois de vírgula, travessão, tabulação ou entre parênteses. Os do mestre não
 * têm quem joga: a linha inteira é o nome ("Guarda (portão norte)" e "Guarda (ponte)" são dois).
 */
export function parseNames(text: string, role: Sheet['role'] = 'pj'): NewCharacter[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())
    .filter(Boolean)
    .map((line) => {
      if (role === 'npc') return { name: line, player: '' }
      const m = line.match(/^(.+?)\s*\(([^()]+)\)$/) ?? line.match(/^(.+?)\s*(?:[,;\t]|\s[-–—]\s)\s*(.+)$/)
      return { name: (m?.[1] ?? line).trim(), player: (m?.[2] ?? '').trim() }
    })
}

/** Cria os personagens da lista. Linha em branco não conta; nome que o grupo já tem (ou repetido na lista) não entra de novo. */
export function addCharacters(u: Universe, groupId: string, system: GameSystem | null, role: Sheet['role'], list: NewCharacter[]): { universe: Universe; added: string[]; repeated: string[] } {
  const taken = new Set(u.sheets.filter((s) => s.groupId === groupId).map((s) => fold(s.name.trim())))
  const added: string[] = []
  const repeated: string[] = []
  let next = u
  for (const one of list) {
    const name = one.name.trim()
    if (!name) continue
    if (taken.has(fold(name))) {
      repeated.push(name)
      continue
    }
    taken.add(fold(name))
    const [withSheet, sheet] = insert(next, 'sheets', draftSheet(name, system, { role, groupId, player: role === 'pj' ? one.player.trim() : '' }))
    next = linkToWorld(withSheet, sheet.id)
    added.push(name)
  }
  return { universe: next, added, repeated }
}
