/*
 * O combinado de escrever (pesquisa, P4): "Depois do café, escrever 10 minutos". Um plano ligado a um momento do dia
 * funciona melhor que só querer (Gollwitzer e Sheeran, 2006). É opcional, fica no aparelho e nunca cobra o dia perdido.
 * O navegador não avisa com o app fechado: quem toca na hora é a agenda do celular, com um evento que se repete.
 */

export interface WritePlan {
  /** O momento, como a pessoa escreve: "Depois do café". */
  cue: string
  minutes: number
  /** Dias da semana (0 = domingo … 6 = sábado), em ordem. */
  days: number[]
  /** A hora do aviso na agenda ("07:30"). Sem valor: sem aviso, só o Início lembra. */
  time?: string
}

export const PLAN_CUES = ['Depois do café', 'Depois do almoço', 'No caminho de casa', 'Antes de dormir'] as const
export const PLAN_MINUTES = [5, 10, 15, 25] as const
export const CUE_MAX = 60
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/** Lê o que estava guardado; o que não serve (de outra versão) vira "sem combinado". */
export function cleanPlan(v: unknown): WritePlan | undefined {
  if (!v || typeof v !== 'object') return undefined
  const p = v as Partial<Record<keyof WritePlan, unknown>>
  const cue = typeof p.cue === 'string' ? p.cue.replace(/\s+/g, ' ').trim().slice(0, CUE_MAX) : ''
  const days = Array.isArray(p.days) ? EVERY_DAY.filter((d) => (p.days as unknown[]).includes(d)) : []
  if (!cue || !days.length) return undefined
  const minutes = PLAN_MINUTES.find((m) => m === p.minutes) ?? 10
  return { cue, minutes, days, ...(typeof p.time === 'string' && TIME.test(p.time) ? { time: p.time } : {}) }
}

/** "Depois do café, escrever 10 minutos". */
export const planText = (p: Pick<WritePlan, 'cue' | 'minutes'>) => `${p.cue.replace(/[\s,.;:]+$/, '')}, escrever ${p.minutes} minutos`

const SHORT_DAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** "todo dia", "de segunda a sexta" ou "seg, qua e sex". */
export function planDays(days: number[]): string {
  if (days.length === 7) return 'todo dia'
  if (days.join() === '1,2,3,4,5') return 'de segunda a sexta'
  if (days.join() === '0,6') return 'no fim de semana'
  const names = days.map((d) => SHORT_DAYS[d])
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`
}

/** Hoje é dia do combinado e ainda não se escreveu nada. */
export const planIsDue = (p: WritePlan | undefined, wordsToday: number, now = new Date()): p is WritePlan => !!p && wordsToday === 0 && p.days.includes(now.getDay())

// ---------- a agenda ----------

const two = (n: number) => String(n).padStart(2, '0')
/** Hora sem fuso: a agenda toca às 7h30 de onde a pessoa estiver. */
const local = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`
const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, '')
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/** A próxima vez que o combinado acontece (hoje, se a hora ainda não passou). */
export function nextStart(p: WritePlan & { time: string }, now = new Date()): Date {
  const [h, m] = p.time.split(':').map(Number)
  for (let i = 0; i <= 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m)
    if (d > now && p.days.includes(d.getDay())) return d
  }
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, h, m)
}

const rule = (p: WritePlan) => `RRULE:FREQ=WEEKLY;BYDAY=${p.days.map((d) => BYDAY[d]).join(',')}`
const eventTitle = (p: WritePlan) => `Escrever ${p.minutes} minutos`
const escapeIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/[;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n')

/** Linha de até 75 bytes, como o formato pede: o resto continua na linha de baixo, com um espaço. */
function fold(line: string): string {
  const size = new TextEncoder()
  const out: string[] = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const n = size.encode(ch).length
    if (bytes + n > 74) {
      out.push(cur)
      cur = ' '
      bytes = 1
    }
    cur += ch
    bytes += n
  }
  return [...out, cur].join('\r\n')
}

/** O arquivo da agenda (iPhone, Android, Outlook): um evento que se repete, com aviso na hora. */
export function planIcs(p: WritePlan & { time: string }, appUrl: string, now = new Date()): string {
  const start = nextStart(p, now)
  const end = new Date(start.getTime() + p.minutes * 60_000)
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Papirus//Combinado de escrever//PT-BR',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      // Sempre o mesmo: um combinado mudado troca o evento antigo, nas agendas que respeitam isso.
      'UID:combinado-de-escrever@papirus',
      `SEQUENCE:${Math.floor(now.getTime() / 60_000)}`,
      `DTSTAMP:${utc(now)}`,
      `DTSTART:${local(start)}`,
      `DTEND:${local(end)}`,
      rule(p),
      `SUMMARY:${escapeIcs(eventTitle(p))}`,
      `DESCRIPTION:${escapeIcs(`${planText(p)}.\n${appUrl}`)}`,
      `URL:${appUrl}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcs(eventTitle(p))}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  )
}

/** O mesmo evento na Google Agenda. Só vão a hora, os dias e "Escrever 10 minutos": nada do que a pessoa escreveu. */
export function planGoogleUrl(p: WritePlan & { time: string }, appUrl: string, now = new Date()): string {
  const start = nextStart(p, now)
  const end = new Date(start.getTime() + p.minutes * 60_000)
  const q = new URLSearchParams({ action: 'TEMPLATE', text: eventTitle(p), dates: `${local(start)}/${local(end)}`, details: appUrl, recur: rule(p) })
  return `https://calendar.google.com/calendar/render?${q}`
}
