import { CAMPAIGN_HIDDEN, worldLevel } from '../model/kind'
import { CLIMAS, climaOf } from '../model/climas'
import { DAY_NAMES } from '../logic/care'
import { todayKey } from '../logic/stats'
import { InstallButton } from '../ui/InstallButton'
import { CopiesCard } from './CopiesCard'
import { HistoryCard, TrashCard } from './HistoryCards'
import { BookOpen, Camera, ChevronLeft, ChevronRight, Compass, Search, FileJson, FileUp, FolderOpen, GitBranch, HardDrive, RotateCcw, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { QuestionType } from '../logic/continuity'
import { migrate } from '../model/migrations'
import { restoreEmbeddedImages } from '../images/backup'
import { restoreBackupExtras } from '../persistence/backupFile'
import { ImageButtons, Picture } from '../images/Picture'
import type { Universe } from '../model/schema'
import { forkUniverse, newId } from '../model/universe'
import type { SnapshotInfo } from '../persistence/repository'
import { isStoragePersisted, requestPersistentStorage, storageEstimate } from '../persistence/storage'
import { formatBytes } from '../persistence/storageQuota'
import { StorageNotice } from '../ui/StorageNotice'
import { recall, remember, type Prefs } from '../state/prefs'
import { PERFIS, sectorOf } from '../logic/perfil'
import { useWorkspace } from '../state/workspace'
import { Field, Kbd, Select, Toggle, YearInput } from '../ui/bits'
import { ConfirmButton } from '../ui/ConfirmButton'
import { NAV, TOOLS } from '../shell/nav'
import { daysInYear } from '../logic/calendar'
import { modKey } from '../ui/keys'
import { keepNoAi } from '../logic/noAi'
import { BookCard } from './BookCard'
import { playKey, unlockAudio } from '../editor/keySounds'
import { TrazerShortcut } from './TrazerShortcut'
import { ObsidianExport } from './ObsidianExport'
import { WikiCard } from './WikiCard'
import { WritePlanSettings } from './WritePlan'
import { ImagesCard } from './ImagesCard'
import { ServerCard } from './ServerCard'
import { AccentPicker, AccountCard, EntityTemplatesCard, FieldTemplatesCard, ListTemplatesCard } from './SettingsParts'
import { AllTools } from './AllTools'
import { categoryFrom, matches, SETTINGS_CATEGORIES, SETTINGS_GROUPS, SETTINGS_HINTS, type SettingsCategory } from './settingsCategories'
import { useMediaQuery } from '../ui/useMediaQuery'
import { useBackLayer } from '../ui/useBackLayer'
import { useAccount } from '../account/auth'
import { isConfigured } from '../share/server'
import { serverFrom } from '../share/useCodexSync'
import { deleteUniverse } from '../share/withdraw'
import { ViewTop } from '../ui/ViewTop'

const QUESTION_LABEL: Record<QuestionType, string> = {
  'presenca-dupla': 'Personagem em dois lugares no mesmo dia',
  'apos-fim': 'Aparece depois da morte ou do fim registrado',
  'antes-inicio': 'Aparece antes do nascimento ou do início',
  'fatos-divergentes': 'Fatos estabelecidos que se contradizem',
  'descricao-divergente': 'Olhos ou cabelo de cores diferentes (no texto ou na ficha)',
  'morto-reaparece': 'Personagem que morreu e aparece numa cena depois',
  'nome-parecido': 'Nome escrito quase igual a outro (erro de digitação?)',
  'data-impossivel': 'Datas impossíveis (fim antes do começo, dia fora do calendário)',
  'difere-da-lista': 'Ficha que muda o que a lista dela diz (um elfo que vive 80 anos)',
}

const dateFmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })

