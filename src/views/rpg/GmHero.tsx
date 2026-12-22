import { BookOpenText, ChevronDown, KeyRound, ListChecks, Play, Plus, Swords, type LucideIcon } from 'lucide-react'
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Picture } from '../../images/Picture'
import { dayPart, entryTitle, nextSessionLine } from '../../logic/arrival'
import { worldFaceImage } from '../../logic/worldFace'
import type { Session } from '../../model/schema'
import { mesaArrival } from '../../rpg/mesaArrival'
import { prepSteps } from '../../rpg/prep15'
import { roadOf } from '../../rpg/road'
import { useWorkspace } from '../../state/workspace'
import { Faces } from '../HomeEntry'
import { RoadMap } from './Road'
import { useRpg } from './rpgContext'

interface Tile {
  label: string
  note?: string
  icon: LucideIcon
  go: () => void
}

/**
 * O alto do Painel do mestre (plano 11, desenho "r-chegar"): o mapa ao fundo, com o caminho do grupo até onde parou,
 * "Bom te ver, mestre", a última vez, o que o grupo ainda não sabe, o preparo no papel amarelo e as escolhas do dia.
 * Usa as mesmas peças do alto do Início (`.entry`).
 */
export function GmHero({
  next,
  onPrep,
  onOpen,
  onPlan,
  secrets,
}: {
  next: Session | undefined
  onPrep: () => void
  onOpen: (id: string) => void
  onPlan: () => void
  /** O que o grupo ainda não sabe: a linha que resume e o que abre embaixo dela. */
  secrets: { title: string; note: string; body: ReactNode }
}) {
  const { universe, readOnly } = useWorkspace()
  const { group, startSession, enterSession } = useRpg()
  const [now] = useState(() => new Date())
  const mesa = useMemo(() => mesaArrival(universe, group.id), [universe, group.id])
  const road = useMemo(() => roadOf(universe, group.id), [universe, group.id])
  const plain = universe.maps.find((m) => m.image)?.image ?? worldFaceImage(universe)
  if (!mesa) return null

  const live = next?.status === 'em-andamento'
  const steps = next ? prepSteps(universe, next) : []
  const done = steps.filter((s) => s.done).length
  const name = mesa.next.name
  // “A sessão 2, “A estrada para o Oeste”, é sábado, daqui a 2 dias.”
  const named = (line: string) => (name ? line.replace(/(sessão \d+)(\.?)/, (_, s: string, dot: string) => `${s}, “${name}”${dot || ','}`) : line)
  const when = live ? `A sessão ${mesa.next.number} está em andamento.` : nextSessionLine(mesa.next.number, mesa.next.playedOn, now)
  const prep: Tile | false = !!next && !live && !readOnly && { label: 'Preparar em 15 minutos', note: `${done} de ${steps.length} passos`, icon: ListChecks, go: onPrep }
  const start: Tile | false = !!next && !live && !readOnly && { label: 'Começar agora', icon: Play, go: () => startSession(next.id) }
  // O amarelo é o próximo passo: preparar; com tudo pronto, ou no dia do jogo, começar.
  const playFirst = done === steps.length || mesa.next.playedOn === now.toLocaleDateString('sv')
  const tiles = [
    live && { label: 'Entrar na sessão', icon: Swords, go: enterSession },
    ...(playFirst ? [start, prep] : [prep, start]),
    next && { label: 'Abrir sessão', icon: BookOpenText, go: () => onOpen(next.id) },
    !next && !readOnly && { label: `Planejar sessão ${mesa.next.number}`, icon: Plus, go: onPlan },
  ].filter(Boolean) as Tile[]
  const cast = (next?.cast ?? []).flatMap((id) => universe.entities.find((e) => e.id === id)?.name || [])
  const stop = road.map?.points.at(-1)

  return (
    <section className="entry gm-hero" data-kind="mesa" aria-label="Próxima sessão">
      <div className="entry-bg gm-hero-bg" aria-hidden="true">
        {road.map && stop ? (
          <div className="gm-hero-map" style={{ '--x': stop.x, '--y': stop.y, '--ratio': road.map.map.width / road.map.map.height } as CSSProperties}>
            <RoadMap map={road.map.map} points={road.map.points} last={road.steps.at(-1)!.number} />
          </div>
        ) : (
          plain && <Picture value={plain} alt="" />
        )}
      </div>
      <header className="entry-top">
        <p className="entry-eyebrow gm-hero-group">{group.name}</p>
        <span className="entry-when">{dayPart(now)}</span>
      </header>
      <div className="entry-next">
        <div className="entry-hello">
          <h2 className="entry-title">{entryTitle('mesa', true)}</h2>
          <p className="entry-sub">{named(when)}</p>
        </div>
        <div className="gm-hero-side">
          <div className="entry-where">
            <div className="entry-where-head">
              <p className="entry-eyebrow">{mesa.last ? 'Da última vez' : 'No roteiro'}</p>
              <Faces people={mesa.party} label="No grupo" />
            </div>
            {mesa.last && <p className="entry-excerpt">{mesa.last.lines.join(' ')}</p>}
            <p className="entry-prep">
              {mesa.ready.length ? `${mesa.last ? 'No roteiro: ' : ''}${mesa.ready.join(', ')}.` : 'O roteiro ainda está em branco.'}
              {cast.length > 0 && ` Nesta sessão: ${cast.join(', ')}.`}
            </p>
          </div>
          <details className="gm-hero-secrets" data-tour="gm-segredos">
            <summary>
              <KeyRound size={18} aria-hidden="true" />
              <span>
                <strong>{secrets.title}</strong>
                <span className="gm-hero-secrets-note">{secrets.note}</span>
              </span>
              <ChevronDown size={18} aria-hidden="true" className="gm-chevron" />
            </summary>
            {secrets.body}
          </details>
        </div>
        {next?.prep.trim() && (
          <div className="next-note gm-hero-note" role="note" aria-label="A sua preparação">
            <strong className="next-note-h">A sua preparação</strong>
            <p>{next.prep.trim()}</p>
          </div>
        )}
        <div className="entry-today">
          <h3 className="entry-label">Hoje é dia de…</h3>
          <div className="entry-tiles" data-count={tiles.length}>
            {tiles.map((t) => (
              <button key={t.label} type="button" className="entry-tile" onClick={t.go}>
                <t.icon size={20} aria-hidden="true" />
                <span>
                  {t.label}
                  {t.note && <span className="entry-tile-note"> {t.note}</span>}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
