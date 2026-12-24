import { ChevronUp, Dices, Feather, Inbox, Lightbulb } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { continuityQuestions, isOpen } from '../logic/continuity'
import { readShelf, SHELF_EVENT, shelfKey } from '../logic/dayClose'
import { firstStepsDone } from '../logic/stepsDone'
import { streakLine, worldCounts } from '../logic/homeToday'
import { lastSceneOf } from '../logic/lastScene'
import { todayKey } from '../logic/stats'
import { universeKind } from '../model/kind'
import { SESSION_STATUS_LABEL } from '../model/labels'
import { isSample } from '../model/sample'
import { addScene, bookScenes, sceneTitle, storyForNewScene } from '../model/universe'
import { recall, remember } from '../state/prefs'
import { useWorkspace, type View } from '../state/workspace'
import { BookChooser } from '../ui/BookShelf'
import { CloudNudge } from '../ui/CloudNudge'
import { Estante } from '../ui/Estante'
import { Modal } from '../ui/Modal'
import { SafariNotice } from '../ui/SafariNotice'
import { StorageNotice } from '../ui/StorageNotice'
import { useMediaQuery } from '../ui/useMediaQuery'
import { AtlasCard } from './AtlasCard'
import { openShelf } from './dayCloseEvents'
import { FirstSteps } from './FirstSteps'
import { DayLine } from './DayCard'
import { DayStats, HomeEntry } from './HomeEntry'
import { ProgressSection } from './PlayCards'
import { SeedDialog } from './SeedDialog'
import { StoryWeekCard, useStoryWeek } from './StoryWeekCard'
import { useAtlas } from './useAtlas'
import { WorldCard } from './WorldCard'
import { startSprint } from './write/sprintClock'
import { saveMode } from './write/writingModeStore'
import { DeadlineLine, WritingCalendar } from './WritingCalendar'

/**
 * Início do universo: uma porta, não um painel. No alto (`HomeEntry`), a chegada: onde a pessoa parou, o bilhete e o
 * "Hoje é dia de…". O resto, pequeno e só quando importa: até três coisas "para quando der", o mundo numa linha, a
 * estante e o ritmo dobrado. No computador fica embaixo; no celular, na folha "Ver tudo", e o Início cabe numa tela.
 */
