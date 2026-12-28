import { hasSecretMark, stripSecrets, stripSecretsAcross, type SecretPiece } from '../logic/secrets'
import type { SceneDoc, Universe } from '../model/schema'
import { docText } from '../model/sceneText'

type DocNode = { type?: unknown; text?: unknown; content?: unknown }
const childrenOf = (n: DocNode): DocNode[] | null => (Array.isArray(n.content) ? (n.content as DocNode[]) : null)

/**
 * Um texto formatado sem os segredos. Lê o documento inteiro em ordem, para um segredo que começa num parágrafo e acaba
 * noutro (ou passa por um negrito, uma quebra de linha ou uma imagem) levar junto tudo o que está no meio.
 */
function stripDoc(doc: DocNode): DocNode {
  const pieces: SecretPiece[] = []
  const read = (n: DocNode) => {
    const kids = childrenOf(n)
    if (typeof n.text === 'string') pieces.push({ text: n.text })
    else if (!kids) pieces.push('solto')
    else {
      kids.forEach(read)
      pieces.push('fim')
    }
  }
  childrenOf(doc)?.forEach(read)
  const kept = stripSecretsAcross(pieces)
  if (!kept) return doc
  let at = 0
  // Um parágrafo (ou imagem) que era só segredo fica vazio, no mesmo lugar: a correção de quem fala usa a posição do parágrafo.
  const build = (n: DocNode): DocNode | null => {
    const kids = childrenOf(n)
    if (typeof n.text === 'string') {
      const text = kept[at++]
      return text ? { ...n, text } : null
    }
    if (!kids) return kept[at++] === null ? null : n
    const content = kids.map(build).filter((x): x is DocNode => x !== null)
    at++
    return { ...n, content }
  }
  return { ...doc, content: (childrenOf(doc) ?? []).map((n) => build(n) ?? { type: 'paragraph' }) }
}

/** Tira os trechos [segredo] de todo texto livre, em qualquer profundidade. */
function stripDeep<T>(value: T): T {
  if (typeof value === 'string') return (hasSecretMark(value) ? stripSecrets(value) : value) as T
  if (Array.isArray(value)) return value.map(stripDeep) as T
  if (value && typeof value === 'object') {
    const node = (value as DocNode).type === 'doc' && childrenOf(value as DocNode) ? stripDoc(value as DocNode) : value
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, stripDeep(v)])) as T
  }
  return value
}

/**
 * O universo como quem só pode ver o recebe. É isto que vai para a cópia de leitura
 * no servidor: o resto nunca sai do Papirus de quem edita.
 * - sempre fora: o e-mail do dono do mundo original (num AU), as versões guardadas das cenas, a Inbox (ideias soltas do autor), as estrelas e os desejos dos jogadores, as referências e as fases planejadas das fichas e as chaves do Codex ao vivo;
 * - sem `showSecrets`: fichas, relações, eventos e fatos secretos, e os trechos [segredo].
 */
