import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js'
import type { CodexSnapshot } from './snapshot'

/** Servidor do Codex ao vivo: um projeto Supabase com o script `supabase/codex.sql`. */
export interface ServerConfig {
  url: string
  anonKey: string
}

/** Endereço público padrão do Papirus (GitHub Pages do repositório). */
export const DEFAULT_PUBLIC_URL: string = import.meta.env.VITE_PAPIRUS_PUBLIC_URL || 'https://allanpobre.github.io/papirus/'

/** Servidor configurado na publicação do Papirus, se houver. O mestre pode trocar em Ajustes. */
export const BUILD_SERVER: ServerConfig | null =
  import.meta.env.VITE_PAPIRUS_SUPABASE_URL && import.meta.env.VITE_PAPIRUS_SUPABASE_KEY
    ? { url: import.meta.env.VITE_PAPIRUS_SUPABASE_URL, anonKey: import.meta.env.VITE_PAPIRUS_SUPABASE_KEY }
    : null

export const isConfigured = (c: ServerConfig | null | undefined): c is ServerConfig => Boolean(c?.url.trim() && c.anonKey.trim())

const clients = new Map<string, Promise<SupabaseClient>>()

/** Cliente sem conta (Codex dos jogadores, link de leitura). */
export function anonClient(cfg: ServerConfig): Promise<SupabaseClient> {
  const k = `${cfg.url}|${cfg.anonKey}`
  let c = clients.get(k)
  if (!c) {
    c = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(cfg.url.trim().replace(/\/+$/, ''), cfg.anonKey.trim(), { auth: { persistSession: false, autoRefreshToken: false } }),
    )
    clients.set(k, c)
  }
  return c
}

export class ServerError extends Error {}

const explain = (message: string): string => {
  if (/codex_(put|get|delete)/.test(message) && /(not find|does not exist|schema cache)/i.test(message)) return 'O servidor ainda não tem as funções do Papirus. Rode o script supabase/codex.sql no SQL Editor do Supabase.'
  if (/chave errada/.test(message)) return 'Este link foi criado com outra chave. Pare de compartilhar e comece de novo.'
  if (/Invalid API key|JWT/i.test(message)) return 'A chave pública (anon key) não confere com este projeto.'
  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) return 'Sem conexão com o servidor. Confira o endereço e a internet.'
  return message
}

async function rpc<T>(cfg: ServerConfig, fn: string, args: Record<string, unknown>, limitMs?: number): Promise<T> {
  const sb = await anonClient(cfg)
  const call = sb.rpc(fn, args)
  const { data, error } = await (limitMs ? call.abortSignal(AbortSignal.timeout(limitMs)) : call)
  if (error) throw new ServerError(explain(error.message))
  return data as T
}

export async function publishCodex(cfg: ServerConfig, id: string, key: string, snapshot: CodexSnapshot): Promise<string> {
  const stamp = await rpc<string>(cfg, 'codex_put', { codex_id: id, codex_key: key, codex_data: snapshot }, 45_000)
  // Avisa quem está com o Codex aberto. Se o aviso falhar, os jogadores ainda recebem pela checagem periódica.
  void ping(cfg, id).catch(() => undefined)
  return stamp
}

export async function fetchCodex(cfg: ServerConfig, id: string): Promise<{ data: CodexSnapshot; updatedAt: string } | null> {
  const rows = await rpc<{ data: CodexSnapshot; updated_at: string }[]>(cfg, 'codex_get', { codex_id: id })
  const row = rows?.[0]
  return row ? { data: row.data, updatedAt: row.updated_at } : null
}

export async function deleteCodex(cfg: ServerConfig, id: string, key: string): Promise<void> {
  await rpc(cfg, 'codex_delete', { codex_id: id, codex_key: key })
  void ping(cfg, id).catch(() => undefined)
}

/** Testa o servidor: lê um Codex que não existe. Dá erro se o script não foi rodado. */
export async function testServer(cfg: ServerConfig): Promise<void> {
  await fetchCodex(cfg, '00000000-0000-0000-0000-000000000000')
}

