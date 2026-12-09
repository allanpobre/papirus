import { useState } from 'react'
import type { Candidate } from '../../logic/detection'
import type { KindGuess } from '../../logic/kindGuess'
import { snippet } from '../../logic/text'
import { KIND_LABEL } from '../../model/labels'
import { ENTITY_KINDS } from '../../model/schema'
import { Select } from '../../ui/bits'
import { EntityPicker } from '../../ui/EntityPicker'

/** Um nome achado no texto: marcar, criar a ficha (com o tipo sugerido, que dá para trocar), dizer que é outro nome de alguém, deixar em aberto ou ignorar. */
export function CandidateRow({
  c,
  checked,
  onCheck,
  onCreate,
  onAlias,
  onIgnore,
  onLater,
}: {
  c: Candidate & { source: string; guess: KindGuess }
  checked: boolean
  onCheck: (v: boolean) => void
  onCreate: (kind: string) => void
  onAlias: (entityId: string) => void
  onIgnore: () => void
  onLater: () => void
}) {
  const [kind, setKind] = useState<string>(c.guess)
  const [aliasing, setAliasing] = useState(false)
  return (
    <li className="candidate">
      <label className="candidate-check">
        <input type="checkbox" checked={checked} onChange={(e) => onCheck(e.target.checked)} />
        <span className="candidate-name">{c.text}</span>
        <span className="muted small">×{c.count}</span>
      </label>
      <p className="candidate-context">{snippet(c.source, c.index, c.index + c.text.length, 50)}</p>
      <div className="candidate-actions">
        {aliasing ? (
          <EntityPicker label={`“${c.text}” é outro nome de…`} value={null} allowCreate={false} onChange={(id) => id && onAlias(id)} />
        ) : (
          <>
            <Select label={`Tipo de ${c.text}`} value={kind} onChange={setKind} options={ENTITY_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
            <span className="muted tiny candidate-guess">pelo texto: {KIND_LABEL[c.guess].toLowerCase()}</span>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onCreate(kind)}>
              Criar ficha
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setAliasing(true)}>
              É outro nome de…
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onLater}>
              Deixar em aberto
            </button>
            <button type="button" className="btn btn-sm btn-ghost" title="Nunca mais sugerir" onClick={onIgnore}>
              Ignorar
            </button>
          </>
        )}
      </div>
    </li>
  )
}
