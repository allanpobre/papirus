import { Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { mergeEntities, usageOf, usageTotal, type Usage } from '../logic/mergeEntities'
import { kindLabel } from '../model/labels'
import type { Entity } from '../model/schema'
import { useWorkspace } from '../state/workspace'
import { Modal } from '../ui/Modal'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** O que a ficha tem pendurado, em palavras ("3 ligações, 2 cenas"). */
function usageText(u: Usage): string {
  const parts = [
    u.relations && plural(u.relations, 'ligação', 'ligações'),
    u.scenes && plural(u.scenes, 'cena', 'cenas'),
    u.events && plural(u.events, 'data', 'datas'),
    u.facts && plural(u.facts, 'fato', 'fatos'),
    u.knowledge && `${u.knowledge} em “Quem sabe o quê”`,
    u.maps && plural(u.maps, 'mapa', 'mapas'),
    u.sheets && plural(u.sheets, 'ficha de jogo', 'fichas de jogo'),
    u.children && plural(u.children, 'ficha dentro dela', 'fichas dentro dela'),
  ].filter(Boolean)
  return parts.length ? parts.join(', ') : 'Nada ligado a ela'
}

/**
 * Juntar duas fichas que são a mesma: a pessoa escolhe qual fica; a outra entra nela (ligações, cenas, datas, fatos,
 * mapa, ficha de jogo e o resto), o nome dela vira apelido e o que estava escrito não se perde. Desfaz pelo aviso e,
 * depois, pela Lixeira (30 dias).
 */
export function MergeDialog({ a, b, onClose }: { a: Entity; b: Entity; onClose: () => void }) {
  const { universe, undoable } = useWorkspace()
  const usage = useMemo(() => ({ [a.id]: usageOf(universe, a.id), [b.id]: usageOf(universe, b.id) }), [universe, a.id, b.id])
  // Sugestão: fica a que já tem mais vida no mundo (ligações, cenas…) e, empatando, a que tem mais texto.
  const weight = (e: Entity) => usageTotal(usage[e.id]) * 1000 + e.summary.length + e.description.length
  const [keepId, setKeepId] = useState(() => (weight(b) > weight(a) ? b.id : a.id))
  const keep = keepId === a.id ? a : b
  const drop = keepId === a.id ? b : a
  const plan = useMemo(() => mergeEntities(universe, keep.id, drop.id), [universe, keep.id, drop.id])

  const confirm = () => {
    if (!plan) return
    undoable(`“${drop.name}” foi juntada em “${keep.name}”. Ela fica 30 dias na Lixeira, em Ajustes.`, (u) => mergeEntities(u, keep.id, drop.id)?.universe ?? u)
    onClose()
  }

  const moved = plan ? usageText(plan.summary.moved) : ''

  return (
    <Modal
      title="Juntar fichas"
      onClose={onClose}
      size="md"
      about="Junta duas fichas que são a mesma: as ligações, as cenas e o resto de uma passam para a outra."
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" disabled={!plan} onClick={confirm}>
            Juntar
          </button>
        </>
      }
    >
      <div className="merge-dialog">
        <p className="muted small">Qual das duas fica? A outra entra nela: o que está ligado a ela passa para a que fica, e o nome dela vira apelido. Nada do que foi escrito se perde.</p>
        <div className="merge-choices" role="radiogroup" aria-label="Quem fica">
          {[a, b].map((e) => (
            <button key={e.id} type="button" role="radio" aria-checked={keepId === e.id} className={`merge-choice${keepId === e.id ? ' is-on' : ''}`} onClick={() => setKeepId(e.id)}>
              <strong>{e.name}</strong>
              <span className="tiny muted">{kindLabel(e.kind)}</span>
              <span className="small">{e.summary.trim() || 'Sem resumo'}</span>
              <span className="tiny muted">{usageText(usage[e.id])}</span>
              {keepId === e.id && <Check size={16} className="merge-check" aria-hidden="true" />}
            </button>
          ))}
        </div>
        {plan ? (
          <ul className="merge-plan small" aria-label="O que vai acontecer">
            <li>
              Fica <strong>{keep.name}</strong>, com “{drop.name}” como apelido.
            </li>
            {moved !== 'Nada ligado a ela' && (
              <li>
                Passam para ela: {moved}.
              </li>
            )}
            {plan.summary.repeated > 0 && <li>{plural(plan.summary.repeated, 'ligação repetida vira', 'ligações repetidas viram')} uma só.</li>}
            {plan.summary.between > 0 && <li>{plural(plan.summary.between, 'ligação entre as duas some', 'ligações entre as duas somem')} (uma ficha não se liga a ela mesma).</li>}
            <li>
              “{drop.name}” fica 30 dias na Lixeira, de onde dá para recuperar. Logo depois de juntar, o aviso também tem “Desfazer”.
            </li>
          </ul>
        ) : (
          <p className="small" role="alert">
            Não consegui juntar essas duas sem deixar referências soltas. Nada foi mudado.
          </p>
        )}
      </div>
    </Modal>
  )
}