export function readerCopy(universe: Universe, showSecrets: boolean): Universe {
  const sceneIds = new Set(universe.scenes.map((sc) => sc.id))
  const base: Universe = {
    ...universe,
    // As referências (o que inspirou cada ficha) e as fases planejadas (ainda sem cena) são só do autor.
    entities: universe.entities.map((e) => {
      const phases = e.phases?.filter((p) => p.sceneId && sceneIds.has(p.sceneId))
      return e.refs || phases?.length !== e.phases?.length ? { ...e, refs: undefined, phases: phases?.length ? phases : undefined } : e
    }),
    inbox: [],
    // Os tabuleiros são do mestre: podem ter partes que os jogadores ainda não viram.
    boards: [],
    // Lixeira e histórico guardam versões antigas (inclusive o que era secreto).
    trash: [],
    // As versões guardadas de cada cena também: são rascunhos, e o nome delas pode dizer quem escreveu ("Versão de ana").
    scenes: universe.scenes.map((s) => (s.versions.length ? { ...s, versions: [] } : s)),
    history: [],
    // Num AU, o e-mail de quem fez o mundo original é só de quem criou o AU.
    derivedFrom: universe.derivedFrom ? { ...universe.derivedFrom, ownerEmail: '' } : universe.derivedFrom,
    groups: universe.groups.map((g) => ({ ...g, share: null })),
    // O que cada jogador disse ao mestre no fim da sessão fica com o mestre.
    sessions: universe.sessions.map((s) => (s.voices || s.board || s.beats.some((b) => b.foes || b.boardId) ? { ...s, voices: undefined, board: undefined, beats: s.beats.map((b) => ({ ...b, foes: undefined, boardId: undefined })) } : s)),
  }
  if (showSecrets) return base

  const hidden = new Set(universe.entities.filter((e) => e.canon === 'secreto').map((e) => e.id))
  const gone = (id: string | null) => id !== null && hidden.has(id)
  const facts = base.facts.filter((f) => f.canon !== 'secreto' && !gone(f.subjectId) && !gone(f.objectId) && !gone(f.speakerId))
  const factIds = new Set(facts.map((f) => f.id))

  return stripDeep({
    ...base,
    entities: base.entities.filter((e) => !hidden.has(e.id)).map((e) => (gone(e.parentId) ? { ...e, parentId: null } : e)),
    relations: base.relations
      .filter((r) => r.canon !== 'secreto' && !gone(r.fromId) && !gone(r.toId))
      .map((r) => ({ ...r, via: r.via.filter((v) => !gone(v.entityId)) })),
    events: base.events
      .filter((e) => e.canon !== 'secreto')
      .map((e) => ({ ...e, placeId: gone(e.placeId) ? null : e.placeId, entityIds: e.entityIds.filter((id) => !gone(id)) })),
    revelations: base.revelations.filter((r) => !gone(r.targetId)),
    sheets: base.sheets.map((s) => (gone(s.entityId) ? { ...s, entityId: null } : s)),
    maps: base.maps.map((m) => ({ ...m, pins: m.pins.filter((p) => !gone(p.entityId)) })),
    facts,
    knowledge: base.knowledge.filter((k) => factIds.has(k.factId) && !gone(k.holderId)),
    scenes: base.scenes.map(sceneWithoutSecrets).map((s) => ({
      ...s,
      // Quem fala (a correção do autor na novela) não pode apontar para uma ficha secreta.
      doc: semFalaDe(s.doc, hidden),
      povId: gone(s.povId) ? null : s.povId,
      placeId: gone(s.placeId) ? null : s.placeId,
      presentIds: s.presentIds.filter((id) => !gone(id)),
    })),
    seeds: base.seeds.map((s) => ({ ...s, entityIds: s.entityIds.filter((id) => !gone(id)) })),
  })
}

/** Uma cena sem os trechos [segredo] (para o livro que sai: EPUB, Word, PDF, Markdown). */
export function sceneWithoutSecrets<T extends { text: string; doc: unknown }>(scene: T): T {
  if (!hasSecretMark(scene.text)) return scene
  const doc = stripDeep(scene.doc)
  // O texto puro sai do documento já limpo, para os dois esconderem a mesma coisa.
  const fromDoc = docText(scene.doc as SceneDoc)
  return { ...scene, text: fromDoc ? docText(doc as SceneDoc).replace(/\n{3,}/g, '\n\n').trim() : stripSecrets(scene.text), doc }
}

/** O texto da cena sem as marcas de quem fala que apontam para fichas escondidas. */
function semFalaDe<T>(doc: T, hidden: ReadonlySet<string>): T {
  type No = { attrs?: Record<string, unknown>; content?: No[] }
  const limpa = (n: No): No => {
    const fala = n.attrs?.fala
    const out = typeof fala === 'string' && hidden.has(fala) ? { ...n, attrs: { ...n.attrs, fala: undefined } } : n
    return out.content ? { ...out, content: out.content.map(limpa) } : out
  }
  return doc && typeof doc === 'object' ? (limpa(doc as No) as T) : doc
}
