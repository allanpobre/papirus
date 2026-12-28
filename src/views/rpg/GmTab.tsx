import { ChevronDown, Eye, Plus, Trash2, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { codexFor } from '../../logic/codex'
import { kindLabel } from '../../model/labels'
import { draftGroup, draftSession, insert, patch, removeGroup } from '../../model/universe'
import { SYSTEM_TEMPLATES, systemFromTemplate } from '../../rpg/systems'
import { clearOpen, isPending } from '../../state/pendingOpen'
import { useWorkspace } from '../../state/workspace'
import { SafariNotice } from '../../ui/SafariNotice'
import { Select } from '../../ui/bits'
import { ConfirmButton } from '../../ui/ConfirmButton'
import type { RpgTab } from './RpgView'
import { isPool } from '../../rpg/sheets'
import { attendanceOf } from '../../rpg/sessionLife'
import { formulaText } from '../../rpg/formulaText'
import { useRpg } from './rpgContext'
import { PrepQuick } from './PrepQuick'
import { GmHero } from './GmHero'
import { MovedHint } from '../../ui/MovedHint'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { Rosto } from '../../ui/Rosto'

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** O Painel do mestre: a próxima sessão no alto (`GmHero`), o elenco e, recolhido, o que se arruma uma vez (sistema e grupos). */
export function GmTab({ onGo, onSession }: { onGo: (t: RpgTab) => void; /** Abre uma sessão na parte Sessões. */ onSession: (id: string) => void }) {
  const { universe, update, go, peek, undoable, readOnly } = useWorkspace()
  const { group, system, invite } = useRpg()
  const [newGroup, setNewGroup] = useState('')
  const phone = useMediaQuery('(max-width: 760px)')
  // O "Preparar" do Início chega com a janela já aberta.
  const [prepping, setPrepping] = useState(() => isPending('preparar'))
  useEffect(() => clearOpen('preparar'), [])
  const sessions = universe.sessions.filter((s) => s.groupId === group.id).sort((a, b) => a.number - b.number)
  const next = sessions.find((s) => s.status !== 'encerrada')
  const codex = codexFor(universe, group.id)
  const revealed = new Set(codex.entries.map((e) => e.entity.id))
  const secrets = universe.entities.filter((e) => (e.canon === 'secreto' || e.canon === 'desconhecido') && !revealed.has(e.id))
  const revealedFacts = new Set(codex.facts.map((f) => f.id))
  const secretFacts = universe.facts.filter((f) => f.canon === 'secreto' && !revealedFacts.has(f.id))
  const partially = codex.entries.filter((e) => e.depth !== 'completo')
  const mysteries = universe.seeds.filter((s) => s.kind === 'misterio' && s.status !== 'resolvida' && s.status !== 'abandonada')
  const party = universe.sheets.filter((s) => s.groupId === group.id && s.role === 'pj')
  const main = system?.resources.find(isPool)
  // A campanha nova já nasce com um sistema: a escolha fica à vista até existir o primeiro personagem.
  const [setupOpen, setSetupOpen] = useState(!group.systemId || party.length === 0)

  const newSession = () => {
    const number = (sessions.at(-1)?.number ?? 0) + 1
    let id = ''
    update((u) => {
      const [made, s] = insert(u, 'sessions', draftSession(number, group.id))
      id = s.id
      return made
    })
    onSession(id)
  }

  const chooseSystem = (value: string) => {
    if (value.startsWith('modelo:')) {
      update((u) => {
        const [next, s] = insert(u, 'systems', systemFromTemplate(value.slice(7)))
        return patch(next, 'groups', group.id, { systemId: s.id })
      })
    } else update((u) => patch(u, 'groups', group.id, { systemId: value || null }))
  }

  const hiddenCount = secrets.length + secretFacts.length
  const secretBody = (
    <div className="gm-hero-secrets-body">
      {secrets.length === 0 && secretFacts.length === 0 ? (
        <p className="muted small">Nada secreto escondido deste grupo.</p>
      ) : (
        <ul className="plain-list small">
          {secrets.map((e) => (
            <li key={e.id}>
              <button type="button" className="link-btn" onClick={() => peek(e.id)}>
                {e.name}
              </button>{' '}
              <span className="muted">{kindLabel(e.kind)}</span>
            </li>
          ))}
          {secretFacts.map((f) => (
            <li key={f.id}>
              <span className="muted">Fato:</span> {[universe.entities.find((e) => e.id === f.subjectId)?.name, f.predicate, f.objectId ? universe.entities.find((e) => e.id === f.objectId)?.name : f.value].filter(Boolean).join(' ')}
            </li>
          ))}
        </ul>
      )}
      {partially.length > 0 && (
        <>
          <h3 className="section-label">Conhecidos só em parte</h3>
          <ul className="plain-list small">
            {partially.map(({ entity, depth }) => (
              <li key={entity.id}>
                {entity.name} <span className="muted">— só {depth === 'nome' ? 'o nome' : 'o resumo'}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className="section-label">Mistérios em jogo</h3>
      {mysteries.length === 0 ? (
        <p className="muted small">Nenhum mistério aberto.</p>
      ) : (
        <ul className="plain-list small">
          {mysteries.map((m) => (
            <li key={m.id}>
              <button type="button" className="link-btn" onClick={() => go('tramas', m.id)}>
                {m.title}
              </button>{' '}
              <span className="muted">{m.clues.length} pistas</span>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onGo('codex')}>
        <Eye size={14} /> Gerenciar revelações
      </button>
    </div>
  )

  return (
    <>
      {phone && <MovedHint id="inicio-secoes">“Preparar” agora se chama “Início” na barra: é o começo da Mesa. As Sessões continuam aqui no alto.</MovedHint>}
      <SafariNotice />
      <GmHero
        next={next}
        onPrep={() => setPrepping(true)}
        onOpen={onSession}
        onPlan={newSession}
        secrets={{
          title: hiddenCount ? `${count(hiddenCount, 'segredo', 'segredos')} que o grupo não sabe` : 'Nenhum segredo guardado',
          note: [partially.length > 0 && `${count(partially.length, 'coisa conhecida', 'coisas conhecidas')} só em parte`, mysteries.length > 0 && count(mysteries.length, 'mistério em jogo', 'mistérios em jogo')].filter(Boolean).join(' · ') || 'Nenhum mistério em jogo',
          body: secretBody,
        }}
      />
      {next && prepping && <PrepQuick session={next} onClose={() => setPrepping(false)} />}
    <div className="gm">
      <section className="gm-card" data-tour="gm-grupo">
        <h2 className="section-title">Personagens ({party.length})</h2>
        {party.length === 0 ? (
          <p className="muted small">Nenhum personagem de jogador ainda. Crie um para cada jogador, ou deixe cada um criar o seu pelo convite.</p>
        ) : (
          <ul className="party">
            {party.map((p) => {
              const r = main ? (p.resources[main.id] ?? { current: main.default, max: main.default }) : null
              const pct = r && r.max > 0 ? Math.max(0, Math.min(100, (r.current / r.max) * 100)) : 0
              return (
                <li key={p.id} className="party-member">
                  <Rosto ficha={{ id: p.entityId ?? p.id, name: p.name, kind: 'personagem', image: p.image ?? universe.entities.find((e) => e.id === p.entityId)?.image }} size="m" />
                  <span className="party-name">{p.name}</span>
                  <span className="muted tiny">{p.player}</span>
                  {next && attendanceOf(next, p.id) !== 'joga' && <span className="party-away tiny">{attendanceOf(next, p.id) === 'fora' ? 'de fora' : 'mestre conduz'}</span>}
                  {r && main && (
                    <span className="party-res" title={`${main.name}: ${r.current}/${r.max}`}>
                      <span className="resource-bar" aria-hidden="true">
                        <span style={{ width: `${pct}%` }} />
                      </span>
                      <span className="tabular tiny">
                        {main.abbr} {r.current}/{r.max}
                      </span>
                    </span>
                  )}
                  {p.conditions.length > 0 && <span className="party-cond tiny">{p.conditions.join(', ')}</span>}
                </li>
              )
            })}
          </ul>
        )}
        <div className="inline-fields">
          {/* Sem personagens, o primeiro passo é criá-los; o convite vem depois. */}
          {party.length === 0 ? (
            !readOnly && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onGo('personagens')}>
                <Plus size={14} /> Criar personagens
              </button>
            )
          ) : (
            <>
              {!readOnly && (
                <button type="button" className="btn btn-sm" onClick={invite}>
                  <UserPlus size={14} /> Convidar jogadores
                </button>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onGo('personagens')}>
                Fichas dos personagens
              </button>
            </>
          )}
        </div>
      </section>

      {/* O que se arruma uma vez e se esquece: recolhido depois que o grupo tem sistema e personagens. */}
      <details className="gm-card gm-setup" open={setupOpen} onToggle={(e) => setSetupOpen(e.currentTarget.open)}>
        <summary>
          <h2 className="section-title">Sistema e grupos</h2>
          <span className="muted small">
            {system ? system.name : 'Sem sistema'} · {universe.groups.length === 1 ? '1 grupo' : `${universe.groups.length} grupos`}
          </span>
          <ChevronDown size={18} aria-hidden="true" className="gm-chevron" />
        </summary>
        <div className="gm-setup-part" data-tour="gm-sistema">
          <h3 className="section-label">Sistema do grupo</h3>
          <Select
            label="Sistema do grupo"
            value={group.systemId ?? ''}
            onChange={chooseSystem}
            options={[
              { value: '', label: 'Sem sistema' },
              ...universe.systems.map((s) => ({ value: s.id, label: s.name })),
              // Os modelos (os mesmos das regras do sistema): o nome diz como se rola, sem o nome de nenhum jogo.
              ...SYSTEM_TEMPLATES.map((t) => ({ value: `modelo:${t.id}`, label: `+ Novo: ${t.name}` })),
            ]}
          />
          <p className="muted small">
            {system
              ? `${system.attributes.length} atributos, ${system.resources.length} recursos, ${system.skills.length} perícias. Iniciativa: ${formulaText(system, system.initiativeFormula)}.`
              : 'Sem sistema, o grupo usa d20 simples e fichas só com anotações.'}
          </p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onGo('sistemas')}>
            Mudar as regras
          </button>
        </div>
        <div className="gm-setup-part" data-tour="gm-mesas">
          <h3 className="section-label">Grupos de jogo</h3>
          <ul className="plain-list">
            {universe.groups.map((g) => (
              <li key={g.id} className="group-row">
                <input className="input input-sm" aria-label="Nome do grupo" value={g.name} onChange={(e) => update((u) => patch(u, 'groups', g.id, { name: e.target.value }))} />
                <ConfirmButton className="btn-icon btn-sm" title="Apagar grupo" question="Apagar o grupo e as revelações dele?" confirmLabel="Apagar" onConfirm={() => undoable('Grupo apagado', (u) => removeGroup(u, g.id))}>
                  <Trash2 size={14} aria-label="Apagar grupo" />
                </ConfirmButton>
              </li>
            ))}
          </ul>
          <form
            className="inline-fields"
            onSubmit={(e) => {
              e.preventDefault()
              if (!newGroup.trim()) return
              update((u) => insert(u, 'groups', draftGroup(newGroup.trim(), group.systemId))[0])
              setNewGroup('')
            }}
          >
            <label htmlFor="grupo-extra" className="sr-only">
              Novo grupo
            </label>
            <input id="grupo-extra" className="input input-sm" placeholder="Outro grupo…" value={newGroup} onChange={(e) => setNewGroup(e.target.value)} />
            <button type="submit" className="btn btn-ghost btn-sm">
              <Plus size={14} /> Grupo
            </button>
          </form>
          <p className="muted tiny">Cada grupo tem o próprio sistema, personagens e descobertas: dois grupos no mesmo mundo podem saber coisas diferentes.</p>
        </div>
      </details>
    </div>
    </>
  )
}
