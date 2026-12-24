import { CheckCircle2, Dices, Feather, KeyRound, X, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { storyWeek, worldPull, type StoryStep } from '../logic/storyWeek'
import { letterSeen } from '../logic/weekLetter'
import { todayKey } from '../logic/stats'
import { universeKind } from '../model/kind'
import type { Scene } from '../model/schema'
import { addScene, bookScenes, storyForNewScene, updateScene } from '../model/universe'
import { recall, remember } from '../state/prefs'
import { useWorkspace, type View } from '../state/workspace'

const LOOK: Record<StoryStep['id'], { icon: LucideIcon; view: View; hint: string }> = {
  prontas: { icon: CheckCircle2, view: 'escrever', hint: 'Abrir' },
  pistas: { icon: KeyRound, view: 'tramas', hint: 'Ver' },
  novas: { icon: Feather, view: 'escrever', hint: 'Abrir' },
  sessoes: { icon: Dices, view: 'rpg', hint: 'Ver' },
}

/** O que o cartão tem a dizer: o que andou na história ou, numa semana só de mundo, alguém para uma cena. */
export function useStoryWeek() {
  const { universe, prefs, bookId, readOnly, hiddenViews } = useWorkspace()
  const key = `puxar-cena:${universe.id}`
  const [seen, setSeen] = useState(() => letterSeen(recall(key)))
  const steps = useMemo(() => (readOnly ? [] : storyWeek(universe, bookScenes(universe, bookId)).filter((s) => !hiddenViews.includes(LOOK[s.id].view))), [universe, bookId, readOnly, hiddenViews])
  // O lembrete da história é de quem veio escrever: nunca de quem veio criar um mundo, nem de uma campanha.
  const forWriter = !readOnly && !seen && !steps.length && prefs.perfil !== 'mundo' && universeKind(universe) !== 'campanha' && !hiddenViews.includes('escrever')
  const pull = useMemo(() => (forWriter ? worldPull(universe) : null), [forWriter, universe])
  const hide = () => {
    remember(key, todayKey())
    setSeen(true)
  }
  return { steps, pull, hide }
}

/** "Esta semana na história", no Início (no celular, em "Ver tudo"): a obra andou, não só as palavras. */
export function StoryWeekCard({ steps, pull, hide, last }: ReturnType<typeof useStoryWeek> & { last?: Scene | null }) {
  const { go, update, bookId } = useWorkspace()
  if (!steps.length && !pull) return null
  const writeWith = (entityId: string) => {
    let id = ''
    update((u) => {
      const [next, scene] = addScene(u, storyForNewScene(u, bookId, last))
      id = scene.id
      return updateScene(next, id, { presentIds: [entityId] })
    })
    go('escrever', id)
  }
  return (
    <section className="home-card home-story-week" aria-label="Esta semana na história">
      <div className="home-first-head">
        <h2 className="section-title">Esta semana na história</h2>
        {pull && (
          <button type="button" className="btn-icon btn-sm" aria-label="Esconder até a semana que vem" title="Esconder até a semana que vem" onClick={hide}>
            <X size={15} />
          </button>
        )}
      </div>
      {steps.length > 0 && (
        <ul className="home-list">
          {steps.map((s) => {
            const { icon: Icon, view, hint } = LOOK[s.id]
            return (
              <li key={s.id}>
                <button type="button" className="home-row" onClick={() => go(view, s.itemId)}>
                  <Icon size={16} aria-hidden="true" /> <span className="home-row-title">{s.text}</span>
                  <span className="muted small">{hint}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {pull && (
        <>
          <p>O mundo ganhou {pull.fichas} fichas. Que tal pôr alguém numa cena?</p>
          <button type="button" className="btn btn-sm" onClick={() => writeWith(pull.entity.id)}>
            <Feather size={15} aria-hidden="true" /> Escrever uma cena com {pull.entity.name}
          </button>
        </>
      )}
    </section>
  )
}
