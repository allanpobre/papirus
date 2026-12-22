import { Check, Clock, Plus, X } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import type { Session } from '../../model/schema'
import { patch } from '../../model/universe'
import { addMonsters, sortedMonsters } from '../../rpg/bestiary'
import { castSplit, clockText, prepSteps, type PrepKey } from '../../rpg/prep15'
import { roadOf } from '../../rpg/road'
import { addBeat, removeBeat } from '../../rpg/stage'
import { useWorkspace } from '../../state/workspace'
import { EntityPicker } from '../../ui/EntityPicker'
import { Modal } from '../../ui/Modal'
import { Wishes } from './Road'
import { useRpg } from './rpgContext'

/*
 * Preparar em 15 minutos (plano 11, fase 10; desenho "r-preparar"): os seis passos da sessão numa janela só,
 * um de cada vez, com o relógio dando ritmo (nunca cobrando). Tudo escreve nos mesmos campos da sessão
 * (começo forte, cenas, pistas, fichas e inimigos); nada novo é guardado.
 */
export function PrepQuick({ session, onClose }: { session: Session; onClose: () => void }) {
  const { universe, update } = useWorkspace()
  const { system } = useRpg()
  const [startedAt] = useState(() => Date.now())
  const [now, setNow] = useState(startedAt)
  const steps = prepSteps(universe, session)
  const firstOpen = steps.find((s) => !s.done)?.key ?? 'comeco'
  const [open, setOpen] = useState<PrepKey>(firstOpen)
  const [beat, setBeat] = useState('')
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(t)
  }, [])

  const set = (p: Partial<Session>) => update((u) => patch(u, 'sessions', session.id, p))
  const cast = session.cast ?? []
  const addCast = (id: string | null) => id && set({ cast: [...cast.filter((x) => x !== id), id] })
  const dropCast = (id: string) => set({ cast: cast.filter((x) => x !== id) })
  const { people, places } = castSplit(universe, session)
  const nameOf = (id: string) => universe.entities.find((e) => e.id === id)?.name ?? ''
  const openSeeds = universe.seeds.filter((x) => x.status === 'aberta' || x.status === 'parcial')
  const seedIds = session.seedIds ?? []
  const monsters = sortedMonsters(universe)
  const inFight = (id: string) => session.initiative.filter((i) => i.monsterId === id).length
  // O que o grupo pediu no fim da última sessão: é por aqui que a próxima começa.
  const wishes = session.groupId ? roadOf(universe, session.groupId).wishes : []
  const doneCount = steps.filter((s) => s.done).length
  const minutes = Math.min(15, Math.floor((now - startedAt) / 60000))
  const monsterSummary = monsters
    .filter((m) => inFight(m.id) > 0)
    .map((m) => (inFight(m.id) > 1 ? `${m.name} ×${inFight(m.id)}` : m.name))
  const summary: Record<PrepKey, string[]> = {
    comeco: session.strongStart.trim() ? [session.strongStart.trim()] : [],
    cenas: session.beats.map((b) => b.title),
    pistas: seedIds.map((id) => universe.seeds.find((x) => x.id === id)?.title || 'Sem título'),
    quem: people.map(nameOf),
    lugares: places.map(nameOf),
    monstros: monsterSummary,
  }

  const chips = (ids: string[], label: (id: string) => string, drop: (id: string) => void) =>
    ids.length > 0 && (
      <ul className="prep15-chips">
        {ids.map((id) => (
          <li key={id}>
            {label(id)}
            <button type="button" className="prep15-x" aria-label={`Tirar ${label(id)}`} onClick={() => drop(id)}>
              <X size={12} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    )

  const body = (key: PrepKey) => {
    switch (key) {
      case 'comeco':
        return (
          <textarea
            className="input textarea"
            rows={3}
            aria-label="Um começo forte"
            placeholder="Ex.: o corvo de um olho só pousa na janela da estalagem com um bilhete."
            value={session.strongStart}
            onChange={(e) => set({ strongStart: e.target.value })}
          />
        )
      case 'cenas':
        return (
          <>
            {chips(
              session.beats.map((b) => b.id),
              (id) => session.beats.find((b) => b.id === id)?.title ?? '',
              (id) => update((u) => removeBeat(u, session.id, id)),
            )}
            <form
              className="inline-fields"
              onSubmit={(e) => {
                e.preventDefault()
                if (!beat.trim()) return
                update((u) => addBeat(u, session.id, beat))
                setBeat('')
              }}
            >
              <input className="input input-sm" aria-label="Nova cena possível" placeholder="Nova cena…" value={beat} onChange={(e) => setBeat(e.target.value)} />
              <button type="submit" className="btn btn-sm" disabled={!beat.trim()}>
                <Plus size={14} /> Cena
              </button>
            </form>
          </>
        )
      case 'pistas':
        return (
          <>
            {chips(seedIds, (id) => universe.seeds.find((x) => x.id === id)?.title || 'Sem título', (id) => set({ seedIds: seedIds.filter((x) => x !== id) }))}
            {openSeeds.filter((x) => !seedIds.includes(x.id)).length === 0 ? (
              <p className="muted small">Nenhuma pista em aberto. Elas nascem em História › Pistas e mistérios.</p>
            ) : (
              <ul className="prep15-pick">
                {openSeeds
                  .filter((x) => !seedIds.includes(x.id))
                  .slice(0, 6)
                  .map((x) => (
                    <li key={x.id}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ seedIds: [...seedIds, x.id] })}>
                        <Plus size={13} aria-hidden="true" /> {x.title || 'Sem título'}
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </>
        )
      case 'quem':
        return (
          <>
            {chips(people, nameOf, dropCast)}
            <EntityPicker label="Pôr alguém nesta sessão" hideLabel value={null} onChange={addCast} kinds={['personagem', 'faccao', 'especie']} exclude={cast} placeholder="Buscar personagem…" />
          </>
        )
      case 'lugares':
        return (
          <>
            {chips(places, nameOf, dropCast)}
            <EntityPicker label="Pôr um lugar nesta sessão" hideLabel value={null} onChange={addCast} kinds={['lugar', 'reino']} exclude={cast} placeholder="Buscar lugar…" />
          </>
        )
      case 'monstros':
        return monsters.length === 0 ? (
          <p className="muted small">O bestiário está vazio. Os inimigos se criam em Dados e tabelas.</p>
        ) : (
          <ul className="prep15-pick">
            {monsters.slice(0, 8).map((m) => (
              <li key={m.id}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => update((u) => addMonsters(u, session.id, m.id, 1, system))}>
                  <Plus size={13} aria-hidden="true" /> {m.name}
                  {inFight(m.id) > 0 && <span className="prep15-n">×{inFight(m.id)}</span>}
                </button>
              </li>
            ))}
          </ul>
        )
    }
  }

  return (
    <Modal
      title="Preparar em 15 minutos"
      size="md"
      className="prep15"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          <Check size={15} /> Pronto para jogar
        </button>
      }
    >
      <div className="prep15-top">
        <div>
          <p className="prep15-eyebrow">{session.title || `Sessão ${session.number}`}</p>
          <p className="prep15-big">{doneCount} de 6 passos</p>
        </div>
        <span className="prep15-ring" style={{ '--p': `${(minutes / 15) * 100}%` } as CSSProperties} title={clockText(startedAt, now)}>
          <span>
            <Clock size={12} aria-hidden="true" />
            {minutes} min
          </span>
          <span className="sr-only">{clockText(startedAt, now)}</span>
        </span>
      </div>
      {wishes.length > 0 && <Wishes wishes={wishes} />}
      <ol className="prep15-steps">
        {steps.map((s, i) => (
          <li key={s.key} className={`prep15-step${s.done ? ' is-done' : ''}${open === s.key ? ' is-open' : ''}`}>
            <button type="button" className="prep15-head" aria-expanded={open === s.key} onClick={() => setOpen(s.key)}>
              <span className="prep15-mark" aria-hidden="true">
                {s.done ? <Check size={14} /> : i + 1}
              </span>
              <span className="prep15-label">
                {s.label}
                <span className="sr-only">{s.done ? ' (pronto)' : ''}</span>
              </span>
              {s.count > 1 && <span className="prep15-n">{s.count}</span>}
            </button>
            {open !== s.key && summary[s.key].length > 0 && (
              s.key === 'comeco' ? (
                <p className="prep15-sum prep15-sum-text">{summary.comeco[0]}</p>
              ) : s.key === 'cenas' ? (
                <ul className="prep15-sum prep15-tags">
                  {summary.cenas.map((t, k) => (
                    <li key={k}>{t}</li>
                  ))}
                </ul>
              ) : (
                <p className="prep15-sum">{summary[s.key].join(' · ')}</p>
              )
            )}
            {open === s.key && (
              <div className="prep15-body">
                <p className="muted small">{s.hint}</p>
                {body(s.key)}
              </div>
            )}
          </li>
        ))}
      </ol>
    </Modal>
  )
}
