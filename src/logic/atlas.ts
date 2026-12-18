import type { Universe } from '../model/schema'

/*
 * O atlas que se acende (plano 11, fase 8): o que cresce para quem cria mundos. Um lugar acende quando tem resumo e
 * aparece numa cena ou numa ligação. O que já acendeu nunca apaga (a conta só cresce), e fica no aparelho.
 */

export interface AtlasPlace {
  id: string
  name: string
  lit: boolean
}

export const atlasKey = (universeId: string) => `atlas:${universeId}`

/** Lê os lugares já acesos, guardados no aparelho; qualquer coisa estranha vira vazio. */
export function readAtlas(raw: string | null): string[] {
  if (!raw) return []
  try {
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** Os lugares que estão acesos agora: com resumo e citados numa cena (lugar ou presente) ou numa ligação. Segredos ficam de fora. */
export function litNow(u: Universe): string[] {
  const used = new Set<string>()
  for (const s of u.scenes) {
    if (s.placeId) used.add(s.placeId)
    s.presentIds.forEach((id) => used.add(id))
  }
  for (const r of u.relations) {
    used.add(r.fromId)
    used.add(r.toId)
  }
  return u.entities.filter((e) => e.kind === 'lugar' && e.canon !== 'secreto' && e.summary.trim() && used.has(e.id)).map((e) => e.id)
}

/**
 * Os lugares do atlas (os não secretos, acesos primeiro) e a lista de ids acesos a guardar: o que já estava aceso
 * continua aceso enquanto a ficha existir, mesmo que hoje não passe mais nos critérios.
 */
export function atlasOf(u: Universe, kept: string[]): { places: AtlasPlace[]; lit: number; total: number; keep: string[] } {
  const places = u.entities.filter((e) => e.kind === 'lugar' && e.canon !== 'secreto')
  const now = new Set(litNow(u))
  const was = new Set(kept)
  const list: AtlasPlace[] = places.map((e) => ({ id: e.id, name: e.name || 'Sem nome', lit: now.has(e.id) || was.has(e.id) }))
  list.sort((a, b) => Number(b.lit) - Number(a.lit) || a.name.localeCompare(b.name, 'pt-BR'))
  const keep = [...new Set([...kept.filter((id) => places.some((p) => p.id === id)), ...now])]
  return { places: list, lit: list.filter((p) => p.lit).length, total: list.length, keep }
}

/** A ficha mexida por último (que não seja segredo), para as boas-vindas dizerem "você parou em…". */
export function lastFicha(u: Universe): { id: string; name: string } | null {
  // Em empate de horário, vale a mais nova (a última da lista).
  const e = [...u.entities].reverse().filter((x) => x.canon !== 'secreto' && x.name.trim()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  return e ? { id: e.id, name: e.name } : null
}
