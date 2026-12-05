/*
 * Referências com cara de mural: um endereço de imagem ou de vídeo do YouTube vira figura (sem baixar nada nem
 * perguntar ao site: a figura vem direto do endereço, como num mural do Pinterest).
 */

export type RefPreview = { kind: 'imagem'; src: string } | { kind: 'video'; src: string; id: string }

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i
const YT_ID = /^[A-Za-z0-9_-]{11}$/

/** Só endereços da web (nada de "javascript:" ou "data:"). */
function parse(url: string): URL | null {
  const t = url.trim()
  if (!/^https?:\/\//i.test(t)) return null
  try {
    return new URL(t)
  } catch {
    return null
  }
}

/** O vídeo do YouTube (watch?v=, youtu.be, shorts, embed, live), ou nada. */
export function youtubeId(url: string): string | null {
  const u = parse(url)
  if (!u) return null
  const host = u.hostname.replace(/^(www|m|music)\./, '')
  let id: string | null = null
  if (host === 'youtu.be') id = u.pathname.split('/')[1] ?? null
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') id = u.searchParams.get('v')
    else {
      const [, part, rest] = u.pathname.split('/')
      if (part === 'shorts' || part === 'embed' || part === 'live') id = rest ?? null
    }
  }
  return id && YT_ID.test(id) ? id : null
}

/** A figura de um endereço: a própria imagem, ou a capa do vídeo. Nada para os outros links. */
export function previewOf(url: string): RefPreview | null {
  const u = parse(url)
  if (!u) return null
  const id = youtubeId(url)
  if (id) return { kind: 'video', id, src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` }
  if (IMAGE_EXT.test(u.pathname)) return { kind: 'imagem', src: u.href }
  return null
}

/** O site de um endereço, curto ("example.com"), para o cartão do link. */
export function siteOf(url: string): string {
  const u = parse(url)
  return u ? u.hostname.replace(/^www\./, '') : url.trim()
}
