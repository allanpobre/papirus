import { useEffect, useRef, useState } from 'react'
import { Picture } from '../images/Picture'
import { timeAgo } from '../logic/history'
import { setNextNote } from '../logic/homeToday'
import { lastSceneOf } from '../logic/lastScene'
import type { Library, LibraryEntry } from '../persistence/repository'
import { recall } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { GeneratedCover } from '../ui/GeneratedCover'
import { NextNote } from '../views/NextNote'

/** Quantos universos cabem na folha; os outros ficam em "Seus universos". */
const SHOWN = 4

const shortName = (name: string) => name.replace(/^Exemplo\s*[—–-]\s*/, '').trim() || 'Sem nome'

/**
 * "Para onde agora?" (plano 11, desenho "Trocar de universo"): os outros universos deste aparelho, os mexidos por último
 * primeiro, a um toque. Antes de sair, dá para deixar o bilhete de amanhã.
 */
export function OtherUniverses({ library, onOpen, onClose }: { library: Library; onOpen: (id: string) => void; onClose: () => void }) {
  const { universe, readOnly, update, nav } = useWorkspace()
  // O bilhete começado e não guardado: trocar de universo o guarda, em vez de perder.
  const draft = useRef<string | null>(null)
  const [entries, setEntries] = useState<LibraryEntry[]>([])
  const [leaving, setLeaving] = useState(false)
  // "(em “cena”)", no bilhete, leva ao Escrever: a folha sai da frente.
  const [here] = useState(nav)
  useEffect(() => {
    if (nav !== here) onClose()
  }, [nav, here, onClose])
  useEffect(() => {
    let alive = true
    void library.list().then((list) => {
      if (alive) setEntries(list.filter((e) => e.id !== universe.id && e.id !== universe.cloudCopyOf && !e.cloudCopyOf).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
    })
    return () => {
      alive = false
    }
  }, [library, universe.id, universe.cloudCopyOf])
  if (!entries.length) return null
  const last = lastSceneOf(universe.scenes, recall(`cena:${universe.id}`))
  return (
    <section className="other-universes" aria-labelledby="para-onde">
      <h3 id="para-onde" className="other-universes-title">
        Para onde agora?
      </h3>
      {!readOnly && last && <NextNote sceneId={last.id} place="inicio" onDraft={(t) => (draft.current = t)} />}
      <ul>
        {entries.slice(0, SHOWN).map((e) => (
          <li key={e.id}>
            <button
              type="button"
              className="other-universe"
              disabled={leaving}
              onClick={() => {
                setLeaving(true)
                const text = draft.current?.trim()
                if (text) update((u) => setNextNote(u, text, last?.id ?? null))
                onOpen(e.id)
              }}
            >
              {e.cover ? <Picture value={e.cover} className="other-universe-cover" /> : <GeneratedCover name={shortName(e.name)} className="other-universe-cover" />}
              <span>
                <strong>{shortName(e.name)}</strong>
                <small className="muted">
                  {e.sample ? 'Mundo de exemplo' : e.kind === 'campanha' ? `Campanha · ${timeAgo(e.updatedAt)}` : `${e.words.toLocaleString('pt-BR')} ${e.words === 1 ? 'palavra' : 'palavras'} · ${timeAgo(e.updatedAt)}`}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