export default function HomeView() {
  const { universe, prefs, go, update, toast, hiddenViews, readOnly, bookId } = useWorkspace()
  const shown = (v: View) => !hiddenViews.includes(v)
  const scenes = useMemo(() => bookScenes(universe, bookId), [universe, bookId])
  const last = lastSceneOf(scenes, recall(bookId ? `cena:${universe.id}:${bookId}` : `cena:${universe.id}`))
  const hasText = universe.scenes.some((s) => s.text.trim())
  const showRpg = shown('rpg') && universe.groups.length > 0
  // Numa campanha (ou num universo com mesa e nada escrito), a mesa já está no alto.
  const mesaFirst = showRpg && (universeKind(universe) === 'campanha' || !hasText)
  const nextSession = universe.sessions.filter((s) => s.status !== 'encerrada').sort((a, b) => (a.status === 'em-andamento' ? -1 : b.status === 'em-andamento' ? 1 : a.playedOn.localeCompare(b.playedOn)))[0]
  const questions = useMemo(() => continuityQuestions(universe, prefs.continuity).filter(isOpen), [universe, prefs.continuity])
  const inbox = universe.inbox.filter((i) => i.status === 'aberto').length
  const world = worldCounts(universe, hiddenViews, showRpg)
  // O ritmo (calendário, nível, medalhas) só depois de escrever alguma coisa, ou com prazo marcado.
  const showRhythm = hasText || streakLine(universe, new Date(), prefs.folga !== false) !== null || universe.settings.deadline !== null
  // A estante dos dias fechados (guardada no aparelho): se atualiza quando um dia é fechado.
  const [shelf, setShelf] = useState(() => readShelf(recall(shelfKey(universe.id))))
  useEffect(() => {
    const reload = () => setShelf(readShelf(recall(shelfKey(universe.id))))
    reload()
    window.addEventListener(SHELF_EVENT, reload)
    return () => window.removeEventListener(SHELF_EVENT, reload)
  }, [universe.id])
  const narrow = useMediaQuery('(max-width: 760px)')
  // Vindo da Biblioteca por “Já tenho um mundo em outro app”: vai direto para a página Trazer.
  useEffect(() => {
    if (!recall('abrir-trazer')) return
    remember('abrir-trazer', null)
    go('trazer')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [allOpen, setAllOpen] = useState(false)
  const week = useStoryWeek()
  const weekCard = <StoryWeekCard {...week} last={last} />
  useAtlas(prefs.perfil === 'mundo' && !hiddenViews.includes('fichas'))
  const [seeding, setSeeding] = useState(false)
  // Numa campanha, ou para quem cria mundos, sem nenhuma ficha: a semente do mundo é um dos primeiros passos e fica à vista.
  const seedNow = !readOnly && (universeKind(universe) === 'campanha' || prefs.perfil === 'mundo') && universe.entities.length === 0 && !hiddenViews.includes('fichas')
  const [rhythmOpen, setRhythmOpen] = useState(() => recall('inicio-ritmo') === 'aberto')

  const newScene = () => {
    let id = ''
    update((u) => {
      const [next, s] = addScene(u, storyForNewScene(u, bookId, last))
      id = s.id
      return next
    })
    go('escrever', id)
  }
  const sprint = (minutes = 15) => {
    startSprint(universe, minutes, bookId)
    toast(`Sprint de ${minutes} minutos: o relógio fica no rodapé da cena.`)
    if (last) go('escrever', last.id)
    else newScene()
  }

  // Para quando der: até três coisas que pedem um olhar, sem cobrança.
  const later = [
    questions.length > 0 && {
      icon: Lightbulb,
      text: `${questions.length} ${questions.length === 1 ? 'pergunta' : 'perguntas'} da Revisão`,
      hint: 'Ver',
      go: () => {
        saveMode('revisao')
        go('escrever')
      },
    },
    inbox > 0 && shown('inbox') && { icon: Inbox, text: `${inbox} ${inbox === 1 ? 'ideia esperando' : 'ideias esperando'}`, hint: 'Abrir', go: () => go('inbox') },
    showRpg &&
      !mesaFirst && {
        icon: Dices,
        text: nextSession ? nextSession.title || 'Próxima sessão' : 'Planejar a próxima sessão',
        hint: nextSession ? SESSION_STATUS_LABEL[nextSession.status] : 'Mesa',
        go: () => go('rpg', nextSession?.id ?? null),
      },
    // Sobrou lugar: as outras cenas mexidas há pouco.
    ...scenes
      .filter((s) => s.id !== last?.id && s.text.trim() && Date.parse(s.updatedAt) - Date.parse(s.createdAt) > 5000)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 2)
      .map((s) => ({ icon: Feather, text: sceneTitle(s), hint: 'Voltar à cena', go: () => go('escrever', s.id) })),
  ].filter(Boolean) as { icon: typeof Inbox; text: string; hint: string; go: () => void }[]

  // As partes de baixo: no computador, à vista; no celular, na folha "Ver tudo" (o Início cabe numa tela).
  const laterCard = later.length > 0 && (
    <section className="home-card home-later" aria-label="Para quando der">
      <h2 className="section-title">Para quando der</h2>
      <ul className="home-list">
        {later.slice(0, 3).map((a) => (
          <li key={a.text}>
            <button type="button" className="home-row" onClick={a.go}>
              <a.icon size={16} aria-hidden="true" /> <span className="home-row-title">{a.text}</span>
              <span className="muted small">{a.hint}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
  // No celular, os Primeiros passos ficam à vista até o primeiro ser dado; depois, moram em "Ver tudo" e dão lugar à sugestão do dia.
  const steps = Object.values(firstStepsDone(universe, universeKind(universe) === 'campanha'))
  const started = steps.some(Boolean)
  const stepsLeft = started && !readOnly && !isSample(universe) && !steps.every(Boolean) && recall(`primeiros-passos:${universe.id}`) !== 'fechado'
  const firstSteps = <FirstSteps onScene={() => (last ? go('escrever', last.id) : newScene())} onTour={() => setAllOpen(false)} />
  const worldLine = world.length > 0 && (
    <nav className="home-world" aria-label="O seu mundo">
      <span className="home-world-title">O seu mundo:</span>
      <ul>
        {world.map((w) => (
          <li key={w.view}>
            <button type="button" className="link-btn" onClick={() => go(w.view)}>
              {w.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
  const growth = (
    <>
      {/* O que cresce para quem cria mundos: o atlas. Quem escreve tem a estante. */}
      {!narrow && shown('fichas') && prefs.perfil === 'mundo' && <AtlasCard />}

      {shelf.length > 0 && (
        <section className="home-card home-shelf" aria-label="A sua estante">
          <h2 className="section-title">A sua estante</h2>
          <Estante books={shelf} today={todayKey(new Date())} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={openShelf}>
            Ver a estante
          </button>
        </section>
      )}

      {showRhythm && (
        <details
          className="home-card home-day"
          open={rhythmOpen}
          onToggle={(e) => {
            const open = e.currentTarget.open
            setRhythmOpen(open)
            remember('inicio-ritmo', open ? 'aberto' : null)
          }}
        >
          <summary>
            <span className="home-day-title">Seu ritmo</span>
            <span className="muted small">{prefs.medalhas === false ? 'calendário e prazo' : 'calendário, prazo, nível e medalhas'}</span>
          </summary>
          {rhythmOpen && (
            <div className="home-day-body">
              <DeadlineLine universe={universe} />
              <WritingCalendar universe={universe} />
              <ProgressSection />
            </div>
          )}
        </details>
      )}
    </>
  )
  // Os livros: a escolha (as capas, menores) vem depois do próximo passo. No alto também se troca de livro.
  const books = universe.stories.length > 1 && <BookChooser compact />

  return (
    <div className="view home">
      <StorageNotice where="inicio" />
      <SafariNotice />
      <CloudNudge />
      <HomeEntry onNewScene={newScene} onSprint={sprint} />

      {narrow ? (
        <>
          {!started && firstSteps}
          {seedNow && (
            <section className="day-line home-seed" aria-label="Semente do mundo">
              <DayLine title="Plantar a semente" hint="Lugares, gente e uma ameaça, prontos para mudar." opens onClick={() => setSeeding(true)} />
            </section>
          )}
          {seeding && <SeedDialog onClose={() => setSeeding(false)} />}
          <button type="button" className="home-all" aria-haspopup="dialog" onClick={() => setAllOpen(true)}>
            <span className="home-all-title">Ver tudo</span>
            <span className="home-all-hint">{[stepsLeft && 'primeiros passos', (week.steps.length > 0 || week.pull) && 'a sua semana', later.length > 0 && `${Math.min(later.length, 3)} para quando der`, 'mundo', shelf.length > 0 && 'estante', books && 'livros', showRhythm && 'ritmo'].filter(Boolean).join(' · ')}</span>
            <ChevronUp size={18} aria-hidden="true" />
          </button>
          {allOpen && (
            <Modal title="Tudo do universo" className="home-all-sheet" onClose={() => setAllOpen(false)}>
              {started && firstSteps}
              {weekCard}
              {laterCard}
              {worldLine}
              {shown('fichas') && (
                <section className="day-line home-seed" aria-label="Início do Mundo">
                  <DayLine title="Início do Mundo" hint={universe.entities.length ? 'O que falta, o atlas, a wiki e uma ficha nova.' : 'A semente, ou trazer um mundo de outro app.'} onClick={() => go('mundo')} />
                </section>
              )}
              {books}
              <DayStats />
              {growth}
            </Modal>
          )}
        </>
      ) : (
        <>
          <div className="home-layout">
            <div className="home-side">
              {weekCard}
              {laterCard}
              {/* O treino da Oficina mora na Oficina: o Início é do universo. */}
              {firstSteps}
            </div>
            {worldLine}
            {shown('fichas') && <WorldCard />}
            {growth}
          </div>
          {books}
        </>
      )}
    </div>
  )
}
