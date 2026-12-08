import { migrate } from '../model/migrations'
import { CANON_STATES, ENTITY_KINDS, type Canon, type Entity, type StoryRole, type Universe } from '../model/schema'
import { CANON_LABEL, KIND_LABEL } from '../model/labels'
import { draftEntity, draftEvent, draftRelation, insert, patch } from '../model/universe'
import { kindFrom } from './foreignWorld'

/**
 * O mundo em JSON: fichas, ligações e linha do tempo com os nomes no lugar dos ids, para editar fora do app,
 * pedir a uma IA ou levar de um universo para outro. Baixar e trazer de volta não repete nada: o que já existe
 * (pelo nome ou apelido) só ganha o que falta; texto que já está escrito nunca é trocado.
 */
export const WORLD_FORMAT = 'papirus-mundo'

export interface WorldJsonFicha {
  nome: string
  tipo: string
  papel?: string
  resumo?: string
  descricao?: string
  apelidos?: string[]
  etiquetas?: string[]
  campos?: Record<string, string>
  /** O nome da ficha que contém esta (a cidade fica em um reino). */
  ficaEm?: string
  /** Nascimento ou fundação, e morte ou queda (anos do mundo). */
  inicio?: number
  fim?: number
  segredo?: boolean
  /** Quando não é verdade estabelecida: rumor, lenda, disputado, falso ou desconhecido. */
  verdade?: string
}

export interface WorldJsonLigacao {
  de: string
  para: string
  tipo: string
  nota?: string
  desde?: number
  ate?: number
  segredo?: boolean
  verdade?: string
}

export interface WorldJsonEvento {
  titulo: string
  ano: number
  ate?: number
  descricao?: string
  fichas?: string[]
  lugar?: string
  era?: boolean
  importancia?: number
  /** Os títulos dos eventos que causaram este. */
  causas?: string[]
  segredo?: boolean
  verdade?: string
}

export interface WorldJson {
  formato: typeof WORLD_FORMAT
  versao: 1
  mundo: { nome: string; descricao: string }
  fichas: WorldJsonFicha[]
  ligacoes: WorldJsonLigacao[]
  linhaDoTempo: WorldJsonEvento[]
}

type Json = Record<string, unknown>

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ')
    .trim()

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '')
const num = (v: unknown): number | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.round(v)
  // "1199", "-300" ou "1199 d.R." (a wiki escreve o ano com o sufixo do calendário).
  const m = typeof v === 'string' ? /^\s*(-?\d+)/.exec(v) : null
  return m ? Number(m[1]) : null
}
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : str(v) ? [str(v)] : [])
const pick = (o: Json, ...keys: string[]): unknown => {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k]
  return undefined
}
const truthy = (v: unknown) => v === true || (typeof v === 'string' && /^(sim|true|yes|segredo|secreto)$/i.test(v.trim()))

// ---------------------------------------------------------------------------
// Baixar

