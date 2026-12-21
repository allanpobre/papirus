import { useEffect, useMemo, useRef, useState } from 'react'
import { buildChapter, defaultDesign, fontsOf, PAGE_SIZES } from '../export/bookDesign'
import { fontFaces } from '../export/bookFonts'
import { shelf } from '../export/shelf'
import type { Universe } from '../model/schema'
import { pagedDocument } from './pagedDocument'

/** Milímetros para pixels na tela (96 dpi). */
const PX = 3.7795

const SCREEN = `
@media screen{
  html,body{margin:0;padding:0;background:transparent;overflow-x:hidden}
  .pagedjs_pages{display:flex;flex-direction:column;gap:14px}
  .pagedjs_page{background:#fffdf7}
}`

/**
 * "Hoje virou 3 páginas": o capítulo da cena de hoje, montado com a diagramação do livro de verdade (a mesma do PDF).
 * Só o capítulo, para não esperar o livro inteiro: por isso a página não tem número.
 */
export default function TodayPage({ universe, sceneIds, words }: { universe: Universe; /** As cenas de hoje, da mais recente para a mais antiga. */ sceneIds: string[]; /** Palavras escritas hoje. */ words: number }) {
  const [snapshot] = useState(universe)
  const sceneId = sceneIds[0]
  const design = useMemo(() => {
    const story = snapshot.scenes.find((s) => s.id === sceneId)?.storyId
    const books = shelf(snapshot)
    return books.find((b) => !b.storyIds.length || (story && b.storyIds.includes(story))) ?? books[0] ?? defaultDesign()
  }, [snapshot, sceneId])
  const chapter = useMemo(() => buildChapter(snapshot, design, sceneId), [snapshot, design, sceneId])
  const doc = useMemo(() => (chapter ? pagedDocument(chapter.title, chapter.html, chapter.css, fontFaces(fontsOf(design)), SCREEN, false) : ''), [chapter, design])
  const [pages, setPages] = useState<number | null>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && typeof e.data?.papirusPaged === 'number') setPages(e.data.papirusPaged)
    }
    addEventListener('message', onMessage)
    return () => removeEventListener('message', onMessage)
  }, [])
  const size = PAGE_SIZES[design.pageSize]
  // A página cabe na largura da janela, inteira.
  useEffect(() => {
    const el = frame.current
    if (pages === null || !el) return
    el.contentDocument?.body?.style.setProperty('zoom', String(+(el.clientWidth / (size.w * PX)).toFixed(3)))
  }, [pages, size.w])

  if (!chapter) return <p className="dayclose-head">Esta cena ainda não entra em nenhum livro.</p>
  // As páginas de hoje: a parte do capítulo que foi escrita hoje. Com cenas de outros capítulos no mesmo dia, não dá para
  // saber quanto foi neste, então a frase não diz número.
  const today = pages === null || !words || !sceneIds.every((id) => chapter.sceneIds.includes(id)) ? 0 : Math.max(1, Math.round((pages * Math.min(words, chapter.words)) / Math.max(1, chapter.words)))
  return (
    <section className="today-page" aria-label="No livro">
      <p className="dayclose-head" role="status">
        {pages === null ? 'Montando a página…' : today ? `Hoje virou ${today === 1 ? '1 página' : `perto de ${today} páginas`}.` : 'É assim que fica no livro.'}
      </p>
      <iframe ref={frame} className={`today-frame${pages === null ? ' is-loading' : ''}`} title="A página de hoje no livro" srcDoc={doc} style={{ aspectRatio: `${size.w} / ${size.h}` }} />
      {pages !== null && (
        <p className="today-note">
          {pages === 1 ? 'O capítulo tem 1 página' : `O capítulo tem ${pages} páginas: role para ver`} · {size.label}
        </p>
      )}
    </section>
  )
}
