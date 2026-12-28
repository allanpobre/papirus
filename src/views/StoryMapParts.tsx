import { STRUCTURES, stripScale, type MapScene, type PromiseLine, type Structure } from '../logic/map'
import { byId, sceneTitle } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { SHIFT_LABEL } from './write/writingModeStore'

/* A faixa e as linhas da história: usadas na Visão (o começo da História) e no Mural das Cenas. */

const pct = (x: number) => `${(x * 100).toFixed(2)}%`

/** A faixa da história: cada cena do tamanho que tem, na cor de como termina, com atos e momentos. */
export function MapStrip({ map, structure, onPick, hereId, plain = false }: { map: MapScene[]; structure: Structure; onPick: (sceneId: string) => void; hereId?: string | null; plain?: boolean }) {
  const { acts, beats } = STRUCTURES[structure]
  const at = stripScale(map)
  // Só os nomes que cabem sem encostar no anterior; os outros ficam como traço (e aparecem nos cartões).
  const named = new Set(beats.reduce<typeof beats>((shown, b) => (shown.length && b.at - shown[shown.length - 1].at < 0.14 ? shown : [...shown, b]), []).map((b) => b.name))
  return (
    <figure className={`map-strip-wrap${plain ? ' is-plain' : ''}`}>
      {acts.length > 0 && (
        <div className="map-acts" aria-hidden="true">
          {acts.map((a) => (
            <span key={a.name} style={{ left: pct(at(a.from)), width: pct(at(a.to) - at(a.from)) }}>
              {a.name}
            </span>
          ))}
        </div>
      )}
      <div className="map-strip">
        {map.map((m, i) => (
          <button
            key={m.scene.id}
            type="button"
            className={`map-seg shift-${m.scene.shift || 'sem'}${m.scene.id === hereId ? ' is-here' : ''}`}
            style={{ left: pct(at.starts[i]), width: pct(at.starts[i + 1] - at.starts[i]) }}
            aria-label={`${sceneTitle(m.scene)}: ${m.scene.id === hereId ? 'você está aqui, ' : ''}${m.scene.shift ? `termina ${m.scene.shift}` : 'sem marca'}`}
            title={`${sceneTitle(m.scene)}${m.scene.shift ? ` · ${SHIFT_LABEL[m.scene.shift]}` : ''}`}
            onClick={() => onPick(m.scene.id)}
          />
        ))}
        {acts.slice(1).map((a) => (
          <i key={a.name} className="map-act-line" style={{ left: pct(at(a.from)) }} aria-hidden="true" />
        ))}
      </div>
      {!plain && beats.length > 0 && (
        <div className="map-beats" aria-hidden="true">
          {beats.map((b) => (
            <span key={b.name} className={b.at >= 0.85 ? 'is-end' : undefined} style={{ left: pct(at(b.at)) }} title={b.name}>
              {named.has(b.name) && <em>{b.name}</em>}
            </span>
          ))}
        </div>
      )}
      {(!plain || map.some((m) => m.scene.shift)) && (
      <figcaption className="map-legend tiny muted">
        <span>
          <i className="shift-melhor" /> Melhor
        </span>
        <span>
          <i className="shift-pior" /> Pior
        </span>
        <span>
          <i className="shift-igual" /> Igual
        </span>
        <span>
          <i className="shift-sem" /> Sem marca
        </span>
        <span>A largura de cada cena é o tamanho dela no livro.</span>
      </figcaption>
      )}
    </figure>
  )
}

type Point = PromiseLine['points'][number]

/** Uma linha só: onde a ponta começa, onde aparece e onde volta (ou foi amarrada). */
export function PromiseTrack({ line: l }: { line: PromiseLine }) {
  const { universe } = useWorkspace()
  const first = l.points[0].at
  const end = l.points[l.points.length - 1].at
  const tied = l.seed.status === 'resolvida'
  // A volta marcada numa ponta ainda solta é só um plano: o ponto fica vazado.
  const label = (p: Point) => {
    const scene = byId(universe, 'scenes', p.sceneId)
    return `${{ plantada: 'começa', pista: 'aparece', paga: tied ? 'amarrada' : 'volta' }[p.kind]} em “${scene ? sceneTitle(scene) : 'Sem título'}”`
  }
  return (
    <>
      <span className={`map-track${l.stalled ? ' is-stalled' : ''}`} aria-hidden="true">
        <span className="map-track-line" style={{ left: pct(first), width: pct(end - first) }} />
        {l.stalled && <span className="map-track-stall" style={{ left: pct(end), width: pct(1 - end) }} />}
        {l.points.map((p, i) => (
          <i key={i} className={`map-pt map-pt-${p.kind === 'paga' && !tied ? 'volta' : p.kind}`} style={{ left: pct(p.at) }} title={label(p)} />
        ))}
      </span>
      <span className="sr-only">{l.points.map(label).join(', ')}</span>
    </>
  )
}

/** As pontas (soltas ou amarradas) como linhas, com o nome de cada uma. */
export function PromiseTracks({ lines, label }: { lines: PromiseLine[]; label: string }) {
  const { go } = useWorkspace()
  return (
    <section className="map-promises" aria-label={label}>
      <h3 className="section-label">
        <span className="tiny muted map-promises-key">○ começa · • aparece · ● amarrada</span>
      </h3>
      <ul>
        {lines.map((l) => (
          <li key={l.seed.id}>
            <button type="button" className="link-btn map-promise-name" onClick={() => go('tramas', l.seed.id)}>
              {l.seed.title || 'Sem título'}
            </button>
            {l.stalled && <span className="tiny map-stalled">parada</span>}
            <PromiseTrack line={l} />
          </li>
        ))}
      </ul>
    </section>
  )
}
