import { Check, ChevronLeft, ChevronRight, Flag, Skull, UserPlus } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import type { Session } from '../../model/schema'
import { insert } from '../../model/universe'
import { baseName, monsterFromEntry } from '../../rpg/bestiary'
import { faceOf, fieldOf, gridOf } from '../../rpg/board'
import { isDown, lifeOf } from '../../rpg/combat'
import { actedSide, currentId, endFight, nextTurn, passTo, popcornChoices, sideOf, sideTurn, turnQueue } from '../../rpg/fight'
import { distanceLabel, gap, shortName } from '../../rpg/grid'
import { makeSystem } from '../../rpg/systems'
import { turnOf } from '../../rpg/turnAttacks'
import { useWorkspace } from '../../state/workspace'
import { DadoOuro } from '../../ui/Cenario'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { faceColor } from '../../ui/rosto'
import { Picture } from '../../images/Picture'
import { BattleBoard, FightViewAsk, FightViewSwitch } from './BattleBoard'
import { QuickAttack } from './Combat'
import { AddCombatants, Combatant, nextTurnSession, Queue } from './InitiativeTracker'
import { useRpg } from './rpgContext'
import { useAttack } from './useAttack'

type Entry = Session['initiative'][number]
const FALLBACK = makeSystem('narrativo')
/** O que fica em volta do tabuleiro na sessão do computador: o alto, a fila e os botões de baixo. */
const AROUND = 370
const signed = (n: number) => (n >= 0 ? `+${n}` : String(n))

/** O rosto de quem luta com a vida em volta; o do inimigo sem retrato é a inicial com o número. */
function FightFace({ entry: e, className = '' }: { entry: Entry; className?: string }) {
  const { universe } = useWorkspace()
  const life = lifeOf(universe, e)
  const pct = life?.max ? Math.max(0, Math.min(100, (life.current / life.max) * 100)) : 100
  const image = faceOf(universe, e)
  const color = sideOf(universe, e) === 'herois' ? faceColor(universe.sheets.find((s) => s.id === e.sheetId)?.entityId ?? e.sheetId ?? e.id, 'personagem') : undefined
  return (
    <span className={`aro ${className}${pct <= 25 ? ' is-low' : ''}`} style={{ '--v': pct } as CSSProperties} aria-hidden="true">
      <span className="tabu-rosto" style={color ? ({ '--peca': color } as CSSProperties) : undefined}>
        {image ? <Picture value={image} /> : shortName(e.name)}
      </span>
    </span>
  )
}

/**
 * A luta na sessão ao vivo, no celular e no computador (protótipo "A sessão como palco"): um por vez, com o alvo e o golpe num toque, nos
 * rostos ou na grade. A vida de todos, as condições e quem mais entra ficam recolhidos embaixo.
 */
