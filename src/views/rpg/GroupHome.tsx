import { ChevronRight, Plus, UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Sheet } from '../../model/schema'
import { addCharacters, MAX_NEW, parseNames, type NewCharacter } from '../../rpg/party'
import { isPool } from '../../rpg/sheets'
import { useWorkspace } from '../../state/workspace'
import { Fold } from '../../ui/Fold'
import { Modal } from '../../ui/Modal'
import { Rosto } from '../../ui/Rosto'
import { useRpg } from './rpgContext'

const byName = (a: Sheet, b: Sheet) => a.name.localeCompare(b.name, 'pt')

/** Personagens no celular: abre no grupo inteiro (rosto, vida e quem joga), não na ficha de um deles. Um toque abre a ficha. */
export function GroupHome({ onOpen }: { onOpen: (sheetId: string) => void }) {
  const { universe, readOnly } = useWorkspace()
  const { group, system, invite } = useRpg()
  const [adding, setAdding] = useState(false)
  const all = universe.sheets.filter((s) => s.groupId === group.id)
  const party = all.filter((s) => s.role === 'pj').sort(byName)
  const npcs = all.filter((s) => s.role === 'npc').sort(byName)

  const convite = (
    <button type="button" className="btn" onClick={invite}>
      <UserPlus size={16} aria-hidden="true" /> Convidar
    </button>
  )

  return (
    <section className="grp" aria-label="Personagens da mesa">
      <header className="grp-head">
        <h2 className="grp-title">{group.name}</h2>
        {party.length > 0 && <span className="muted small">{party.length === 1 ? '1 personagem' : `${party.length} personagens`}</span>}
      </header>
      {!system && <p className="notice small">Este grupo ainda não tem sistema. Escolha um no Início da Mesa para ter atributos e perícias.</p>}
      {all.length === 0 ? (
        readOnly ? (
          <p className="muted small">Nenhum personagem nesta mesa.</p>
        ) : (
          <>
            <p className="muted">Quem joga? Ponha todos de uma vez; a ficha de cada um se completa depois.</p>
            <AddCharacters />
            <div className="grp-or">
              <p className="muted small">Ou mande o convite, e cada jogador cria o seu pelo celular.</p>
              {convite}
            </div>
          </>
        )
      ) : (
        <>
          {party.length > 0 ? (
            <ul className="grp-list">
              {party.map((s) => (
                <PersonRow key={s.id} sheet={s} onOpen={onOpen} />
              ))}
            </ul>
          ) : (
            <p className="muted small">Ainda não há personagem de jogador.</p>
          )}
          {!readOnly && (
            <div className="grp-acts">
              <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
                <Plus size={16} aria-hidden="true" /> Pôr personagens
              </button>
              {convite}
            </div>
          )}
          {npcs.length > 0 && (
            <Fold id="grupo-npcs" title={`Do mestre: ${npcs.length === 1 ? '1 personagem' : `${npcs.length} personagens`}`} defaultOpen={party.length === 0}>
              <ul className="grp-list">
                {npcs.map((s) => (
                  <PersonRow key={s.id} sheet={s} onOpen={onOpen} />
                ))}
              </ul>
            </Fold>
          )}
        </>
      )}
      {adding && <AddCharactersDialog onClose={() => setAdding(false)} />}
    </section>
  )
}

/** O rosto, o nome, quem joga e a vida: a linha inteira abre a ficha. */
function PersonRow({ sheet: s, onOpen }: { sheet: Sheet; onOpen: (id: string) => void }) {
  const { universe } = useWorkspace()
  const system = universe.systems.find((x) => x.id === s.systemId)
  const pool = system?.features.resources ? system.resources.find(isPool) : undefined
  const life = pool && (s.resources[pool.id] ?? { current: pool.default, max: pool.default })
  const pct = life && life.max > 0 ? Math.max(0, Math.min(100, (life.current / life.max) * 100)) : null
  const values = (system?.resources ?? []).filter((r) => !isPool(r)).slice(0, 1)
  const about = [s.role === 'pj' ? s.player : '', ...(system?.fields ?? []).map((f) => s.fields[f]?.trim() ?? '')].filter(Boolean).slice(0, 2).join(' · ')
  return (
    <li>
      <button type="button" className="grp-row" onClick={() => onOpen(s.id)}>
        <Rosto ficha={{ id: s.entityId ?? s.id, name: s.name, kind: 'personagem', image: s.image ?? universe.entities.find((e) => e.id === s.entityId)?.image }} size="m" />
        <span className="grp-who">
          <strong className="grp-name">{s.name || 'Sem nome'}</strong>
          {about && <span className="grp-about">{about}</span>}
          {s.conditions.length > 0 && <span className="grp-about grp-cond">{s.conditions.join(', ')}</span>}
        </span>
        {(life || values.length > 0) && (
          <span className="grp-vitals tabular">
            <span>{[life && `${pool.abbr} ${life.current}/${life.max}`, ...values.map((r) => `${r.abbr} ${(s.resources[r.id] ?? { current: r.default }).current}`)].filter(Boolean).join(' · ')}</span>
            {pct !== null && (
              <span className={`tq-hp${pct <= 25 ? ' is-low' : ''}`} aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
              </span>
            )}
          </span>
        )}
        <ChevronRight size={16} aria-hidden="true" className="grp-go" />
      </button>
    </li>
  )
}

