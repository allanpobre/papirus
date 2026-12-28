import { Plus, Skull, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Monster } from '../../model/schema'
import { byId, entityName, insert, newId, patch, remove } from '../../model/universe'
import { creaturesToAdd, draftMonster, filterMonsters, monsterFromCreature, monsterTypes, sortedMonsters } from '../../rpg/bestiary'
import { defenseLabel } from '../../rpg/sheets'
import { addStarterMonsters, missingStarters } from '../../rpg/starterBestiary'
import { useWorkspace } from '../../state/workspace'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { EntityPicker } from '../../ui/EntityPicker'
import { Modal } from '../../ui/Modal'
import { ReachInput } from './ReachInput'
import { useRpg } from './rpgContext'
import { monsterLine } from './monsterLine'

const num = (v: string) => (v.trim() === '' || v === '-' ? null : Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : null)

/** Um inimigo pronto: nome, vida, Defesa, iniciativa, ataques e notas. Tudo salva na hora. */
export function MonsterEditor({ monster: m }: { monster: Monster }) {
  const { universe, update, undoable, readOnly, go } = useWorkspace()
  const { system } = useRpg()
  const defLabel = defenseLabel(system)
  const set = (c: Partial<Monster>) => update((u) => patch(u, 'monsters', m.id, c))
  const setAttack = (id: string, c: Partial<Monster['attacks'][number]>) => set({ attacks: m.attacks.map((a) => (a.id === id ? { ...a, ...c } : a)) })
  const field = `monstro-${m.id}`

  return (
    <div className="monster-editor">
      <div className="monster-grid">
        <label className="field">
          <span className="field-label">Nome</span>
          <input id={`${field}-nome`} className="input input-sm" value={m.name} readOnly={readOnly} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="field">
          <span className="field-label">PV</span>
          <input className="input input-sm" inputMode="numeric" value={m.hp} readOnly={readOnly} onChange={(e) => set({ hp: Math.max(1, num(e.target.value) ?? 1) })} />
        </label>
        <label className="field">
          <span className="field-label">{defLabel}</span>
          <input className="input input-sm" inputMode="numeric" value={m.defense ?? ''} readOnly={readOnly} onChange={(e) => set({ defense: num(e.target.value) })} />
        </label>
        <label className="field">
          <span className="field-label">Iniciativa</span>
          <input className="input input-sm" aria-label="Bônus de iniciativa" title="Bônus somado ao d20 da iniciativa" inputMode="numeric" value={m.initiative} readOnly={readOnly} onChange={(e) => set({ initiative: num(e.target.value) ?? 0 })} />
        </label>
      </div>
      <div className="monster-grid">
        <label className="field">
          <span className="field-label">Tipo</span>
          <input className="input input-sm" list={`${field}-tipos`} placeholder="Fera, morto-vivo…" value={m.type ?? ''} readOnly={readOnly} onChange={(e) => set({ type: e.target.value })} />
          <datalist id={`${field}-tipos`}>
            {monsterTypes(universe.monsters).map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </label>
        <label className="field">
          <span className="field-label">Nível</span>
          <input className="input input-sm" aria-label="Nível do inimigo" inputMode="numeric" placeholder="1" value={m.level ?? ''} readOnly={readOnly} onChange={(e) => set({ level: num(e.target.value) })} />
        </label>
      </div>
      {m.entityId && byId(universe, 'entities', m.entityId) && (
        <div className="monster-world" aria-label="Do Mundo">
          <p className="small">
            <strong>Do Mundo:</strong> {entityName(universe, m.entityId)}.{' '}
            <button type="button" className="link-btn" onClick={() => go('fichas', m.entityId!)}>
              Abrir a ficha
            </button>
          </p>
          {(m.traits?.length ?? 0) > 0 || Object.keys(m.mods ?? {}).length > 0 ? (
            <ul className="chips monster-traits" aria-label="O que vem do No jogo">
              {Object.entries(m.mods ?? {}).map(([k, n]) => (
                <li key={k} className="chip">{`${k} ${n > 0 ? '+' : ''}${n}`}</li>
              ))}
              {(m.traits ?? []).map((t) => (
                <li key={t} className="chip">
                  {t}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">A ficha ainda não tem “No jogo”. Quando tiver, o inimigo herda os traços e os modificadores.</p>
          )}
        </div>
      )}
      <h4 className="section-label">Ataques</h4>
      {m.attacks.length === 0 && <p className="muted small">Sem ataques: na vez dele, o ataque rápido pede bônus e dano.</p>}
      <ul className="monster-attacks">
        {m.attacks.map((a) => (
          <li key={a.id} className="monster-attack">
            <input className="input input-sm" aria-label="Nome do ataque" value={a.name} readOnly={readOnly} onChange={(e) => setAttack(a.id, { name: e.target.value })} />
            <input className="input input-sm" aria-label={`Bônus de ${a.name || 'ataque'}`} inputMode="numeric" value={a.bonus} readOnly={readOnly} onChange={(e) => setAttack(a.id, { bonus: num(e.target.value) ?? 0 })} />
            <input className="input input-sm" aria-label={`Dano de ${a.name || 'ataque'}`} placeholder="1d6+2" spellCheck={false} value={a.damage} readOnly={readOnly} onChange={(e) => setAttack(a.id, { damage: e.target.value.replace(/\s+/g, '') })} />
            <input className="input input-sm" aria-label={`Crítico de ${a.name || 'ataque'}`} placeholder="19/x2" spellCheck={false} value={a.critical} readOnly={readOnly} onChange={(e) => setAttack(a.id, { critical: e.target.value })} />
            <ReachInput attack={a} readOnly={readOnly} onChange={(reach) => setAttack(a.id, { reach })} />
            {!readOnly && (
              <button type="button" className="btn-icon btn-xs" aria-label={`Tirar ${a.name || 'ataque'}`} onClick={() => set({ attacks: m.attacks.filter((x) => x.id !== a.id) })}>
                <X size={12} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!readOnly && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ attacks: [...m.attacks, { id: newId(), name: m.attacks.length ? '' : 'Ataque', bonus: 0, damage: '', critical: '' }] })}>
          <Plus size={14} /> Ataque
        </button>
      )}
      <label className="field">
        <span className="field-label">Notas</span>
        <textarea className="input textarea" rows={2} placeholder="Táticas, fraquezas, o que ele carrega…" value={m.notes} readOnly={readOnly} onChange={(e) => set({ notes: e.target.value })} />
      </label>
      {!readOnly && (
        <ConfirmButton className="btn btn-ghost btn-sm" question={`Apagar ${m.name || 'este inimigo'}?`} confirmLabel="Apagar" onConfirm={() => undoable('Inimigo apagado', (u) => remove(u, 'monsters', m.id))}>
          <Trash2 size={14} /> Apagar do bestiário
        </ConfirmButton>
      )}
    </div>
  )
}

/** Criar (ou acertar) um inimigo pronto sem sair do combate. */
export function MonsterDialog({ monsterId, onClose }: { monsterId: string; onClose: () => void }) {
  const { universe } = useWorkspace()
  const monster = universe.monsters.find((m) => m.id === monsterId)
  return (
    <Modal
      about="Crie ou acerte um inimigo sem sair do combate. Ele entra na luta e fica guardado para as próximas."
      title="Inimigo pronto"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Pronto
        </button>
      }
    >
      <p className="muted small">Fica no bestiário (em Dados) para usar em qualquer combate, quantas vezes precisar.</p>
      {monster ? <MonsterEditor monster={monster} /> : <p className="muted small">Este inimigo foi apagado.</p>}
    </Modal>
  )
}

/** O bestiário da campanha: os inimigos prontos, para entrar no combate com um toque. */
export function Bestiary() {
  const { universe, update, readOnly } = useWorkspace()
  const { system } = useRpg()
  const [open, setOpen] = useState<string | null>(null)
  const all = sortedMonsters(universe)
  const creatures = creaturesToAdd(universe)
  const defLabel = defenseLabel(system)
  // Com bastante inimigo, busca e filtros por tipo e por nível (no celular, a lista não cabe numa olhada).
  const [text, setText] = useState('')
  const [type, setType] = useState('')
  const [level, setLevel] = useState('')
  const types = useMemo(() => monsterTypes(all), [all])
  const monsters = useMemo(() => filterMonsters(all, { text, type, level }), [all, text, type, level])
  const filtering = Boolean(text.trim() || type || level)
  const create = (draft: ReturnType<typeof draftMonster>) => {
    let id = ''
    update((u) => {
      const [next, m] = insert(u, 'monsters', draft)
      id = m.id
      return next
    })
    setOpen(id)
  }

  return (
    <section className="bestiary" aria-labelledby="bestiario-titulo">
      <h2 id="bestiario-titulo" className="section-title">
        <Skull size={17} aria-hidden="true" /> Inimigos prontos
      </h2>
      <p className="muted small">Vida, {defLabel} e ataques de cada inimigo. No combate, “3 goblins” entram na iniciativa numerados, com os ataques a um toque.</p>
      {!readOnly && (
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            let id = ''
            update((u) => {
              const [next, m] = insert(u, 'monsters', draftMonster('Novo inimigo'))
              id = m.id
              return next
            })
            setOpen(id)
          }}
        >
          <Plus size={14} /> Novo inimigo
        </button>
      )}
      {!readOnly && (
        <div className="bestiary-world">
          <p className="small">
            <strong>Do Mundo:</strong> as espécies que você criou viram inimigos com um toque, já com o “No jogo” delas (traços e modificadores).
          </p>
          {creatures.length > 0 && (
            <div className="chips">
              {creatures.map((e) => (
                <button key={e.id} type="button" className="chip" onClick={() => create(monsterFromCreature(e))}>
                  <Plus size={12} aria-hidden="true" /> {e.name}
                </button>
              ))}
            </div>
          )}
          {universe.entities.length > 0 && (
            <EntityPicker label="Inimigo a partir de outra ficha do Mundo" placeholder="Uma criatura, um vilão…" value={null} allowCreate={false} onChange={(id) => id && create(monsterFromCreature(byId(universe, 'entities', id)!))} />
          )}
        </div>
      )}
      {all.length >= 4 && (
        <div className="bestiary-filters" role="search" aria-label="Buscar inimigos">
          <input className="input input-sm" type="search" aria-label="Buscar inimigo" placeholder="Buscar inimigo…" value={text} onChange={(e) => setText(e.target.value)} />
          <select className="input select input-sm" aria-label="Tipo de inimigo" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Todos os tipos</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select className="input select input-sm" aria-label="Nível do inimigo" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">Qualquer nível</option>
            <option value="1-3">Nível 1 a 3</option>
            <option value="4-6">Nível 4 a 6</option>
            <option value="7+">Nível 7 ou mais</option>
            <option value="sem">Sem nível</option>
          </select>
          {filtering && (
            <span className="muted small" role="status">
              {monsters.length} de {all.length}{' '}
              <button type="button" className="link-btn" onClick={() => { setText(''); setType(''); setLevel('') }}>
                Limpar
              </button>
            </span>
          )}
        </div>
      )}
      {all.length > 0 && monsters.length === 0 ? (
        <p className="muted small">Nenhum inimigo com esse filtro.</p>
      ) : monsters.length === 0 ? (
        <>
          <p className="muted small">Nenhum inimigo pronto ainda.</p>
          {!readOnly && missingStarters(universe).length > 0 && (
            <div className="bestiary-starter">
              <p className="small">Primeira vez mestrando? Comece com cinco inimigos conhecidos (Goblin, Lobo, Esqueleto, Bandido e Ogro), já com vida, {defLabel} e ataque. Os números são de um d20 comum: acerte para o seu sistema.</p>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => update((u) => addStarterMonsters(u)[0])}>
                <Plus size={14} /> Trazer inimigos comuns
              </button>
            </div>
          )}
        </>
      ) : (
        <ul className="bestiary-list">
          {monsters.map((m) => (
            <li key={m.id} className="bestiary-item">
              <button type="button" className="bestiary-row" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
                <strong>{m.name || 'Sem nome'}</strong>
                <span className="muted small">{monsterLine(m, defLabel)}</span>
              </button>
              {open === m.id && <MonsterEditor monster={m} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
