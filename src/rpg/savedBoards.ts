import { fold } from '../logic/text'
import type { SavedBoard, Session, Universe } from '../model/schema'
import { byId } from '../model/universe'

type Board = NonNullable<Session['board']>

/** Só o terreno: o que se guarda de um tabuleiro. */
export const terrainOf = ({ w, h, floor, image, things, dark }: Pick<Board, 'w' | 'h' | 'floor' | 'image' | 'things' | 'dark'>) => ({ w, h, floor, image: image ?? null, things, dark: dark ?? [] })

/** O tabuleiro guardado que uma cena usa: o que o mestre escolheu ou o do lugar dela (o cenário, ou o nome do lugar no título). */
export function savedFor(u: Universe, beat: Session['beats'][number]): SavedBoard | undefined {
  const chosen = byId(u, 'boards', beat.boardId)
  if (chosen) return chosen
  const placed = u.boards.filter((b) => b.placeId)
  if (!placed.length) return undefined
  const title = ` ${fold(beat.title).replace(/[^a-z0-9]+/g, ' ')} `
  // Dois lugares cabem no título ("Taverna" e "Taverna do Porto"): vale o nome mais comprido, que é o mais certo.
  const named = placed
    .map((board) => ({ board, name: fold(byId(u, 'entities', board.placeId)?.name ?? '').replace(/[^a-z0-9]+/g, ' ').trim() }))
    .filter(({ name }) => name.length > 2 && title.includes(` ${name} `))
    .sort((a, b) => b.name.length - a.name.length)
  return placed.find((b) => b.placeId === beat.placeId) ?? named[0]?.board
}

/** A cópia de um guardado para a luta de uma cena: apagar ou mudar o guardado depois não mexe na luta. */
export const copyFor = (saved: SavedBoard, beatId: string): Board => ({ ...terrainOf(saved), beatId, at: {}, walk: {} })
