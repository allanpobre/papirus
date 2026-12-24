import { useEffect, useState } from 'react'
import { challengesDone, earnedMedals, levelFor } from '../logic/play'
import { totalWritten } from '../shell/usePlay'
import { wordsHistory } from '../social/dailyWords'
import { useWorkspace } from '../state/workspace'
import { Modal } from '../ui/Modal'

/** Nível de escritor e medalhas (em "Seu ritmo"; os dias seguidos ficam no calendário). Só as conquistadas: as outras são surpresa. */
export function ProgressSection() {
  const { universe, library, prefs, setPref, toast } = useWorkspace()
  const [total, setTotal] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    let off = false
    void totalWritten(library, universe).then((n) => !off && setTotal(n))
    return () => {
      off = true
    }
  }, [library, universe])
  if (total === null || prefs.medalhas === false) return null
  const level = levelFor(total)
  const stats = { totalWords: total, history: wordsHistory(), goal: universe.settings.dailyWordGoal, challengesDone: challengesDone(), entities: universe.entities.length }
  const got = earnedMedals(stats)
  const pct = level.to ? ((total - level.from) / (level.to - level.from)) * 100 : 100

  return (
    <div className="play-progress" role="group" aria-label="Seu progresso">
      <div className="play-level">
        <span className="play-level-n" aria-hidden="true">
          {level.n}
        </span>
        <span>
          <strong>{level.name}</strong>
          <span className="muted small"> · nível {level.n}</span>
          <br />
          <span className="muted small tabular">
            {total.toLocaleString('pt-BR')} palavras{level.to ? ` · faltam ${(level.to - total).toLocaleString('pt-BR')} para o próximo` : ''}
          </span>
        </span>
      </div>
      <span className="resource-bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </span>
      {got.length > 0 && (
        <button type="button" className="play-medals" onClick={() => setOpen(true)} aria-label={`Suas medalhas: ${got.length}. Ver`}>
          <span className="play-medals-row" aria-hidden="true">
            {got.slice(-6).map((m) => (
              <span key={m.id}>{m.emoji}</span>
            ))}
          </span>
          <span className="small">{got.length === 1 ? '1 medalha' : `${got.length} medalhas`}</span>
        </button>
      )}
      {open && (
        <Modal
          title="Medalhas"
          size="sm"
          onClose={() => setOpen(false)}
          help="medalhas"
          footer={
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setPref('medalhas', false)
                setOpen(false)
                toast('Medalhas e nível desligados. Para voltar: Ajustes e dados, Escrita.', { action: { label: 'Desfazer', run: () => setPref('medalhas', true) } })
              }}
            >
              Desligar medalhas e nível
            </button>
          }
        >
          <ul className="play-medal-list" data-autofocus="" tabIndex={-1}>
            {got.map((m) => (
              <li key={m.id}>
                <span className="play-medal-emoji" aria-hidden="true">
                  {m.emoji}
                </span>
                <span>
                  <strong>{m.name}</strong>
                  <span className="muted small">{m.did}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="muted small">As outras vêm como surpresa.</p>
        </Modal>
      )}
    </div>
  )
}
