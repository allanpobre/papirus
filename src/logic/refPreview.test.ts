import { describe, expect, it } from 'vitest'
import { previewOf, siteOf, youtubeId } from './refPreview'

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
