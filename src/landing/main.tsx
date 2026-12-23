import '@fontsource-variable/literata/opsz.css'
import '@fontsource-variable/literata/opsz-italic.css'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource/young-serif/400.css'
import '@fontsource/cinzel/600.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { followThemeColor } from '../ui/themeColor'
import '../styles/tokens.css'
import '../styles/base.css'
import './landing.css'
import { Landing } from './Landing'

// As barras do celular na cor da tela, e não no verde fixo.
followThemeColor()

const root = document.getElementById('root')!
// A página já veio escrita (vite.apresentacao.ts): ao trocar pela viva, o alto não entra em cena de novo.
if (root.hasChildNodes()) document.documentElement.classList.add('lp-ja-pronta')

createRoot(root).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
)
