import { ChevronDown, Copy, Download, Eye, EyeOff, X } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { downloadText, fileNameFor } from '../../export/download'
import { codexMarkdown, factSentence, revelationLabel } from '../../logic/codex'
import { relationSentence } from '../../logic/relations'
import type { Entity, Group, Revelation } from '../../model/schema'
import { byId, draftRevelation, entityName, insert, patch } from '../../model/universe'
import { DEPTH_NOW, depthKnown, hideKnown, knownBySession, setKnown, type KnownEntity, type KnownGroup } from '../../rpg/reveal'
import { useWorkspace } from '../../state/workspace'
import { Select } from '../../ui/bits'
import { EntityPicker } from '../../ui/EntityPicker'
import { Fold } from '../../ui/Fold'
import { Modal } from '../../ui/Modal'
import { MovedHint } from '../../ui/MovedHint'
import { Rosto } from '../../ui/Rosto'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { codexSnapshot } from '../../share/snapshot'
import { CodexDoc } from './CodexDoc'
import { useRpg } from './rpgContext'
import { SharePanel } from './SharePanel'
import { useReveal } from './useReveal'

const TARGET_LABEL: Record<Revelation['target'], string> = {
  entidade: 'Ficha',
  fato: 'Fato',
  evento: 'Evento',
  pista: 'Pista',
  mapa: 'Mapa',
  marcador: 'Marcador de mapa',
  relacao: 'Ligação',
}

const DEPTHS: [Revelation['depth'], string][] = [
  ['nome', 'Só o nome'],
  ['resumo', 'O resumo'],
  ['completo', 'Tudo'],
]
/** A partir de quantas coisas as sessões mais antigas ficam recolhidas. */
const MANY = 12

/** “O grupo sabe”: a busca para revelar no alto, o que já foi descoberto por sessão, e como os jogadores veem. */
export function CodexTab({ group }: { group: Group }) {
  const { universe, update, readOnly } = useWorkspace()
  const phone = useMediaQuery('(max-width: 760px)')
  const [seeing, setSeeing] = useState(false)
  const known = useMemo(() => knownBySession(universe, group.id), [universe, group.id])

  // As mais novas à vista (a última sessão, sempre); passou de MANY coisas, o resto fica recolhido.
  const size = (gs: KnownGroup[]) => gs.reduce((n, g) => n + g.entities.length + g.others.length, 0)
  const newest = known.find((g) => g.session !== null)
  const newestAt = newest ? known.indexOf(newest) : 0
  const cut = known.findIndex((_, i) => i > newestAt && size(known.slice(0, i)) >= MANY)
  const recent = cut < 0 ? known : known.slice(0, cut)
  const older = cut < 0 ? [] : known.slice(cut)

  return (
    <div className="codex-layout">
      <section className="codex-manage" aria-label="O que o grupo já sabe">
        <h2 className="gsabe-title">O grupo sabe</h2>
        <MovedHint id="codex-nome">O Codex agora se chama “O grupo sabe”. O que você já revelou continua aqui, e o link dos jogadores é o mesmo.</MovedHint>
        {!readOnly && <RevealSearch group={group} />}
        {known.length === 0 && <p className="muted small">Nada ainda. Os jogadores só veem o que você revelar; os trechos marcados como segredo nunca aparecem.</p>}
        {recent.map((g) => (
          <KnownSession key={g.session ?? 'fora'} group={group} known={g} first={g === newest} />
        ))}
        {older.length > 0 && (
          <Fold id="codex-antigas" title={`Descobertas mais antigas (${size(older)})`} defaultOpen={false}>
            {older.map((g) => (
              <KnownSession key={g.session ?? 'fora'} group={group} known={g} />
            ))}
          </Fold>
        )}
        {phone && (
          <button type="button" className="btn gsabe-see" onClick={() => setSeeing(true)}>
            <Eye size={16} aria-hidden="true" /> Ver como o jogador vê
          </button>
        )}
        {!readOnly && (
          <label className="toggle">
            <input type="checkbox" role="switch" checked={group.showSheetsInCodex} onChange={(e) => update((u) => patch(u, 'groups', group.id, { showSheetsInCodex: e.target.checked }))} />
            <span className="toggle-track" aria-hidden="true" />
            <span>Mostrar também as fichas dos personagens dos jogadores</span>
          </label>
        )}
        <SharePanel group={group} />
      </section>

      {!phone && (
        <section className="codex-preview" aria-label="Como os jogadores veem">
          <PlayerPreview group={group} />
        </section>
      )}
      {phone && seeing && (
        <Modal title="Como o jogador vê" className="gsabe-preview" onClose={() => setSeeing(false)}>
          <PlayerPreview group={group} folded />
        </Modal>
      )}
    </div>
  )
}

