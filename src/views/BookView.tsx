import { BookOpen, BookOpenText, Check, ChevronRight, ClipboardCopy, Copy, FileDown, FileText, FileType, Globe, Palette, Plus, Printer, Ruler, Trash2, Upload } from 'lucide-react'
import { ReviewDialog } from '../book/ReviewDialog'
import { lazy, Suspense, useEffect, useId, useMemo, useReducer, useRef, useState } from 'react'
import { BOOK_FONTS } from '../export/bookFonts'
import { BODY_FONT_KEY, PAGE_SIZES, bookTitle } from '../export/bookDesign'
import { bookToday, reviewStep, TRAIL_LABEL, textStep, type StepState, type TrailStep } from '../export/bookPath'
import { fileNameFor, downloadText } from '../export/download'
import { addBook, removeBook, shelf, storiesOutsideBooks } from '../export/shelf'
import { reviewBook, reviewIfDone } from '../logic/review'
import type { BookRecord } from '../model/schema'
import { bookIdsOf, collectionStoryIds } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { ConfirmButton } from '../ui/ConfirmButton'
import { MoreMenu } from '../ui/MoreMenu'
import { ShelfPublish } from '../social/ShelfPublish'
import { SocialDialog } from '../social/SocialDialog'
import { useShelfStatus } from '../social/useShelfSync'
import { BookImport } from './BookImport'
import { BookDone } from './BookDone'
import { BookReadersDialog } from './BookReaders'
import { PostDialog } from './PostDialog'
import { readersSummary, useBookReaders } from './readersData'
import { ViewTop } from '../ui/ViewTop'
import { Modal } from '../ui/Modal'
import { MovedHint } from '../ui/MovedHint'
import { WikiCard } from './WikiCard'

const BookFlip = lazy(() => import('../book/BookFlip'))

const STYLE_LABEL = { classico: 'clássico', moderno: 'moderno', minimalista: 'minimalista', ornamentado: 'ornamentado', manuscrito: 'manuscrito' } as const

/**
 * A estante: os livros deste universo (volumes de uma série, contos, edições).
 * Cada livro tem capa, histórias e diagramação próprias; dá para copiar o estilo de outro.
 * No alto, uma tira com os livros (com mais de um); embaixo, o livro escolhido: a capa ao
 * lado do título, o "Baixar o livro" e, em linhas curtas, o que olhar antes de publicar
 * (texto, revisar, leitores, diagramar), cada linha levando aonde resolver.
 */
