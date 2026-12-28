import { ArrowLeft, ArrowRight, BookOpen, Drama, NotebookPen, RotateCcw, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MentionMatcher } from '../logic/detection'
import { discoveries, readerBook, readerEntities, readerText, type ReaderEntity, type ReaderItem } from '../logic/reader'
import { kindLabel, kindPlural } from '../model/labels'
import type { Universe } from '../model/schema'
import { byId, ownTitle, sceneTitle } from '../model/universe'
import { sceneWithoutSecrets } from '../share/readerCopy'
import { recall, remember } from '../state/prefs'
import { MiniGraph } from '../ui/MiniGraph'
import { ChapterReactions, type ReactionsApi } from './ChapterReactions'
import { ReadAloudBar, ReadAloudButton } from './ReadAloud'
import { useReadAloud } from './useReadAloud'
import { CommentFab, CommentSheet, type SendComment } from './ReaderComment'
import { useSelectedQuote } from './useSelectedQuote'
import { Picture } from '../images/Picture'
import { PageHelp } from '../ui/PageTour'
import { paragrafosDe, trechosDaCena } from '../logic/novela'
import { NovelaStage, type Autor, type Sozinho } from './NovelaStage'

interface DocNode {
  type: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: { type: string }[]
  content?: DocNode[]
}

interface Progress {
  current: number
  /** A cena mais longe já lida: o caderno mostra tudo até ela. */
  furthest: number
  /** Onde estava a rolagem dentro da cena atual (px). */
  top?: number
  /** O parágrafo onde estava, para trocar entre o texto e a novela sem perder o lugar. */
  par?: number
}

/** Aparência da página: só deste aparelho. */
interface Look {
  /** Tamanho da letra, em px. */
  size: number
  tema: 'app' | 'papel' | 'sepia' | 'noite'
  fonte: 'serifa' | 'sem-serifa'
  /** Novela visual: o trecho aparece inteiro, sem letra por letra. */
  inteiro?: boolean
}
const DEFAULT_LOOK: Look = { size: 18, tema: 'app', fonte: 'serifa' }
const TEMA_LABEL: Record<Look['tema'], string> = { app: 'Igual ao app', papel: 'Papel', sepia: 'Sépia', noite: 'Noite' }

function loadLook(): Look {
  try {
    const saved = JSON.parse(recall('leitor-aparencia') ?? 'null') as Partial<Look> | null
    if (saved) return { ...DEFAULT_LOOK, ...saved, size: Math.min(28, Math.max(14, Number(saved.size) || DEFAULT_LOOK.size)) }
  } catch {
    // Preferência ilegível: usa o padrão.
  }
  return DEFAULT_LOOK
}

type Tab = 'quem' | 'descobertas' | 'relacoes' | 'linha'

/** Ajudas de leitura: o leitor escolhe quanto o Papirus aparece. Nada é obrigatório. */
interface Aids {
  /** Nomes no texto abrem a ficha no caderno. */
  nomes: boolean
  /** Ao fim da cena, um quadro com o que entrou no caderno. */
  resumo: boolean
  /** Aviso discreto (+3) quando o caderno ganha algo. */
  novidades: boolean
  /** O caderno existe. Desligado: só o texto. */
  caderno: boolean
}
const PRESETS = {
  texto: { nomes: false, resumo: false, novidades: false, caderno: false },
  discreto: { nomes: true, resumo: false, novidades: true, caderno: true },
  tudo: { nomes: true, resumo: true, novidades: true, caderno: true },
} satisfies Record<string, Aids>
type Preset = keyof typeof PRESETS
const PRESET_LABEL: Record<Preset, string> = { texto: 'Só o texto', discreto: 'Discreto', tudo: 'Com tudo' }
const presetOf = (a: Aids): Preset | null =>
  (Object.keys(PRESETS) as Preset[]).find((k) => (Object.keys(a) as (keyof Aids)[]).every((x) => PRESETS[k][x] === a[x])) ?? null

function loadAids(): Aids {
  try {
    const saved = JSON.parse(recall('leitor-ajudas') ?? 'null') as Partial<Aids> | null
    if (saved) return { ...PRESETS.discreto, ...saved }
  } catch {
    // Preferência ilegível: usa o padrão.
  }
  return PRESETS.discreto
}

/**
 * Modo leitor: o livro cena a cena e, ao lado, o caderno do leitor, que se preenche
 * conforme a leitura (quem apareceu, o que se descobriu), sem spoiler.
 * O progresso fica salvo neste navegador.
 */
