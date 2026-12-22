const OPEN = 'papirus:cuidar-do-mundo'
const DONE = 'papirus:cuidou-do-mundo'

/** Abre "Dez minutos por …" de qualquer lugar (o Início, o Para arrumar, o Ctrl+K). */
export const openCare = () => window.dispatchEvent(new Event(OPEN))
/** Avisa que a janela fechou: o convite do Início se recolhe se a pessoa já cuidou hoje. */
export const closedCare = () => window.dispatchEvent(new Event(DONE))

const listen = (name: string) => (handler: () => void) => {
  window.addEventListener(name, handler)
  return () => window.removeEventListener(name, handler)
}
export const onOpenCare = listen(OPEN)
export const onClosedCare = listen(DONE)
