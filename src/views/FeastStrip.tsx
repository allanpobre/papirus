import { CalendarHeart } from 'lucide-react'
import { feastsOf } from '../logic/culture'
import { useWorkspace } from '../state/workspace'
import { useMediaQuery } from '../ui/useMediaQuery'

/** "Festas de todo ano", na Linha do tempo: as festas das culturas na ordem do calendário. Some sem festas. */
export function FeastStrip() {
  const { universe, go } = useWorkspace()
  const rows = feastsOf(universe)
  const phone = useMediaQuery('(max-width: 760px)')
  if (!rows.length) return null
  const list = (
    <ul>
      {rows.map((f) => (
        <li key={f.id}>
          <button type="button" className="feast-chip" title={f.about || undefined} onClick={() => go('fichas', f.culture.id)}>
            <strong>{f.name}</strong>
            <span>
              {f.when ? `${f.when} · ` : ''}
              {f.culture.name}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
  // No celular elas abrem com um toque: a linha do tempo vem primeiro.
  if (phone)
    return (
      <details className="feast-strip">
        <summary>
          <CalendarHeart size={14} aria-hidden="true" /> {rows.length === 1 ? '1 festa' : `${rows.length} festas`} de todo ano
        </summary>
        {list}
      </details>
    )
  return (
    <section className="feast-strip" aria-label="Festas de todo ano">
      <h3 className="small">
        <CalendarHeart size={14} aria-hidden="true" /> Festas de todo ano
      </h3>
      {list}
    </section>
  )
}
