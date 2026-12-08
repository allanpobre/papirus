import { Braces, Copy, Download, FileJson, FileUp, Import } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ForeignFile, ForeignWorld } from '../import/foreignWorld'
import type { WorldPlan, WorldReport } from '../import/worldJson'
import { kindLabel, kindPlural } from '../model/labels'
import { useWorkspace } from '../state/workspace'

const IMAGE = /\.(png|jpe?g|webp|gif)$/i
const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }

/**
 * Trazer um mundo de outro app: Obsidian (notas .md ou o cofre em .zip), Kanka e World Anvil
 * (exportações em JSON ou .zip), ou o mundo em JSON (do Papirus, de uma IA ou de outro universo), que traz também
 * ligações, linha do tempo, "Quem é", histórias e cenas, pistas, fatos e o bestiário. Mostra o que achou antes de trazer; nada é apagado.
 */
export function ForeignImport({ onDone, focoJson = false }: { onDone?: () => void; focoJson?: boolean }) {
  const { universe, update, undoable, toast, readOnly, showAllParts, go } = useWorkspace()
  const input = useRef<HTMLInputElement>(null)
  const jsonGroup = useRef<HTMLDivElement>(null)
  const [found, setFound] = useState<ForeignWorld | null>(null)
  // O mundo em JSON: o plano lido e o que ele faria neste universo agora.
  const [world, setWorld] = useState<{ plan: WorldPlan; report: WorldReport } | null>(null)
  const [busy, setBusy] = useState(false)

  // Vindo do botão "Mundo em JSON": a janela abre já nessa parte (no celular ela fica abaixo do começo do texto).
  useEffect(() => {
    if (focoJson) jsonGroup.current?.scrollIntoView({ block: 'center' })
  }, [focoJson])

  const read = async (files: File[]) => {
    setBusy(true)
    try {
      // Um .json só: pode ser o mundo em JSON (com ligações, cenas, fatos…) ou um backup do Papirus.
      if (files.length === 1 && /\.json$/i.test(files[0].name)) {
        const { readWorldJson, applyWorldJson } = await import('../import/worldJson')
        let plan: WorldPlan | null = null
        try {
          plan = readWorldJson(JSON.parse(await files[0].text()))
        } catch {
          plan = null
        }
        if (plan) {
          setFound(null)
          setWorld({ plan, report: applyWorldJson(universe, plan).report })
          return
        }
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
      setFound(w.entities.length ? w : null)
    } catch {
      toast('Não consegui ler esses arquivos.', { tone: 'erro' })
    } finally {
      setBusy(false)
    }
  }

  const bring = async () => {
    if (!found) return
    const { applyForeign } = await import('../import/foreignWorld')
    // As imagens das notas (retratos) vão para o aparelho antes; se alguma falhar, a ficha vem sem ela.
    let withImage = 0
    const entities = await Promise.all(
      found.entities.map(async (e) => {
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
    let created = 0
    let existing = 0
    let links = 0
    const { suggestLinks } = await import('../logic/suggestLinks')
    update((u) => {
      const out = applyForeign(u, { ...found, entities })
      created = out.created
      existing = out.existing
      links = suggestLinks(out.universe).length
      return out.universe
    })
    toast(
      `${created} ${created === 1 ? 'ficha trazida' : 'fichas trazidas'}${withImage ? `, ${withImage} com imagem` : ''}${existing ? `; ${existing} já existiam e ficaram como estavam` : ''}.${links ? ` Achei ${links} ${links === 1 ? 'ligação escrita' : 'ligações escritas'} nas notas: confira em Ligações.` : ''}`,
    )
    // Quem chega com um mundo pronto vê todas as partes do Mundo desde já (auditoria 26, Duda): a Linha do tempo e os
    // Mapas não ficam escondidos esperando o primeiro uso, como na primeira vez de quem começa do zero.
    showAllParts()
    setFound(null)
    onDone?.()
    // Com ligações escritas nas notas ("irmão de [[Mira]]"), o próximo passo é aceitá-las: vai direto para lá.
    if (links) go('relacoes')
  }

  const bringWorld = async () => {
    if (!world) return
    const { applyWorldJson } = await import('../import/worldJson')
    // O aviso conta o que a prévia mostrou (o universo é o mesmo); "Desfazer" volta tudo de uma vez.
    undoable(worldDone(world.report), (u) => applyWorldJson(u, world.plan).universe)
    // Quem chega com um mundo pronto vê todas as partes do Mundo (como ao trazer de outro app).
    showAllParts()
    setWorld(null)
    onDone?.()
    // Com ligações novas, a teia é o melhor lugar para ver o que chegou.
    if (world.report.relations) go('relacoes')
  }

  const downloadWorld = async () => {
    const [{ exportWorldJson }, { downloadText, fileNameFor }] = await Promise.all([import('../import/worldJson'), import('../export/download')])
    downloadText(fileNameFor(`${universe.name} - mundo`, 'json'), JSON.stringify(exportWorldJson(universe), null, 2), 'application/json')
    toast('O mundo foi baixado em JSON. Edite fora (ou peça a uma IA) e traga de volta aqui: nada se repete.')
  }

  const downloadModel = async () => {
    const [{ worldJsonModel }, { downloadText }] = await Promise.all([import('../import/worldJson'), import('../export/download')])
    downloadText('modelo-mundo-papirus.json', JSON.stringify(worldJsonModel(), null, 2), 'application/json')
    toast('Modelo baixado. Troque os exemplos pelo seu mundo e traga o arquivo aqui.')
  }

  const copyPrompt = async () => {
    const { worldJsonPrompt } = await import('../import/worldJson')
    try {
      await navigator.clipboard.writeText(worldJsonPrompt(universe))
      toast('Pedido copiado. Cole numa IA, troque o começo pelo que quer criar e traga o JSON que ela responder (salvo num arquivo .json).')
    } catch {
      toast('Não consegui copiar. Tente de novo.', { tone: 'erro' })
    }
  }

  const byKind = found
    ? [...found.entities.reduce((m, e) => m.set(e.kind, (m.get(e.kind) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])
    : []

  return (
    <section className="settings-card foreign-import" aria-labelledby="trazer-titulo">
      <h2 id="trazer-titulo" className="section-title">
        <Import size={16} aria-hidden="true" /> Trazer de outro app
      </h2>
      <p className="small">
        Do <strong>Obsidian</strong> (notas .md ou o cofre em .zip), do <strong>Kanka</strong> ou do <strong>World Anvil</strong> (exportação em .json ou .zip). Cada nota vira uma ficha, com o tipo tirado da pasta ou da categoria; as menções viram links sozinhas.
      </p>
      <p className="small">
        Ou um <strong>mundo em JSON</strong> (baixado daqui, de outro universo ou feito por uma IA): traz fichas, ligações, linha do tempo, “Quem é”, histórias e cenas, pistas e mistérios, fatos e o bestiário. O que já existe não se repete.
      </p>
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
      {world ? (
        <div className="foreign-found" role="status">
          <p>{worldPreview(world.report, world.plan.fromBackup)}</p>
          {world.report.unknown.length > 0 && (
            <p className="small muted">
              Não achei {world.report.unknown.length === 1 ? 'esta ficha' : 'estas fichas'}, e o que {world.report.unknown.length === 1 ? 'cita ela' : 'cita elas'} fica de fora: {world.report.unknown.slice(0, 8).join(', ')}
              {world.report.unknown.length > 8 ? '…' : '.'}
            </p>
          )}
          <div className="button-stack">
            <button type="button" className="btn btn-primary" disabled={readOnly || !worldChanges(world.report)} onClick={() => void bringWorld()}>
              {worldChanges(world.report) ? 'Trazer o mundo' : 'Nada novo para trazer'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setWorld(null)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : found ? (
        <div className="foreign-found" role="status">
          <p>
            Achei <strong>{found.entities.length}</strong> {found.entities.length === 1 ? 'ficha' : 'fichas'} ({found.sources.join(', ')}):{' '}
            {byKind.map(([k, n]) => `${n} ${(n === 1 ? kindLabel(k) : kindPlural(k)).toLocaleLowerCase('pt-BR')}`).join(', ')}.
            {found.entities.some((e) => e.secret) && (
              <span> {found.entities.filter((e) => e.secret).length} {found.entities.filter((e) => e.secret).length === 1 ? 'era privada' : 'eram privadas'} no outro app e {found.entities.filter((e) => e.secret).length === 1 ? 'vira' : 'viram'} segredo aqui.</span>
            )}
            {found.entities.some((e) => e.imageFile) && <span> {found.entities.filter((e) => e.imageFile).length} com imagem.</span>}
            {found.skipped > 0 && <span className="muted"> {found.skipped} arquivos ficaram de fora (moldes, configurações, imagens que nenhuma nota usa ou repetidos).</span>}
          </p>
          <div className="button-stack">
            <button type="button" className="btn btn-primary" disabled={readOnly} onClick={() => void bring()}>
              Trazer {found.entities.length} {found.entities.length === 1 ? 'ficha' : 'fichas'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setFound(null)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn" disabled={busy || readOnly} onClick={() => input.current?.click()}>
          <FileUp size={16} aria-hidden="true" /> {busy ? 'Lendo…' : 'Escolher arquivos'}
        </button>
      )}
      <div ref={jsonGroup} className="foreign-json" role="group" aria-label="Mundo em JSON">
        <h3 className="foreign-json-title">
          <Braces size={16} aria-hidden="true" /> Mundo em JSON
        </h3>
        <p className="small muted">Fichas, ligações, cenas e o resto num arquivo só: para editar fora, pedir a uma IA ou levar para outro universo. Para trazer de volta, use “Escolher arquivos”, acima.</p>
        <div className="button-stack">
          {universe.entities.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={() => void downloadWorld()}>
              <Download size={15} aria-hidden="true" /> Baixar o mundo em JSON
            </button>
          )}
          <button type="button" className="btn btn-sm" onClick={() => void downloadModel()}>
            <FileJson size={15} aria-hidden="true" /> Baixar um modelo para preencher
          </button>
          {!readOnly && (
            <button type="button" className="btn btn-sm" onClick={() => void copyPrompt()}>
              <Copy size={15} aria-hidden="true" /> Copiar pedido para uma IA
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`

const worldChanges = (r: WorldReport) =>
  r.created + r.enriched + r.relations + r.events + r.stories + r.scenes + r.seeds + r.facts + r.knowledge + r.whoIs + r.monsters + r.tables + r.filled > 0

/** O que o mundo em JSON traz, em partes ("3 fichas novas", "2 cenas"…), antes (prévia) ou depois de trazer. */
function worldParts(r: WorldReport, done: boolean): string[] {
  return [
    r.created && n(r.created, 'ficha nova', 'fichas novas'),
    r.enriched && (done ? n(r.enriched, 'ficha completada', 'fichas completadas') : `${n(r.enriched, 'ficha que já existe ganha', 'fichas que já existem ganham')} o que falta`),
    r.relations && n(r.relations, 'ligação', 'ligações'),
    r.events && (done ? n(r.events, 'data', 'datas') : n(r.events, 'data na linha do tempo', 'datas na linha do tempo')),
    r.whoIs && `${r.whoIs} no “Quem é”`,
    r.stories && n(r.stories, 'história', 'histórias'),
    r.scenes && n(r.scenes, 'cena', 'cenas'),
    r.seeds && n(r.seeds, 'pista ou mistério', 'pistas e mistérios'),
    r.facts && n(r.facts, 'fato', 'fatos'),
    r.knowledge && `${r.knowledge} em “Quem sabe o quê”`,
    r.monsters && n(r.monsters, 'inimigo no bestiário', 'inimigos no bestiário'),
    r.tables && n(r.tables, 'tabela', 'tabelas'),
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

/** O aviso depois de trazer (com Desfazer). */
function worldDone(r: WorldReport): string {
  return `Mundo trazido: ${worldParts(r, true).join(', ')}.`
}