/** A busca do alto: acha a ficha e, num toque, conta só o nome, o resumo ou tudo. O resto (fato, pista, mapa…) abre à parte. */
function RevealSearch({ group }: { group: Group }) {
  const { universe } = useWorkspace()
  const { activeSession } = useRpg()
  const [picked, setPicked] = useState<string | null>(null)
  const [other, setOther] = useState(false)
  const entity = picked ? byId(universe, 'entities', picked) : undefined
  return (
    <div className="gsabe-search">
      {entity ? (
        <div className="gsabe-pick" role="group" aria-label={`Contar ao grupo sobre ${entity.name}`}>
          <div className="gsabe-pick-head">
            <Rosto ficha={entity} size="m" />
            <strong className="gsabe-name">{entity.name}</strong>
            <button type="button" className="btn-icon" aria-label="Escolher outra ficha" onClick={() => setPicked(null)}>
              <X size={16} />
            </button>
          </div>
          <p className="muted small">Quanto o grupo fica sabendo?</p>
          <DepthChoice group={group} entity={entity} onDone={() => setPicked(null)} />
        </div>
      ) : (
        <EntityPicker label="Revelar alguém ou algum lugar" hideLabel placeholder="Revelar alguém ou algum lugar…" value={null} onChange={setPicked} allowCreate={false} />
      )}
      <button type="button" className="btn btn-sm" onClick={() => setOther(true)}>
        Fato, pista, mapa…
      </button>
      {other && (
        <Modal title="Revelar para o grupo" about="Um fato, um evento, uma pista, um mapa ou uma ligação. Aparece na hora no celular dos jogadores." onClose={() => setOther(false)}>
          <RevealForm group={group} sessionId={activeSession?.id ?? null} first="fato" onDone={() => setOther(false)} />
        </Modal>
      )}
    </div>
  )
}