/**
 * O canal ao vivo de uma mesa (um por Codex): o aviso de que o mestre publicou, as rolagens
 * feitas no celular dos jogadores e o que o mestre conferiu. Não guarda nada: quem está com
 * o Codex aberto recebe na hora, e só. Um canal por aparelho, dividido entre quem usa.
 */
interface Table {
  key: string
  /** `channel` troca quando a conexão cai e se refaz (ver `reconnectTable`). */
  ready: Promise<{ sb: SupabaseClient; channel: RealtimeChannel } | null>
  subscribed: Promise<boolean>
  handlers: Set<(event: string, payload: unknown) => void>
  /** `live`: o canal está entregando; `dropped`: já esteve e caiu (o celular dormiu, a rede foi embora). */
  statuses: Set<(live: boolean, dropped: boolean) => void>
  live: boolean
  /** Já esteve ao vivo alguma vez (para saber a diferença entre "ainda não conectou" e "caiu"). */
  wasLive: boolean
  refs: number
  closing?: ReturnType<typeof setTimeout>
}

const tables = new Map<string, Table>()
/** Canais saindo: um canal novo no mesmo tópico espera o antigo sair de vez (o cliente devolveria o velho). */
const leaving = new Map<string, Promise<unknown>>()
const TABLE_EVENTS = ['atualizado', 'rolagem', 'conferida', 'presenca', 'saiu', 'quem', 'aviso', 'vez', 'passo', 'ficha', 'voz'] as const

/** Põe o canal da mesa no cliente: os eventos vão aos `handlers` e o estado vai aos `statuses`. */
function attachChannel(t: Table, sb: SupabaseClient, id: string, settle: (ok: boolean) => void): RealtimeChannel {
  const channel = sb.channel(`papirus-codex-${id}`)
  for (const event of TABLE_EVENTS) channel.on('broadcast', { event }, (msg) => t.handlers.forEach((h) => h(event, msg.payload)))
  channel.subscribe((status) => {
    t.live = status === 'SUBSCRIBED'
    if (t.live) {
      t.wasLive = true
      settle(true)
    } else if (status !== 'CLOSED') settle(false)
    t.statuses.forEach((s) => s(t.live, !t.live && t.wasLive))
  })
  return channel
}

function openTable(cfg: ServerConfig, id: string): Table {
  const key = `${cfg.url}|${cfg.anonKey}|${id}`
  const found = tables.get(key)
  if (found) {
    clearTimeout(found.closing)
    found.refs++
    return found
  }
  let settle: (ok: boolean) => void = () => {}
  const t: Table = {
    key,
    subscribed: new Promise<boolean>((r) => (settle = r)),
    ready: Promise.resolve(null),
    handlers: new Set(),
    statuses: new Set(),
    live: false,
    wasLive: false,
    refs: 1,
  }
  t.ready = (leaving.get(key) ?? Promise.resolve()).then(() => anonClient(cfg)).then(
    (sb) => ({ sb, channel: attachChannel(t, sb, id, settle) }),
    () => {
      settle(false)
      return null
    },
  )
  tables.set(key, t)
  return t
}

/**
 * O celular acordou (ou a rede voltou) e o canal não está entregando: refaz o canal do zero, sem esperar a
 * volta automática (que demora segundos). Sem efeito se já está ao vivo.
 */
async function reconnectTable(t: Table, id: string) {
  const r = await t.ready
  if (!r || t.live) return
  const old = r.channel
  t.statuses.forEach((s) => s(false, true))
  try {
    await r.sb.removeChannel(old)
  } catch {
    // O canal velho já estava morto: segue.
  }
  r.channel = attachChannel(t, r.sb, id, () => {})
}

function releaseTable(t: Table) {
  if (--t.refs > 0) return
  // Sai um pouco depois: quem sai e volta logo (uma tela que remonta, um aviso rápido) usa o mesmo canal.
  t.closing = setTimeout(() => {
    if (t.refs > 0) return
    tables.delete(t.key)
    const gone = t.ready.then((r) => r && r.sb.removeChannel(r.channel)).catch(() => undefined)
    leaving.set(t.key, gone)
    void gone.then(() => leaving.get(t.key) === gone && leaving.delete(t.key))
  }, 1500)
}

