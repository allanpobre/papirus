import { useMemo, useState } from 'react'
import { answerQuestion, dailyQuestions, markAsked, readAsked } from '../logic/dailyQuestion'
import { todayKey } from '../logic/stats'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { DayCard } from './DayCard'

/** O dia em que a pergunta já foi respondida ou pulada: é uma por dia, mesmo voltando ao Início várias vezes. */
const doneKey = (universeId: string) => `pergunta-dia:${universeId}`
const askedKey = (universeId: string) => `pergunta:${universeId}`

/**
 * A Pergunta do dia, no Início: uma pergunta do próprio mundo, "Responder", "Outra pergunta" ou "Pular".
 * A resposta vira o resumo da ficha (se estiver vazio) e conta como um passo do dia. Pergunta respondida ou pulada
 * não volta por 30 dias. Some quando não há o que perguntar.
 */
export function DailyQuestionCard() {
  const { universe, update, toast, readOnly, prefs } = useWorkspace()
  const [asked, setAsked] = useState(() => readAsked(recall(askedKey(universe.id))))
  const questions = useMemo(() => dailyQuestions(universe, asked), [universe, asked])
  const [at, setAt] = useState(0)
  const [answer, setAnswer] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const [answeredToday] = useState(() => recall(doneKey(universe.id)) === todayKey())

  if (readOnly || prefs.pergunta === false) return null
  if (done) {
    return (
      <DayCard title="Pergunta do dia" hint={done} className="arrival-question" done>
        <h3 className="arrival-h">Pergunta do dia</h3>
        <p className="arrival-question-done" role="status">
          {done}
        </p>
      </DayCard>
    )
  }
  if (answeredToday || !questions.length) return null
  const q = questions[at % questions.length]

  const close = (message: string) => {
    const next = markAsked(asked, q.entityId)
    remember(askedKey(universe.id), JSON.stringify(next))
    remember(doneKey(universe.id), todayKey())
    setAsked(next)
    setAnswer('')
    setAt(0)
    setDone(message)
  }

  return (
    <DayCard title="Pergunta do dia" hint={q.text} className="arrival-question">
      <h3 className="arrival-h">Pergunta do dia</h3>
      <label className="arrival-question-text" htmlFor="pergunta-do-dia">
        {q.text}
      </label>
      <textarea id="pergunta-do-dia" className="arrival-question-input" rows={2} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Escreva do seu jeito" />
      <div className="arrival-question-actions">
        <button
          type="button"
          className="arrival-question-go"
          disabled={!answer.trim()}
          onClick={() => {
            update((u) => answerQuestion(u, q.entityId, answer))
            toast(`Guardado na ficha de ${q.name}.`)
            close(`Guardado na ficha de ${q.name}. Um passo a mais para hoje.`)
          }}
        >
          Responder
        </button>
        {questions.length > 1 && (
          <button
            type="button"
            className="arrival-look"
            onClick={() => {
              setAnswer('')
              setAt((n) => n + 1)
            }}
          >
            Outra pergunta
          </button>
        )}
        <button type="button" className="arrival-look" onClick={() => close('Tudo bem, fica para outro dia.')}>
          Pular
        </button>
      </div>
    </DayCard>
  )
}
