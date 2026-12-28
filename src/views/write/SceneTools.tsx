import { CircleHelp, Library, ListTree, MessageCircleQuestion, Target, Type, UserPlus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { openUniverseSheet } from '../../shell/universeSheetEvent'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../ui/Modal'
import { SprintOptions } from './Sprint'
import { TextOptions } from './TextMenu'
import { MovedHint } from '../../ui/MovedHint'
import { WritingModes, type WritingMode } from './WritingModes'

interface Props {
  /** Nomes que o Papirus percebeu no texto. */
  candidates: number
  /** Perguntas esperando a Revisão. */
  questions: number
  onClose: () => void
  onMode: (m: WritingMode) => void
  onNames: () => void
  onTree: () => void
  onFrame: () => void
  onTour: () => void
  /** As ações da cena (as mesmas do ⋯ do computador). */
  items: (close: () => void) => ReactNode
}

/**
 * Ferramentas da cena: no celular, a Página é só o texto (o desenho "mergulhar" do plano 11), e tudo o que ficava em
 * volta dele mora aqui, a um toque.
 */
export function SceneTools({ candidates, questions, onClose, onMode, onNames, onTree, onFrame, onTour, items }: Props) {
  const { readOnly, go } = useWorkspace()
  const [text, setText] = useState(false)
  /** Fecha a folha e faz a ação. */
  const then = (run: () => void) => () => {
    onClose()
    run()
  }
  return (
    <Modal title="Ferramentas da cena" size="sm" onClose={onClose} className="scene-tools" restoreFocus={false}>
      <WritingModes current="pagina" onPick={(m) => then(() => onMode(m))()} />
      <MovedHint id="estrutura-cenas" action={{ label: 'Abrir', run: then(() => go('organizar')) }}>
        A Estrutura agora mora na História, na parte Cenas.
      </MovedHint>
      {(candidates > 0 || questions > 0) && (
        <div className="scene-tools-news">
          {candidates > 0 && (
            <button type="button" className="more-menu-item write-names" onClick={then(onNames)}>
              <UserPlus size={16} /> {candidates === 1 ? '1 nome novo' : `${candidates} nomes novos`}
            </button>
          )}
          {questions > 0 && (
            <button type="button" className="more-menu-item" onClick={then(() => onMode('revisao'))}>
              <MessageCircleQuestion size={16} /> {questions === 1 ? '1 pergunta' : `${questions} perguntas`} esperando a revisão
            </button>
          )}
        </div>
      )}
      {!readOnly && (
        <div className="scene-tools-sprint">
          <span>Sprint: escrever sem parar por</span>
          <SprintOptions onStart={onClose} />
        </div>
      )}
      <div className="scene-tools-items">
        <button type="button" className="more-menu-item" onClick={then(onTree)}>
          <ListTree size={16} /> Lista de cenas
        </button>
        {!readOnly && (
          <button type="button" className="more-menu-item" onClick={then(onFrame)}>
            <Target size={16} /> O que esta cena precisa fazer
          </button>
        )}
        <button type="button" className="more-menu-item" aria-expanded={text} onClick={() => setText(!text)}>
          <Type size={16} /> Texto da página
        </button>
        {text && (
          <div className="scene-tools-text text-menu">
            <TextOptions phone close={onClose} />
          </div>
        )}
        <button type="button" className="more-menu-item" onClick={then(openUniverseSheet)}>
          <Library size={16} /> Trocar de livro ou de universo
        </button>
        {items(onClose)}
        <button type="button" className="more-menu-item" aria-label="Como usar: Escrever" onClick={then(onTour)}>
          <CircleHelp size={16} /> Como usar esta tela
        </button>
      </div>
    </Modal>
  )
}
