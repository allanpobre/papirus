import { ChevronDown, Dices, Plus, Trash2 } from 'lucide-react'
import { useContext, useState, type ReactNode } from 'react'
import { DiceError, roll, type DiceRoll } from '../../logic/dice'
import { rollTable } from '../../logic/worldRolls'
import type { RandomTable } from '../../model/schema'
import { insert, newId, patch, remove } from '../../model/universe'
import { chatOutcome, chatRoll } from '../../rpg/chatRoll'
import { resolveRoll } from '../../rpg/rolls'
import { makeSystem } from '../../rpg/systems'
import { useWorkspace } from '../../state/workspace'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { CopyRoll } from '../../ui/CopyRoll'
import { MovedHint } from '../../ui/MovedHint'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { Bestiary } from './Bestiary'
import { RpgContext } from './rpgContext'

const QUICK = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100']
const FALLBACK_SYSTEM = makeSystem('narrativo')

/** O que mostrar de uma rolagem: com a mesa aberta, o que saiu de verdade (e quem copia sabe disso). */
interface Shown {
  id: string
  result: DiceRoll
  /** Como o sistema lê o resultado: “3 sucessos”, “20 natural”. */
  verdict?: string | null
  copy: string
}

/**
 * Dados: rolar, tabelas e inimigos prontos. No celular, o resultado em grande e os dados em botões; escrever a rolagem fica em
 * “Outro”. No computador, a rolagem escrita, os dados e as listas ao lado.
 */
