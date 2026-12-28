import type { GameSystem, Session, Universe } from '../model/schema'
import { byId } from '../model/universe'
import { reachOf } from './grid'
import { lifeOf } from './combat'
import { damageExpression } from './rolls'
import { defenseResource } from './sheets'

type Entry = Session['initiative'][number]

/** O que quem age pode fazer: os ataques da ficha (ou os do inimigo pronto), já com os números, e a vida e a Defesa numa linha. */
export function turnOf(u: Universe, system: GameSystem | undefined, entry: Entry) {
  const sheet = entry.sheetId ? byId(u, 'sheets', entry.sheetId) : undefined
  const own = (sheet ? u.systems.find((s) => s.id === sheet.systemId) : undefined) ?? system
  // Sem sistema, vale o narrativo, que não tem d20.
  const usesD20 = system?.resolution === 'total'
  const attacks = (sheet ? sheet.attacks : entry.attacks)
    .filter((a) => usesD20 || a.damage.trim())
    .map((a) => ({ id: a.id, name: a.name, bonus: a.bonus, damage: sheet ? damageExpression(own, sheet, a.damage) : a.damage, critical: a.critical, reach: reachOf(a) }))
  const life = lifeOf(u, entry)
  const def = defenseResource(own)
  const defense = sheet && def ? (sheet.resources[def.id] ?? { current: def.default }).current : entry.defense
  const vitals = [life && `${life.abbr} ${life.current}${life.max ? `/${life.max}` : ''}`, defense !== null && defense !== undefined && `${def?.abbr ?? 'DEF'} ${defense}`].filter(Boolean).join(' · ')
  return { sheet, usesD20, attacks, life, vitals }
}
