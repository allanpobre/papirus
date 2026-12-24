import { ArrowLeft, BookOpen, Dices, Feather, FilePlus2, Globe2, ImagePlus, KeyRound, Library, Lightbulb, ListChecks, Loader2, Map as MapIcon, MoonStar, Network, Plus, Route, Search, Timer, Users, X, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Picture } from '../images/Picture'
import { useImagePicker } from '../images/useImagePicker'
import { dayPart, entryKind, entryTitle, lastTimeLine, nextSessionLine, tailOf } from '../logic/arrival'
import { atlasKey, atlasOf, lastFicha, readAtlas } from '../logic/atlas'
import { isCareDay } from '../logic/care'
import { bookGoal, nextNoteOf, streakLine, todayTarget, weekDots } from '../logic/homeToday'
import { lastSceneOf } from '../logic/lastScene'
import { wordsToday } from '../logic/stats'
import { worldFaceImage } from '../logic/worldFace'
import { universeKind } from '../model/kind'
import { kindLabel } from '../model/labels'
import type { Entity } from '../model/schema'
import { bookScenes, byId, sceneTitle } from '../model/universe'
import { mesaArrival } from '../rpg/mesaArrival'
import { ALL_ITEMS } from '../shell/nav'
import { askOpen } from '../state/pendingOpen'
import { recall, remember } from '../state/prefs'
import { visitOf } from '../state/visit'
import { useWorkspace, type View } from '../state/workspace'
import { MovedHint } from '../ui/MovedHint'
import { CountUp } from '../ui/CountUp'
import { MoreMenu } from '../ui/MoreMenu'
import { PageHelp } from '../ui/PageTour'
import { Rosto, type RostoFicha } from '../ui/Rosto'
import { useMediaQuery } from '../ui/useMediaQuery'
import { CareCard } from './CareCard'
import { DailyQuestionCard } from './DailyQuestionCard'
import { openDayClose } from './dayCloseEvents'
import { NextNote } from './NextNote'
import { FreshStartCard, YearReviewCard } from './SeasonCards'
import { WeekLetterCard } from './WeekLetterCard'
import { WritePlanDialog, WritePlanOffer, WritePlanToday } from './WritePlan'

interface Tile {
  label: string
  /** Nome completo para quem ouve a tela: começa pelo que está escrito no botão. */
  name?: string
  icon: LucideIcon
  go: () => void
}

const untilFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`

export function Faces({ people, label }: { people: RostoFicha[]; label: string }) {
  if (!people.length) return null
  return (
    <span className="entry-faces" role="img" aria-label={`${label}: ${people.map((e) => e.name || 'Sem nome').join(', ')}`}>
      {people.map((e) => (
        <Rosto key={e.id} ficha={e} size="p" />
      ))}
    </span>
  )
}

/** A última ficha mexida, para voltar a ela com um toque. */
export function StoppedFicha({ ficha }: { ficha: Entity }) {
  const { go } = useWorkspace()
  return (
    <button type="button" className="entry-where entry-ficha" onClick={() => go('fichas', ficha.id)}>
      <Rosto ficha={ficha} size="g" />
      <span className="entry-ficha-text">
        <span className="entry-eyebrow">Onde você parou</span>
        <strong>{ficha.name}</strong>
        <span className="entry-ficha-kind">{kindLabel(ficha.kind)}</span>
      </span>
    </button>
  )
}

/** O dia em números: as palavras de hoje e, por inteiro, a meta do livro, a semana e os dias seguidos. */
export function DayStats({ brief = false }: { brief?: boolean }) {
  const { universe, prefs, bookId } = useWorkspace()
  const hasText = universe.scenes.some((s) => s.text.trim())
  const today = wordsToday(universe)
  const { target, until } = todayTarget(universe)
  const week = weekDots(universe)
  const goal = useMemo(() => bookGoal(universe, bookId), [universe, bookId])
  const [now] = useState(() => new Date())
  const streak = streakLine(universe, now, prefs.folga !== false)
  const wroteDays = week.filter((d) => d.words > 0).length
  return (
    <div className="home-stats" data-tour="dia">
      {(today > 0 || target > 0 || hasText) && (
        <span className="home-stat" title={until ? `A meta de hoje sai do prazo do livro (${untilFmt.format(new Date(`${until}T12:00:00Z`))})` : undefined}>
          <strong className="tabular">
            <CountUp value={today} />
          </strong>
          {target > 0 ? ` de ${target.toLocaleString('pt-BR')}` : ` ${today === 1 ? 'palavra' : 'palavras'}`} hoje
          {!brief && until && ` para chegar a ${untilFmt.format(new Date(`${until}T12:00:00Z`))}`}
        </span>
      )}
      {!brief && goal && (
        <span className="home-stat home-book-goal">
          Neste livro: <strong className="tabular">{goal.words.toLocaleString('pt-BR')}</strong> {goal.words === 1 ? 'palavra' : 'palavras'}
          {goal.target !== null &&
            goal.date &&
            (goal.left === 0
              ? ` · meta de ${goal.target.toLocaleString('pt-BR')} palavras batida`
              : ` · faltam ${goal.left!.toLocaleString('pt-BR')} para ${goal.target.toLocaleString('pt-BR')} (até ${untilFmt.format(new Date(`${goal.date}T12:00:00Z`))})`)}
        </span>
      )}
      {!brief && streak && (
        <span className="home-stat">
          <span className="home-week" role="img" aria-label={`Esta semana: escreveu em ${wroteDays} de 7 dias`}>
            {week.map((d) => (
              <i key={d.day} className={`${d.words > 0 ? 'is-on' : ''}${d.today ? ' is-today' : ''}`} title={`${d.label}: ${plural(d.words, 'palavra', 'palavras')}`} />
            ))}
          </span>
          <span>{streak.text}</span>
        </span>
      )}
    </div>
  )
}

/** A sugestão do dia: a primeira que tiver o que dizer. */
function DayCards({ onSprint }: { onSprint: (minutes: number) => void }) {
  const { universe, prefs } = useWorkspace()
  const [planning, setPlanning] = useState(false)
  const careToday = isCareDay(prefs.cuidar)
  return (
    <>
      <div className="entry-one">
        {careToday && <CareCard />}
        <WritePlanToday onSprint={onSprint} onChange={() => setPlanning(true)} />
        <FreshStartCard lastSeen={visitOf(universe.id).lastSeen} />
        <YearReviewCard />
        <WeekLetterCard />
        <WritePlanOffer onChange={() => setPlanning(true)} />
        <DailyQuestionCard />
        {!careToday && <CareCard />}
      </div>
      {planning && <WritePlanDialog onClose={() => setPlanning(false)} />}
    </>
  )
}

/**
 * O alto do Início, que é também a chegada (plano 11, desenhos "chegar", "m-chegar" e "r-chegar"): o lugar da história
 * ao fundo, "Bom te ver", onde a pessoa parou, o bilhete e o "Hoje é dia de…". Quem escreve vê a cena; quem cria mundos,
 * a última ficha; numa campanha, a mesa. O resto (anotar, buscar, fechar o dia, as palavras) é uma linha leve embaixo.
 */
export function HomeEntry({ onNewScene, onSprint }: { onNewScene: () => void; onSprint: (minutes?: number) => void }) {
  const { universe, prefs, go, update, openCapture, openSearch, closeUniverse, source, openShare, openReader, readOnly, toast, hiddenViews, bookId } = useWorkspace()
  const narrow = useMediaQuery('(max-width: 760px)')
  const [visit] = useState(() => visitOf(universe.id))
  const [now] = useState(() => new Date())
  const shown = (v: View) => !hiddenViews.includes(v)

  const cover = universe.settings.cover ?? null
  const setCover = (ref: string | null) => update((u) => ({ ...u, settings: { ...u.settings, cover: ref } }))
  const coverPicker = useImagePicker(
    'capa',
    (ref) => setCover(ref),
    (m) => toast(m, { tone: 'erro' }),
  )

  // Onde parou: a cena lembrada; senão, a última editada de verdade; senão, a primeira (com um livro escolhido, as dele).
  const scenes = useMemo(() => bookScenes(universe, bookId), [universe, bookId])
  const last = lastSceneOf(scenes, recall(bookId ? `cena:${universe.id}:${bookId}` : `cena:${universe.id}`))
  const story = last?.storyId ? byId(universe, 'stories', last.storyId) : undefined
  const hasText = universe.scenes.some((s) => s.text.trim())
  const open = (id: string | null | undefined) => universe.entities.find((e) => e.id === id && e.canon !== 'secreto')
  const people = [...new Set([last?.povId, ...(last?.presentIds ?? [])])].flatMap((id) => open(id) ?? [])

  const hasMesa = universe.groups.length > 0 && shown('rpg')
  const mesa = useMemo(() => mesaArrival(universe), [universe])
  const stopped = useMemo(() => lastFicha(universe), [universe])
  const stoppedFicha = stopped ? open(stopped.id) : undefined
  // Numa campanha (ou num universo com mesa e nada escrito), o próximo passo é a mesa.
  const kind = entryKind({ mesaFirst: hasMesa && (universeKind(universe) === 'campanha' || !hasText), hasText, hasFichas: !!stopped && shown('fichas'), perfil: prefs.perfil })

  // O fundo: o mapa para quem cria mundos; nos outros, o lugar da cena, a capa ou o lugar mais visitado.
  const worldImage = useMemo(() => worldFaceImage(universe), [universe])
  const map = kind === 'mundo' ? universe.maps[0]?.image : null
  const image = map || ((last?.text.trim() ? open(last.placeId)?.image : null) ?? cover ?? worldImage)

  const lit = useMemo(() => (kind === 'mundo' ? atlasOf(universe, readAtlas(recall(atlasKey(universe.id)))).lit : 0), [kind, universe])
  const live = mesa ? universe.sessions.find((s) => s.groupId === mesa.groupId && s.status === 'em-andamento') : undefined
  const subtitle =
    kind === 'mesa' && mesa
      ? live
        ? `A sessão ${live.number} está em andamento.`
        : nextSessionLine(mesa.next.number, mesa.next.playedOn, now)
      : kind === 'mundo'
        ? [
            plural(universe.entities.length, 'ficha', 'fichas'),
            universe.relations.length > 0 && plural(universe.relations.length, 'ligação', 'ligações'),
            lit > 0 && plural(lit, 'lugar aceso no atlas', 'lugares acesos no atlas'),
          ]
            .filter(Boolean)
            .join(' · ')
        : kind === 'escrita'
          ? lastTimeLine(universe.stories.length > 1 && story ? story.title : null, people.map((e) => e.name.trim()).filter(Boolean))
          : 'Fichas, mapas e o resto podem vir depois, ou nunca.'

  const openMesa = (prep: boolean) => {
    if (mesa) remember(`rpg-grupo:${universe.id}`, mesa.groupId)
    remember('rpg-aba', 'mestre')
    if (prep) askOpen('preparar')
    go('rpg')
  }
  const readName = source.kind === 'proprio' || source.kind === 'editar' ? 'Ler como leitor' : 'Ler como livro'
  const world: Tile = { label: 'Mundo', icon: Globe2, go: () => go(narrow ? 'mundo' : 'fichas') }
  const tiles: Tile[] = (
    kind === 'mesa'
      ? [
          !readOnly && !live && { label: 'Preparar', name: 'Preparar a sessão', icon: ListChecks, go: () => openMesa(true) },
          { label: 'Jogar', name: 'Jogar: abrir a Mesa', icon: Dices, go: () => openMesa(false) },
          shown('fichas') && world,
          hasText && shown('escrever') && { label: 'Escrever', icon: Feather, go: () => go('escrever', last?.id ?? null) },
        ]
      : kind === 'mundo'
        ? [
            shown('atlas') && { label: universe.maps.length ? 'Explorar o mapa' : 'Fazer o mapa', icon: MapIcon, go: () => go('atlas') },
            !readOnly && {
              label: 'Nova ficha',
              icon: FilePlus2,
              go: () => {
                askOpen('nova-ficha')
                go('fichas')
              },
            },
            shown('relacoes') && { label: 'Ligar fichas', icon: Network, go: () => go('relacoes') },
            shown('timeline') && { label: 'Linha do tempo', icon: Route, go: () => go('timeline') },
          ]
        : [
            kind === 'escrita' && last
              ? { label: 'Escrever', name: `Escrever: continuar escrevendo “${sceneTitle(last)}”`, icon: Feather, go: () => go('escrever', last.id) }
              : !readOnly && { label: 'Começar a escrever', icon: Feather, go: () => (last ? go('escrever', last.id) : onNewScene()) },
            shown('fichas') && world,
            hasText && { label: 'Ler', name: readName, icon: BookOpen, go: openReader },
            hasMesa && { label: 'Mesa', icon: Dices, go: () => go('rpg') },
          ]
  ).filter(Boolean) as Tile[]
  const hasReadTile = tiles.some((t) => t.label === 'Ler')

  const excerpt = last?.text.trim() ? tailOf(last.text, narrow ? 150 : 260) : ''
  const sceneNo = last ? scenes.findIndex((s) => s.id === last.id) + 1 : 0
  const clues = universe.seeds.filter((s) => s.status !== 'resolvida' && s.status !== 'abandonada').length
  const backLabel = visit.backTo && visit.backTo !== 'escrever' && shown(visit.backTo) ? ALL_ITEMS.find((i) => i.view === visit.backTo)?.label : undefined

  // Os atalhos que no computador ficam à vista e no celular moram no ⋯.
  const extras = [
    kind === 'escrita' && last && !readOnly && { icon: Timer, label: '15 minutos', title: 'Um sprint de 15 minutos nesta cena: escrever o quanto der, sem parar para corrigir', go: () => onSprint() },
    hasText && !readOnly && shown('escrever') && { icon: Plus, label: 'Nova cena', go: onNewScene },
    hasText && !hasReadTile && { icon: BookOpen, label: readName, go: openReader },
    source.kind === 'proprio' && { icon: Users, label: 'Compartilhar', go: () => openShare() },
  ].filter(Boolean) as { icon: LucideIcon; label: string; title?: string; go: () => void }[]

  return (
    <div className="entry" data-kind={kind}>
      {image && (
        <div className="entry-bg" aria-hidden="true">
          <Picture value={image} alt="" />
        </div>
      )}
      <header className="entry-top" data-tour="hoje">
        <h1>
          {/^Exemplo\s*—/.test(universe.name) && <span className="sr-only">Exemplo — </span>}
          {universe.name.replace(/^Exemplo\s*—\s*/, '') || 'Sem nome'}
        </h1>
        <span className="entry-when">{dayPart(now)}</span>
      </header>

      <section className="entry-next" aria-label="O próximo passo" data-tour="continuar">
        <div className="entry-hello">
          <p className="entry-title">{entryTitle(kind, visit.lastSeen !== null)}</p>
          {subtitle && <p className="entry-sub">{subtitle}</p>}
        </div>

        {kind === 'escrita' && last && (
          <div className="entry-where">
            <div className="entry-where-head">
              <p className="entry-eyebrow">Onde você parou{sceneNo > 0 ? ` · cena ${sceneNo}` : ''}</p>
              <Faces people={people.slice(0, 4)} label="Na cena" />
            </div>
            <h2>{sceneTitle(last)}</h2>
            <p className="entry-excerpt">{excerpt || 'Página em branco.'}</p>
          </div>
        )}
        {kind === 'primeira' && (
          <div className="entry-where">
            <p className="entry-eyebrow">Primeira página</p>
            <h2>Comece por uma cena.</h2>
          </div>
        )}
        {kind === 'mundo' && stoppedFicha && <StoppedFicha ficha={stoppedFicha} />}
        {kind === 'mesa' && mesa && (
          <>
            <div className="entry-where">
              <div className="entry-where-head">
                <p className="entry-eyebrow">{mesa.last ? 'Da última vez' : mesa.groupName}</p>
                <Faces people={mesa.party} label="No grupo" />
              </div>
              {mesa.last ? (
                <p className="entry-excerpt">{mesa.last.lines.join(' ')}</p>
              ) : (
                <h2>{mesa.next.name ?? `Sessão ${mesa.next.number}`}</h2>
              )}
              <p className="entry-prep">{mesa.ready.length ? `No roteiro: ${mesa.ready.join(', ')}.` : 'O roteiro ainda está em branco.'}</p>
            </div>
            {clues > 0 && shown('tramas') && (
              <button type="button" className="entry-clues" onClick={() => go('tramas')}>
                <KeyRound size={16} aria-hidden="true" /> {plural(clues, 'pista em aberto', 'pistas em aberto')}
              </button>
            )}
          </>
        )}

        {/* Na primeira página não há o que continuar amanhã: o convite do bilhete espera a primeira cena. */}
        {(kind !== 'primeira' || nextNoteOf(universe)) && <NextNote sceneId={last?.id ?? null} place="inicio" />}

        <div className="entry-today">
          <div className="entry-today-head">
            <h2 className="entry-label">Hoje é dia de…</h2>
            {narrow && <DayStats brief />}
          </div>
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

      <div className="entry-foot">
        {narrow && !readOnly && <MovedHint id="inicio-uma-tela">O mundo, a estante, os livros e o seu ritmo agora abrem em “Ver tudo”. 15 minutos, Nova cena e Compartilhar estão no “⋯”.</MovedHint>}
        <div className="home-quick">
          {!readOnly && (
            <button type="button" className="entry-quiet" onClick={openDayClose}>
              <MoonStar size={15} aria-hidden="true" /> Fechar o dia
            </button>
          )}
          <button type="button" className="entry-quiet" aria-label="Anotar uma ideia" title="Anotar uma ideia" onClick={openCapture}>
            <Lightbulb size={15} aria-hidden="true" /> Ideia
          </button>
          <button type="button" className="entry-quiet" aria-label="Buscar em tudo" title="Buscar em tudo" onClick={openSearch}>
            <Search size={15} aria-hidden="true" /> Buscar
          </button>
          {!narrow &&
            extras.map((x) => (
              <button key={x.label} type="button" className="entry-quiet" title={x.title} onClick={x.go}>
                <x.icon size={15} aria-hidden="true" /> {x.label}
              </button>
            ))}
          <PageHelp tour="inicio" />
          {!readOnly && coverPicker.field}
          <MoreMenu label="Mais do universo" buttonClass="entry-quiet">
            {(close) => {
              const item = (Icon: LucideIcon, label: string, run: () => void, disabled = false) => (
                <button
                  key={label}
                  type="button"
                  className="more-menu-item"
                  disabled={disabled}
                  onClick={() => {
                    close()
                    run()
                  }}
                >
                  <Icon size={16} aria-hidden="true" className={disabled ? 'spin' : undefined} /> {label}
                </button>
              )
              return (
                <>
                  {narrow && backLabel && item(ArrowLeft, `Voltar para ${backLabel}`, () => go(visit.backTo!))}
                  {narrow && extras.map((x) => item(x.icon, x.label, x.go))}
                  {!readOnly && item(coverPicker.busy ? Loader2 : ImagePlus, cover ? 'Trocar a capa do universo' : 'Pôr uma capa no universo', coverPicker.open, coverPicker.busy)}
                  {!readOnly && cover && item(X, 'Tirar a capa do universo', () => setCover(null))}
                  {item(Library, 'Seus universos', () => void closeUniverse())}
                </>
              )
            }}
          </MoreMenu>
        </div>
        {!narrow && <DayStats />}
        {backLabel && !narrow && (
          <button type="button" className="entry-quiet entry-back" onClick={() => go(visit.backTo!)}>
            <ArrowLeft size={15} aria-hidden="true" /> Voltar para {backLabel}
          </button>
        )}
      </div>

      {/* Uma coisa por vez: só o primeiro cartão que tiver o que dizer aparece (o CSS esconde os outros até ele sair). */}
      <DayCards onSprint={onSprint} />
    </div>
  )
}
