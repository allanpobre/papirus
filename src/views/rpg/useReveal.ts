import { useCallback } from 'react'
import type { Universe } from '../../model/schema'
import { undoReveals } from '../../rpg/reveal'
import { useWorkspace } from '../../state/workspace'

/** Revela ou esconde, com um Desfazer que mexe só nas revelações: o que os jogadores mandaram pelo celular nesse meio-tempo fica. */
export function useReveal() {
  const { update, toast } = useWorkspace()
  return useCallback(
    (message: string, change: (u: Universe) => Universe) => {
      let undo: ((now: Universe) => Universe) | undefined
      update((u) => {
        const after = change(u)
        undo = (now) => undoReveals(now, u, after)
        return after
      })
      toast(message, { action: { label: 'Desfazer', run: () => undo && update(undo) } })
    },
    [update, toast],
  )
}