export function FightStage({ session }: { session: Session }) {
  const { universe, update, readOnly, toast } = useWorkspace()
  const { group, system } = useRpg()
  const { attack, picker } = useAttack()
  const [open, setOpen] = useState<string | null>(null)
  const [acting, setActing] = useState<string | null>(null)
  // Cada lado guarda em quem estava mirando: o grupo costuma bater no mesmo inimigo.
  const [aims, setAims] = useState<Record<string, string>>({})
  // O caído que o mestre escolheu de propósito. Quem cai durante a luta deixa de ser o alvo sozinho.
  const [fallen, setFallen] = useState<string | null>(null)
  const mode = session.fightMode
  const now = currentId(session)
  const side = mode === 'lados' ? sideTurn(universe, session) : null
  const heroesTurn = side?.side === 'herois'
  const pending = heroesTurn ? side.pending : []
  const actorId = heroesTurn ? (pending.find((e) => e.id === acting) ?? pending[0])?.id : now
  const actor = session.initiative.find((e) => e.id === actorId)
  const turn = actor && turnOf(universe, system ?? FALLBACK, actor)
  const onBoard = group.fightView === 'grade'
  const queue = turnQueue(universe, session).map((q) => q.entry)
  const next = mode === 'classica' ? turnQueue(universe, nextTurnSession(universe, session)).at(0)?.entry : undefined
  const choices = mode === 'pipoca' ? popcornChoices(universe, session) : null

  // Em quem: o último alvo deste lado, se ainda está de pé; senão, o inimigo mais perto (na grade) ou o primeiro.
  const mine = actor && sideOf(universe, actor)
  // Quem caiu também pode ser alvo, mas só se o mestre escolher.
  const others = queue.filter((e) => e.id !== actorId)
  const up = others.filter((e) => !isDown(universe, e))
  const foes = up.filter((e) => sideOf(universe, e) !== mine)
  const field = onBoard ? fieldOf(universe, session) : null
  const grid = gridOf(group)
  const me = field?.pieces.find((p) => p.id === actorId)
  const away = (id: string) => {
    const p = field?.pieces.find((x) => x.id === id)
    return me && p ? gap(me, p, grid.diagonal) : 1
  }
  const aimed = mine ? aims[mine] : undefined
  const picked = others.find((e) => e.id === aimed && (up.includes(e) || fallen === e.id))
  const target = aimed === '' ? undefined : picked ?? [...foes].sort((a, b) => away(a.id) - away(b.id))[0]
  const aimAt = (id: string) => {
    if (mine) setAims({ ...aims, [mine]: id })
    setFallen(others.some((e) => e.id === id) && !up.some((e) => e.id === id) ? id : null)
  }
  const pick = (id: string) => {
    if (pending.some((e) => e.id === id)) setActing(id)
    else if (up.some((e) => e.id === id)) aimAt(id)
    else setOpen(open === id ? null : id)
  }
  // No tabuleiro, tocar de novo no alvo que se escolheu deixa o golpe sem alvo (o sugerido, o primeiro toque confirma).
  const pickOnBoard = (id: string) => (pending.some((e) => e.id === id) ? setActing(id) : aimAt(picked?.id === id ? '' : id))

  const keep = (a: { bonus: number; damage: string } | null) => {
    update((u) => insert(u, 'monsters', monsterFromEntry(actor!, a))[0])
    toast(`${baseName(actor!.name)} está no bestiário (Dados e tabelas).`)
  }
  const saved = actor?.monsterId ? universe.monsters.some((m) => m.id === actor.monsterId) : false
  const strike = (spec: Parameters<typeof attack>[1], at: string | null | undefined) => attack(actor!.name, spec, turn!.usesD20 ? 'teste' : 'dano', { sheetId: turn!.sheet?.id, entryId: actor!.id }, at)

  const life = actor && turn && (
    <button type="button" className="turn-life tabular" aria-label={`Vida e condições de ${actor.name}${turn.vitals ? `: ${turn.vitals}` : ''}`} onClick={() => setOpen(open === actor.id ? null : actor.id)}>
      {turn.vitals || 'Vida e condições'}
    </button>
  )

  return (
    <section className={`initiative fight luta${onBoard ? ' is-grade' : ''}`} aria-label="Iniciativa">
      <div className="luta-alto">
        <span className="round-pill">Rodada {session.round}</span>
        {mode === 'lados' && side && <span className="luta-lado">Vez dos {side.side === 'herois' ? 'heróis' : 'inimigos'}</span>}
        {onBoard && life}
        <FightViewSwitch />
      </div>
      <Queue session={session} onPick={pick} />
      <FightViewAsk />

      {actor && turn && (
        <section className="luta-vez turn-panel" aria-label={`Vez de ${actor.name}`}>
          {!onBoard && <FightFace entry={actor} className="is-grande" />}
          {!onBoard && (
            <p className="luta-quem">
              <strong>Vez de {actor.name}</strong>
              {isDown(universe, actor) && <span className="init-down">derrotado</span>}
              {life}
            </p>
          )}
          {onBoard && <BattleBoard around={AROUND} session={session} actorId={actor.id} targetId={target?.id} onPick={pickOnBoard} reach={Math.max(1, ...turn.attacks.map((a) => a.reach))} />}
          {!onBoard && others.length > 0 && (
            <div className="luta-alvos" role="radiogroup" aria-label="Em quem">
              {[...foes, ...up.filter((e) => !foes.includes(e)), ...others.filter((e) => !up.includes(e))].map((e) => {
                const life = lifeOf(universe, e)
                const down = !up.includes(e)
                return (
                  <button key={e.id} type="button" role="radio" aria-checked={e.id === target?.id} aria-label={`${e.name}${life ? `, ${life.abbr} ${life.current}${life.max ? ` de ${life.max}` : ''}` : ''}${down ? ', fora da luta' : ''}`} className={`luta-alvo${foes.includes(e) ? '' : ' is-amigo'}${down ? ' is-caido' : ''}`} onClick={() => aimAt(e.id)}>
                    <FightFace entry={e} />
                    <span className="luta-nome">{e.name}</span>
                    {life && (
                      <span className="tabular luta-num">
                        {life.current}
                        {life.max ? `/${life.max}` : ''}
                      </span>
                    )}
                  </button>
                )
              })}
              <button type="button" role="radio" aria-checked={!target} className="luta-alvo is-amigo is-nenhum" onClick={() => aimAt('')}>
                <span className="luta-nome">Sem alvo</span>
              </button>
            </div>
          )}
          {turn.attacks.length > 0 ? (
            <div className={`luta-golpes${turn.attacks.length > 1 ? ' is-varios' : ''}`}>
              {turn.attacks.map((a) => {
                const what = turn.usesD20 ? signed(a.bonus) : a.damage
                const d = target && onBoard ? away(target.id) : 0
                const far = target && d > a.reach ? `${target.name} está longe: ${distanceLabel(d, grid)}` : ''
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={`luta-golpe${far ? ' is-longe' : ''}`}
                    disabled={readOnly}
                    aria-label={`${turn.usesD20 ? 'Atacar com' : 'Dano de'} ${a.name} (${what})${target ? ` contra ${target.name}` : ''}${far ? `. ${far}` : ''}`}
                    onClick={() => strike(a, target?.id ?? '')}
                  >
                    <DadoOuro />
                    <span>
                      {a.name}
                      <small>{far || (target ? `${what} contra ${target.name}` : what)}</small>
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <QuickAttack key={actor.id} usesD20={turn.usesD20} onAttack={(spec) => strike(spec, target?.id ?? '')} onKeep={!turn.sheet && !saved && !readOnly ? keep : undefined} />
          )}
          {!turn.sheet && !saved && turn.attacks.length > 0 && !readOnly && (
            <button type="button" className="btn btn-ghost btn-xs turn-keep" onClick={() => keep(null)}>
              <Skull size={13} /> Guardar {baseName(actor.name)} no bestiário
            </button>
          )}
          {picker}
        </section>
      )}

      {!readOnly && choices && (
        <div className="popcorn" role="group" aria-label="Passar a vez">
          <p className="muted small">{choices.newRound ? 'Todos agiram. Quem começa a próxima rodada?' : `${actor?.name ?? 'Quem agiu'} passa a vez para:`}</p>
          <div className="chips">
            {choices.next.map((e) => (
              <button key={e.id} type="button" className={`chip popcorn-pick is-${sideOf(universe, e)}`} onClick={() => update((u) => passTo(u, session.id, e.id))}>
                {e.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {!readOnly && (
        <div className="luta-pe">
          {mode === 'classica' && (
            <button type="button" className="palco-ic" aria-label="Vez anterior" onClick={() => update((u) => nextTurn(u, session.id, -1))}>
              <ChevronLeft size={18} />
            </button>
          )}
          <ConfirmButton className="palco-pil luta-fim" question="Encerrar o combate?" confirmLabel="Encerrar" onConfirm={() => update((u) => endFight(u, session.id))}>
            <Flag size={15} aria-hidden="true" /> Encerrar combate
          </ConfirmButton>
          {mode === 'classica' && (
            <button type="button" className="palco-pil fight-next" onClick={() => update((u) => nextTurn(u, session.id, 1))}>
              <span>
                Próxima vez {next && <b>→ {next.name}</b>}
              </span> <ChevronRight size={16} aria-hidden="true" />
            </button>
          )}
          {mode === 'lados' && side && actor && (
            <button type="button" className="palco-pil fight-next" onClick={() => update((u) => actedSide(u, session.id, [actor.id]))}>
              <Check size={16} aria-hidden="true" /> <span>{actor.name} agiu</span>
            </button>
          )}
        </div>
      )}
      {!readOnly && heroesTurn && pending.length > 1 && (
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() =>
            update((u) =>
              actedSide(
                u,
                session.id,
                pending.map((e) => e.id),
              ),
            )
          }
        >
          Todos os heróis agiram
        </button>
      )}

      <details className="fight-more" open={open !== null}>
        <summary>Vida, Defesa e condições</summary>
        <ol className="fight-list" aria-label="Ordem dos turnos">
          {queue.map((e) => (
            <Combatant key={e.id} session={session} entry={e} current={e.id === now} open={open === e.id} onToggle={() => setOpen(open === e.id ? null : e.id)} />
          ))}
        </ol>
      </details>
      {!readOnly && (
        <details className="fight-more">
          <summary>
            <UserPlus size={15} aria-hidden="true" /> Pôr mais no combate
          </summary>
          <AddCombatants session={session} />
        </details>
      )}
    </section>
  )
}
