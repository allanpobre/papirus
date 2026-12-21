/** Pedido para abrir a folha do universo (trocar de livro, os modos, sair) de uma tela que não mostra o botão com a capa. */
export const OPEN_UNIVERSE_SHEET = 'papirus:folha-do-universo'

export const openUniverseSheet = () => dispatchEvent(new Event(OPEN_UNIVERSE_SHEET))
