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

/** Sites de vídeo e música que viram figura (com nome próprio no cartão e no "Ver no…"). */
export type RefProvider = 'YouTube' | 'Vimeo' | 'Spotify' | 'SoundCloud'

/** De qual site de vídeo ou música é o link. */
export function providerOf(url: string): RefProvider | null {
  const u = parse(url)
  if (!u) return null
  if (youtubeId(url)) return 'YouTube'
  const host = u.hostname.replace(/^(www|m)\./, '')
  if (host === 'open.spotify.com' && /^\/(intl-[a-z-]+\/)?(track|album|playlist|episode|show|artist)\/[A-Za-z0-9]+/.test(u.pathname)) return 'Spotify'
  if ((host === 'vimeo.com' || host === 'player.vimeo.com') && /\/\d+/.test(u.pathname)) return 'Vimeo'
  if (host === 'soundcloud.com' && u.pathname.split('/').filter(Boolean).length >= 2) return 'SoundCloud'
  return null
}

/** Música ou podcast (o selo da figura é uma nota, não o "tocar" de vídeo). */
export const isAudio = (p: RefProvider | null) => p === 'Spotify' || p === 'SoundCloud'

/**
 * Onde perguntar a capa e o nome (oEmbed). Só os sites que deixam o navegador perguntar (Spotify, Vimeo,
 * SoundCloud); o Pinterest responde, mas não deixa o navegador ler. O YouTube não precisa: a capa sai do endereço.
 */
export function oembedEndpoint(url: string): string | null {
  const p = providerOf(url)
  const u = encodeURIComponent(url.trim())
  if (p === 'Spotify') return `https://open.spotify.com/oembed?url=${u}`
  if (p === 'Vimeo') return `https://vimeo.com/api/oembed.json?url=${u}`
  if (p === 'SoundCloud') return `https://soundcloud.com/oembed?format=json&url=${u}`
  return null
}

/** A capa (só https) e o nome que o site devolveu; nada se a resposta não serve. */
export function parseOembed(data: unknown): { thumb: string; title: string } | null {
  const d = data as { thumbnail_url?: unknown; title?: unknown } | null
  const thumb = typeof d?.thumbnail_url === 'string' ? d.thumbnail_url.trim() : ''
  if (!/^https:\/\//i.test(thumb)) return null
  return { thumb, title: typeof d?.title === 'string' ? d.title.trim().slice(0, 200) : '' }
}