/** O mundo do universo no formato de trazer de volta (com os segredos marcados: o arquivo é do autor). */
export function exportWorldJson(u: Universe): WorldJson {
  const name = new Map(u.entities.map((e) => [e.id, e.name]))
  const eventTitle = new Map(u.events.map((e) => [e.id, e.title]))
  const secret = (canon: Canon) => (canon === 'secreto' ? { segredo: true } : canon === 'estabelecido' ? {} : { verdade: canon })
  return {
    formato: WORLD_FORMAT,
    versao: 1,
    mundo: { nome: u.name, descricao: u.description },
    fichas: u.entities.map((e) => {
      const campos: Record<string, string> = {}
      for (const f of e.fields) if (f.key.trim() && f.value.trim() && !(f.key in campos)) campos[f.key] = f.value
      return {
        nome: e.name,
        tipo: e.kind,
        ...(e.role ? { papel: e.role } : {}),
        ...(e.summary ? { resumo: e.summary } : {}),
        ...(e.description ? { descricao: e.description } : {}),
        ...(e.aliases.length ? { apelidos: e.aliases } : {}),
        ...(e.tags.length ? { etiquetas: e.tags } : {}),
        ...(Object.keys(campos).length ? { campos } : {}),
        ...(e.parentId && name.get(e.parentId) ? { ficaEm: name.get(e.parentId) } : {}),
        ...(e.startYear !== null ? { inicio: e.startYear } : {}),
        ...(e.endYear !== null ? { fim: e.endYear } : {}),
        ...secret(e.canon),
      }
    }),
    ligacoes: u.relations
      .filter((r) => name.has(r.fromId) && name.has(r.toId))
      .map((r) => ({
        de: name.get(r.fromId)!,
        para: name.get(r.toId)!,
        tipo: r.type,
        ...(r.note ? { nota: r.note } : {}),
        ...(r.scope.kind === 'periodo' && r.scope.fromYear !== null ? { desde: r.scope.fromYear } : {}),
        ...(r.scope.kind === 'periodo' && r.scope.toYear !== null ? { ate: r.scope.toYear } : {}),
        ...secret(r.canon),
      })),
    linhaDoTempo: u.events.map((ev) => ({
      titulo: ev.title,
      ano: ev.year,
      ...(ev.endYear !== null ? { ate: ev.endYear } : {}),
      ...(ev.description ? { descricao: ev.description } : {}),
      ...(ev.entityIds.length ? { fichas: ev.entityIds.map((id) => name.get(id)).filter((x): x is string => Boolean(x)) } : {}),
      ...(ev.placeId && name.get(ev.placeId) ? { lugar: name.get(ev.placeId) } : {}),
      ...(ev.kind === 'era' ? { era: true } : {}),
      ...(ev.importance !== 2 ? { importancia: ev.importance } : {}),
      ...(ev.causes?.length ? { causas: ev.causes.map((id) => eventTitle.get(id)).filter((x): x is string => Boolean(x)) } : {}),
      ...secret(ev.canon),
    })),
  }
}

// ---------------------------------------------------------------------------
// Ler (do Papirus, de uma IA ou escrito à mão: aceita os nomes em português ou em inglês)

export interface WorldPlan {
  fichas: WorldJsonFicha[]
  ligacoes: WorldJsonLigacao[]
  linhaDoTempo: WorldJsonEvento[]
  /** Veio de um backup do Papirus (outro universo inteiro). */
  fromBackup: boolean
}

function readFicha(o: Json): WorldJsonFicha | null {
  const nome = str(pick(o, 'nome', 'name', 'title', 'titulo'))
  if (!nome) return null
  const rawFields = pick(o, 'campos', 'fields', 'atributos', 'attributes')
  const campos: Record<string, string> = {}
  if (Array.isArray(rawFields)) {
    for (const f of rawFields) {
      if (!f || typeof f !== 'object') continue
      const k = str(pick(f as Json, 'nome', 'chave', 'key', 'name'))
      const v = str(pick(f as Json, 'valor', 'value'))
      if (k && v && !(k in campos)) campos[k] = v
    }
  } else if (rawFields && typeof rawFields === 'object') {
    for (const [k, v] of Object.entries(rawFields as Json)) if (k.trim() && str(v)) campos[k.trim()] = str(v)
  }
  const inicio = num(pick(o, 'inicio', 'nasceu', 'nascimento', 'fundacao', 'startYear', 'born'))
  const fim = num(pick(o, 'fim', 'morreu', 'morte', 'queda', 'endYear', 'died'))
  return {
    nome,
    tipo: str(pick(o, 'tipo', 'type', 'kind', 'categoria', 'category')),
    papel: str(pick(o, 'papel', 'role')) || undefined,
    resumo: str(pick(o, 'resumo', 'summary')) || undefined,
    descricao: str(pick(o, 'descricao', 'descrição', 'description', 'texto', 'text')) || undefined,
    apelidos: list(pick(o, 'apelidos', 'aliases', 'outrosNomes')),
    etiquetas: list(pick(o, 'etiquetas', 'tags')),
    campos,
    ficaEm: str(pick(o, 'ficaEm', 'dentroDe', 'parent', 'local', 'location')) || undefined,
    ...(inicio !== null ? { inicio } : {}),
    ...(fim !== null ? { fim } : {}),
    segredo: truthy(pick(o, 'segredo', 'secreto', 'secret', 'private')),
    verdade: str(pick(o, 'verdade', 'canon')) || undefined,
  }
}