async function sendOn(t: Table, event: (typeof TABLE_EVENTS)[number], payload: object) {
  // Espera entrar no canal (até 4 s); sem isso, o envio vai pela API e pode não chegar.
  await Promise.race([t.subscribed, new Promise((r) => setTimeout(r, 4000))])
  const r = await t.ready
  if (r) await r.channel.send({ type: 'broadcast', event, payload })
}

/** Rolagem feita no celular de um jogador: vai para o mestre e para os outros celulares. */
export interface TableRoll {
  id: string
  who: string
  /** "Espada longa", "Percepção", "d20". */
  name: string
  kind: 'atributo' | 'pericia' | 'ataque' | 'dano' | 'livre' | 'iniciativa'
  expression: string
  /** O que saiu em cada dado, na ordem da expressão: o mestre refaz a conta com eles. */
  faces: number[]
  physical: boolean
  /** Sistemas "abaixo de": o valor a não passar. */
  target?: number
  critFrom?: number
  /** Em quem (um combatente da iniciativa, pelo nome que o Codex mostra). */
  aim?: { id: string; name: string }
  /** A resposta a um teste que o mestre pediu. */
  request?: string
  total: number
  verdict: string | null
  tone: 'neutro' | 'sucesso' | 'falha' | 'critico' | 'desastre'
  at: string
}

/** O mestre conferiu uma rolagem contra a Defesa do alvo (que os jogadores não veem). */
export interface TableCheck {
  id: string
  verdict: string
  tone: TableRoll['tone']
}

const TONES = ['neutro', 'sucesso', 'falha', 'critico', 'desastre']
const KINDS = ['atributo', 'pericia', 'ataque', 'dano', 'livre', 'iniciativa']
const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null)
const int = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 100_000 ? v : undefined)

/** Confere o que chegou pelo canal: vem de qualquer um com o link, então só passa o que tem a forma certa. */
export function readTableRoll(p: unknown): TableRoll | null {
  if (!p || typeof p !== 'object') return null
  const r = p as Record<string, unknown>
  const id = text(r.id, 64)
  const who = text(r.who, 60)
  const name = text(r.name, 80)
  const expression = text(r.expression, 60)
  const faces = Array.isArray(r.faces) && r.faces.length <= 60 && r.faces.every((f) => int(f) !== undefined) ? (r.faces as number[]) : null
  const total = int(r.total)
  if (!id || !who || !name || !expression || !/^[\dd+\-khl%]+$/i.test(expression) || !faces || total === undefined) return null
  const aim = r.aim && typeof r.aim === 'object' ? (r.aim as Record<string, unknown>) : null
  const aimId = aim && text(aim.id, 64)
  const aimName = aim && text(aim.name, 80)
  return {
    id,
    who,
    name,
    kind: KINDS.includes(r.kind as string) ? (r.kind as TableRoll['kind']) : 'livre',
    expression,
    faces,
    physical: r.physical === true,
    ...(int(r.target) !== undefined ? { target: int(r.target) } : {}),
    ...(int(r.critFrom) !== undefined ? { critFrom: int(r.critFrom) } : {}),
    ...(aimId && aimName ? { aim: { id: aimId, name: aimName } } : {}),
    ...(text(r.request, 64) ? { request: text(r.request, 64)! } : {}),
    total,
    verdict: text(r.verdict, 60),
    tone: TONES.includes(r.tone as string) ? (r.tone as TableRoll['tone']) : 'neutro',
    at: text(r.at, 40) ?? new Date().toISOString(),
  }
}

function readTableCheck(p: unknown): TableCheck | null {
  if (!p || typeof p !== 'object') return null
  const r = p as Record<string, unknown>
  const id = text(r.id, 64)
  const verdict = text(r.verdict, 60)
  if (!id || !verdict) return null
  return { id, verdict, tone: TONES.includes(r.tone as string) ? (r.tone as TableRoll['tone']) : 'neutro' }
}

