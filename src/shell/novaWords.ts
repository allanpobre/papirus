/*
 * A Nova cara muda alguns nomes: a Trama vira “História” e o “Mais” do celular vira “Menu”. Os passeios, o
 * Guia e o “O que mudou” foram escritos com os nomes de sempre; este texto passa por aqui para dizer o mesmo
 * que a tela. (A Linha do tempo voltou a morar só no Mundo: plano 08, D3.)
 */

const SWAPS: [RegExp, string][] = [
  [/menu “Mais”/g, '“Menu”'],
  [/o “Mais” do celular/g, 'o “Menu” do celular'],
  [/A Trama\b/g, 'A História'],
  [/\bTrama\b/g, 'História'],
]

/** O texto com os nomes da Nova cara (sem ela, igual). */
export function novaWords(text: string, nova: boolean): string {
  if (!nova) return text
  return SWAPS.reduce((t, [re, to]) => t.replace(re, to), text)
}

/** A Nova cara está ligada agora (o shell marca o body com data-nova). */
export const novaOn = () => typeof document !== 'undefined' && document.body.dataset.nova !== undefined

/** Um passo de passeio com os nomes da Nova cara. */
export function novaStep<T extends { title: string; body: string }>(step: T, nova: boolean): T {
  return nova
    ? {
        ...step,
        title: novaWords(step.title, true),
        body: novaWords(step.body, true),
      }
    : step
}