function readLigacao(o: Json): WorldJsonLigacao | null {
  const de = str(pick(o, 'de', 'from', 'source', 'origem'))
  const para = str(pick(o, 'para', 'to', 'target', 'destino'))
  if (!de || !para) return null
  const desde = num(pick(o, 'desde', 'fromYear', 'since'))
  const ate = num(pick(o, 'ate', 'até', 'toYear', 'until'))
  return {
    de,
    para,
    tipo: str(pick(o, 'tipo', 'type', 'relacao', 'relação', 'relation', 'label')),
    nota: str(pick(o, 'nota', 'note', 'descricao', 'description')) || undefined,
    ...(desde !== null ? { desde } : {}),
    ...(ate !== null ? { ate } : {}),
    segredo: truthy(pick(o, 'segredo', 'secreto', 'secret')),
    verdade: str(pick(o, 'verdade', 'canon')) || undefined,
  }
}

function readEvento(o: Json): WorldJsonEvento | null {
  const titulo = str(pick(o, 'titulo', 'título', 'title', 'nome', 'name'))
  const ano = num(pick(o, 'ano', 'year', 'quando', 'when', 'data', 'date'))
  if (!titulo || ano === null) return null
  const ate = num(pick(o, 'ate', 'até', 'fim', 'endYear', 'end'))
  const importancia = num(pick(o, 'importancia', 'importância', 'importance'))
  return {
    titulo,
    ano,
    ...(ate !== null ? { ate } : {}),
    descricao: str(pick(o, 'descricao', 'descrição', 'description', 'texto')) || undefined,
    fichas: list(pick(o, 'fichas', 'entities', 'personagens', 'characters', 'quem')),
    lugar: str(pick(o, 'lugar', 'place', 'location', 'onde')) || undefined,
    era: truthy(pick(o, 'era')) || str(pick(o, 'tipo', 'kind')).toLowerCase() === 'era',
    ...(importancia !== null ? { importancia } : {}),
    causas: list(pick(o, 'causas', 'causes', 'porque')),
    segredo: truthy(pick(o, 'segredo', 'secreto', 'secret')),
    verdade: str(pick(o, 'verdade', 'canon')) || undefined,
  }
}

const objects = (v: unknown): Json[] => (Array.isArray(v) ? v.filter((x): x is Json => !!x && typeof x === 'object' && !Array.isArray(x)) : [])

/**
 * Um mundo em JSON? Aceita o formato do Papirus (e a wiki em .json), um backup do Papirus (traz o mundo dele) e o
 * que uma IA ou uma pessoa escrever com `fichas`/`entities`, `ligacoes`/`relations` e `linhaDoTempo`/`events`.
 * `null` quando não parece um mundo (o "Trazer de outro app" tenta os outros formatos).
 */
export function readWorldJson(data: unknown): WorldPlan | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const o = data as Json
  if (typeof o.schemaVersion === 'number' && o.universe && typeof o.universe === 'object') {
    try {
      const plan = readWorldJson(exportWorldJson(migrate(o).universe))
      return plan ? { ...plan, fromBackup: true } : null
    } catch {
      return null
    }
  }
  const fichasRaw = pick(o, 'fichas', 'entities')
  const ligRaw = pick(o, 'ligacoes', 'ligações', 'relations', 'relacoes', 'relações')
  const evRaw = pick(o, 'linhaDoTempo', 'eventos', 'events', 'timeline')
  if (o.formato !== WORLD_FORMAT && !Array.isArray(fichasRaw) && !Array.isArray(ligRaw) && !Array.isArray(evRaw)) return null
  const fichas = objects(fichasRaw).map(readFicha).filter((x): x is WorldJsonFicha => x !== null)
  const ligacoes = objects(ligRaw).map(readLigacao).filter((x): x is WorldJsonLigacao => x !== null)
  const linhaDoTempo = objects(evRaw).map(readEvento).filter((x): x is WorldJsonEvento => x !== null)
  if (!fichas.length && !ligacoes.length && !linhaDoTempo.length) return null
  return { fichas, ligacoes, linhaDoTempo, fromBackup: false }
}

