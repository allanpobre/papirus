import { useEffect, useMemo, useState } from 'react'
import { caredKey, careTasks, isCareDay } from '../logic/care'
import { shortName } from '../logic/dayClose'
import { todayKey } from '../logic/stats'
import { recall } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { onClosedCare, openCare } from './careEvents'

/**
 * O convite de cuidar do mundo, no Início (plano 11, fase 7b): abre "Dez minutos por …" (`CareDialog`). No dia escolhido
 * em Ajustes vem em destaque; quem já cuidou hoje só o vê de novo amanhã.
 */
export function CareCard() {
  const { universe, readOnly, prefs } = useWorkspace()
  const [cared, setCared] = useState(() => recall(caredKey(universe.id)) === todayKey())
  useEffect(() => onClosedCare(() => setCared(recall(caredKey(universe.id)) === todayKey())), [universe.id])
  const some = useMemo(() => careTasks(universe).length > 0, [universe])
  const today = isCareDay(prefs.cuidar)
  if (readOnly || cared || !some) return null
  return (
    <section className={`arrival-care${today ? ' is-today' : ' is-line'}`} aria-label="Cuidar do mundo">
      <h3 className="arrival-h">{today ? `Hoje é dia de cuidar de ${shortName(universe)}` : 'Cuidar do mundo'}</h3>
      <p>{today ? 'Dez minutos, três coisas pequenas, uma por vez. Nada é feito sem o seu toque.' : 'Dez minutos, três coisas pequenas.'}</p>
      <button type="button" className={today ? 'arrival-season-goal' : 'arrival-look'} onClick={openCare}>
        Começar
      </button>
    </section>
  )
}
