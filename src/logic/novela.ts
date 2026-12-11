import type { SceneDoc } from '../model/schema'
import type { MentionMatcher, Mention } from './detection'
import { fold } from './text'

/**
 * Quem fala em cada parágrafo de uma cena, para ler o livro como novela visual
 * (plano 09, seção 5). É uma peneira: regras em fila, da mais certa para a menos certa,
 * e cada fala para na primeira que responde. Sem certeza, a fala fica sem rosto,
 * porque um rosto errado é pior que nenhum. Só regras, sem IA.
 */

/** A regra que deu o rosto. */
export type Como = 'marca' | 'inciso' | 'anuncio' | 'gesto' | 'vocativo' | 'conversa' | 'antes'

export interface Paragrafo {
  text: string
  /** `p` é parágrafo de texto; `outro` é título, citação, imagem ou separador. */
  tipo: 'p' | 'outro' | 'separador'
  /** A marcação do autor: o id de quem fala ou `ninguem` (fase 2). */
  fala?: string
  /** O que é um `outro`: título, citação ou imagem (com `src` e `alt`). */
  bloco?: 'titulo' | 'citacao' | 'imagem'
  src?: string
  alt?: string
}

export interface Fala {
  /** Se o parágrafo é uma fala. */
  fala: boolean
  speakerId?: string
  como?: Como
  /** Inciso com verbo de pensar: a caixa vai em itálico. */
  pensa?: boolean
  /** Quando se sabe a dupla da conversa, mas não a vez: os dois ficam no palco, apagados. */
  dupla?: [string, string]
  /**
   * O sujeito do inciso que não é ficha ("disse a mulherzinha"): um apelido que pode faltar.
   * Quando o autor diz quem fala, o Papirus oferece pôr isto nos apelidos da ficha.
   */
  sujeito?: string
}

export interface Opcoes {
  matcher: MentionMatcher
  /** Quem pode ter rosto: as fichas de personagem que o leitor pode ver. */
  pessoas: ReadonlySet<string>
  /** Os personagens presentes na cena, quando o autor marcou. */
  presentes?: readonly string[]
  /** Regra 8 (o parágrafo de antes começa com o personagem). Fica fora até a medição mostrar que acerta. */
  antes?: boolean
}

// Verbos de fala (e de pensar), no singular. Conferidos com o léxico de verbos de elocução da PUC-Rio.
const FALA = [
  'disse', 'diz', 'dizia', 'perguntou', 'pergunta', 'perguntava', 'respondeu', 'responde', 'respondia', 'exclamou', 'exclama',
  'gritou', 'grita', 'gritava', 'murmurou', 'murmura', 'sussurrou', 'sussurra', 'cochichou', 'retrucou', 'retruca', 'replicou',
  'continuou', 'continua', 'prosseguiu', 'acrescentou', 'acrescenta', 'explicou', 'explica', 'insistiu', 'insiste', 'falou', 'fala',
  'berrou', 'bradou', 'clamou', 'suspirou', 'gemeu', 'resmungou', 'rosnou', 'rugiu', 'soluçou', 'chorou', 'implorou', 'pediu',
  'declarou', 'observou', 'comentou', 'concordou', 'admitiu', 'confessou', 'afirmou', 'contou', 'lembrou', 'protestou', 'avisou',
  'ordenou', 'mandou', 'chamou', 'atalhou', 'interrompeu', 'emendou', 'tornou', 'volveu', 'redarguiu', 'acudiu', 'bradou', 'balbuciou',
  'gaguejou', 'anunciou', 'propôs', 'sugeriu', 'quis saber', 'indagou', 'inquiriu', 'riu', 'sorriu', 'arriscou', 'concluiu', 'repetiu',
  'ajuntou', 'objetou', 'opinou', 'ponderou', 'obtemperou', 'corrigiu', 'retorquiu', 'aventou', 'tornou-lhe',
]
const PENSA = ['pensou', 'pensava', 'pensa', 'refletiu', 'imaginou', 'cismou']
// Verbos no plural: fala de um grupo, sem rosto.
const GRUPO = ['disseram', 'gritaram', 'responderam', 'perguntaram', 'exclamaram', 'murmuraram', 'bradaram', 'clamaram', 'berraram', 'concordaram', 'repetiram', 'soluçaram', 'pensavam', 'diziam', 'bradavam', 'gritavam']
// Verbos que dizem que a mesma pessoa continua falando.
const SEGUE = ['continuou', 'continua', 'prosseguiu', 'acrescentou', 'acrescenta', 'ajuntou', 'emendou', 'repetiu', 'insistiu']

