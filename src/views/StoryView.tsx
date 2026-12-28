import { ChevronRight, PanelsTopLeft } from 'lucide-react'
import { useMemo, useState } from 'react'
import { mapNotices, openNotices, promiseLines, storyMap, type MapNotice, type PromiseLine } from '../logic/map'
import { isLoose } from '../logic/looseEnds'
import { hasWriting } from '../shell/modes'
import { worldLevel } from '../model/kind'
import { byId, sceneTitle } from '../model/universe'
import type { Entity } from '../model/schema'
import { remember } from '../state/prefs'
import { useBookUniverse, useWorkspace } from '../state/workspace'
import { Empty } from '../ui/bits'
import { Rosto } from '../ui/Rosto'
import { AreaHead } from './AreaModes'
import { SCENES_VIEW_KEY, useHereScene } from './hereScene'
import { SceneRow, useNewScene } from './SceneList'
import SeedsView from './SeedsView'
import { MapStrip, PromiseTracks } from './StoryMapParts'
import { answerQuestion, clearAnswer } from './write/continuityActions'

/** Com menos cenas do que isto, a faixa não diz nada: a Visão mostra as próprias cenas. */
const ENOUGH = 3

/**
 * A Visão: onde a História abre. Responde três perguntas: onde estou, o que vale olhar e o que deixei no ar. Só junta
 * o que o app já calculava no Mural (a faixa, as promessas, as perguntas). Na campanha, sem Escrita, abre as Pontas soltas.
 */
export default function StoryView() {
  const { hiddenViews } = useWorkspace()
  return hasWriting(hiddenViews) ? <Overview /> : <SeedsView />
}

