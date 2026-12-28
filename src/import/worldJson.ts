import { migrate } from '../model/migrations'
import { docText } from '../model/sceneText'
import {
  CANON_STATES,
  ENTITY_KINDS,
  FLOORS,
  KNOWLEDGE_STATES,
  SCENE_STATUSES,
  SEED_STATUSES,
  THINGS,
  type Canon,
  type Entity,
  type KnowledgeState,
  type Relation,
  type Scene,
  type SceneDoc,
  type SceneStatus,
  type SeedStatus,
  type StoryRole,
  type Universe,
} from '../model/schema'
import { CANON_LABEL, KIND_LABEL, KNOWLEDGE_LABEL, SCENE_STATUS_LABEL, SEED_STATUS_LABEL } from '../model/labels'
import { arrivalStart, markArrival } from '../logic/arrivals'
import { listsOf, MEMBER_TYPE } from '../model/lists'
import {
  addScene,
  addStory,
  DEFAULT_SCENE_TITLE,
  draftEntity,
  GENERAL_SCOPE,
  draftEvent,
  draftFact,
  draftKnowledge,
  draftRelation,
  draftSeed,
  insert,
  newId,
  patch,
  sceneTitle,
  updateScene,
} from '../model/universe'
import { chosenOf, choose, definerListIds, definersFor, definersOf, kindForName, passesOf, setPasses, updateDefiner, type Definer } from '../logic/definers'
import { similarTo } from '../logic/similarNames'
import { kindFrom } from './foreignWorld'

/**
 * O mundo em JSON: fichas, ligações, linha do tempo, "Quem é", histórias e cenas, pistas e mistérios, fatos (com quem
 * sabe), bestiário e tabelas, com os nomes no lugar dos ids, para editar fora do app, pedir a uma IA ou levar de um
 * universo para outro. Baixar e trazer de volta não repete nada: o que já existe (pelo nome ou apelido) só ganha o que
 * falta; texto que já está escrito nunca é trocado.
 */
export const WORLD_FORMAT = 'papirus-mundo'

type Pairs = Record<string, string>

export interface WorldJsonLista {
  nome: string
  /** Que tipos de ficha entram. */
  aceita?: string[]
  /** O que todos da lista têm. */
  todosTem?: Pairs
}

export interface WorldJsonPoder {
  nome: string
  resumo?: string
  /** Os poderes (desta mesma ficha) que vêm antes. */
  pede?: string[]
  custo?: string
  /** Quem já nasce com ele (fichas: uma espécie, uma linhagem). */
  deNascenca?: string[]
}

export interface WorldJsonFicha {
  nome: string
  tipo: string
  papel?: string
  resumo?: string
  descricao?: string
  apelidos?: string[]
  etiquetas?: string[]
  campos?: Pairs
  /** O nome da ficha que contém esta (a cidade fica em um reino). */
  ficaEm?: string
  /** Nascimento ou fundação, e morte ou queda (anos do mundo). */
  inicio?: number
  fim?: number
  segredo?: boolean
  /** Quando não é verdade estabelecida: rumor, lenda, disputado, falso ou desconhecido. */
  verdade?: string
  /** "Quem é": o item e a opção ("Espécie": "Elfo"). */
  quemE?: Pairs
  /** Campos que fogem do que a ficha herdaria ("este elfo não tem orelhas pontudas"). */
  excecoes?: string[]
  /** Numa opção do "Quem é" (uma espécie, um corpo): o que passa para quem é assim. */
  passa?: Pairs
  /** As listas desta ficha ("Membros", "Habitantes"); quem está nelas vem nas ligações, com "lista". */
  listas?: WorldJsonLista[]
  /** "No jogo" (para a Mesa): traços e modificadores pela sigla ("FOR": 2). */
  noJogo?: { tracos?: string[]; mods?: Record<string, number> }
  idioma?: { silabas?: string[]; som?: string; exemplo?: string; palavras?: Pairs }
  festas?: { nome: string; mes?: number; dia?: number; sobre?: string }[]
  /** Numa ficha de sistema de magia: a árvore de poderes. */
  poderes?: WorldJsonPoder[]
  /** O leitor só conhece a ficha a partir desta cena (pelo título). */
  revelaEm?: string
}

export interface WorldJsonLigacao {
  de: string
  para: string
  tipo: string
  nota?: string
  desde?: number
  ate?: number
  /** Em que lista da ficha "para" a ficha "de" está ("Membros"), e o papel nela ("líder"). */
  lista?: string
  papel?: string
  /** Quem está por trás ou junto ("a mando de" José). */
  via?: { quem: string; papel: string }[]
  /** Só vale nestas histórias, ou nestas cenas. */
  historias?: string[]
  cenas?: string[]
  /** O leitor só descobre a ligação nesta cena; até lá vê a máscara (outra ficha no lugar). */
  revelaEm?: string
  mascara?: string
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

/** Um item do "Quem é": as opções são fichas do tipo dele, e ele vale para os tipos de "valePara". */
export interface WorldJsonQuemE {
  nome: string
  tipo?: string
  valePara?: string[]
}

export interface WorldJsonCena {
  titulo: string
  sinopse?: string
  /** O texto, puro: parágrafos separados por linha em branco, _itálico_ e "---" para separar. */
  texto?: string
  situacao?: string
  pontoDeVista?: string
  lugar?: string
  presentes?: string[]
  ano?: number
  dia?: number
  /** O cartão da cena: quem quer o quê, o que atrapalha e como termina. */
  quer?: string
  obstaculo?: string
  desfecho?: string
  notas?: string
}

export interface WorldJsonHistoria {
  titulo: string
  sinopse?: string
  cenas: WorldJsonCena[]
}

export interface WorldJsonPista {
  titulo: string
  /** semente (uma preparação e o pagamento) ou misterio (as pistas de uma pergunta). */
  tipo?: string
  descricao?: string
  situacao?: string
  fichas?: string[]
  /** As cenas, pelo título. */
  preparadaEm?: string
  pagaEm?: string
  pistas?: { texto: string; cena?: string }[]
}

export interface WorldJsonFato {
  /** A ficha de quem se fala (vazio: um fato do mundo). */
  sobre?: string
  /** O que se diz ("é filha de", "morreu em"). */
  fato: string
  /** Texto, ou o nome de uma ficha. */
  valor: string
  quemDiz?: string
  cena?: string
  trecho?: string
  nota?: string
  segredo?: boolean
  verdade?: string
  /** Quem sabe, suspeita, acredita ou esqueceu, e desde qual cena. */
  quemSabe?: { quem: string; como?: string; desde?: string; nota?: string }[]
}

export interface WorldJsonMonstro {
  nome: string
  vida?: number
  defesa?: number
  iniciativa?: number
  tipo?: string
  nivel?: number
  ataques?: { nome: string; bonus?: number; dano?: string; critico?: string; alcance?: number }[]
  notas?: string
  /** A ficha do Mundo de onde vem (uma espécie, uma criatura). */
  ficha?: string
  tracos?: string[]
  mods?: Record<string, number>
}

/** Um tabuleiro guardado (sem a imagem, que não cabe no arquivo). Coluna e linha contam do 0. */
export interface WorldJsonTabuleiro {
  nome: string
  largura: number
  altura: number
  chao?: string
  obstaculos?: { coluna: number; linha: number; tipo: string; fecha: boolean }[]
  /** O que os jogadores ainda não veem: [coluna, linha]. */
  escondido?: [number, number][]
  /** O lugar do mundo (o nome da ficha). */
  lugar?: string
}

export interface WorldJsonTabela {
  nome: string
  itens: string[]
}

export interface WorldJsonMundo {
  nome?: string
  descricao?: string
  calendario?: { sufixo?: string; meses?: { nome: string; dias: number }[] }
}

export interface WorldJson {
  formato: typeof WORLD_FORMAT
  versao: 1
  mundo: WorldJsonMundo
  fichas: WorldJsonFicha[]
  ligacoes: WorldJsonLigacao[]
  linhaDoTempo: WorldJsonEvento[]
  quemE?: WorldJsonQuemE[]
  historias?: WorldJsonHistoria[]
  cenasSoltas?: WorldJsonCena[]
  pistasEMisterios?: WorldJsonPista[]
  fatos?: WorldJsonFato[]
  bestiario?: WorldJsonMonstro[]
  tabelas?: WorldJsonTabela[]
  tabuleiros?: WorldJsonTabuleiro[]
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
  // "1199", "-300", "+2" ou "1199 d.R." (a wiki escreve o ano com o sufixo do calendário).
  const m = typeof v === 'string' ? /^\s*([-+]?\d+)/.exec(v) : null
  return m ? Number(m[1]) : null
}
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : str(v) ? [str(v)] : [])
const pick = (o: Json, ...keys: string[]): unknown => {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k]
  return undefined
}
const truthy = (v: unknown) => v === true || (typeof v === 'string' && /^(sim|true|yes|segredo|secreto)$/i.test(v.trim()))
const isObj = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v)
const objects = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isObj) : [])
const defined = <T,>(x: T | undefined | null): x is T => x !== undefined && x !== null
const textOr = (v: unknown) => str(v) || undefined
/** Só leva a chave quando há o que levar (o arquivo fica limpo). */
function opt<K extends string, V>(k: K, v: V | undefined | null): Partial<Record<K, V>> {
  if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (isObj(v) && !Object.keys(v).length)) return {}
  return { [k]: v } as Record<K, V>
}

/** Pares chave → valor, de um objeto ({ "Idade": "19" }) ou de uma lista ([{ "chave": "Idade", "valor": "19" }]). */
function pairs(v: unknown): Pairs {
  const out: Pairs = {}
  if (Array.isArray(v)) {
    for (const f of objects(v)) {
      const k = str(pick(f, 'nome', 'chave', 'key', 'name', 'palavra', 'word'))
      const val = str(pick(f, 'valor', 'value', 'significado', 'meaning'))
      if (k && val && !Object.hasOwn(out, k)) out[k] = val
    }
  } else if (isObj(v)) {
    for (const [k, val] of Object.entries(v)) if (k.trim() && str(val)) out[k.trim()] = str(val)
  }
  return out
}

function numbers(v: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (isObj(v))
    for (const [k, val] of Object.entries(v)) {
      const n = num(val)
      if (k.trim() && n !== null) out[k.trim()] = n
    }
  return out
}

// ---------------------------------------------------------------------------
// O texto da cena: puro, com _itálico_, quebras de linha e "---" para separar

type PMNode = { type?: unknown; text?: unknown; content?: unknown; marks?: unknown }

const inlineText = (n: PMNode): string => {
  if (n.type === 'text') {
    const t = typeof n.text === 'string' ? n.text : ''
    const italic = Array.isArray(n.marks) && n.marks.some((m) => isObj(m) && m.type === 'italic')
    return italic && t.trim() && !t.includes('_') ? `_${t}_` : t
  }
  if (n.type === 'hardBreak') return '\n'
  return Array.isArray(n.content) ? (n.content as PMNode[]).map(inlineText).join('') : ''
}

function blockTexts(nodes: unknown, out: string[]): string[] {
  if (!Array.isArray(nodes)) return out
  for (const n of nodes as PMNode[]) {
    if (!n || typeof n !== 'object') continue
    if (n.type === 'horizontalRule') out.push('---')
    else if (n.type === 'paragraph' || n.type === 'heading') {
      const t = inlineText(n)
      if (t.trim()) out.push(t)
    } else blockTexts(n.content, out)
  }
  return out
}