// ---------------------------------------------------------------------------
// Trazer

/** O tipo da ficha: um dos tipos do Papirus (pelo id, pelo nome ou por palavras), um tipo próprio já usado, ou o texto como veio. */
export function kindOf(raw: string, u: Universe): string {
  const t = norm(raw)
  if (!t) return 'conceito'
  const own = (ENTITY_KINDS as readonly string[]).find((k) => k === t)
  if (own) return own
  for (const [k, label] of Object.entries(KIND_LABEL)) {
    const l = norm(label)
    if (l === t || l.split(' ')[0] === t) return k
  }
  const used = u.entities.find((e) => norm(e.kind) === t)
  if (used) return used.kind
  const guessed = kindFrom(raw)
  return guessed !== 'conceito' ? guessed : raw.trim()
}

/** Segredo, ou o que a ficha é quando não é verdade estabelecida (pelo id ou pelo nome que o app mostra). */
function canonOf(x: { segredo?: boolean; verdade?: string }): { canon?: Canon } {
  if (x.segredo) return { canon: 'secreto' }
  const t = norm(x.verdade ?? '')
  if (!t) return {}
  const found = CANON_STATES.find((c) => c === t || norm(CANON_LABEL[c]) === t)
  return found && found !== 'estabelecido' ? { canon: found } : {}
}

function roleOf(raw: string | undefined): StoryRole | undefined {
  const t = norm(raw ?? '')
  if (/^protag/.test(t)) return 'protagonista'
  if (/^antag/.test(t) || /^vil/.test(t)) return 'antagonista'
  if (/^secund|^second|^support|^coadj/.test(t)) return 'secundario'
  if (/^figur|^minor|^extra/.test(t)) return 'figurante'
  return undefined
}

export interface WorldReport {
  /** Fichas novas. */
  created: number
  /** Fichas que já existiam e ganharam algo (resumo vazio, campos, apelidos…). */
  enriched: number
  /** Fichas que já existiam e ficaram como estavam. */
  same: number
  relations: number
  events: number
  /** Nomes citados (em ligações, "fica em", linha do tempo) que não são de nenhuma ficha: ficaram de fora. */
  unknown: string[]
}