export default function SettingsView({ onOpenOther }: { onOpenOther: (u: Universe) => void }) {
  const ws = useWorkspace()
  const account = useAccount()
  const { universe, update, prefs, setPref, repo, toast, library } = ws
  const [snapshots, setSnapshots] = useState<SnapshotInfo[]>([])
  const [snapName, setSnapName] = useState('')
  const [forkName, setForkName] = useState('')
  const [storage, setStorage] = useState<{ persisted: boolean; usage: number; quota: number } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const settings = universe.settings
  const [cat, setCat] = useState<SettingsCategory>(() => categoryFrom(ws.nav.id) ?? categoryFrom(recall('ajustes-aba')) ?? 'universo')
  const [query, setQuery] = useState('')
  // No celular, os Ajustes são uma lista: um toque abre a categoria, e o "voltar" volta para a lista.
  const phone = useMediaQuery('(max-width: 760px)')
  const [panelOpen, setPanelOpen] = useState(() => Boolean(categoryFrom(ws.nav.id)))
  useBackLayer(() => setPanelOpen(false), phone && panelOpen && !query)
  const choose = (c: SettingsCategory) => {
    setCat(c)
    setQuery('')
    setPanelOpen(true)
    remember('ajustes-aba', c)
  }
  const current = SETTINGS_CATEGORIES.find((c) => c.id === cat)!
  const listOnPhone = phone && !panelOpen && !query
  const show = (id: SettingsCategory) => (query ? matches(SETTINGS_CATEGORIES.find((c) => c.id === id)!, query) : cat === id)

  const reloadSnapshots = () => void repo.listSnapshots().then(setSnapshots)
  useEffect(reloadSnapshots, [repo])
  useEffect(() => {
    void Promise.all([isStoragePersisted(), storageEstimate()]).then(([persisted, est]) => setStorage({ persisted, usage: est?.usage ?? 0, quota: est?.quota ?? 0 }))
  }, [])

  const setSetting = <K extends keyof Universe['settings']>(k: K, v: Universe['settings'][K]) => update((u) => ({ ...u, settings: { ...u.settings, [k]: v } }))

  const backup = ws.downloadBackup
  const lastBackup = prefs.backups[universe.id]?.last

  /**
   * Troca o conteúdo deste universo (restaurar/importar). Salva tudo e guarda um
   * snapshot do estado atual antes, e reabre a área de trabalho com o novo conteúdo.
   */
  const replaceWith = async (next: Universe, label: string) => {
    await ws.flush()
    await repo.createSnapshot(universe, `Antes de ${label}`)
    onOpenOther({ ...keepNoAi(next, universe), id: universe.id, name: universe.name, updatedAt: new Date().toISOString() })
  }

  const importFile = async (file: File, mode: 'novo' | 'substituir') => {
    try {
      const raw: unknown = JSON.parse(await file.text())
      const imported = migrate(raw).universe
      await restoreEmbeddedImages(raw)
      if (mode === 'novo') onOpenOther({ ...imported, id: newId(), name: `${imported.name} (importado)` })
      else {
        // Substituindo este universo: as versões guardadas e o livro escolhido do backup voltam junto.
        await restoreBackupExtras(repo, raw, universe.id)
        await replaceWith(imported, 'importar o backup')
      }
    } catch (err) {
      toast(`Não foi possível importar: ${err instanceof Error ? err.message : String(err)}`, { tone: 'erro' })
    }
  }
  const [importMode, setImportMode] = useState<'novo' | 'substituir'>('novo')

  return (
    <div className="view settings-view">
      <ViewTop area="Ajustes e dados" tour="config" />

      <div className={`settings-layout${listOnPhone ? ' is-list' : ' is-panel'}`}>
        <nav className="settings-nav" aria-label="Categorias dos ajustes">
          <div className="settings-search">
            <Search size={15} aria-hidden="true" />
            <label htmlFor="ajustes-busca" className="sr-only">
              Procurar nos ajustes
            </label>
            <input id="ajustes-busca" className="input input-sm" type="search" placeholder="Procurar: tema, backup…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {SETTINGS_GROUPS.map((g) => {
            const items = (
              <ul>
                {SETTINGS_CATEGORIES.filter((c) => c.group === g.id).map((c) => (
                  <li key={c.id}>
                    <button type="button" className="settings-nav-item is-rich" aria-current={!query && cat === c.id && !listOnPhone ? 'page' : undefined} onClick={() => choose(c.id)}>
                      <c.icon size={20} aria-hidden="true" />
                      <span className="settings-nav-text">
                        <span>{c.label}</span>
                        <small>{SETTINGS_HINTS[c.id]}</small>
                      </span>
                      <ChevronRight size={16} className="settings-nav-go" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )
            // O avançado (servidor próprio) fica fechado: quem usa o Papirus publicado nunca precisa abrir.
            if (g.id === 'avancado')
              return (
                <details key={g.id} className="settings-group settings-advanced" open={cat === 'servidor' || isConfigured(prefs.server) || undefined}>
                  <summary className="settings-group-label">{g.label}</summary>
                  {items}
                </details>
              )
            return (
              <div key={g.id} className="settings-group" role="group" aria-labelledby={`grupo-${g.id}`}>
                <h2 id={`grupo-${g.id}`} className="settings-group-label">
                  {g.label}
                </h2>
                {items}
              </div>
            )
          })}
        </nav>

      <div className="settings-grid">
        {!query && (
          <header className="settings-panel-head">
            {phone && (
              <button type="button" className="btn btn-ghost btn-sm settings-back" onClick={() => setPanelOpen(false)}>
                <ChevronLeft size={16} aria-hidden="true" /> Ajustes
              </button>
            )}
            <h2 className="settings-panel-title">{current.label}</h2>
            <p className="settings-scope">{current.scope}</p>
          </header>
        )}
        {query && !SETTINGS_CATEGORIES.some((c) => matches(c, query)) && <p className="muted">Nada encontrado para “{query}”.</p>}
        {query && <p className="muted small settings-found">Mostrando: {SETTINGS_CATEGORIES.filter((c) => matches(c, query)).map((c) => c.label).join(', ')}</p>}
{show('universo') && (
        <section className="settings-card">
          <h2 className="section-title">Universo</h2>
          <p className="field-label" id="tipo-universo">
            Este universo é
          </p>
          <div className="segmented" role="radiogroup" aria-labelledby="tipo-universo">
            {(
              [
                ['escrita', 'Escrita'],
                ['campanha', 'Campanha de RPG'],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" role="radio" aria-checked={ws.kind === k} onClick={() => setSetting('kind', k)}>
                {label}
              </button>
            ))}
          </div>
          <p className="muted small">
            {ws.kind === 'campanha'
              ? 'Fica na aba Mesa de Seus universos e abre na Mesa. O menu mostra o que serve para o mestre.'
              : 'Fica no setor Escrita do início e abre no Início do universo.'}
          </p>
          <p className="field-label" id="clima-mundo">
            O clima deste mundo
          </p>
          <div className="clima-choice" role="radiogroup" aria-labelledby="clima-mundo">
            {CLIMAS.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={climaOf(universe) === c.id} className="clima-option" onClick={() => setSetting('clima', c.id === 'caderno' ? undefined : c.id)}>
                <span className="clima-swatch" aria-hidden="true" style={{ background: `linear-gradient(135deg, ${c.swatch[0]} 0 45%, ${c.swatch[1]} 45% 75%, ${c.swatch[2]} 75%)` }} />
                <strong>{c.name}</strong>
                <span className="small muted">{c.hint}</span>
              </button>
            ))}
          </div>
          {climaOf(universe) !== 'caderno' && (
            <div className="segmented clima-modo" role="radiogroup" aria-label="Claro ou escuro">
              {(['escuro', 'claro'] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={(universe.settings.climaModo ?? 'escuro') === m} onClick={() => setSetting('climaModo', m === 'escuro' ? undefined : m)}>
                  {m === 'escuro' ? 'Escuro' : 'Claro'}
                </button>
              ))}
            </div>
          )}
          <p className="muted small">As cores, as letras e as texturas do app inteiro mudam com o clima de cada mundo.</p>
          <p className="field-label" id="nivel-mundo">
            O Mundo deste universo
          </p>
          <div className="level-choice" role="radiogroup" aria-labelledby="nivel-mundo">
            {(
              [
                ['simples', 'Simples', 'Para começar ou para mundos leves. A ficha mostra o essencial: resumo, Quem é, descrição, campos e ligações. Na História ficam a Visão e as Cenas; as Pontas soltas e o Quem sabe o quê só aparecem quando há algo anotado.'],
                ['completo', 'Completo', 'Tudo à mostra: o que é verdade, boato ou segredo, quão pronta está cada ficha, listas, “No jogo” e, na História, as Pontas soltas e o Quem sabe o quê.'],
              ] as const
            ).map(([k, label, desc]) => (
              <button key={k} type="button" role="radio" aria-label={label} aria-describedby={`nivel-${k}`} aria-checked={worldLevel(universe) === k} className="level-option" onClick={() => setSetting('worldLevel', k)}>
                <strong>{label}</strong>
                <span id={`nivel-${k}`} className="small muted">
                  {desc}
                </span>
              </button>
            ))}
          </div>
          <div className="level-example" aria-label="O que muda na ficha de um personagem">
            <p className="field-label">Exemplo: a ficha de um personagem</p>
            <div className="level-example-cols">
              <div>
                <strong>Simples mostra</strong>
                <ul className="small">
                  <li>Nome e resumo</li>
                  <li>Quem é (espécie, povo…)</li>
                  <li>Descrição e campos</li>
                  <li>Ligações com outras fichas</li>
                </ul>
              </div>
              <div>
                <strong>Completo acrescenta</strong>
                <ul className="small">
                  <li>“É verdade no mundo?” (verdade, boato, segredo)</li>
                  <li>“Quão pronta” está a ficha</li>
                  <li>Listas e “No jogo”</li>
                  <li>As Pontas soltas e o Quem sabe o quê sempre à vista, na História</li>
                </ul>
              </div>
            </div>
          </div>
          <p className="muted small">Trocar não apaga nada: o que fica escondido no Simples continua guardado e volta quando você escolhe Completo. Numa ficha, “Mostrar tudo nesta ficha” abre o resto só nela.</p>
          <div className="form-grid">
            <Field label="Nome" wide>
              {(id) => <input id={id} className="input" value={universe.name} onChange={(e) => update((u) => ({ ...u, name: e.target.value }))} />}
            </Field>
            <Field label="Descrição" wide>
              {(id) => <textarea id={id} className="input textarea" rows={2} value={universe.description} onChange={(e) => update((u) => ({ ...u, description: e.target.value }))} />}
            </Field>
            <div className="field field-wide">
              <span className="field-label">Capa</span>
              <div className="cover-field">
                {settings.cover && <Picture value={settings.cover} alt="Capa do universo" className="cover-field-img" />}
                <div className="inline-fields">
                  <ImageButtons value={settings.cover ?? null} use="capa" chooseLabel="Escolher a capa" removeLabel="Tirar a capa" onChange={(v) => setSetting('cover', v)} onError={(m) => toast(m, { tone: 'erro' })} />
                </div>
              </div>
              <span className="field-hint">Aparece no Início e na lista de universos.</span>
            </div>
            <Field label="Rótulo do ano" hint="Texto depois do ano: DC, da Coroa, AA…">
              {(id) => <input id={id} className="input" value={settings.calendarSuffix} onChange={(e) => setSetting('calendarSuffix', e.target.value)} />}
            </Field>
            <Field label="Meta diária de palavras" hint="0 = sem meta">
              {(id) => (
                <input
                  id={id}
                  className="input"
                  inputMode="numeric"
                  value={settings.dailyWordGoal || ''}
                  placeholder="0"
                  onChange={(e) => setSetting('dailyWordGoal', Math.max(0, Math.trunc(Number(e.target.value) || 0)))}
                />
              )}
            </Field>
            <Field label="Meta do livro: palavras" hint="Total que quer ter no universo. Vazio = sem prazo">
              {(id) => (
                <input
                  id={id}
                  className="input"
                  inputMode="numeric"
                  value={settings.deadline?.words || ''}
                  placeholder="Ex.: 60000"
                  onChange={(e) => {
                    const words = Math.max(0, Math.trunc(Number(e.target.value.replace(/\D/g, '')) || 0))
                    setSetting('deadline', words ? { words, date: settings.deadline?.date ?? defaultDeadline() } : null)
                  }}
                />
              )}
            </Field>
            {settings.deadline && (
              <Field label="Até" hint="O Papirus calcula quantas palavras por dia faltam">
                {(id) => (
                  <input id={id} className="input" type="date" value={settings.deadline!.date} onChange={(e) => e.target.value && setSetting('deadline', { ...settings.deadline!, date: e.target.value })} />
                )}
              </Field>
            )}
          </div>
          <label className="check">
            <input type="checkbox" checked={settings.novela !== false} onChange={(e) => setSetting('novela', e.target.checked ? undefined : false)} /> Deixar ler como novela visual
          </label>
          <p className="muted small">No modo leitor, o botão “Novela visual” mostra a cena um trecho por toque, com o rosto de quem fala. Desligado, quem lê só vê o texto.</p>
          <label className="check">
            <input type="checkbox" checked={settings.noAi === true} onChange={(e) => setSetting('noAi', e.target.checked)} /> Este universo nunca usa IA
          </label>
          <p className="muted small">
            Fecha o “Perguntar ao mundo”, a única parte do Papirus com IA, e tira do Trazer o pedido pronto para uma IA. Vale em todos os aparelhos que estiverem com o Papirus atualizado. Mesmo sem marcar, nada vai para uma IA sem você ligar uma chave sua e perguntar.{' '}
            <a href="../privacidade/" target="_blank" rel="noreferrer">
              O que sai do aparelho
            </a>
          </p>
          <CalendarEditor />
        </section>
        )}