/** O jogador terminou a vez pelo celular (e, na pipoca, para quem passa). */
export interface TableTurn {
  id: string
  /** O personagem de quem terminou. */
  who: string
  /** Na pipoca: o combatente que vem depois. */
  to?: string
}

export function readTableTurn(p: unknown): TableTurn | null {
  if (!p || typeof p !== 'object') return null
  const r = p as Record<string, unknown>
  const id = text(r.id, 64)
  const who = text(r.who, 60)
  if (!id || !who) return null
  const to = text(r.to, 64)
  return { id, who, ...(to ? { to } : {}) }
}

/** Um jogador andou com a peça dele no tabuleiro. O Papirus do mestre confere se é a vez dele e se dá para chegar. */
export interface TableStep {
  id: string
  who: string
  x: number
  y: number
}

export function readTableStep(p: unknown): TableStep | null {
  if (!p || typeof p !== 'object') return null
  const r = p as Record<string, unknown>
  const id = text(r.id, 64)
  const who = text(r.who, 60)
  const x = int(r.x)
  const y = int(r.y)
  return id && who && x !== undefined && y !== undefined ? { id, who, x, y } : null
}

/** Quem está com a mesa aberta agora: o mestre ou um jogador (com o personagem, se já escolheu). */
export interface TablePresence {
  /** Um por aparelho aberto (some quando ele fecha ou para de avisar). */
  id: string
  role: 'mestre' | 'jogador'
  who: string | null
}

function readPresence(p: unknown): TablePresence | null {
  if (!p || typeof p !== 'object') return null
  const r = p as Record<string, unknown>
  const id = text(r.id, 64)
  if (!id || (r.role !== 'mestre' && r.role !== 'jogador')) return null
  return { id, role: r.role, who: text(r.who, 60) }
}

/** Um aviso do mestre para a mesa ("Um inimigo aparece!"), na hora. */
export interface TableNotice {
  id: string
  at: string
  text: string
  tone: 'aviso' | 'perigo' | 'misterio'
}

export function readNotice(p: unknown): TableNotice | null {
  if (!p || typeof p !== 'object') return null
  const r = p as Record<string, unknown>
  const id = text(r.id, 64)
  const body = text(r.text, 160)
  const at = text(r.at, 40)
  if (!id || !body || !at) return null
  return { id, at, text: body, tone: r.tone === 'perigo' || r.tone === 'misterio' ? r.tone : 'aviso' }
}

/** O personagem que um jogador criou pelo convite: o mestre recebe e vira ficha de jogador no grupo. */
export interface TableSheet {
  id: string
  /** O nome do personagem. */
  name: string
  /** Quem joga. */
  player: string
  /** Os campos do sistema que o jogador preencheu ("Classe", "Raça"…). */
  fields: [string, string][]
  /** Os atributos, pelo id do sistema. */
  attrs: [string, number][]
}

/** Confere a ficha que chegou pelo canal: vem de qualquer um com o link, então só passa o que tem a forma certa. */
export function readTableSheet(p: unknown): TableSheet | null {
  if (!p || typeof p !== 'object') return null
  const r = p as Record<string, unknown>
  const id = text(r.id, 64)
  const name = text(r.name, 60)
  if (!id || !name) return null
  const pairs = (v: unknown, max: number): unknown[][] | null => (Array.isArray(v) && v.length <= max && v.every((x) => Array.isArray(x) && x.length === 2) ? (v as unknown[][]) : null)
  const fields = pairs(r.fields ?? [], 16)
  const attrs = pairs(r.attrs ?? [], 24)
  if (!fields || !attrs) return null
  const cleanFields: [string, string][] = []
  for (const [k, v] of fields) {
    const key = text(k, 40)
    if (!key || typeof v !== 'string' || v.length > 120) return null
    if (v.trim()) cleanFields.push([key, v.trim()])
  }
  const cleanAttrs: [string, number][] = []
  for (const [k, v] of attrs) {
    const key = text(k, 64)
    const n = int(v)
    if (!key || n === undefined) return null
    cleanAttrs.push([key, n])
  }
  return { id, name, player: text(r.player, 60) ?? '', fields: cleanFields, attrs: cleanAttrs }
}

