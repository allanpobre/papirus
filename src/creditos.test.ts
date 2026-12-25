import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { creditosDasBibliotecas, pastaDoPacote } from '../vite.creditos.ts'
import pkg from '../package.json' with { type: 'json' }

const creditos = readFileSync('public/creditos.txt', 'utf8')

describe('créditos (public/creditos.txt)', () => {
  it('toda fonte do app tem o seu aviso, com o texto da licença', () => {
    const fontes = Object.keys(pkg.dependencies).filter((d) => d.startsWith('@fontsource'))
    expect(fontes.length).toBeGreaterThan(0)
    for (const f of fontes) {
      const licenca = readFileSync(`node_modules/${f}/LICENSE`, 'utf8')
      const inicio = licenca.indexOf('This Font Software is licensed')
      // O primeiro aviso de autoria; os outros do arquivo repetem o mesmo, um por variação da letra.
      const aviso = licenca.slice(0, inicio).trim().split(/\s+\S+\.ttf: /)[0]
      expect(creditos, f).toContain(aviso)
      expect(creditos, f).toContain(licenca.slice(inicio).trim())
    }
  })

  it('os inimigos prontos trazem o crédito que o documento de referência pede', () => {
    expect(creditos).toContain('This work includes material taken from the System Reference Document 5.1')
    expect(creditos).toContain('https://creativecommons.org/licenses/by/4.0/legalcode')
  })

  it('cada biblioteca entra com o seu aviso, e a que vem pronta traz as que tem dentro', () => {
    const texto = creditosDasBibliotecas(['react', 'pagedjs', 'qrcode-generator', '@fontsource/lora'].map((n) => `${process.cwd()}/node_modules/${n}`))
    expect(texto).toContain(readFileSync('node_modules/react/LICENSE', 'utf8').trim())
    expect(texto).toContain('css-tree')
    expect(texto).toContain('Copyright (c) 2009 Kazuhiko Arase')
    expect(texto).not.toContain('@fontsource')
  })

  it('acha o pacote pelo caminho do arquivo, também dentro de outro pacote', () => {
    expect(pastaDoPacote('/x/node_modules/@tiptap/core/dist/index.js')).toBe('/x/node_modules/@tiptap/core')
    expect(pastaDoPacote('/x/node_modules/a/node_modules/b/i.js?raw')).toBe('/x/node_modules/a/node_modules/b')
    expect(pastaDoPacote('/x/src/main.tsx')).toBeUndefined()
  })
})