export default function BookView() {
  const { universe, update, openBookDesigner, readOnly, toast, source, prefs, bookId } = useWorkspace()
  const shelfStatus = useShelfStatus()
  const [socialOpen, setSocialOpen] = useState(false)
  const books = useMemo(() => shelf(universe), [universe])
  const [picked, setSelectedId] = useState<{ id: string; forBook: string | null } | null>(null)
  // O livro escolhido no alto abre o volume da estante que tem essa história (ou o que tem todas).
  // Com uma coleção (ou série) escolhida, abre o volume que tem exatamente esses livros; com um livro, o que tem a história.
  const wanted = bookIdsOf(bookId)
  const forBook = wanted
    ? ((wanted.length > 1 ? books.find((b) => b.storyIds.length === wanted.length && wanted.every((id) => b.storyIds.includes(id))) : undefined) ??
      books.find((b) => wanted.every((id) => b.storyIds.includes(id))) ??
      books.find((b) => !b.storyIds.length))
    : undefined
  const selectedId = picked && picked.forBook === bookId ? picked.id : null
  const selected = books.find((b) => b.id === selectedId) ?? forBook ?? books[0] ?? null
  const [adding, setAdding] = useState(false)
  const [importing, setImporting] = useState(false)
  const [reviewing, setReviewing] = useState<string | null>(null)
  const [readersOf, setReadersOf] = useState<string | null>(null)
  const reviewBookRecord = books.find((b) => b.id === reviewing)
  const readersBook = books.find((b) => b.id === readersOf)
  const [newTitle, setNewTitle] = useState('')
  const [styleFrom, setStyleFrom] = useState<string>('')
  // “Com os livros de…”: o volume nasce com as histórias de uma coleção (as de dentro também).
  const [fromCollection, setFromCollection] = useState('')
  const hasText = universe.scenes.some((s) => s.text.trim())
  // O "Importar" mora no "⋯" do livro: a caixa abre no alto da tela, então ela rola até lá.
  const importRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (importing) importRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }, [importing])

  const create = () => {
    let id = ''
    update((u) => {
      const col = u.collections.find((c) => c.id === fromCollection)
      const [next, b] = addBook(u, { title: newTitle || col?.name || '', styleFrom: styleFrom || null, ...(col ? { storyIds: collectionStoryIds(u, col.id) } : {}) })
      id = b.id
      return next
    })
    setSelectedId({ id, forBook: bookId })
    setAdding(false)
    setNewTitle('')
    setFromCollection('')
    toast('Livro novo na estante. Escolha as histórias e a capa na diagramação.')
  }

  return (
    <div className="view book-view">
      <ViewTop
        area="Publicar"
        tour="livro"
        actions={
          !readOnly && (
            <span className="book-head-actions">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setStyleFrom(selected?.id ?? '')
                  setAdding(true)
                }}
              >
                <Plus size={15} /> Novo livro
              </button>
            </span>
          )
        }
      />

      {/* O "Importar" ficava aqui no alto; agora mora no "⋯" do livro (com a estante vazia, fica à vista). */}
      {!readOnly && books.length > 0 && !importing && (
        <MovedHint id="importar" action={{ label: 'Importar agora', run: () => setImporting(true) }}>
          O “Importar” agora fica no “⋯” do livro, ao lado de “Baixar o livro”.
        </MovedHint>
      )}

      {importing && (
        <section className="book-new" aria-label="Importar um texto" ref={importRef}>
          <p className="muted small">Traga um texto de .docx, .md ou .txt. Vira uma história nova, dividida em cenas; depois, ela pode entrar num livro. Nada vira ficha sozinho.</p>
          <BookImport onDone={() => setImporting(false)} />
        </section>
      )}

      {adding && (
        <form
          className="book-new"
          onSubmit={(e) => {
            e.preventDefault()
            create()
          }}
        >
          <label className="book-new-field">
            <span className="field-label">Título</span>
            <input className="input" autoFocus value={newTitle} placeholder="Ex.: Livro II — A Torre" onChange={(e) => setNewTitle(e.target.value)} />
          </label>
          {universe.collections.some((c) => collectionStoryIds(universe, c.id).length > 0) && (
            <label className="book-new-field">
              <span className="field-label">Com os livros de uma coleção</span>
              <select className="input" value={fromCollection} onChange={(e) => setFromCollection(e.target.value)}>
                <option value="">Escolher as histórias depois</option>
                {universe.collections
                  .filter((c) => collectionStoryIds(universe, c.id).length > 0)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name || 'Sem nome'} ({collectionStoryIds(universe, c.id).length})
                    </option>
                  ))}
              </select>
            </label>
          )}
          {books.length > 0 && (
            <label className="book-new-field">
              <span className="field-label">Estilo</span>
              <select className="input" value={styleFrom} onChange={(e) => setStyleFrom(e.target.value)}>
                <option value="">Começar do padrão</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    Igual a “{bookTitle(universe, b)}” (série)
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="muted tiny book-new-hint">
            {storiesOutsideBooks(universe).length && books.length
              ? `Entra o que ainda não está em nenhum livro: ${universe.stories
                  .filter((s) => storiesOutsideBooks(universe).includes(s.id))
                  .map((s) => s.title || 'Sem título')
                  .join(', ')}. Dá para mudar depois.`
              : 'Você escolhe as histórias na diagramação.'}
          </p>
          <div className="inline-fields">
            <button type="submit" className="btn btn-primary btn-sm">
              Criar livro
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {books.length > 1 && (
        <div className="shelf" role="listbox" aria-label="Estante">
          {books.map((b) => (
            <button key={b.id} type="button" role="option" aria-selected={b.id === selected?.id} className="shelf-book" onClick={() => setSelectedId({ id: b.id, forBook: bookId })}>
              {b.id === selected?.id && <Check size={14} className="shelf-check" aria-hidden="true" />}
              <Cover book={b} title={bookTitle(universe, b)} small />
              <span className="shelf-title">{bookTitle(universe, b)}</span>
            </button>
          ))}
        </div>
      )}

      {selected ? (
        <>
          <BookHero
            key={selected.id}
            book={selected}
            books={books}
            hasText={hasText}
            onImport={() => setImporting(true)}
            onReview={() => setReviewing(selected.id)}
            onReaders={() => setReadersOf(selected.id)}
            onNextVolume={() => {
              setStyleFrom(selected.id)
              setAdding(true)
            }}
            onRemoved={() => setSelectedId(null)}
          />
          {!readOnly && source.kind === 'proprio' && <ShelfPublish book={selected} title={bookTitle(universe, selected)} status={shelfStatus} onSocial={() => setSocialOpen(true)} />}
        </>
      ) : (
        <section className="book-hero" aria-label="Seu livro">
          <span className="book-hero-cover is-empty" aria-hidden="true">
            <span className="book-hero-placeholder">
              <span className="book-hero-placeholder-title">{universe.name}</span>
              <span className="book-hero-placeholder-hint">Sua capa aqui</span>
            </span>
          </span>
          <div className="book-hero-info">
            <p className="eyebrow">Estante vazia</p>
            <h2>Seu primeiro livro</h2>
            <p className="muted small">Junte as histórias que quiser num livro, com a sua capa. Uma série pode ter vários: um por volume, todos com o mesmo estilo.</p>
            <div className="book-hero-actions">
              {!readOnly && (
                <button type="button" className="btn btn-primary btn-lg" disabled={!hasText} onClick={() => openBookDesigner()}>
                  <Plus size={18} /> Criar o livro
                </button>
              )}
              {!readOnly && (
                <button type="button" className="btn btn-ghost" aria-expanded={importing} onClick={() => setImporting(!importing)}>
                  <Upload size={16} /> Importar um texto
                </button>
              )}
            </div>
            {!hasText && <p className="muted small">Escreva a primeira cena: o livro se monta a partir dela.</p>}
          </div>
        </section>
      )}
      {/* As explicações só com a estante vazia; com um livro, o caminho dele explica. */}
      {!selected && (
        <ul className="book-how">
          <li>
            <Palette size={18} aria-hidden="true" />
            <span>
              <strong>A capa é sua.</strong> Envie a imagem; o Papirus cuida do miolo: fontes, títulos, ornamentos, margens.
            </span>
          </li>
          <li>
            <BookOpenText size={18} aria-hidden="true" />
            <span>
              <strong>Uma série, vários livros.</strong> Cada volume com suas histórias; o estilo pode ser o mesmo para todos.
            </span>
          </li>
          <li>
            <FileDown size={18} aria-hidden="true" />
            <span>
              <strong>Sai em PDF</strong> para gráfica ou impressão, e também em e-book, Word e texto.
            </span>
          </li>
        </ul>
      )}

      {socialOpen && <SocialDialog publicUrl={prefs.publicUrl} onClose={() => setSocialOpen(false)} />}
      {reviewBookRecord && <ReviewDialog design={reviewBookRecord} title={bookTitle(universe, reviewBookRecord)} onClose={() => setReviewing(null)} />}
      {readersBook && <ReadersFor book={readersBook} onClose={() => setReadersOf(null)} />}
    </div>
  )
}

