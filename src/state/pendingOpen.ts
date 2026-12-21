/*
 * Um pedido que uma tela deixa para a próxima: "abra já com esta janela". O Início manda para a Mesa com o
 * "Preparar em 15 minutos" aberto, ou para as Fichas com a "Nova ficha". Vale uma vez e não sai da memória.
 */
export type PendingOpen = 'nova-ficha' | 'preparar'

let pending: PendingOpen | null = null

export const askOpen = (what: PendingOpen) => {
  pending = what
}
/** Só olha (pode rodar duas vezes no desenvolvimento); quem abriu chama `clearOpen` depois. */
export const isPending = (what: PendingOpen) => pending === what
export const clearOpen = (what: PendingOpen) => {
  if (pending === what) pending = null
}
