import { useMemo, useState } from 'react'
import { isLetterDay, letterKey, letterSeen, weekLetter } from '../logic/weekLetter'
import { todayKey } from '../logic/stats'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'

/**
 * A sua semana, nas Boas-vindas: no primeiro acesso de cada domingo, o que nasceu no universo nos últimos 7 dias.
 * Um toque em "Entendi" tira o cartão até o próximo domingo. Sem nada na semana, o cartão não aparece.
 */
export function WeekLetterCard() {
  const { universe } = useWorkspace()
  const key = letterKey(universe.id)
  const [seen, setSeen] = useState(() => letterSeen(recall(key)))
  const letter = useMemo(() => (isLetterDay() ? weekLetter(universe) : null), [universe])

  if (seen || !letter) return null
  return (
    <section className="arrival-week" aria-label="A sua semana">
      <h3 className="arrival-h">A sua semana</h3>
      <ul className="arrival-week-list">
        {letter.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <button
        type="button"
        className="arrival-look"
        onClick={() => {
          remember(key, todayKey())
          setSeen(true)
        }}
      >
        Entendi
      </button>
    </section>
  )
}
