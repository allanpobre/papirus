import { Check, Copy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { postChapters, type PostChapter } from '../export/postText'
import { todayKey } from '../logic/stats'
import type { BookDesign } from '../model/schema'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Modal } from '../ui/Modal'

/** Copia com a formatação; onde o navegador não deixar, copia só o texto. */
async function copyChapter(c: PostChapter): Promise<'formatado' | 'texto'> {
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([c.html], { type: 'text/html' }), 'text/plain': new Blob([c.plain], { type: 'text/plain' }) })])
      return 'formatado'
    } catch {
      // Alguns navegadores só aceitam texto simples: tenta o outro jeito.
    }
  }
  await navigator.clipboard.writeText(c.plain)
  return 'texto'
}

const readCopied = (raw: string | null): Record<string, string> => {
  try {
    const v: unknown = JSON.parse(raw ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string>) : {}
  } catch {
    return {}
  }
}
const dayLabel = (day: string) => (/^\d{4}-\d{2}-\d{2}$/.test(day) ? `${day.slice(8)}/${day.slice(5, 7)}` : '')

/** Copiar para postar: o livro capítulo a capítulo, para colar em sites de histórias. Lembra o que já foi copiado neste aparelho. */
export function PostDialog({ book, onClose }: { book: BookDesign & { id: string }; onClose: () => void }) {
  const { universe, toast } = useWorkspace()
  const chapters = useMemo(() => postChapters(universe, book), [universe, book])
  const key = `copiado-para-postar:${universe.id}:${book.id}`
  const [copied, setCopied] = useState(() => readCopied(recall(key)))

  const copy = async (c: PostChapter) => {
    try {
      const how = await copyChapter(c)
      const next = { ...copied, [c.id]: todayKey(new Date()) }
      setCopied(next)
      remember(key, JSON.stringify(next))
      toast(how === 'formatado' ? `“${c.title}” copiado. Agora é colar no site.` : `“${c.title}” copiado, sem negrito nem itálico: este navegador só copia o texto.`)
    } catch {
      toast('Não deu para copiar aqui. Baixe o livro em Texto (.md) e copie de lá.', { tone: 'erro' })
    }
  }
  const copyTitle = async (c: PostChapter) => {
    try {
      await navigator.clipboard.writeText(c.title)
      toast('Título copiado.')
    } catch {
      toast('Não deu para copiar aqui.', { tone: 'erro' })
    }
  }

  return (
    <Modal title="Copiar para postar" size="md" onClose={onClose}>
      <p className="muted small">Um capítulo por vez, para colar no Spirit, no Wattpad ou onde você publica. Os trechos marcados como segredo não vão. Confira no site antes de postar: cada um arruma o texto do seu jeito.</p>
      <ul className="post-list">
        {chapters.map((c) => (
          <li key={c.id}>
            <span className="post-text">
              <strong>{c.title}</strong>
              <span className="muted small">
                {c.words.toLocaleString('pt-BR')} {c.words === 1 ? 'palavra' : 'palavras'}
                {c.images > 0 && ` · ${c.images === 1 ? '1 imagem fica de fora' : `${c.images} imagens ficam de fora`}`}
                {copied[c.id] && dayLabel(copied[c.id]) && ` · copiado em ${dayLabel(copied[c.id])}`}
              </span>
            </span>
            <span className="post-actions">
              <button type="button" className="btn btn-ghost btn-sm" aria-label={`Copiar o título: ${c.title}`} onClick={() => void copyTitle(c)}>
                <Copy size={15} aria-hidden="true" /> Título
              </button>
              <button type="button" className="btn btn-sm" aria-label={`Copiar o texto: ${c.title}`} onClick={() => void copy(c)}>
                {copied[c.id] ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} Texto
              </button>
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