const verbos = (lista: string[]) => new RegExp(`(?<![\\p{L}])(${lista.map((v) => fold(v).replace(' ', '\\s+')).join('|')})(?:-(?:lhes?|se|o|a|me|te|nos))?(?![\\p{L}])`, 'u')
const RE_FALA = verbos([...FALA, ...PENSA])
const RE_PENSA = verbos(PENSA)
const RE_GRUPO = verbos(GRUPO)
const RE_SEGUE = verbos(SEGUE)
// Para achar o inciso entre vírgulas: qualquer verbo de fala, de pensar ou de grupo.
const RE_INCISO = new RegExp(verbos([...FALA, ...PENSA, ...GRUPO]).source, 'gu')
// "D. Evarista", "Dr. Bacamarte": o ponto da abreviação não acaba a frase.
const ABREV = String.raw`(?<!\b(?:D|Dr|Dra|Sr|Sra|Srs|S|V|Exa|Sto|Sta)\.)`

// "o outro" e "a outra" também deixam para a conversa decidir: é a outra pessoa da dupla.
const PRONOME = new Set(['outro', 'outra', 'ele', 'ela', 'eu', 'nos', 'eles', 'elas', 'voce', 'este', 'esta', 'aquele', 'aquela', 'esse', 'essa'])
const ARTIGO = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas'])
// Nome depois destas palavras é de quem ouve (ou de outra coisa), não de quem fala.
const PREPOSICAO = new Set(['a', 'ao', 'aos', 'as', 'para', 'pra', 'com', 'de', 'do', 'da', 'dos', 'das', 'ate', 'em', 'no', 'na', 'nos', 'nas', 'por', 'pelo', 'pela', 'pelos', 'pelas', 'sobre', 'contra', 'entre', 'sem', 'que', 'e'])

