import { useMemo, useState } from 'react'
import { freshStart, isYearReviewTime, SMALL_GOALS, yearKey, yearReview } from '../logic/seasons'
import { todayKey } from '../logic/stats'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Rosto } from '../ui/Rosto'
import { DayCard } from './DayCard'

const freshKey = (universeId: string) => `recomeco:${universeId}`

/**
 * Recomeço (plano 11, fase 13): na primeira abertura de um mês novo, ou ao voltar depois de uma pausa longa, o
 * Início oferece uma meta pequena. Sem cobrar a pausa: "Agora não" deixa tudo como estava.
 */
export function FreshStartCard({ lastSeen }: { lastSeen: string | null }) {
  const { universe, update, readOnly, toast } = useWorkspace()
  const kind = useMemo(() => freshStart(lastSeen), [lastSeen])
  const [done, setDone] = useState<string | null>(null)
  // Respondido hoje (com a meta ou com "Agora não"): não pergunta de novo ao voltar ao Início.
  const [hidden, setHidden] = useState(() => recall(freshKey(universe.id)) === todayKey())
  const answered = () => remember(freshKey(universe.id), todayKey())
  if (readOnly || !kind || hidden) return null
  if (done) {
    return (
      <DayCard title="Recomeço" hint={done} className="arrival-season" done>
        <p role="status">{done}</p>
      </DayCard>
    )
  }
  const goal = universe.settings.dailyWordGoal
  return (
    <DayCard title="Recomeço" hint={kind === 'mes' ? 'Começo de mês: quer uma meta pequena?' : 'Que bom que você voltou. Quer uma meta pequena?'} className="arrival-season">
      <h3 className="arrival-h">{kind === 'mes' ? 'Começo de mês' : 'Que bom que você voltou'}</h3>
      <p>{kind === 'mes' ? 'Quer escolher uma meta pequena para os próximos dias?' : 'Sem pressa. Quer uma meta pequena para recomeçar?'}</p>
      <div className="arrival-season-goals" role="group" aria-label="Meta por dia">
        {SMALL_GOALS.map((n) => (
          <button
            key={n}
            type="button"
            className="arrival-season-goal"
            aria-pressed={goal === n}
            onClick={() => {
              update((u) => ({ ...u, settings: { ...u.settings, dailyWordGoal: n } }))
              answered()
              toast(`Meta: ${n} palavras por dia`)
              setDone(`Combinado: ${n} palavras por dia. Dá para mudar em Ajustes.`)
            }}
          >
            {n} palavras
          </button>
        ))}
      </div>
      <button type="button" className="arrival-look" onClick={() => {
          answered()
          setHidden(true)
        }}
      >
        Agora não
      </button>
    </DayCard>
  )
}

/** A retrospectiva do ano, em dezembro: "O ano de <universo>", uma vez por ano e por universo. Tudo no aparelho. */
export function YearReviewCard() {
  const { universe, readOnly } = useWorkspace()
  const [year] = useState(() => new Date().getFullYear())
  const key = yearKey(universe.id, year)
  const [seen, setSeen] = useState(() => recall(key) !== null)
  const review = useMemo(() => (isYearReviewTime() ? yearReview(universe) : null), [universe])
  if (readOnly || seen || !review) return null
  const faces = review.faceIds.map((id) => universe.entities.find((e) => e.id === id)).filter((e) => !!e)
  return (
    <DayCard title={`O ano de ${universe.name}`} hint={review.lines[0]} className="arrival-season arrival-year">
      <h3 className="arrival-h">O ano de {universe.name}</h3>
      <ul className="arrival-week-list">
        {review.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {faces.length > 0 && (
        <div className="arrival-faces" role="img" aria-label={`Quem mais apareceu: ${faces.map((e) => e.name || 'Sem nome').join(', ')}`}>
          {faces.map((e) => (
            <Rosto key={e.id} ficha={e} size="m" />
          ))}
        </div>
      )}
      {review.quote && <blockquote className="arrival-year-quote">“{review.quote}”</blockquote>}
      <button
        type="button"
        className="arrival-look"
        onClick={() => {
          remember(key, '1')
          setSeen(true)
        }}
      >
        Entendi
      </button>
    </DayCard>
  )
}
