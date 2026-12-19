import { newId } from '../model/universe'
import { recall, remember } from '../state/prefs'

/** Onde fica o rascunho do passo da trilha (um só por vez, com a chave do passo). */
export const DRAFT = 'oficina-passo'

/** O rascunho do passo também começa na Oficina (no "Treino de hoje"): o mesmo lugar, a página do passo continua dele. */
export function writeStepDraft(key: string, text: string) {
  const prev = readDraft(key)
  if (text.trim() || prev?.elapsed) remember(DRAFT, JSON.stringify({ key, text, elapsed: prev?.elapsed ?? 0, id: prev?.id ?? newId() }))
  // Apagou tudo: só some o rascunho deste passo (o de outro passo fica como estava).
  else if (prev) remember(DRAFT, null)
}

export function readDraft(key: string): { text: string; elapsed: number; id: string } | null {
  try {
    const d = JSON.parse(recall(DRAFT) ?? 'null') as { key: string; text: string; elapsed: number; id: string } | null
    return d && d.key === key && typeof d.text === 'string' ? d : null
  } catch {
    return null
  }
}

