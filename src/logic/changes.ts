import type { CollectionKey, HistoryEntry, Universe } from '../model/schema'
import { KIND_NAME, TRACKED, recordLabel } from './history'
import { VIA_NO } from './device'

/**
 * "O que mudou": o histórico que o app já guarda, contado de um jeito que se lê (quem, onde, o quê) e comparado
 * (palavras que entraram e saíram, campo a campo). Sem tela aqui: só regras.
 */

type Item = { id: string } & Record<string, unknown>
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

export interface DiffPart {
  type: 'igual' | 'entrou' | 'saiu'
  text: string
}

/** Palavras e espaços, para comparar palavra por palavra e juntar de volta sem perder nada. */
const tokens = (s: string) => s.match(/\s+|[^\s]+/g) ?? []

/** O limite de células da comparação (cada texto pode ter uns 2 mil pedaços); acima disso, só o trecho do meio muda. */
const CELLS = 4_000_000

/**
 * Compara dois textos palavra por palavra: o que ficou, o que entrou e o que saiu. Mais ou menos espaço (ou linha em
 * branco) entre as mesmas palavras não conta como mudança: o editor também arruma isso sozinho.
 */
export function wordDiff(before: string, after: string): DiffPart[] {
  const a = tokens(before)
  const b = tokens(after)
  // Para comparar, qualquer espaço vale o mesmo; o que se mostra do que ficou é o do texto novo.
  const key = (t: string) => (/^\s/.test(t) ? ' ' : t)
  const ka = a.map(key)
  const kb = b.map(key)
  let start = 0
  while (start < a.length && start < b.length && ka[start] === kb[start]) start++
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && ka[endA - 1] === kb[endB - 1]) {
    endA--
    endB--
  }
  const out: DiffPart[] = []
  const push = (type: DiffPart['type'], text: string) => {
    if (!text) return
    const last = out[out.length - 1]
    if (last && last.type === type) last.text += text
    else out.push({ type, text })
  }
  push('igual', b.slice(0, start).join(''))
  const midA = a.slice(start, endA)
  const midB = b.slice(start, endB)
  const keyA = ka.slice(start, endA)
  const keyB = kb.slice(start, endB)
  if (midA.length * midB.length > CELLS) {
    push('saiu', midA.join(''))
    push('entrou', midB.join(''))
  } else {
    // Maior subsequência comum, por programação dinâmica (de trás para a frente, para ler de frente para trás).
    const w = midB.length + 1
    const t = new Uint16Array((midA.length + 1) * w)
    for (let i = midA.length - 1; i >= 0; i--)
      for (let j = midB.length - 1; j >= 0; j--) t[i * w + j] = keyA[i] === keyB[j] ? t[(i + 1) * w + j + 1]! + 1 : Math.max(t[(i + 1) * w + j]!, t[i * w + j + 1]!)
    let i = 0
    let j = 0
    while (i < midA.length && j < midB.length) {
      if (keyA[i] === keyB[j]) {
        push('igual', midB[j]!)
        i++
        j++
      } else if (t[(i + 1) * w + j]! >= t[i * w + j + 1]!) push('saiu', midA[i++]!)
      else push('entrou', midB[j++]!)
    }
    while (i < midA.length) push('saiu', midA[i++]!)
    while (j < midB.length) push('entrou', midB[j++]!)
  }
  push('igual', b.slice(endB).join(''))
  return out
}

/**
 * Só o que mudou, com um pouco do texto em volta (como no GitHub): os trechos iguais e longos viram "…", ficando
 * as primeiras e as últimas palavras ao lado de uma mudança. Sem nenhuma mudança, devolve tudo.
 */
export function collapseDiff(parts: DiffPart[], context = 12): DiffPart[] {
  if (!parts.some((p) => p.type !== 'igual')) return parts
  return parts.map((p, i) => {
    if (p.type !== 'igual') return p
    const toks = tokens(p.text)
    const at = toks.flatMap((t, k) => (/^\s/.test(t) ? [] : [k]))
    const hasPrev = i > 0
    const hasNext = i < parts.length - 1
    // Pouco a esconder: não vale trocar por "…".
    if (at.length <= (hasPrev ? context : 0) + (hasNext ? context : 0) + 6) return p
    const head = hasPrev ? toks.slice(0, at[context - 1]! + 1).join('') : ''
    const tail = hasNext ? toks.slice(at[at.length - context]!).join('') : ''
    return { type: 'igual', text: `${head ? `${head} ` : ''}…${tail ? ` ${tail}` : ''}` }
  })
}

/** Quantas palavras entraram e saíram (para dizer "+12 −3 palavras"). */
export function diffCount(parts: DiffPart[]): { entrou: number; saiu: number } {
  const words = (s: string) => s.match(/[^\s]+/g)?.length ?? 0
  return {
    entrou: parts.filter((p) => p.type === 'entrou').reduce((n, p) => n + words(p.text), 0),
    saiu: parts.filter((p) => p.type === 'saiu').reduce((n, p) => n + words(p.text), 0),
  }
}

