import { Dices, Flag, ListChecks, Maximize2, Megaphone, Minimize2, NotebookPen, Palette, ScrollText, Swords, Timer, Tv, Users, Volume2, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '../../model/schema'
import { sessionName } from '../../rpg/sessionLife'
import { useWorkspace } from '../../state/workspace'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { Modal } from '../../ui/Modal'
import { MoreMenu } from '../../ui/MoreMenu'
import { PageHelp } from '../../ui/PageTour'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { AnnounceDialog } from './Announce'
import { MesaPresence } from './LiveTable'
import { useRpg } from './rpgContext'
import { AskRollDialog } from './Requests'
import { FOLHA, SessionStage, type Folha } from './SessionStage'
import { SheetPlay } from './SheetPlay'
import { TvDialog } from './TvDialog'

/** No celular, o que não cabe nos três botões do palco mora no ⋯. */
const NO_MENU: [Folha, LucideIcon][] = [
  ['roteiro', ScrollText],
  ['grupo', Users],
  ['registro', NotebookPen],
  ['dados', Dices],
  ['relogios', Timer],
  ['iniciativa', Swords],
  ['som', Volume2],
]

/** Tempo de jogo desde o começo: "1:25". */
function SessionClock({ startedAt }: { startedAt: string | null }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20_000)
    return () => clearInterval(t)
  }, [])
  if (!startedAt) return null
  const min = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 60_000))
  const clock = `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`
  return (
    <span className="sm-clock" role="timer" title="Tempo de jogo" aria-label={`Tempo de jogo: ${Math.floor(min / 60)} h ${min % 60} min`}>
      <span className="mesa-live-dot" aria-hidden="true" />
      <span className="tabular" aria-hidden="true">
        {clock}
      </span>
    </span>
  )
}

/**
 * O modo sessão: quando a sessão começa, o app vira a mesa. Some o menu da escrita; fica a barra
 * da sessão (o nome, o tempo, quem está, anunciar, encerrar) e o palco com a cena (`SessionStage`).
 */
