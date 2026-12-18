const EVENT = 'papirus:fechar-o-dia'

/** Abre "Fechar o dia" de qualquer lugar (o Início, o Ctrl+K). */
export function openDayClose() {
  window.dispatchEvent(new CustomEvent(EVENT))
}

export function onDayClose(handler: () => void): () => void {
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}
