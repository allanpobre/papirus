const EVENT = 'papirus:fechar-o-dia'

/** Por onde a janela começa: o resumo do dia, ou direto na estante (o "Ver a estante" do Início). */
export type DayCloseStart = 'dia' | 'estante'

/** Abre "Fechar o dia" de qualquer lugar (o Início, o Ctrl+K). */
export function openDayClose() {
  window.dispatchEvent(new CustomEvent<DayCloseStart>(EVENT, { detail: 'dia' }))
}

/** Abre a estante inteira, sem fechar o dia. */
export function openShelf() {
  window.dispatchEvent(new CustomEvent<DayCloseStart>(EVENT, { detail: 'estante' }))
}

export function onDayClose(handler: (start: DayCloseStart) => void): () => void {
  const listen = (e: Event) => handler((e as CustomEvent<DayCloseStart>).detail ?? 'dia')
  window.addEventListener(EVENT, listen)
  return () => window.removeEventListener(EVENT, listen)
}