interface HeroProps {
  book: BookRecord
  books: BookRecord[]
  hasText: boolean
  onImport: () => void
  onReview: () => void
  onReaders: () => void
  onNextVolume: () => void
  onRemoved: () => void
}

/** O livro escolhido: a capa ao lado do título, o "Baixar o livro" e o que olhar antes de publicar. */
function BookHero({ book, books, hasText, onImport, onReview, onReaders, onNextVolume, onRemoved }: HeroProps) {
  const { universe, update, openBookDesigner, openReader, readOnly, go } = useWorkspace()
  const title = bookTitle(universe, book)
  const author = book.author.trim()
  // A conferência do texto olha o livro inteiro (pesa num livro grande): a tela aparece primeiro e o resultado chega logo depois.
  const issuesNow = reviewIfDone(universe, book)
  const [, nudge] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    if (issuesNow) return
    const id = setTimeout(() => {
      reviewBook(universe, book)
      nudge()
    }, 50)
    return () => clearTimeout(id)
  }, [issuesNow, universe, book])
  const issues = issuesNow ?? []
  const text = textStep(universe, book, issues)
  const review: ReturnType<typeof reviewStep> = issuesNow ? reviewStep(issuesNow) : { state: 'neutro', detail: 'Conferindo o texto…', fix: 0, look: 0 }
  const readers = useBookReaders(book)
  // A wiki do mundo também sai daqui: quem procura "extrair" olha em Publicar.
  const [wiki, setWiki] = useState(false)
  // Copiar para postar em sites de histórias, um capítulo por vez.
  const [posting, setPosting] = useState(false)
  // Folhear: o livro diagramado, com as páginas virando.
  const [flipping, setFlipping] = useState(false)
  const said = readersSummary(readers)
  const chapters = text.chapters > 0
  const uid = useId()
  const download = async (format: 'epub' | 'docx' | 'md') => {
    if (format === 'epub') return void import('../book/epubDownload').then((m) => m.downloadEpub(universe, book))
    const { bookFromDesign, bookToDocx, bookToMarkdown, downloadBytes } = await import('../export/exportBook')
    const out = bookFromDesign(universe, book)
    if (format === 'docx') downloadBytes(fileNameFor(title, 'docx'), bookToDocx(out), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    else downloadText(fileNameFor(title, 'md'), bookToMarkdown(out))
  }
  // "Baixar o livro" é o botão principal: todos os formatos, sempre a partir do livro.
  const baixar = (
    <MoreMenu
      label={`Baixar “${title}”`}
      button={
        <>
          <FileDown size={16} aria-hidden="true" /> Baixar o livro
        </>
      }
      buttonClass="btn btn-primary"
    >
      {(close) => (
        <>
          <button
            type="button"
            className="more-menu-item"
            disabled={!chapters || readOnly}
            onClick={() => {
              close()
              openBookDesigner(book.id)
            }}
          >
            <Printer size={16} />{' '}
            <span>
              PDF para imprimir<small className="more-menu-hint">abre a prévia, para conferir antes</small>
            </span>
          </button>
          <button
            type="button"
            className="more-menu-item"
            disabled={!chapters}
            onClick={() => {
              close()
              void download('epub')
            }}
          >
            <BookOpen size={16} />{' '}
            <span>
              E-book (EPUB)<small className="more-menu-hint">Kindle, Kobo, Apple Livros</small>
            </span>
          </button>
          <button
            type="button"
            className="more-menu-item"
            disabled={!chapters}
            onClick={() => {
              close()
              void download('docx')
            }}
          >
            <FileType size={16} />{' '}
            <span>
              Word (.docx)<small className="more-menu-hint">para editora ou revisor</small>
            </span>
          </button>
          <button
            type="button"
            className="more-menu-item"
            disabled={!chapters}
            onClick={() => {
              close()
              void download('md')
            }}
          >
            <FileText size={16} />{' '}
            <span>
              Texto (.md)<small className="more-menu-hint">só o texto, em Markdown</small>
            </span>
          </button>
          <button
            type="button"
            className="more-menu-item"
            disabled={!chapters}
            onClick={() => {
              close()
              setPosting(true)
            }}
          >
            <ClipboardCopy size={16} />{' '}
            <span>
              Copiar para postar<small className="more-menu-hint">capítulo a capítulo, no Spirit, Wattpad…</small>
            </span>
          </button>
          {!readOnly && (
            <button
              type="button"
              className="more-menu-item"
              disabled={!chapters}
              onClick={() => {
                close()
                openBookDesigner(book.id, 'grafica')
              }}
            >
              <Ruler size={16} />{' '}
              <span>
                Capa para gráfica<small className="more-menu-hint">lombada, capa inteira e o molde</small>
              </span>
            </button>
          )}
          <button
            type="button"
            className="more-menu-item"
            onClick={() => {
              close()
              setWiki(true)
            }}
          >
            <Globe size={16} />{' '}
            <span>
              Wiki do mundo<small className="more-menu-hint">as fichas num site, texto ou dados</small>
            </span>
          </button>
        </>
      )}
    </MoreMenu>
  )
  // Antes de publicar: cada linha diz o que achou e, num toque, leva aonde resolver (sem botão repetido).
  const steps: { id: TrailStep['id']; title: string; state: StepState; detail: string; open?: () => void; disabled?: boolean }[] = [
    { id: 'texto', title: 'O texto', state: text.state, detail: text.detail, open: () => go('organizar') },
    { id: 'revisar', title: 'Revisar', state: review.state, detail: review.detail, open: onReview, disabled: !chapters },
    { id: 'leitores', title: 'Leitores', state: said.open ? 'olhar' : 'neutro', detail: said.detail, open: onReaders },
    {
      id: 'diagramar',
      title: 'Diagramar',
      state: book.cover ? 'ok' : 'neutro',
      detail: `${book.cover ? '' : 'Sem capa ainda · '}${PAGE_SIZES[book.pageSize].label.replace(/ \(.*/, '')} · ${BOOK_FONTS[BODY_FONT_KEY[book.bodyFont]].label} · estilo ${STYLE_LABEL[book.chapterStyle]}`,
      open: readOnly ? undefined : () => openBookDesigner(book.id),
      // Como a capa: um livro novo, ainda sem histórias, escolhe as histórias justamente na diagramação.
      disabled: !hasText,
    },
  ]
  // "Hoje é dia de…": o passo que pede olhar primeiro; sem nada urgente, o livro está pronto para sair.
  const today = bookToday(steps.map((st) => ({ id: st.id, state: st.state, enabled: !!st.open && !st.disabled })))
  const todayStep = today.kind === 'passo' ? steps.find((st) => st.id === today.id) : undefined
  return (
    <section className="book-hero" aria-label={`Livro ${title}`}>
      {posting && <PostDialog book={book} onClose={() => setPosting(false)} />}
      {wiki && (
        <Modal about="O mundo como um site para leitores ou jogadores, sem os segredos. Baixe o arquivo ou mande um link." title="Wiki do mundo" onClose={() => setWiki(false)} size="sm">
          <WikiCard />
        </Modal>
      )}
      {flipping && (
        <Suspense fallback={null}>
          <BookFlip bookId={book.id} onClose={() => setFlipping(false)} />
        </Suspense>
      )}
      <Book3D book={book} title={title} disabled={readOnly || !hasText} onOpen={() => openBookDesigner(book.id)} />
      <div className="book-hero-info">
        <div className="book-hero-id">
          <p className="eyebrow">{books.length > 1 ? `Livro ${books.indexOf(book) + 1} de ${books.length}` : 'Seu livro'}</p>
          <h2>{title}</h2>
          {author && <p className="book-hero-author">{author}</p>}
          {chapters && (
            <p className="book-hero-stats">
              <span>
                <strong>{text.chapters}</strong> {text.chapters === 1 ? 'capítulo' : 'capítulos'}
              </span>
              <span>
                <strong>{text.words.toLocaleString('pt-BR')}</strong> {text.words === 1 ? 'palavra' : 'palavras'}
              </span>
            </p>
          )}
        </div>
        <div className="book-hero-actions" data-tour="livro-acoes">
          {baixar}
          <button type="button" className="btn" disabled={!chapters} title="Ler: o texto como o leitor vê, capítulo por capítulo, sem nada secreto" onClick={openReader}>
            <BookOpen size={16} /> Ler
          </button>
          <button type="button" className="btn" disabled={!chapters} title="Folhear: o livro diagramado, com as páginas virando" onClick={() => setFlipping(true)}>
            <BookOpenText size={16} /> Folhear
          </button>
          {!readOnly && (
            <MoreMenu label={`Mais de “${title}”`}>
              {(close) => (
                <>
                  <button
                    type="button"
                    className="more-menu-item"
                    onClick={() => {
                      close()
                      onNextVolume()
                    }}
                  >
                    <Copy size={16} /> Próximo volume, com o mesmo estilo
                  </button>
                  <button
                    type="button"
                    className="more-menu-item"
                    onClick={() => {
                      close()
                      onImport()
                    }}
                  >
                    <Upload size={16} />{' '}
                    <span>
                      Importar um texto<small className="more-menu-hint">.docx, .md ou .txt vira uma história nova</small>
                    </span>
                  </button>
                  <ConfirmButton
                    className="more-menu-item more-menu-danger"
                    title={`Tirar ${title} da estante`}
                    question="Tirar este livro da estante? As histórias continuam; só a capa e a diagramação vão para a lixeira."
                    confirmLabel="Tirar da estante"
                    onConfirm={() => {
                      close()
                      update((u) => removeBook(u, book.id))
                      onRemoved()
                    }}
                  >
                    <Trash2 size={16} aria-hidden="true" /> Tirar da estante
                  </ConfirmButton>
                </>
              )}
            </MoreMenu>
          )}
        </div>
        {!readOnly && (
          <section className="book-today" aria-label="Hoje é dia de…">
            {todayStep ? (
              <p className="book-today-text">
                <span className="book-today-h">Hoje é dia de…</span> <strong>{TRAIL_LABEL[todayStep.id]}</strong>
                <span className="muted small"> (o passo marcado logo abaixo)</span>
              </p>
            ) : (
              <p className="book-today-ready" role="status">
                <Check size={15} aria-hidden="true" /> O seu livro está pronto para sair. Baixe, folheie ou compartilhe quando quiser.
              </p>
            )}
            {!todayStep && <BookDone title={title} bookId={book.id} />}
          </section>
        )}
        <div className="book-path-wrap" data-tour="livro-caminho">
          <h3 className="book-path-title" id={`${uid}-path`}>
            Antes de publicar
          </h3>
          <ol className="book-path" aria-labelledby={`${uid}-path`}>
            {steps.map((st, i) => {
              const inner = (
                <>
                  {/* O estado não fica só na cor: ✓ pronto, ! vale olhar, número é só informação. */}
                  <span className="book-step-dot" aria-hidden="true">
                    {st.state === 'ok' ? <Check size={13} /> : st.state === 'olhar' ? '!' : i + 1}
                  </span>
                  <span className="book-step-text">
                    <strong id={`${uid}-${st.id}`}>{st.title}</strong>
                    <span id={`${uid}-${st.id}-d`}>{st.detail}</span>
                  </span>
                  {st.open && <ChevronRight size={16} className="book-step-go" aria-hidden="true" />}
                </>
              )
              return (
                <li key={st.id} className={`book-step is-${st.state}${todayStep?.id === st.id ? ' is-today' : ''}`}>
                  {st.open ? (
                    <button type="button" className="book-step-row" disabled={st.disabled} aria-labelledby={`${uid}-${st.id}`} aria-describedby={`${uid}-${st.id}-d`} onClick={st.open}>
                      {inner}
                    </button>
                  ) : (
                    <div className="book-step-row">{inner}</div>
                  )}
                </li>
              )
            })}
          </ol>
          {todayStep && (
            <p className="book-path-next">
              Próximo: <strong>{todayStep.title}</strong>. {todayStep.detail}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

/**
 * A capa como um livro de verdade, em 3D: lombada com o título e as páginas na borda.
 * Arraste para girar; um toque (sem arrastar) abre a diagramação, como antes.
 */
function Book3D({ book, title, disabled, onOpen }: { book: BookRecord; title: string; disabled: boolean; onOpen: () => void }) {
  const [ry, setRy] = useState(-24)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ x: number; ry: number; moved: boolean } | null>(null)
  return (
    <button
      type="button"
      className="book-hero-cover book3d-stage"
      disabled={disabled}
      aria-label={`Diagramar ${title}`}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, ry, moved: false }
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const dx = e.clientX - d.x
        if (Math.abs(dx) > 5) d.moved = true
        if (d.moved) {
          setDragging(true)
          setRy(Math.max(-200, Math.min(40, d.ry + dx * 0.7)))
        }
      }}
      onPointerUp={() => {
        setDragging(false)
        if (drag.current?.moved) setTimeout(() => (drag.current = null), 0)
        else drag.current = null
      }}
      onClick={(e) => {
        // Girar não abre a diagramação: só o toque.
        if (drag.current?.moved) {
          e.preventDefault()
          return
        }
        onOpen()
      }}
    >
      <span className={`book3d${dragging ? ' dragging' : ''}`} style={{ '--ry': `${ry}deg` } as React.CSSProperties}>
        <span className="book3d-front">
          <Cover book={book} title={title} />
        </span>
        {/* Lombada e verso seguem a capa: a imagem dela (escurecida) ou a cor da capa sem imagem. */}
        <span className="book3d-spine" aria-hidden="true" style={book.cover ? { backgroundImage: `linear-gradient(rgb(0 0 0 / 0.4), rgb(0 0 0 / 0.4)), url("${book.cover}")` } : undefined}>
          <span>{title}</span>
        </span>
        <span className="book3d-pages" aria-hidden="true" />
        {/* O verso é a contracapa escolhida na diagramação; sem ela, a capa desfocada (ou a cor dela). */}
        <span className="book3d-back" aria-hidden="true">
          {book.backCover ? <img src={book.backCover} alt="" /> : book.cover ? <span className="book3d-back-blur" style={{ backgroundImage: `url("${book.cover}")` }} /> : null}
        </span>
      </span>
    </button>
  )
}

function Cover({ book, title, small }: { book: BookRecord; title: string; small?: boolean }) {
  // Na tira da estante o título já está ao lado: a capa pequena não repete o nome.
  if (book.cover) return <img src={book.cover} alt={small ? '' : `Capa de ${title}`} className={small ? 'shelf-cover' : undefined} />
  if (small) return <span className="book-hero-placeholder shelf-cover" aria-hidden="true" />
  return (
    <span className="book-hero-placeholder">
      <span className="book-hero-placeholder-title">{title}</span>
      {book.author.trim() && <span className="book-hero-placeholder-author">{book.author}</span>}
      <span className="book-hero-placeholder-hint">Sua capa aqui</span>
    </span>
  )
}

/** A janela dos leitores, com os dados do livro (comentários e reações). */
function ReadersFor({ book, onClose }: { book: BookRecord; onClose: () => void }) {
  const { universe } = useWorkspace()
  const readers = useBookReaders(book)
  return <BookReadersDialog readers={readers} title={bookTitle(universe, book)} onClose={onClose} />
}