/** Põe o mundo no universo sem repetir: fichas pelo nome (ou apelido), ligações pelo par e pelo tipo, eventos pelo título e ano. */
export function applyWorldJson(u: Universe, plan: WorldPlan): { universe: Universe; report: WorldReport } {
  const report: WorldReport = { created: 0, enriched: 0, same: 0, relations: 0, events: 0, unknown: [] }
  const index = new Map<string, string>()
  const entity = (id: string) => u.entities.find((e) => e.id === id)
  for (const e of u.entities) for (const n of [e.name, ...e.aliases]) if (norm(n) && !index.has(norm(n))) index.set(norm(n), e.id)
  const find = (n: string | undefined) => (n ? index.get(norm(n)) : undefined)
  const missing = (n: string) => {
    if (!report.unknown.some((x) => norm(x) === norm(n))) report.unknown.push(n)
  }

  // 1. Fichas: as novas entram; as que já existem só ganham o que falta.
  const seen = new Set<string>()
  for (const f of plan.fichas) {
    const key = norm(f.nome)
    if (seen.has(key)) continue
    seen.add(key)
    const fields = Object.entries(f.campos ?? {}).map(([k, v]) => ({ key: k, value: v }))
    const id = find(f.nome)
    if (!id) {
      const role = roleOf(f.papel)
      const [next, e] = insert(u, 'entities', {
        ...draftEntity(kindOf(f.tipo, u), f.nome),
        summary: f.resumo ?? '',
        description: f.descricao ?? '',
        aliases: (f.apelidos ?? []).filter((a) => norm(a) !== key),
        tags: f.etiquetas ?? [],
        fields,
        startYear: f.inicio ?? null,
        endYear: f.fim ?? null,
        ...canonOf(f),
        ...(role ? { role } : {}),
      })
      u = next
      for (const n of [e.name, ...e.aliases]) if (norm(n) && !index.has(norm(n))) index.set(norm(n), e.id)
      report.created++
      continue
    }
    const e = entity(id)!
    const changes: Partial<Entity> = {}
    if (!e.summary.trim() && f.resumo) changes.summary = f.resumo
    if (!e.description.trim() && f.descricao) changes.description = f.descricao
    const aliases = (f.apelidos ?? []).filter((a) => norm(a) !== norm(e.name) && !e.aliases.some((x) => norm(x) === norm(a)))
    if (aliases.length) changes.aliases = [...e.aliases, ...aliases]
    const tags = (f.etiquetas ?? []).filter((t) => !e.tags.some((x) => norm(x) === norm(t)))
    if (tags.length) changes.tags = [...e.tags, ...tags]
    let fieldsChanged = false
    const nextFields = e.fields.map((x) => {
      const v = x.value.trim() ? undefined : fields.find((g) => norm(g.key) === norm(x.key))?.value
      if (v) fieldsChanged = true
      return v ? { ...x, value: v } : x
    })
    for (const g of fields) {
      if (!nextFields.some((x) => norm(x.key) === norm(g.key))) {
        nextFields.push(g)
        fieldsChanged = true
      }
    }
    if (fieldsChanged) changes.fields = nextFields
    if (e.startYear === null && f.inicio !== undefined) changes.startYear = f.inicio
    if (e.endYear === null && f.fim !== undefined) changes.endYear = f.fim
    const role = roleOf(f.papel)
    if (!e.role && role) changes.role = role
    if (Object.keys(changes).length) {
      u = patch(u, 'entities', id, changes)
      for (const a of aliases) if (!index.has(norm(a))) index.set(norm(a), id)
      report.enriched++
    } else report.same++
  }

  // 2. Onde cada uma fica (só para quem ainda não fica em lugar nenhum).
  for (const f of plan.fichas) {
    if (!f.ficaEm) continue
    const child = find(f.nome)
    const parent = find(f.ficaEm)
    if (!parent) {
      missing(f.ficaEm)
      continue
    }
    const e = child ? entity(child) : undefined
    if (e && !e.parentId && parent !== e.id) u = patch(u, 'entities', e.id, { parentId: parent })
  }

  // 3. Ligações (sem repetir a mesma, entre as mesmas fichas).
  for (const l of plan.ligacoes) {
    const from = find(l.de)
    const to = find(l.para)
    if (!from) missing(l.de)
    if (!to) missing(l.para)
    if (!from || !to || from === to) continue
    const type = l.tipo || 'ligado a'
    if (u.relations.some((r) => r.fromId === from && r.toId === to && norm(r.type) === norm(type))) continue
    const period = l.desde !== undefined || l.ate !== undefined
    u = insert(u, 'relations', {
      ...draftRelation(from, to, type),
      note: l.nota ?? '',
      ...(period ? { scope: { kind: 'periodo' as const, fromYear: l.desde ?? null, toYear: l.ate ?? null, storyIds: [], sceneIds: [] } } : {}),
      ...canonOf(l),
    })[0]
    report.relations++
  }

  // 4. Linha do tempo (sem repetir título e ano) e, depois, as causas.
  const eventId = (title: string) => u.events.find((ev) => norm(ev.title) === norm(title))?.id
  for (const ev of plan.linhaDoTempo) {
    if (u.events.some((x) => norm(x.title) === norm(ev.titulo) && x.year === ev.ano)) continue
    const ids: string[] = []
    for (const n of ev.fichas ?? []) {
      const id = find(n)
      if (id) {
        if (!ids.includes(id)) ids.push(id)
      } else missing(n)
    }
    const place = find(ev.lugar)
    if (ev.lugar && !place) missing(ev.lugar)
    u = insert(u, 'events', {
      ...draftEvent(ev.titulo, ev.ano),
      kind: ev.era ? 'era' : 'evento',
      endYear: ev.ate ?? null,
      description: ev.descricao ?? '',
      entityIds: ids,
      placeId: place ?? null,
      importance: Math.min(3, Math.max(1, ev.importancia ?? 2)),
      ...canonOf(ev),
    })[0]
    report.events++
  }
  for (const ev of plan.linhaDoTempo) {
    if (!ev.causas?.length) continue
    const target = u.events.find((x) => norm(x.title) === norm(ev.titulo) && x.year === ev.ano)
    if (!target) continue
    const causes = ev.causas.map(eventId).filter((id): id is string => Boolean(id) && id !== target.id)
    const merged = [...new Set([...(target.causes ?? []), ...causes])]
    if (merged.length !== (target.causes ?? []).length) u = patch(u, 'events', target.id, { causes: merged })
  }
  return { universe: u, report }
}