/** Como se chama cada campo na tela (os que não estão aqui entram em "outros detalhes"). */
const FIELD_NAMES: Record<string, string> = {
  title: 'Título',
  name: 'Nome',
  summary: 'Resumo',
  synopsis: 'Resumo da cena',
  description: 'Descrição',
  notes: 'Notas',
  tags: 'Etiquetas',
  aliases: 'Outros nomes',
  canon: 'Situação no mundo',
  status: 'Estado',
  startYear: 'Começa em',
  endYear: 'Termina em',
  want: 'O que quer',
  obstacle: 'O que atrapalha',
  outcome: 'Como termina',
  fields: 'Campos',
}
/** O que nunca é mostrado como "campo": datas de mexida, o texto (tem o próprio comparador) e o que é guardado à parte. */
const HIDDEN = new Set(['id', 'createdAt', 'updatedAt', 'doneAt', 'order', 'doc', 'text', 'versions', 'comments', 'blocks', 'image'])

export interface FieldChange {
  name: string
  before: string
  after: string
  /** Em textos longos, as palavras que entraram e saíram (no lugar de "antes → depois"). */
  diff?: DiffPart[]
}

/** O valor de um campo como texto curto: listas viram "a, b", campos viram "Chave: valor". */
function show(v: unknown): string {
  if (v === null || v === undefined || v === '') return '(vazio)'
  if (typeof v === 'boolean') return v ? 'sim' : 'não'
  if (typeof v === 'string' || typeof v === 'number') return String(v)
  if (Array.isArray(v)) {
    const parts = v.map((x) => (x && typeof x === 'object' ? ((x as { key?: string; value?: unknown }).key !== undefined ? `${(x as { key: string }).key}: ${String((x as { value?: unknown }).value ?? '')}` : '…') : String(x)))
    return parts.length ? parts.join(', ') : '(vazio)'
  }
  return '(mudou)'
}

/** Campo a campo, o que mudou entre o antes e o depois (o texto da cena fica de fora: tem o próprio comparador). */
export function fieldChanges(before: Item, after: Item): { changes: FieldChange[]; others: number } {
  const changes: FieldChange[] = []
  let others = 0
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (HIDDEN.has(key) || same(before[key], after[key])) continue
    const name = FIELD_NAMES[key]
    if (!name) {
      others++
      continue
    }
    const [b, a] = [before[key], after[key]]
    const long = typeof b === 'string' && typeof a === 'string' && (a.length > 60 || b.length > 60 || /\n/.test(a + b))
    changes.push({ name, before: show(b), after: show(a), ...(long ? { diff: wordDiff(b, a) } : {}) })
  }
  return { changes, others }
}

/**
 * Como o item ficou depois desta entrada do histórico: o "antes" da próxima mudança (mais nova) no mesmo item,
 * se ela guardou; senão, o item como está agora. `null` quando o item já não existe.
 */
export function afterOf(u: Universe, index: number): Item | null {
  const h = u.history[index]
  if (!h) return null
  for (let j = index - 1; j >= 0; j--) {
    const n = u.history[j]!
    if (n.recordId === h.recordId && n.before) return n.before as Item
  }
  const now = (u[h.kind as CollectionKey] as unknown as Item[] | undefined)?.find((x) => x.id === h.recordId)
  return now ?? null
}

/** Que entradas do histórico entraram de fora (as que o outro lado trouxe ao juntar). */
export function newEntries(before: Universe, after: Universe): HistoryEntry[] {
  const had = new Set(before.history.map((h) => h.id))
  return after.history.filter((h) => !had.has(h.id))
}

/** Uma frase curta sobre o que chegou: "Do seu celular: 3 itens mudaram" ou "Bia mudou 2 itens". `me` é o nome curto de quem usa. */
export function arrivalNotice(entries: HistoryEntry[], me: string | null, fallbackWho: string): string {
  const records = new Set(entries.map((h) => h.recordId))
  const n = records.size
  const what = n === 1 ? `${KIND_NAME[entries[0]!.kind] ?? 'o item'} “${entries[0]!.label}”` : `${n} itens`
  const by = entries[0]!.by
  const mine = by === null || by === me
  if (mine) {
    const via = entries[0]!.via
    return `${via ? `Do seu ${via}` : 'De outro aparelho seu'}: ${what} ${n === 1 ? 'mudou' : 'mudaram'}.`
  }
  return `${by || fallbackWho} mudou ${what}.`
}

/** "Você" ou o nome de quem mudou (o aparelho vai à parte, em `viaNote`). */
export function whoLine(h: HistoryEntry, me: string | null): string {
  return h.by === null || h.by === me ? 'Você' : h.by
}

/** "no celular", "no computador"… (vazio nas mudanças antigas, que não guardaram o aparelho). */
export function viaNote(h: HistoryEntry): string {
  return h.via ? VIA_NO[h.via] : ''
}

/** A etiqueta de um item como está agora (para a linha, se o nome mudou depois). */
export function currentLabel(u: Universe, kind: string, id: string, fallback: string): string {
  const now = (u[kind as CollectionKey] as unknown as Item[] | undefined)?.find((x) => x.id === id)
  return now && TRACKED.includes(kind as CollectionKey) ? recordLabel(kind, now) : fallback
}
