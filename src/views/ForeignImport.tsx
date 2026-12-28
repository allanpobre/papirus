import { Braces, ClipboardPaste, Copy, Download, FileJson, FileUp, Import } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ForeignFile, ForeignWorld } from '../import/foreignWorld'
import type { applyWorldJson as ApplyWorldJson, WorldItem, WorldPlan, WorldReport, WorldText } from '../import/worldJson'
import { ARRIVAL_KEY, organizeShown } from '../logic/tidy'
import { kindLabel, kindPlural } from '../model/labels'
import { remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { WorldList } from './WorldList'

const IMAGE = /\.(png|jpe?g|webp|gif)$/i
const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }
/** Um texto que quer ser o mundo em JSON (ou um backup), mesmo com erro: aí o aviso fala do JSON, não de notas. */
const WORLDISH = /"(formato|fichas|entities|ligacoes|schemaVersion)"\s*:/

/**
 * Trazer um mundo de outro app: Obsidian (notas .md ou o cofre em .zip), Kanka e World Anvil
 * (exportações em JSON ou .zip), ou o mundo em JSON (do Papirus, de uma IA ou de outro universo), que traz também
 * ligações, linha do tempo, "Quem é", histórias e cenas, pistas, fatos e o bestiário. Mostra o que achou antes de trazer; nada é apagado.
 */
