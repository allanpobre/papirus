/**
 * Claro ou escuro no app inteiro (o data-theme da página). Quem escolhe é a pessoa, em Ajustes; a sessão ao vivo e a Mesa do
 * celular ficam sempre no escuro do tema dela, e ao sair volta a escolha.
 */
type Theme = 'dark' | 'light' | null
let chosen: Theme = null
let forced = false

function paint() {
  const now = forced ? 'dark' : chosen
  if (now) document.documentElement.setAttribute('data-theme', now)
  else document.documentElement.removeAttribute('data-theme')
}

/** A escolha da pessoa (`null` = como o aparelho). */
export function setAppTheme(theme: Theme) {
  chosen = theme
  paint()
}

export function forceDark(on: boolean) {
  if (on === forced) return
  forced = on
  paint()
}