export function DiceTab({ onRules, mode }: { /** Abre as regras do sistema. */ onRules: () => void; /** Dados de verdade ou do app, à mão no celular. */ mode?: ReactNode }) {
  const rpg = useContext(RpgContext)
  const { universe } = useWorkspace()
  const phone = useMediaQuery('(max-width: 760px)')
  const [expr, setExpr] = useState('1d20')
  const [writing, setWriting] = useState(false)
  const [loose, setLoose] = useState<Shown[]>([])
  const [error, setError] = useState<string | null>(null)

  const run = (e: string) => {
    try {
      // Com uma mesa aberta, a rolagem vai para a bandeja e para o registro da sessão.
      if (rpg) rpg.report(resolveRoll(rpg.system ?? FALLBACK_SYSTEM, 'Rolagem livre', e.replace(/\s+/g, '') || 'd20'))
      else {
        const r = roll(e)
        const copy = chatRoll({ label: 'Rolagem', total: r.total, verdict: null, expression: r.expression, faces: r.parts.flatMap((p) => p.rolls) })
        setLoose((h) => [{ id: newId(), result: r, copy }, ...h].slice(0, 30))
      }
      setError(null)
    } catch (err) {
      setError(err instanceof DiceError ? err.message : 'Rolagem inválida.')
    }
  }

  const history: Shown[] = rpg ? rpg.rolls.map(({ id, outcome, who }) => ({ id, result: outcome.result, verdict: outcome.verdict, copy: chatOutcome(outcome, who) })) : loose
  const last = history[0]

  const form = (
    <form
      className="dice-form"
      onSubmit={(e) => {
        e.preventDefault()
        run(expr)
      }}
    >
      <label htmlFor="dice-expr" className="field-label">
        Rolagem
      </label>
      <div className="inline-fields">
        <input id="dice-expr" className="input input-lg dice-input" value={expr} onChange={(e) => setExpr(e.target.value)} spellCheck={false} autoCapitalize="none" />
        <button type="submit" className="btn btn-primary btn-lg">
          Rolar
        </button>
      </div>
      <p className="muted tiny">Exemplos: 2d6+3, 4d6kh3 (mantém os 3 maiores), 2d20kh1 (vantagem), 2d20kl1 (desvantagem), d%.</p>
    </form>
  )
  const wrong = error && (
    <p className="notice notice-error" role="alert">
      {error}
    </p>
  )
  const quick = (
    <div className="dice-quick" role="group" aria-label="Dados rápidos">
      {QUICK.map((d) => (
        <button key={d} type="button" className="die" onClick={() => run(d)}>
          {d}
        </button>
      ))}
      {phone && (
        <button type="button" className="die dice-other" aria-expanded={writing} onClick={() => setWriting(!writing)}>
          Outro
        </button>
      )}
      <button type="button" className="die die-wide" onClick={() => run('2d20kh1')}>
        Vantagem
      </button>
      <button type="button" className="die die-wide" onClick={() => run('2d20kl1')}>
        Desvantagem
      </button>
    </div>
  )
  const result = (
    <div className="dice-result" aria-live="polite">
      {last ? (
        <>
          <span className="dice-total tabular">{last.result.total}</span>
          {last.verdict && <strong className="dice-verdict">{last.verdict}</strong>}
          <span className="dice-expr">{last.result.expression}</span>
          {/* Um dado só: o total já diz tudo. */}
          <span className="dice-parts" hidden={last.result.parts.length === 1 && last.result.parts[0].rolls.length === 1}>
            {last.result.parts.map((p, i) => (
              <span key={i}>
                {p.label}
                {p.rolls.length > 0 && (
                  <>
                    {' '}
                    [
                    {p.rolls.map((r, j) => (
                      <span key={j} className={p.kept.length !== p.rolls.length && !keptIndex(p, j) ? 'die-dropped' : undefined}>
                        {j > 0 && ', '}
                        {r}
                      </span>
                    ))}
                    ]
                  </>
                )}{' '}
              </span>
            ))}
          </span>
          {/* No computador, com a mesa aberta, quem copia é a bandeja. */}
          {(!rpg || phone) && <CopyRoll key={last.id} text={last.copy} what={last.result.expression} />}
        </>
      ) : (
        <span className="muted">{phone ? 'Toque num dado.' : 'Role algo.'}</span>
      )}
    </div>
  )
  const where = rpg && <p className="muted tiny">{rpg.activeSession ? `Rolagens vão para o registro de “${rpg.activeSession.title}”.` : 'Comece uma sessão para registrar as rolagens.'}</p>
  const past = history.slice(1)
  const historyList = (
    <ol className="plain-list small">
      {past.map((r) => (
        <li key={r.id}>
          <span className="tabular">{r.result.total}</span> <span className="muted">
            {r.result.expression}
            {r.verdict && ` · ${r.verdict}`}
          </span>
        </li>
      ))}
    </ol>
  )
  const moved = (
    <MovedHint id="regras-dados" action={{ label: 'Mudar as regras', run: onRules }}>
      “Regras” agora é “Dados”. As regras do sistema continuam iguais, no “⋯” da Mesa e em “Sistema e grupos”.
    </MovedHint>
  )

  if (phone)
    return (
      <div className="dice dice-phone">
        <h2 className="gsabe-title">Dados</h2>
        {moved}
        {result}
        {quick}
        {writing && form}
        {wrong}
        {mode}
        {where}
        <Drawer title="Tabelas" note={universe.tables.length ? names(universe.tables) : 'nomes, boatos, encontros'}>
          <RandomTables />
        </Drawer>
        {rpg && (
          <Drawer title="Inimigos prontos" note={universe.monsters.length ? names(universe.monsters) : 'para pôr no combate com um toque'}>
            <Bestiary />
          </Drawer>
        )}
        {past.length > 0 && (
          <Drawer title="Rolagens de antes" note={past.length === 1 ? '1 rolagem' : `${past.length} rolagens`}>
            {historyList}
          </Drawer>
        )}
        <RulesLine onRules={onRules} />
      </div>
    )

  return (
    <div className="dice">
      <section className="dice-main">
        {moved}
        {form}
        {wrong}
        {quick}
        {result}
        {where}
        <RulesLine onRules={onRules} />
      </section>
      <section className="dice-side">
        <RandomTables />
        {rpg && <Bestiary />}
        <div className="dice-history">
          <h2 className="section-title">Histórico</h2>
          {historyList}
        </div>
      </section>
    </div>
  )
}

/** Os primeiros nomes de uma lista, para a linha embaixo do título. */
const names = (list: { name: string }[]) => {
  const all = list.map((x) => x.name.trim()).filter(Boolean)
  return all.slice(0, 2).join(', ') + (all.length > 2 ? ` e mais ${all.length - 2}` : '')
}

/** O sistema do grupo e o caminho para as regras dele: sem isto, quem procurar as fórmulas aqui não acharia. */
function RulesLine({ onRules }: { onRules: () => void }) {
  const rpg = useContext(RpgContext)
  return (
    <p className="dice-rules small">
      <span className="muted">{rpg?.system ? `Sistema: ${rpg.system.name}` : 'Sem sistema'}</span>
      <button type="button" className="link-btn" onClick={onRules}>
        Mudar as regras
      </button>
    </p>
  )
}