export function SessionMode({ session, diceMode, onTheme, onLeave }: { session: Session; diceMode: ReactNode; onTheme: () => void; onLeave: () => void }) {
  const { universe, readOnly } = useWorkspace()
  const { group, endSession, invite } = useRpg()
  const phone = useMediaQuery('(max-width: 760px)')
  const [announcing, setAnnouncing] = useState(false)
  const [asking, setAsking] = useState(false)
  const [onTv, setOnTv] = useState(false)
  const [folha, setFolha] = useState<Folha | null>(null)
  const [sheetId, setSheetId] = useState<string | null>(null)
  const [full, setFull] = useState(() => Boolean(document.fullscreenElement))
  const name = sessionName(session.number, session.title)
  const sheet = sheetId ? universe.sheets.find((s) => s.id === sheetId) : undefined
  const sheetSystem = sheet ? universe.systems.find((x) => x.id === sheet.systemId) : undefined

  // Enquanto a sessão está na tela, o resto do app (o menu da escrita) sai de cena.
  useEffect(() => {
    document.documentElement.classList.add('session-mode')
    return () => document.documentElement.classList.remove('session-mode')
  }, [])

  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.().catch(() => undefined)
  }

  const encerrar = !readOnly && (
    <ConfirmButton className={phone ? 'more-menu-item sm-end' : 'btn btn-sm sm-end'} question="Encerrar a sessão?" confirmLabel="Encerrar" onConfirm={() => endSession(session.id)}>
      <Flag size={phone ? 16 : 15} /> Encerrar sessão
    </ConfirmButton>
  )

  return (
    <div className={`session-mode-view is-palco${phone ? '' : ' is-larga'}`}>
      <header className="sm-bar">
        <span className="sm-emblem" aria-hidden="true">
          <Dices size={20} />
        </span>
        <div className="sm-title">
          <p className="sm-kicker">
            <span className="sm-live" aria-hidden="true" />
            {phone ? (
              <>
                <span className="sm-kicker-text">Sessão {session.number}</span>
                <SessionClock startedAt={session.startedAt} />
              </>
            ) : (
              <span className="sm-kicker-text">
                {group.name} · Sessão {session.number} · ao vivo
              </span>
            )}
          </p>
          <h1 className="sm-name">{name ?? `Sessão ${session.number}`}</h1>
        </div>
        {!phone && <SessionClock startedAt={session.startedAt} />}
        {!readOnly && <MesaPresence group={group} onInvite={invite} />}
        <div className="sm-acts">
          {!readOnly && !phone && (
            <button type="button" className="btn btn-sm sm-ask" onClick={() => setAsking(true)}>
              <ListChecks size={15} /> Pedir teste
            </button>
          )}
          {!readOnly && !phone && (
            <button type="button" className="btn btn-primary btn-sm sm-announce" onClick={() => setAnnouncing(true)}>
              <Megaphone size={15} /> Anunciar
            </button>
          )}
          {!phone && encerrar}
          <PageHelp tour="sessao" />
          <MoreMenu label="Mais da sessão">
            {(close) => (
              <div className="sm-more">
                {phone && (
                  <div className="sm-more-folhas">
                    {!readOnly &&
                      (
                        [
                          ['Pedir teste', ListChecks, setAsking],
                          ['Anunciar', Megaphone, setAnnouncing],
                        ] as const
                      ).map(([label, Icon, open]) => (
                        <button
                          key={label}
                          type="button"
                          className="more-menu-item"
                          onClick={() => {
                            close()
                            open(true)
                          }}
                        >
                          <Icon size={16} /> {label}
                        </button>
                      ))}
                    {NO_MENU.map(([id, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        className="more-menu-item"
                        onClick={() => {
                          close()
                          setFolha(id)
                        }}
                      >
                        <Icon size={16} /> {FOLHA[id][0]}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className="more-menu-item"
                  onClick={() => {
                    close()
                    setOnTv(true)
                  }}
                >
                  <Tv size={16} /> Mostrar na TV
                </button>
                <div className="sm-more-dice">{diceMode}</div>
                {!readOnly && (
                  <button
                    type="button"
                    className="more-menu-item"
                    onClick={() => {
                      close()
                      onTheme()
                    }}
                  >
                    <Palette size={16} /> Tema da Mesa
                  </button>
                )}
                <button
                  type="button"
                  className="more-menu-item"
                  onClick={() => {
                    close()
                    toggleFull()
                  }}
                >
                  {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />} {full ? 'Sair da tela cheia' : 'Tela cheia'}
                </button>
                <button
                  type="button"
                  className="more-menu-item sm-leave"
                  title="A sessão continua, e dá para voltar de qualquer lugar"
                  onClick={() => {
                    close()
                    onLeave()
                  }}
                >
                  <X size={16} /> Sair do modo sessão
                </button>
                {phone && encerrar}
              </div>
            )}
          </MoreMenu>
        </div>
      </header>

      <SessionStage session={session} large={!phone} folha={folha} onFolha={setFolha} onSheet={setSheetId} onAsk={() => setAsking(true)} onAnnounce={() => setAnnouncing(true)} />

      {announcing && <AnnounceDialog onClose={() => setAnnouncing(false)} />}
      {onTv && <TvDialog group={group} onClose={() => setOnTv(false)} />}
      {asking && <AskRollDialog onClose={() => setAsking(false)} />}
      {sheet && (
        <Modal about="A ficha de jogo do personagem durante a sessão: role direto daqui; o resultado entra no registro." title={`Ficha de ${sheet.name}`} side onClose={() => setSheetId(null)}>
          {sheetSystem ? <SheetPlay sheet={sheet} system={sheetSystem} /> : <p className="muted small">Esta ficha não tem sistema: escolha um em Personagens.</p>}
        </Modal>
      )}
    </div>
  )
}
