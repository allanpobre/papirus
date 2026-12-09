import { ArrowRight, Import } from 'lucide-react'
import { useWorkspace } from '../state/workspace'
import { MovedHint } from '../ui/MovedHint'

/** Em Ajustes › Importar e wiki: o atalho para a página Trazer (que ficou no modo Organizar). */
export function TrazerShortcut() {
  const { go } = useWorkspace()
  return (
    <section className="settings-card" aria-labelledby="trazer-atalho">
      <h2 id="trazer-atalho" className="section-title">
        <Import size={16} aria-hidden="true" /> Trazer de outro app
      </h2>
      <MovedHint id="trazer-pagina">O Trazer agora é uma página inteira, no modo Organizar, com a lista das fichas antes de trazer.</MovedHint>
      <p className="small">Do Obsidian, do Kanka, do World Anvil, de um .zip ou um mundo em JSON. Você vê a lista das fichas antes de trazer e desmarca as que não quer.</p>
      <button type="button" className="btn" onClick={() => go('trazer')}>
        Abrir o Trazer <ArrowRight size={15} aria-hidden="true" />
      </button>
    </section>
  )
}
