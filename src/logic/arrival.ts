/*
 * Abrir um universo (plano 11): o Início é a chegada. Na primeira abertura do dia, ou depois de algumas horas fora, o
 * universo abre nele; no resto do tempo, abre onde a pessoa estava. Aqui fica só a conta: quando é uma chegada, que
 * jeito o Início tem (escrita, mundo ou mesa) e as frases do alto. Nada adivinha: só diz o que está marcado.
 */

/** Horas fora a partir das quais é uma chegada, mesmo no mesmo dia (D9). */
export const AWAY_HOURS = 4

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`

/**
 * É uma chegada quando a pessoa já esteve aqui (sem registro, o universo é novo neste aparelho) e: é outro dia, ou
 * faz `awayHours` horas ou mais. Registro estranho = não é.
 */
export function shouldArrive(lastSeenIso: string | null, now = new Date(), awayHours = AWAY_HOURS): boolean {
  if (!lastSeenIso) return false
  const seen = new Date(lastSeenIso)
  if (Number.isNaN(seen.getTime()) || seen.getTime() > now.getTime()) return false
  if (dayKey(seen) !== dayKey(now)) return true
  return now.getTime() - seen.getTime() >= awayHours * 3_600_000
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const weekday = (d: Date) => new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(d).replace(/-feira$/, '')

/** "Sexta à tarde": o dia e a hora, curtos. */
export function dayPart(d = new Date()): string {
  const h = d.getHours()
  return `${capitalize(weekday(d))} ${h >= 5 && h < 12 ? 'de manhã' : h >= 12 && h < 18 ? 'à tarde' : 'à noite'}`
}

/** O jeito do Início: quem escreve vê a cena; quem cria mundos, a última ficha; numa campanha, a mesa. */
export type EntryKind = 'escrita' | 'mundo' | 'mesa' | 'primeira'

export function entryKind(o: { mesaFirst: boolean; hasText: boolean; hasFichas: boolean; perfil?: string | null }): EntryKind {
  if (o.mesaFirst) return 'mesa'
  if (o.perfil === 'mundo' && o.hasFichas) return 'mundo'
  return o.hasText ? 'escrita' : 'primeira'
}

export function entryTitle(kind: EntryKind, returning: boolean): string {
  if (kind === 'mesa') return 'Bom te ver, mestre.'
  return returning ? 'Bom te ver de volta.' : 'Bom te ver.'
}

const listOf = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : (names[0] ?? ''))

/** "Da última vez, em “O Mágico de Oz”, com Dorothy e Totó." Sem livro nem gente marcada, nada. */
export function lastTimeLine(book: string | null, people: string[]): string {
  const parts = [book && `em “${book}”`, people.length > 0 && `com ${listOf(people.slice(0, 3))}`].filter(Boolean)
  return parts.length ? `Da última vez, ${parts.join(', ')}.` : ''
}

/** "A sessão 2 é sábado, daqui a 2 dias." Sem data para a frente, só diz qual é a próxima. `date` é AAAA-MM-DD. */
export function nextSessionLine(number: number, date: string, now = new Date()): string {
  const plain = `A próxima é a sessão ${number}.`
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return plain
  const day = new Date(`${date}T12:00:00`)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const days = Math.round((day.getTime() - today.getTime()) / 86_400_000)
  if (Number.isNaN(days) || days < 0) return plain
  if (days === 0) return `A sessão ${number} é hoje.`
  if (days === 1) return `A sessão ${number} é amanhã.`
  if (days < 7) return `A sessão ${number} é ${weekday(day)}, daqui a ${days} dias.`
  return `A sessão ${number} é em ${new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(day)}.`
}

/** O fim da cena, para lembrar onde parou: as últimas frases, até `size` letras (sem cortar no meio de uma frase se der). */
export function tailOf(text: string, size = 170): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= size) return clean
  const tail = clean.slice(-size)
  const start = tail.search(/[.!?…]\s+\S/)
  return start >= 0 && start < size - 40 ? tail.slice(start + 1).trim() : `…${tail.trim()}`
}
