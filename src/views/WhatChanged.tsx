import { ChevronRight, RotateCcw, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAccount } from '../account/auth'
import { afterOf, collapseDiff, diffCount, fieldChanges, viaNote, whoLine, wordDiff, type DiffPart } from '../logic/changes'
import { deviceKind } from '../logic/device'
import { KIND_NAME, restoreTrash, revertTo, timeAgo } from '../logic/history'
import { shortName } from '../share/sharing'
import { useWorkspace, type View } from '../state/workspace'
import { Modal } from '../ui/Modal'

const OPENS: Record<string, View> = { scenes: 'escrever', entities: 'fichas', sessions: 'rpg', seeds: 'tramas', events: 'timeline', inbox: 'inbox' }
const ACTION: Record<string, string> = { criou: 'criou', editou: 'editou', apagou: 'apagou', recuperou: 'recuperou', voltou: 'voltou atrás em' }

const dayFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' })
/** "Hoje", "Ontem" ou "12 de dezembro". */
function dayLabel(iso: string, now = new Date()): string {
  const d = new Date(iso)
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(now) - start(d)) / 86400000)
  return diff === 0 ? 'Hoje' : diff === 1 ? 'Ontem' : dayFmt.format(d)
}

/** O texto com as mudanças e um pouco em volta; "Mostrar o texto todo" abre o resto. */
export function DiffBox({ parts }: { parts: DiffPart[] }) {
  const [full, setFull] = useState(false)
  const short = useMemo(() => collapseDiff(parts), [parts])
  const folded = short.some((p, i) => p.text !== parts[i]?.text)
  return (
    <div>
      <Diff parts={full ? parts : short} />
      {folded && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFull((f) => !f)}>
          {full ? 'Mostrar só o que mudou' : 'Mostrar o texto todo'}
        </button>
      )}
    </div>
  )
}

/** Palavras que entraram (sublinhadas) e saíram (riscadas): nunca só pela cor, e com aviso para quem ouve a tela. */
function Diff({ parts }: { parts: DiffPart[] }) {
  return (
    <p className="change-diff">
      {parts.map((p, i) =>
        p.type === 'igual' ? (
          <span key={i}>{p.text}</span>
        ) : p.type === 'entrou' ? (
          <ins key={i}>
            <span className="sr-only">[entrou: </span>
            {p.text}
            <span className="sr-only">]</span>
          </ins>
        ) : (
          <del key={i}>
            <span className="sr-only">[saiu: </span>
            {p.text}
            <span className="sr-only">]</span>
          </del>
        ),
      )}
    </p>
  )
}

type Item = { id: string } & Record<string, unknown>

