import { Dices, BookMarked, CalendarRange, Globe, Images, Lightbulb, MapIcon, Network, PanelsTopLeft, Telescope, Spline, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { RollDialog } from './RollDialog'
import { RefsMural } from './ReferencesView'
import { useWorkspace, type View } from '../state/workspace'
import { useMediaQuery } from '../ui/useMediaQuery'
import { ViewTop } from '../ui/ViewTop'
import { WAITING } from '../logic/firstSteps'
import type { PageTourId } from '../shell/pageTours'
import { typingOrDialog } from '../shell/keys'
import { hasWriting } from '../shell/modes'
import { worldLevel } from '../model/kind'
import { MovedHint } from '../ui/MovedHint'

/*
 * Mundo e História, cada um com as suas partes no alto da tela (como Página · Revisão na escrita): tudo
 * sobre o mundo numa entrada do menu; a visão do alto, as cenas, as pistas e o que cada um sabe noutra.
 */

const PARTS: Record<'mundo' | 'trama', [View, string, LucideIcon][]> = {
  mundo: [
    ['fichas', 'Fichas', BookMarked],
    ['relacoes', 'Ligações', Network],
    ['timeline', 'Linha do tempo', CalendarRange],
    ['atlas', 'Mapas', MapIcon],
  ],
  trama: [
    ['historia', 'Visão', Telescope],
    ['organizar', 'Cenas', PanelsTopLeft],
    ['tramas', 'Pontas soltas', Spline],
    ['conhecimento', 'Quem sabe o quê', Lightbulb],
  ],
}

/**
 * Na campanha (sem a Escrita), a Linha do tempo é uma parte da História, como na Nova cara. Num universo
 * de escrita, ela mora só no Mundo (plano 08, D3) e a História ganha um atalho.
 */
const NOVA_PARTS: typeof PARTS = {
  mundo: PARTS.mundo.filter(([v]) => v !== 'timeline'),
  // Sem a Escrita, não há Visão nem Cenas: a História da campanha abre nas pistas.
  trama: [...PARTS.trama.filter(([v]) => v !== 'historia' && v !== 'organizar'), PARTS.mundo.find(([v]) => v === 'timeline')!],
}
const areaOf = (view: View) => ([...PARTS.trama, ...NOVA_PARTS.trama].some(([v]) => v === view) ? 'trama' : 'mundo')

/** Nome curto para o celular, quando o inteiro não cabe na faixa. */
const SHORT: Partial<Record<View, string>> = { timeline: 'Tempo', tramas: 'Pontas', conhecimento: 'Quem sabe' }

/** O nome de cada parte, para o título da tela. */
const partLabel = (view: View) => [...PARTS.mundo, ...PARTS.trama].find(([v]) => v === view)?.[1] ?? ''

/**
 * O alto de uma tela do Mundo ou da Trama, no formato de todas as telas: o nome da área, as partes
 * (as escondidas no menu ficam de fora), a busca no celular, o (?) e o botão principal.
 */
export function AreaHead({ current, tour, actions }: { current: View; tour: PageTourId; actions?: ReactNode }) {
  const { go, hiddenViews, waitingViews, showAllParts, mode, universe } = useWorkspace()
  // As partes do Mundo moram no menu (a barra de baixo, no celular): aqui, só o nome da parte.
  // A Linha do tempo aberta no modo Mundo é do Mundo; na Escrita, é uma parte da História.
  const area = mode === 'mundo' && current === 'timeline' ? 'mundo' : areaOf(current)
  const inMenu = area === 'mundo'
  const timelineInWorld = hasWriting(hiddenViews)
  const storyParts = timelineInWorld ? PARTS.trama : NOVA_PARTS.trama
  const all = inMenu ? [...NOVA_PARTS.mundo, NOVA_PARTS.trama.find(([v]) => v === 'timeline')!] : area === 'trama' ? storyParts : NOVA_PARTS[area]
  const parts = all.filter(([v]) => v === current || !hiddenViews.includes(v))
  // A wiki do mundo: à mão em todas as partes do Mundo, direto na página com a prévia.
  const [rolling, setRolling] = useState(false)
  // O mural do universo: só aparece quando alguma ficha já tem referências.
  const [mural, setMural] = useState(false)
  const hasRefs = universe.entities.some((e) => e.refs?.length)
  // [ e ]: a parte anterior e a próxima (fora de campos de texto e janelas).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== '[' && e.key !== ']') || e.ctrlKey || e.metaKey || e.altKey || typingOrDialog(e)) return
      const i = parts.findIndex(([v]) => v === current)
      const next = parts[(i + (e.key === ']' ? 1 : parts.length - 1)) % parts.length]
      if (next && next[0] !== current) {
        e.preventDefault()
        go(next[0])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [parts, current, go])
  // No celular, Rolar e a Wiki são botões grandes no Início do Mundo (que só os mostra quando há fichas): aqui repetiam, só com o desenho.
  const inWorldHome = useMediaQuery('(max-width: 760px)') && area === 'mundo' && !hiddenViews.includes('fichas') && universe.entities.length > 0
  const wikiButton =
    area === 'mundo' && (!inWorldHome || hasRefs) ? (
      <>
      {!inWorldHome && <button type="button" className="btn btn-ghost btn-sm area-roll" aria-label="Rolar no mundo" title="Rolar no mundo: boatos, encontros, segredos, tirados do seu mundo" onClick={() => setRolling(true)}>
        <Dices size={15} aria-hidden="true" /> <span className="area-wiki-label">Rolar</span>
      </button>}
      {hasRefs && (
        <button type="button" className="btn btn-ghost btn-sm area-mural" aria-label="Mural" title="Mural: as referências de todas as fichas juntas" onClick={() => setMural(true)}>
          <Images size={15} aria-hidden="true" /> <span className="area-wiki-label">Mural</span>
        </button>
      )}
      {!inWorldHome && <button type="button" className="btn btn-ghost btn-sm area-wiki" aria-label="Wiki" title="Ver, personalizar e baixar a wiki do mundo" onClick={() => go('wiki')}>
        <Globe size={15} aria-hidden="true" /> <span className="area-wiki-label">Wiki</span>
      </button>}
      </>
    ) : null
  // A Linha do tempo mora no Mundo; da História, um atalho (e, por umas semanas, a dica de que ela mudou).
  const timelineButton =
    area === 'trama' && timelineInWorld && !hiddenViews.includes('timeline') ? (
      <button type="button" className="btn btn-ghost btn-sm area-timeline" aria-label="Linha do tempo" title="A Linha do tempo mora no Mundo: abrir" onClick={() => go('timeline')}>
        <CalendarRange size={15} aria-hidden="true" /> <span className="area-wiki-label">Linha do tempo</span>
      </button>
    ) : null
  // Primeira vez: as partes que ainda esperam o uso, e quando aparecem ("Mostrar todas" desliga). Num universo de
  // escrita, a Linha do tempo é do Mundo e entra na lista; na campanha, ela espera dentro da História.
  // Na ordem da barra.
  // No Simples, o “Mostrar todas” não traz o Quem sabe (só um segredo anotado ou o Completo): anunciar aqui enganaria.
  const simple = worldLevel(universe) === 'simples'
  const waiting = (inMenu && !timelineInWorld ? NOVA_PARTS[area] : all).flatMap(([v]) => WAITING.filter((w) => w.view === v && waitingViews.includes(v) && !(simple && v === 'conhecimento')))
  const hint =
    waiting.length > 0 ? (
      // Curto (feedback das personas, Lia): o porquê de cada parte fica no “title”, sem um parágrafo no alto da tela.
      <p className="first-steps-hint tiny muted" title={waiting.map((w) => `${partLabel(w.view)}: ${w.why}`).join('\n')}>
        Mais partes aparecem com o uso ({waiting.map((w) => partLabel(w.view)).join(', ')}).{' '}
        <button type="button" className="link-btn" onClick={showAllParts}>
          Mostrar todas
        </button>
      </p>
    ) : null
  return (
    <>
      <ViewTop
        className="area-head is-modes"
        area={inMenu ? partLabel(current) : 'História'}
        heading={partLabel(current)}
        parts={inMenu ? undefined : parts.map(([v, label, Icon]) => ({ id: v, label, short: SHORT[v], icon: Icon, current: v === current, onPick: () => go(v) }))}
        partsLabel={area === 'mundo' ? 'Partes do mundo' : 'Partes da história'}
        tour={tour}
        actions={
          wikiButton || timelineButton || actions ? (
            <>
              {wikiButton}
              {timelineButton}
              {actions}
            </>
          ) : undefined
        }
      />
      {inWorldHome && (
        <MovedHint id="rolar-wiki" action={{ label: 'Abrir', run: () => go('mundo') }}>
          Rolar e a Wiki agora ficam no Início do Mundo.
        </MovedHint>
      )}
      {timelineButton && (
        <MovedHint id="linha-do-tempo" action={{ label: 'Abrir', run: () => go('timeline') }}>
          A Linha do tempo agora mora no Mundo, ao lado de Fichas, Ligações e Mapas.
        </MovedHint>
      )}
      {hint}
    {rolling && <RollDialog onClose={() => setRolling(false)} />}
    {mural && <RefsMural onClose={() => setMural(false)} />}
    </>
  )
}