/** Estrelas e desejos: do que o jogador gostou na sessão e o que quer ver na próxima. */
export interface TableVoice {
  id: string
  /** A sessão que terminou (o id: o número pode mudar depois). */
  session: string
  who: string
  star: string
  wish: string
}

export function readTableVoice(p: unknown): TableVoice | null {
  if (!p || typeof p !== 'object') return null
  const r = p as Record<string, unknown>
  const id = text(r.id, 64)
  const session = text(r.session, 64)
  const star = text(r.star, 160) ?? ''
  const wish = text(r.wish, 160) ?? ''
  if (!id || !session || (!star && !wish)) return null
  return { id, session, who: text(r.who, 60) ?? '', star, wish }
}

/** Entra no canal da mesa. Devolve como enviar e como sair. */
export function joinTable(
  cfg: ServerConfig,
  id: string,
  on: {
    update?: () => void
    roll?: (r: TableRoll) => void
    check?: (c: TableCheck) => void
    /** `dropped`: o canal já esteve ao vivo e caiu (aparece como "Reconectando…"). */
    status?: (live: boolean, dropped: boolean) => void
    /** Alguém está (ou continua) na mesa. */
    presence?: (p: TablePresence) => void
    /** Alguém fechou a mesa. */
    left?: (id: string) => void
    /** Alguém chegou e quer saber quem já está: cada um responde com a própria presença. */
    ask?: () => void
    /** O mestre anunciou algo para a mesa. */
    notice?: (n: TableNotice) => void
    /** Um jogador terminou a vez pelo celular. */
    turn?: (t: TableTurn) => void
    /** Um jogador andou com a peça dele. */
    step?: (s: TableStep) => void
    /** Um jogador criou o próprio personagem pelo convite. */
    sheet?: (s: TableSheet) => void
    /** Um jogador mandou a estrela e o desejo da sessão. */
    voice?: (v: TableVoice) => void
  } = {},
) {
  const t = openTable(cfg, id)
  const handler = (event: string, payload: unknown) => {
    if (event === 'presenca') {
      const p = readPresence(payload)
      if (p) on.presence?.(p)
    } else if (event === 'saiu') {
      const gone = payload && typeof payload === 'object' ? text((payload as Record<string, unknown>).id, 64) : null
      if (gone) on.left?.(gone)
    } else if (event === 'quem') on.ask?.()
    else if (event === 'aviso') {
      const n = readNotice(payload)
      if (n) on.notice?.(n)
    }
    else if (event === 'vez') {
      const v = readTableTurn(payload)
      if (v) on.turn?.(v)
    }
    else if (event === 'passo') {
      const p = readTableStep(payload)
      if (p) on.step?.(p)
    }
    else if (event === 'ficha') {
      const f = readTableSheet(payload)
      if (f) on.sheet?.(f)
    }
    else if (event === 'voz') {
      const v = readTableVoice(payload)
      if (v) on.voice?.(v)
    }
    else if (event === 'atualizado') on.update?.()
    else if (event === 'rolagem') {
      const r = readTableRoll(payload)
      if (r) on.roll?.(r)
    } else if (event === 'conferida') {
      const c = readTableCheck(payload)
      if (c) on.check?.(c)
    }
  }
  t.handlers.add(handler)
  if (on.status) {
    t.statuses.add(on.status)
    on.status(t.live, !t.live && t.wasLive)
  }
  let left = false
  return {
    sendRoll: (r: TableRoll) => sendOn(t, 'rolagem', r),
    sendCheck: (c: TableCheck) => sendOn(t, 'conferida', c),
    ping: () => sendOn(t, 'atualizado', {}),
    /** Acordou ou a rede voltou: refaz o canal se ele não estiver entregando. */
    reconnect: () => reconnectTable(t, id),
    sendPresence: (p: TablePresence) => sendOn(t, 'presenca', p),
    sendLeft: (presenceId: string) => sendOn(t, 'saiu', { id: presenceId }),
    ask: () => sendOn(t, 'quem', {}),
    sendNotice: (n: TableNotice) => sendOn(t, 'aviso', n),
    sendTurn: (v: TableTurn) => sendOn(t, 'vez', v),
    sendStep: (s: TableStep) => sendOn(t, 'passo', s),
    sendSheet: (s: TableSheet) => sendOn(t, 'ficha', s),
    sendVoice: (v: TableVoice) => sendOn(t, 'voz', v),
    leave: () => {
      if (left) return
      left = true
      t.handlers.delete(handler)
      if (on.status) t.statuses.delete(on.status)
      releaseTable(t)
    },
  }
}

