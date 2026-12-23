import { BookMarked, Dices, FilePlus2, Globe, Map as MapIcon, ScrollText, Sprout, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Picture } from '../images/Picture'
import { lastFicha } from '../logic/atlas'
import { shortName } from '../logic/dayClose'
import { suggestLinks } from '../logic/suggestLinks'
import { worldFaceImage } from '../logic/worldFace'
import { worldGaps } from '../logic/worldGaps'
import { worldLevel } from '../model/kind'
import { draftEntity, insert } from '../model/universe'
import { askOpen } from '../state/pendingOpen'
import { useWorkspace } from '../state/workspace'
import { SafariNotice } from '../ui/SafariNotice'
import { Modal } from '../ui/Modal'
import { PageHelp } from '../ui/PageTour'
import { AtlasCard } from './AtlasCard'
import { CareCard } from './CareCard'
import { DayLine } from './DayCard'
import { StoppedFicha } from './HomeEntry'
import { RollDialog } from './RollDialog'
import { SeedDialog } from './SeedDialog'
import { useAtlas } from './useAtlas'
import { WorldCard } from './WorldCard'

interface Tile {
  label: string
  name?: string
  icon: LucideIcon
  go: () => void
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`

/**
 * O Início da seção Mundo, no celular: o mapa ao fundo, a última ficha mexida, o que fazer que não está na barra
 * (ficha nova, rolar, lenda, wiki) e, em linhas que abrem numa folha, o que falta no mundo e o atlas. Usa as peças do
 * alto do Início (`.entry`), na cor do Mundo, e cabe numa tela.
 */
export default function WorldHome() {
  const { universe, go, readOnly, update, hiddenViews } = useWorkspace()
  const [open, setOpen] = useState<'falta' | 'atlas' | 'rolar' | 'semente' | null>(null)
  const close = () => setOpen(null)
  const atlas = useAtlas()
  const stopped = useMemo(() => lastFicha(universe), [universe])
  const ficha = stopped ? universe.entities.find((e) => e.id === stopped.id) : undefined
  const image = universe.maps[0]?.image ?? universe.settings.cover ?? worldFaceImage(universe)
  const empty = universe.entities.length === 0
  const full = worldLevel(universe) === 'completo'
  // O primeiro "falta", como no cartão: as ligações já escritas nas fichas, depois o que falta nelas.
  const missing = useMemo(() => {
    const written = readOnly ? 0 : suggestLinks(universe).length
    if (written) return plural(written, 'ligação escrita', 'ligações escritas') + ' nas fichas, para aceitar'
    return worldGaps(universe, { full })[0]?.text ?? 'Nada pendente por aqui.'
  }, [universe, full, readOnly])

  const newFicha = () => {
    askOpen('nova-ficha')
    go('fichas')
  }
  const newLegend = () => {
    let id = ''
    update((u) => {
      const [next, e] = insert(u, 'entities', draftEntity('documento', 'Nova lenda'))
      id = e.id
      return next
    })
    go('fichas', id)
  }
  const tiles = [
    empty && !readOnly && { label: 'Plantar a semente', icon: Sprout, go: () => setOpen('semente') },
    !readOnly && { label: 'Nova ficha', icon: FilePlus2, go: newFicha },
    readOnly && { label: 'Fichas', icon: BookMarked, go: () => go('fichas') },
    readOnly && !hiddenViews.includes('atlas') && { label: 'Mapas', icon: MapIcon, go: () => go('atlas') },
    !empty && !readOnly && { label: 'Lenda', name: 'Lenda: escrever uma', icon: ScrollText, go: newLegend },
    !empty && { label: 'Rolar', name: 'Rolar no mundo', icon: Dices, go: () => setOpen('rolar') },
    !empty && { label: 'Wiki', icon: Globe, go: () => go('wiki') },
  ].filter(Boolean) as Tile[]

  return (
    <div className="view home world-home">
      <SafariNotice />
      <div className="entry" data-kind="mundo">
        {image && (
          <div className="entry-bg" aria-hidden="true">
            <Picture value={image} alt="" />
          </div>
        )}
        <header className="entry-top">
          <p className="entry-eyebrow world-home-name">{shortName(universe)}</p>
          <span className="entry-when">Mundo</span>
          <PageHelp tour="mundo" />
        </header>
        <section className="entry-next" aria-label="O seu mundo">
          <div className="entry-hello">
            <h1 className="entry-title">O seu mundo.</h1>
            <p className="entry-sub">
              {empty
                ? 'Um lugar, um povo, uma pessoa: comece por qualquer um.'
                : [
                    plural(universe.entities.length, 'ficha', 'fichas'),
                    universe.relations.length > 0 && plural(universe.relations.length, 'ligação', 'ligações'),
                    !!atlas?.lit && plural(atlas.lit, 'lugar aceso', 'lugares acesos'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
            </p>
          </div>
          {ficha && <StoppedFicha ficha={ficha} />}
          <div className="entry-today">
            <div className="entry-tiles" data-count={tiles.length}>
              {tiles.map((t) => (
                <button key={t.label} type="button" className="entry-tile" aria-label={t.name} onClick={t.go}>
                  <t.icon size={20} aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
        <div className="world-lines">
          <section className="day-line" aria-label={empty ? 'Comece o mundo' : 'O que falta no mundo'}>
            <DayLine title={empty ? 'Já tem um mundo?' : 'O que falta no mundo'} hint={empty ? 'Traga de outro app ou de um arquivo.' : missing} opens onClick={() => setOpen('falta')} />
          </section>
          {!!atlas?.total && (
            <section className="day-line" aria-label="O seu atlas">
              <DayLine title="O seu atlas" hint={`${atlas.lit} de ${atlas.total} ${atlas.total === 1 ? 'lugar aceso' : 'lugares acesos'}`} opens onClick={() => setOpen('atlas')} />
            </section>
          )}
          <CareCard />
        </div>
      </div>
      {open === 'falta' && (
        <Modal title="O seu mundo" className="home-all-sheet" onClose={close}>
          <WorldCard />
        </Modal>
      )}
      {open === 'atlas' && (
        <Modal title="O seu atlas" className="home-all-sheet" onClose={close}>
          <AtlasCard opened />
        </Modal>
      )}
      {open === 'rolar' && <RollDialog onClose={close} />}
      {open === 'semente' && <SeedDialog onClose={close} />}
    </div>
  )
}