export function ForeignImport({ onDone, focoJson = false, page = false }: { onDone?: () => void; focoJson?: boolean; page?: boolean }) {
  const { universe, undoable, toast, readOnly, showAllParts, go } = useWorkspace()
  const input = useRef<HTMLInputElement>(null)
  const jsonGroup = useRef<HTMLDivElement>(null)
  const [found, setFound] = useState<ForeignWorld | null>(null)
  // O mundo em JSON: o plano lido (e a função que o aplica, para refazer a prévia a cada caixa marcada) e os nomes desmarcados.
  const [world, setWorld] = useState<{ plan: WorldPlan; apply: typeof ApplyWorldJson } | null>(null)
  const [skip, setSkip] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  // Colar a resposta da IA (no celular, salvar um .json é difícil).
  const [pasting, setPasting] = useState(false)
  const [pasted, setPasted] = useState('')
  const preview = useRef<HTMLHeadingElement>(null)
  // Tudo o que o arquivo faria (`base`, a lista completa) e o que faria sem as fichas desmarcadas (`shown`, os números).
  const reports = useMemo(() => {
    if (!world) return null
    const base = world.apply(universe, world.plan, { createMissing: true }).report
    const shown = skip.length ? world.apply(universe, world.plan, { createMissing: true, skip }).report : base
    return { base, shown }
  }, [world, universe, skip])
  const shown = reports?.shown ?? null
  // De outro app (Kanka, Obsidian…): as mesmas caixas, por nome. O que já existe fica como está.
  const foreignItems = useMemo<WorldItem[]>(() => {
    if (!found) return []
    const have = new Set(universe.entities.map((e) => e.name.toLocaleLowerCase('pt-BR')))
    const seen = new Set<string>()
    return found.entities.flatMap((e) => {
      const key = e.name.toLocaleLowerCase('pt-BR')
      if (seen.has(key)) return []
      seen.add(key)
      return [{ name: e.name, kind: e.kind, status: have.has(key) ? ('igual' as const) : ('nova' as const) }]
    })
  }, [found, universe.entities])
  const foreignTaking = foreignItems.filter((i) => i.status === 'nova' && !skip.includes(i.name)).length
  // As fichas que nascem só com o nome (citadas no arquivo sem ter a sua) e as que a pessoa desmarcou entre elas.
  const born = reports ? reports.base.items.filter((i) => i.status === 'so-nome').map((i) => i.name) : []
  const bornOff = born.filter((n) => skip.includes(n))

  // Vindo do botão "Mundo em JSON": a janela abre já nessa parte (no celular ela fica abaixo do começo do texto).
  useEffect(() => {
    if (focoJson) jsonGroup.current?.scrollIntoView({ block: 'center' })
  }, [focoJson])

  // A prévia aparece no alto da janela: depois de colar (lá embaixo), ela vem para a vista.
  useEffect(() => {
    if (world || found) preview.current?.scrollIntoView({ block: 'nearest' })
  }, [world, found])

  /** O texto de um mundo em JSON (de um arquivo ou colado): a prévia, um aviso do que está errado, ou "não é um mundo". */
  const openWorld = async (text: string, fromPaste: boolean): Promise<'ok' | 'not-world' | 'failed'> => {
    const { parseWorldText, readWorldJson, applyWorldJson } = await import('../import/worldJson')
    const parsed = parseWorldText(text)
    if (!parsed.ok) {
      if (!fromPaste && !WORLDISH.test(text)) return 'not-world'
      toast(jsonProblem(parsed), { tone: 'erro' })
      return 'failed'
    }
    const plan = readWorldJson(parsed.data)
    if (!plan) {
      if (!fromPaste) return 'not-world'
      toast('Esse texto não parece um mundo em JSON: falta a lista "fichas".', { tone: 'erro' })
      return 'failed'
    }
    setFound(null)
    setSkip([])
    setWorld({ plan, apply: applyWorldJson })
    return 'ok'
  }

  const readPasted = async () => {
    setBusy(true)
    try {
      if ((await openWorld(pasted, true)) === 'ok') {
        setPasting(false)
        setPasted('')
      }
    } finally {
      setBusy(false)
    }
  }

  const read = async (files: File[]) => {
    setBusy(true)
    try {
      // Um .json só (ou um .txt com o JSON que a IA respondeu): o mundo em JSON ou um backup do Papirus.
      if (files.length === 1 && /\.(json|txt)$/i.test(files[0].name)) {
        const text = await files[0].text()
        if ((/\.json$/i.test(files[0].name) || WORLDISH.test(text)) && (await openWorld(text, false)) !== 'not-world') return
      }
      const { readForeign, unzipText } = await import('../import/foreignWorld')
      const all: ForeignFile[] = []
      for (const f of files) {
        const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
        if (/\.zip$/i.test(f.name)) all.push(...unzipText(f.name, new Uint8Array(await f.arrayBuffer())))
        else if (IMAGE.test(f.name)) all.push({ path, text: '', bytes: new Uint8Array(await f.arrayBuffer()) })
        else all.push({ path, text: await f.text() })
      }
      const w = readForeign(all)
      if (!w.entities.length) toast('Não achei fichas nesses arquivos. Use notas .md, exportações .json ou um .zip.', { tone: 'erro' })
      setWorld(null)
      setSkip([])
      setFound(w.entities.length ? w : null)
    } catch {
      toast('Não consegui ler esses arquivos.', { tone: 'erro' })
    } finally {
      setBusy(false)
    }
  }

  const bring = async () => {
    if (!found) return
    const off = new Set(skip.map((x) => x.toLocaleLowerCase('pt-BR')))
    const { applyForeign } = await import('../import/foreignWorld')
    // As imagens das notas (retratos) vão para o aparelho antes; se alguma falhar, a ficha vem sem ela.
    let withImage = 0
    const entities = await Promise.all(
      found.entities.filter((e) => !off.has(e.name.toLocaleLowerCase('pt-BR'))).map(async (e) => {
        if (!e.imageFile) return e
        try {
          const { addImage } = await import('../images/add')
          const ext = e.imageFile.name.split('.').pop()?.toLowerCase() ?? 'png'
          const { ref } = await addImage(new Blob([e.imageFile.bytes.slice().buffer], { type: MIME[ext] ?? 'image/png' }), 'retrato')
          withImage++
          return { ...e, imageRef: ref }
        } catch {
          return e
        }
      }),
    )
    const { suggestLinks } = await import('../logic/suggestLinks')
    const chosen = { ...found, entities }
    // O aviso conta o que vai entrar (o universo é o mesmo); "Desfazer" tira tudo de uma vez.
    const { universe: applied, created, existing } = applyForeign(universe, chosen)
    const links = suggestLinks(applied).length
    undoable(
      `${created} ${created === 1 ? 'ficha trazida' : 'fichas trazidas'}${withImage ? `, ${withImage} com imagem` : ''}${existing ? `; ${existing} já existiam e ficaram como estavam` : ''}.${links ? ` Achei ${links} ${links === 1 ? 'ligação escrita' : 'ligações escritas'} nas notas: confira em Ligações.` : ''}`,
      (u) => applyForeign(u, chosen).universe,
    )
    // Quem chega com um mundo pronto vê todas as partes do Mundo desde já (auditoria 26, Duda): a Linha do tempo e os
    // Mapas não ficam escondidos esperando o primeiro uso, como na primeira vez de quem começa do zero.
    showAllParts()
    setFound(null)
    setSkip([])
    onDone?.()
    // Com ligações escritas nas notas ("irmão de [[Mira]]"), o próximo passo é aceitá-las: vai direto para lá.
    if (links) go('relacoes')
  }

  const bringWorld = async () => {
    if (!world || !shown) return
    // O aviso conta o que a prévia mostrou (o universo é o mesmo); "Desfazer" volta tudo de uma vez.
    const opts = { createMissing: true, skip }
    // Com o Organizar à mão, quem trouxe um mundo cai no Para arrumar, que diz por onde começar; o resumo do que chegou
    // fica lá num cartão (e o aviso, curto, ainda tem o Desfazer).
    const applied = world.apply(universe, world.plan, opts).universe
    const organizar = organizeShown(applied)
    undoable(organizar ? 'Mundo trazido. Veja o que arrumar.' : worldDone(shown), (u) => world.apply(u, world.plan, opts).universe)
    if (organizar) {
      // Os nomes das fichas criadas: se a pessoa tocar em "Desfazer", elas somem e o cartão some junto.
      const before = new Set(universe.entities.map((e) => e.id))
      const names = applied.entities.filter((e) => !before.has(e.id)).map((e) => e.name).slice(0, 20)
      remember(`${ARRIVAL_KEY}${universe.id}`, JSON.stringify({ text: worldDone(shown, false), names }))
    }
    // Quem chega com um mundo pronto vê todas as partes do Mundo (como ao trazer de outro app).
    showAllParts()
    setWorld(null)
    setSkip([])
    onDone?.()
    if (organizar) go('arrumar')
    // Sem o Organizar, a teia de ligações novas é o melhor lugar para ver o que chegou.
    else if (shown.relations) go('relacoes')
  }

  const downloadWorld = async () => {
    const [{ exportWorldJson }, { downloadText, fileNameFor }] = await Promise.all([import('../import/worldJson'), import('../export/download')])
    downloadText(fileNameFor(`${universe.name} - mundo`, 'json'), JSON.stringify(exportWorldJson(universe), null, 2), 'application/json')
    toast(`O mundo foi baixado em JSON. Edite fora${noAi ? '' : ' (ou peça a uma IA)'} e traga de volta aqui: nada se repete.`)
  }

  const downloadModel = async () => {
    const [{ worldJsonModel }, { downloadText }] = await Promise.all([import('../import/worldJson'), import('../export/download')])
    downloadText('modelo-mundo-papirus.json', JSON.stringify(worldJsonModel(), null, 2), 'application/json')
    toast('Modelo baixado. Troque os exemplos pelo seu mundo e traga o arquivo aqui.')
  }

  // Neste universo ninguém quer IA: nem o pedido pronto aparece.
  const noAi = universe.settings.noAi === true
  const copyPrompt = async () => {
    const { worldJsonPrompt } = await import('../import/worldJson')
    try {
      await navigator.clipboard.writeText(worldJsonPrompt(universe))
      toast('Pedido copiado. Cole numa IA, troque o começo pelo que quer criar e traga a resposta aqui: em arquivo ou em “Colar o JSON”.')
    } catch {
      toast('Não consegui copiar. Tente de novo.', { tone: 'erro' })
    }
  }

  const byKind = found
    ? [...found.entities.reduce((m, e) => m.set(e.kind, (m.get(e.kind) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])
    : []

  return (
    <section className={page ? 'foreign-import foreign-import-page' : 'settings-card foreign-import'} aria-labelledby={page ? undefined : 'trazer-titulo'} aria-label={page ? 'Trazer de outro app' : undefined}>
      {!page && (
        <h2 id="trazer-titulo" className="section-title">
          <Import size={16} aria-hidden="true" /> Trazer de outro app
        </h2>
      )}
      {found || world ? (
        <h3 ref={preview} className="moving-title">A mudança chegou.</h3>
      ) : (
        <p className="foreign-intro">
          Traga o seu mundo do <strong>Obsidian</strong> (notas .md ou o cofre em .zip), do <strong>Kanka</strong> ou do <strong>World Anvil</strong> (.json ou .zip), ou um <strong>mundo em JSON</strong>. Antes de trazer, você vê o que há em cada caixa e escolhe o que entra. O que já existe não se repete.
        </p>
      )}
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept=".md,.markdown,.txt,.json,.zip,.png,.jpg,.jpeg,.webp,.gif"
        aria-label="Arquivos de outro app"
        onChange={(e) => {
          // Copia a lista antes de limpar o campo (limpar esvazia a lista do navegador).
          if (e.target.files?.length) void read(Array.from(e.target.files))
          e.target.value = ''
        }}
      />
      {world && shown && reports ? (
        <div className="foreign-found">
          <p role="status">{worldPreview(shown, world.plan.fromBackup)}</p>
          {born.length > 0 && (
            // Nomes citados sem ficha (o protagonista que a IA esqueceu, a parte 2 que ainda não veio): criar é o padrão,
            // porque sem eles some quase tudo que os cita; quem desmarca vê quanto fica de fora.
            <div className="foreign-missing">
              <label className="check">
                <input
                  type="checkbox"
                  checked={bornOff.length === 0}
                  ref={(el) => {
                    if (el) el.indeterminate = bornOff.length > 0 && bornOff.length < born.length
                  }}
                  onChange={(e) => setSkip(e.target.checked ? skip.filter((n) => !born.includes(n)) : [...skip, ...born.filter((n) => !skip.includes(n))])}
                />{' '}
                {born.length === 1 ? 'Criar a ficha que o arquivo cita e não traz' : `Criar as ${born.length} fichas que o arquivo cita e não traz`}:{' '}
                {born.slice(0, 6).join(', ')}
                {born.length > 6 ? '…' : '.'}
              </label>
              <p className="small muted">
                {bornOff.length === 0
                  ? `${born.length === 1 ? 'Ela nasce' : 'Elas nascem'} só com o nome, para completar depois (ou trazendo o arquivo que tem ${born.length === 1 ? 'essa ficha' : 'essas fichas'}).`
                  : `Sem ${bornOff.length === 1 ? 'ela' : 'elas'}, fica de fora: ${lostText(shown.lost)}.`}
              </p>
            </div>
          )}
          <WorldList items={reports.base.items} skip={skip} onSkip={setSkip} readOnly={readOnly} extra={worldParts({ ...shown, created: 0, enriched: 0 }, true).join(' · ')} />
          {bornOff.length === 0 && skip.length > 0 && lostAny(shown.lost) && (
            <p className="small muted">Sem {skip.length === 1 ? 'a ficha desmarcada' : 'as fichas desmarcadas'}, fica de fora: {lostText(shown.lost)}.</p>
          )}
          <div className="button-stack">
            <button type="button" className="btn btn-primary" disabled={readOnly || !worldChanges(shown)} onClick={() => void bringWorld()}>
              {worldChanges(shown) ? 'Trazer o mundo' : 'Nada novo para trazer'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setWorld(null)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : found ? (
        <div className="foreign-found">
          <p role="status">
            Achei <strong>{found.entities.length}</strong> {found.entities.length === 1 ? 'ficha' : 'fichas'} ({found.sources.join(', ')}):{' '}
            {byKind.map(([k, n]) => `${n} ${(n === 1 ? kindLabel(k) : kindPlural(k)).toLocaleLowerCase('pt-BR')}`).join(', ')}.
            {found.entities.some((e) => e.secret) && (
              <span> {found.entities.filter((e) => e.secret).length} {found.entities.filter((e) => e.secret).length === 1 ? 'era privada' : 'eram privadas'} no outro app e {found.entities.filter((e) => e.secret).length === 1 ? 'vira' : 'viram'} segredo aqui.</span>
            )}
            {found.entities.some((e) => e.imageFile) && <span> {found.entities.filter((e) => e.imageFile).length} com imagem.</span>}
            {found.skipped > 0 && <span className="muted"> {found.skipped} arquivos ficaram de fora (moldes, configurações, imagens que nenhuma nota usa ou repetidos).</span>}
          </p>
          <WorldList items={foreignItems} skip={skip} onSkip={setSkip} readOnly={readOnly} />
          <div className="button-stack">
            <button type="button" className="btn btn-primary" disabled={readOnly || foreignTaking === 0} onClick={() => void bring()}>
              {foreignTaking === 0 ? 'Nada novo para trazer' : `Trazer ${foreignTaking} ${foreignTaking === 1 ? 'ficha' : 'fichas'}`}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setFound(null)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={page ? 'btn moving-pick' : 'btn'} disabled={busy || readOnly} onClick={() => input.current?.click()}>
          <FileUp size={page ? 22 : 16} aria-hidden="true" /> {busy ? 'Lendo…' : 'Escolher arquivos'}
        </button>
      )}
      {/* Com as caixas à vista, o resto da página sai da frente. */}
      {!found && !world && <div ref={jsonGroup} className="foreign-json" role="group" aria-label="Mundo em JSON">
        <h3 className="foreign-json-title">
          <Braces size={16} aria-hidden="true" /> Mundo em JSON
        </h3>
        <p className="small muted">O mundo num arquivo só: para editar fora{noAi ? '' : ', pedir a uma IA'} ou levar para outro universo. Para trazer de volta, “Escolher arquivos” ou “Colar o JSON”.</p>
        <div className="button-stack">
          {universe.entities.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={() => void downloadWorld()}>
              <Download size={15} aria-hidden="true" /> Baixar o mundo em JSON
            </button>
          )}
          <button type="button" className="btn btn-sm" onClick={() => void downloadModel()}>
            <FileJson size={15} aria-hidden="true" /> Baixar um modelo para preencher
          </button>
          {!readOnly && !noAi && (
            <button type="button" className="btn btn-sm" onClick={() => void copyPrompt()}>
              <Copy size={15} aria-hidden="true" /> Copiar pedido para uma IA
            </button>
          )}
          {!readOnly && !pasting && (
            <button type="button" className="btn btn-sm" onClick={() => setPasting(true)}>
              <ClipboardPaste size={15} aria-hidden="true" /> Colar o JSON
            </button>
          )}
        </div>
        {pasting && (
          <div className="foreign-paste">
            <label className="small" htmlFor="json-colado">
              {noAi ? 'Cole aqui o JSON do mundo:' : 'Cole aqui a resposta da IA (pode vir com o texto em volta):'}
            </label>
            <textarea id="json-colado" rows={6} value={pasted} spellCheck={false} onChange={(e) => setPasted(e.target.value)} />
            <div className="button-stack">
              <button type="button" className="btn btn-primary btn-sm" disabled={busy || !pasted.trim()} onClick={() => void readPasted()}>
                {busy ? 'Lendo…' : 'Ler o JSON'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setPasting(false)
                  setPasted('')
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>}
    </section>
  )
}

const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`

const worldChanges = (r: WorldReport) =>
  r.created + r.enriched + r.relations + r.events + r.stories + r.scenes + r.seeds + r.facts + r.knowledge + r.whoIs + r.monsters + r.tables + r.boards + r.filled > 0

/** O que o mundo em JSON traz, em partes ("3 fichas novas", "2 cenas"…), antes (prévia) ou depois de trazer. */
function worldParts(r: WorldReport, done: boolean, bare = true): string[] {
  return [
    r.created && `${n(r.created, 'ficha nova', 'fichas novas')}${bare && r.bornEmpty.length ? ` (${r.bornEmpty.length} só com o nome)` : ''}`,
    r.enriched && (done ? n(r.enriched, 'ficha completada', 'fichas completadas') : `${n(r.enriched, 'ficha que já existe ganha', 'fichas que já existem ganham')} o que falta`),
    r.relations && n(r.relations, 'ligação', 'ligações'),
    r.events && (done ? n(r.events, 'data', 'datas') : n(r.events, 'data na linha do tempo', 'datas na linha do tempo')),
    r.whoIs && `${r.whoIs} no “Quem é”`,
    r.stories && n(r.stories, 'história', 'histórias'),
    r.scenes && n(r.scenes, 'cena', 'cenas'),
    r.seeds && n(r.seeds, 'ponta solta', 'pontas soltas'),
    r.facts && n(r.facts, 'fato', 'fatos'),
    r.knowledge && `${r.knowledge} em “Quem sabe o quê”`,
    r.monsters && n(r.monsters, 'inimigo no bestiário', 'inimigos no bestiário'),
    r.tables && n(r.tables, 'tabela', 'tabelas'),
    r.boards && n(r.boards, 'tabuleiro', 'tabuleiros'),
    r.filled && n(r.filled, 'outra coisa completada', 'outras coisas completadas'),
  ].filter((x): x is string => Boolean(x))
}

/** O que o mundo em JSON vai fazer, antes de trazer. */
function worldPreview(r: WorldReport, fromBackup: boolean): string {
  const parts = worldParts(r, false)
  const head = fromBackup ? 'Backup do Papirus: traz o que ele tem para este universo' : 'Mundo em JSON'
  if (!parts.length) return `${head}: tudo já está aqui${r.same ? ` (${n(r.same, 'ficha igual', 'fichas iguais')})` : ''}.`
  return `${head}: ${parts.join(', ')}.${r.same ? ` ${n(r.same, 'ficha fica', 'fichas ficam')} como ${r.same === 1 ? 'está' : 'estão'}.` : ''}`
}

const lostAny = (l: WorldReport['lost']) => l.relations + l.facts + l.knowledge > 0

/** O que fica de fora sem as fichas que faltam ("117 ligações, 25 fatos…"). */
function lostText(l: WorldReport['lost']): string {
  const parts = [
    l.relations && n(l.relations, 'ligação', 'ligações'),
    l.facts && n(l.facts, 'fato', 'fatos'),
    l.knowledge && `${l.knowledge} em “Quem sabe o quê”`,
  ].filter((x): x is string => Boolean(x))
  return parts.length ? `${parts.join(', ')} e o que mais cita esses nomes` : 'o que cita esses nomes (onde ficam, quem está nas cenas…)'
}

/** Por que o JSON não abriu, em palavras de quem usa. */
function jsonProblem(p: Extract<WorldText, { ok: false }>): string {
  if (p.problem === 'cortado') return 'O JSON acaba no meio: a resposta da IA parou antes do fim. Peça para ela continuar de onde parou (ou dividir em partes) e traga de novo.'
  return `O JSON tem um erro${p.line ? ` perto da linha ${p.line}` : ''}. Peça para a IA conferir o JSON, ou corrija nesse ponto.`
}

/** O aviso depois de trazer (com Desfazer). */
function worldDone(r: WorldReport, bare = true): string {
  return `Mundo trazido: ${worldParts(r, true, bare).join(', ')}.`
}