async function ping(cfg: ServerConfig, id: string) {
  const t = joinTable(cfg, id)
  try {
    await t.ping()
  } finally {
    t.leave()
  }
}

/** Chave secreta nova (só fica com o mestre). */
export function newShareKey(): string {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

const toB64Url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromB64Url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))

/** Link dos jogadores. Só leva o servidor quando ele não é o da publicação. */
export function playerLink(publicUrl: string, cfg: ServerConfig, id: string): string {
  // /mesa/ é uma página de entrada: mostra uma prévia da mesa no chat e leva ao app com o mesmo código (os links antigos, em /app/, continuam valendo).
  const base = new URL(publicUrl || DEFAULT_PUBLIC_URL)
  const url = new URL(base.pathname.replace(/\/app\/?$/, '/').replace(/\/?$/, '/') + 'mesa/', base)
  url.searchParams.set('mesa', id)
  const same = BUILD_SERVER && BUILD_SERVER.url === cfg.url && BUILD_SERVER.anonKey === cfg.anonKey
  if (!same) url.searchParams.set('srv', toB64Url(JSON.stringify([cfg.url.trim(), cfg.anonKey.trim()])))
  return url.toString()
}

/** Lê o link dos jogadores, se a página foi aberta por um. */
export function readPlayerLink(search: string): { id: string; server: ServerConfig | null } | null {
  const params = new URLSearchParams(search)
  const id = params.get('mesa')
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null
  const srv = params.get('srv')
  if (srv) {
    try {
      const [url, anonKey] = JSON.parse(fromB64Url(srv)) as [string, string]
      if (typeof url === 'string' && typeof anonKey === 'string') return { id, server: { url, anonKey } }
    } catch {
      return { id, server: null }
    }
  }
  return { id, server: BUILD_SERVER }
}

/** A TV: a janela aberta pelo próprio Papirus do mestre (`group`), o link da mesa aberto em outro aparelho (`mesa`), ou os dois. */
export interface TvLink {
  group: string | null
  /** Qual janela do Papirus a abriu. */
  from: string | null
  mesa: { id: string; server: ServerConfig | null } | null
}

/** O mesmo link dos jogadores, só que para a TV. */
export function tvLink(link: string): string {
  const url = new URL(link)
  url.searchParams.set('tv', '1')
  return url.toString()
}

/** O endereço da janela da TV neste computador: o retrato vem direto do Papirus aberto; do link da mesa, só os dados de quem joga. */
export function tvWindowUrl(here: string, groupId: string, from: string, link?: string): string {
  const url = new URL(here)
  url.search = link ? new URL(link).search : ''
  url.hash = ''
  url.searchParams.set('tv', groupId)
  url.searchParams.set('de', from)
  return url.toString()
}

export function readTvLink(search: string): TvLink | null {
  const params = new URLSearchParams(search)
  const tv = params.get('tv')
  if (!tv || tv.length > 80) return null
  const mesa = readPlayerLink(search)
  const group = tv === '1' ? null : tv
  return group || mesa ? { group, from: params.get('de'), mesa } : null
}
