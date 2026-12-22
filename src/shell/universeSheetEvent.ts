/** Pedido para abrir a folha do universo (trocar de livro, sair) de uma tela que não mostra o botão com a capa. */
export const OPEN_UNIVERSE_SHEET = 'papirus:folha-do-universo'

export const openUniverseSheet = () => dispatchEvent(new Event(OPEN_UNIVERSE_SHEET))

/** Pedido para abrir as seções (Escrita, Mundo, Mesa, Organizar), no primeiro botão da barra do celular. */
export const OPEN_SECTIONS = 'papirus:secoes'

export const openSections = () => dispatchEvent(new Event(OPEN_SECTIONS))