/** O que ficou diferente entre dois estados do mesmo item: as palavras do texto da cena e, campo a campo, o resto. */
export function Comparison({ kind, before, after, empty }: { kind: string; before: Item; after: Item; empty?: string }) {
  const text = kind === 'scenes' ? wordDiff(String(before.text ?? ''), String(after.text ?? '')) : null
  const hasText = !!text && text.some((p) => p.type !== 'igual')
  const { changes, others } = fieldChanges(before, after)
  const n = text ? diffCount(text) : null
  return (
    <>
      {hasText && text && (
        <div>
          <p className="small change-count">
            Texto: <strong>+{n!.entrou}</strong> palavras que entraram, <strong>−{n!.saiu}</strong> que saíram
          </p>
          <DiffBox parts={text} />
        </div>
      )}
      {changes.length > 0 && (
        <dl className="change-fields">
          {changes.map((c) => (
            <div key={c.name}>
              <dt>{c.name}</dt>
              <dd>
                {c.diff ? (
                  <DiffBox parts={c.diff} />
                ) : (
                  <>
                    <del>
                      <span className="sr-only">Antes: </span>
                      {c.before}
                    </del>{' '}
                    <ins>
                      <span className="sr-only">Depois: </span>
                      {c.after}
                    </ins>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {!hasText && !changes.length && <p className="small muted">{empty ?? `Só mudou algo que não aparece aqui${others ? ` (${others === 1 ? 'um detalhe' : `${others} detalhes`})` : ''}, como a ordem ou uma ligação.`}</p>}
      {(hasText || changes.length > 0) && others > 0 && <p className="tiny muted">E mais {others === 1 ? 'um detalhe' : `${others} detalhes`} que não aparecem aqui.</p>}
    </>
  )
}

/** O que cada mudança trouxe: as palavras da cena, ou campo a campo, e as saídas (voltar, abrir, recuperar). */
function ChangeDetail({ index, onOpen }: { index: number; onOpen?: () => void }) {
  const { universe, update, toast, go, readOnly } = useWorkspace()
  const { user } = useAccount()
  const me = user?.email ? shortName(user.email) : null
  const h = universe.history[index]!
  const view = OPENS[h.kind]
  const exists = (universe[h.kind as 'scenes'] as { id: string }[] | undefined)?.some((x) => x.id === h.recordId) ?? false
  const before = h.before as Item | null
  const after = h.action === 'editou' || h.action === 'voltou' ? afterOf(universe, index) : null
  const trashed = h.action === 'apagou' ? universe.trash.find((t) => t.records[h.kind as 'scenes']?.some((r) => r.id === h.recordId)) : undefined

  let body
  if (h.action === 'criou') body = <p className="small muted">Item novo, criado neste momento.</p>
  else if (h.action === 'recuperou') body = <p className="small muted">Voltou da lixeira.</p>
  else if (h.action === 'apagou') body = <p className="small muted">{trashed ? 'Está na lixeira por 30 dias; dá para recuperar.' : 'Foi para a lixeira (ou já foi apagado de vez).'}</p>
  else if (!before) body = <p className="small muted">Esta mudança é antiga: o app só guarda como o item era nas mudanças mais recentes.</p>
  else if (!after) body = <p className="small muted">Este item já não está no universo.</p>
  else body = <Comparison kind={h.kind} before={before} after={after} />

  return (
    <div className="change-detail">
      {body}
      <div className="change-actions">
        {view && exists && h.action !== 'apagou' && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              onOpen?.()
              go(view, h.recordId)
            }}
          >
            Abrir {KIND_NAME[h.kind]?.replace(/^(a|o) /, '') ?? 'item'}
          </button>
        )}
        {!readOnly && before && h.action !== 'apagou' && h.action !== 'criou' && h.action !== 'recuperou' && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            title="Volta o item para como estava antes desta mudança"
            onClick={() => {
              update((u) => revertTo(u, h.id, me, deviceKind()))
              toast(`“${h.label}” voltou a como estava.`)
            }}
          >
            <Undo2 size={14} aria-hidden="true" /> Voltar a como estava
          </button>
        )}
        {!readOnly && trashed && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              update((u) => restoreTrash(u, trashed.id, me, deviceKind()))
              toast(`“${trashed.label}” voltou.`)
            }}
          >
            <RotateCcw size={14} aria-hidden="true" /> Recuperar
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * O que mudou no universo, do mais novo para o mais velho: quem, de que aparelho e quando; ao tocar, o que mudou
 * de verdade (as palavras da cena, ou campo a campo). `focusId` abre já uma mudança (a do aviso).
 */
export function ChangesList({ focusId = null, onOpen }: { focusId?: string | null; onOpen?: () => void }) {
  const { universe } = useWorkspace()
  const { user } = useAccount()
  const me = user?.email ? shortName(user.email) : null
  const [limit, setLimit] = useState(30)
  const [open, setOpen] = useState<Set<string>>(() => new Set(focusId ? [focusId] : []))
  const focused = useRef<HTMLLIElement | null>(null)
  useEffect(() => {
    focused.current?.scrollIntoView?.({ block: 'nearest' })
  }, [])
  const entries = universe.history.slice(0, limit)
  if (!entries.length) return <p className="small">Nada ainda. As mudanças aparecem aqui conforme você (e quem mais edita) mexe no universo.</p>

  const toggle = (id: string) =>
    setOpen((o) => {
      const n = new Set(o)
      if (!n.delete(id)) n.add(id)
      return n
    })
  const groups: { day: string; rows: number[] }[] = []
  entries.forEach((h, i) => {
    const day = dayLabel(h.at)
    const last = groups[groups.length - 1]
    if (last?.day === day) last.rows.push(i)
    else groups.push({ day, rows: [i] })
  })

  return (
    <div className="changes">
      {groups.map((g) => (
        <section key={g.day} aria-label={g.day}>
          <h3 className="changes-day">{g.day}</h3>
          <ul className="changes-list">
            {g.rows.map((i) => {
              const h = entries[i]!
              const isOpen = open.has(h.id)
              const via = viaNote(h)
              return (
                <li key={h.id} className={`change${isOpen ? ' is-open' : ''}`} ref={h.id === focusId ? focused : undefined}>
                  <button type="button" className="change-head" aria-expanded={isOpen} onClick={() => toggle(h.id)}>
                    <ChevronRight className="change-chev" size={16} aria-hidden="true" />
                    <span className="change-text">
                      <span>
                        {whoLine(h, me)} {ACTION[h.action]} {KIND_NAME[h.kind] ?? 'o item'} <strong>{h.label}</strong>
                      </span>
                      <span className="muted tiny">
                        {via ? `${via} · ` : ''}
                        {timeAgo(h.at)}
                      </span>
                    </span>
                  </button>
                  {isOpen && <ChangeDetail index={i} onOpen={onOpen} />}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {universe.history.length > limit && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLimit(limit + 50)}>
          Mostrar mais
        </button>
      )}
    </div>
  )
}

/** A janela do aviso "Ver o que mudou". */
export function ChangesModal({ focusId, onClose }: { focusId: string | null; onClose: () => void }) {
  return (
    <Modal title="O que mudou" onClose={onClose} size="lg" about="Quem mudou o quê, de que aparelho e quando. Toque numa mudança para ver as palavras que entraram e saíram.">
      <ChangesList focusId={focusId} onOpen={onClose} />
    </Modal>
  )
}