function Overview() {
  const { universe: whole, go, readOnly, hiddenViews, waitingViews } = useWorkspace()
  const awaitsUse = hiddenViews.includes('conhecimento') && (worldLevel(whole) === 'simples' || waitingViews.includes('conhecimento'))
  const universe = useBookUniverse()
  const here = useHereScene()
  // No livro que a Visão mostra, e não no último do universo.
  const newScene = useNewScene(here?.storyId)
  const story = here?.storyId ? byId(universe, 'stories', here.storyId) : undefined
  const structure = story?.structure ?? 'livre'
  const map = useMemo(() => (here ? storyMap(universe, here.storyId, structure) : []), [universe, here, structure])
  const lines = useMemo(() => promiseLines(universe, map), [universe, map])
  const notices = useMemo(() => mapNotices(universe, map, structure, lines), [universe, map, structure, lines])
  const at = map.findIndex((m) => m.scene.id === here?.id)
  const open = (id: string) => go('escrever', id)

  return (
    <div className="view story-view">
      <AreaHead current="historia" tour="historia" />
      {!here ? (
        <Empty icon={<PanelsTopLeft size={32} />} title="A história começa com uma cena.">
          <p>Quando houver algumas, você vê aqui a história inteira, de cima.</p>
          {!readOnly && (
            <button type="button" className="btn btn-primary" onClick={newScene}>
              Escrever a primeira cena
            </button>
          )}
        </Empty>
      ) : (
        <div className="story-cards">
          <section className="story-card story-here" aria-label="Onde você está">
            <header>
              <div>
                <h2>{map.length < ENOUGH ? (map.length === 1 ? 'Uma cena até agora' : 'Duas cenas até agora') : `Você está na cena ${at + 1} de ${map.length}`}</h2>
                <p className="small muted">{map.length < ENOUGH ? 'Quando houver mais algumas, o desenho da história aparece aqui.' : sceneTitle(here)}</p>
              </div>
              {map.length >= ENOUGH && (
                <button type="button" className="btn btn-primary" onClick={() => open(here.id)}>
                  {readOnly ? 'Abrir' : 'Escrever'}
                </button>
              )}
            </header>
            {map.length < ENOUGH ? (
              <>
                <ol className="scene-list">
                  {map.map((m, i) => (
                    <SceneRow key={m.scene.id} scene={m.scene} n={i + 1} here={m.scene.id === here.id} />
                  ))}
                </ol>
                <div className="story-actions">
                  <button type="button" className="btn btn-primary" onClick={() => open(here.id)}>
                    {readOnly ? 'Abrir' : 'Continuar'}
                  </button>
                  {!readOnly && (
                    <button type="button" className="btn" onClick={newScene}>
                      Nova cena
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <MapStrip map={map} structure={structure} hereId={here.id} onPick={open} plain />
                {structure === 'livre' && story && !readOnly && (
                  <button type="button" className="link-btn small" onClick={() => (remember(SCENES_VIEW_KEY, 'mapa'), go('organizar'))}>
                    Dividir em atos
                  </button>
                )}
              </>
            )}
          </section>
          <Look key={here.storyId ?? 'soltas'} notices={notices} onOpen={open} />
          {/* No Simples, sem nada anotado, a parte ainda não está no alto, mas o convite aparece aqui. */}
          {(!hiddenViews.includes('tramas') || (!hiddenViews.includes('historia') && !whole.seeds.length)) && <Clues lines={lines} total={map.length} storyId={here.storyId} />}
          {!hiddenViews.includes('conhecimento') && whole.facts.length > 0 && <Knowing />}
          {/* A parte só chega com o primeiro segredo: depois da primeira ponta, o convite para ele (um de cada vez). */}
          {awaitsUse && !hiddenViews.includes('historia') && !readOnly && whole.seeds.length > 0 && whole.facts.length === 0 && (
            <section className="story-card" aria-label="Quem sabe o quê">
              <h2>Alguém guarda um segredo?</h2>
              <p className="small muted">Anote numa frase e marque quem sabe. O Papirus mostra quem já sabia em cada ponto da história.</p>
              <button type="button" className="btn" onClick={() => go('conhecimento')}>
                Anotar um segredo
              </button>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

/** O que vale olhar, uma pergunta por vez. "É de propósito" guarda a resposta e o app não insiste. */
function Look({ notices, onOpen }: { notices: MapNotice[]; onOpen: (sceneId: string) => void }) {
  const { universe, update, readOnly, toast } = useWorkspace()
  const [at, setAt] = useState(0)
  const { open, answered } = useMemo(() => openNotices(universe, notices), [universe, notices])
  if (!open.length && !answered.length) return null
  const i = Math.min(at, open.length - 1)
  const n = open[i]
  const onPurpose = () => {
    update((u) => answerQuestion(u, n.key, 'intencional'))
    toast('Certo, é de propósito. Não pergunto mais.', { action: { label: 'Desfazer', run: () => update((u) => clearAnswer(u, n.key)) } })
  }
  return (
    <section className="story-card story-look" aria-label="Vale olhar">
      <header>
        <h2>Vale olhar</h2>
        {open.length > 1 && (
          <button type="button" className="link-btn small" aria-label={`Próxima pergunta (${i + 1} de ${open.length})`} onClick={() => setAt((i + 1) % open.length)}>
            {i + 1} de {open.length} <ChevronRight size={14} aria-hidden="true" />
          </button>
        )}
      </header>
      {n ? (
        <>
          <p aria-live="polite">{n.text}</p>
          <div className="story-actions">
            {n.sceneId && (
              <button type="button" className="btn" onClick={() => onOpen(n.sceneId!)}>
                Abrir a cena
              </button>
            )}
            {!readOnly && (
              <button type="button" className="btn" onClick={onPurpose}>
                É de propósito
              </button>
            )}
          </div>
        </>
      ) : (
        <p className="small muted">Nada pendente por aqui.</p>
      )}
      {answered.length > 0 && !readOnly && (
        <button type="button" className="link-btn small" onClick={() => update((u) => answered.reduce(clearAnswer, u))}>
          {answered.length === 1 ? 'Rever a que você marcou como de propósito' : `Rever as ${answered.length} que você marcou como de propósito`}
        </button>
      )}
    </section>
  )
}

/** As pontas soltas primeiro, com o caminho de cada uma pelo livro; as amarradas, dobradas. */
function Clues({ lines, total, storyId }: { lines: PromiseLine[]; total: number; storyId: string | null }) {
  const { universe, go, readOnly } = useWorkspace()
  // As soltas deste livro, e as que ainda não estão em cena nenhuma (como na lista das Pontas soltas).
  const books = new Map(universe.scenes.map((s) => [s.id, s.storyId]))
  const open = universe.seeds.filter((s) => {
    if (!isLoose(s)) return false
    const ids = [s.setupSceneId, s.payoffSceneId, ...s.clues.map((c) => c.sceneId)].filter((id): id is string => !!id && books.has(id))
    return !ids.length || ids.some((id) => books.get(id) === storyId)
  })
  const openLines = lines.filter((l) => isLoose(l.seed))
  const loose = open.filter((s) => !openLines.some((l) => l.seed.id === s.id))
  const done = lines.filter((l) => l.seed.status === 'resolvida')
  if (!open.length && !done.length)
    return readOnly ? null : (
      <section className="story-card" aria-label="Pontas soltas">
        <h2>Deixou algo no ar?</h2>
        <p className="small muted">Uma arma na parede, uma frase que vai voltar, uma pergunta sem resposta. Anote, e o Papirus lembra você.</p>
        <button type="button" className="btn" onClick={() => go('tramas')}>
          Anotar uma ponta solta
        </button>
      </section>
    )
  return (
    <section className="story-card story-clues" aria-label="Pontas soltas">
      <header>
        <h2>{open.length === 0 ? 'Nada ficou no ar' : open.length === 1 ? '1 ponta solta' : `${open.length} pontas soltas`}</h2>
        <button type="button" className="link-btn small" onClick={() => go('tramas')}>
          Ver todas <ChevronRight size={14} aria-hidden="true" />
        </button>
      </header>
      {openLines.length > 0 && total >= ENOUGH && <PromiseTracks lines={openLines} label="Soltas" />}
      {(total >= ENOUGH ? loose : open).length > 0 && (
        <ul className="plain-list story-loose">
          {(total >= ENOUGH ? loose : open).slice(0, 4).map((s) => (
            <li key={s.id}>
              <button type="button" className="link-btn" onClick={() => go('tramas', s.id)}>
                {s.title || 'Sem título'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 && (
        <details className="story-done">
          <summary>{done.length === 1 ? '1 amarrada' : `${done.length} amarradas`}</summary>
          <PromiseTracks lines={done} label="Amarradas" />
        </details>
      )}
    </section>
  )
}

/** A porta para "Quem sabe o quê", com o rosto de quem mais sabe das coisas. */
function Knowing() {
  const { universe, go } = useWorkspace()
  const count = new Map<string, number>()
  for (const k of universe.knowledge) if (k.state === 'sabe') count.set(k.holderId, (count.get(k.holderId) ?? 0) + 1)
  const faces = [...count.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => byId(universe, 'entities', id))
    .filter((e): e is Entity => !!e)
    .slice(0, 3)
  const n = universe.facts.length
  return (
    <button type="button" className="story-card story-knowing" onClick={() => go('conhecimento')}>
      {faces.length > 0 && (
        <span className="story-faces" aria-hidden="true">
          {faces.map((e) => (
            <Rosto key={e.id} ficha={e} size="m" />
          ))}
        </span>
      )}
      <span>
        <strong>Quem sabe o quê</strong>
        <span className="small muted">
          {n} {n === 1 ? 'fato guardado' : 'fatos guardados'}
        </span>
      </span>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  )
}
