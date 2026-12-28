import { useMemo } from 'react'
import { Plus } from 'lucide-react'
import { castOf, scenesByPerson, scenesByPlace } from '../logic/sceneGroups'
import { STRUCTURES, storyMap } from '../logic/map'
import type { Entity, Scene } from '../model/schema'
import { addScene, addSceneAfter, byId, entityName, manuscriptOrder, sceneTitle, scenesOf } from '../model/universe'
import { wordCount } from '../persistence/repository'
import { useBookUniverse, useWorkspace } from '../state/workspace'
import { faceTone } from '../ui/rosto'
import { Rosto } from '../ui/Rosto'
import { useSceneDrag } from './sceneDrag'

const num = (n: number) => n.toLocaleString('pt-BR')
const scenesLabel = (n: number) => `${n} ${n === 1 ? 'cena' : 'cenas'}`

/**
 * As cenas em lista (as Cenas da História, plano 11): uma linha por cena, com a cor do lugar na beirada, as palavras e
 * os rostos. O número é a alça: arrasta para mudar a ordem.
 */
export function SceneList({ hereId }: { hereId: string | null }) {
  const { update, go, readOnly } = useWorkspace()
  const universe = useBookUniverse()
  const { drag, handle } = useSceneDrag('y')
  const groups = [...universe.stories.map((s) => ({ id: s.id as string | null, title: s.title || 'Sem título' })), { id: null, title: 'Sem livro' }].filter((g) => g.id !== null || drag || scenesOf(universe, null).length > 0)

  const insertAfter = (afterId: string) => {
    let id = ''
    update((u) => {
      const [next, s] = addSceneAfter(u, afterId)
      id = s.id
      return next
    })
    if (id) go('escrever', id)
  }

  return (
    <div className={`scene-board scene-list-board${drag ? ' is-dragging' : ''}`}>
      {!readOnly && <p className="scene-list-tip tiny muted">Arraste o número para reordenar.</p>}
      {groups.map((g) => {
        const structure = universe.stories.find((s) => s.id === g.id)?.structure ?? 'livre'
        const map = storyMap(universe, g.id, structure)
        const scenes = map.map((m) => m.scene)
        const acts = STRUCTURES[structure].acts
        return (
          <section key={g.id ?? 'soltas'} data-group={g.id ?? ''} aria-label={g.title} className={`scene-list-group${drag && drag.story === g.id ? ' is-target' : ''}`}>
            {groups.length > 1 && <h2 className="section-title">{g.title}</h2>}
            <ol className="scene-list">
              {scenes.map((s, i) => (
                <SceneRow
                  key={s.id}
                  act={map[i].act >= 0 && map[i].act !== map[i - 1]?.act ? acts[map[i].act].name : undefined}
                  scene={s}
                  n={i + 1}
                  here={s.id === hereId}
                  className={`${drag?.id === s.id ? ' is-dragged' : ''}${drag && drag.story === g.id && drag.before === s.id && drag.id !== s.id ? ' drop-before' : ''}`}
                  grip={readOnly ? undefined : handle(s.id, g.id, scenes[i + 1]?.id ?? null)}
                  after={
                    !readOnly && s.id === hereId ? (
                      // Fica no lugar durante o arraste: se saísse, as linhas de baixo subiriam debaixo do dedo.
                      <button type="button" className="scene-list-add" disabled={!!drag} onClick={() => insertAfter(s.id)}>
                        <Plus size={15} aria-hidden="true" /> {i + 1 < scenes.length ? `Cena entre a ${i + 1} e a ${i + 2}` : `Cena depois da ${i + 1}`}
                      </button>
                    ) : null
                  }
                />
              ))}
              {drag && drag.story === g.id && drag.before === null && <li className="cork-drop-end" aria-hidden="true" />}
            </ol>
            {scenes.length === 0 && !drag && <p className="muted small">Nenhuma cena neste livro ainda.</p>}
          </section>
        )
      })}
    </div>
  )
}

