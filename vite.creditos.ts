import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

/**
 * Os créditos das bibliotecas que vão no app. `public/creditos.txt` tem o que se escreve à mão (fontes e D&D 5e);
 * ao montar o site, este plugin junta ao fim dele o aviso de cada biblioteca que entrou de verdade no pacote.
 */

const MIT = (autoria: string) => `MIT License

${autoria}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`

/** Pacotes que não trazem o arquivo da licença: a autoria vem do código (qrcode) e do repositório deles (libraries/LICENSE). */
const SEM_ARQUIVO: Record<string, string> = {
  'qrcode-generator': MIT('Copyright (c) 2009 Kazuhiko Arase'),
  standardwebhooks: MIT('Copyright (c) 2023 Svix (https://www.svix.com)'),
}

/** Já vêm prontos, com as dependências dentro de um arquivo só: o pacote do site não as enxerga uma a uma. */
const COM_DEPENDENCIAS_DENTRO = ['pagedjs']

interface Pacote {
  name: string
  version: string
  license?: string
  dependencies?: Record<string, string>
}

const lerPacote = (pasta: string) => JSON.parse(readFileSync(join(pasta, 'package.json'), 'utf8')) as Pacote

/** A pasta do pacote de um arquivo do site ("…/node_modules/react/index.js" → "…/node_modules/react"). */
export const pastaDoPacote = (id: string) => id.replaceAll('\\', '/').match(/^\0?(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1]

/** Onde está uma dependência, subindo as pastas como o Node faz. */
function acharDependencia(nome: string, desde: string): string {
  for (let p = desde; ; p = dirname(p)) {
    const pasta = join(p, 'node_modules', nome)
    if (existsSync(join(pasta, 'package.json'))) return pasta
    if (p === dirname(p)) throw new Error(`Créditos: não achei "${nome}", usado por ${desde}.`)
  }
}

function comDependencias(pasta: string, vistas = new Set<string>()): Set<string> {
  if (vistas.has(pasta)) return vistas
  vistas.add(pasta)
  for (const nome of Object.keys(lerPacote(pasta).dependencies ?? {})) comDependencias(acharDependencia(nome, pasta), vistas)
  return vistas
}

function avisoDe(pasta: string, nome: string): string {
  const arquivos = readdirSync(pasta)
    .filter((f) => /^(licen[sc]e|copying|notice|copyright|third[-_]party)/i.test(f))
    .sort()
  const texto = arquivos
    .map((f) => readFileSync(join(pasta, f), 'utf8').replaceAll('\r\n', '\n').trim())
    .filter(Boolean)
    .join('\n\n')
  const aviso = texto || SEM_ARQUIVO[nome]
  if (!aviso) throw new Error(`Créditos: "${nome}" não traz o arquivo da licença. Ponha o aviso dele em SEM_ARQUIVO, em vite.creditos.ts.`)
  return aviso
}

/** O texto dos créditos das bibliotecas destas pastas. As de licença igual (o mesmo texto) aparecem juntas. */
export function creditosDasBibliotecas(pastas: Iterable<string>): string {
  const todas = new Set<string>()
  for (const pasta of pastas) {
    if (COM_DEPENDENCIAS_DENTRO.includes(lerPacote(pasta).name)) for (const p of comDependencias(pasta)) todas.add(p)
    else todas.add(pasta)
  }
  const porAviso = new Map<string, Set<string>>()
  for (const pasta of todas) {
    const { name, version, license } = lerPacote(pasta)
    // As fontes já estão em public/creditos.txt.
    if (name.startsWith('@fontsource')) continue
    const aviso = avisoDe(pasta, name)
    porAviso.set(aviso, (porAviso.get(aviso) ?? new Set()).add(`${name} ${version}${license ? ` (${license})` : ''}`))
  }
  const linha = '='.repeat(60)
  const partes = [...porAviso].map(([aviso, nomes]) => ({ titulo: [...nomes].sort().join('\n'), aviso })).sort((a, b) => (a.titulo < b.titulo ? -1 : 1))
  return ['BIBLIOTECAS', ...partes.map((p) => `${linha}\n${p.titulo}\n${linha}\n\n${p.aviso}`)].join('\n\n') + '\n'
}

export function creditos(): Plugin {
  return {
    name: 'papirus-creditos',
    apply: 'build',
    generateBundle(_, bundle) {
      const pastas = new Set<string>()
      for (const saida of Object.values(bundle)) {
        if (saida.type !== 'chunk') continue
        for (const id of saida.moduleIds) {
          const pasta = pastaDoPacote(id)
          if (pasta) pastas.add(pasta)
        }
      }
      // Mesmo nome do arquivo em public/: este, completo, fica no lugar dele no site montado.
      // O BOM do começo do arquivo fica: sem ele, um servidor que não diz a codificação mostra os acentos trocados.
      const base = readFileSync('public/creditos.txt', 'utf8').trimEnd()
      this.emitFile({ type: 'asset', fileName: 'creditos.txt', source: `${base}\n\n\n${creditosDasBibliotecas(pastas)}` })
    },
  }
}
