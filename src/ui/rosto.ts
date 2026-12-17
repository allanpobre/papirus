import { kindVar } from './KindPortrait'

/*
 * O rosto de uma ficha sem imagem (plano 11, base visual): a inicial do nome numa cor que é sempre a mesma para a
 * mesma ficha. Pessoas ganham uma cor só delas (oito tons escuros, todos com letra branca legível), para dois
 * personagens lado a lado não ficarem iguais; os outros tipos usam a cor do tipo. Nada é sorteado: a cor sai do id.
 */
export const FACE_TONES = 8

/** Um número de 0 a FACE_TONES-1 tirado do id (o mesmo id dá sempre o mesmo número). */
export function faceTone(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h % FACE_TONES
}

/** A cor do rosto: um tom próprio para pessoas; a cor do tipo para o resto. */
export function faceColor(id: string, kind: string): string {
  return kind === 'personagem' ? `var(--face-${faceTone(id)})` : kindVar(kind)
}

/** A inicial do nome (pula artigos e sinais: "O Mágico de Oz" vira "M"; sem nome, "?"). */
export function initialOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const skip = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'd.', 'dr.', 'sr.', 'sra.'])
  const word = words.find((w) => !skip.has(w.toLocaleLowerCase('pt-BR'))) ?? words[0] ?? ''
  const letter = [...word].find((c) => /\p{L}|\p{N}/u.test(c))
  return (letter ?? '?').toLocaleUpperCase('pt-BR')
}
