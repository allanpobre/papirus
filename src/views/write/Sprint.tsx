import { Timer, X } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { playKey, unlockAudio } from '../../editor/keySounds'
import { useWorkspace } from '../../state/workspace'
import { newSprint, setSprint as set, sprintGain, sprintNow, subscribeSprint as subscribe } from './sprintClock'
import { num } from '../../logic/text'

const OPTIONS = [10, 15, 25] as const
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** `quiet`: só aparece com um sprint correndo (a página do celular; começar mora nas Ferramentas da cena). */
export function SprintButton({ quiet = false }: { quiet?: boolean }) {
  const { universe, toast, prefs } = useWorkspace()
  const sprint = useSyncExternalStore(subscribe, sprintNow)
  const [open, setOpen] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const mine = sprint && sprint.universeId === universe.id ? sprint : null
  const gained = mine ? sprintGain(universe, mine) : 0

  useEffect(() => {
    if (!mine) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [mine])

  useEffect(() => {
    if (!mine || now < mine.endsAt) return
    set(null)
    toast(`Sprint de ${mine.minutes} min: ${gained === 1 ? '1 palavra' : `${num(gained)} palavras`}.${gained >= mine.minutes * 20 ? ' Belo ritmo!' : ''}`)
    if (prefs.keySound !== 'nenhum') playKey(prefs.keySound, 'enter')
  }, [mine, now, gained, toast, prefs.keySound])

  if (mine) {
    return (
      <span className="sprint is-running" role="timer" aria-label={`Sprint: faltam ${mmss(mine.endsAt - now)}, ${gained} palavras`}>
        <Timer size={14} aria-hidden="true" /> {mmss(mine.endsAt - now)} · +{num(gained)}
        <button type="button" className="btn-icon btn-xs" aria-label="Parar o sprint" title="Parar o sprint" onClick={() => set(null)}>
          <X size={12} />
        </button>
      </span>
    )
  }
  if (quiet) return null
  return (
    <span className="sprint">
      <button type="button" className="link-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Timer size={14} aria-hidden="true" /> Sprint
      </button>
      {open && (
        <SprintOptions
          onStart={() => {
            setOpen(false)
            setNow(Date.now())
          }}
        />
      )}
    </span>
  )
}

/** Quantos minutos: um toque começa o sprint. */
export function SprintOptions({ onStart }: { onStart: () => void }) {
  const { universe, bookId } = useWorkspace()
  return (
    <span className="sprint-options" role="group" aria-label="Duração do sprint">
      {OPTIONS.map((m) => (
        <button
          key={m}
          type="button"
          className="btn btn-sm"
          onClick={() => {
            unlockAudio()
            set(newSprint(universe, m, bookId))
            onStart()
          }}
        >
          {m} min
        </button>
      ))}
    </span>
  )
}
