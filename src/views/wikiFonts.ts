import cinzel from '@fontsource/cinzel/files/cinzel-latin-700-normal.woff2?url'
import garamond from '@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff2?url'
import garamondItalico from '@fontsource/eb-garamond/files/eb-garamond-latin-400-italic.woff2?url'
import young from '@fontsource/young-serif/files/young-serif-latin-400-normal.woff2?url'
import sans from '@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2?url'
import literataItalico from '@fontsource-variable/literata/files/literata-latin-wght-italic.woff2?url'
import literata from '@fontsource-variable/literata/files/literata-latin-wght-normal.woff2?url'
import type { WikiSettings } from '../model/schema'

type Face = [family: string, url: string, weight: string, style: string]
const ready = new Map<string, Promise<string>>()

/** Um arquivo de letra em data URL (guardado: a prévia remonta a wiki a cada mudança). */
function dataUrl(url: string): Promise<string> {
  let p = ready.get(url)
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => {
        const bytes = new Uint8Array(buf)
        let bin = ''
        for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192))
        return `data:font/woff2;base64,${btoa(bin)}`
      })
    p.catch(() => ready.delete(url))
    ready.set(url, p)
  }
  return p
}

/** As letras do estilo e da letra escolhidos, embutidas: a wiki fica igual em qualquer aparelho. Sem elas, valem as do aparelho. */
export async function wikiFonts(ws: WikiSettings = {}): Promise<string> {
  const font = ws.font ?? 'serifada'
  const style = ws.style ?? 'classico'
  const faces: Face[] = [['Wiki Sans', sans, '400 700', 'normal']]
  if (font === 'serifada') faces.push(['Wiki Texto', literata, '200 900', 'normal'], ['Wiki Texto', literataItalico, '200 900', 'italic'])
  if (font === 'livro') faces.push(['Wiki Livro', garamond, '400', 'normal'], ['Wiki Livro', garamondItalico, '400', 'italic'])
  if (font !== 'sem-serifa' && style === 'pergaminho') faces.push(['Wiki Pergaminho', cinzel, '400 700', 'normal'])
  else if (font !== 'sem-serifa' && style !== 'moderno') faces.push(['Wiki Titulo', young, '400', 'normal'])
  const css = await Promise.all(
    faces.map(([family, url, weight, st]) =>
      dataUrl(url)
        .then((data) => `@font-face{font-family:'${family}';src:url(${data}) format('woff2');font-weight:${weight};font-style:${st};font-display:swap}`)
        .catch(() => ''),
    ),
  )
  return css.join('')
}