export function ReaderView({
  universe,
  storageKey,
  onClose,
  closeLabel = 'Fechar o modo leitor',
  footer,
  startAt,
  endAt,
  only,
  onProgress,
  onComment,
  commenterName,
  reactions,
  actions,
  autorNovela,
}: {
  universe: Universe
  storageKey: string
  onClose?: () => void
  closeLabel?: string
  footer?: ReactNode
  /** Onde começar quando este aparelho ainda não leu (o "continuar lendo" de outro aparelho). */
  startAt?: number
  /** Com um livro escolhido: a última cena dele (o "Ouvir" para no fim do livro, sem entrar no próximo). */
  endAt?: number
  /** O link de um livro só: a leitura não sai destas cenas. O caderno sabe das de antes (quem lê o volume 2 já leu o 1) e nunca das de depois. */
  only?: { from: number; to: number }
  /** Avisa onde a pessoa está (para "continuar lendo" e "quem leu até onde"). */
  onProgress?: (current: number, furthest: number, total: number) => void
  /** Leitor beta: mandar comentários para quem escreveu. */
  onComment?: SendComment
  /** Nome de quem está com conta (sem perguntar). */
  commenterName?: string
  /** Lendo pela estante: reações no fim de cada capítulo. */
  reactions?: ReactionsApi
  /** Botões a mais no alto (na estante: folhear e ver as páginas do livro diagramado). */
  actions?: ReactNode
  /** Só o autor, no próprio Papirus: corrigir quem fala na novela e completar apelidos. */
  autorNovela?: { onFala: (sceneId: string, par: number, fala: string | null) => void; onApelido: (entityId: string, apelido: string) => void }
}) {
  const book = useMemo(() => readerBook(universe), [universe])
  const total = book.scenes.length
  const from = only?.from ?? 0
  const last = only ? Math.min(only.to, total - 1) : total - 1
  const [progress, setProgress] = useState<Progress>(() => {
    try {
      const saved = JSON.parse(recall(storageKey) ?? 'null') as Progress | null
      if (saved && Number.isInteger(saved.current) && Number.isInteger(saved.furthest)) {
        const end = Math.max(0, last)
        const current = Math.max(from, Math.min(saved.current, end))
        const mesma = current === saved.current
        return { current, furthest: Math.min(Math.max(saved.furthest, current), end), top: mesma ? Math.max(0, Number(saved.top) || 0) : 0, par: mesma && Number.isInteger(saved.par) ? saved.par : undefined }
      }
    } catch {
      // Progresso ilegível: começa do início.
    }
    const start = Math.min(Math.max(from, startAt ?? from), Math.max(0, last))
    return { current: start, furthest: start }
  })
  const { current, furthest } = progress
  // Só quando muda de cena (não a cada rolagem).
  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress
  useEffect(() => {
    onProgressRef.current?.(current, furthest, total)
  }, [current, furthest, total])
  const [tab, setTab] = useState<Tab>('quem')
  const [selected, setSelected] = useState<string | null>(null)
  const [aids, setAidsState] = useState<Aids>(loadAids)
  const setAids = (a: Aids) => {
    setAidsState(a)
    remember('leitor-ajudas', JSON.stringify(a))
    if (!a.caderno) setNotebookOpen(false)
  }
  const [aidsOpen, setAidsOpen] = useState(false)
  // O caderno começa aberto só para quem quer tudo (e tem tela larga); nos outros casos, abre quando pedir.
  const [notebookOpen, setNotebookOpen] = useState(() => presetOf(loadAids()) === 'tudo' && !matchMedia('(max-width: 900px)').matches)
  const [fresh, setFresh] = useState(0)
  const pageRef = useRef<HTMLDivElement>(null)
  const selectedQuote = useSelectedQuote(pageRef, Boolean(onComment))
  const [commenting, setCommenting] = useState<{ quote: string } | null>(null)
  const [look, setLookState] = useState<Look>(loadLook)
  const setLook = (l: Look) => {
    setLookState(l)
    remember('leitor-aparencia', JSON.stringify(l))
  }
  // Voltou no meio de uma cena: leva para onde parou e avisa (some sozinho).
  const [resumed, setResumed] = useState(() => (progress.top ?? 0) > 120)
  useEffect(() => {
    const top = progress.top ?? 0
    if (top > 0) requestAnimationFrame(() => pageRef.current?.scrollTo({ top }))
    const t = setTimeout(() => setResumed(false), 4000)
    return () => clearTimeout(t)
    // Só ao abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const saveScroll = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onScroll = () => {
    if (saveScroll.current) clearTimeout(saveScroll.current)
    saveScroll.current = setTimeout(() => {
      const top = Math.round(pageRef.current?.scrollTop ?? 0)
      setProgress((p) => (p.top === top ? p : { ...p, top }))
    }, 400)
  }

  useEffect(() => {
    remember(storageKey, JSON.stringify(progress))
  }, [storageKey, progress])

  const known = useMemo(() => readerEntities(book, furthest), [book, furthest])
  const knownIds = useMemo(() => new Set(known.map((e) => e.entity.id)), [known])
  const matcher = useMemo(
    () => new MentionMatcher(aids.nomes && aids.caderno ? [...book.entities.values()].filter((e) => knownIds.has(e.id)) : []),
    [book, knownIds, aids.nomes, aids.caderno],
  )
  const found = useMemo(() => discoveries(book, current), [book, current])

  // Novela visual (plano 09): o aparelho lembra se a pessoa prefere assim.
  const [novelaPref, setNovelaState] = useState(() => recall('leitor-novela') === '1')
  // O autor pode desligar a novela no universo dele (Ajustes › Universo).
  const novelaPermitida = universe.settings.novela !== false
  const novela = novelaPref && novelaPermitida
  const novelaScene = book.scenes[current]
  // Quem pode ter rosto: personagens que o leitor já conhece nesta cena (os secretos já ficaram de fora).
  const pessoas = useMemo(
    () => new Map([...book.entities.values()].filter((e) => e.kind === 'personagem' && (book.first.get(e.id) ?? Infinity) <= current).map((e) => [e.id, e])),
    [book, current],
  )
  const novelaMatcher = useMemo(() => new MentionMatcher([...book.entities.values()]), [book])
  const trechos = useMemo(
    () => (novela && novelaScene ? trechosDaCena(novelaScene.doc, { matcher: novelaMatcher, pessoas: new Set(pessoas.keys()), presentes: novelaScene.presentIds }) : []),
    [novela, novelaScene, novelaMatcher, pessoas],
  )
  // Para o autor: quem pode falar, primeiro os da cena (presentes ou citados), depois os outros que o leitor já conhece.
  const autorStage = useMemo((): Autor | undefined => {
    if (!autorNovela || !novela || !novelaScene) return undefined
    const daCena = new Set(novelaScene.presentIds)
    for (const p of paragrafosDe(novelaScene.doc)) for (const m of novelaMatcher.find(p.text)) daCena.add(m.entityId)
    const todas = [...pessoas.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    return {
      nestaCena: todas.filter((e) => daCena.has(e.id)),
      outras: todas.filter((e) => !daCena.has(e.id)),
      onFala: (par, fala) => autorNovela.onFala(novelaScene.id, par, fala),
      onApelido: autorNovela.onApelido,
    }
  }, [autorNovela, novela, novelaScene, novelaMatcher, pessoas])
  // Avançar sozinho na novela (automático ou com a voz): vale de uma cena para a outra, até um toque parar.
  const [sozinho, setSozinho] = useState<Sozinho>('nao')
  const setNovela = (on: boolean) => {
    setSozinho('nao')
    // A voz do texto não continua por baixo da novela.
    if (on && voice.state !== 'parado') voice.stop()
    if (on) {
      // Do texto para a novela: começa no primeiro parágrafo que está à vista.
      const wrap = pageRef.current
      const top = wrap?.getBoundingClientRect().top ?? 0
      const visto = [...(wrap?.querySelectorAll<HTMLElement>('[data-par]') ?? [])].find((el) => el.getBoundingClientRect().bottom > top + 8)
      const par = visto ? Number(visto.dataset.par) : undefined
      setProgress((p) => ({ ...p, par: (p.top ?? 0) > 0 ? par : undefined }))
    }
    setNovelaState(on)
    remember('leitor-novela', on ? '1' : '0')
  }
  // Da novela para o texto: leva ao mesmo parágrafo e o marca por um instante.
  const voltouDaNovela = useRef(false)
  useEffect(() => {
    if (novela) {
      voltouDaNovela.current = true
      return
    }
    if (!voltouDaNovela.current) return
    voltouDaNovela.current = false
    const el = progress.par !== undefined ? pageRef.current?.querySelector<HTMLElement>(`[data-par="${progress.par}"]`) : null
    if (!el) return
    el.scrollIntoView({ block: 'center' })
    el.classList.add('leitor-aqui')
    const t = setTimeout(() => el.classList.remove('leitor-aqui'), 2200)
    return () => clearTimeout(t)
    // Só quando troca de jeito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novela])

  const go = (i: number) => {
    if (i < from || i > last) return
    setProgress((p) => {
      if (i > p.furthest) {
        const d = discoveries(book, i)
        const n = d.entities.length + d.items.length
        if (n) setFresh(n)
      }
      return { current: i, furthest: Math.max(p.furthest, i), top: 0 }
    })
    pageRef.current?.scrollTo({ top: 0 })
  }

  // Ouvir: no fim do capítulo, vai para o próximo (e continua lendo).
  const voice = useReadAloud(
    pageRef,
    String(current),
    () => {
      if (current >= last || (endAt !== undefined && current >= endAt)) return false
      go(current + 1)
      return true
    },
    // Lembra o parágrafo onde a voz parou (por livro, como a página); o nome vai para a tela de bloqueio.
    { memoryKey: `${storageKey}:voz`, title: (book.scenes[current] && ownTitle(book.scenes[current])) || universe.name },
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return
      // Na novela, as setas andam pelos trechos (a própria novela cuida delas).
      if (novela && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return
      if (e.key === 'ArrowRight') go(current + 1)
      else if (e.key === 'ArrowLeft') go(current - 1)
      else if (e.key === 'Escape') {
        // O Esc fecha primeiro o que está por cima: o "Como ler" (que cuida de si) e, no celular, o caderno.
        if (aidsOpen) return
        if (notebookOpen && matchMedia('(max-width: 900px)').matches) return setNotebookOpen(false)
        onClose?.()
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  const openCard = (id: string) => {
    setSelected(id)
    setTab('quem')
    setNotebookOpen(true)
    setFresh(0)
    requestAnimationFrame(() => document.getElementById(`leitor-ficha-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  if (!total) {
    return (
      <div className="leitor leitor-empty">
        <BookOpen size={28} aria-hidden="true" />
        <p>Ainda não há cenas para ler em “{universe.name}”.</p>
        {onClose && (
          <button type="button" className="btn" onClick={onClose}>
            {closeLabel}
          </button>
        )}
      </div>
    )
  }

  const scene = book.scenes[current]
  // Cena sem título: o leitor vê “Cena N”, e não o nome de fábrica (“Nova cena”).
  const heading = (scene && ownTitle(scene)) || `Cena ${current - from + 1}`
  const story = scene.storyId ? byId(universe, 'stories', scene.storyId) : null
  const pct = Math.round(((furthest - from + 1) / (last - from + 1)) * 100)

  return (
    <div
      className={`leitor${notebookOpen ? ' leitor-com-caderno' : ''}`}
      data-tema={look.tema}
      data-fonte={look.fonte}
      style={{ '--leitor-size': `${look.size}px` } as React.CSSProperties}
    >
      <header className="leitor-top">
        {onClose && (
          <button type="button" className="btn-icon" aria-label={closeLabel} title={closeLabel} onClick={onClose}>
            <X size={18} />
          </button>
        )}
        <div className="leitor-where">
          <span className="leitor-book">{universe.name}</span>
          <label className="sr-only" htmlFor="leitor-cena">
            Ir para a cena
          </label>
          <select id="leitor-cena" className="input input-sm leitor-jump" value={current} onChange={(e) => go(Number(e.target.value))}>
            {book.scenes.slice(from, last + 1).map((s, k) => (
              <option key={s.id} value={from + k} disabled={from + k > furthest + 1}>
                {k + 1}. {from + k > furthest + 1 ? 'Ainda não lida' : sceneTitle(sceneWithoutSecrets(s))}
              </option>
            ))}
          </select>
        </div>
        <div className="leitor-progress" role="progressbar" aria-label="Quanto já leu" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <span style={{ width: `${pct}%` }} />
        </div>
        {actions}
        {novelaPermitida && (
        <button
          type="button"
          className="btn btn-sm btn-ghost leitor-novela-btn"
          title={novela ? 'Voltar ao texto, no mesmo ponto' : 'Ler como novela visual: um trecho por toque, com o rosto de quem fala'}
          onClick={() => setNovela(!novela)}
        >
          {novela ? <BookOpen size={15} aria-hidden="true" /> : <Drama size={15} aria-hidden="true" />}{' '}
          <span className="leitor-btn-label">{novela ? 'Texto' : <><span className="leitor-largo">Novela visual</span><span className="leitor-curto">Novela</span></>}</span>
        </button>
        )}
        {!novela && <ReadAloudButton onStart={voice.start} />}
        <div className="leitor-aids-wrap">
          <button type="button" className="btn btn-sm btn-ghost" aria-expanded={aidsOpen} aria-controls="leitor-ajudas" onClick={() => setAidsOpen(!aidsOpen)}>
            <SlidersHorizontal size={15} aria-hidden="true" /> <span className="leitor-btn-label">Como ler</span>
          </button>
          {aidsOpen && <AidsPanel aids={aids} onChange={setAids} look={look} onLook={setLook} onClose={() => setAidsOpen(false)} novela={novela} />}
        </div>
        {aids.caderno && (
        <button
          type="button"
          className={`btn btn-sm leitor-caderno-btn${fresh && aids.novidades ? ' has-new' : ''}`}
          aria-expanded={notebookOpen}
          aria-controls="leitor-caderno"
          onClick={() => {
            setNotebookOpen(!notebookOpen)
            setFresh(0)
          }}
        >
          <NotebookPen size={15} aria-hidden="true" /> <span className="leitor-btn-label">Caderno</span>
          {fresh > 0 && aids.novidades && (
            <span className="leitor-new-count" aria-label={`${fresh} ${fresh === 1 ? 'nova' : 'novas'}`} title={`${fresh} ${fresh === 1 ? 'anotação nova' : 'anotações novas'} no caderno`}>
              +{fresh}
            </span>
          )}
        </button>
        )}
        <PageHelp tour="leitor" />
      </header>

      <div className="leitor-body">
        {novela && (
          <NovelaStage
            key={scene.id}
            trechos={trechos}
            pessoas={pessoas}
            lugar={scene.placeId ? (book.entities.get(scene.placeId) ?? null) : null}
            inicio={inicioDaNovela(trechos, progress.par)}
            autor={autorStage}
            sozinho={sozinho}
            onSozinho={setSozinho}
            onFimSozinho={current < last && !(endAt !== undefined && current >= endAt) ? () => go(current + 1) : undefined}
            inteiro={!!look.inteiro}
            onPosicao={(par) => setProgress((p) => (p.par === par ? p : { ...p, par }))}
            fim={
              <>
                <p className="novela-fim-titulo">Fim de “{heading}”</p>
                {aids.caderno && aids.novidades && found.entities.length + found.items.length > 0 && (
                  <button type="button" className="leitor-found-quiet" onClick={() => { setNotebookOpen(true); setFresh(0) }}>
                    <NotebookPen size={13} aria-hidden="true" /> {found.entities.length + found.items.length} {found.entities.length + found.items.length === 1 ? 'anotação nova' : 'anotações novas'} no caderno
                  </button>
                )}
                {current < last ? (
                  <button type="button" className="btn btn-primary" onClick={() => go(current + 1)}>
                    Próxima cena <ArrowRight size={16} />
                  </button>
                ) : (
                  <span className="leitor-end">Fim, por enquanto.</span>
                )}
              </>
            }
          />
        )}
        <div className="leitor-page-wrap" ref={pageRef} onScroll={onScroll} hidden={novela}>
          {resumed && !novela && (
            <p className="leitor-resumed" role="status">
              Você voltou para onde parou.{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  pageRef.current?.scrollTo({ top: 0 })
                  setResumed(false)
                }}
              >
                Ir para o começo da cena
              </button>
            </p>
          )}
          <article className="leitor-page" key={scene.id}>
            {story && <p className="leitor-story">{story.title}</p>}
            <h1 className="leitor-title">{heading}</h1>
            <SceneText doc={scene.doc as DocNode} matcher={matcher} onName={openCard} />

            {aids.caderno && !aids.resumo && aids.novidades && found.entities.length + found.items.length > 0 && (
              <button type="button" className="leitor-found-quiet" onClick={() => { setNotebookOpen(true); setFresh(0) }}>
                <NotebookPen size={13} aria-hidden="true" /> {found.entities.length + found.items.length} {found.entities.length + found.items.length === 1 ? 'anotação nova' : 'anotações novas'} no caderno
              </button>
            )}
            {aids.caderno && aids.resumo && (found.entities.length > 0 || found.items.length > 0) && (
              <section className="leitor-found" aria-label="Novo no caderno">
                <h2>
                  <Sparkles size={15} aria-hidden="true" /> Novo no caderno
                </h2>
                <div className="leitor-found-list">
                  {found.entities.map((e, i) => (
                    <button key={e.id} type="button" className="leitor-found-card is-person" style={{ animationDelay: `${i * 90}ms` }} onClick={() => openCard(e.id)}>
                      <span className="leitor-found-kind">{kindLabel(e.kind)}</span>
                      <strong>{e.name}</strong>
                    </button>
                  ))}
                  {found.items.map((it, i) => (
                    <div key={`${it.kind}-${i}`} className="leitor-found-card" style={{ animationDelay: `${(found.entities.length + i) * 90}ms` }}>
                      <span className="leitor-found-kind">{it.kind === 'trecho' ? `Sobre ${it.tag}` : it.kind === 'relacao' ? 'Ligação' : 'Anotado'}</span>
                      <span>
                        {it.text}
                        {it.kind === 'fato' && it.tag && <em className="muted"> ({it.tag})</em>}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {reactions && <ChapterReactions sceneId={scene.id} api={reactions} />}
            <nav className="leitor-nav" aria-label="Cenas">
              <button type="button" className="btn btn-ghost" disabled={current === from} onClick={() => go(current - 1)}>
                <ArrowLeft size={16} /> Anterior
              </button>
              <span className="muted small tabular">
                {current - from + 1} de {last - from + 1}
              </span>
              {current < last ? (
                <button type="button" className="btn btn-primary" onClick={() => go(current + 1)}>
                  Próxima cena <ArrowRight size={16} />
                </button>
              ) : (
                <span className="leitor-end">Fim, por enquanto.</span>
              )}
            </nav>
            {onComment && (
              <button type="button" className="link-btn small leitor-comment-scene" onClick={() => setCommenting({ quote: '' })}>
                Comentar só para quem escreveu
              </button>
            )}
            {footer}
          </article>
        </div>

        {notebookOpen && aids.caderno && (
          <Notebook
            known={known}
            book={book}
            from={from}
            furthest={furthest}
            current={current}
            tab={tab}
            setTab={setTab}
            selected={selected}
            setSelected={setSelected}
            onClose={() => setNotebookOpen(false)}
            onRestart={() => {
              setProgress({ current: from, furthest: from })
              setSelected(null)
              pageRef.current?.scrollTo({ top: 0 })
            }}
          />
        )}
      </div>
      <ReadAloudBar voice={voice} />
      {onComment && selectedQuote && !commenting && <CommentFab onClick={() => setCommenting({ quote: selectedQuote })} />}
      {onComment && commenting && (
        <CommentSheet sceneId={scene.id} sceneTitle={heading} quote={commenting.quote} onSend={onComment} signedName={commenterName} onClose={() => setCommenting(null)} />
      )}
    </div>
  )
}

/** O texto da cena, com os nomes já conhecidos clicáveis. */
function SceneText({ doc, matcher, onName }: { doc: DocNode; matcher: MentionMatcher; onName: (id: string) => void }) {
  const inline = (n: DocNode, key: string): ReactNode => {
    if (n.type === 'text') {
      const text = n.text ?? ''
      const parts: ReactNode[] = []
      let last = 0
      for (const m of matcher.find(text)) {
        if (m.from < last) continue
        if (m.from > last) parts.push(text.slice(last, m.from))
        parts.push(
          <button key={`${key}-${m.from}`} type="button" className="leitor-name" onClick={() => onName(m.entityId)}>
            {text.slice(m.from, m.to)}
          </button>,
        )
        last = m.to
      }
      if (last < text.length) parts.push(text.slice(last))
      let node: ReactNode = <>{parts}</>
      for (const mk of n.marks ?? []) {
        if (mk.type === 'bold') node = <strong>{node}</strong>
        else if (mk.type === 'italic') node = <em>{node}</em>
        else if (mk.type === 'strike') node = <s>{node}</s>
      }
      return <span key={key}>{node}</span>
    }
    if (n.type === 'hardBreak') return <br key={key} />
    return <span key={key}>{(n.content ?? []).map((c, i) => inline(c, `${key}-${i}`))}</span>
  }
  return (
    <div className="leitor-text">
      {(doc.content ?? []).map((n, i) => {
        if (n.type === 'horizontalRule')
          return (
            <p key={i} data-par={i} className="leitor-sep" aria-hidden="true">
              ⁂
            </p>
          )
        if (n.type === 'image')
          return (
            <figure key={i} data-par={i} className="scene-figure">
              <Picture value={String(n.attrs?.src ?? '')} alt={String(n.attrs?.alt ?? '')} />
            </figure>
          )
        if (n.type === 'blockquote') return <blockquote key={i} data-par={i}>{(n.content ?? []).map((c, j) => <p key={j}>{inline(c, `${i}-${j}`)}</p>)}</blockquote>
        if (!(n.content ?? []).length) return null
        if (n.type === 'heading') return <h2 key={i} data-par={i}>{inline(n, `${i}`)}</h2>
        return <p key={i} data-par={i}>{inline(n, `${i}`)}</p>
      })}
    </div>
  )
}

function Notebook({
  known,
  book,
  from,
  furthest,
  current,
  tab,
  setTab,
  selected,
  setSelected,
  onClose,
  onRestart,
}: {
  known: ReaderEntity[]
  book: ReturnType<typeof readerBook>
  /** Onde o livro do link começa: a conta das cenas parte daí. */
  from: number
  furthest: number
  current: number
  tab: Tab
  setTab: (t: Tab) => void
  selected: string | null
  setSelected: (id: string | null) => void
  onClose: () => void
  onRestart: () => void
}) {
  const [query, setQuery] = useState('')
  const [confirmRestart, setConfirmRestart] = useState(false)
  const facts = book.facts.filter((f) => f.at <= furthest)
  const relations = book.relations.filter((r) => r.at <= furthest)
  const events = book.events.filter((e) => e.at <= furthest)
  const passages = useMemo(() => {
    const out: ReaderItem[] = []
    for (let i = 0; i <= furthest; i++) out.push(...discoveries(book, i).items.filter((x) => x.kind === 'trecho'))
    return out
  }, [book, furthest])
  const timeline = [...passages, ...facts].sort((a, b) => a.at - b.at)
  const q = query.trim().toLowerCase()
  const shown = q ? known.filter((e) => [e.entity.name, ...e.entity.aliases, e.summary].some((t) => t.toLowerCase().includes(q))) : known
  const kinds = [...new Set(shown.map((e) => e.entity.kind))]

  return (
    <aside id="leitor-caderno" className="leitor-caderno" aria-label="Caderno do leitor">
      <div className="leitor-caderno-head">
        <h2>Caderno</h2>
        <span className="muted tiny">Só o que você já leu</span>
        <button type="button" className="btn-icon btn-sm" aria-label="Fechar o caderno" onClick={onClose}>
          <X size={15} />
        </button>
      </div>
      <div className="segmented leitor-tabs" role="tablist" aria-label="Partes do caderno">
        {(
          [
            ['quem', `Quem é quem (${known.length})`],
            ['descobertas', `Descobertas (${timeline.length})`],
            ['relacoes', `Ligações (${relations.length})`],
            ['linha', `Linha do tempo (${events.length})`],
          ] as [Tab, string][]
        ).map(([t, label]) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {label}
          </button>
        ))}
      </div>

      <div className="leitor-caderno-body">
        {tab === 'quem' && (
          <>
            {known.length > 4 && <input className="input input-sm" data-livre aria-label="Procurar no caderno" placeholder="Procurar…" value={query} onChange={(e) => setQuery(e.target.value)} />}
            {!known.length && <p className="muted small">Ninguém ainda. Conforme você lê, quem aparece entra aqui.</p>}
            {kinds.map((k) => (
              <section key={k} className="leitor-kind">
                <h3>{kindPlural(k)}</h3>
                {shown
                  .filter((e) => e.entity.kind === k)
                  .map((e) => {
                    const open = selected === e.entity.id
                    const about = [...facts, ...relations].filter((x) => x.entityIds.includes(e.entity.id))
                    return (
                      <div key={e.entity.id} id={`leitor-ficha-${e.entity.id}`} className={`leitor-card${open ? ' is-open' : ''}${e.first === current ? ' is-new' : ''}`}>
                        <button type="button" className="leitor-card-head" aria-expanded={open} onClick={() => setSelected(open ? null : e.entity.id)}>
                          <strong>{e.entity.name}</strong>
                          {e.first === current && <span className="leitor-badge">novo</span>}
                          <span className="muted tiny">{e.first < from ? 'antes deste livro' : `cena ${e.first - from + 1}`}</span>
                        </button>
                        {e.summary && <p className="small">{e.summary}</p>}
                        {open && (
                          <div className="leitor-card-more">
                            {e.description && <p className="small leitor-desc">{e.description}</p>}
                            {e.fields.length > 0 && (
                              <dl className="leitor-fields">
                                {e.fields.map((f) => (
                                  <div key={f.key}>
                                    <dt>{f.key}</dt>
                                    <dd>{f.value}</dd>
                                  </div>
                                ))}
                              </dl>
                            )}
                            {about.length > 0 && (
                              <ul className="leitor-about">
                                {about.map((x, i) => (
                                  <li key={i}>
                                    {x.text}
                                    {x.kind === 'fato' && x.tag && <em className="muted"> ({x.tag})</em>}
                                  </li>
                                ))}
                              </ul>
                            )}
                            {!e.description && !e.fields.length && !about.length && <p className="muted tiny">Por enquanto, só isso.</p>}
                          </div>
                        )}
                      </div>
                    )
                  })}
              </section>
            ))}
          </>
        )}

        {tab === 'descobertas' &&
          (timeline.length ? (
            <ol className="leitor-timeline">
              {timeline.map((x, i) => (
                <li key={i}>
                  <span className="muted tiny">
                    {x.at < from ? 'Antes deste livro' : `Cena ${x.at - from + 1}`}
                    {x.kind === 'trecho' && ` · sobre ${x.tag}`}
                  </span>
                  <span className="small">
                    {x.text}
                    {x.kind === 'fato' && x.tag && <em className="muted"> ({x.tag})</em>}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted small">Nada descoberto ainda. Continue lendo.</p>
          ))}

        {tab === 'linha' &&
          (events.length ? (
            <ol className="leitor-timeline leitor-years">
              {events.map((ev) => {
                const text = readerText(ev.description, furthest, book.scenes)
                return (
                  <li key={ev.id} className={ev.at === current ? 'is-new' : undefined}>
                    <span className="leitor-year tabular">{ev.when}</span>
                    <span className="small">
                      <strong>{ev.title}</strong>
                      {text && <span className="muted"> — {text}</span>}
                    </span>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="muted small">Nenhum acontecimento ainda. Eles entram quando quem participou deles aparece na história.</p>
          ))}

        {tab === 'relacoes' && relations.length > 1 && (() => {
          const linked = new Set(relations.flatMap((r) => r.entityIds))
          return (
            <MiniGraph
              nodes={known.filter((e) => linked.has(e.entity.id)).map((e) => ({ id: e.entity.id, label: e.entity.name, isNew: e.first === current }))}
              edges={relations.map((r) => ({ from: r.entityIds[0], to: r.entityIds[1], isNew: r.at === current }))}
              onPick={(id) => {
                setSelected(id)
                setTab('quem')
              }}
            />
          )
        })()}
        {tab === 'relacoes' &&
          (relations.length ? (
            <ul className="leitor-timeline">
              {relations.map((r, i) => (
                <li key={i}>
                  <span className="muted tiny">{r.at < from ? 'desde antes deste livro' : `desde a cena ${r.at - from + 1}`}</span>
                  <span className="small">{r.text}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">Nenhuma ligação ainda.</p>
          ))}
      </div>

      <div className="leitor-caderno-foot">
        {confirmRestart ? (
          <>
            <span className="tiny">Começar do zero? O caderno se esvazia.</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setConfirmRestart(false)
                onRestart()
              }}
            >
              Recomeçar
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmRestart(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" className="link-btn tiny" onClick={() => setConfirmRestart(true)}>
            <RotateCcw size={12} /> Ler de novo do começo
          </button>
        )}
      </div>
    </aside>
  )
}

/** "Como ler": quanto o Papirus aparece durante a leitura. */
function AidsPanel({ aids, onChange, look, onLook, onClose, novela }: { aids: Aids; onChange: (a: Aids) => void; look: Look; onLook: (l: Look) => void; onClose: () => void; novela: boolean }) {
  const preset = presetOf(aids)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const onDown = (e: PointerEvent) => !(e.target as HTMLElement).closest('.leitor-aids-wrap') && onClose()
    addEventListener('keydown', onKey)
    addEventListener('pointerdown', onDown)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onDown)
    }
  }, [onClose])
  const toggle = (k: keyof Aids, label: string, hint: string) => (
    <label className="check leitor-aid">
      <input type="checkbox" checked={aids[k]} disabled={k !== 'caderno' && !aids.caderno} onChange={(e) => onChange({ ...aids, [k]: e.target.checked })} />
      <span>
        {label}
        <span className="muted tiny">{hint}</span>
      </span>
    </label>
  )
  return (
    <div id="leitor-ajudas" className="leitor-aids" role="group" aria-label="Como ler">
      <div className="leitor-look">
        <span className="field-label">Letra</span>
        <div className="leitor-size">
          <button type="button" className="btn btn-sm btn-ghost" aria-label="Letra menor" disabled={look.size <= 14} onClick={() => onLook({ ...look, size: look.size - 1 })}>
            A−
          </button>
          <span className="tabular small" aria-live="polite">
            {look.size}px
          </span>
          <button type="button" className="btn btn-sm btn-ghost" aria-label="Letra maior" disabled={look.size >= 28} onClick={() => onLook({ ...look, size: look.size + 1 })}>
            A+
          </button>
        </div>
        <div className="segmented" role="radiogroup" aria-label="Fonte do texto">
          <button type="button" role="radio" aria-checked={look.fonte === 'serifa'} className="leitor-font-serifa" onClick={() => onLook({ ...look, fonte: 'serifa' })}>
            Com serifa
          </button>
          <button type="button" role="radio" aria-checked={look.fonte === 'sem-serifa'} className="leitor-font-sem" onClick={() => onLook({ ...look, fonte: 'sem-serifa' })}>
            Sem serifa
          </button>
        </div>
        <span className="field-label">Página</span>
        <div className="leitor-temas" role="radiogroup" aria-label="Cor da página">
          {(Object.keys(TEMA_LABEL) as Look['tema'][]).map((t) => (
            <button key={t} type="button" role="radio" aria-checked={look.tema === t} className={`leitor-tema leitor-tema-${t}`} onClick={() => onLook({ ...look, tema: t })}>
              <span className="leitor-tema-swatch" aria-hidden="true" />
              {TEMA_LABEL[t]}
            </button>
          ))}
        </div>
      </div>
      <span className="field-label">Ajudas</span>
      <div className="segmented" role="radiogroup" aria-label="Ajudas de leitura">
        {(Object.keys(PRESETS) as Preset[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={preset === k} onClick={() => onChange(PRESETS[k])}>
            {PRESET_LABEL[k]}
          </button>
        ))}
      </div>
      {toggle('caderno', 'Caderno do leitor', 'Quem é quem, o que já se sabe, ligações e linha do tempo, só até onde você leu.')}
      {toggle('nomes', 'Nomes no texto abrem o caderno', 'Os nomes ganham um sublinhado leve.')}
      {toggle('novidades', 'Avisar quando o caderno ganha algo', 'Um “+2” no botão do caderno, sem interromper.')}
      {toggle('resumo', 'Quadro ao fim de cada cena', 'Mostra o que entrou no caderno com aquela cena.')}
      {novela && (
        <label className="check leitor-aid">
          <input type="checkbox" checked={!!look.inteiro} onChange={(e) => onLook({ ...look, inteiro: e.target.checked })} />
          <span>
            Novela: o trecho inteiro de uma vez
            <span className="muted tiny">Sem o texto aparecendo letra por letra.</span>
          </span>
        </label>
      )}
    </div>
  )
}

/** Onde a novela abre: no primeiro trecho do último parágrafo lido (ou antes dele, se ele não virou trecho). */
function inicioDaNovela(trechos: { par: number }[], par: number | undefined): number {
  if (par === undefined) return 0
  const ultimo = trechos.findLastIndex((t) => t.par <= par)
  return ultimo < 0 ? 0 : trechos.findIndex((t) => t.par === trechos[ultimo].par)
}