const TRAVESSAO = /^\s*[—–-]\s*/
const ASPAS = /^\s*["“«]/

/** Os parágrafos de uma cena, na ordem, como a novela os lê. */
export function paragrafosDe(doc: SceneDoc | null | undefined): Paragrafo[] {
  type No = { type: string; text?: string; attrs?: Record<string, unknown>; content?: No[] }
  const texto = (n: No): string => (n.type === 'text' ? (n.text ?? '') : n.type === 'hardBreak' ? ' ' : (n.content ?? []).map(texto).join(n.type === 'blockquote' ? ' ' : ''))
  const out: Paragrafo[] = []
  for (const node of (doc?.content ?? []) as No[]) {
    const text = texto(node)
    if (node.type === 'paragraph') out.push({ text, tipo: 'p', fala: typeof node.attrs?.fala === 'string' ? node.attrs.fala : undefined })
    else if (node.type === 'horizontalRule') out.push({ text, tipo: 'separador' })
    else if (node.type === 'image') out.push({ text, tipo: 'outro', bloco: 'imagem', src: String(node.attrs?.src ?? ''), alt: String(node.attrs?.alt ?? '') })
    else out.push({ text, tipo: 'outro', bloco: node.type === 'heading' ? 'titulo' : 'citacao' })
  }
  return out
}

/** Se o parágrafo é fala: começa com travessão (ou meia-risca, ou hífen) ou com aspas, ou tem "…: “". */
export function eFala(text: string): boolean {
  return TRAVESSAO.test(text) || ASPAS.test(text) || /:\s*["“«]/.test(text)
}

/** O parágrafo cortado em fala e incisos: os pedaços ímpares são do narrador. */
function pedacos(text: string): { falas: string[]; incisos: string[]; antes: string } {
  if (TRAVESSAO.test(text)) {
    const corpo = text.replace(TRAVESSAO, '')
    const partes = corpo.split(/\s*—\s*/)
    const falas = partes.filter((_, i) => i % 2 === 0)
    const incisos = partes.filter((_, i) => i % 2 === 1)
    // O inciso entre vírgulas, o jeito do século XIX ("— A ciência, disse ele, é o meu emprego."),
    // procurado na primeira parte da fala; quando existe, ele vem antes dos outros.
    const primeira = falas[0]
    const f = fold(primeira)
    for (const m of f.matchAll(RE_INCISO)) {
      if (!/[,!?…;]\s+$/.test(f.slice(0, m.index))) continue
      const resto = primeira.slice(m.index)
      const fim = resto.search(new RegExp(String.raw`[,;]|${ABREV}[.!?…](?=\s|$)`, 'u'))
      const inciso = fim < 0 ? resto : resto.slice(0, fim)
      return { falas: [primeira.slice(0, m.index), resto.slice(inciso.length), ...falas.slice(1)], incisos: [inciso, ...incisos], antes: '' }
    }
    return { falas, incisos, antes: '' }
  }
  // Aspas: o que está entre aspas é fala; o resto, narração.
  const falas: string[] = []
  const incisos: string[] = []
  let antes = ''
  const re = /["“«]([^"”»]*)["”»]?/g
  let last = 0
  for (const m of text.matchAll(re)) {
    const fora = text.slice(last, m.index).trim()
    if (fora && falas.length) incisos.push(fora)
    else if (fora) antes = fora
    falas.push(m[1])
    last = m.index + m[0].length
  }
  const resto = text.slice(last).trim()
  if (resto) incisos.push(resto)
  return { falas, incisos, antes }
}

/** Até o fim da primeira frase. */
const FIM_DE_FRASE = new RegExp(String.raw`${ABREV}(?<=[.!?…])\s+(?=[\p{Lu}—])`, 'u')
const primeiraFrase = (s: string) => s.replace(/^[\s,.;]+/, '').split(FIM_DE_FRASE)[0]

const palavras = (s: string) => fold(s).match(/[\p{L}\p{N}]+/gu) ?? []

/** As pessoas citadas num trecho que podem ser quem faz a ação (sem as que vêm depois de preposição). */
function sujeitos(trecho: string, o: Opcoes): Mention[] {
  return o.matcher.find(trecho).filter((m) => {
    if (!o.pessoas.has(m.entityId)) return false
    const antes = palavras(trecho.slice(0, m.from))
    const p1 = antes.at(-1)
    const p2 = antes.at(-2)
    if (p1 && PREPOSICAO.has(p1) && !ARTIGO.has(p1)) return false
    if (p1 && ARTIGO.has(p1) && p2 && PREPOSICAO.has(p2)) return false
    return true
  })
}

type Local = { como: Como; speakerId?: string; pensa?: boolean } | { para: true; sujeito?: string } | null

/** O que o próprio inciso diz (regras 2, 4 e 5). */
function lerInciso(inciso: string, o: Opcoes): Local | 'pronome' | 'segue' {
  const frase = primeiraFrase(inciso)
  const f = fold(frase)
  if (RE_GRUPO.test(f)) return { para: true }
  const verbo = RE_FALA.exec(f)
  const quem = sujeitos(frase, o)
  if (verbo) {
    const pensa = RE_PENSA.test(f)
    // O sujeito fica perto do verbo: logo antes ("Dorothy disse") ou logo depois ("disse Dorothy").
    const depois = palavras(frase.slice(verbo.index + verbo[0].length))
    const antesDoVerbo = palavras(frase.slice(0, verbo.index))
    const perto = quem.find((m) => m.from >= verbo.index) ?? quem.find((m) => m.to <= verbo.index)
    if (perto) {
      // Um nome longe do verbo, depois de outra palavra que pode ser sujeito, não vale ("disse um dos homens a Dorothy").
      // Até umas palavras no meio valem ("repetiu duas ou três vezes o alienista"), desde que nenhuma seja
      // artigo, preposição ou pronome, que começariam outro sujeito.
      const entre = palavras(perto.from >= verbo.index ? frase.slice(verbo.index + verbo[0].length, perto.from) : frase.slice(perto.to, verbo.index))
      const limpo = entre.every((w) => !ARTIGO.has(w) && !PREPOSICAO.has(w) && !PRONOME.has(w))
      if (entre.length <= 1 ? !entre.some((w) => PRONOME.has(w)) : entre.length <= 5 && limpo) return { como: 'inciso', speakerId: perto.entityId, pensa }
    }
    const d0 = depois[0] === 'o' || depois[0] === 'a' ? (depois[1] === 'outro' || depois[1] === 'outra' ? depois[1] : depois[0]) : depois[0]
    if (d0 && PRONOME.has(d0)) return 'pronome'
    if (antesDoVerbo.length && PRONOME.has(antesDoVerbo.at(-1)!)) return 'pronome'
    // Verbo com sujeito que não é ficha ("disse um", "respondeu o guarda"): sem rosto, sem chutar.
    if (d0 && (ARTIGO.has(d0) || /^\p{Lu}/u.test(frase.slice(verbo.index + verbo[0].length).trim()))) {
      const sujeito = depois[0] === 'o' || depois[0] === 'a' ? apelido(frase.slice(verbo.index + verbo[0].length)) : undefined
      return sujeito ? { para: true, sujeito } : { para: true }
    }
    if (antesDoVerbo.length && /^\p{Lu}/u.test(frase.trim()) && !quem.length) return { para: true }
    // Verbo sem sujeito ("— respondeu, rindo"): é a mesma pessoa de antes se o verbo é de continuar.
    const aposVerbo = frase.slice(verbo.index + verbo[0].length).trim()
    if (RE_SEGUE.test(f) && (aposVerbo === '' || /^[,;.]/.test(aposVerbo))) return 'segue'
    return 'pronome'
  }
  // Gesto no lugar do "disse": o inciso começa com um personagem fazendo algo.
  const primeiro = quem[0]
  if (primeiro && palavras(frase.slice(0, primeiro.from)).every((w) => ARTIGO.has(w))) return { como: 'gesto', speakerId: primeiro.entityId }
  return null
}

/** O anúncio: a narração termina em dois-pontos depois de um verbo de fala (regra 3). */
function lerAnuncio(narra: string, o: Opcoes): string | null {
  const t = narra.trim()
  if (!t.endsWith(':')) return null
  const frases = t.split(/(?<=[.!?…])\s+/)
  const ultima = frases.at(-1)!
  if (!RE_FALA.test(fold(ultima))) return null
  const quem = sujeitos(ultima, o)
  if (quem.length) return quem[0].entityId
  // "Depois levantou os olhos e disse:": vale quem abre o parágrafo.
  return abreCom(t, o)
}

/** A pessoa com que o parágrafo começa ("O Leão rugiu."). */
function abreCom(text: string, o: Opcoes): string | null {
  const quem = sujeitos(text, o)[0]
  if (!quem) return null
  return palavras(text.slice(0, quem.from)).every((w) => ARTIGO.has(w)) ? quem.entityId : null
}

/** Quem é chamado pelo nome na fala (vocativo): "Teo, vem", "— Teo.", "vem, Teo!". */
function chamados(falas: string[], o: Opcoes): Set<string> {
  const out = new Set<string>()
  for (const s of falas) {
    for (const m of o.matcher.find(s)) {
      if (!o.pessoas.has(m.entityId)) continue
      const antes = s.slice(0, m.from).trimEnd()
      const depois = s.slice(m.to).trimStart()
      const abre = antes === '' || /[,;]$/.test(antes) || /(^|\s)[óÓ]$/.test(antes)
      const fecha = depois === '' || /^[,!?.…;]/.test(depois)
      if (abre && fecha) out.add(m.entityId)
    }
  }
  return out
}
/** "a mulherzinha, sorrindo" → "a mulherzinha": o artigo e até três palavras, parando em pontuação ou preposição. */
function apelido(resto: string): string | undefined {
  const m = /^\s*((?:o|a)\s+[\p{L}-]+(?:\s+[\p{L}-]+){0,2})/iu.exec(resto)
  if (!m) return undefined
  const ws = m[1].split(/\s+/)
  const fim = ws.findIndex((w, k) => k > 0 && (ARTIGO.has(fold(w)) || PREPOSICAO.has(fold(w)) || PRONOME.has(fold(w))))
  const out = (fim < 0 ? ws : ws.slice(0, fim)).join(' ')
  return out.split(/\s+/).length > 1 ? out.replace(/^[OA]\b/, (x) => x.toLowerCase()) : undefined
}

interface Item {
  i: number
  speakerId?: string
  como?: Como
  pensa?: boolean
  /** A regra 5 mandou parar: sem rosto, e a conversa não muda isso. */
  parado?: boolean
  /** A fala diz que continua a mesma pessoa. */
  segue?: boolean
  naoE: Set<string>
}

/** Um trecho de falas seguidas, partido nas falas paradas (grupo, sem ficha, "ninguém"), que ficam de fora. */
function partir(t: Item[]): Item[][] {
  const out: Item[][] = [[]]
  for (const x of t) {
    if (x.parado) out.push([])
    else out[out.length - 1].push(x)
  }
  return out.filter((p) => p.length)
}

/** Quem fala em cada parágrafo. A lista tem o mesmo tamanho da entrada. */
export function quemFala(paras: Paragrafo[], o: Opcoes): Fala[] {
  const out: Fala[] = paras.map((p) => ({ fala: p.tipo === 'p' && (eFala(p.text) || !!p.fala) }))
  const persons = (ids: Iterable<string>) => [...new Set(ids)].filter((id) => o.pessoas.has(id))
  const presentes = persons(o.presentes ?? [])

  // As conversas: falas seguidas. Separador e título quebram; narração entre falas quebra a vez, mas não a dupla.
  let conversa: { itens: Item[][]; abertura: string[] } | null = null
  const conversas: { itens: Item[][]; abertura: string[] }[] = []
  let trecho: Item[] = []
  const fechaTrecho = () => {
    if (trecho.length && conversa) conversa.itens.push(trecho)
    trecho = []
  }
  const fechaConversa = () => {
    fechaTrecho()
    if (conversa?.itens.length) conversas.push(conversa)
    conversa = null
  }

  paras.forEach((p, i) => {
    if (p.tipo !== 'p') return fechaConversa()
    if (!out[i].fala) {
      const quem = persons(sujeitos(p.text, o).map((m) => m.entityId))
      const abre = abreCom(p.text, o)
      if (conversa) {
        fechaTrecho()
        // Narração que põe um terceiro como sujeito quebra a conversa.
        const vozes = new Set(conversa.itens.flat().map((x) => x.speakerId).filter(Boolean))
        if (abre && vozes.size >= 2 && !vozes.has(abre)) fechaConversa()
      }
      // A abertura é a narração logo antes da primeira fala.
      if (!conversa) conversa = { itens: [], abertura: quem }
      else if (!conversa.itens.length) conversa.abertura = quem
      return
    }
    if (!conversa) conversa = { itens: [], abertura: [] }
    const item: Item = { i, naoE: new Set() }
    const { falas, incisos, antes } = pedacos(p.text)
    const r = incisos.length ? lerInciso(incisos[0], o) : null
    if (r && typeof r === 'object' && 'sujeito' in r) out[i].sujeito = r.sujeito
    if (p.fala) {
      if (p.fala === 'ninguem') item.parado = true
      else if (o.pessoas.has(p.fala)) Object.assign(item, { speakerId: p.fala, como: 'marca' })
      else item.parado = true
    } else {
      if (r === 'segue') item.segue = true
      else if (r && r !== 'pronome') {
        if ('para' in r) item.parado = true
        else Object.assign(item, r)
      }
      if (!item.speakerId && !item.parado && r !== 'segue') {
        // Anúncio no mesmo parágrafo ("Lia disse: “Vem.”") ou no anterior.
        const prev = paras[i - 1]
        const anuncio = (antes && lerAnuncio(antes, o)) || (prev?.tipo === 'p' && !out[i - 1].fala && lerAnuncio(prev.text, o)) || null
        if (anuncio) Object.assign(item, { speakerId: anuncio, como: 'anuncio' })
      }
      for (const id of chamados(falas, o)) if (id !== item.speakerId) item.naoE.add(id)
    }
    trecho.push(item)
  })
  fechaConversa()

  for (const c of conversas) {
    const todos = c.itens.flat()
    const vozes = persons(todos.map((x) => x.speakerId!).filter(Boolean))
    // A dupla que vem de fora das falas: os presentes da cena, ou a narração que abre a conversa, com exatamente dois.
    // A abertura só vale para o primeiro trecho: mais adiante, outras pessoas podem ter entrado.
    const deFora = (dentro: string[], primeiro = true): [string, string] | undefined => {
      for (const grupo of primeiro ? [presentes, c.abertura] : [presentes]) if (grupo.length === 2 && dentro.every((v) => grupo.includes(v))) return [grupo[0], grupo[1]]
      return undefined
    }
    // Para mostrar no palco: duas vozes certas na conversa, ou a dupla de fora.
    const dupla: [string, string] | undefined = vozes.length === 2 ? [vozes[0], vozes[1]] : vozes.length < 2 ? deFora(vozes) : undefined
    // Para dar rosto pela alternância, a dupla tem de valer no próprio trecho de falas seguidas: as duas vozes
    // com nome ali, ou a dupla de fora. Uma voz de outro trecho não basta (uma terceira pessoa que fala com
    // "ele" engana). Uma fala de grupo ("bradaram todos") quebra a vez.
    const trechos = c.itens.flatMap((x) => partir(x))
    for (const t of trechos) {
      const aqui = persons(t.map((x) => x.speakerId!).filter(Boolean))
      const par = aqui.length === 2 ? ([aqui[0], aqui[1]] as [string, string]) : aqui.length < 2 ? deFora(aqui, t === trechos[0]) : undefined
      if (!par) continue
      const [a, b] = par
      const outra = (x: string) => (x === a ? b : a)
      // Vocativo: quem é chamado não fala; na dupla, fala o outro.
      for (const x of t) {
        if (x.speakerId) continue
        const chamado = [...x.naoE].find((id) => id === a || id === b)
        if (chamado) Object.assign(x, { speakerId: outra(chamado), como: 'vocativo' })
      }
      // Conversa a dois: as vozes se alternam ("— continuou" mantém a mesma).
      const passo = (k: number) => (t[k].segue ? 0 : 1) // de k-1 para k
      const conhecidos = t.map((x, k) => (x.speakerId ? k : -1)).filter((k) => k >= 0)
      const de = (k: number, alvo: number) => {
        let quem = t[k].speakerId!
        if (alvo > k) for (let j = k + 1; j <= alvo; j++) quem = passo(j) ? outra(quem) : quem
        else for (let j = k; j > alvo; j--) quem = passo(j) ? outra(quem) : quem
        return quem
      }
      t.forEach((x, k) => {
        if (x.speakerId) return
        const antes = conhecidos.filter((j) => j < k).at(-1)
        const depois = conhecidos.find((j) => j > k)
        const p1 = antes !== undefined ? de(antes, k) : undefined
        const p2 = depois !== undefined ? de(depois, k) : undefined
        const palpite = p1 && p2 ? (p1 === p2 ? p1 : undefined) : (p1 ?? p2)
        if (palpite && !x.naoE.has(palpite)) Object.assign(x, { speakerId: palpite, como: 'conversa' })
      })
    }
    // A mesma pessoa continua ("— continuou"), quando a fala de antes tem rosto.
    for (const t of c.itens) t.forEach((x, k) => {
      if (!x.speakerId && x.segue && k > 0 && t[k - 1].speakerId) Object.assign(x, { speakerId: t[k - 1].speakerId, como: t[k - 1].como === 'conversa' ? 'conversa' : 'inciso' })
    })
    for (const x of todos) {
      const f = out[x.i]
      if (x.speakerId && !x.parado) Object.assign(f, { speakerId: x.speakerId, como: x.como, ...(x.pensa ? { pensa: true } : {}) })
      else if (dupla && !x.parado) f.dupla = dupla
    }
  }

  // Regra 8: o parágrafo de antes começa com o personagem. Fora até a medição mostrar que acerta.
  if (o.antes) {
    out.forEach((f, i) => {
      if (!f.fala || f.speakerId || i === 0) return
      const prev = paras[i - 1]
      if (prev.tipo !== 'p' || out[i - 1].fala) return
      const quem = abreCom(prev.text, o)
      if (quem) Object.assign(f, { speakerId: quem, como: 'antes' as const, dupla: undefined })
    })
  }
  return out
}

/** Um trecho da novela: o que aparece na caixa a cada toque. `par` é o parágrafo de onde veio. */
export type Trecho =
  | { tipo: 'narra'; par: number; text: string; titulo?: boolean }
  | { tipo: 'fala'; par: number; text: string; speakerId?: string; como?: Como; pensa?: boolean; dupla?: [string, string]; sujeito?: string; marca?: string }
  | { tipo: 'imagem'; par: number; src: string; alt: string }
  | { tipo: 'pausa'; par: number }

/** Até cerca de 320 letras por trecho, cortando só no fim das frases. */
const TAMANHO = 320
export function cortar(text: string, max = TAMANHO): string[] {
  const t = text.trim()
  if (t.length <= max) return t ? [t] : []
  const frases = t.split(FIM_DE_FRASE)
  const out: string[] = []
  let atual = ''
  for (const f of frases) {
    if (atual && atual.length + f.length + 1 > max) {
      out.push(atual)
      atual = f
    } else atual = atual ? `${atual} ${f}` : f
  }
  if (atual) out.push(atual)
  return out
}

/** Os trechos de uma cena, na ordem, com quem fala em cada fala. */
export function trechosDaCena(doc: SceneDoc | null | undefined, o: Opcoes): Trecho[] {
  const paras = paragrafosDe(doc)
  const falas = quemFala(paras, o)
  const out: Trecho[] = []
  paras.forEach((p, par) => {
    if (p.tipo === 'separador') return out.push({ tipo: 'pausa', par })
    if (p.bloco === 'imagem') return p.src ? out.push({ tipo: 'imagem', par, src: p.src, alt: p.alt ?? '' }) : undefined
    const f = falas[par]
    for (const text of cortar(p.text)) {
      if (f.fala) out.push({ tipo: 'fala', par, text, speakerId: f.speakerId, como: f.como, pensa: f.pensa, dupla: f.dupla, sujeito: f.sujeito, marca: p.fala })
      else out.push({ tipo: 'narra', par, text, titulo: p.bloco === 'titulo' || undefined })
    }
  })
  return out
}

// A marca do autor no texto: o atributo `fala` do parágrafo (o editor o conhece em `editor/falaAttr.ts`).
type NoDoc = { type?: string; attrs?: Record<string, unknown>; content?: NoDoc[] }

/** Tira o `fala: null` que o editor põe em todo parágrafo: o texto guardado fica como antes. */
export function semFalaVazia(doc: SceneDoc): SceneDoc {
  const limpa = (n: NoDoc): NoDoc => {
    let out = n
    if (n.attrs && 'fala' in n.attrs && n.attrs.fala == null) {
      const { fala: _, ...resto } = n.attrs
      out = { ...n, attrs: Object.keys(resto).length ? resto : undefined }
      if (!out.attrs) delete out.attrs
    }
    return out.content ? { ...out, content: out.content.map(limpa) } : out
  }
  return limpa(doc as NoDoc) as SceneDoc
}

/** O texto da cena com a marca de quem fala no parágrafo `par` (do alto da cena); `null` tira a marca. */
export function marcarFala(doc: SceneDoc, par: number, fala: string | null): SceneDoc {
  const d = doc as NoDoc
  const content = (d.content ?? []).map((n, i) => {
    if (i !== par || n.type !== 'paragraph') return n
    const { fala: _, ...resto } = n.attrs ?? {}
    const attrs = fala ? { ...resto, fala } : resto
    const out: NoDoc = { ...n, attrs }
    if (!Object.keys(attrs).length) delete out.attrs
    return out
  })
  return { ...d, content } as SceneDoc
}

/** Quanto tempo o automático espera num trecho: uns 15 caracteres por segundo, entre 2,5 e 18 segundos. */
export function tempoDeLer(texto: string): number {
  return Math.min(18000, Math.max(2500, 1000 + texto.trim().length * 55))
}