/** As cenas de cada lugar ou de cada pessoa. Aqui a ordem é a da história: não se arrasta. */
export function ScenesGrouped({ by, hereId }: { by: 'lugar' | 'pessoa'; hereId: string | null }) {
  const { peek } = useWorkspace()
  const universe = useBookUniverse()
  const groups = useMemo(() => (by === 'lugar' ? scenesByPlace(universe) : scenesByPerson(universe)), [universe, by])
  const number = useMemo(() => {
    const at = new Map<string, number>()
    for (const story of [...universe.stories.map((s) => s.id as string | null), null]) scenesOf(universe, story).forEach((s, i) => at.set(s.id, i + 1))
    return at
  }, [universe])
  // O grupo onde a pessoa parou vem aberto; sem ele, o primeiro.
  const open = Math.max(
    0,
    groups.findIndex((g) => g.scenes.some((s) => s.id === hereId)),
  )
  return (
    <div className="scene-groups">
      {groups.map((g, i) => (
        <details key={`${by}:${g.entity?.id ?? 'sem'}`} className="scene-group" open={i === open}>
          <summary>
            {g.entity ? by === 'pessoa' ? <Rosto ficha={g.entity} size="m" /> : <i className="scene-group-place" style={placeColor(g.entity.id)} aria-hidden="true" /> : <i className="scene-group-place is-none" aria-hidden="true" />}
            <span className="scene-group-name">{g.entity ? g.entity.name || 'Sem nome' : by === 'lugar' ? 'Sem lugar' : 'Sem ninguém marcado'}</span>
            <span className="scene-group-count">{scenesLabel(g.scenes.length)}</span>
          </summary>
          {g.entity && (
            <button type="button" className="link-btn small scene-group-open" onClick={() => peek(g.entity!.id)}>
              Ver a ficha de {g.entity.name || 'Sem nome'}
            </button>
          )}
          <ol className="scene-list">
            {g.scenes.map((s) => (
              <SceneRow key={s.id} scene={s} n={number.get(s.id) ?? 0} here={s.id === hereId} />
            ))}
          </ol>
        </details>
      ))}
    </div>
  )
}

const placeColor = (id: string) => ({ background: `var(--face-${faceTone(id)})` })

export function SceneRow({ scene: s, n, here, grip, after, act, className = '' }: { scene: Scene; n: number; here: boolean; /** O ato que começa nesta cena. */ act?: string; grip?: ReturnType<ReturnType<typeof useSceneDrag>['handle']>; after?: React.ReactNode; className?: string }) {
  const { universe, go, hiddenViews } = useWorkspace()
  // As pistas em aberto que nascem aqui (no Simples elas não aparecem em lugar nenhum).
  const planted = hiddenViews.includes('tramas') ? 0 : universe.seeds.filter((x) => x.setupSceneId === s.id && (x.status === 'aberta' || x.status === 'parcial')).length
  const faces = castOf(s)
    .map((id) => byId(universe, 'entities', id))
    .filter((e): e is Entity => !!e)
  const words = wordCount(s.text)
  const sub = [s.placeId && entityName(universe, s.placeId), words > 0 ? `${num(words)} palavras` : 'sem texto ainda'].filter(Boolean).join(' · ')
  return (
    <>
      {act && (
        <li className="scene-list-act">
          <h3>{act}</h3>
        </li>
      )}
      <li data-scene={s.id} className={`scene-row${here ? ' is-here' : ''}${className}`}>
        <i className="scene-row-place" style={s.placeId ? placeColor(s.placeId) : undefined} aria-hidden="true" />
        {grip ? (
          <button type="button" className="scene-row-num" aria-label={`Mover “${sceneTitle(s)}” (setas mudam a posição)`} title="Arraste para mudar a ordem" {...grip}>
            {n}
          </button>
        ) : (
          <span className="scene-row-num">{n}</span>
        )}
        <button type="button" className="scene-row-open" onClick={() => go('escrever', s.id)}>
          <span className="scene-row-title">{sceneTitle(s)}</span>
          <span className="scene-row-sub">
            {here && <strong>você está aqui · </strong>}
            {sub}
          </span>
          {planted > 0 && <span className="scene-row-sub scene-row-planted">{planted === 1 ? '1 pista em aberto começa aqui' : `${planted} pistas em aberto começam aqui`}</span>}
        </button>
        {faces.length > 0 && (
          <span className="scene-row-faces" aria-hidden="true">
            {faces.slice(0, 2).map((e) => (
              <Rosto key={e.id} ficha={e} size="p" />
            ))}
            {faces.length > 2 && <em>+{faces.length - 2}</em>}
          </span>
        )}
      </li>
      {after && <li className="scene-row-after">{after}</li>}
    </>
  )
}

/** Uma cena nova no fim do livro pedido (`storyId`); sem ele, do último livro à vista. */
export function useNewScene(storyId?: string | null) {
  const { update, go, bookId } = useWorkspace()
  const book = useBookUniverse()
  return () => {
    let id = ''
    update((u) => {
      const last = manuscriptOrder(book).at(-1)
      const [next, s] = addScene(u, storyId !== undefined ? storyId : last?.storyId ?? book.stories.at(-1)?.id ?? bookId)
      id = s.id
      return next
    })
    if (id) go('escrever', id)
  }
}
