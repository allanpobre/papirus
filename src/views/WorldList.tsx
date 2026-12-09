import type { WorldItem } from '../import/worldJson'
import { kindPlural } from '../model/labels'

/** O que acontece com cada ficha, em palavras de quem usa (sem tom de erro: "parece com…" é uma pergunta). */
const TAG: Record<Exclude<WorldItem['status'], 'igual'>, string> = {
  nova: 'nova',
  'so-nome': 'só com o nome',
  completa: 'já existe: ganha o que falta',
}

/**
 * A lista das fichas do arquivo antes de trazer, por tipo, cada uma com uma caixa: o que não é para trazer, desmarca.
 * As que já existem iguais não entram na lista (só no número), para ela mostrar o que muda.
 */
export function WorldList({ items, skip, onSkip, readOnly }: { items: WorldItem[]; skip: string[]; onSkip: (next: string[]) => void; readOnly: boolean }) {
  const listed = items.filter((i) => i.status !== 'igual')
  const same = items.length - listed.length
  const kinds = [...listed.reduce((m, i) => m.set(i.kind, [...(m.get(i.kind) ?? []), i]), new Map<string, WorldItem[]>())].sort((a, b) => b[1].length - a[1].length)
  const off = new Set(skip)
  const toggle = (name: string, on: boolean) => onSkip(on ? skip.filter((n) => n !== name) : [...skip, name])
  const setAll = (group: WorldItem[], on: boolean) => {
    const names = new Set(group.map((i) => i.name))
    onSkip(on ? skip.filter((n) => !names.has(n)) : [...skip, ...group.map((i) => i.name).filter((n) => !off.has(n))])
  }
  if (!listed.length) return same ? <p className="small muted">{same === 1 ? 'A ficha do arquivo já está aqui' : `As ${same} fichas do arquivo já estão aqui`} e fica como está.</p> : null

  return (
    <div className="world-list" data-tour="trazer-lista" role="group" aria-label="Fichas do arquivo">
      <p className="small muted world-list-head">
        <strong>{listed.length - skip.filter((n) => listed.some((i) => i.name === n)).length}</strong> de {listed.length} {listed.length === 1 ? 'ficha marcada' : 'fichas marcadas'} para trazer. Desmarque as que não quer.
        {same > 0 && ` ${same} já ${same === 1 ? 'está aqui e fica' : 'estão aqui e ficam'} como ${same === 1 ? 'está' : 'estão'}.`}
      </p>
      {kinds.map(([kind, group]) => {
        const marked = group.filter((i) => !off.has(i.name)).length
        const counts = (['nova', 'so-nome', 'completa'] as const)
          .map((s) => [s, group.filter((i) => i.status === s).length] as const)
          .filter(([, n]) => n > 0)
          .map(([s, n]) => `${n} ${s === 'completa' ? (n === 1 ? 'completa' : 'completam') : s === 'so-nome' ? 'só com o nome' : n === 1 ? 'nova' : 'novas'}`)
        return (
          // Poucas fichas: já abertas; muitas: fechadas, com o resumo no título (o celular não é lugar de rolar 150 linhas).
          <details key={kind} className="world-list-kind" open={listed.length <= 12} data-kind={kind}>
            <summary>
              <strong>{kindPlural(kind)}</strong> <span className="muted small">· {marked === group.length ? group.length : `${marked} de ${group.length}`} · {counts.join(', ')}</span>
            </summary>
            {!readOnly && group.length > 1 && (
              <p className="world-list-all">
                <button type="button" className="link-btn small" onClick={() => setAll(group, true)}>
                  Marcar todas
                </button>
                <button type="button" className="link-btn small" onClick={() => setAll(group, false)}>
                  Desmarcar todas
                </button>
              </p>
            )}
            <ul>
              {group.map((i) => (
                <li key={`${i.status}:${i.name}`} className="world-list-item" data-status={i.status}>
                  <label className="check">
                    <input type="checkbox" checked={!off.has(i.name)} disabled={readOnly} onChange={(e) => toggle(i.name, e.target.checked)} /> <span className="world-list-name">{i.name}</span>
                  </label>{' '}
                  <small className="world-tag" data-tag={i.status}>
                    {TAG[i.status as keyof typeof TAG]}
                  </small>
                  {i.similarTo && <small className="world-tag world-tag-like">parece com {i.similarTo}: é a mesma?</small>}
                </li>
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
}