// ---------------------------------------------------------------------------
// O pedido para uma IA

const EXAMPLE: Omit<WorldJson, 'mundo'> = {
  formato: WORLD_FORMAT,
  versao: 1,
  fichas: [
    { nome: 'Mira', tipo: 'personagem', papel: 'protagonista', resumo: 'Faroleira que ouve a maré.', apelidos: ['A Faroleira'], campos: { Idade: '19' }, ficaEm: 'Porto Sal', inicio: 1180 },
    { nome: 'Porto Sal', tipo: 'lugar', resumo: 'Cidade de contrabandistas no fim do mar.', ficaEm: 'Reino de Ostria' },
    { nome: 'Reino de Ostria', tipo: 'reino', resumo: 'Reino em ruínas.' },
    { nome: 'Ordem da Maré', tipo: 'faccao', resumo: 'Guardiões dos faróis.' },
  ],
  ligacoes: [{ de: 'Mira', para: 'Ordem da Maré', tipo: 'membro de', desde: 1195 }],
  linhaDoTempo: [{ titulo: 'A Grande Maré', ano: 1199, descricao: 'O mar engoliu o porto velho.', fichas: ['Mira'], lugar: 'Porto Sal', importancia: 3 }],
}

/** O texto para colar numa IA: o formato, um exemplo e (sem os segredos) os nomes que já existem, para ela ligar a eles. */
export function worldJsonPrompt(u: Universe): string {
  const names = u.entities.filter((e) => e.canon !== 'secreto' && e.name.trim()).map((e) => e.name)
  return [
    'Crie fichas para o meu mundo de ficção: [DESCREVA AQUI O MUNDO, OU O QUE QUER CRIAR].',
    '',
    'Responda só com um JSON, sem nada antes ou depois, neste formato (o app Papirus lê e cria as fichas, as ligações e a linha do tempo):',
    JSON.stringify(EXAMPLE, null, 2),
    '',
    'Regras:',
    `- "tipo" é um destes: ${ENTITY_KINDS.join(', ')} (ou outro nome, se nenhum servir).`,
    '- "papel" (opcional, só para personagens): protagonista, antagonista, secundario ou figurante.',
    '- Em "ligacoes", "de" e "para" são nomes de fichas; "tipo" é a ligação em poucas palavras ("irmã de", "serve a", "rival de").',
    '- "ficaEm" é o nome do lugar (ou reino) onde a ficha fica.',
    '- Anos são números do calendário do mundo (negativo vale); "inicio" e "fim" são nascimento/fundação e morte/queda.',
    '- "campos" são características curtas ("Idade", "Olhos", "Capital").',
    '- "segredo": true marca o que o leitor não deve ver (fica fora da wiki e do link de leitura).',
    '- "verdade" (opcional), quando não é verdade no mundo: rumor, lenda, disputado, falso ou desconhecido.',
    ...(names.length ? ['', `Já existem estas fichas (pode ligar a elas pelo nome, sem repetir): ${names.slice(0, 80).join(', ')}${names.length > 80 ? '…' : ''}.`] : []),
  ].join('\n')
}
