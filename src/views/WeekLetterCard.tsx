import { useMemo, useState } from 'react'
import { dailyQuestions } from '../logic/dailyQuestion'
import { isLetterDay, letterKey, letterSeen, weekLetter } from '../logic/weekLetter'
import { todayKey } from '../logic/stats'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { DayCard } from './DayCard'

/**
 * A sua semana, no Início: no primeiro acesso de cada domingo, o que nasceu no universo nos últimos 7 dias.
 * Um toque em "Entendi" tira o cartão até o próximo domingo. Sem nada na semana, o cartão não aparece.
 */
export function WeekLetterCard() {
  const { universe } = useWorkspace()
  const key = letterKey(universe.id)
  const [seen, setSeen] = useState(() => letterSeen(recall(key)))
  const letter = useMemo(() => (isLetterDay() ? weekLetter(universe) : null), [universe])
  // Por onde começar: a ficha mais citada que ainda não tem resumo (a mesma regra da Pergunta do dia).
  const start = useMemo(() => (letter ? dailyQuestions(universe)[0]?.name : undefined), [letter, universe])

  if (seen || !letter) return null
  return (
    <DayCard title="A sua semana" hint={letter.lines[0]} className="arrival-week">
      <h3 className="arrival-h">A sua semana</h3>
      <ul className="arrival-week-list">
        {letter.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {start && <p className="arrival-week-start">Por onde começar: {start}, que ainda não tem resumo.</p>}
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
    </DayCard>
  )
}