{show('menu') && (
        <section className="settings-card">
          <h2 className="section-title">Menu</h2>
          {/* O perfil (fase 1 do plano 08): só escolhe onde se começa. Não muda a ordem do menu nem esconde nada. */}
          <p className="field-label" id="perfil-escolha">
            O que você faz no Papirus
          </p>
          <div className="segmented perfil-ajuste" role="radiogroup" aria-labelledby="perfil-escolha">
            {[...PERFIS.map((x) => [x.id, x.short] as const), ['nenhum', 'Um pouco de tudo'] as const].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={(prefs.perfil ?? 'nenhum') === id}
                onClick={() => {
                  setPref('perfil', id)
                  setPref('sector', sectorOf(id))
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="muted small">
            Muda só onde o app começa: quem cria mundos tem os universos novos no Completo, abrindo nas Fichas, e quem mestra abre a Biblioteca nas Campanhas. Os universos que você já tem ficam como estão, e nada some do menu.
          </p>
          <label className="check">
            <input type="checkbox" checked={prefs.chegada !== false} onChange={(e) => setPref('chegada', e.target.checked)} /> Abrir no Início na primeira vez do dia
          </label>
          <p className="muted small">Na primeira abertura do dia, ou depois de algumas horas fora, o universo abre no Início: onde você parou, o seu bilhete e “Hoje é dia de…”. Desligado, abre direto na tela em que você estava.</p>
          <label className="check">
            <input type="checkbox" checked={prefs.pergunta !== false} onChange={(e) => setPref('pergunta', e.target.checked)} /> Mostrar a pergunta do dia no Início
          </label>
          <p className="muted small">Uma pergunta do seu mundo (“Quem é a Bruxa do Oeste?”); a resposta vira o resumo da ficha. É uma por dia, e dá para pular.</p>
          <label className="field">
            <span>Dia de cuidar do mundo</span>
            <select value={prefs.cuidar ?? ''} onChange={(e) => setPref('cuidar', e.target.value === '' ? undefined : Number(e.target.value))}>
              <option value="">Nenhum dia em especial</option>
              {DAY_NAMES.map((d, i) => (
                <option key={d} value={i}>
                  {d.charAt(0).toUpperCase() + d.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <p className="muted small">Nesse dia, o Início põe “Cuidar do mundo” na frente: até três coisas pequenas, uma por vez.</p>
          <label className="check">
            <input type="checkbox" checked={prefs.folga !== false} onChange={(e) => setPref('folga', e.target.checked)} /> Uma folga por semana não quebra a sequência de dias
          </label>
          <p className="muted small">Se faltar um dia, a sequência continua; o dia de folga não conta como escrito, e só vale uma folga a cada 7 dias. Desligada, qualquer dia sem escrever quebra a sequência.</p>
          <p className="muted small">Esconda o que você não usa (vale para todos os universos deste tipo). Tudo continua acessível pela busca, e nada é apagado.</p>
          <div className="area-toggles">
            {[...NAV.flatMap((g) => g.items.filter((item) => !item.inside)), ...TOOLS].map((item) => (
              <Toggle
                key={item.view}
                label={item.label}
                checked={!ws.hiddenViews.includes(item.view)}
                onChange={(v) => ws.setHiddenViews(v ? ws.hiddenViews.filter((x) => x !== item.view) : [...ws.hiddenViews, item.view])}
              />
            ))}
          </div>
          <div className="inline-fields">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => ws.setHiddenViews(ws.kind === 'campanha' ? CAMPAIGN_HIDDEN : ['rpg'])}>
              Voltar ao padrão
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => ws.setHiddenViews([])}>
              Mostrar tudo
            </button>
          </div>
          <p className="muted small">Quer rever para que serve cada parte da tela?</p>
          <div className="inline-fields">
            <button type="button" className="btn btn-ghost btn-sm" onClick={ws.startTour}>
              <Compass size={14} /> Refazer o tour
            </button>
            <InstallButton hasData />
          </div>
          <p className="muted tiny">
            Papirus {__APP_VERSION__} ·{' '}
            <a href="https://github.com/allanpobre/papirus" target="_blank" rel="noreferrer">
              código e novidades
            </a>{' '}
            ·{' '}
            <a href="../privacidade/" target="_blank" rel="noreferrer">
              privacidade e combinados
            </a>{' '}
            ·{' '}
            <a href="../creditos.txt" target="_blank" rel="noreferrer">
              créditos
            </a>
          </p>
        </section>
        )}

{show('aparencia') && (
        <section className="settings-card">
          <h2 className="section-title">Aparência</h2>
          <AccentPicker value={prefs.accent} onChange={(v) => setPref('accent', v)} />
          <div className="form-grid">
            <Field label="Tema">
              {(id) => (
                <Select<Prefs['theme']>
                  id={id}
                  value={prefs.theme}
                  onChange={(v) => setPref('theme', v)}
                  options={[
                    { value: 'sistema', label: 'Seguir o sistema' },
                    { value: 'claro', label: 'Claro' },
                    { value: 'escuro', label: 'Escuro' },
                  ]}
                />
              )}
            </Field>
            <Field label="Tamanho da letra do app" hint="Menus, listas e fichas. O texto da cena tem o seu tamanho no “Aa” do Escrever.">
              {(id) => (
                <Select<NonNullable<Prefs['appScale']>>
                  id={id}
                  value={prefs.appScale ?? 'normal'}
                  onChange={(v) => setPref('appScale', v === 'normal' ? undefined : v)}
                  options={[
                    { value: 'normal', label: 'Normal' },
                    { value: 'grande', label: 'Grande' },
                    { value: 'maior', label: 'Maior' },
                  ]}
                />
              )}
            </Field>
            <Toggle label="No celular, as partes de cada área (Fichas, Ligações, Mapas…) ficam embaixo, perto do polegar" checked={!!prefs.tabsBottom} onChange={(v) => setPref('tabsBottom', v || undefined)} />
            <Field label="Fonte do texto">
              {(id) => (
                <Select<Prefs['editorFont']>
                  id={id}
                  value={prefs.editorFont}
                  onChange={(v) => setPref('editorFont', v)}
                  options={[
                    { value: 'serifa', label: 'Serifada (Literata)' },
                    { value: 'sem-serifa', label: 'Sem serifa' },
                    { value: 'maquina', label: 'Máquina de escrever (Plex Mono)' },
                  ]}
                />
              )}
            </Field>
            <Field label={`Tamanho do texto: ${prefs.editorSize}px`}>
              {(id) => <input id={id} type="range" min={15} max={26} value={prefs.editorSize} onChange={(e) => setPref('editorSize', Number(e.target.value))} />}
            </Field>
            <Field label="Largura da página">
              {(id) => (
                <Select<Prefs['editorWidth']>
                  id={id}
                  value={prefs.editorWidth}
                  onChange={(v) => setPref('editorWidth', v)}
                  options={[
                    { value: 'estreita', label: 'Estreita' },
                    { value: 'media', label: 'Média' },
                    { value: 'larga', label: 'Larga' },
                  ]}
                />
              )}
            </Field>
          </div>
          <p className="muted tiny">Tema e cor valem para este aparelho, em todos os universos. Dica: o botão de sol/lua no menu lateral troca o tema na hora.</p>
        </section>
        )}

{show('escrita') && (
        <section className="settings-card">
          <h2 className="section-title">Enquanto você escreve</h2>
          <Toggle label="Destacar nomes de fichas conhecidas" checked={prefs.detection} onChange={(v) => setPref('detection', v)} />
          <Toggle label="Procurar nomes ainda não cadastrados" checked={prefs.discovery} onChange={(v) => setPref('discovery', v)} />
          <Toggle label="Mostrar a margem viva" checked={prefs.margin} onChange={(v) => setPref('margin', v)} />
          <Toggle label="Modo máquina de escrever: a linha em que você escreve fica no meio da tela" checked={prefs.typewriter} onChange={(v) => setPref('typewriter', v)} />
          <Toggle label="Destacar só o parágrafo atual (os outros ficam claros)" checked={prefs.focusParagraph} onChange={(v) => setPref('focusParagraph', v)} />
          <Toggle label="Comemorar meta batida, desafio do dia e medalhas novas" checked={prefs.celebrate} onChange={(v) => setPref('celebrate', v)} />
          <Toggle label="Medalhas e nível de escritor (no “Seu ritmo” do Início)" checked={prefs.medalhas !== false} onChange={(v) => setPref('medalhas', v)} />
          <Toggle label="Ficha nova nasce em cartas (rosto, faíscas e ligações)" checked={prefs.birthCards} onChange={(v) => setPref('birthCards', v)} />
          <Field label="Som ao digitar">
            {(id) => (
              <Select<Prefs['keySound']>
                id={id}
                value={prefs.keySound}
                onChange={(v) => {
                  setPref('keySound', v)
                  if (v !== 'nenhum') {
                    unlockAudio()
                    playKey(v, 'letra')
                    setTimeout(() => playKey(v, 'enter'), 180)
                  }
                }}
                options={[
                  { value: 'nenhum', label: 'Nenhum' },
                  { value: 'suave', label: 'Teclado suave' },
                  { value: 'maquina', label: 'Máquina de escrever (com sininho no Enter)' },
                ]}
              />
            )}
          </Field>
          <Toggle label="Mostrar a barra de formatação" checked={prefs.toolbar} onChange={(v) => setPref('toolbar', v)} />
          <p className="muted tiny">Tudo é opcional. Desligado, o Papirus vira um editor silencioso.</p>
        </section>
        )}

        {show('escrita') && <WritePlanSettings />}

{show('escrita') && (
        <section className="settings-card">
          <h2 className="section-title">Perguntas de continuidade</h2>
          {(Object.keys(QUESTION_LABEL) as QuestionType[]).map((t) => (
            <Toggle key={t} label={QUESTION_LABEL[t]} checked={prefs.continuity[t]} onChange={(v) => setPref('continuity', { ...prefs.continuity, [t]: v })} />
          ))}
        </section>
        )}

        {show('historico') && <CopiesCard />}
        {show('historico') && <TrashCard />}
        {show('historico') && <HistoryCard />}

        {show('livros') && <BookCard />}
        {show('livros') && <WikiCard />}
        {show('livros') && <TrazerShortcut />}
        {show('livros') && <ObsidianExport />}

        {show('conta') && <AccountCard />}
        {show('servidor') && <ServerCard />}
        {show('ferramentas') && <AllTools />}

{show('dados') && (
        <section className="settings-card settings-data">
          <h2 className="section-title">Seus dados</h2>
          <StorageNotice where="ajustes" />
          <p className="small">
            Tudo fica neste navegador. O histórico local não substitui um backup: exporte de vez em quando e guarde o arquivo em outro lugar.
          </p>
          <div className="button-stack">
            <button type="button" className="btn btn-primary" onClick={backup}>
              <FileJson size={16} /> Baixar backup completo (.json)
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => ws.go('livro')}>
              <BookOpen size={16} /> Baixar o livro (Word, EPUB, PDF) em Publicar
            </button>
          </div>
          <div className="import-row">
            <Select
              label="Ao importar"
              value={importMode}
              onChange={setImportMode}
              options={[
                { value: 'novo', label: 'Abrir como um novo universo' },
                { value: 'substituir', label: 'Substituir este (guarda uma cópia antes)' },
              ]}
            />
            <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              <FileUp size={16} /> Importar backup
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void importFile(f, importMode)
                e.target.value = ''
              }}
            />
          </div>
          <p className="muted small">{lastBackup ? `Último backup baixado: ${dateFmt.format(new Date(lastBackup))}.` : 'Nenhum backup baixado deste universo ainda.'}</p>
          <Toggle label="Baixar o backup sozinho toda semana (ao abrir o universo)" checked={prefs.autoBackup} onChange={(v) => setPref('autoBackup', v)} />
          {storage && (
            <p className="muted small storage-line">
              <HardDrive size={14} aria-hidden="true" /> {formatBytes(storage.usage)} usados
              {storage.quota > 0 && ` de ${formatBytes(storage.quota)}`} ·{' '}
              {storage.persisted ? (
                'o navegador não vai apagar estes dados sozinho'
              ) : (
                <>
                  o navegador pode apagar estes dados se faltar espaço.{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={async () => {
                      const ok = await requestPersistentStorage()
                      setStorage((s) => (s ? { ...s, persisted: ok } : s))
                      toast(ok ? 'Pronto: o navegador não vai apagar estes dados sozinho.' : 'O navegador não deixou. Faça backups de vez em quando.')
                    }}
                  >
                    Pedir para não apagar
                  </button>
                </>
              )}
            </p>
          )}
        </section>
        )}

        {show('dados') && <FolderCard />}
        {show('dados') && <ImagesCard />}

{show('dados') && (
        <section className="settings-card">
          <h2 className="section-title">Versões guardadas</h2>
          <p className="muted small">Versões do universo inteiro, para voltar atrás. O Papirus guarda uma sozinho a cada 30 minutos de trabalho; as que você nomeia ficam até você apagar.</p>
          <form
            className="inline-fields"
            onSubmit={async (e) => {
              e.preventDefault()
              await ws.flush()
              await repo.createSnapshot(universe, snapName.trim() || 'Guardada à mão')
              setSnapName('')
              reloadSnapshots()
              toast('Versão guardada')
            }}
          >
            <label htmlFor="snap-name" className="sr-only">
              Nome da versão
            </label>
            <input id="snap-name" className="input" placeholder="Antes de reescrever o ato 2" value={snapName} onChange={(e) => setSnapName(e.target.value)} />
            <button type="submit" className="btn btn-ghost">
              <Camera size={16} /> Criar
            </button>
          </form>
          <ul className="snapshots">
            {snapshots.map((s) => (
              <li key={s.id} className="snapshot">
                <span className="snapshot-name">{s.name}</span>
                <span className="muted small">
                  {dateFmt.format(new Date(s.at))} · {s.words.toLocaleString('pt-BR')} palavras
                </span>
                <ConfirmButton
                  className="btn btn-ghost btn-sm"
                  question="Voltar para esta versão? O estado de agora vira uma versão guardada antes."
                  confirmLabel="Voltar para esta"
                  onConfirm={async () => {
                    try {
                      await replaceWith(await repo.readSnapshot(s.id), 'voltar para a versão')
                    } catch (err) {
                      toast(err instanceof Error ? err.message : 'Falha ao restaurar', { tone: 'erro' })
                    }
                  }}
                >
                  <RotateCcw size={14} /> Voltar para esta
                </ConfirmButton>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={async () => onOpenOther({ ...keepNoAi(await repo.readSnapshot(s.id), universe), id: newId(), name: `${universe.name} — ${s.name}` })}
                >
                  Abrir como cópia
                </button>
                <ConfirmButton
                  className="btn-icon btn-sm"
                  title="Apagar esta versão"
                  question="Apagar?"
                  confirmLabel="Apagar"
                  onConfirm={async () => {
                    await repo.deleteSnapshot(s.id)
                    reloadSnapshots()
                  }}
                >
                  <Trash2 size={14} aria-label="Apagar esta versão" />
                </ConfirmButton>
              </li>
            ))}
          </ul>
        </section>
        )}

{show('universo') && <FieldTemplatesCard />}

{show('universo') && <ListTemplatesCard />}

{show('universo') && <EntityTemplatesCard />}

{show('universo') && (
        <section className="settings-card">
          <h2 className="section-title">Nomes que a descoberta não sugere</h2>
          <p className="muted small">Palavras que você marcou como “não é nome” na Revisão.</p>
          {settings.ignoredNames.length === 0 ? (
            <p className="muted small">Nenhum.</p>
          ) : (
            <div className="chips">
              {settings.ignoredNames.map((n) => (
                <span key={n} className="chip">
                  {n}
                  <button type="button" className="chip-x" aria-label={`Voltar a sugerir ${n}`} onClick={() => setSetting('ignoredNames', settings.ignoredNames.filter((x) => x !== n))}>
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>
        )}

{show('universo') && (
        <section className="settings-card">
          <h2 className="section-title">E se…?</h2>
          <p className="muted small">
            Crie uma cópia isolada do universo para explorar uma realidade alternativa. O universo principal não muda.
          </p>
          <form
            className="inline-fields"
            onSubmit={async (e) => {
              e.preventDefault()
              await ws.flush()
              onOpenOther(forkUniverse(universe, `E se… ${forkName.trim() || universe.name}`))
            }}
          >
            <label htmlFor="fork-name" className="sr-only">
              Nome da realidade alternativa
            </label>
            <input id="fork-name" className="input" placeholder="Kael tivesse morrido na Queda?" value={forkName} onChange={(e) => setForkName(e.target.value)} />
            <button type="submit" className="btn btn-ghost">
              <GitBranch size={16} /> Criar ramo
            </button>
          </form>
        </section>
        )}

{show('menu') && (
        <section className="settings-card">
          <h2 className="section-title">Atalhos</h2>
          <dl className="shortcuts">
            <div><dt><Kbd>{modKey}</Kbd> <Kbd>K</Kbd></dt><dd>Buscar em tudo</dd></div>
            <div><dt><Kbd>{modKey}</Kbd> <Kbd>Shift</Kbd> <Kbd>I</Kbd></dt><dd>Anotar uma ideia</dd></div>
            <div><dt><Kbd>{modKey}</Kbd> <Kbd>F</Kbd></dt><dd>Procurar e trocar na cena (e no livro todo)</dd></div>
            <div><dt><Kbd>{modKey}</Kbd> <Kbd>Shift</Kbd> <Kbd>F</Kbd></dt><dd>Modo foco</dd></div>
            <div><dt><Kbd>{modKey}</Kbd> + clique</dt><dd>Espiar a ficha de um nome no texto</dd></div>
            <div><dt><Kbd>---</Kbd></dt><dd>Separador de cena</dd></div>
            <div><dt><Kbd>{modKey}</Kbd> <Kbd>S</Kbd></dt><dd>Salvar agora (o salvamento já é automático)</dd></div>
          </dl>
        </section>
        )}

{show('universo') && (
        <section className="settings-card settings-danger">
          <h2 className="section-title">Apagar este universo</h2>
          <p className="muted small">Vai para “Apagados recentemente”, em Seus universos, e fica lá por 30 dias para recuperar.</p>
          <ConfirmButton
            className="btn btn-danger"
            question="Apagar este universo? Ele fica 30 dias em “Apagados recentemente” para recuperar."
            confirmLabel="Apagar universo"
            onConfirm={async () => {
              // Salva antes de apagar, para que nenhuma gravação pendente recrie o universo depois.
              await ws.flush()
              // Volta logo para a Casa; o servidor termina por trás (e o aviso, se houver, aparece lá).
              await deleteUniverse(library, universe.id, { account, codexServer: serverFrom(prefs) })
              ws.closeUniverse()
            }}
          >
            <Trash2 size={16} /> Apagar este universo…
          </ConfirmButton>
        </section>
        )}
      </div>
      </div>
    </div>
  )
}

/** Áreas escondidas por perfil de uso. */
function CalendarEditor() {
  const { universe, update } = useWorkspace()
  const months = universe.settings.calendarMonths
  const setMonths = (m: typeof months) => update((u) => ({ ...u, settings: { ...u.settings, calendarMonths: m } }))
  return (
    <div className="calendar-editor">
      <h3 className="section-label">Meses do calendário</h3>
      {months.length === 0 ? (
        <p className="muted small">Sem meses, as datas são “ano” e “dia do ano”. Adicione meses para escrever “12 de Neblina”.</p>
      ) : (
        <ol className="month-list">
          {months.map((m, i) => (
            <li key={i} className="month-row">
              <span className="muted tabular small">{i + 1}.</span>
              <input
                className="input input-sm"
                aria-label={`Nome do mês ${i + 1}`}
                value={m.name}
                onChange={(e) => setMonths(months.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              />
              <YearInput label={`Dias do mês ${i + 1}`} value={m.days} onChange={(v) => v !== null && v > 0 && setMonths(months.map((x, j) => (j === i ? { ...x, days: v } : x)))} />
              <span className="muted tiny">dias</span>
              <button type="button" className="btn-icon btn-sm" aria-label={`Remover ${m.name}`} onClick={() => setMonths(months.filter((_, j) => j !== i))}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="inline-fields">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMonths([...months, { name: `Mês ${months.length + 1}`, days: 30 }])}>
          + Mês
        </button>
        {months.length > 0 && <span className="muted tiny">{daysInYear(months)} dias no ano</span>}
      </div>
    </div>
  )
}

function FolderCard() {
  const { folder } = useWorkspace()
  const timeFmt = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' })
  return (
    <section className="settings-card">
      <h2 className="section-title">
        <FolderOpen size={17} aria-hidden="true" /> Pasta no computador
      </h2>
      {!folder.supported ? (
        <p className="small">
          Este navegador não permite salvar numa pasta. No Chrome, Edge ou Opera, o Papirus mantém uma cópia do universo numa pasta sua (Dropbox, Drive, Git…). Aqui, use o
          backup em JSON.
        </p>
      ) : folder.name ? (
        <>
          <p className="small">
            Salvando em <strong>{folder.name}</strong>
            {folder.state === 'ok' && folder.lastSync && ` · atualizada às ${timeFmt.format(new Date(folder.lastSync))}`}
            {folder.state === 'escrevendo' && ' · salvando…'}
            {folder.state === 'pendente' && ' · precisa de permissão de novo'}
          </p>
          {folder.error && (
            <p className="notice notice-error small" role="alert">
              {folder.error}
            </p>
          )}
          <div className="inline-fields">
            {folder.state === 'pendente' ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void folder.reconnect()}>
                Reconectar
              </button>
            ) : (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void folder.syncNow()}>
                Salvar agora
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void folder.connect()}>
              Trocar pasta
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void folder.disconnect()}>
              Parar de salvar na pasta
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="small">
            Mantenha uma cópia sempre atualizada numa pasta do computador: o backup completo, cada cena em Markdown e cada ficha num arquivo. Se o navegador perder os dados,
            é só reabrir a pasta.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => void folder.connect()}>
            <FolderOpen size={16} /> Escolher pasta
          </button>
        </>
      )}
    </section>
  )
}

/** Prazo sugerido ao criar a meta do livro: daqui a três meses. */
function defaultDeadline(): string {
  const d = new Date()
  d.setMonth(d.getMonth() + 3)
  return todayKey(d)
}
