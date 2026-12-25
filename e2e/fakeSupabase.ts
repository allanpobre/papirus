import type { BrowserContext, Route } from '@playwright/test'

/**
 * Um Supabase de mentira, compartilhado entre vários navegadores (contextos), com as
 * regras de supabase/contas.sql e supabase/compartilhar.sql: cada um vê o que é seu,
 * quem pode editar altera o universo do dono, quem só vê lê a cópia de leitura.
 * Também supabase/social.sql: perfis, amizades e a estante (privado/amigos/público),
 * supabase/treinos.sql: cada um vê e apaga só os próprios treinos,
 * e supabase/idade.sql: quem respondeu ter menos de 16 some para os outros.
 */
export const SERVER = 'https://papirus-teste.supabase.co'

type Row = Record<string, unknown>
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
const jwt = (sub: string) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.assinatura`
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }

export const PEOPLE = {
  ana: { id: '11111111-1111-4111-8111-111111111111', email: 'ana@exemplo.com' },
  bia: { id: '22222222-2222-4222-8222-222222222222', email: 'bia@exemplo.com' },
  caio: { id: '33333333-3333-4333-8333-333333333333', email: 'caio@exemplo.com' },
}
export const PASSWORD = 'segredo123'

/** `semIdade`: ninguém respondeu ainda se pode entrar na Comunidade (nos outros testes, todo mundo já respondeu que sim). */
export function createFakeSupabase({ semIdade = false } = {}) {
  const respondeu: Record<string, unknown> = semIdade ? {} : { comunidade: 'pode' }
  const tables: Record<string, Row[]> = { papirus_universes: [], papirus_shares: [], papirus_members: [], papirus_profiles: [], papirus_friendships: [], papirus_shelf: [], papirus_shelf_reactions: [], papirus_shelf_comments: [], papirus_challenges: [], papirus_challenge_members: [], papirus_challenge_days: [], papirus_feedback: [], papirus_shelf_text: [], papirus_chapter_reactions: [], papirus_activity: [], papirus_treinos: [], papirus_follows: [], papirus_blocks: [], papirus_reading: [], papirus_reports: [], papirus_open_worlds: [], papirus_au_requests: [] }
  const images = new Map<string, { owner: string; body: Buffer; type: string; at: string }>()
  const QUOTA = 100 * 1024 * 1024
  const usage = (owner: string) => [...images.values()].filter((v) => v.owner === owner).reduce((n, v) => n + v.body.length, 0)
  const friends = (a: unknown, b: unknown) =>
    tables.papirus_friendships.some((f) => f.status === 'aceita' && ((f.requester === a && f.addressee === b) || (f.requester === b && f.addressee === a)))
  // Comunidade (supabase/comunidade.sql): bloqueio nos dois sentidos e quem segue quem.
  const blocked = (a: unknown, b: unknown) => tables.papirus_blocks.some((x) => (x.blocker === a && x.blocked === b) || (x.blocker === b && x.blocked === a))
  const follows = (a: unknown, b: unknown) => tables.papirus_follows.some((x) => x.follower === a && x.followee === b)
  /** Respondeu ter menos de 16 (supabase/idade.sql): os outros não veem nada da pessoa. */
  const menor = (u: unknown) => String(accounts.find((a) => a.id === u)?.meta.comunidade ?? '').startsWith('nao:')
  /** Tabelas que quem não tem conta também lê (o que é público). */
  const PUBLIC_READ = new Set(['papirus_profiles', 'papirus_shelf', 'papirus_shelf_reactions', 'papirus_shelf_comments', 'papirus_shelf_text', 'papirus_chapter_reactions'])
  /** Coluna do dono de cada linha (quem pode escrever). */
  const OWNER: Record<string, string> = { papirus_universes: 'user_id', papirus_profiles: 'user_id', papirus_friendships: 'requester', papirus_shelf: 'owner', papirus_shelf_reactions: 'user_id', papirus_shelf_comments: 'author', papirus_challenges: 'owner', papirus_challenge_members: 'user_id', papirus_challenge_days: 'user_id', papirus_shelf_text: 'owner', papirus_chapter_reactions: 'user_id', papirus_activity: 'actor', papirus_treinos: 'user_id', papirus_follows: 'follower', papirus_blocks: 'blocker', papirus_reading: 'user_id', papirus_reports: 'reporter', papirus_open_worlds: 'owner', papirus_au_requests: 'requester' }
  // Contas: as de sempre e as criadas no teste (com o que foi preenchido ao criar).
  const accounts: { id: string; email: string; password: string; meta: Record<string, unknown> }[] = Object.values(PEOPLE).map((p) => ({ ...p, password: PASSWORD, meta: { ...respondeu } }))
  const mail: { kind: 'magiclink' | 'recovery' | 'signup'; email: string; redirectTo: string; /** Os números que vêm no e-mail (vale uma vez). */ code: string; used?: boolean }[] = []
  const newCode = () => String(100000 + Math.floor(Math.random() * 900000))
  /** O link que chegaria no e-mail (como o Supabase devolve: as chaves no #). */
  const linkFor = (m: (typeof mail)[number]) => {
    const a = accounts.find((x) => x.email === m.email)!
    const s = session(a)
    return `${m.redirectTo}#access_token=${s.access_token}&expires_at=${s.expires_at}&expires_in=3600&refresh_token=r&token_type=bearer&type=${m.kind}`
  }
  const session = (a: (typeof accounts)[number]) => {
    const user = { id: a.id, email: a.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: a.meta, created_at: new Date().toISOString() }
    return { access_token: jwt(a.id), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user }
  }
  const userOf = (route: Route) => {
    const auth = route.request().headers()['authorization'] ?? ''
    try {
      const sub = JSON.parse(Buffer.from(auth.replace('Bearer ', '').split('.')[1] ?? '', 'base64url').toString()).sub as string
      const a = accounts.find((p) => p.id === sub)
      return a ? { id: a.id, email: a.email } : null
    } catch {
      return null
    }
  }
  const roleOf = (me: { email: string } | null, owner: unknown, universe: unknown) =>
    (me && (tables.papirus_members.find((m) => m.owner_id === owner && m.universe_id === universe && m.email === me.email)?.role as string)) || null

  /** O RLS: o que cada pessoa enxerga em cada tabela. */
  const bookVisible = (me: { id: string } | null, owner: unknown, bookId: unknown) => {
    const b = tables.papirus_shelf.find((x) => x.owner === owner && x.id === bookId)
    return !!b && (b.owner === me?.id || !menor(b.owner)) && (b.owner === me?.id || b.visibility === 'publico' || (!!me && b.visibility === 'amigos' && friends(b.owner, me.id)))
  }
  const inChallenge = (c: unknown, u: unknown) => tables.papirus_challenge_members.some((m) => m.challenge_id === c && m.user_id === u)
  const challengeVisible = (me: { id: string } | null, id: unknown) => {
    const c = tables.papirus_challenges.find((x) => x.id === id)
    return !!c && !!me && (c.owner === me.id || friends(c.owner, me.id) || inChallenge(c.id, me.id))
  }
  const visible = (table: string, me: (typeof PEOPLE)['ana'] | null, r: Row, write = false) => {
    if (!write) {
      const quem = { papirus_profiles: r.user_id, papirus_shelf: r.owner, papirus_shelf_comments: r.author, papirus_activity: r.actor, papirus_open_worlds: r.owner, papirus_au_requests: r.requester, papirus_challenge_members: r.user_id, papirus_challenge_days: r.user_id, papirus_shelf_reactions: r.user_id, papirus_chapter_reactions: r.user_id, papirus_feedback: r.via === 'estante' ? r.author_id : undefined }[table]
      if (quem !== undefined && quem !== me?.id && menor(quem)) return false
      if (table === 'papirus_challenges' && menor(r.owner) && r.owner !== me?.id && !inChallenge(r.id, me?.id)) return false
    }
    if (table === 'papirus_challenges') return write ? r.owner === me?.id : challengeVisible(me, r.id)
    if (table === 'papirus_challenge_members') return write ? r.user_id === me?.id : challengeVisible(me, r.challenge_id)
    if (table === 'papirus_challenge_days') return write ? r.user_id === me?.id : !!me && inChallenge(r.challenge_id, me.id)
    if (table === 'papirus_shelf_text') return write ? r.owner === me?.id : bookVisible(me, r.owner, r.book_id)
    if (table === 'papirus_chapter_reactions') return write ? r.user_id === me?.id : bookVisible(me, r.owner, r.book_id)
    if (table === 'papirus_activity')
      return (
        !!me &&
        (r.actor === me.id ||
          (!write && friends(r.actor, me.id)) ||
          (!write && r.kind === 'capitulos' && follows(me.id, r.actor) && tables.papirus_shelf.some((b) => b.owner === r.actor && b.id === r.book_id && b.visibility === 'publico')))
      )
    if (table === 'papirus_follows') return !!me && (r.follower === me.id || r.followee === me.id)
    if (table === 'papirus_blocks') return !!me && r.blocker === me.id
    if (table === 'papirus_reading') return !!me && r.user_id === me.id
    if (table === 'papirus_reports') return !!me && r.reporter === me.id
    if (table === 'papirus_open_worlds') return !!me && (write ? r.owner === me.id : !blocked(r.owner, me.id))
    if (table === 'papirus_au_requests') return !!me && (r.owner === me.id || r.requester === me.id)
    if (table === 'papirus_shelf_reactions' || table === 'papirus_shelf_comments') {
      if (write) return table === 'papirus_shelf_reactions' ? r.user_id === me?.id : r.author === me?.id || r.owner === me?.id
      return bookVisible(me, r.owner, r.book_id)
    }
    if (table === 'papirus_shelf') return write ? r.owner === me?.id : r.owner === me?.id || r.visibility === 'publico' || (!!me && r.visibility === 'amigos' && friends(r.owner, me.id))
    if (table === 'papirus_profiles')
      return write ? r.user_id === me?.id : !!me || tables.papirus_shelf.some((x) => x.owner === r.user_id && x.visibility === 'publico')
    if (!me) return false
    if (table === 'papirus_friendships') return r.requester === me.id || r.addressee === me.id
    if (table === 'papirus_universes') return r.user_id === me.id || roleOf(me, r.user_id, r.id) === 'editar'
    if (table === 'papirus_treinos') return r.user_id === me.id
    if (table === 'papirus_shares') return r.owner_id === me.id || (!write && roleOf(me, r.owner_id, r.universe_id) !== null)
    return r.owner_id === me.id || r.email === me.email
  }

  const matches = (params: URLSearchParams, r: Row) => {
    for (const [k, v] of params) {
      if (['select', 'on_conflict', 'columns', 'order', 'limit'].includes(k)) continue
      if (k === 'or') {
        // or=(a.eq.1,b.eq.2)
        const any = v
          .slice(1, -1)
          .split(',')
          .some((cond) => {
            const [col, op, ...rest] = cond.split('.')
            return op === 'eq' && String(r[col]) === rest.join('.')
          })
        if (!any) return false
        continue
      }
      if (v.startsWith('eq.')) {
        const want = v.slice(3)
        const have = r[k]
        if (k === 'updated_at' ? Date.parse(String(have)) !== Date.parse(want) : String(have) !== want) return false
      } else if (v.startsWith('neq.')) {
        if (String(r[k]) === v.slice(4)) return false
      } else if (v.startsWith('gte.')) {
        if (!(String(r[k]) >= v.slice(4))) return false
      } else if (v.startsWith('in.(')) {
        if (!v.slice(4, -1).split(',').includes(String(r[k]))) return false
      }
    }
    return true
  }
  const pick = (r: Row, select: string | null) => (!select || select === '*' ? r : Object.fromEntries(select.split(',').map((c) => [c, r[c]])))

  let offline = false
  let confirmarEmail = false
  /** Quem entra pelo botão do Google (o servidor só tem o Google ligado se houver alguém aqui). */
  let google: { email: string; name: string } | null = null
  let semApagarConta = false
  let semComunidade = false

  async function attach(context: BrowserContext) {
    if (!semIdade) await context.addInitScript(() => localStorage.setItem('papirus:comunidade-idade', 'pode'))
    // Storage: a pasta pública de imagens (supabase/imagens.sql), com o limite por conta.
    await context.route(`${SERVER}/storage/v1/**`, async (route) => {
      const req = route.request()
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
      const url = new URL(req.url())
      const me = userOf(route)
      const path = url.pathname.replace('/storage/v1/', '')
      const pub = path.match(/^object\/public\/papirus-imagens\/([0-9a-f]{32})$/)
      if (pub && req.method() === 'GET') {
        const img = images.get(pub[1])
        return img ? route.fulfill({ status: 200, headers: { ...cors, 'content-type': img.type }, body: img.body }) : route.fulfill({ status: 400, headers: cors, json: { statusCode: '404', error: 'not_found', message: 'Object not found' } })
      }
      if (!me) return route.fulfill({ status: 400, headers: cors, json: { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' } })
      const up = path.match(/^object\/papirus-imagens\/(.+)$/)
      if (up && req.method() === 'POST') {
        const id = up[1]
        if (!/^[0-9a-f]{32}$/.test(id) || usage(me.id) >= QUOTA) return route.fulfill({ status: 400, headers: cors, json: { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' } })
        if (images.has(id)) return route.fulfill({ status: 400, headers: cors, json: { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' } })
        let body = req.postDataBuffer() ?? Buffer.alloc(0)
        let type = req.headers()['content-type'] ?? 'image/webp'
        // Envio de Blob vem como formulário (multipart), como no Supabase de verdade: fica só o arquivo.
        const boundary = /multipart\/form-data;\s*boundary=(.+)$/.exec(type)?.[1]
        if (boundary) {
          const file = body
            .toString('latin1')
            .split(`--${boundary}`)
            .find((part) => /filename=/.test(part))
          const head = file ? file.indexOf('\r\n\r\n') : -1
          if (file && head >= 0) {
            type = /Content-Type:\s*([^\r\n]+)/i.exec(file.slice(0, head))?.[1] ?? 'image/webp'
            body = Buffer.from(file.slice(head + 4).replace(/\r\n$/, ''), 'latin1')
          }
        }
        images.set(id, { owner: me.id, body, type, at: new Date().toISOString() })
        return route.fulfill({ headers: cors, json: { Key: `papirus-imagens/${id}`, Id: id } })
      }
      if (path === 'object/list/papirus-imagens' && req.method() === 'POST') {
        const mine = [...images].filter(([, v]) => v.owner === me.id)
        return route.fulfill({ headers: cors, json: mine.map(([id, v]) => ({ name: id, id, created_at: v.at, metadata: { size: v.body.length, mimetype: v.type } })) })
      }
      if (path === 'object/papirus-imagens' && req.method() === 'DELETE') {
        const { prefixes } = req.postDataJSON() as { prefixes: string[] }
        const gone = prefixes.filter((id) => images.get(id)?.owner === me.id)
        for (const id of gone) images.delete(id)
        return route.fulfill({ headers: cors, json: gone.map((name) => ({ name })) })
      }
      return route.fulfill({ status: 400, headers: cors, json: { statusCode: '404', error: 'not_found', message: 'not found' } })
    })

    await context.route(`${SERVER}/auth/v1/**`, async (route) => {
      const url = route.request().url()
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
      // O que o servidor tem ligado (o botão “Continuar com o Google” só aparece com o Google ligado).
      if (url.includes('/settings')) return route.fulfill({ headers: cors, json: { external: { email: true, google: !!google }, disable_signup: false, mailer_autoconfirm: !confirmarEmail } })
      // O Google: o servidor “manda” para o Google e volta para o app com as chaves no # (sem `type`, como no de verdade).
      if (url.includes('/authorize')) {
        const redirectTo = new URL(url).searchParams.get('redirect_to') ?? ''
        if (!google) return route.fulfill({ status: 400, headers: cors, json: { msg: 'Unsupported provider: provider is not enabled' } })
        let a = accounts.find((x) => x.email === google!.email)
        if (!a) {
          a = { id: crypto.randomUUID(), email: google.email, password: '', meta: { ...respondeu, iss: 'https://accounts.google.com', email: google.email, full_name: google.name, name: google.name, avatar_url: 'https://lh3.googleusercontent.com/a/x' } }
          accounts.push(a)
        }
        const s = session(a)
        return route.fulfill({ status: 302, headers: { ...cors, location: `${redirectTo}#access_token=${s.access_token}&expires_at=${s.expires_at}&expires_in=3600&provider_token=g&provider_refresh_token=gr&refresh_token=r&token_type=bearer` } })
      }
      if (url.includes('/signup')) {
        const body = route.request().postDataJSON() as { email: string; password: string; data?: Record<string, unknown> }
        if (accounts.some((a) => a.email === body.email)) return route.fulfill({ status: 422, headers: cors, json: { code: 422, error_code: 'user_already_exists', msg: 'User already registered' } })
        const a = { id: crypto.randomUUID(), email: body.email, password: body.password, meta: { ...respondeu, ...body.data } }
        accounts.push(a)
        // Servidor que pede para confirmar o e-mail: cria a conta, manda o link e não entra ainda.
        if (confirmarEmail) {
          mail.push({ kind: 'signup', email: body.email, redirectTo: new URL(url).searchParams.get('redirect_to') ?? '', code: newCode() })
          return route.fulfill({ headers: cors, json: session(a).user })
        }
        return route.fulfill({ headers: cors, json: session(a) })
      }
      if (url.includes('/token')) {
        const body = route.request().postDataJSON() as { email?: string; password?: string }
        const person = accounts.find((p) => p.email === body.email)
        if (!person || body.password !== person.password) return route.fulfill({ status: 400, headers: cors, json: { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' } })
        return route.fulfill({ headers: cors, json: session(person) })
      }
      if (url.includes('/logout')) return route.fulfill({ status: 204, headers: cors, body: '' })
      // "Mandar de novo" o e-mail de confirmar a conta.
      if (url.includes('/resend')) {
        const body = route.request().postDataJSON() as { email: string }
        mail.push({ kind: 'signup', email: body.email, redirectTo: new URL(url).searchParams.get('redirect_to') ?? '', code: newCode() })
        return route.fulfill({ headers: cors, json: {} })
      }
      // Os e-mails que o servidor "manda" (entrar sem senha e trocar a senha) ficam em `mail`.
      if (url.includes('/otp') || url.includes('/recover')) {
        const body = route.request().postDataJSON() as { email: string; create_user?: boolean }
        const kind = url.includes('/otp') ? 'magiclink' : 'recovery'
        if (kind === 'magiclink' && body.create_user === false && !accounts.some((a) => a.email === body.email))
          return route.fulfill({ status: 422, headers: cors, json: { code: 422, error_code: 'otp_disabled', msg: 'Signups not allowed for otp' } })
        mail.push({ kind, email: body.email, redirectTo: new URL(url).searchParams.get('redirect_to') ?? '', code: newCode() })
        return route.fulfill({ headers: cors, json: {} })
      }
      // Entrar com o código do e-mail: vale o do último e-mail daquele tipo, uma vez só.
      if (url.includes('/verify')) {
        const body = route.request().postDataJSON() as { email: string; token: string; type: 'email' | 'signup' | 'recovery' }
        const kind = body.type === 'email' ? 'magiclink' : body.type
        const m = [...mail].reverse().find((x) => x.email === body.email && x.kind === kind)
        const a = accounts.find((x) => x.email === body.email)
        if (!m || !a || m.used || m.code !== body.token) return route.fulfill({ status: 403, headers: cors, json: { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' } })
        m.used = true
        return route.fulfill({ headers: cors, json: session(a) })
      }
      if (url.includes('/user') && route.request().method() === 'PUT') {
        const me = userOf(route)
        const a = me && accounts.find((x) => x.id === me.id)
        if (!a) return route.fulfill({ status: 401, headers: cors, json: {} })
        const body = route.request().postDataJSON() as { password?: string; data?: Record<string, unknown> }
        if (body.password) a.password = body.password
        Object.assign(a.meta, body.data)
        return route.fulfill({ headers: cors, json: session(a).user })
      }
      if (url.includes('/user')) {
        const me = userOf(route)
        return me ? route.fulfill({ headers: cors, json: session(accounts.find((a) => a.id === me.id)!).user }) : route.fulfill({ status: 401, headers: cors, json: {} })
      }
      return route.fulfill({ status: 404, headers: cors, json: {} })
    })

    await context.route(`${SERVER}/rest/v1/**`, async (route) => {
      const req = route.request()
      // Sem sinal: a conexão cai (o aparelho está no túnel), e o app mostra "Sem conexão".
      if (offline) return route.abort('connectionfailed')
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
      const url = new URL(req.url())
      const me = userOf(route)
      const path = url.pathname.replace('/rest/v1/', '')

      // Servidor sem o script supabase/comunidade.sql: as tabelas e funções da Comunidade não existem.
      if (semComunidade) {
        const tabela = path.match(/^(papirus_(?:follows|blocks|reading|reports|open_worlds|au_requests))\b/)
        const funcao = path.match(/^rpc\/(papirus_(?:block|blocked|reading_stats|follow_counts))\b/)
        if (tabela) return route.fulfill({ status: 404, headers: cors, json: { code: 'PGRST205', message: `Could not find the table 'public.${tabela[1]}' in the schema cache` } })
        if (funcao) return route.fulfill({ status: 404, headers: cors, json: { code: 'PGRST202', message: `Could not find the function public.${funcao[1]} in the schema cache` } })
      }

      // supabase/apagar-conta.sql: só com o script rodado; com imagem sobrando, não apaga.
      if (path === 'rpc/papirus_can_delete_account' || path === 'rpc/papirus_delete_account') {
        if (semApagarConta) return route.fulfill({ status: 404, headers: cors, json: { code: 'PGRST202', message: `Could not find the function public.${path.slice(4)} in the schema cache` } })
        if (!me) return route.fulfill({ status: 401, headers: cors, json: { message: 'permission denied for function' } })
        if (path === 'rpc/papirus_can_delete_account') return route.fulfill({ headers: cors, json: true })
        if (usage(me.id)) return route.fulfill({ status: 400, headers: cors, json: { message: 'ainda há imagens da conta no servidor' } })
        for (const [t, rows] of Object.entries(tables)) tables[t] = rows.filter((r) => t === 'papirus_reports' || !(JSON.stringify(r).includes(me.id) || r.email === me.email))
        accounts.splice(accounts.findIndex((x) => x.id === me.id), 1)
        return route.fulfill({ status: 204, headers: cors, body: '' })
      }
      if (path === 'rpc/papirus_esconde_menores') return route.fulfill({ headers: cors, json: true })
      if (path === 'rpc/papirus_image_usage') {
        if (!me) return route.fulfill({ status: 401, headers: cors, json: { message: 'permission denied for function papirus_image_usage' } })
        return route.fulfill({ headers: cors, json: usage(me.id) })
      }
      if (path === 'rpc/papirus_placar_treinos') {
        // As regras de supabase/treinos.sql: só o conferido, até 60 pontos por dia, quem cada um deixou ver.
        if (!me) return route.fulfill({ status: 401, headers: cors, json: { message: 'permission denied for function papirus_placar_treinos' } })
        const { escopo, desde } = req.postDataJSON() as { escopo: string; desde: string }
        const days = new Map<string, Map<string, { pts: number; words: number; n: number }>>()
        for (const t of tables.papirus_treinos) {
          if (!t.ranked || String(t.day) < desde) continue
          const u = String(t.user_id)
          const byDay = days.get(u) ?? new Map()
          const d = byDay.get(String(t.day)) ?? { pts: 0, words: 0, n: 0 }
          d.pts = Math.min(60, d.pts + (Number(t.minutes) > 0 ? Number(t.minutes) : Math.floor(Number(t.seconds) / 60)))
          d.words += Number(t.words)
          d.n++
          byDay.set(String(t.day), d)
          days.set(u, byDay)
        }
        const rows = [...days.entries()]
          .map(([u, byDay]) => {
            const p = tables.papirus_profiles.find((x) => x.user_id === u)
            const v = [...byDay.values()]
            return p && { user_id: u, handle: p.handle, name: p.name ?? '', placar: p.placar ?? 'amigos', pontos: v.reduce((a, x) => a + x.pts, 0), dias: v.length, treinos: v.reduce((a, x) => a + x.n, 0), palavras: v.reduce((a, x) => a + x.words, 0) }
          })
          .filter((r): r is NonNullable<typeof r> => !!r)
          .filter((r) => r.user_id === me.id || !menor(r.user_id))
          .filter((r) => r.user_id === me.id || (escopo === 'amigos' && r.placar !== 'ninguem' && friends(r.user_id, me.id)) || (escopo === 'todos' && r.placar === 'todos'))
          .sort((a, b) => b.pontos - a.pontos || b.dias - a.dias)
        const out = rows.map((r) => ({ posicao: 1 + rows.filter((x) => x.pontos > r.pontos || (x.pontos === r.pontos && x.dias > r.dias)).length, user_id: r.user_id, handle: r.handle, name: r.name, pontos: r.pontos, dias: r.dias, treinos: r.treinos, palavras: r.palavras }))
        return route.fulfill({ headers: cors, json: out })
      }
      if (path === 'rpc/papirus_follow_counts') {
        const { u } = req.postDataJSON() as { u: string }
        return route.fulfill({ headers: cors, json: [{ followers: tables.papirus_follows.filter((f) => f.followee === u).length, following: tables.papirus_follows.filter((f) => f.follower === u).length }] })
      }
      if (path === 'rpc/papirus_block') {
        const { u } = req.postDataJSON() as { u: string }
        if (!me || u === me.id) return route.fulfill({ status: 400, headers: cors, json: { message: 'não dá para bloquear' } })
        if (!tables.papirus_blocks.some((x) => x.blocker === me.id && x.blocked === u)) tables.papirus_blocks.push({ blocker: me.id, blocked: u, created_at: new Date().toISOString() })
        const pair = (a: unknown, b: unknown) => (a === me.id && b === u) || (a === u && b === me.id)
        tables.papirus_friendships = tables.papirus_friendships.filter((f) => !pair(f.requester, f.addressee))
        tables.papirus_follows = tables.papirus_follows.filter((f) => !pair(f.follower, f.followee))
        tables.papirus_au_requests = tables.papirus_au_requests.filter((x) => !pair(x.owner, x.requester))
        return route.fulfill({ status: 204, headers: cors, body: '' })
      }
      if (path === 'rpc/papirus_reading_stats') {
        const { b } = req.postDataJSON() as { b: string }
        if (!me) return route.fulfill({ status: 401, headers: cors, json: { message: 'permission denied' } })
        const by = new Map<number, number>()
        for (const r of tables.papirus_reading) if (r.owner === me.id && r.book_id === b && r.user_id !== me.id) by.set(Number(r.furthest), (by.get(Number(r.furthest)) ?? 0) + 1)
        return route.fulfill({ headers: cors, json: [...by.entries()].sort((x, y) => x[0] - y[0]).map(([furthest, readers]) => ({ furthest, readers })) })
      }
      if (path === 'rpc/papirus_link_get') {
        const { token } = req.postDataJSON() as { token: string }
        const s = tables.papirus_shares.find((x) => x.link_token && x.link_token === token)
        // Como no servidor: nada da conta do dono sai pelo link.
        const data = structuredClone(s?.data) as { universe?: { settings?: { au?: unknown }; derivedFrom?: { ownerEmail?: string } | null } } | null | undefined
        if (data?.universe?.settings) delete data.universe.settings.au
        if (data?.universe?.derivedFrom) data.universe.derivedFrom.ownerEmail = ''
        return route.fulfill({ headers: cors, json: s ? [{ universe_id: s.universe_id, name: s.name, owner_email: '', data, updated_at: s.updated_at }] : [] })
      }
      if (path === 'rpc/papirus_feedback_add') {
        const { token, o, u, scene, q, b, n } = req.postDataJSON() as Record<string, string | null>
        const s = token ? tables.papirus_shares.find((x) => x.link_token && x.link_token === token) : tables.papirus_shares.find((x) => x.owner_id === o && x.universe_id === u && roleOf(me, o, u))
        if (!s) return route.fulfill({ status: 400, headers: cors, json: { message: 'sem permissão para comentar' } })
        if (!b?.trim()) return route.fulfill({ status: 400, headers: cors, json: { message: 'comentário vazio' } })
        tables.papirus_feedback.push({ id: crypto.randomUUID(), owner_id: s.owner_id, universe_id: s.universe_id, scene_id: scene, quote: q ?? '', body: b, author_name: n ?? '', resolved: false, created_at: new Date().toISOString() })
        return route.fulfill({ status: 204, headers: cors, body: '' })
      }
      if (path === 'rpc/papirus_feedback_from_shelf') {
        const { o, book, scene, q, b } = req.postDataJSON() as Record<string, string>
        if (!me || !bookVisible(me, o, book) || (o !== me.id && menor(me.id))) return route.fulfill({ status: 400, headers: cors, json: { message: 'sem permissão para comentar' } })
        const p = tables.papirus_profiles.find((x) => x.user_id === me.id)
        tables.papirus_feedback.push({ id: crypto.randomUUID(), owner_id: o, universe_id: book.split(':')[0], scene_id: scene, quote: q ?? '', body: b, author_name: p ? p.name || `@${p.handle}` : '', resolved: false, via: 'estante', author_id: me.id, created_at: new Date().toISOString() })
        return route.fulfill({ status: 204, headers: cors, body: '' })
      }
      if (path === 'rpc/papirus_share_data') {
        const { o, u, d, n } = req.postDataJSON() as { o: string; u: string; d: unknown; n: string }
        if (!me || !(o === me.id || roleOf(me, o, u) === 'editar')) return route.fulfill({ status: 400, headers: cors, json: { message: 'sem permissão' } })
        const s = tables.papirus_shares.find((x) => x.owner_id === o && x.universe_id === u)
        if (s) Object.assign(s, { data: d, name: n, updated_at: new Date().toISOString() })
        return route.fulfill({ status: 204, headers: cors, body: '' })
      }

      const table = tables[path]
      if (table && !me && req.method() === 'GET' && PUBLIC_READ.has(path)) {
        const select = url.searchParams.get('select')
        return route.fulfill({ headers: cors, json: table.filter((r) => visible(path, null, r) && matches(url.searchParams, r)).map((r) => pick(r, select)) })
      }
      if (!table || !me) return route.fulfill({ status: 401, headers: cors, json: { message: 'permission denied' } })
      const select = url.searchParams.get('select')
      const prefer = req.headers()['prefer'] ?? ''
      const single = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object')
      const reply = (rows: Row[], status = 200) => {
        const out = rows.map((r) => pick(r, select))
        if (single) return out.length ? route.fulfill({ status, headers: cors, json: out[0] }) : route.fulfill({ status: 406, headers: cors, json: { code: 'PGRST116', message: 'no rows' } })
        return route.fulfill({ status, headers: cors, json: out })
      }

      if (req.method() === 'GET') return reply(table.filter((r) => visible(path, me, r) && matches(url.searchParams, r)))

      if (req.method() === 'POST') {
        const body = req.postDataJSON() as Row | Row[]
        const keys: Record<string, string[]> = {
          papirus_universes: ['user_id', 'id'],
          papirus_shares: ['owner_id', 'universe_id'],
          papirus_members: ['owner_id', 'universe_id', 'email'],
          papirus_profiles: ['user_id'],
          papirus_friendships: ['requester', 'addressee'],
          papirus_shelf: ['owner', 'id'],
          papirus_shelf_reactions: ['owner', 'book_id', 'user_id'],
          papirus_shelf_comments: ['id'],
          papirus_challenges: ['id'],
          papirus_challenge_members: ['challenge_id', 'user_id'],
          papirus_challenge_days: ['challenge_id', 'user_id', 'day'],
          papirus_shelf_text: ['owner', 'book_id'],
          papirus_chapter_reactions: ['owner', 'book_id', 'scene_id', 'user_id'],
          papirus_activity: ['id'],
          papirus_treinos: ['user_id', 'id'],
          papirus_follows: ['follower', 'followee'],
          papirus_blocks: ['blocker', 'blocked'],
          papirus_reading: ['user_id', 'owner', 'book_id'],
          papirus_reports: ['id'],
          papirus_open_worlds: ['owner', 'universe_id'],
          papirus_au_requests: ['owner', 'universe_id', 'requester'],
        }
        const written: Row[] = []
        for (const raw of Array.isArray(body) ? body : [body]) {
          const r: Row = { ...raw }
          const ownerCol = OWNER[path] ?? 'owner_id'
          r[ownerCol] ??= me.id
          if (path === 'papirus_profiles') {
            if (!/^[a-z0-9_.]{3,24}$/.test(String(r.handle))) return route.fulfill({ status: 400, headers: cors, json: { code: '23514', message: 'violates check constraint "papirus_profiles_handle_check"' } })
            if (table.some((x) => x.handle === r.handle && x.user_id !== r.user_id))
              return route.fulfill({ status: 409, headers: cors, json: { code: '23505', message: 'duplicate key value violates unique constraint "papirus_profiles_handle_key"' } })
            Object.assign(r, { name: r.name ?? '', bio: r.bio ?? '', avatar: r.avatar ?? null, placar: r.placar ?? 'amigos' })
          }
          const deny = () => route.fulfill({ status: 403, headers: cors, json: { message: 'new row violates row-level security policy' } })
          // Quem foi bloqueado não comenta, não reage, não pede amizade, não segue e não pede AU.
          if (['papirus_shelf_reactions', 'papirus_shelf_comments', 'papirus_chapter_reactions'].includes(path) && blocked(r.owner, me.id)) return deny()
          if ((path === 'papirus_friendships' && menor(r.addressee)) || (path === 'papirus_follows' && menor(r.followee)) || (path === 'papirus_au_requests' && menor(r.owner))) return deny()
          if (path === 'papirus_friendships' && blocked(r.addressee, me.id)) return deny()
          if (path === 'papirus_follows' && (blocked(r.followee, me.id) || r.followee === me.id)) return deny()
          if (path === 'papirus_follows') r.created_at ??= new Date().toISOString()
          if (path === 'papirus_reading') {
            if (!bookVisible(me, r.owner, r.book_id)) return deny()
            r.updated_at ??= new Date().toISOString()
          }
          if (path === 'papirus_reports') {
            if (r.target === me.id) return deny()
            Object.assign(r, { id: crypto.randomUUID(), created_at: new Date().toISOString() })
          }
          if (path === 'papirus_au_requests') {
            if (r.owner === me.id || blocked(r.owner, me.id) || !tables.papirus_open_worlds.some((w) => w.owner === r.owner && w.universe_id === r.universe_id)) return deny()
            Object.assign(r, { requester_email: me.email, status: 'pendente', message: r.message ?? '', created_at: new Date().toISOString() })
          }
          if (path === 'papirus_shelf_reactions' || path === 'papirus_shelf_comments') {
            if (!bookVisible(me, r.owner, r.book_id)) return route.fulfill({ status: 403, headers: cors, json: { message: 'new row violates row-level security policy' } })
            if (path === 'papirus_shelf_comments') r.id ??= crypto.randomUUID()
            r.created_at ??= new Date().toISOString()
          }
          if (path === 'papirus_challenges') Object.assign(r, { id: r.id ?? crypto.randomUUID(), created_at: new Date().toISOString() })
          if (path === 'papirus_treinos') {
            // O gatilho que confere cada treino (sem recontar o texto aqui).
            const sec = Number(r.seconds)
            r.ranked = !!r.done && sec >= 60 && Number(r.words) * 60 <= sec * 150 && (Number(r.minutes) === 0 || sec <= Number(r.minutes) * 60 + 5)
          }
          if (path === 'papirus_activity') Object.assign(r, { id: crypto.randomUUID(), created_at: new Date().toISOString(), book_id: r.book_id ?? null, title: r.title ?? '', n: r.n ?? 0 })
          if ((path === 'papirus_shelf_text' || path === 'papirus_chapter_reactions') && !tables.papirus_shelf.some((b) => b.owner === r.owner && b.id === r.book_id))
            return route.fulfill({ status: 409, headers: cors, json: { code: '23503', message: 'violates foreign key constraint' } })
          if (path === 'papirus_chapter_reactions' && !bookVisible(me, r.owner, r.book_id))
            return route.fulfill({ status: 403, headers: cors, json: { message: 'new row violates row-level security policy' } })
          if (path === 'papirus_challenge_members' && !challengeVisible(me, r.challenge_id))
            return route.fulfill({ status: 403, headers: cors, json: { message: 'new row violates row-level security policy' } })
          if (path === 'papirus_challenge_days' && !inChallenge(r.challenge_id, me.id))
            return route.fulfill({ status: 403, headers: cors, json: { message: 'new row violates row-level security policy' } })
          if (path === 'papirus_shelf' && !table.some((x) => x.owner === r.owner && x.id === r.id)) r.created_at ??= new Date().toISOString()
          if (path === 'papirus_friendships') {
            if (r.status !== 'pendente' || r.requester === r.addressee) return route.fulfill({ status: 403, headers: cors, json: { message: 'new row violates row-level security policy' } })
            if (table.some((x) => x.requester === r.addressee && x.addressee === r.requester))
              return route.fulfill({ status: 409, headers: cors, json: { code: '23505', message: 'duplicate key value violates unique constraint "papirus_friendships_pair"' } })
            r.created_at ??= new Date().toISOString()
          }
          if (path === 'papirus_members') r.created_at ??= new Date().toISOString()
          if (path === 'papirus_shares') Object.assign(r, { show_secrets: r.show_secrets ?? false, link_token: r.link_token ?? null, updated_at: new Date().toISOString() })
          if (r[ownerCol] !== me.id) return route.fulfill({ status: 403, headers: cors, json: { message: 'new row violates row-level security policy' } })
          const existing = table.find((x) => keys[path].every((k) => x[k] === r[k]))
          if (existing) {
            if (prefer.includes('ignore-duplicates')) continue
            if (prefer.includes('merge-duplicates')) Object.assign(existing, r)
            else return route.fulfill({ status: 409, headers: cors, json: { code: '23505', message: 'duplicate key value violates unique constraint' } })
            written.push(existing)
          } else {
            table.push(r)
            written.push(r)
          }
        }
        return prefer.includes('return=representation') ? reply(written, 201) : route.fulfill({ status: 201, headers: cors, body: '' })
      }

      if (req.method() === 'PATCH') {
        const changes = req.postDataJSON() as Row
        const hit = table.filter((r) => visible(path, me, r, true) && matches(url.searchParams, r))
        if (path === 'papirus_members') {
          // Só o dono muda papéis.
          for (const r of hit) if (r.owner_id === me.id) Object.assign(r, changes)
        } else if (path === 'papirus_au_requests') {
          // Só o dono do mundo responde.
          for (const r of hit) if (r.owner === me.id) r.status = changes.status
        } else if (path === 'papirus_friendships') {
          // Só quem recebeu aceita, e só o status muda.
          for (const r of hit) if (r.addressee === me.id) r.status = changes.status
        } else for (const r of hit) Object.assign(r, changes)
        return prefer.includes('return=representation') ? reply(hit) : route.fulfill({ status: 204, headers: cors, body: '' })
      }

      if (req.method() === 'DELETE') {
        const hit = table.filter((r) => matches(url.searchParams, r) && (path === 'papirus_universes' ? r.user_id === me.id : visible(path, me, r, true)))
        tables[path] = table.filter((r) => !hit.includes(r))
        if (path === 'papirus_challenges') {
          tables.papirus_challenge_members = tables.papirus_challenge_members.filter((m) => !hit.some((c) => c.id === m.challenge_id))
          tables.papirus_challenge_days = tables.papirus_challenge_days.filter((d) => !hit.some((c) => c.id === d.challenge_id))
        }
        if (path === 'papirus_challenge_members')
          tables.papirus_challenge_days = tables.papirus_challenge_days.filter((d) => !hit.some((m) => m.challenge_id === d.challenge_id && m.user_id === d.user_id))
        if (path === 'papirus_shelf')
          for (const t of ['papirus_shelf_reactions', 'papirus_shelf_comments', 'papirus_shelf_text', 'papirus_chapter_reactions']) tables[t] = tables[t].filter((x) => !hit.some((b) => b.owner === x.owner && b.id === x.book_id))
        if (path === 'papirus_shares') tables.papirus_members = tables.papirus_members.filter((m) => !hit.some((s) => s.owner_id === m.owner_id && s.universe_id === m.universe_id))
        return route.fulfill({ status: 204, headers: cors, body: '' })
      }
      return route.fulfill({ status: 405, headers: cors, body: '' })
    })
  }

  return { accounts, tables, images, attach, mail, linkFor, setOffline: (v: boolean) => (offline = v), setSemComunidade: (v: boolean) => (semComunidade = v), setSemApagarConta: (v: boolean) => (semApagarConta = v), setConfirmarEmail: (v: boolean) => (confirmarEmail = v), setGoogle: (who: { email: string; name: string } | null) => (google = who) }
}
