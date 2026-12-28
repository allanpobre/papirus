import { useMemo } from 'react'
import { lastSceneOf } from '../logic/lastScene'
import type { Scene } from '../model/schema'
import { manuscriptOrder } from '../model/universe'
import { recall } from '../state/prefs'
import { useBookUniverse, useWorkspace } from '../state/workspace'

/** O jeito de ver as Cenas, guardado no aparelho. */
export const SCENES_VIEW_KEY = 'estrutura-vista'

/** "Você está aqui": a cena em que se parou de escrever (a mesma do Início e do mapa), no livro escolhido. */
export function useHereScene(): Scene | undefined {
  const { bookId } = useWorkspace()
  const universe = useBookUniverse()
  return useMemo(() => lastSceneOf(manuscriptOrder(universe), recall(bookId ? `cena:${universe.id}:${bookId}` : `cena:${universe.id}`)), [universe, bookId])
}
