import type { Universe } from '../model/schema'

/**
 * O "rosto do mundo": o lugar com imagem mais visitado nas cenas (nunca um segredo). Serve de fundo quando a cena onde se
 * parou não tem lugar com imagem nem o universo tem capa (Início e Boas-vindas).
 */
export function worldFaceImage(universe: Pick<Universe, 'scenes' | 'entities'>): string | null {
  const visits = new Map<string, number>()
  for (const s of universe.scenes) if (s.placeId) visits.set(s.placeId, (visits.get(s.placeId) ?? 0) + 1)
  return (
    universe.entities
      .filter((e) => e.kind === 'lugar' && e.image && e.canon !== 'secreto')
      .sort((a, b) => (visits.get(b.id) ?? 0) - (visits.get(a.id) ?? 0))[0]?.image ?? null
  )
}
