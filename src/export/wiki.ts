import { derivedValue } from '../logic/derivedFields'
import { factSentence } from '../logic/codex'
import { MentionMatcher } from '../logic/detection'
import { readerBook, readerEntities, readerText } from '../logic/reader'
import { entityAt } from '../logic/phases'
import { relationSentence } from '../logic/relations'
import { unmarkReveals } from '../logic/reveals'
import { formatYear, kindLabel, kindPlural, ROLE_LABEL } from '../model/labels'
import type { Entity, Universe, WikiSettings } from '../model/schema'
import { collectionBookId, manuscriptOrder, sceneTitle } from '../model/universe'
import { bookScope, eventBelongs } from '../logic/bookScope'
import { readerCopy, sceneWithoutSecrets } from '../share/readerCopy'
import { coverLook } from '../ui/coverLook'
import { centroid } from '../logic/regions'
import { feastsOf } from '../logic/culture'
import { levelsOf, powersAt, systemsOf } from '../logic/powers'
import { daysText, routeDays } from '../logic/travel'
import { isSample } from '../model/sample'
import { WIKI_JS } from './wikiScript'
import { toneOf, wikiCss } from './wikiStyle'

/**
 * Wiki do mundo: um arquivo HTML só, para mandar a jogadores ou leitores.
 * Nunca leva segredos (fichas, fatos e ligações secretas, trechos [segredo]) nem a Inbox.
 * Com `upTo`, mostra só o que o leitor já sabe até aquela cena (sem spoiler).
 */
export interface WikiOptions {
  /** Imagens das fichas já prontas (referência → data URL), para irem dentro do arquivo. */
  images?: Map<string, string>
  /** As regras @font-face das letras embutidas (`views/wikiFonts.ts`); sem elas, valem as letras do aparelho. */
  fonts?: string
  /** Posição da última cena lida (0 = primeira); `null` = tudo que não é segredo. */
  upTo: number | null
}

interface WikiEntry {
  entity: Entity
  summary: string
  description: string
  fields: { key: string; value: string }[]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const anchor = (id: string) => `f-${id.slice(0, 12)}`
/** A página de um tipo ("Personagens"). */
const kindAnchor = (kind: string) => `g-${kind.replace(/[^\p{L}\p{N}-]+/gu, '-')}`
/** A ordem dos assuntos: primeiro gente e lugares; o que a pessoa criou vem depois, pelo nome. */
const KIND_ORDER = ['personagem', 'lugar', 'reino', 'faccao', 'cultura', 'especie', 'religiao', 'magia', 'artefato', 'documento', 'conceito']

/** Uma ligação vista de uma das pontas: "é sobrinha de" antes do nome da outra ficha, ou "é amigo de Dorothy" depois. */
interface Tie {
  other: string
  before: string
  after: string
}
/**
 * Divide a frase da ligação ("Totó cachorro de Dorothy, com ajuda de X") para virar um cartão da outra ponta.
 * Devolve null quando a frase não é entre as duas fichas (quem está por trás, por exemplo): aí ela sai inteira.
 */
export function tieOf(text: string, from: { id: string; name: string }, to: { id: string; name: string }, self: string): Tie | null {
  if (from.id === to.id || (self !== from.id && self !== to.id) || !text.startsWith(`${from.name} `)) return null
  const rest = text.slice(from.name.length + 1)
  // O nome inteiro, não um pedaço de palavra ("Ali" dentro de "é Aliado de Ali").
  let i = rest.indexOf(to.name)
  while (i >= 0 && (/[\p{L}\p{N}]/u.test(rest[i - 1] ?? '') || /[\p{L}\p{N}]/u.test(rest[i + to.name.length] ?? ''))) i = rest.indexOf(to.name, i + 1)
  if (i < 0) return null
  const verb = rest.slice(0, i).trim()
  // "(Quem é Carne e osso, chefe)": a lista só repete o nome da ficha; o papel fica.
  const own = `Quem é ${to.name}`
  const tail = rest.slice(i + to.name.length).replace(/^\s*\(([^)]*)\)/, (all, list: string) => (list === own ? '' : list.startsWith(`${own}, `) ? ` (${list.slice(own.length + 2)})` : all))
  if (!verb) return null
  return self === from.id ? { other: to.id, before: verb, after: tail.replace(/^[\s,]+/, '') } : { other: from.id, before: '', after: `${verb} ${to.name}${tail}` }
}

const ALL = 'tudo, menos os segredos'

/** A wiki em dados: o mesmo conteúdo do site, para JSON ou texto (sem imagens). */
export interface WikiData {
  formato: 'papirus-wiki'
  versao: 1
  mundo: { nome: string; descricao: string; autor: string }
  recorte: string
  fichas: {
    id: string
    tipo: string
    /** O papel na história (Protagonista, Antagonista…), se a ficha tem. */
    papel: string | null
    /** O tipo no plural, para agrupar ("Personagens"). */
    grupo: string
    nome: string
    apelidos: string[]
    resumo: string
    descricao: string
    campos: { nome: string; valor: string }[]
    ficaEm: string | null
    contem: string[]
    ligacoes: string[]
    fatos: string[]
    linhaDoTempo: string[]
    citadoEm: string[]
    mapas: string[]
    /** Se a ficha é um sistema de poderes: a árvore, nível por nível. */
    arvore?: { nivel: number; poderes: { nome: string; faz: string; custo: string; pede: string[] }[] }[]
    /** Os poderes que o personagem tem até o recorte, com de onde vêm. */
    poderes?: string[]
  }[]
  linhaDoTempo: { quando: string; titulo: string; descricao: string }[]
  mapas: { nome: string; marcadores: { nome: string; x: number; y: number }[] }[]
}

