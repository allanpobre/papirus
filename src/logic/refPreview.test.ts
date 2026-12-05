import { describe, expect, it } from 'vitest'
import { isAudio, oembedEndpoint, parseOembed, previewOf, providerOf, siteOf, youtubeId } from './refPreview'

describe('figura das referências', () => {
  it('endereço de imagem vira a própria imagem', () => {
    expect(previewOf('https://i.pinimg.com/736x/ab/cd/ef.jpg')).toEqual({ kind: 'imagem', src: 'https://i.pinimg.com/736x/ab/cd/ef.jpg' })
    expect(previewOf('https://exemplo.com/foto.WEBP?w=600')?.kind).toBe('imagem')
    expect(previewOf('https://exemplo.com/pagina')).toBeNull()
  })

  it('vídeo do YouTube vira a capa do vídeo, em todos os jeitos de endereço', () => {
    for (const url of [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10',
      'https://youtu.be/dQw4w9WgXcQ?si=abc',
      'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtube.com/shorts/dQw4w9WgXcQ',
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    ])
      expect(youtubeId(url)).toBe('dQw4w9WgXcQ')
    expect(previewOf('https://youtu.be/dQw4w9WgXcQ')).toEqual({ kind: 'video', id: 'dQw4w9WgXcQ', src: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' })
    expect(youtubeId('https://www.youtube.com/@canal')).toBeNull()
    expect(youtubeId('https://notyoutube.com/watch?v=dQw4w9WgXcQ')).toBeNull()
  })

  it('só endereços da web: nada de javascript: nem data:', () => {
    expect(previewOf('javascript:alert(1)//.png')).toBeNull()
    expect(previewOf('data:image/png;base64,AAAA')).toBeNull()
    expect(previewOf('Arya Stark')).toBeNull()
  })

  it('o site do link, curto', () => {
    expect(siteOf('https://www.example.com/porto-de-inverno')).toBe('example.com')
    expect(siteOf('sem endereço')).toBe('sem endereço')
  })
})

describe('capa de música e vídeo (oEmbed)', () => {
  it('reconhece Spotify, Vimeo e SoundCloud, e diz onde perguntar a capa', () => {
    expect(providerOf('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=x')).toBe('Spotify')
    expect(providerOf('https://open.spotify.com/intl-pt/album/1A2GTWGtFfWp7KSQTwWOyo')).toBe('Spotify')
    expect(oembedEndpoint('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT')).toBe('https://open.spotify.com/oembed?url=https%3A%2F%2Fopen.spotify.com%2Ftrack%2F4cOdK2wGLETKBW3PvgPWqT')
    expect(providerOf('https://vimeo.com/76979871')).toBe('Vimeo')
    expect(providerOf('https://soundcloud.com/forss/flickermood')).toBe('SoundCloud')
    expect(providerOf('https://youtu.be/dQw4w9WgXcQ')).toBe('YouTube')
    expect(oembedEndpoint('https://youtu.be/dQw4w9WgXcQ')).toBeNull()
    expect(providerOf('https://open.spotify.com/')).toBeNull()
    expect(oembedEndpoint('https://www.pinterest.com/pin/123/')).toBeNull()
    expect(isAudio('Spotify')).toBe(true)
    expect(isAudio('Vimeo')).toBe(false)
  })

  it('da resposta, só a capa em https e o nome', () => {
    expect(parseOembed({ title: 'Never Gonna Give You Up', thumbnail_url: 'https://image-cdn-fa.spotifycdn.com/image/ab67' })).toEqual({ thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67', title: 'Never Gonna Give You Up' })
    expect(parseOembed({ title: 'x', thumbnail_url: 'javascript:alert(1)' })).toBeNull()
    expect(parseOembed({ title: 'x' })).toBeNull()
    expect(parseOembed(null)).toBeNull()
  })
})