/** Só o nome, o resumo ou tudo: um toque já vale, com Desfazer. */
function DepthChoice({ group, entity, onDone }: { group: Group; entity: Entity; onDone?: () => void }) {
  const { universe } = useWorkspace()
  const reveal = useReveal()
  const { activeSession } = useRpg()
  const now = depthKnown(universe, group.id, entity.id)
  return (
    <div className="gsabe-depth" role="group" aria-label={`Quanto o grupo sabe de ${entity.name}`}>
      {DEPTHS.map(([d, label]) => (
        <button
          key={d}
          type="button"
          className="btn btn-sm"
          aria-pressed={now === d}
          onClick={() => {
            if (now !== d) reveal(`O grupo sabe ${DEPTH_NOW[d]} de ${entity.name}`, (u) => setKnown(u, group.id, activeSession?.id ?? null, entity.id, d))
            onDone?.()
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function KnownSession({ group, known: g, first = false }: { group: Group; known: KnownGroup; first?: boolean }) {
  const { universe, readOnly } = useWorkspace()
  const reveal = useReveal()
  // Tudo o que estava nela já aparece dentro da ficha de alguém.
  if (!g.entities.length && !g.others.length) return null
  const title = g.session === null ? 'Fora de sessão' : first ? `Descoberto na sessão ${g.session}` : `Sessão ${g.session}`
  return (
    <section className="gsabe-session" aria-label={title}>
      <h3 className="gsabe-when">{title}</h3>
      {g.entities.length > 0 && (
        <ul className="gsabe-list">
          {g.entities.map((k) => (
            <KnownCard key={k.entity.id} group={group} known={k} />
          ))}
        </ul>
      )}
      {g.others.length > 0 && (
        <ul className="gsabe-others">
          {g.others.map((r) => {
            const label = revelationLabel(universe, r)
            return (
              <li key={r.id} className="reveal-row">
                <span className="reveal-label">{label}</span>
                {/* Pista, mapa, marcador e ligação já trazem o tipo no nome. */}
                {(r.target === 'fato' || r.target === 'evento') && <span className="muted tiny">{TARGET_LABEL[r.target]}</span>}
                {!readOnly && <HideButton label={label} onClick={() => reveal(`Escondido de novo: ${label}`, (u) => hideKnown(u, group.id, r.target, r.targetId))} />}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

const HideButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="btn-icon btn-xs" aria-label={`Esconder ${label} de novo`} title="Esconder de novo" onClick={onClick}>
    <X size={14} />
  </button>
)

/** Uma ficha que o grupo conhece: o rosto e o quanto se sabe; aberta, muda o quanto, mostra as ligações e esconde de novo. */
function KnownCard({ group, known: { entity, depth, relations } }: { group: Group; known: KnownEntity }) {
  const { universe, peek, readOnly } = useWorkspace()
  const reveal = useReveal()
  const [open, setOpen] = useState(false)
  const bodyId = useId()
  return (
    <li className={`gsabe-card${open ? ' is-open' : ''}`}>
      <button type="button" className="gsabe-row" aria-expanded={open} aria-controls={open ? bodyId : undefined} onClick={() => setOpen(!open)}>
        <Rosto ficha={entity} size="m" />
        <span className="gsabe-who">
          <strong className="gsabe-name">{entity.name}</strong>
          <span className="gsabe-about">
            {DEPTH_NOW[depth]}
            {relations.length > 0 && `, e ${relations.length === 1 ? '1 ligação' : `${relations.length} ligações`}`}
          </span>
        </span>
        <ChevronDown size={18} className="gsabe-go" aria-hidden="true" />
      </button>
      {open && (
        <div className="gsabe-body" id={bodyId}>
          {!readOnly && <DepthChoice group={group} entity={entity} />}
          {relations.length > 0 && (
            <ul className="gsabe-others">
              {relations.map((r) => {
                const label = relationSentence(universe, r)
                return (
                  <li key={r.id} className="reveal-row">
                    <span className="reveal-label">{label}</span>
                    {!readOnly && <HideButton label={label} onClick={() => reveal(`Escondido de novo: ${label}`, (u) => hideKnown(u, group.id, 'relacao', r.id))} />}
                  </li>
                )
              })}
            </ul>
          )}
          <div className="gsabe-acts">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => peek(entity.id)}>
              Ver a ficha
            </button>
            {!readOnly && (
              <button type="button" className="btn btn-ghost btn-sm" aria-label={`Esconder ${entity.name} de novo`} onClick={() => reveal(`Escondido de novo: ${entity.name}${relations.length ? ', com as ligações' : ''}`, (u) => hideKnown(u, group.id, 'entidade', entity.id))}>
                <EyeOff size={15} aria-hidden="true" /> Esconder de novo
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

/** Exatamente o que chega ao celular dos jogadores, até agora ou até uma sessão; dá para copiar e baixar. */
function PlayerPreview({ group, folded = false }: { group: Group; folded?: boolean }) {
  const { universe, toast } = useWorkspace()
  const sessions = universe.sessions.filter((s) => s.groupId === group.id).sort((a, b) => a.number - b.number)
  const [until, setUntil] = useState<string>('')
  const untilNumber = until ? Number(until) : undefined
  const snapshot = useMemo(() => codexSnapshot(universe, group.id, untilNumber), [universe, group.id, untilNumber])
  const md = () => codexMarkdown(universe, group.id, untilNumber)
  return (
    <>
      <div className="codex-bar">
        {!folded && <span className="eyebrow">Como o jogador vê</span>}
        <Select
          label="Até a sessão"
          value={until}
          onChange={setUntil}
          options={[{ value: '', label: 'Até agora' }, ...sessions.map((s) => ({ value: String(s.number), label: `Até a sessão ${s.number}` }))]}
        />
        <button
          type="button"
          className="btn-icon"
          title="Copiar como texto"
          aria-label="Copiar o que o grupo sabe"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(md())
              toast('Copiado: o que o grupo sabe')
            } catch {
              toast('Não foi possível copiar. Use “Baixar”.', { tone: 'erro' })
            }
          }}
        >
          <Copy size={16} />
        </button>
        <button type="button" className="btn-icon" title="Baixar como texto" aria-label="Baixar o que o grupo sabe" onClick={() => downloadText(fileNameFor(`o-grupo-sabe-${group.name}`, 'md'), md())}>
          <Download size={16} />
        </button>
      </div>
      <CodexDoc codex={snapshot} folded={folded} />
    </>
  )
}

/** Escolhe o que revelar: ficha, fato, evento, pista, mapa ou marcador (na sessão dada, se houver). */
export function RevealForm({ group, sessionId = null, first = 'entidade', onDone }: { group: Group; sessionId?: string | null; /** O tipo já escolhido ao abrir. */ first?: Revelation['target']; onDone?: () => void }) {
  const { universe, update } = useWorkspace()
  const [target, setTarget] = useState<Revelation['target']>(first)
  const [entityId, setEntityId] = useState<string | null>(null)
  const [choice, setChoice] = useState('')
  const [depth, setDepth] = useState<Revelation['depth']>('resumo')

  const options: { value: string; label: string }[] =
    target === 'fato'
      ? universe.facts.map((f) => ({ value: f.id, label: factSentence(universe, f).slice(0, 80) }))
      : target === 'evento'
        ? [...universe.events].sort((a, b) => a.year - b.year).map((e) => ({ value: e.id, label: `${e.year} — ${e.title}` }))
        : target === 'pista'
          ? universe.seeds.flatMap((s) => s.clues.map((c) => ({ value: c.id, label: `${s.title}: ${c.text}`.slice(0, 90) })))
          : target === 'mapa'
            ? universe.maps.map((m) => ({ value: m.id, label: m.name }))
            : target === 'marcador'
              ? universe.maps.flatMap((m) => m.pins.map((p) => ({ value: p.id, label: `${m.name}: ${p.label || entityName(universe, p.entityId)}` })))
              : target === 'relacao'
                ? universe.relations.map((r) => ({ value: r.id, label: relationSentence(universe, r).slice(0, 90) }))
                : []

  const id = target === 'entidade' ? entityId : choice
  const reveal = () => {
    if (!id) return
    update((u) => insert(u, 'revelations', { ...draftRevelation(group.id, target, id, sessionId), depth: target === 'entidade' ? depth : 'completo' })[0])
    setEntityId(null)
    setChoice('')
    onDone?.()
  }

  return (
    <div className="reveal-add">
      <Select
        label="O que revelar"
        value={target}
        onChange={(v) => {
          setTarget(v)
          setChoice('')
        }}
        options={(Object.keys(TARGET_LABEL) as Revelation['target'][]).map((t) => ({ value: t, label: TARGET_LABEL[t] }))}
      />
      {target === 'entidade' ? (
        <>
          <EntityPicker label="Revelar ficha" hideLabel value={entityId} onChange={setEntityId} allowCreate={false} />
          <Select
            label="Quanto"
            value={depth}
            onChange={setDepth}
            options={[
              { value: 'nome', label: 'Só o nome' },
              { value: 'resumo', label: 'Resumo' },
              { value: 'completo', label: 'Tudo' },
            ]}
          />
        </>
      ) : options.length ? (
        <Select label={`Escolher ${TARGET_LABEL[target].toLowerCase()}`} value={choice} onChange={setChoice} options={[{ value: '', label: 'Escolha…' }, ...options]} />
      ) : (
        <span className="muted small">Nada deste tipo ainda.</span>
      )}
      <button type="button" className="btn btn-sm btn-primary" disabled={!id} onClick={reveal}>
        Revelar
      </button>
      {target === 'relacao' && <p className="muted tiny">Para os jogadores, as ligações formam um mapa que cresce a cada sessão. Quem está por trás só aparece se os jogadores já conhecem essa ficha.</p>}
      {target === 'mapa' && <p className="muted tiny">No mapa revelado, aparecem os marcadores revelados e os dos lugares que a mesa já conhece.</p>}
    </div>
  )
}