/**
 * Até que cena (posição no manuscrito) vai a wiki do link, escolhida pelo dono no Compartilhar. Sem escolha,
 * ou se a cena escolhida foi apagada, vai tudo (menos os segredos, que nunca saem).
 */
export function linkUpTo(universe: Universe): number | null {
  const id = universe.settings.wiki?.upToScene
  if (!id) return null
  const i = manuscriptOrder(universe).findIndex((s) => s.id === id)
  return i < 0 ? null : i
}

export function buildWiki(universe: Universe, { upTo, images, fonts = '' }: WikiOptions): { html: string; entries: number; data: WikiData } {
  const safe = readerCopy(universe, false)
  const scenes = manuscriptOrder(safe)
  let entries: WikiEntry[]
  let facts: { text: string; ids: string[] }[]
  let relations: { text: string; ids: string[] }[]
  let events: { when: string; year: number; title: string; description: string; ids: string[]; because?: string[] }[]
  if (upTo === null) {
    // A wiki da história toda: cada ficha como termina (com todas as fases).
    entries = safe.entities.map((base) => entityAt(base, scenes.length - 1, scenes)).map((e) => ({
      entity: e,
      summary: unmarkReveals(e.summary),
      description: unmarkReveals(e.description),
      // Campo vazio fica de fora, a não ser que as ligações (ou o nascimento) respondam por ele.
      fields: e.fields
        .map((f) => ({ key: f.key, value: unmarkReveals(f.value).trim() || (f.key.trim() ? (derivedValue(safe, e, f.key, { openOnly: true })?.text ?? '') : '') }))
        .filter((f) => f.key.trim() && f.value.trim()),
    }))
    facts = safe.facts.map((f) => ({ text: factSentence(safe, f), ids: [f.subjectId, f.objectId].filter((x): x is string => Boolean(x)) }))
    relations = safe.relations.map((r) => ({ text: relationSentence(safe, r), ids: [r.fromId, r.toId, ...r.via.map((v) => v.entityId)] }))
    const suffix = safe.settings.calendarSuffix
    events = safe.events.map((ev) => ({
      year: ev.year,
      when: ev.endYear !== null ? `${formatYear(ev.year, suffix)} – ${formatYear(ev.endYear, suffix)}` : formatYear(ev.year, suffix),
      title: ev.title,
      description: unmarkReveals(ev.description),
      ids: [...ev.entityIds, ev.placeId].filter((x): x is string => Boolean(x)),
      // Causa e consequência (só as causas que também saem na wiki).
      because: (ev.causes ?? []).map((id) => safe.events.find((x) => x.id === id)?.title ?? '').filter(Boolean),
    }))
  } else {
    const book = readerBook(safe)
    entries = readerEntities(book, upTo)
    facts = book.facts.filter((f) => f.at <= upTo).map((f) => ({ text: f.text, ids: f.entityIds }))
    relations = book.relations.filter((r) => r.at <= upTo).map((r) => ({ text: r.text, ids: r.entityIds }))
    events = book.events.filter((e) => e.at <= upTo).map((e) => ({ ...e, description: readerText(e.description, upTo, book.scenes), ids: e.entityIds }))
  }
  entries.sort((a, b) => a.entity.name.localeCompare(b.entity.name, 'pt-BR'))
  // O que o escritor escolheu em Personalizar: fichas e tipos de fora, campos escondidos, seções e aparência.
  const ws: WikiSettings = universe.settings.wiki ?? {}
  const fold = (t: string) => t.trim().toLocaleLowerCase('pt-BR')
  const hiddenKinds = new Set(ws.hiddenKinds ?? [])
  const hiddenFields = new Set((ws.hiddenFields ?? []).map(fold).filter(Boolean))
  // Só os livros de uma coleção: entra quem aparece neles (ou foi posto neles à mão) e o pano de fundo do mundo (ficha
  // sem livro nenhum, como lugares e povos). Quem aparece nos livros dos dois lados (crossover) entra nos dois.
  const collection = ws.collectionId ? universe.collections.find((c) => c.id === ws.collectionId) : undefined
  const collectionBooks = collection ? collectionBookId(universe, collection.id) : null
  const scope = collectionBooks ? bookScope(universe, collectionBooks) : null
  const inCollection = (id: string) => !scope || scope.belongs(id) || scope.inNoBook(id)
  if (scope) events = events.filter((ev) => eventBelongs({ entityIds: ev.ids, placeId: null }, scope))
  // Ligações e fatos só entram se todo mundo citado também entra (senão a ficha de um crossover citaria o outro lado).
  if (scope) {
    relations = relations.filter((r) => r.ids.every(inCollection))
    facts = facts.filter((f) => f.ids.every(inCollection))
  }
  entries = entries
    .filter((x) => inCollection(x.entity.id))
    .filter((x) => !x.entity.wikiHidden && !hiddenKinds.has(x.entity.kind))
    .map((x) => (hiddenFields.size ? { ...x, fields: x.fields.filter((f) => !hiddenFields.has(fold(f.key))) } : x))
  const show = { timeline: ws.timeline !== false, maps: ws.maps !== false, cites: ws.cites !== false, portraits: ws.portraits !== false }
  const worldName = isSample(universe) ? universe.name.replace(/^Exemplo\s*[—–-]\s*/, '') : universe.name
  const title = ws.title?.trim() || (collection && collectionBooks ? `${worldName}: ${collection.name}` : worldName)
  const intro = ws.intro?.trim() || universe.description
  const author = ws.author?.trim() || ''
  const visible = new Set(entries.map((e) => e.entity.id))
  const matcher = new MentionMatcher(entries.map((e) => e.entity))

  /** Texto em que os nomes de outras fichas viram links. Com `seen`, só a primeira vez de cada uma, para não poluir a leitura. */
  const linked = (text: string, self: string, seen?: Set<string>) => {
    let out = ''
    let last = 0
    for (const m of matcher.find(text)) {
      if (m.from < last || m.entityId === self || seen?.has(m.entityId)) continue
      seen?.add(m.entityId)
      out += esc(text.slice(last, m.from)) + `<a href="#${anchor(m.entityId)}">${esc(text.slice(m.from, m.to))}</a>`
      last = m.to
    }
    return out + esc(text.slice(last))
  }
  const paras = (text: string, self: string, seen?: Set<string>) =>
    text
      .split(/\n{2,}|\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${linked(p, self, seen)}</p>`)
      .join('')
  const byKind = new Map<string, WikiEntry[]>()
  for (const e of entries) byKind.set(e.entity.kind, [...(byKind.get(e.entity.kind) ?? []), e])
  const rank = (k: string) => (KIND_ORDER.includes(k) ? KIND_ORDER.indexOf(k) : KIND_ORDER.length)
  const kinds = [...byKind.keys()].sort((a, b) => rank(a) - rank(b) || kindPlural(a).localeCompare(kindPlural(b), 'pt-BR'))
  const img = (ref: string | null | undefined) => (ref ? (images?.get(ref) ?? null) : null)
  const tone = ws.color && /^#[0-9a-f]{6}$/i.test(ws.color) ? ws.color : coverLook(universe.name).tone
  const style = ws.style ?? 'classico'

  /** Quem cita quem: nomes de uma ficha que aparecem no texto de outra (os "Citado em"). */
  const citedBy = new Map<string, Set<string>>()
  for (const x of entries) {
    const text = [x.summary, x.description, ...x.fields.map((f) => f.value)].join('\n')
    for (const m of matcher.find(text)) {
      if (m.entityId === x.entity.id) continue
      citedBy.set(m.entityId, (citedBy.get(m.entityId) ?? new Set()).add(x.entity.id))
    }
  }
  const sortedEvents = show.timeline ? [...events].sort((a, b) => a.year - b.year) : []
  // Ligado ao evento ou citado no texto dele.
  // Lido uma vez só: com centenas de fichas, procurar os nomes de novo para cada uma travava a prévia.
  const inEvent = new Map(sortedEvents.map((ev) => [ev, new Set([...ev.ids, ...matcher.find(`${ev.title}\n${ev.description}`).map((m) => m.entityId)])]))
  const eventsOf = (id: string) => sortedEvents.filter((ev) => inEvent.get(ev)!.has(id))
  const maps = (show.maps ? safe.maps : [])
    .filter((m) => img(m.image))
    .map((m) => ({ ...m, pins: m.pins.filter((p) => visible.has(p.entityId)), regions: (m.regions ?? []).filter((r) => visible.has(r.entityId)) }))
  const mapsOf = (id: string) => maps.filter((m) => m.pins.some((p) => p.entityId === id) || m.regions.some((r) => r.entityId === id))
  const entityOf = new Map(entries.map((x) => [x.entity.id, x.entity]))
  const nameOf = (id: string) => entityOf.get(id)?.name ?? ''
  const link = (id: string, name = nameOf(id)) => `<a href="#${anchor(id)}">${esc(name)}</a>`
  const initial = (t: string) => esc((t.trim()[0] ?? '?').toLocaleUpperCase('pt-BR'))
  const hasPortrait = (e: Entity) => show.portraits && Boolean(img(e.image))
  /** O rosto pequeno de uma ficha: a inicial na cor dela; com retrato, a imagem entra pelo script (uma cópia só no arquivo). */
  const face = (id: string) => {
    const e = entityOf.get(id)!
    return `<span class="thumb" data-of="${anchor(id)}" style="--k:${toneOf(e.id, e.kind)}" aria-hidden="true">${initial(e.name)}</span>`
  }
  const faces = (ids: string[], max = 4) => {
    const some = [...new Set(ids)].filter((id) => entityOf.has(id)).slice(0, max)
    return some.length ? `<span class="caras">${some.map(face).join('')}</span>` : ''
  }

  // Festas da cultura e o dicionário da língua (sem segredos: `safe` já não tem fichas secretas).
  const feasts = feastsOf(safe)
  const feastsHtml = (id: string) => {
    const fs = feasts.filter((f) => f.culture.id === id)
    return fs.length ? `<h3>Festas de todo ano</h3><ul>${fs.map((f) => `<li>${f.when ? `<span class="when">${esc(f.when)}</span> ` : ''}<strong>${esc(f.name)}</strong>${f.about ? `: ${linked(f.about, id)}` : ''}</li>`).join('')}</ul>` : ''
  }
  // Poderes: a árvore de cada sistema e, em cada personagem, o que ele tem até o recorte (de nascença ou aprendido).
  const powerIndex = upTo === null ? scenes.length - 1 : upTo
  const systemTree = (id: string) => {
    const sys = safe.entities.find((x) => x.id === id)
    if (!sys || !(sys.nodes?.length ?? 0)) return []
    const nameOfNode = (nid: string) => sys.nodes?.find((n) => n.id === nid)?.name ?? ''
    return levelsOf(sys.nodes ?? []).map((nodes, i) => ({
      nivel: i + 1,
      poderes: nodes.map((n) => ({ nome: n.name || 'Sem nome', faz: unmarkReveals(n.summary ?? ''), custo: unmarkReveals(n.cost ?? ''), pede: n.requires.map(nameOfNode).filter(Boolean) })),
    }))
  }
  const havePowers = (id: string) => {
    const self = safe.entities.find((x) => x.id === id)
    if (!self || (self.nodes?.length ?? 0)) return []
    const out: string[] = []
    for (const [key, had] of powersAt(safe, self, powerIndex, scenes, true)) {
      const [sysId, nodeId] = key.split(':')
      const sys = systemsOf(safe).find((x) => x.id === sysId)
      const node = sys?.nodes?.find((n) => n.id === nodeId)
      if (!sys || !node || !visible.has(sys.id)) continue
      out.push(`${sys.name}: ${node.name || 'Sem nome'}${had.how === 'nasceu' ? ` (de nascença${had.from && had.from.id !== id && visible.has(had.from.id) ? `, pela ficha ${had.from.name}` : ''})` : ' (aprendeu)'}`)
    }
    return out.sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }
  const powersHtml = (id: string) => {
    const tree = systemTree(id)
    if (tree.length)
      return `<h3>Poderes</h3><ol class="power-levels">${tree
        .map((l) => `<li><strong>Nível ${l.nivel}</strong><ul>${l.poderes.map((p) => `<li><b>${esc(p.nome)}</b>${p.faz ? `: ${linked(p.faz, id)}` : ''}${p.custo ? ` <span class="meta">Custo: ${esc(p.custo)}.</span>` : ''}${p.pede.length ? ` <span class="meta">Pede: ${p.pede.map(esc).join(', ')}.</span>` : ''}</li>`).join('')}</ul></li>`)
        .join('')}</ol>`
    const has = havePowers(id)
    return has.length ? `<h3>Poderes</h3><ul>${has.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''
  }
  const dictHtml = (id: string) => {
    const words = safe.entities.find((x) => x.id === id)?.language?.words ?? []
    return words.length ? `<h3>Palavras</h3><dl class="dict">${words.map((w) => `<dt>${esc(w.word)}</dt><dd>${esc(w.meaning)}</dd>`).join('')}</dl>` : ''
  }
  /** As ligações de uma ficha: um cartão por ficha do outro lado (com tudo o que as une) e as frases que não cabem num cartão. */
  const tiesHtml = (e: Entity) => {
    const cards = new Map<string, { before: string[]; after: string[] }>()
    const phrases: string[] = []
    for (const r of relations.filter((x) => x.ids.includes(e.id))) {
      const [from, to] = [r.ids[0], r.ids[1]].map((id) => entityOf.get(id ?? ''))
      const tie = from && to ? tieOf(r.text, from, to, e.id) : null
      if (!tie) {
        phrases.push(r.text)
        continue
      }
      const card = cards.get(tie.other) ?? { before: [], after: [] }
      if (tie.before && !card.before.includes(tie.before)) card.before.push(tie.before)
      if (tie.after && !card.after.includes(tie.after)) card.after.push(tie.after)
      cards.set(tie.other, card)
    }
    if (!cards.size && !phrases.length) return ''
    const order = [...cards].sort(([a], [b]) => rank(entityOf.get(a)!.kind) - rank(entityOf.get(b)!.kind))
    return `<h3>Ligações</h3>${
      order.length
        ? `<div class="quens">${order
            .map(([id, c]) => `<a class="quem" href="#${anchor(id)}">${face(id)}<span>${c.before.length ? `<small>${c.before.map(esc).join(' · ')}</small> ` : ''}<strong>${esc(nameOf(id))}</strong>${c.after.length ? ` <small>${c.after.map(esc).join(' · ')}</small>` : ''}</span></a>`)
            .join('')}</div>`
        : ''
    }${phrases.length ? `<ul class="frases">${[...new Set(phrases)].map((t) => `<li>${linked(t, e.id)}</li>`).join('')}</ul>` : ''}`
  }
  /** Um pedaço do mapa em volta da ficha, com o ponto dela. */
  const miniMap = (id: string) => {
    const n = maps.findIndex((m) => m.pins.some((p) => p.entityId === id) || m.regions.some((r) => r.entityId === id))
    if (n < 0) return ''
    const m = maps[n]!
    const pin = m.pins.find((p) => p.entityId === id)
    const region = m.regions.find((r) => r.entityId === id)
    const [x, y] = pin ? [pin.x, pin.y] : centroid(region!.points)
    const zoom = pin ? 2.6 : 1.7
    // Onde a janela para, sem sair do mapa, e onde o ponto cai dentro dela.
    const at = (v: number) => Math.min(1, Math.max(0, (v * zoom - 0.5) / (zoom - 1)))
    const pct = (v: number) => `${(v * 100).toFixed(2)}%`
    return `<a class="mini" href="#mapas" tabindex="-1" aria-hidden="true" data-mapa="${n}" style="aspect-ratio:${m.width || 4}/${m.height || 3};background-size:${zoom * 100}%;background-position:${pct(at(x))} ${pct(at(y))};--x:${pct(x * zoom - at(x) * (zoom - 1))};--y:${pct(y * zoom - at(y) * (zoom - 1))}"></a>`
  }
  const article = ({ entity: e, summary, description, fields }: WikiEntry) => {
    const parent = e.parentId && visible.has(e.parentId) ? entityOf.get(e.parentId)! : null
    const children = entries.filter((x) => x.entity.parentId === e.id)
    const fs = facts.filter((f) => f.ids.includes(e.id))
    const cites = [...((show.cites && citedBy.get(e.id)) || [])].sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'pt-BR'))
    const evs = eventsOf(e.id)
    const onMaps = mapsOf(e.id)
    const roleText = e.role ? ROLE_LABEL[e.role] : ''
    const search = [e.name, ...e.aliases, kindLabel(e.kind), roleText].join(' ')
    const portrait = show.portraits ? img(e.image) : null
    const seen = new Set<string>()
    // Na ordem em que se lê: o resumo, o texto e, por fim, os campos.
    const summaryHtml = summary.trim() ? `<p class="summary">${linked(summary, e.id, seen)}</p>` : ''
    const textHtml = description.trim() ? `<div class="${e.kind === 'documento' ? 'doc-text' : 'texto'}">${paras(description, e.id, seen)}</div>` : ''
    const box = [
      fields.length ? `<dl>${fields.map((f) => `<div><dt>${esc(f.key)}</dt><dd>${linked(f.value, e.id)}</dd></div>`).join('')}</dl>` : '',
      parent ? `<p class="meta">Fica em ${link(parent.id, parent.name)}</p>` : '',
      onMaps.length ? `${miniMap(e.id)}<p class="meta">No mapa: ${onMaps.map((m) => `<a href="#mapas">${esc(m.name || 'Mapa')}</a>`).join(', ')}</p>` : '',
    ].join('')
    // Vizinhas do mesmo tipo, para ler em sequência.
    const same = byKind.get(e.kind)!
    const i = same.findIndex((x) => x.entity.id === e.id)
    const prev = same[i - 1]?.entity
    const next = same[i + 1]?.entity
    // Lugares e reinos têm imagem de paisagem: ela vai de ponta a ponta, no alto.
    const wide = e.kind === 'lugar' || e.kind === 'reino'
    return `<article class="entry page" id="${anchor(e.id)}" data-search="${esc(search.toLowerCase())}" style="--k:${toneOf(e.id, e.kind)}">
<header class="topo${portrait && wide ? ' paisagem' : ''}">${portrait ? `<img class="portrait" src="${portrait}" alt="${esc(e.name)}"/>` : ''}<div class="topo-texto"><p class="migalhas"><a href="#inicio">Início</a> <span aria-hidden="true">›</span> <a href="#${kindAnchor(e.kind)}">${esc(kindPlural(e.kind))}</a></p><p class="kind">${esc(kindLabel(e.kind))}${roleText ? ` · ${esc(roleText)}` : ''}</p><h2>${esc(e.name)}</h2>${e.aliases.length ? `<p class="aliases">Também: ${e.aliases.map(esc).join(', ')}</p>` : ''}${summaryHtml}</div></header>
<div class="corpo">${box ? `<aside class="infobox">${box}</aside>` : ''}${textHtml}
${children.length ? `<h3>Aqui dentro</h3><div class="citam">${children.map((c) => `<a href="#${anchor(c.entity.id)}">${face(c.entity.id)}${esc(c.entity.name)}</a>`).join('')}</div>` : ''}
${tiesHtml(e)}
${fs.length ? `<h3>O que se sabe</h3><ul class="sabe">${[...new Set(fs.map((f) => f.text))].map((t) => `<li>${linked(t, e.id)}</li>`).join('')}</ul>` : ''}
${feastsHtml(e.id)}${powersHtml(e.id)}${dictHtml(e.id)}${evs.length ? `<h3>Na linha do tempo</h3><ul class="sabe">${evs.map((ev) => `<li><span class="when">${esc(ev.when)}</span> ${linked(ev.title, e.id)}</li>`).join('')}</ul>` : ''}
${cites.length ? `<h3>Citado em</h3><div class="citam">${cites.map((id) => `<a href="#${anchor(id)}">${face(id)}${esc(nameOf(id))}</a>`).join('')}</div>` : ''}</div>
<nav class="pager" aria-label="Fichas vizinhas">${prev ? `<a href="#${anchor(prev.id)}">← ${esc(prev.name)}</a>` : '<span></span>'}${next ? `<a href="#${anchor(next.id)}">${esc(next.name)} →</a>` : '<span></span>'}</nav>
</article>`
  }

  const untilScene = upTo !== null && scenes[upTo] ? `até “${sceneTitle(sceneWithoutSecrets(scenes[upTo]))}”` : ALL
  const until = collection && collectionBooks ? `${untilScene}, só ${collection.name}` : untilScene
  const timeline = sortedEvents.length
    ? `<section class="entry page" id="linha-do-tempo" data-search="linha do tempo"><header><h2>Linha do tempo</h2><p class="aliases">${sortedEvents.length} ${sortedEvents.length === 1 ? 'acontecimento' : 'acontecimentos'}</p></header><ol class="timeline">${sortedEvents
        .map((ev) => {
          const seen = new Set<string>()
          return `<li><span class="when">${esc(ev.when)}</span><div><strong>${linked(ev.title, '', seen)}</strong>${ev.description ? `<p>${linked(ev.description, '', seen)}</p>` : ''}${ev.because?.length ? `<p class="because">Por causa de: ${ev.because.map(esc).join(', ')}</p>` : ''}${faces(ev.ids, 6)}</div></li>`
        })
        .join('')}</ol></section>`
    : ''
  // Rotas entre marcadores que saem na wiki, com os dias (a pé; no mar, de barco).
  const roadsOf = (m: (typeof maps)[number]) =>
    (m.routes ?? []).flatMap((r) => {
      const [a, b] = [r.from, r.to].map((id) => m.pins.find((p) => p.id === id))
      const d = routeDays(m, r)
      return a && b && d !== null ? [{ a, b, days: daysText(d) }] : []
    })
  const roadsHtml = (m: (typeof maps)[number]) => {
    const roads = (m.routes ?? []).map((r) => ({ r, a: m.pins.find((p) => p.id === r.from), b: m.pins.find((p) => p.id === r.to) })).filter((x) => x.a && x.b)
    if (!roads.length) return ''
    return `<svg class="roads" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${roads
      .map(({ r, a, b }) => `<line class="road-${r.kind}" x1="${(a!.x * 1000).toFixed(1)}" y1="${(a!.y * 1000).toFixed(1)}" x2="${(b!.x * 1000).toFixed(1)}" y2="${(b!.y * 1000).toFixed(1)}" vector-effect="non-scaling-stroke"/>`)
      .join('')}</svg>${roads
      .map(({ r, a, b }) => {
        const d = routeDays(m, r)
        return d === null ? '' : `<span class="road-days" style="left:${(((a!.x + b!.x) / 2) * 100).toFixed(2)}%;top:${(((a!.y + b!.y) / 2) * 100).toFixed(2)}%">${esc(daysText(d))}</span>`
      })
      .join('')}`
  }
  const atlas = maps.length
    ? `<section class="entry page" id="mapas" data-search="mapas"><header><h2>${maps.length === 1 ? 'Mapa' : 'Mapas'}</h2></header>${maps
        .map(
          (m) =>
            `<figure class="map"><div class="mapa-topo"><strong>${esc(m.name || 'Mapa')}</strong><button type="button">Ampliar</button></div><div class="mapa-rolagem"><div class="map-box"><img src="${img(m.image)}" alt="${esc(m.name || 'Mapa')}"/>${
              m.regions.length
                ? `<svg class="regions" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${m.regions
                    .map((r) => `<polygon points="${r.points.map(([x, y]) => `${(x * 1000).toFixed(1)},${(y * 1000).toFixed(1)}`).join(' ')}" style="--r:${coverLook(nameOf(r.entityId)).tone}"/>`)
                    .join('')}</svg>${m.regions
                    .map((r) => {
                      const [cx, cy] = centroid(r.points)
                      return `<a class="region" href="#${anchor(r.entityId)}" style="left:${(cx * 100).toFixed(2)}%;top:${(cy * 100).toFixed(2)}%">${esc(nameOf(r.entityId))}</a>`
                    })
                    .join('')}`
                : ''
            }${roadsHtml(m)}${m.pins
              .map((p, n) => `<a class="pin" href="#${anchor(p.entityId)}" aria-label="${esc(p.label || nameOf(p.entityId))}" style="left:${(p.x * 100).toFixed(2)}%;top:${(p.y * 100).toFixed(2)}%">${n + 1}<span>${esc(p.label || nameOf(p.entityId))}</span></a>`)
              .join('')}</div></div>${
              m.pins.length + m.regions.length
                ? `<ul class="legenda" aria-label="Quem está neste mapa">${m.pins.map((p, n) => `<li><a href="#${anchor(p.entityId)}"><i aria-hidden="true">${n + 1}</i>${esc(p.label || nameOf(p.entityId))}</a></li>`).join('')}${[...new Set(m.regions.map((r) => r.entityId))].map((id) => `<li><a href="#${anchor(id)}"><i class="cor" style="--r:${coverLook(nameOf(id)).tone}" aria-hidden="true"></i>${esc(nameOf(id))}</a></li>`).join('')}${roadsOf(m).map((r) => `<li class="rota"><i aria-hidden="true"></i>${esc(r.a.label || nameOf(r.a.entityId))} – ${esc(r.b.label || nameOf(r.b.entityId))}: ${esc(r.days)}</li>`).join('')}</ul>`
                : ''
            }</figure>`,
        )
        .join('')}</section>`
    : ''
  const cover = img(universe.settings.cover)
  const short = (t: string) => (t.length > 120 ? `${t.slice(0, 117).trimEnd()}…` : t)
  // Por onde começar: os papéis principais e quem mais aparece no resto do mundo.
  const weight = (e: Entity) =>
    (e.role ? ({ protagonista: 200, antagonista: 120 }[e.role as string] ?? 30) : 0) + (citedBy.get(e.id)?.size ?? 0) + relations.filter((r) => r.ids.includes(e.id)).length + (hasPortrait(e) ? 8 : 0)
  const heaviest = (list: WikiEntry[]) => list.map((x) => ({ x, w: weight(x.entity) })).sort((a, b) => b.w - a.w || a.x.entity.name.localeCompare(b.x.entity.name, 'pt-BR')).map(({ x }) => x)
  const people = heaviest(byKind.get('personagem') ?? [])
  const featured = (people.length >= 3 ? people : heaviest(entries)).slice(0, 8)
  const first = featured[0]?.entity
  // O fundo do alto: a capa do universo, se houver; senão, a imagem do lugar mais citado.
  const scenery = cover ? undefined : heaviest([...(byKind.get('lugar') ?? []), ...(byKind.get('reino') ?? [])]).find((x) => hasPortrait(x.entity))?.entity
  // Da linha do tempo, os quatro momentos com mais gente, na ordem em que aconteceram.
  const moments = [...sortedEvents].sort((a, b) => b.ids.length - a.ids.length || a.year - b.year).slice(0, 4).sort((a, b) => a.year - b.year)
  const count = `${entries.length} ${entries.length === 1 ? 'ficha' : 'fichas'}`
  const home = `<section class="page" id="inicio">
<div class="hero${cover ? ' com-capa' : ''}${scenery ? ' com-fundo' : ''}">${scenery ? `<div class="hero-bg" data-of="${anchor(scenery.id)}"></div>` : ''}<div class="hero-texto"><p class="kicker">Wiki do mundo · ${untilScene === ALL ? count : `${esc(untilScene)} · ${count}`}</p><h1>${esc(title)}</h1>${author ? `<p class="por">por ${esc(author)}</p>` : ''}${intro.split(/\n+/).map((t) => t.trim()).filter(Boolean).map((t) => `<p class="intro">${linked(t, '')}</p>`).join('')}${first ? `<p class="acoes"><a href="#${anchor(first.id)}">Começar por ${esc(first.name)}</a>${entries.length > 2 ? '<button type="button" data-acaso>Ficha ao acaso</button>' : ''}</p>` : ''}</div>${cover ? `<img class="hero-cover" src="${cover}" alt="Capa"/>` : ''}</div>
${
  featured.length > 1
    ? `<div class="linha-titulo"><h2 class="titulo">${people.length >= 3 ? 'Quem é quem' : 'Comece por aqui'}</h2>${people.length > featured.length ? `<a href="#${kindAnchor('personagem')}">Ver todos (${people.length})</a>` : ''}</div>
