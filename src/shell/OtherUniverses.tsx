import { useEffect, useState } from 'react'
import { Picture } from '../images/Picture'
import { timeAgo } from '../logic/history'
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
export function OtherUniverses({ library, onOpen }: { library: Library; onOpen: (id: string) => void }) {
  const { universe, readOnly } = useWorkspace()
  const [entries, setEntries] = useState<LibraryEntry[]>([])
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    let alive = true
    void library.list().then((list) => {
      if (alive) setEntries(list.filter((e) => e.id !== universe.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
    })
    return () => {
      alive = false
    }
  }, [library, universe.id])
  if (!entries.length) return null
  const last = lastSceneOf(universe.scenes, recall(`cena:${universe.id}`))
  return (
    <section className="other-universes" aria-labelledby="para-onde">
      <h3 id="para-onde" className="other-universes-title">
        Para onde agora?
      </h3>
      {!readOnly && last && <NextNote sceneId={last.id} place="inicio" />}
      <ul>
        {entries.slice(0, SHOWN).map((e) => (
          <li key={e.id}>
            <button
              type="button"
              className="other-universe"
              disabled={leaving}
              onClick={() => {
                setLeaving(true)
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