/** Um cartão que abre no lugar: o título, uma pista do que tem dentro, e o conteúdo. */
function Drawer({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <details className="dice-drawer">
      <summary>
        <span className="dice-drawer-text">
          <strong>{title}</strong>
          <span className="muted small">{note}</span>
        </span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <div className="dice-drawer-body">{children}</div>
    </details>
  )
}

/** Tabelas aleatórias próprias: uma entrada por linha, rola com um clique. */
export function RandomTables() {
  const { universe, update } = useWorkspace()
  const rpg = useContext(RpgContext)
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [results, setResults] = useState<Record<string, string>>({})

  const rollOne = (t: RandomTable) => {
    // Rola com as marcas e as outras tabelas ({lugar}, {Taverna}…), como em Rolar no mundo.
    const pick = rollTable(t, universe)?.text
    if (!pick) return
    setResults((x) => ({ ...x, [t.id]: pick }))
    rpg?.logText(`${t.name}: ${pick}`, 'rolagem')
  }

  return (
    <div className="tables">
      <h2 className="section-title">Tabelas aleatórias</h2>
      <form
        className="inline-fields"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          let id = ''
          update((u) => {
            const [next, t] = insert(u, 'tables', { name: name.trim(), entries: [] })
            id = t.id
            return next
          })
          setName('')
          setEditing(id)
        }}
      >
        <label htmlFor="nova-tabela" className="sr-only">
          Nome da tabela
        </label>
        <input id="nova-tabela" className="input input-sm" placeholder="Nomes de taverna, rumores…" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn btn-sm btn-ghost">
          <Plus size={14} /> Tabela
        </button>
      </form>
      {universe.tables.length === 0 && <p className="muted small">Nenhuma tabela. Crie uma e escreva uma opção por linha.</p>}
      <p className="muted tiny">Dica: escreva {'{lugar}'}, {'{personagem}'} ou {'{grupo}'} para sortear do seu mundo, ou o nome de outra tabela entre chaves, como {'{Taverna}'}, para encadear.</p>
      <ul className="table-cards">
        {universe.tables.map((t) => (
          <li key={t.id} className="table-card">
            <div className="table-card-head">
              <input className="input input-sm table-name" aria-label="Nome da tabela" value={t.name} onChange={(e) => update((u) => patch(u, 'tables', t.id, { name: e.target.value }))} />
              <span className="muted tiny">{t.entries.filter((e) => e.trim()).length} opções</span>
              <button type="button" className="btn btn-sm btn-primary" disabled={!t.entries.some((e) => e.trim())} onClick={() => rollOne(t)}>
                <Dices size={14} /> Rolar
              </button>
              <button type="button" className="btn btn-sm btn-ghost" aria-expanded={editing === t.id} onClick={() => setEditing(editing === t.id ? null : t.id)}>
                {editing === t.id ? 'Pronto' : 'Editar'}
              </button>
              <ConfirmButton className="btn-icon btn-sm" title="Apagar tabela" question="Apagar?" confirmLabel="Apagar" onConfirm={() => update((u) => remove(u, 'tables', t.id))}>
                <Trash2 size={14} aria-label="Apagar tabela" />
              </ConfirmButton>
            </div>
            {results[t.id] && (
              <p className="table-result" aria-live="polite">
                {results[t.id]}
              </p>
            )}
            {editing === t.id && (
              <textarea
                className="input textarea"
                aria-label={`Opções de ${t.name}, uma por linha`}
                rows={6}
                placeholder={'O Javali Bêbado\nA Lanterna Torta\nO Último Gole'}
                value={t.entries.join('\n')}
                onChange={(e) => update((u) => patch(u, 'tables', t.id, { entries: e.target.value.split('\n') }))}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Marca como mantido cada dado que entra no "kept" (respeitando repetidos). */
function keptIndex(p: DiceRoll['parts'][number], index: number): boolean {
  const remaining = [...p.kept]
  for (let i = 0; i < p.rolls.length; i++) {
    const at = remaining.indexOf(p.rolls[i])
    if (at >= 0) {
      remaining.splice(at, 1)
      if (i === index) return true
    } else if (i === index) return false
  }
  return false
}