<div class="gente${featured.filter(({ entity: e }) => hasPortrait(e)).length * 2 < featured.length ? ' sem-fotos' : ''}">${featured.map(({ entity: e }) => `<a class="rosto" href="#${anchor(e.id)}">${face(e.id)}<span><strong>${esc(e.name)}</strong><small>${esc(e.role ? ROLE_LABEL[e.role] : kindLabel(e.kind))}</small></span></a>`).join('')}</div>`
    : ''
}
${
  timeline || atlas
    ? `<div class="duas">${atlas ? `<a class="painel" href="#mapas"><span class="painel-mapa" data-mapa="0"></span><span class="painel-rodape"><strong>${maps.length === 1 ? 'Mapa' : 'Mapas'}</strong>${esc(maps.map((m) => m.name).filter(Boolean).join(' · ') || 'Ver onde fica cada lugar')}</span></a>` : ''}${
        timeline
          ? `<div class="painel"><p class="painel-topo" style="margin:0"><strong>Linha do tempo</strong><a href="#linha-do-tempo">Ver tudo (${sortedEvents.length})</a></p><ul class="marcos">${moments.map((ev) => `<li><span class="when">${esc(ev.when)}</span><span>${linked(ev.title, '')}</span></li>`).join('')}</ul></div>`
          : ''
      }</div>`
    : ''
}
${
  kinds.length
    ? `<div class="linha-titulo"><h2 class="titulo">Explorar</h2></div><div class="assuntos">${kinds
        .map((k) => {
          const list = byKind.get(k)!
          return `<a class="assunto" href="#${kindAnchor(k)}"><span><strong>${esc(kindPlural(k))}</strong><small>${list.length} ${list.length === 1 ? 'ficha' : 'fichas'}</small></span>${faces(heaviest(list).map((x) => x.entity.id), 3)}</a>`
        })
        .join('')}</div>`
    : ''
}
</section>
${kinds
  .map(
    (k) =>
      `<section class="page" id="${kindAnchor(k)}"><p class="migalhas"><a href="#inicio">Início</a></p><h2 class="group" data-nome="${esc(kindPlural(k))}">${esc(kindPlural(k))} <span>${byKind.get(k)!.length}</span></h2><div class="cards">${byKind
        .get(k)!
        .map(
          ({ entity: e, summary }) =>
            `<a class="card" href="#${anchor(e.id)}">${face(e.id)}<span><strong>${esc(e.name)}</strong>${e.role || summary.trim() ? `<small>${e.role ? `<b>${esc(ROLE_LABEL[e.role])}</b>${summary.trim() ? ' · ' : ''}` : ''}${esc(short(summary.trim()))}</small>` : ''}</span></a>`,
        )
        .join('')}</div></section>`,
  )
  .join('\n')}`

  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — wiki</title>