/** O texto da cena para o arquivo (citações e listas viram parágrafos; imagens ficam de fora). */
export const sceneTextOut = (doc: SceneDoc | null | undefined): string => blockTexts((doc as PMNode | null | undefined)?.content, []).join('\n\n')

const italics = (line: string) =>
  line
    .split(/(_[^_\n]+_)/)
    .filter(Boolean)
    .map((part) => (/^_[^_]+_$/.test(part) ? { type: 'text', text: part.slice(1, -1), marks: [{ type: 'italic' }] } : { type: 'text', text: part }))

/** O documento do editor a partir do texto do arquivo. */
export function sceneDocIn(text: string): SceneDoc {
  const blocks = text
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
  return {
    type: 'doc',
    content: blocks.map((p) =>
      /^(-{3,}|\*{3}|\* \* \*|#)$/.test(p)
        ? { type: 'horizontalRule' }
        : { type: 'paragraph', content: p.split('\n').flatMap((line, i) => [...(i ? [{ type: 'hardBreak' }] : []), ...italics(line)]) },
    ),
  }
}

// ---------------------------------------------------------------------------
// Baixar

/** Como cada cena é citada no arquivo: o título; se ele se repete, com a história antes ("Livro 1 › Prólogo"). */
function sceneLabels(u: Universe): Map<string, string> {
  const count = new Map<string, number>()
  for (const s of u.scenes) count.set(norm(sceneTitle(s)), (count.get(norm(sceneTitle(s))) ?? 0) + 1)
  const story = new Map(u.stories.map((s) => [s.id, s.title]))
  return new Map(
    u.scenes.map((s) => {
      const t = sceneTitle(s)
      const st = s.storyId ? story.get(s.storyId) : undefined
      return [s.id, (count.get(norm(t)) ?? 0) > 1 && st ? `${st} › ${t}` : t]
    }),
  )
}

/** Uma cena sem nada (sem título, texto, sinopse nem elenco) não vai para o arquivo. */
const emptyScene = (s: Scene) =>
  (!s.title.trim() || s.title === DEFAULT_SCENE_TITLE) && !s.text.trim() && !s.synopsis.trim() && !s.povId && !s.placeId && !s.presentIds.length && !s.date && !s.notes.trim()

/** O mundo do universo no formato de trazer de volta (com os segredos marcados: o arquivo é do autor). */
export function exportWorldJson(u: Universe): WorldJson {
  const name = new Map(u.entities.map((e) => [e.id, e.name]))
  const names = (ids: readonly string[]) => ids.map((id) => name.get(id)).filter(defined)
  const eventTitle = new Map(u.events.map((e) => [e.id, e.title]))
  const scene = sceneLabels(u)
  const sceneRef = (id: string | null | undefined) => (id ? scene.get(id) : undefined)
  const secret = (canon: Canon) => (canon === 'secreto' ? { segredo: true } : canon === 'estabelecido' ? {} : { verdade: canon })
  const fromDefiner = definerListIds(u)
  /** A ligação que faz a ficha ser o que é no "Quem é": vai em "quemE", não nas ligações. */
  const chosen = new Set<string>()

  const fichas = u.entities.map((e): WorldJsonFicha => {
    const campos: Pairs = {}
    for (const f of e.fields) if (f.key.trim() && f.value.trim() && !Object.hasOwn(campos, f.key)) campos[f.key] = f.value
    const quemE: Pairs = {}
    for (const d of definersFor(u, e.kind)) {
      const c = chosenOf(u, e.id, d)
      if (c) {
        quemE[d.name] = c.option.name
        chosen.add(c.relationId)
      }
    }
    const definer = definersOf(u).find((d) => d.kind === e.kind && passesOf(e, d).length)
    const passa: Pairs = {}
    if (definer) for (const p of passesOf(e, definer)) if (p.key.trim()) passa[p.key] = p.value
    const nodeName = new Map((e.nodes ?? []).map((n) => [n.id, n.name]))
    const lang = e.language
    return {
      nome: e.name,
      tipo: e.kind,
      ...opt('papel', e.role),
      ...opt('resumo', e.summary),
      ...opt('descricao', e.description),
      ...opt('apelidos', e.aliases),
      ...opt('etiquetas', e.tags),
      ...opt('campos', campos),
      ...opt('ficaEm', e.parentId ? name.get(e.parentId) : undefined),
      ...(e.startYear !== null ? { inicio: e.startYear } : {}),
      ...(e.endYear !== null ? { fim: e.endYear } : {}),
      ...secret(e.canon),
      ...opt('quemE', quemE),
      ...opt(
        'excecoes',
        e.fields.filter((f) => f.exception && f.key.trim()).map((f) => f.key),
      ),
      ...opt('passa', passa),
      ...opt(
        'listas',
        listsOf(e)
          .filter((l) => !fromDefiner.has(l.id))
          .map((l): WorldJsonLista => {
            const todosTem: Pairs = {}
            for (const s of l.shared) if (s.key.trim()) todosTem[s.key] = s.value
            return { nome: l.name, ...opt('aceita', l.accepts), ...opt('todosTem', todosTem) }
          }),
      ),
      ...opt('noJogo', e.game && (e.game.traits.length || Object.keys(e.game.mods).length) ? { ...opt('tracos', e.game.traits), ...opt('mods', e.game.mods) } : undefined),
      ...opt(
        'idioma',
        lang
          ? {
              ...opt('silabas', lang.syllables),
              ...opt('som', lang.sounds),
              ...opt('exemplo', lang.example),
              ...opt('palavras', Object.fromEntries((lang.words ?? []).filter((w) => w.word.trim()).map((w) => [w.word, w.meaning]))),
            }
          : undefined,
      ),
      ...opt(
        'festas',
        (e.feasts ?? []).map((f) => ({ nome: f.name, ...opt('mes', f.month), ...opt('dia', f.day), ...opt('sobre', f.about) })),
      ),
      ...opt('revelaEm', e.reveal ? sceneRef(e.reveal.sceneId) : undefined),
      ...opt(
        'poderes',
        (e.nodes ?? []).map((n) => ({
          nome: n.name,
          ...opt('resumo', n.summary),
          ...opt('pede', n.requires.map((id) => nodeName.get(id)).filter(defined)),
          ...opt('custo', n.cost),
          ...opt('deNascenca', names(n.innate ?? [])),
        })),
      ),
    }
  })

  const lists = new Map(u.entities.flatMap((e) => listsOf(e).map((l) => [`${e.id}|${l.id}`, l.name] as const)))
  const storyTitle = new Map(u.stories.map((s) => [s.id, s.title]))
  const ligacoes = u.relations
    .filter((r) => name.has(r.fromId) && name.has(r.toId) && !chosen.has(r.id))
    .map(
      (r): WorldJsonLigacao => ({
        de: name.get(r.fromId)!,
        para: name.get(r.toId)!,
        tipo: r.type,
        ...opt('nota', r.note),
        ...(r.scope.kind === 'periodo' && r.scope.fromYear !== null ? { desde: r.scope.fromYear } : {}),
        ...(r.scope.kind === 'periodo' && r.scope.toYear !== null ? { ate: r.scope.toYear } : {}),
        ...opt('lista', r.listId ? lists.get(`${r.toId}|${r.listId}`) : undefined),
        ...opt('papel', r.role),
        ...opt(
          'via',
          r.via.filter((v) => name.has(v.entityId)).map((v) => ({ quem: name.get(v.entityId)!, papel: v.role })),
        ),
        ...opt('historias', r.scope.kind === 'historia' ? r.scope.storyIds.map((id) => storyTitle.get(id)).filter(defined) : undefined),
        ...opt('cenas', r.scope.kind === 'cenas' ? r.scope.sceneIds.map(sceneRef).filter(defined) : undefined),
        ...opt('revelaEm', r.reveal ? sceneRef(r.reveal.sceneId) : undefined),
        ...opt('mascara', r.reveal?.maskId ? name.get(r.reveal.maskId) : undefined),
        ...secret(r.canon),
      }),
    )

  const cena = (s: Scene): WorldJsonCena => ({
    titulo: s.title,
    ...opt('sinopse', s.synopsis),
    ...opt('texto', sceneTextOut(s.doc)),
    ...opt('situacao', s.status !== 'rascunho' ? s.status : undefined),
    ...opt('pontoDeVista', s.povId ? name.get(s.povId) : undefined),
    ...opt('lugar', s.placeId ? name.get(s.placeId) : undefined),
    ...opt('presentes', names(s.presentIds)),
    ...(s.date ? { ano: s.date.year, ...(s.date.day !== null ? { dia: s.date.day } : {}) } : {}),
    ...opt('quer', s.want),
    ...opt('obstaculo', s.obstacle),
    ...opt('desfecho', s.outcome),
    ...opt('notas', s.notes),
  })
  const scenesOf = (storyId: string | null) =>
    u.scenes
      .filter((s) => (storyId ? s.storyId === storyId : !s.storyId || !storyTitle.has(s.storyId)) && !emptyScene(s))
      .sort((a, b) => a.order - b.order)
      .map(cena)

  const calendario = { ...opt('sufixo', u.settings.calendarSuffix.trim()), ...opt('meses', u.settings.calendarMonths.map((m) => ({ nome: m.name, dias: m.days }))) }
  return {
    formato: WORLD_FORMAT,
    versao: 1,
    mundo: { nome: u.name, descricao: u.description, ...opt('calendario', calendario) },
    fichas,
    ligacoes,
    linhaDoTempo: u.events.map((ev) => ({
      titulo: ev.title,
      ano: ev.year,
      ...(ev.endYear !== null ? { ate: ev.endYear } : {}),
      ...opt('descricao', ev.description),
      ...opt('fichas', names(ev.entityIds)),
      ...opt('lugar', ev.placeId ? name.get(ev.placeId) : undefined),
      ...(ev.kind === 'era' ? { era: true } : {}),
      ...(ev.importance !== 2 ? { importancia: ev.importance } : {}),
      ...opt('causas', (ev.causes ?? []).map((id) => eventTitle.get(id)).filter(defined)),
      ...secret(ev.canon),
    })),
    ...opt(
      'quemE',
      definersOf(u).map((d) => ({ nome: d.name, tipo: d.kind, ...opt('valePara', d.appliesTo) })),
    ),
    ...opt(
      'historias',
      u.stories.map((st) => ({ titulo: st.title, ...opt('sinopse', st.synopsis), cenas: scenesOf(st.id) })),
    ),
    ...opt('cenasSoltas', scenesOf(null)),
    ...opt(
      'pistasEMisterios',
      u.seeds.map((s) => ({
        titulo: s.title,
        tipo: s.kind,
        ...opt('descricao', s.description),
        ...opt('situacao', s.status !== 'aberta' ? s.status : undefined),
        ...opt('fichas', names(s.entityIds)),
        ...opt('preparadaEm', sceneRef(s.setupSceneId)),
        ...opt('pagaEm', sceneRef(s.payoffSceneId)),
        ...opt(
          'pistas',
          s.clues.filter((c) => c.text.trim()).map((c) => ({ texto: c.text, ...opt('cena', sceneRef(c.sceneId)) })),
        ),
      })),
    ),
    ...opt(
      'fatos',
      u.facts
        .filter((f) => f.predicate.trim() || f.value.trim() || f.objectId)
        .map((f) => ({
          ...opt('sobre', f.subjectId ? name.get(f.subjectId) : undefined),
          fato: f.predicate,
          valor: (f.objectId ? name.get(f.objectId) : undefined) ?? f.value,
          ...opt('quemDiz', f.speakerId ? name.get(f.speakerId) : undefined),
          ...opt('cena', sceneRef(f.sourceSceneId)),
          ...opt('trecho', f.quote),
          ...opt('nota', f.note),
          ...secret(f.canon),
          ...opt(
            'quemSabe',
            u.knowledge
              .filter((k) => k.factId === f.id && name.has(k.holderId))
              .map((k) => ({ quem: name.get(k.holderId)!, ...opt('como', k.state !== 'sabe' ? k.state : undefined), ...opt('desde', sceneRef(k.sinceSceneId)), ...opt('nota', k.note) })),
          ),
        })),
    ),
    ...opt(
      'bestiario',
      u.monsters.map((m) => ({
        nome: m.name,
        vida: m.hp,
        ...opt('defesa', m.defense),
        ...(m.initiative ? { iniciativa: m.initiative } : {}),
        ...opt('tipo', m.type),
        ...opt('nivel', m.level),
        ...opt(
          'ataques',
          m.attacks.map((a) => ({ nome: a.name, ...(a.bonus ? { bonus: a.bonus } : {}), ...opt('dano', a.damage), ...opt('critico', a.critical), ...opt('alcance', a.reach) })),
        ),
        ...opt('notas', m.notes),
        ...opt('ficha', m.entityId ? name.get(m.entityId) : undefined),
        ...opt('tracos', m.traits),
        ...opt('mods', m.mods),
      })),
    ),
    ...opt(
      'tabelas',
      u.tables.map((t) => ({ nome: t.name, itens: t.entries })),
    ),
    ...opt(
      'tabuleiros',
      u.boards.map((b) => ({
        nome: b.name,
        largura: b.w,
        altura: b.h,
        chao: b.floor,
        ...opt('obstaculos', b.things.map((t) => ({ coluna: t.x, linha: t.y, tipo: t.kind, fecha: t.block }))),
        ...opt('escondido', (b.dark ?? []).map((d): [number, number] => [d.x, d.y])),
        ...opt('lugar', b.placeId ? name.get(b.placeId) : undefined),
      })),
    ),
  }
}

// ---------------------------------------------------------------------------
// Ler (do Papirus, de uma IA ou escrito à mão: aceita os nomes em português ou em inglês)

export interface WorldPlan {
  mundo?: WorldJsonMundo
  fichas: WorldJsonFicha[]
  ligacoes: WorldJsonLigacao[]
  linhaDoTempo: WorldJsonEvento[]
  quemE: WorldJsonQuemE[]
  historias: WorldJsonHistoria[]
  cenasSoltas: WorldJsonCena[]
  pistas: WorldJsonPista[]
  fatos: WorldJsonFato[]
  bestiario: WorldJsonMonstro[]
  tabelas: WorldJsonTabela[]
  tabuleiros: WorldJsonTabuleiro[]
  /** Veio de um backup do Papirus (outro universo inteiro). */
  fromBackup: boolean
}

function readFicha(o: Json): WorldJsonFicha | null {
  const nome = str(pick(o, 'nome', 'name', 'title', 'titulo'))
  if (!nome) return null
  const inicio = num(pick(o, 'inicio', 'nasceu', 'nascimento', 'fundacao', 'startYear', 'born'))
  const fim = num(pick(o, 'fim', 'morreu', 'morte', 'queda', 'endYear', 'died'))
  const game = pick(o, 'noJogo', 'game')
  const lang = pick(o, 'idioma', 'lingua', 'língua', 'language')
  return {
    nome,
    tipo: str(pick(o, 'tipo', 'type', 'kind', 'categoria', 'category')),
    papel: textOr(pick(o, 'papel', 'role')),
    resumo: textOr(pick(o, 'resumo', 'summary')),
    descricao: textOr(pick(o, 'descricao', 'descrição', 'description', 'texto', 'text')),
    apelidos: list(pick(o, 'apelidos', 'aliases', 'outrosNomes')),
    etiquetas: list(pick(o, 'etiquetas', 'tags')),
    campos: pairs(pick(o, 'campos', 'fields', 'atributos', 'attributes')),
    ficaEm: textOr(pick(o, 'ficaEm', 'dentroDe', 'parent', 'local', 'location')),
    ...(inicio !== null ? { inicio } : {}),
    ...(fim !== null ? { fim } : {}),
    segredo: truthy(pick(o, 'segredo', 'secreto', 'secret', 'private')),
    verdade: textOr(pick(o, 'verdade', 'canon')),
    quemE: pairs(pick(o, 'quemE', 'quemÉ', 'whoIs')),
    excecoes: list(pick(o, 'excecoes', 'exceções', 'exceptions')),
    passa: pairs(pick(o, 'passa', 'oQuePassa', 'passes')),
    listas: objects(pick(o, 'listas', 'lists'))
      .map((l) => ({ nome: str(pick(l, 'nome', 'name')), aceita: list(pick(l, 'aceita', 'accepts')), todosTem: pairs(pick(l, 'todosTem', 'shared')) }))
      .filter((l) => l.nome),
    ...(isObj(game) ? { noJogo: { tracos: list(pick(game, 'tracos', 'traços', 'traits')), mods: numbers(pick(game, 'mods', 'modificadores', 'modifiers')) } } : {}),
    ...(isObj(lang)
      ? {
          idioma: {
            silabas: list(pick(lang, 'silabas', 'sílabas', 'syllables')),
            som: textOr(pick(lang, 'som', 'sons', 'sounds')),
            exemplo: textOr(pick(lang, 'exemplo', 'example')),
            palavras: pairs(pick(lang, 'palavras', 'words')),
          },
        }
      : {}),
    revelaEm: textOr(pick(o, 'revelaEm', 'revealedAt', 'reveal')),
    festas: objects(pick(o, 'festas', 'feasts'))
      .map((f) => ({ nome: str(pick(f, 'nome', 'name')), mes: num(pick(f, 'mes', 'mês', 'month')) ?? undefined, dia: num(pick(f, 'dia', 'day')) ?? undefined, sobre: textOr(pick(f, 'sobre', 'about', 'descricao')) }))
      .filter((f) => f.nome),
    poderes: objects(pick(o, 'poderes', 'powers'))
      .map((p) => ({
        nome: str(pick(p, 'nome', 'name')),
        resumo: textOr(pick(p, 'resumo', 'summary')),
        pede: list(pick(p, 'pede', 'requires')),
        custo: textOr(pick(p, 'custo', 'cost')),
        deNascenca: list(pick(p, 'deNascenca', 'innate')),
      }))
      .filter((p) => p.nome),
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
    nota: textOr(pick(o, 'nota', 'note', 'descricao', 'description')),
    ...(desde !== null ? { desde } : {}),
    ...(ate !== null ? { ate } : {}),
    lista: textOr(pick(o, 'lista', 'list')),
    papel: textOr(pick(o, 'papel', 'role')),
    via: objects(pick(o, 'via'))
      .map((v) => ({ quem: str(pick(v, 'quem', 'nome', 'name', 'who')), papel: str(pick(v, 'papel', 'role', 'como')) }))
      .filter((v) => v.quem),
    historias: list(pick(o, 'historias', 'histórias', 'stories')),
    cenas: list(pick(o, 'cenas', 'scenes')),
    revelaEm: textOr(pick(o, 'revelaEm', 'revealedAt', 'reveal')),
    mascara: textOr(pick(o, 'mascara', 'máscara', 'mask')),
    segredo: truthy(pick(o, 'segredo', 'secreto', 'secret')),
    verdade: textOr(pick(o, 'verdade', 'canon')),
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
    descricao: textOr(pick(o, 'descricao', 'descrição', 'description', 'texto')),
    fichas: list(pick(o, 'fichas', 'entities', 'personagens', 'characters', 'quem')),
    lugar: textOr(pick(o, 'lugar', 'place', 'location', 'onde')),
    era: truthy(pick(o, 'era')) || str(pick(o, 'tipo', 'kind')).toLowerCase() === 'era',
    ...(importancia !== null ? { importancia } : {}),
    causas: list(pick(o, 'causas', 'causes', 'porque')),
    segredo: truthy(pick(o, 'segredo', 'secreto', 'secret')),
    verdade: textOr(pick(o, 'verdade', 'canon')),
  }
}

function readCena(o: Json): WorldJsonCena | null {
  const titulo = str(pick(o, 'titulo', 'título', 'title', 'nome', 'name'))
  const rawText = pick(o, 'texto', 'text', 'conteudo', 'content')
  const texto = typeof rawText === 'string' ? rawText : ''
  const sinopse = textOr(pick(o, 'sinopse', 'synopsis', 'resumo', 'summary'))
  if (!titulo && !texto.trim() && !sinopse) return null
  const ano = num(pick(o, 'ano', 'year'))
  const dia = num(pick(o, 'dia', 'day'))
  return {
    titulo,
    sinopse,
    texto: texto.trim() ? texto : undefined,
    situacao: textOr(pick(o, 'situacao', 'situação', 'status', 'estado')),
    pontoDeVista: textOr(pick(o, 'pontoDeVista', 'pov', 'narrador')),
    lugar: textOr(pick(o, 'lugar', 'place', 'location', 'onde')),
    presentes: list(pick(o, 'presentes', 'personagens', 'characters', 'quem', 'elenco')),
    ...(ano !== null ? { ano } : {}),
    ...(dia !== null ? { dia } : {}),
    quer: textOr(pick(o, 'quer', 'want', 'objetivo')),
    obstaculo: textOr(pick(o, 'obstaculo', 'obstáculo', 'obstacle')),
    desfecho: textOr(pick(o, 'desfecho', 'outcome')),
    notas: textOr(pick(o, 'notas', 'notes')),
  }
}

const scenesIn = (v: unknown) => objects(v).map(readCena).filter(defined)

function readHistoria(o: Json): WorldJsonHistoria | null {
  const titulo = str(pick(o, 'titulo', 'título', 'title', 'nome', 'name'))
  if (!titulo) return null
  return { titulo, sinopse: textOr(pick(o, 'sinopse', 'synopsis', 'resumo', 'summary')), cenas: scenesIn(pick(o, 'cenas', 'scenes', 'capitulos', 'capítulos', 'chapters')) }
}

function readPista(o: Json): WorldJsonPista | null {
  const titulo = str(pick(o, 'titulo', 'título', 'title', 'nome', 'name', 'pergunta', 'question'))
  if (!titulo) return null
  const rawClues = pick(o, 'pistas', 'clues')
  return {
    titulo,
    tipo: textOr(pick(o, 'tipo', 'type', 'kind')),
    descricao: textOr(pick(o, 'descricao', 'descrição', 'description')),
    situacao: textOr(pick(o, 'situacao', 'situação', 'status', 'estado')),
    fichas: list(pick(o, 'fichas', 'entities', 'personagens', 'characters')),
    preparadaEm: textOr(pick(o, 'preparadaEm', 'setup')),
    pagaEm: textOr(pick(o, 'pagaEm', 'payoff')),
    pistas: (Array.isArray(rawClues) ? rawClues : [])
      .map((c: unknown) => (typeof c === 'string' ? { texto: c.trim() } : isObj(c) ? { texto: str(pick(c, 'texto', 'text', 'pista', 'clue')), cena: textOr(pick(c, 'cena', 'scene')) } : { texto: '' }))
      .filter((c) => c.texto),
  }
}

function readFato(o: Json): WorldJsonFato | null {
  const fato = str(pick(o, 'fato', 'predicado', 'predicate', 'relacao', 'relação'))
  const valor = str(pick(o, 'valor', 'value', 'objeto', 'object'))
  if (!fato && !valor) return null
  return {
    sobre: textOr(pick(o, 'sobre', 'sujeito', 'subject', 'quem')),
    fato,
    valor,
    quemDiz: textOr(pick(o, 'quemDiz', 'speaker', 'fonte')),
    cena: textOr(pick(o, 'cena', 'scene')),
    trecho: textOr(pick(o, 'trecho', 'quote', 'citacao', 'citação')),
    nota: textOr(pick(o, 'nota', 'note')),
    segredo: truthy(pick(o, 'segredo', 'secreto', 'secret')),
    verdade: textOr(pick(o, 'verdade', 'canon')),
    quemSabe: objects(pick(o, 'quemSabe', 'knownBy', 'knowledge'))
      .map((k) => ({ quem: str(pick(k, 'quem', 'nome', 'name', 'who', 'holder')), como: textOr(pick(k, 'como', 'estado', 'state')), desde: textOr(pick(k, 'desde', 'since', 'cena')), nota: textOr(pick(k, 'nota', 'note')) }))
      .filter((k) => k.quem),
  }
}

function readMonstro(o: Json): WorldJsonMonstro | null {
  const nome = str(pick(o, 'nome', 'name'))
  if (!nome) return null
  const val = (...keys: string[]) => num(pick(o, ...keys)) ?? undefined
  return {
    nome,
    vida: val('vida', 'pv', 'hp', 'pontosDeVida'),
    defesa: val('defesa', 'defense', 'ca', 'ac'),
    iniciativa: val('iniciativa', 'initiative'),
    tipo: textOr(pick(o, 'tipo', 'type')),
    nivel: val('nivel', 'nível', 'level', 'nd', 'cr'),
    ataques: objects(pick(o, 'ataques', 'attacks'))
      .map((a) => ({ nome: str(pick(a, 'nome', 'name')), bonus: num(pick(a, 'bonus', 'bônus', 'toHit')) ?? undefined, dano: textOr(pick(a, 'dano', 'damage')), critico: textOr(pick(a, 'critico', 'crítico', 'critical')), alcance: num(pick(a, 'alcance', 'reach')) ?? undefined }))
      .filter((a) => a.nome || a.dano),
    notas: textOr(pick(o, 'notas', 'notes', 'descricao', 'description')),
    ficha: textOr(pick(o, 'ficha', 'entity')),
    tracos: list(pick(o, 'tracos', 'traços', 'traits')),
    mods: numbers(pick(o, 'mods', 'modificadores')),
  }
}

function readTabuleiro(o: Json): WorldJsonTabuleiro | undefined {
  const nome = str(pick(o, 'nome', 'name'))
  if (!nome) return undefined
  const side = (...keys: string[]) => Math.max(4, Math.min(24, Math.round(num(pick(o, ...keys)) ?? 7)))
  const dark = pick(o, 'escondido', 'dark')
  return {
    nome,
    largura: side('largura', 'width'),
    altura: side('altura', 'height'),
    chao: textOr(pick(o, 'chao', 'chão', 'floor')),
    obstaculos: objects(pick(o, 'obstaculos', 'obstáculos', 'things')).flatMap((t) => {
      const [coluna, linha] = [num(pick(t, 'coluna', 'x')), num(pick(t, 'linha', 'y'))]
      return Number.isInteger(coluna) && Number.isInteger(linha) ? [{ coluna: coluna!, linha: linha!, tipo: str(pick(t, 'tipo', 'kind')) ?? '', fecha: pick(t, 'fecha', 'block') !== false }] : []
    }),
    escondido: (Array.isArray(dark) ? dark : []).filter((d): d is [number, number] => Array.isArray(d) && Number.isInteger(d[0]) && Number.isInteger(d[1])),
    lugar: textOr(pick(o, 'lugar', 'place')),
  }
}

function readTabela(o: Json): WorldJsonTabela | null {
  const nome = str(pick(o, 'nome', 'name', 'titulo', 'title'))
  const itens = list(pick(o, 'itens', 'entries', 'items', 'linhas'))
  return nome && itens.length ? { nome, itens } : null
}

function readMundo(v: unknown): WorldJsonMundo | undefined {
  if (!isObj(v)) return undefined
  const cal = pick(v, 'calendario', 'calendário', 'calendar')
  const meses = isObj(cal)
    ? objects(pick(cal, 'meses', 'months'))
        .map((m) => ({ nome: str(pick(m, 'nome', 'name')), dias: num(pick(m, 'dias', 'days')) ?? 0 }))
        .filter((m) => m.nome && m.dias > 0)
    : []
  return {
    descricao: textOr(pick(v, 'descricao', 'descrição', 'description')),
    ...(isObj(cal) ? { calendario: { sufixo: textOr(pick(cal, 'sufixo', 'suffix')), meses } } : {}),
  }
}

/**
 * Um mundo em JSON? Aceita o formato do Papirus (e a wiki em .json), um backup do Papirus (traz o que ele tem) e o
 * que uma IA ou uma pessoa escrever com `fichas`/`entities`, `ligacoes`/`relations`, `linhaDoTempo`/`events`,
 * `historias`/`stories` e as outras partes. `null` quando não parece um mundo (o "Trazer de outro app" tenta os outros
 * formatos).
 */
export function readWorldJson(data: unknown): WorldPlan | null {
  if (!isObj(data)) return null
  const o = data
  if (typeof o.schemaVersion === 'number' && isObj(o.universe)) {
    try {
      const plan = readWorldJson(exportWorldJson(migrate(o).universe))
      return plan ? { ...plan, fromBackup: true } : null
    } catch {
      return null
    }
  }
  const raw = {
    fichas: pick(o, 'fichas', 'entities'),
    ligacoes: pick(o, 'ligacoes', 'ligações', 'relations', 'relacoes', 'relações'),
    linhaDoTempo: pick(o, 'linhaDoTempo', 'eventos', 'events', 'timeline'),
    quemE: pick(o, 'quemE', 'quemÉ', 'whoIs'),
    historias: pick(o, 'historias', 'histórias', 'stories', 'livros', 'books'),
    cenasSoltas: pick(o, 'cenasSoltas', 'cenas', 'scenes'),
    pistas: pick(o, 'pistasEMisterios', 'pontasSoltas', 'pistasEMistérios', 'misterios', 'mistérios', 'seeds', 'mysteries'),
    fatos: pick(o, 'fatos', 'facts'),
    bestiario: pick(o, 'bestiario', 'bestiário', 'monstros', 'monsters', 'bestiary'),
    tabelas: pick(o, 'tabelas', 'tables'),
    tabuleiros: pick(o, 'tabuleiros', 'boards'),
  }
  if (o.formato !== WORLD_FORMAT && !Object.values(raw).some(Array.isArray)) return null
  const plan: WorldPlan = {
    mundo: readMundo(o.mundo),
    fichas: objects(raw.fichas).map(readFicha).filter(defined),
    ligacoes: objects(raw.ligacoes).map(readLigacao).filter(defined),
    linhaDoTempo: objects(raw.linhaDoTempo).map(readEvento).filter(defined),
    quemE: objects(raw.quemE)
      .map((q) => ({ nome: str(pick(q, 'nome', 'name')), tipo: textOr(pick(q, 'tipo', 'kind')), valePara: list(pick(q, 'valePara', 'appliesTo', 'para')) }))
      .filter((q) => q.nome),
    historias: objects(raw.historias).map(readHistoria).filter(defined),
    cenasSoltas: scenesIn(raw.cenasSoltas),
    pistas: objects(raw.pistas).map(readPista).filter(defined),
    fatos: objects(raw.fatos).map(readFato).filter(defined),
    bestiario: objects(raw.bestiario).map(readMonstro).filter(defined),
    tabelas: objects(raw.tabelas).map(readTabela).filter(defined),
    tabuleiros: objects(raw.tabuleiros).map(readTabuleiro).filter(defined),
    fromBackup: false,
  }
  const parts = [plan.fichas, plan.ligacoes, plan.linhaDoTempo, plan.quemE, plan.historias, plan.cenasSoltas, plan.pistas, plan.fatos, plan.bestiario, plan.tabelas, plan.tabuleiros]
  return parts.some((l) => l.length) ? plan : null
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

/** Um valor de uma lista fixa, pelo id, pelo nome que o app mostra ("Em revisão" → revisao) ou por uma palavra em inglês. */
function enumOf<T extends string>(raw: string | undefined, ids: readonly T[], labels: Record<T, string>, english: [RegExp, T][] = []): T | undefined {
  const t = norm(raw ?? '')
  if (!t) return undefined
  return ids.find((id) => norm(id) === t || norm(labels[id]) === t || norm(labels[id]).split(' ')[0] === t) ?? english.find(([re]) => re.test(t))?.[1]
}

const sceneStatusOf = (raw?: string) =>
  enumOf<SceneStatus>(raw, SCENE_STATUSES, SCENE_STATUS_LABEL, [
    [/^idea/, 'ideia'],
    [/^draft/, 'rascunho'],
    [/^(review|revis)/, 'revisao'],
    [/^(done|final|ready)/, 'pronta'],
  ])
const seedStatusOf = (raw?: string) =>
  enumOf<SeedStatus>(raw, SEED_STATUSES, SEED_STATUS_LABEL, [
    [/^open/, 'aberta'],
    [/^partial/, 'parcial'],
    [/^(solved|resolv)/, 'resolvida'],
    [/^abandon/, 'abandonada'],
  ])
const knowledgeOf = (raw?: string): KnowledgeState =>
  enumOf<KnowledgeState>(raw, KNOWLEDGE_STATES, KNOWLEDGE_LABEL, [
    [/^suspect/, 'suspeita'],
    [/^believe/, 'acredita'],
    [/^forg/, 'esqueceu'],
  ]) ?? 'sabe'

/** Uma ficha do arquivo, para a lista da prévia: o que vai acontecer com ela. */
export interface WorldItem {
  name: string
  kind: string
  /** nova (vem no arquivo), só com o nome (citada sem ficha), completa (já existe e ganha o que falta) ou igual (já existe e fica como está). */
  status: 'nova' | 'so-nome' | 'completa' | 'igual'
  /** Um nome parecido que já existe (ou vem junto no arquivo): talvez seja a mesma ficha. */
  similarTo?: string
}

export interface WorldReport {
  /** Cada ficha que o arquivo traz ou cita, com o que acontece com ela (para a lista da prévia). */
  items: WorldItem[]
  /** Fichas novas. */
  created: number
  /** Fichas que já existiam e ganharam algo (resumo vazio, campos, apelidos, "Quem é"…). */
  enriched: number
  /** Fichas que já existiam e ficaram como estavam. */
  same: number
  relations: number
  events: number
  /** Histórias e cenas novas. */
  stories: number
  scenes: number
  /** Pistas e mistérios novos. */
  seeds: number
  facts: number
  /** Quem sabe o quê (novos). */
  knowledge: number
  /** "Quem é": itens novos e escolhas novas ("Arin é Elfo"). */
  whoIs: number
  monsters: number
  tables: number
  boards: number
  /** Outras coisas que já existiam e ganharam o que faltava (cenas, histórias, pistas, tabelas, o calendário). */
  filled: number
  /** Nomes citados (em ligações, "fica em", linha do tempo, cenas, fatos) que não são de nenhuma ficha: ficaram de fora (os mais citados primeiro). */
  unknown: string[]
  /** Fichas que nascem só com o nome: citadas no arquivo sem ter a sua entrada em "fichas" (ou opções do "Quem é"). */
  bornEmpty: string[]
  /** O que fica de fora por causa dos nomes que faltam (quando não se cria as fichas). */
  lost: { relations: number; facts: number; knowledge: number }
}

export const emptyWorldReport = (): WorldReport => ({
  items: [],
  created: 0,
  enriched: 0,
  same: 0,
  relations: 0,
  events: 0,
  stories: 0,
  scenes: 0,
  seeds: 0,
  facts: 0,
  knowledge: 0,
  whoIs: 0,
  monsters: 0,
  tables: 0,
  boards: 0,
  filled: 0,
  unknown: [],
  bornEmpty: [],
  lost: { relations: 0, facts: 0, knowledge: 0 },
})

/** Onde um nome é citado, para adivinhar o tipo da ficha que falta. */
type Signal = 'lugar' | 'faccao' | 'personagem' | 'par' | 'outro'

/**
 * Os nomes que o plano cita (fora do "Quem é", que cria as opções sozinho) e que não são de nenhuma ficha, com quantas
 * vezes aparecem e o tipo mais provável: lugar ("fica em", lugar de cena ou de data), facção (o "para" de "membro de"),
 * personagem (ponto de vista, presente, quem sabe, quem diz) ou, citado só em ligações com personagens, personagem também.
 */
function missingNames(plan: WorldPlan, known: (n: string) => string | undefined, kindOfId: (id: string) => string | undefined): { name: string; count: number; kind: string }[] {
  const seen = new Map<string, { name: string; count: number; signals: Map<Signal, number> }>()
  const cite = (n: string | undefined, s: Signal) => {
    const name = n?.trim()
    if (!name || known(name)) return
    const k = norm(name)
    const item = seen.get(k) ?? { name, count: 0, signals: new Map<Signal, number>() }
    item.count++
    item.signals.set(s, (item.signals.get(s) ?? 0) + 1)
    seen.set(k, item)
  }
  const member = new Set([norm(MEMBER_TYPE), norm('membro de'), norm('membra de')])
  // "mora em Seruliem", "nasceu em Vangouver": o outro lado é um lugar.
  const dwelling = /^(mora|moram|vive|vivem|nasceu|nasceram|cresceu|morreu|reside|habita) (em|no|na|nos|nas)$/
  for (const f of plan.fichas) {
    cite(f.ficaEm, 'lugar')
    for (const p of f.poderes ?? []) for (const x of p.deNascenca ?? []) cite(x, 'outro')
  }
  const scenes = [...plan.historias.flatMap((h) => h.cenas), ...plan.cenasSoltas]
  for (const c of scenes) {
    cite(c.pontoDeVista, 'personagem')
    cite(c.lugar, 'lugar')
    for (const x of c.presentes ?? []) cite(x, 'personagem')
  }
  for (const l of plan.ligacoes) {
    const isMember = Boolean(l.lista) || member.has(norm(l.tipo))
    const otherIsPerson = (n: string) => {
      const id = known(n)
      return Boolean(id && kindOfId(id) === 'personagem')
    }
    cite(l.de, otherIsPerson(l.para) ? 'par' : 'outro')
    cite(l.para, isMember ? 'faccao' : dwelling.test(norm(l.tipo)) ? 'lugar' : otherIsPerson(l.de) ? 'par' : 'outro')
    for (const v of l.via ?? []) cite(v.quem, 'personagem')
    cite(l.mascara, 'personagem')
  }
  for (const ev of plan.linhaDoTempo) {
    for (const x of ev.fichas ?? []) cite(x, 'outro')
    cite(ev.lugar, 'lugar')
  }
  for (const p of plan.pistas) for (const x of p.fichas ?? []) cite(x, 'outro')
  for (const f of plan.fatos) {
    cite(f.sobre, 'outro')
    cite(f.quemDiz, 'personagem')
    for (const k of f.quemSabe ?? []) cite(k.quem, 'personagem')
  }
  for (const m of plan.bestiario) cite(m.ficha, 'outro')
  for (const t of plan.tabuleiros) cite(t.lugar, 'lugar')
  const kindFor = (signals: Map<Signal, number>): string => {
    // O sinal mais forte; no empate, lugar e facção (mais certos) antes de personagem.
    const direct = (['lugar', 'faccao', 'personagem'] as const).map((s) => [s, signals.get(s) ?? 0] as const).filter(([, c]) => c > 0)
    if (direct.length) return direct.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
    return signals.get('par') ? 'personagem' : 'conceito'
  }
  return [...seen.values()].sort((a, b) => b.count - a.count).map((x) => ({ name: x.name, count: x.count, kind: kindFor(x.signals) }))
}

/**
 * Põe o mundo no universo sem repetir: fichas pelo nome (ou apelido), ligações pelo par e pelo tipo, eventos pelo título e ano, cenas pelo título.
 * Com `createMissing`, os nomes citados que não são de nenhuma ficha viram fichas só com o nome (o tipo vem de onde aparecem),
 * em vez de deixar de fora o que os cita.
 * Com `skip`, os nomes da lista ficam de fora: a ficha não nasce (nem como "só o nome") e não ganha nada, e o que a cita
 * (ligações, fatos…) cai como se ela não existisse. Serve para desmarcar fichas na prévia.
 */
export function applyWorldJson(
  start: Universe,
  plan: WorldPlan,
  { createMissing = false, skip = [] }: { createMissing?: boolean; skip?: string[] } = {},
): { universe: Universe; report: WorldReport } {
  const from = arrivalStart()
  let u = start
  const report = emptyWorldReport()
  const skipped = new Set(skip.map(norm))
  const itemOf = (name: string, kind: string, status: WorldItem['status']) => report.items.push({ name, kind, status })
  const index = new Map<string, string>()
  const entity = (id: string) => u.entities.find((e) => e.id === id)
  const remember = (e: Entity) => {
    for (const n of [e.name, ...e.aliases]) if (norm(n) && !index.has(norm(n))) index.set(norm(n), e.id)
  }
  u.entities.forEach(remember)
  const find = (n: string | undefined) => (n ? index.get(norm(n)) : undefined)
  const missing = (n: string) => {
    if (!report.unknown.some((x) => norm(x) === norm(n))) report.unknown.push(n)
  }
  /** A ficha pelo nome, avisando se não existe. */
  const ref = (n: string | undefined): string | null => {
    if (!n) return null
    const id = find(n)
    if (!id) missing(n)
    return id ?? null
  }
  const refs = (ns: string[] | undefined) => [...new Set((ns ?? []).map(ref).filter(defined))]
  const created = new Set<string>()
  const matched = new Set<string>()
  const touched = new Set<string>()
  const touch = (id: string) => {
    if (!created.has(id)) touched.add(id)
  }
  const kinds = (ks: string[] | undefined) => [...new Set((ks ?? []).map((k) => kindOf(k, u)))]

  // 0. O mundo: a descrição e o calendário, só se ainda não tem.
  const m = plan.mundo
  if (m) {
    const settings = { ...u.settings }
    let changed = false
    if (!settings.calendarSuffix.trim() && m.calendario?.sufixo) {
      settings.calendarSuffix = m.calendario.sufixo
      changed = true
    }
    if (!settings.calendarMonths.length && m.calendario?.meses?.length) {
      settings.calendarMonths = m.calendario.meses.map((x) => ({ name: x.nome, days: x.dias }))
      changed = true
    }
    const description = !u.description.trim() && m.descricao ? m.descricao : u.description
    if (changed || description !== u.description) {
      u = { ...u, description, settings }
      report.filled++
    }
  }

  // 1. Fichas: as novas entram; as que já existem só ganham o que falta.
  const listsFrom = (ls: WorldJsonLista[]) =>
    ls.map((l) => ({ id: newId(), name: l.nome, accepts: kinds(l.aceita), shared: Object.entries(l.todosTem ?? {}).map(([key, value]) => ({ key, value })) }))
  const gameFrom = (g: WorldJsonFicha['noJogo']) => (g && (g.tracos?.length || Object.keys(g.mods ?? {}).length) ? { traits: g.tracos ?? [], mods: g.mods ?? {} } : undefined)
  const languageFrom = (i: WorldJsonFicha['idioma']) => {
    if (!i) return undefined
    const words = Object.entries(i.palavras ?? {}).map(([word, meaning]) => ({ word, meaning }))
    if (!i.silabas?.length && !i.som && !i.exemplo && !words.length) return undefined
    return { syllables: i.silabas ?? [], sounds: i.som ?? '', example: i.exemplo ?? '', ...(words.length ? { words } : {}) }
  }
  const feastsFrom = (fs: WorldJsonFicha['festas']) =>
    (fs ?? []).map((f) => ({ id: newId(), name: f.nome, ...(defined(f.mes) ? { month: f.mes } : {}), ...(defined(f.dia) ? { day: f.dia } : {}), about: f.sobre ?? '' }))
  /** Marca as exceções (o campo existe na ficha, mesmo vazio: "não tem"). */
  const withExceptions = (fields: Entity['fields'], keys: string[] | undefined): [Entity['fields'], boolean] => {
    let changed = false
    const out = [...fields]
    for (const k of keys ?? []) {
      const i = out.findIndex((f) => norm(f.key) === norm(k))
      if (i < 0) {
        out.push({ key: k, value: '', exception: true })
        changed = true
      } else if (!out[i].exception) {
        out[i] = { ...out[i], exception: true }
        changed = true
      }
    }
    return [out, changed]
  }

  const seen = new Set<string>()
  for (const f of plan.fichas) {
    const key = norm(f.nome)
    if (seen.has(key)) continue
    seen.add(key)
    const fields = Object.entries(f.campos ?? {}).map(([k, v]) => ({ key: k, value: v }))
    const id = find(f.nome)
    // Desmarcada na prévia: nada de criar nem de completar.
    if (skipped.has(key)) continue
    if (!id) {
      const role = roleOf(f.papel)
      const game = gameFrom(f.noJogo)
      const language = languageFrom(f.idioma)
      const feasts = feastsFrom(f.festas)
      const lists = listsFrom(f.listas ?? [])
      const [next, e] = insert(u, 'entities', {
        ...draftEntity(kindOf(f.tipo, u), f.nome),
        summary: f.resumo ?? '',
        description: f.descricao ?? '',
        aliases: (f.apelidos ?? []).filter((a) => norm(a) !== key),
        tags: f.etiquetas ?? [],
        fields: withExceptions(fields, f.excecoes)[0],
        startYear: f.inicio ?? null,
        endYear: f.fim ?? null,
        ...canonOf(f),
        ...(role ? { role } : {}),
        ...(lists.length ? { lists } : {}),
        ...(game ? { game } : {}),
        ...(language ? { language } : {}),
        ...(feasts.length ? { feasts } : {}),
      })
      u = next
      remember(e)
      created.add(e.id)
      report.created++
      itemOf(e.name, e.kind, 'nova')
      continue
    }
    matched.add(id)
    const e = entity(id)!
    const changes: Partial<Entity> = {}
    if (!e.summary.trim() && f.resumo) changes.summary = f.resumo
    if (!e.description.trim() && f.descricao) changes.description = f.descricao
    const aliases = (f.apelidos ?? []).filter((a) => norm(a) !== norm(e.name) && !e.aliases.some((x) => norm(x) === norm(a)))
    if (aliases.length) changes.aliases = [...e.aliases, ...aliases]
    const tags = (f.etiquetas ?? []).filter((t) => !e.tags.some((x) => norm(x) === norm(t)))
    if (tags.length) changes.tags = [...e.tags, ...tags]
    let fieldsChanged = false
    const filledFields = e.fields.map((x) => {
      const v = x.value.trim() ? undefined : fields.find((g) => norm(g.key) === norm(x.key))?.value
      if (v) fieldsChanged = true
      return v ? { ...x, value: v } : x
    })
    for (const g of fields) {
      if (!filledFields.some((x) => norm(x.key) === norm(g.key))) {
        filledFields.push(g)
        fieldsChanged = true
      }
    }
    const [nextFields, exceptionsChanged] = withExceptions(filledFields, f.excecoes)
    if (fieldsChanged || exceptionsChanged) changes.fields = nextFields
    if (e.startYear === null && f.inicio !== undefined) changes.startYear = f.inicio
    if (e.endYear === null && f.fim !== undefined) changes.endYear = f.fim
    const role = roleOf(f.papel)
    if (!e.role && role) changes.role = role
    const sharedFor = new Map((f.listas ?? []).map((l) => [norm(l.nome), l.todosTem ?? {}]))
    const keptLists = listsOf(e).map((l) => {
      const shared = sharedFor.get(norm(l.name))
      return !l.shared.length && shared && Object.keys(shared).length ? { ...l, shared: Object.entries(shared).map(([k, v]) => ({ key: k, value: v })) } : l
    })
    const newLists = listsFrom((f.listas ?? []).filter((l) => !listsOf(e).some((x) => norm(x.name) === norm(l.nome))))
    if (newLists.length || keptLists.some((l, i) => l !== listsOf(e)[i])) changes.lists = [...keptLists, ...newLists]
    const game = !e.game ? gameFrom(f.noJogo) : undefined
    if (game) changes.game = game
    const language = !e.language ? languageFrom(f.idioma) : undefined
    if (language) changes.language = language
    const feasts = !e.feasts?.length ? feastsFrom(f.festas) : []
    if (feasts.length) changes.feasts = feasts
    if (Object.keys(changes).length) {
      u = patch(u, 'entities', id, changes)
      for (const a of aliases) if (!index.has(norm(a))) index.set(norm(a), id)
      touch(id)
    }
    // O nome do arquivo (a chave de `skip`), mesmo quando a ficha que já existe foi achada por um apelido.
    itemOf(f.nome, e.kind, Object.keys(changes).length ? 'completa' : 'igual')
  }

  // 1b. Os nomes citados sem ficha (o protagonista que a IA esqueceu, a parte 2 que ainda não veio): com `createMissing`,
  // nascem só com o nome; sem, o que os cita fica de fora (e o aviso diz quanto). Os mais citados primeiro.
  const absent = missingNames(plan, find, (id) => entity(id)?.kind)
  if (createMissing) {
    for (const m of absent) {
      if (skipped.has(norm(m.name))) continue
      const [next, e] = insert(u, 'entities', draftEntity(m.kind, m.name))
      u = next
      remember(e)
      created.add(e.id)
      report.created++
      report.bornEmpty.push(m.name)
      itemOf(m.name, m.kind, 'so-nome')
    }
  }

  // 2. Onde cada uma fica (só para quem ainda não fica em lugar nenhum).
  for (const f of plan.fichas) {
    if (!f.ficaEm) continue
    const child = find(f.nome)
    const parent = ref(f.ficaEm)
    const e = child ? entity(child) : undefined
    if (parent && e && !e.parentId && parent !== e.id) {
      u = patch(u, 'entities', e.id, { parentId: parent })
      touch(e.id)
    }
  }

  // 3. Poderes (numa ficha que ainda não tem nenhum): "pede" aponta para os da mesma ficha.
  for (const f of plan.fichas) {
    const powers = f.poderes ?? []
    const id = find(f.nome)
    const e = id ? entity(id) : undefined
    if (!powers.length || !e || e.nodes?.length) continue
    const ids = new Map<string, string>()
    for (const p of powers) if (!ids.has(norm(p.nome))) ids.set(norm(p.nome), newId())
    const nodes = [...ids.entries()].map(([k, nodeId]) => {
      const p = powers.find((x) => norm(x.nome) === k)!
      const innate = refs(p.deNascenca)
      return {
        id: nodeId,
        name: p.nome,
        ...(p.resumo ? { summary: p.resumo } : {}),
        requires: (p.pede ?? []).map((n) => ids.get(norm(n))).filter((x): x is string => !!x && x !== nodeId),
        ...(p.custo ? { cost: p.custo } : {}),
        ...(innate.length ? { innate } : {}),
      }
    })
    u = patch(u, 'entities', e.id, { nodes })
    touch(e.id)
  }

  // 4. "Quem é": os itens, as escolhas de cada ficha e o que cada opção passa.
  const definerNamed = (n: string) => definersOf(u).find((d) => norm(d.name) === norm(n))
  const ensureDefiner = (n: string, kind: string | undefined, appliesTo: string[]): Definer => {
    const found = definerNamed(n)
    if (!found) {
      const d: Definer = { id: newId(), name: n.trim(), kind: kind ? kindOf(kind, u) : kindForName(n), appliesTo: [...new Set(appliesTo)] }
      u = { ...u, settings: { ...u.settings, definers: [...definersOf(u), d] } }
      report.whoIs++
      return d
    }
    const more = appliesTo.filter((k) => !found.appliesTo.includes(k))
    if (!more.length) return found
    u = updateDefiner(u, found.id, { appliesTo: [...found.appliesTo, ...more] })
    return definerNamed(n)!
  }
  for (const q of plan.quemE) ensureDefiner(q.nome, q.tipo, kinds(q.valePara))
  for (const f of plan.fichas) {
    const id = find(f.nome)
    if (!id) continue
    for (const [item, optionName] of Object.entries(f.quemE ?? {})) {
      const d = ensureDefiner(item, undefined, [entity(id)!.kind])
      if (chosenOf(u, id, d)) continue
      let optionId = u.entities.find((x) => x.kind === d.kind && [x.name, ...x.aliases].some((n) => norm(n) === norm(optionName)))?.id ?? find(optionName)
      if (!optionId) {
        if (skipped.has(norm(optionName))) continue
        const [next, option] = insert(u, 'entities', draftEntity(d.kind, optionName))
        u = next
        remember(option)
        created.add(option.id)
        report.created++
        report.bornEmpty.push(optionName)
        itemOf(optionName, d.kind, 'so-nome')
        optionId = option.id
      }
      if (optionId === id) continue
      u = choose(u, id, d, optionId)
      touch(id)
      report.whoIs++
    }
  }
  for (const f of plan.fichas) {
    const pass = Object.entries(f.passa ?? {})
    const id = find(f.nome)
    const e = id ? entity(id) : undefined
    if (!pass.length || !e) continue
    // Sem um item com o tipo desta ficha, nasce um ("Espécie", para personagens): é para isso que serve o "passa".
    const d = definersOf(u).find((x) => x.kind === e.kind) ?? ensureDefiner(KIND_LABEL[e.kind] ?? e.kind, e.kind, ['personagem'])
    const current = passesOf(e, d)
    const add = pass.filter(([k]) => !current.some((c) => norm(c.key) === norm(k)))
    if (!add.length) continue
    u = setPasses(u, e.id, d, [...current, ...add.map(([k, v]) => ({ key: k, value: v }))])
    touch(e.id)
  }

  // 5. Histórias e cenas: a cena é a mesma pelo título (dentro da história); sem título, pelo texto.
  const used = new Set<string>()
  const untitled = (t: string) => !norm(t) || norm(t) === norm(DEFAULT_SCENE_TITLE)
  const putScenes = (storyId: string | null, cenas: WorldJsonCena[]) => {
    for (const c of cenas) {
      const doc = c.texto ? sceneDocIn(c.texto) : null
      const text = doc ? docText(doc) : ''
      const found = u.scenes.find(
        (s) =>
          s.storyId === storyId &&
          !used.has(s.id) &&
          (untitled(c.titulo) ? untitled(s.title) && norm(s.text) === norm(text) && norm(s.synopsis) === norm(c.sinopse ?? '') : norm(s.title) === norm(c.titulo)),
      )
      const pov = ref(c.pontoDeVista)
      const place = ref(c.lugar)
      const present = refs(c.presentes)
      const date = defined(c.ano) ? { year: c.ano, day: c.dia ?? null } : null
      if (!found) {
        const [next, s] = addScene(u, storyId, c.titulo || DEFAULT_SCENE_TITLE)
        const status = sceneStatusOf(c.situacao)
        u = updateScene(next, s.id, {
          ...(doc ? { doc, text } : {}),
          synopsis: c.sinopse ?? '',
          ...(status ? { status } : {}),
          povId: pov,
          placeId: place,
          date,
          presentIds: present,
          want: c.quer ?? '',
          obstacle: c.obstaculo ?? '',
          outcome: c.desfecho ?? '',
          notes: c.notas ?? '',
        })
        used.add(s.id)
        report.scenes++
        continue
      }
      used.add(found.id)
      const ch: Partial<Scene> = {}
      if (!found.text.trim() && doc && text.trim()) Object.assign(ch, { doc, text })
      if (!found.synopsis.trim() && c.sinopse) ch.synopsis = c.sinopse
      if (!found.povId && pov) ch.povId = pov
      if (!found.placeId && place) ch.placeId = place
      if (!found.date && date) ch.date = date
      const more = present.filter((x) => !found.presentIds.includes(x))
      if (more.length) ch.presentIds = [...found.presentIds, ...more]
      if (!found.want.trim() && c.quer) ch.want = c.quer
      if (!found.obstacle.trim() && c.obstaculo) ch.obstacle = c.obstaculo
      if (!found.outcome.trim() && c.desfecho) ch.outcome = c.desfecho
      if (!found.notes.trim() && c.notas) ch.notes = c.notas
      if (Object.keys(ch).length) {
        u = updateScene(u, found.id, ch)
        report.filled++
      }
    }
  }
  for (const h of plan.historias) {
    let story = u.stories.find((s) => norm(s.title) === norm(h.titulo))
    if (!story) {
      ;[u, story] = addStory(u, h.titulo)
      if (h.sinopse) u = patch(u, 'stories', story.id, { synopsis: h.sinopse })
      report.stories++
    } else if (!story.synopsis.trim() && h.sinopse) {
      u = patch(u, 'stories', story.id, { synopsis: h.sinopse })
      report.filled++
    }
    putScenes(story.id, h.cenas)
  }
  putScenes(null, plan.cenasSoltas)

  /** A cena pelo título ("Prólogo") ou com a história antes ("Livro 1 › Prólogo"). Sem achar, fica sem cena. */
  const findScene = (label: string | undefined): string | null => {
    if (!label) return null
    const byTitle = (pool: Scene[], t: string) => pool.find((s) => norm(sceneTitle(s)) === norm(t)) ?? pool.find((s) => norm(s.title) === norm(t))
    const cut = label.lastIndexOf(' › ')
    if (cut > 0) {
      const story = u.stories.find((s) => norm(s.title) === norm(label.slice(0, cut)))
      const hit = story ? byTitle(u.scenes.filter((s) => s.storyId === story.id), label.slice(cut + 3)) : undefined
      if (hit) return hit.id
    }
    return byTitle(u.scenes, label)?.id ?? null
  }

  // Fichas que o leitor só conhece a partir de uma cena (só as que ainda não têm essa marca).
  for (const f of plan.fichas) {
    const id = find(f.nome)
    const e = id ? entity(id) : undefined
    const sceneId = f.revelaEm ? findScene(f.revelaEm) : null
    if (!e || e.reveal || !sceneId) continue
    u = patch(u, 'entities', e.id, { reveal: { sceneId } })
    touch(e.id)
  }

  // 6. Ligações (sem repetir a mesma, entre as mesmas fichas e no mesmo tempo; as de lista, pela lista).
  const scopeKey = (s: Relation['scope']) => (s.kind === 'geral' ? 'geral' : [s.kind, s.fromYear, s.toYear, [...s.storyIds].sort(), [...s.sceneIds].sort()].join('|'))
  for (const l of plan.ligacoes) {
    const from = ref(l.de)
    const to = ref(l.para)
    if (!from || !to) report.lost.relations++
    if (!from || !to || from === to) continue
    const type = l.tipo || (l.lista ? MEMBER_TYPE : 'ligado a')
    let listId: string | undefined
    if (l.lista) {
      const listName = l.lista
      const owner = entity(to)!
      listId = listsOf(owner).find((x) => norm(x.name) === norm(listName))?.id
      if (!listId) {
        const [list] = listsFrom([{ nome: listName }])
        u = patch(u, 'entities', to, { lists: [...listsOf(owner), list] })
        listId = list.id
        touch(to)
      }
      if (u.relations.some((r) => r.fromId === from && r.toId === to && r.listId === listId)) continue
      const plain = u.relations.find((r) => r.fromId === from && r.toId === to && !r.listId && norm(r.type) === norm(type))
      if (plain) {
        u = patch(u, 'relations', plain.id, { listId, ...(l.papel && !plain.role ? { role: l.papel } : {}) })
        report.filled++
        continue
      }
    }
    const sceneIds = (l.cenas ?? []).map(findScene).filter(defined)
    const storyIds = (l.historias ?? []).map((t) => u.stories.find((s) => norm(s.title) === norm(t))?.id).filter(defined)
    const scope = sceneIds.length
      ? { kind: 'cenas' as const, fromYear: null, toYear: null, storyIds: [], sceneIds }
      : storyIds.length
        ? { kind: 'historia' as const, fromYear: null, toYear: null, storyIds, sceneIds: [] }
        : l.desde !== undefined || l.ate !== undefined
          ? { kind: 'periodo' as const, fromYear: l.desde ?? null, toYear: l.ate ?? null, storyIds: [], sceneIds: [] }
          : undefined
    // A mesma ligação em outro tempo ("governa" no livro 1 e de novo no livro 2) é outra ligação.
    const when = scopeKey(scope ?? GENERAL_SCOPE)
    if (!listId && u.relations.some((r) => r.fromId === from && r.toId === to && norm(r.type) === norm(type) && scopeKey(r.scope) === when)) continue
    const via = (l.via ?? []).flatMap((v) => {
      const entityId = ref(v.quem)
      return entityId ? [{ entityId, role: v.papel }] : []
    })
    const revealScene = l.revelaEm ? findScene(l.revelaEm) : null
    const mask = l.mascara ? ref(l.mascara) : null
    u = insert(u, 'relations', {
      ...draftRelation(from, to, type),
      note: l.nota ?? '',
      ...(revealScene ? { reveal: { sceneId: revealScene, maskId: mask } } : {}),
      ...(scope ? { scope } : {}),
      ...(via.length ? { via } : {}),
      ...(listId ? { listId } : {}),
      ...(l.papel ? { role: l.papel } : {}),
      ...canonOf(l),
    })[0]
    report.relations++
  }

  // 7. Linha do tempo (sem repetir título e ano) e, depois, as causas.
  const eventId = (title: string) => u.events.find((ev) => norm(ev.title) === norm(title))?.id
  for (const ev of plan.linhaDoTempo) {
    if (u.events.some((x) => norm(x.title) === norm(ev.titulo) && x.year === ev.ano)) continue
    u = insert(u, 'events', {
      ...draftEvent(ev.titulo, ev.ano),
      kind: ev.era ? 'era' : 'evento',
      endYear: ev.ate ?? null,
      description: ev.descricao ?? '',
      entityIds: refs(ev.fichas),
      placeId: ref(ev.lugar),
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

  // 8. Pistas e mistérios (pelo título): os que já existem ganham o que falta, e as pistas que ainda não têm.
  for (const p of plan.pistas) {
    const entityIds = refs(p.fichas)
    const setup = findScene(p.preparadaEm)
    const payoff = findScene(p.pagaEm)
    const clues = (p.pistas ?? []).map((c) => ({ id: newId(), text: c.texto, sceneId: findScene(c.cena) }))
    const found = u.seeds.find((s) => norm(s.title) === norm(p.titulo))
    if (!found) {
      const kind = /^(mist|myst)/.test(norm(p.tipo ?? '')) || (!p.tipo && clues.length) ? 'misterio' : 'semente'
      u = insert(u, 'seeds', {
        ...draftSeed(p.titulo, kind),
        description: p.descricao ?? '',
        status: seedStatusOf(p.situacao) ?? 'aberta',
        setupSceneId: setup,
        payoffSceneId: payoff,
        entityIds,
        clues,
      })[0]
      report.seeds++
      continue
    }
    const ch: Partial<typeof found> = {}
    if (!found.description.trim() && p.descricao) ch.description = p.descricao
    if (!found.setupSceneId && setup) ch.setupSceneId = setup
    if (!found.payoffSceneId && payoff) ch.payoffSceneId = payoff
    const moreIds = entityIds.filter((x) => !found.entityIds.includes(x))
    if (moreIds.length) ch.entityIds = [...found.entityIds, ...moreIds]
    const moreClues = clues.filter((c) => !found.clues.some((x) => norm(x.text) === norm(c.text)))
    if (moreClues.length) ch.clues = [...found.clues, ...moreClues]
    if (Object.keys(ch).length) {
      u = patch(u, 'seeds', found.id, ch)
      report.filled++
    }
  }

  // 9. Fatos (sobre quem, o quê e o valor) e quem sabe cada um.
  const nameOf = (id: string) => entity(id)?.name ?? ''
  for (const f of plan.fatos) {
    const subject = f.sobre ? find(f.sobre) : null
    if (f.sobre && !subject) {
      missing(f.sobre)
      report.lost.facts++
      report.lost.knowledge += (f.quemSabe ?? []).length
      continue
    }
    const object = f.valor ? find(f.valor) : undefined
    let fact = u.facts.find(
      (x) =>
        x.subjectId === (subject ?? null) &&
        norm(x.predicate) === norm(f.fato) &&
        (x.objectId ? (object ? x.objectId === object : norm(nameOf(x.objectId)) === norm(f.valor)) : norm(x.value) === norm(f.valor)),
    )
    if (!fact) {
      ;[u, fact] = insert(
        u,
        'facts',
        draftFact({
          subjectId: subject ?? null,
          predicate: f.fato,
          value: object ? '' : f.valor,
          objectId: object ?? null,
          speakerId: ref(f.quemDiz),
          sourceSceneId: findScene(f.cena),
          quote: f.trecho ?? '',
          note: f.nota ?? '',
          ...canonOf(f),
        }),
      )
      report.facts++
    }
    const factId = fact.id
    for (const k of f.quemSabe ?? []) {
      const holder = ref(k.quem)
      if (!holder) report.lost.knowledge++
      if (!holder || u.knowledge.some((x) => x.holderId === holder && x.factId === factId)) continue
      u = insert(u, 'knowledge', { ...draftKnowledge(holder, factId), state: knowledgeOf(k.como), sinceSceneId: findScene(k.desde), note: k.nota ?? '' })[0]
      report.knowledge++
    }
  }

  // 10. Bestiário (pelo nome) e tabelas (pelo nome; as que já existem ganham os itens que faltam).
  for (const mo of plan.bestiario) {
    if (u.monsters.some((x) => norm(x.name) === norm(mo.nome))) continue
    const entityId = ref(mo.ficha)
    u = insert(u, 'monsters', {
      name: mo.nome,
      hp: mo.vida ?? 10,
      defense: mo.defesa ?? null,
      initiative: mo.iniciativa ?? 0,
      attacks: (mo.ataques ?? []).map((a) => ({ id: newId(), name: a.nome || 'Ataque', bonus: a.bonus ?? 0, damage: a.dano ?? '', critical: a.critico ?? '', ...(a.alcance && a.alcance >= 1 ? { reach: Math.min(99, Math.round(a.alcance)) } : {}) })),
      notes: mo.notas ?? '',
      ...(entityId ? { entityId } : {}),
      ...(mo.tipo ? { type: mo.tipo } : {}),
      ...(defined(mo.nivel) ? { level: mo.nivel } : {}),
      ...(mo.tracos?.length ? { traits: mo.tracos } : {}),
      ...(mo.mods && Object.keys(mo.mods).length ? { mods: mo.mods } : {}),
    })[0]
    report.monsters++
  }
  for (const t of plan.tabelas) {
    const found = u.tables.find((x) => norm(x.name) === norm(t.nome))
    if (!found) {
      u = insert(u, 'tables', { name: t.nome, entries: t.itens })[0]
      report.tables++
      continue
    }
    const more = t.itens.filter((i) => !found.entries.some((x) => norm(x) === norm(i)))
    if (more.length) {
      u = patch(u, 'tables', found.id, { entries: [...found.entries, ...more] })
      report.filled++
    }
  }

  // Tabuleiros (pelo nome): um que já existe fica como está.
  for (const t of plan.tabuleiros) {
    if (u.boards.some((x) => norm(x.name) === norm(t.nome))) continue
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < t.largura && y < t.altura
    const placeId = ref(t.lugar)
    u = insert(u, 'boards', {
      name: t.nome,
      w: t.largura,
      h: t.altura,
      floor: FLOORS.find((f) => f === t.chao) ?? 'grama',
      things: (t.obstaculos ?? []).filter((o) => inside(o.coluna, o.linha)).map((o) => ({ x: o.coluna, y: o.linha, kind: THINGS.find((k) => k === o.tipo) ?? 'pedra', block: o.fecha })),
      dark: (t.escondido ?? []).filter(([x, y]) => inside(x, y)).map(([x, y]) => ({ x, y })),
      placeId: placeId ?? null,
    })[0]
    report.boards++
  }

  report.enriched = touched.size
  report.same = [...matched].filter((id) => !touched.has(id)).length
  // Nomes parecidos: uma ficha nova ou só com o nome que lembra uma que já existe (ou outra do mesmo arquivo).
  const known = [...start.entities.flatMap((e) => [e.name, ...e.aliases]), ...report.items.map((i) => i.name)]
  for (const item of report.items) {
    if (item.status !== 'nova' && item.status !== 'so-nome') continue
    const like = similarTo(item.name, known)
    if (like) item.similarTo = like
  }
  // Os que ficaram de fora, na ordem dos mais citados (o protagonista esquecido aparece primeiro).
  const rank = new Map(absent.map((m, i) => [norm(m.name), i]))
  report.unknown.sort((a, b) => (rank.get(norm(a)) ?? Infinity) - (rank.get(norm(b)) ?? Infinity))
  return { universe: markArrival(start, u, from), report }
}

// ---------------------------------------------------------------------------
// Ler o texto (de um arquivo ou colado da resposta de uma IA)

export type WorldText = { ok: true; data: unknown } | { ok: false; problem: 'cortado' | 'invalido'; line?: number }

/** Tira as vírgulas que sobram antes de "}" ou "]" (fora dos textos): um erro comum de IA e de quem escreve à mão. */
function dropTrailingCommas(t: string): string {
  let out = ''
  let inString = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (inString) {
      out += c
      if (c === '\\') {
        out += t[i + 1] ?? ''
        i++
      } else if (c === '"') inString = false
      continue
    }
    if (c === '"') inString = true
    if (c === ',') {
      let j = i + 1
      while (j < t.length && /\s/.test(t[j])) j++
      if (t[j] === '}' || t[j] === ']') continue
    }
    out += c
  }
  return out
}

/** O JSON acaba no meio? (chaves ou colchetes abertos, ou um texto sem fim). */
function looksCut(t: string): boolean {
  let depth = 0
  let inString = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (inString) {
      if (c === '\\') i++
      else if (c === '"') inString = false
    } else if (c === '"') inString = true
    else if (c === '{' || c === '[') depth++
    else if (c === '}' || c === ']') depth--
  }
  return inString || depth > 0
}

/**
 * Lê o JSON de um mundo como vem de uma IA ou de um arquivo: aceita a cerca de código (```json … ```), texto antes e
 * depois e vírgula sobrando. Quando não dá, diz se o texto acaba no meio (a resposta da IA parou) ou a linha do erro.
 */
export function parseWorldText(text: string): WorldText {
  let t = text.replace(/^\uFEFF/, '')
  // Linhas antes do que é lido (a conversa e a linha da cerca), para o aviso dizer a linha que a pessoa vê.
  let skipped = 0
  const fence = /```[a-zA-Z]*[^\S\n]*\n([\s\S]*?)(?:```|$)/.exec(t)
  if (fence && /[{[]/.test(fence[1])) {
    skipped = t.slice(0, fence.index).split('\n').length
    t = fence[1]
  }
  const start = t.search(/[{[]/)
  if (start < 0) return { ok: false, problem: 'invalido' }
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'))
  const body = end > start ? t.slice(start, end + 1) : t.slice(start)
  for (const candidate of [body, dropTrailingCommas(body)]) {
    try {
      return { ok: true, data: JSON.parse(candidate) }
    } catch {
      // tenta o próximo
    }
  }
  if (looksCut(t.slice(start))) return { ok: false, problem: 'cortado' }
  let line: number | undefined
  // Tirar vírgulas não muda as linhas: a posição do erro vale no texto lido.
  const read = dropTrailingCommas(body)
  try {
    JSON.parse(read)
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    const byLine = /line (\d+)/.exec(msg)
    const byPos = /position (\d+)/.exec(msg)
    const before = skipped + t.slice(0, start).split('\n').length - 1
    if (byLine) line = before + Number(byLine[1])
    else if (byPos) line = before + read.slice(0, Number(byPos[1])).split('\n').length
  }
  return { ok: false, problem: 'invalido', ...(line ? { line } : {}) }
}

// ---------------------------------------------------------------------------
// O pedido para uma IA

const EXAMPLE: Omit<WorldJson, 'mundo'> = {
  formato: WORLD_FORMAT,
  versao: 1,
  fichas: [
    { nome: 'Mira', tipo: 'personagem', papel: 'protagonista', resumo: 'Faroleira que ouve a maré.', apelidos: ['A Faroleira'], campos: { Idade: '19' }, ficaEm: 'Porto Sal', inicio: 1180, quemE: { Espécie: 'Tritã' } },
    { nome: 'Tritã', tipo: 'especie', resumo: 'Povo do mar que respira no ar.', passa: { Pele: 'escamas nos braços' } },
    { nome: 'Porto Sal', tipo: 'lugar', resumo: 'Cidade de contrabandistas no fim do mar.', ficaEm: 'Reino de Ostria' },
    { nome: 'Reino de Ostria', tipo: 'reino', resumo: 'Reino em ruínas.' },
    { nome: 'Ordem da Maré', tipo: 'faccao', resumo: 'Guardiões dos faróis.' },
  ],
  ligacoes: [{ de: 'Mira', para: 'Ordem da Maré', tipo: 'membro de', desde: 1195 }],
  linhaDoTempo: [{ titulo: 'A Grande Maré', ano: 1199, descricao: 'O mar engoliu o porto velho.', fichas: ['Mira'], lugar: 'Porto Sal', importancia: 3 }],
  historias: [
    {
      titulo: 'O Farol Apagado',
      sinopse: 'Mira descobre quem apagou o farol na noite da Grande Maré.',
      cenas: [
        { titulo: 'A noite da maré', sinopse: 'O farol se apaga e o porto afunda.', pontoDeVista: 'Mira', lugar: 'Porto Sal', presentes: ['Mira'] },
        { titulo: 'O bilhete na areia', sinopse: 'Mira acha um bilhete com o selo da Ordem.', pontoDeVista: 'Mira' },
      ],
    },
  ],
  pistasEMisterios: [{ titulo: 'Quem apagou o farol?', tipo: 'misterio', pistas: [{ texto: 'O selo da Ordem no bilhete', cena: 'O bilhete na areia' }] }],
  fatos: [{ sobre: 'Ordem da Maré', fato: 'apagou', valor: 'o farol de Porto Sal', segredo: true, quemSabe: [{ quem: 'Mira', como: 'suspeita', desde: 'O bilhete na areia' }] }],
}

/**
 * O arquivo-modelo para baixar e editar: o formato inteiro com um mundinho de exemplo (mesmos nomes do pedido para a IA).
 * "_leia-me" explica o arquivo e é ignorado ao trazer; o que não for usar, é só apagar.
 */
export function worldJsonModel(): Record<string, unknown> {
  const { formato, versao, ...partes } = EXAMPLE
  return {
    formato,
    versao,
    '_leia-me': [
      'Modelo do Papirus. Troque os exemplos pelo seu mundo e traga o arquivo (ou cole o texto) em "Trazer de outro app" > "Mundo em JSON".',
      'Só "fichas" é necessário; apague as partes que não for usar (ligacoes, linhaDoTempo, historias, pistasEMisterios, fatos, bestiario, tabelas, quemE).',
      'Os nomes ligam as coisas: em "ligacoes", "de" e "para" são nomes de fichas; as cenas são citadas pelo título.',
      'Todo nome citado (em ligacoes, ficaEm, cenas, fatos) precisa ter a sua ficha em "fichas", escrito sempre igual; se faltar, o app oferece criar a ficha só com o nome.',
      'Relações entre fichas vão em "ligacoes" (não em "campos"); "desde" e "ate" dizem quando a ligação vale.',
      'Trazer duas vezes não repete nada, e o que já está escrito no universo nunca é trocado.',
      '"segredo": true marca o que o leitor não deve ver; "verdade" aceita rumor, lenda, disputado, falso ou desconhecido.',
    ],
    mundo: { nome: 'Meu mundo', descricao: 'Uma frase sobre o mundo.' },
    ...partes,
    quemE: [{ nome: 'Espécie', tipo: 'especie', valePara: ['personagem'] }],
    bestiario: [{ nome: 'Enguia da névoa', vida: 12, defesa: 13, iniciativa: 2, ataques: [{ nome: 'Mordida', bonus: 4, dano: '1d6+2' }], ficha: 'Tritã' }],
    tabelas: [{ nome: 'Rumores do porto', itens: ['A Ordem mente', 'O farol tem dono'] }],
  }
}

/** O texto para colar numa IA: o formato, um exemplo e (sem os segredos) os nomes que já existem, para ela ligar a eles. */
export function worldJsonPrompt(u: Universe): string {
  const names = u.entities.filter((e) => e.canon !== 'secreto' && e.name.trim()).map((e) => e.name)
  return [
    'Crie fichas para o meu mundo de ficção: [DESCREVA AQUI O MUNDO, OU O QUE QUER CRIAR].',
    '',
    'Responda só com um JSON, sem nada antes ou depois, neste formato (o app Papirus lê e cria as fichas, as ligações, a linha do tempo e, se houver, o roteiro, os mistérios e os fatos):',
    JSON.stringify(EXAMPLE, null, 2),
    '',
    'Regras:',
    '- Toda ficha citada em qualquer parte (ligacoes, ficaEm, quemE, cenas, fatos, pistas) precisa ter a sua entrada em "fichas", inclusive o protagonista e os grupos. Antes de responder, confira nome por nome.',
    '- Escreva cada nome sempre igual (mesma grafia e acentos) no arquivo todo; outros jeitos de chamar vão em "apelidos".',
    `- "tipo" é um destes: ${ENTITY_KINDS.join(', ')} (ou outro nome, se nenhum servir).`,
    '- "papel" (opcional, só para personagens): protagonista, antagonista, secundario ou figurante.',
    '- Relações entre fichas (família, amizade, grupo, rivalidade, quem serve a quem) vão em "ligacoes", não em "campos" nem só no resumo. "de" e "para" são nomes de fichas; "tipo" é a ligação em poucas palavras ("irmã de", "membro de", "rival de").',
    '- Se uma ligação muda com a história, diga quando vale: "desde" e "ate" (anos) ou "historias" (títulos das histórias).',
    '- "ficaEm" é o nome do lugar (ou reino) onde a ficha fica.',
    '- Anos são números do calendário do mundo (negativo vale); "inicio" e "fim" são nascimento/fundação e morte/queda. Sem calendário, deixe os anos de fora.',
    '- "resumo": uma ou duas frases sobre o que a ficha é. "campos": características curtas que não mudam ("Idade", "Olhos", "Capital"), com as mesmas chaves para fichas do mesmo tipo; não repita em "campos" o que já está em "quemE".',
    '- "quemE" diz o que define alguém ("Espécie": "Tritã"); a opção também é uma ficha em "fichas", e o "passa" dela é o que todos assim têm.',
    '- "historias" é o roteiro: cada história com as "cenas" em ordem ("pontoDeVista", "lugar" e "presentes" são nomes de fichas). Só escreva "texto" numa cena se eu pedir o texto.',
    '- "pistasEMisterios": "tipo" semente (uma preparação que se paga depois) ou misterio (uma pergunta com "pistas"). Cenas são citadas pelo título.',
    '- "fatos": "sobre" (ficha), "fato" ("é filha de"), "valor" (texto ou nome de ficha) e "quemSabe" ("como": sabe, suspeita, acredita ou esqueceu; "desde": título da cena).',
    '- "segredo": true no que o leitor não deve ver (reviravoltas, identidades escondidas): fica fora da wiki e do link de leitura. "verdade" (opcional), quando não é verdade no mundo: rumor, lenda, disputado, falso ou desconhecido (ideia ainda não decidida).',
    '- Partes que não pedi podem ficar de fora (só "fichas" já basta). Para RPG, "bestiario" traz inimigos com "vida", "defesa", "iniciativa" e "ataques" (nome, bonus, dano como "1d8+2").',
    '- Se não couber numa resposta, divida em partes, cada uma um JSON completo: a parte 1 com todas as fichas; as outras com as ligações, as histórias e o resto. Eu trago as partes nessa ordem.',
    ...(names.length ? ['', `Já existem estas fichas (pode ligar a elas pelo nome, sem repetir): ${names.slice(0, 400).join(', ')}${names.length > 400 ? '…' : ''}.`] : []),
  ].join('\n')
}
