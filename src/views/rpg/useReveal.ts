import { useCallback } from 'react'
import type { Universe } from '../../model/schema'
import { undoReveals } from '../../rpg/reveal'
import { useWorkspace } from '../../state/workspace'

/**
 * Revela ou esconde, com um Desfazer que mexe só nas revelações: o que os jogadores mandaram pelo celular nesse meio-tempo
 * fica. Devolve o desfazer; sem recado (`null`), quem chama é que mostra o botão.
 */
export function useReveal() {
  const { update, toast } = useWorkspace()
  return useCallback(
    (message: string | null, change: (u: Universe) => Universe) => {
      let undo: ((now: Universe) => Universe) | undefined
      update((u) => {
        const after = change(u)
        undo = (now) => undoReveals(now, u, after)
        return after
      })
      const back = () => undo && update(undo)
      if (message) toast(message, { action: { label: 'Desfazer', run: back } })
      return back
    },
    [update, toast],
  )
}