<meta name="theme-color" content="${tone}">
<style>
${fonts}
${wikiCss({ tone, font: ws.font ?? 'serifada', style })}
</style></head><body class="estilo-${style}">
<header class="bar"><a class="home" href="#inicio" aria-label="${esc(title)}: início"><span class="home-name">${esc(title)}</span><span class="home-short" aria-hidden="true">Início</span></a><input type="search" id="busca" placeholder="Procurar…" aria-label="Procurar na wiki"><button type="button" id="acaso" data-acaso>Ao acaso</button><button type="button" id="menu" aria-expanded="false" aria-controls="indice">Índice</button></header>
<div class="wrap">
<nav id="indice" aria-label="Índice"><ul><li><a href="#inicio">Início</a></li>${atlas ? `<li><a href="#mapas">${maps.length === 1 ? 'Mapa' : 'Mapas'}</a></li>` : ''}${timeline ? '<li><a href="#linha-do-tempo">Linha do tempo</a></li>' : ''}</ul>
${kinds.map((k) => `<details><summary>${esc(kindPlural(k))} <span>${byKind.get(k)!.length}</span></summary><ul>${byKind.get(k)!.length > 1 ? `<li><a href="#${kindAnchor(k)}">Ver todos</a></li>` : ''}${byKind.get(k)!.map((e) => `<li><a href="#${anchor(e.entity.id)}">${esc(e.entity.name)}</a></li>`).join('')}</ul></details>`).join('')}
</nav>
<main>${home}
<section class="page" id="resultados"><h2 class="group">Resultados</h2><p id="achados" role="status" class="empty"></p><ul class="results"></ul></section>
${entries.map(article).join('\n')}${timeline}${atlas}</main>
</div>
<footer>${author ? `${esc(author)} · ` : ''}Feito com o Papirus</footer>
<script>${WIKI_JS}</script>
</body></html>`
  const data: WikiData = {
    formato: 'papirus-wiki',
    versao: 1,
    mundo: { nome: title, descricao: intro, autor: author },
    recorte: until,
    fichas: entries.map(({ entity: e, summary, description, fields }) => ({
      id: e.id,
      tipo: kindLabel(e.kind),
      papel: e.role ? ROLE_LABEL[e.role] : null,
      grupo: kindPlural(e.kind),
      nome: e.name,
      apelidos: e.aliases,
      resumo: summary.trim(),
      descricao: description.trim(),
      campos: fields.map((f) => ({ nome: f.key, valor: f.value })),
      ficaEm: e.parentId && visible.has(e.parentId) ? nameOf(e.parentId) : null,
      contem: entries.filter((x) => x.entity.parentId === e.id).map((x) => x.entity.name),
      ligacoes: [...new Set(relations.filter((r) => r.ids.includes(e.id)).map((r) => r.text))],
      fatos: [...new Set(facts.filter((f) => f.ids.includes(e.id)).map((f) => f.text))],
      linhaDoTempo: eventsOf(e.id).map((ev) => `${ev.when}: ${ev.title}`),
      citadoEm: [...(citedBy.get(e.id) ?? [])].map(nameOf).sort((a, b) => a.localeCompare(b, 'pt-BR')),
      mapas: mapsOf(e.id).map((m) => m.name || 'Mapa'),
      ...(systemTree(e.id).length ? { arvore: systemTree(e.id) } : {}),
      ...(havePowers(e.id).length ? { poderes: havePowers(e.id) } : {}),
    })),
    linhaDoTempo: sortedEvents.map((ev) => ({ quando: ev.when, titulo: ev.title, descricao: ev.description })),
    mapas: maps.map((m) => ({ nome: m.name || 'Mapa', marcadores: m.pins.map((p) => ({ nome: p.label || nameOf(p.entityId), x: p.x, y: p.y })) })),
  }
  return { html, entries: entries.length, data }
}

/** A wiki em Markdown: um arquivo de texto que abre em qualquer editor (e no Obsidian). */
export function wikiMarkdown(data: WikiData): string {
  const out: string[] = [`# ${data.mundo.nome}`, '']
  if (data.mundo.autor) out.push(`_por ${data.mundo.autor}_`, '')
  if (data.mundo.descricao) out.push(data.mundo.descricao, '')
  out.push(`_Wiki do mundo · ${data.recorte} · ${data.fichas.length} fichas_`, '')
  const kinds = [...new Set(data.fichas.map((f) => f.grupo))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const list = (title: string, items: string[]) => (items.length ? [`**${title}**`, '', ...items.map((t) => `- ${t}`), ''] : [])
  for (const k of kinds) {
    out.push(`## ${k}`, '')
    for (const f of data.fichas.filter((x) => x.grupo === k)) {
      out.push(`### ${f.nome}`, '')
      if (f.apelidos.length) out.push(`_Também: ${f.apelidos.join(', ')}_`, '')
      if (f.resumo) out.push(`> ${f.resumo.replace(/\n+/g, ' ')}`, '')
      if (f.descricao) out.push(f.descricao, '')
      const info = [
        ...f.campos.map((c) => `- **${c.nome}:** ${c.valor}`),
        ...(f.ficaEm ? [`- **Fica em:** ${f.ficaEm}`] : []),
        ...(f.contem.length ? [`- **Contém:** ${f.contem.join(', ')}`] : []),
        ...(f.mapas.length ? [`- **No mapa:** ${f.mapas.join(', ')}`] : []),
      ]
      if (info.length) out.push(...info, '')
      out.push(...list('Ligações', f.ligacoes), ...list('O que se sabe', f.fatos), ...list('Na linha do tempo', f.linhaDoTempo))
      for (const l of f.arvore ?? []) out.push(...list(`Poderes, nível ${l.nivel}`, l.poderes.map((p) => `${p.nome}${p.faz ? `: ${p.faz}` : ''}${p.custo ? ` (custo: ${p.custo})` : ''}${p.pede.length ? ` (pede: ${p.pede.join(', ')})` : ''}`)))
      out.push(...list('Poderes', f.poderes ?? []))
      if (f.citadoEm.length) out.push(`**Citado em:** ${f.citadoEm.join(' · ')}`, '')
    }
  }
  if (data.linhaDoTempo.length) {
    out.push('## Linha do tempo', '')
    for (const ev of data.linhaDoTempo) out.push(`- **${ev.quando}** · ${ev.titulo}${ev.descricao ? ` — ${ev.descricao.replace(/\n+/g, ' ')}` : ''}`)
    out.push('')
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

