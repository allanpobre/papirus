import { GripVertical, PanelsTopLeft, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { STRUCTURE_LABEL, STRUCTURES, storyMap, withoutCard, type MapScene, type Structure } from '../logic/map'
import { longestAbsence, presenceMatrix } from '../logic/stats'
import { SCENE_STATUS_LABEL, SEED_STATUS_LABEL } from '../model/labels'
import { SCENE_STATUSES, STORY_STRUCTURES, type SceneStatus } from '../model/schema'
import { byId, entityName, manuscriptOrder, patch, sceneTitle, scenesOf, updateScene } from '../model/universe'
import { countWords, wordCount } from '../persistence/repository'
import type { Entity } from '../model/schema'
import { faceTone } from '../ui/rosto'
import { Rosto } from '../ui/Rosto'
import { recall, remember } from '../state/prefs'
import { useBookUniverse, useWorkspace } from '../state/workspace'
import { Empty, Select } from '../ui/bits'
import { SceneFrame, ShiftPicker } from './write/WritingModes'
import { AreaHead } from './AreaModes'
import { MapStrip } from './StoryMapParts'
import { SCENES_VIEW_KEY, useHereScene } from './hereScene'
import { useSceneDrag } from './sceneDrag'
import { SceneList, ScenesGrouped, useNewScene } from './SceneList'

/** Os jeitos de ver as cenas. A escolha fica no aparelho; no celular começa em ordem, no computador no Mural. */
const TABS = [
  ['lista', 'Ordem'],
  ['mapa', 'Mural'],
  ['lugar', 'Lugar'],
  ['pessoa', 'Pessoa'],
  ['presenca', 'Presença'],
  ['ritmo', 'Ritmo'],
] as const
type Tab = (typeof TABS)[number][0]

/**
 * As cenas da História (até dezembro de 2026, a "Estrutura", dentro de Escrever): em lista, no mural, por lugar e por
 * pessoa; a presença e o ritmo. Só mostra e reorganiza.
 */
export default function OrganizeView() {
  const [tab, setTabState] = useState<Tab>(() => TABS.find(([t]) => t === recall(SCENES_VIEW_KEY))?.[0] ?? (matchMedia('(max-width: 760px)').matches ? 'lista' : 'mapa'))
  const setTab = (t: Tab) => {
    setTabState(t)
    remember(SCENES_VIEW_KEY, t)
  }
  const { readOnly } = useWorkspace()
  // Só o livro escolhido no alto (ou todos).
  const universe = useBookUniverse()
  const newScene = useNewScene()
  const hereId = useHereScene()?.id ?? null
  const words = useMemo(() => universe.scenes.reduce((sum, s) => sum + wordCount(s.text), 0), [universe.scenes])
  return (
    <div className="view organize-view">
      <AreaHead
        current="organizar"
        tour="organizar"
        actions={
          !readOnly && (
            <button type="button" className="btn btn-ghost btn-sm organize-new" aria-label="Nova cena no fim" title="Nova cena no fim" onClick={newScene}>
              <Plus size={16} aria-hidden="true" /> <span className="area-wiki-label">Nova cena</span>
            </button>
          )
        }
      />
      {universe.scenes.length > 0 && (
        <div className="organize-tools">
          <p className="scene-list-sum">
            <strong>
              {universe.scenes.length} {universe.scenes.length === 1 ? 'cena' : 'cenas'} · {words.toLocaleString('pt-BR')} palavras
            </strong>
          </p>
          <label className="organize-by">
            <span>Ver por</span>
            <Select<Tab> value={tab} onChange={setTab} options={TABS.map(([value, label]) => ({ value, label }))} />
          </label>
        </div>
      )}
      {universe.scenes.length === 0 ? (
        <Empty icon={<PanelsTopLeft size={32} />} title="Nenhuma cena ainda.">
          <p>Escreva algumas cenas; elas aparecem aqui, uma por linha.</p>
          {!readOnly && (
            <button type="button" className="btn btn-primary" onClick={newScene}>
              Nova cena
            </button>
          )}
        </Empty>
      ) : tab === 'lista' ? (
        <SceneList hereId={hereId} />
      ) : tab === 'mapa' ? (
        <Corkboard hereId={hereId} />
      ) : tab === 'lugar' || tab === 'pessoa' ? (
        <ScenesGrouped by={tab} hereId={hereId} />
      ) : tab === 'presenca' ? (
        <PresenceTab />
      ) : (
        <RhythmTab />
      )}
    </div>
  )
}

function Corkboard({ hereId }: { hereId: string | null }) {
  const { update, go } = useWorkspace()
  const universe = useBookUniverse()
  const groups = [...universe.stories.map((s) => ({ id: s.id, title: s.title || 'Sem título' })), { id: null as string | null, title: 'Sem capítulo' }]
  const { drag, handle } = useSceneDrag('x')
  return (
    <div className={`corkboard scene-board${drag ? ' is-dragging' : ''}`}>
      {groups.map((g) => {
        const story = g.id ? byId(universe, 'stories', g.id) : undefined
        const structure: Structure = story?.structure ?? 'livre'
        const map = storyMap(universe, g.id, structure)
        const scenes = map.map((m) => m.scene)
        if (!scenes.length && g.id === null && !drag) return null
        const acts = STRUCTURES[structure].acts
        return (
          <section key={g.id ?? 'soltas'} className={`cork-group${drag && drag.story === g.id ? ' is-target' : ''}`} data-group={g.id ?? ''}>
            {story ? <StoryMap storyId={story.id} title={g.title} structure={structure} map={map} /> : <h2 className="section-title">{g.title}</h2>}
            {/* Um bloco por ato; na tela larga, os atos ficam lado a lado. */}
            <div className={`cork-acts${chunks(map).length > 1 ? ' has-acts' : ''}`}>
              {chunks(map).map((c, ci, all) => (
                <section key={`${c.act}-${ci}`} className="cork-act-col" aria-label={c.act >= 0 ? acts[c.act].name : undefined}>
                  {c.act >= 0 && <h3 className="cork-act">{acts[c.act].name}</h3>}
                  <ol className="cork-cards">
                    {c.items.map(({ m, i }) => sceneCard(m, i))}
                    {ci === all.length - 1 && drag && drag.story === g.id && drag.before === null && <li className="cork-drop-end" aria-hidden="true" />}
                  </ol>
                </section>
              ))}
              {map.length === 0 && drag && drag.story === g.id && (
                <ol className="cork-cards">
                  <li className="cork-drop-end" aria-hidden="true" />
                </ol>
              )}
            </div>
          </section>
        )
      })}
      <p className="muted tiny">Arraste pela alça ⠿ para mudar a ordem, ou para outra história. No teclado: setas na alça.</p>
    </div>
  )

  // Uma função, não um componente: assim o cartão não é recriado a cada letra digitada nele.
  function sceneCard(m: MapScene, i: number) {
    const s = m.scene
    const g = { id: s.storyId }
    const scenes = scenesOf(universe, s.storyId)
    const card = s.want.trim() || s.obstacle.trim() || s.outcome.trim()
    // Quem está na cena (o ponto de vista primeiro), até 3 rostos, e quantas palavras ela tem.
    const faces = [...new Set([s.povId, ...s.presentIds].filter((id): id is string => !!id))]
      .map((id) => byId(universe, 'entities', id))
      .filter((e): e is Entity => !!e)
      .slice(0, 3)
    const words = wordCount(s.text)
    return (
      <li
        key={s.id}
        data-scene={s.id}
        className={`cork-card status-${s.status}${s.shift ? ` shift-${s.shift}` : ''}${drag?.id === s.id ? ' is-dragged' : ''}${drag && drag.story === g.id && drag.before === s.id && drag.id !== s.id ? ' drop-before' : ''}`}
      >
        <button
          type="button"
          className="cork-handle"
          aria-label={`Mover “${sceneTitle(s)}” (setas mudam a posição)`}
          title="Arraste para mudar a ordem"
          {...handle(s.id, g.id, scenes[i + 1]?.id ?? null)}
        >
          <GripVertical size={16} aria-hidden="true" />
        </button>
        <span className="cork-num">{i + 1}</span>
        <button type="button" className="cork-title" onClick={() => go('escrever', s.id)}>
          {sceneTitle(s)}
        </button>
        {s.id === hereId && <span className="cork-here">Você está aqui</span>}
        {m.beats.length > 0 && (
          <p className="cork-beats">
            {m.beats.map((b) => (
              <span key={b} className="beat-chip">
                {b}
              </span>
            ))}
          </p>
        )}
        {!card && s.synopsis && <p className="cork-synopsis">{s.synopsis}</p>}
        <SceneFrame scene={s} />
        <div className="cork-meta">
          {faces.length > 0 && (
            <span className="cork-faces" aria-hidden="true">
              {faces.map((e) => (
                <Rosto key={e.id} ficha={e} size="p" />
              ))}
            </span>
          )}
          {s.povId && <span>POV {entityName(universe, s.povId)}</span>}
          {s.placeId && (
            <span className="cork-place">
              <i className="cork-place-dot" style={{ background: `var(--face-${faceTone(s.placeId)})` }} aria-hidden="true" />
              {entityName(universe, s.placeId)}
            </span>
          )}
          {words > 0 && <span className="cork-words">{words.toLocaleString('pt-BR')} palavras</span>}
        </div>
        <div className="cork-foot">
          <ShiftPicker scene={s} compact />
          <label className="sr-only" htmlFor={`cs-${s.id}`}>
            Estado
          </label>
          <Select<SceneStatus> id={`cs-${s.id}`} value={s.status} onChange={(v) => update((u) => updateScene(u, s.id, { status: v }))} options={SCENE_STATUSES.map((x) => ({ value: x, label: SCENE_STATUS_LABEL[x] }))} />
        </div>
      </li>
    )
  }
}

/** As cenas em blocos seguidos do mesmo ato (sem modelo, um bloco só). */
function chunks(map: MapScene[]): { act: number; items: { m: MapScene; i: number }[] }[] {
  const out: { act: number; items: { m: MapScene; i: number }[] }[] = []
  map.forEach((m, i) => {
    const last = out[out.length - 1]
    if (last && last.act === m.act) last.items.push({ m, i })
    else out.push({ act: m.act, items: [{ m, i }] })
  })
  return out
}

/** O alto de cada história no Mapa: o modelo e a faixa das cenas (as promessas e o que vale olhar ficam na Visão). */
function StoryMap({ storyId, title, structure, map }: { storyId: string; title: string; structure: Structure; map: MapScene[] }) {
  const { update, readOnly } = useWorkspace()
  const missing = withoutCard(map).length
  // Tocar numa cena da faixa leva ao cartão dela.
  const jump = (id: string) => {
    const card = document.querySelector<HTMLElement>(`[data-scene="${id}"]`)
    card?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    card?.querySelector<HTMLElement>('.cork-title')?.focus({ preventScroll: true })
  }
  return (
    <div className="story-map">
      <div className="story-map-head">
        <h2 className="section-title">{title}</h2>
        <span className="muted small">
          {map.length} {map.length === 1 ? 'cena' : 'cenas'}
          {missing > 0 && ` · ${missing} sem planejar`}
        </span>
        <label className="story-map-structure small">
          <span className="muted">Modelo</span>
          {readOnly ? (
            <strong>{STRUCTURE_LABEL[structure]}</strong>
          ) : (
            <Select<Structure>
              value={structure}
              label={`Modelo de estrutura de “${title}”`}
              onChange={(v) => update((u) => patch(u, 'stories', storyId, { structure: v }))}
              options={STORY_STRUCTURES.map((x) => ({ value: x, label: STRUCTURE_LABEL[x] }))}
            />
          )}
        </label>
      </div>
      {map.length > 0 && <MapStrip map={map} structure={structure} onPick={jump} />}
      {map.length > 0 && !map.some((m) => m.scene.shift) && <p className="small muted story-map-hint">Marque como cada cena termina (melhor, pior ou igual) para ver o desenho da história na faixa.</p>}
    </div>
  )
}

function PresenceTab() {
  const { go, peek } = useWorkspace()
  const universe = useBookUniverse()
  const { rows, columns } = useMemo(() => presenceMatrix(universe), [universe])
  if (!columns.length) return <p className="empty-inline">Nenhum personagem aparece nas cenas ainda.</p>
  return (
    <>
      <div className="legend small">
        <span>
          <span className="cell cell-pov" /> POV
        </span>
        <span>
          <span className="cell cell-presente" /> Presente
        </span>
        <span>
          <span className="cell cell-mencionado" /> Mencionado
        </span>
      </div>
      <div className="table-wrap">
        <table className="matrix">
          <thead>
            <tr>
              <th scope="col">Cena</th>
              {columns.map((c) => (
                <th key={c.id} scope="col" className="matrix-col">
                  <button type="button" className="link-btn" onClick={() => peek(c.id)}>
                    {c.name}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.scene.id}>
                <th scope="row">
                  <button type="button" className="link-btn" onClick={() => go('escrever', r.scene.id)}>
                    {sceneTitle(r.scene)}
                  </button>
                </th>
                {columns.map((c) => {
                  const v = r.cells.get(c.id)
                  return <td key={c.id}>{v && <span className={`cell cell-${v}`} title={v} aria-label={v} />}</td>
                })}
              </tr>
            ))}
            <tr className="matrix-foot">
              <th scope="row" className="small muted">
                Maior ausência (cenas)
              </th>
              {columns.map((c) => (
                <td key={c.id} className="tabular small">
                  {longestAbsence(rows, c.id) || '—'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </>
  )
}

function RhythmTab() {
  const { go } = useWorkspace()
  const universe = useBookUniverse()
  const { rows } = useMemo(() => presenceMatrix(universe), [universe])
  const max = Math.max(1, ...rows.map((r) => r.words))
  const total = countWords(universe)
  const order = manuscriptOrder(universe)
  const pov = new Map<string, number>()
  for (const s of order) if (s.povId) pov.set(s.povId, (pov.get(s.povId) ?? 0) + 1)
  const openSeeds = universe.seeds
    .filter((s) => s.status === 'aberta' || s.status === 'parcial')
    .map((s) => {
      const i = order.findIndex((x) => x.id === s.setupSceneId)
      return { seed: s, age: i >= 0 ? order.length - 1 - i : null }
    })
    .sort((a, b) => (b.age ?? -1) - (a.age ?? -1))

  return (
    <div className="rhythm">
      <section>
        <h2 className="section-title">Tamanho das cenas</h2>
        <p className="muted small">{total.toLocaleString('pt-BR')} palavras no total.</p>
        <ol className="bars">
          {rows.map((r) => (
            <li key={r.scene.id}>
              <button type="button" className="bar-label link-btn" onClick={() => go('escrever', r.scene.id)}>
                {sceneTitle(r.scene)}
              </button>
              <span className="bar" aria-hidden="true">
                <span style={{ width: `${(r.words / max) * 100}%` }} />
              </span>
              <span className="tabular small">{r.words.toLocaleString('pt-BR')}</span>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2 className="section-title">Pontos de vista</h2>
        {pov.size === 0 ? (
          <p className="muted small">Nenhuma cena com POV definido.</p>
        ) : (
          <ul className="plain-list">
            {[...pov.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([id, n]) => (
                <li key={id}>
                  {byId(universe, 'entities', id)?.name ?? '?'} — {n} {n === 1 ? 'cena' : 'cenas'}
                </li>
              ))}
          </ul>
        )}
        <h2 className="section-title">Tramas em aberto</h2>
        {openSeeds.length === 0 ? (
          <p className="muted small">Nenhuma.</p>
        ) : (
          <ul className="plain-list">
            {openSeeds.map(({ seed, age }) => (
              <li key={seed.id}>
                <button type="button" className="link-btn" onClick={() => go('tramas', seed.id)}>
                  {seed.title}
                </button>{' '}
                <span className="muted small">
                  {SEED_STATUS_LABEL[seed.status]}
                  {age !== null && ` · plantada há ${age} ${age === 1 ? 'cena' : 'cenas'}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
