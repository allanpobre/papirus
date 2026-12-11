// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { appAsset } from './resolve'

describe('appAsset', () => {
  it('imagem do app ("/oz/…") vale a partir da raiz do site', () => {
    expect(appAsset('/oz/dorothy.webp')).toBe(new URL('/oz/dorothy.webp', location.href).href)
  })
  it('outros endereços passam direto', () => {
    for (const v of ['data:image/png;base64,AA', 'https://x.com/a.png', '//x.com/a.png', 'img:abc']) expect(appAsset(v)).toBe(v)
  })
})