/** A mesma lista de nomes numa janela (no celular, com o grupo já montado; no computador, “Vários de uma vez”). */
export function AddCharactersDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Pôr personagens" size="sm" about="Um nome por linha. Cada um ganha a ficha de jogo e a ficha no Mundo." onClose={onClose}>
      <AddCharacters onDone={onClose} />
    </Modal>
  )
}

const blank = (): NewCharacter => ({ name: '', player: '' })

function AddCharacters({ onDone }: { onDone?: () => void }) {
  const { universe, undoable, toast } = useWorkspace()
  const { group, system } = useRpg()
  const [role, setRole] = useState<Sheet['role']>('pj')
  const [rows, setRows] = useState<NewCharacter[]>(() => [blank(), blank(), blank()])
  const form = useRef<HTMLFormElement>(null)
  const count = rows.filter((r) => r.name.trim()).length

  // Sempre sobra uma linha em branco no fim, até o limite.
  const grown = (list: NewCharacter[]) => (list.length < MAX_NEW && list.at(-1)?.name.trim() ? [...list, blank()] : list)
  const edit = (i: number, change: Partial<NewCharacter>) => setRows((list) => grown(list.map((r, k) => (k === i ? { ...r, ...change } : r))))

  const create = () => {
    const { added, repeated } = addCharacters(universe, group.id, system ?? null, role, rows)
    const already = repeated.length ? ` ${repeated.join(', ')} já ${repeated.length === 1 ? 'estava' : 'estavam'} na mesa.` : ''
    if (!added.length) {
      toast(already.trim())
      return
    }
    undoable(`${added.length === 1 ? `${added[0]} entrou` : `${added.length} personagens entraram`} na mesa.${already}`, (u) => addCharacters(u, group.id, system ?? null, role, rows).universe)
    setRows([blank(), blank(), blank()])
    onDone?.()
  }

  return (
    <form
      ref={form}
      className="grp-add"
      onSubmit={(e) => {
        e.preventDefault()
        if (count) create()
      }}
      onKeyDown={(e) => {
        // Enter anda para o próximo campo: quem escreve a lista não cria o grupo pela metade.
        if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement) || e.nativeEvent.isComposing) return
        e.preventDefault()
        const fields = [...(form.current?.querySelectorAll<HTMLElement>('input, button[type=submit]') ?? [])]
        fields[fields.indexOf(e.target) + 1]?.focus()
      }}
    >
      <div className="segmented quick-role" role="radiogroup" aria-label="De quem é">
        {(
          [
            ['pj', 'De jogador'],
            ['npc', 'NPC do mestre'],
          ] as const
        ).map(([r, label]) => (
          <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)}>
            {label}
          </button>
        ))}
      </div>
      <ul className={`grp-add-rows${role === 'npc' ? ' is-npc' : ''}`}>
        {rows.map((r, i) => (
          <li key={i}>
            <input
              className="input"
              aria-label={`Personagem ${i + 1}`}
              placeholder={i === 0 ? 'Personagem' : 'Mais um…'}
              value={r.name}
              autoComplete="off"
              onChange={(e) => edit(i, { name: e.target.value })}
              onPaste={(e) => {
                const list = parseNames(e.clipboardData.getData('text'))
                if (list.length < 2) return
                e.preventDefault()
                setRows((old) => grown([...old.slice(0, i), ...list, ...old.slice(i + 1).filter((x) => x.name.trim())].slice(0, MAX_NEW)))
              }}
            />
            {role === 'pj' && <input className="input" aria-label={`Quem joga ${i + 1}`} placeholder="Quem joga" value={r.player} autoComplete="off" onChange={(e) => edit(i, { player: e.target.value })} />}
          </li>
        ))}
      </ul>
      <button type="submit" className="btn btn-primary" disabled={!count}>
        <Plus size={16} aria-hidden="true" /> {count > 1 ? `Criar ${count} personagens` : 'Criar personagem'}
      </button>
    </form>
  )
}
