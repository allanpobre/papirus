import { Check, ShieldCheck } from 'lucide-react'
import { useId, useState } from 'react'
import type { WorldItem } from '../import/worldJson'
import { kindPlural } from '../model/labels'
import { Rosto } from '../ui/Rosto'

/** O que acontece com cada ficha, em palavras de quem usa (sem tom de erro: "parece com…" é uma pergunta). */
const TAG: Record<Exclude<WorldItem['status'], 'igual'>, string> = {
  nova: 'nova',
  'so-nome': 'só com o nome',
  completa: 'já existe: ganha o que falta',
}

/** O que a etiqueta da caixa diz: "12 novas · 4 só com o nome · 2 iguais". */
function boxCounts(group: WorldItem[], same: number): string {
  const n = (s: WorldItem['status']) => group.filter((i) => i.status === s).length
  const parts = [
    n('nova') && `${n('nova')} ${n('nova') === 1 ? 'nova' : 'novas'}`,
    n('so-nome') && `${n('so-nome')} só com o nome`,
    n('completa') && `${n('completa')} ${n('completa') === 1 ? 'ganha' : 'ganham'} o que falta`,
    same && `${same} ${same === 1 ? 'igual' : 'iguais'}`,
  ]
  return parts.filter(Boolean).join(' · ')
}

/**
 * As fichas do arquivo antes de trazer, como as caixas de uma mudança (plano 11, desenho "A mudança"): uma caixa por tipo,
 * com o que há dentro na etiqueta. A marca leva ou deixa a caixa inteira; um toque nela abre a lista, para escolher ficha
 * por ficha. As que já existem iguais só contam na etiqueta.
 */
export function WorldList({ items, skip, onSkip, readOnly, extra }: { items: WorldItem[]; skip: string[]; onSkip: (next: string[]) => void; readOnly: boolean; extra?: string }) {
  const uid = useId()
  // Uma caixa aberta por vez: abrir outra fecha esta.
  const [open, setOpen] = useState<string | null>(null)
  const listed = items.filter((i) => i.status !== 'igual')
  const same = items.length - listed.length
  const kinds = [...listed.reduce((m, i) => m.set(i.kind, [...(m.get(i.kind) ?? []), i]), new Map<string, WorldItem[]>())].sort((a, b) => b[1].length - a[1].length)
  const off = new Set(skip)
  const toggle = (name: string, on: boolean) => onSkip(on ? skip.filter((n) => n !== name) : [...skip, name])
  const setAll = (group: WorldItem[], on: boolean) => {
    const names = new Set(group.map((i) => i.name))
    onSkip(on ? skip.filter((n) => !names.has(n)) : [...skip, ...group.map((i) => i.name).filter((n) => !off.has(n))])
  }
  if (!listed.length) return same ? <p className="small muted">{same === 1 ? 'A ficha do arquivo já está aqui e fica' : `As ${same} fichas do arquivo já estão aqui e ficam`} como {same === 1 ? 'está' : 'estão'}.</p> : null
  const taking = listed.filter((i) => !off.has(i.name)).length

  return (
    <div className="world-list" data-tour="trazer-lista" role="group" aria-label="Fichas do arquivo">
      <p className="small muted world-list-head">
        <strong>{taking}</strong> de {listed.length} {listed.length === 1 ? 'ficha marcada' : 'fichas marcadas'} para trazer. Abra uma caixa para escolher ficha por ficha.
      </p>
      <ul className="moving-boxes">
        {kinds.map(([kind, group]) => {
          const marked = group.filter((i) => !off.has(i.name)).length
          const doubt = group.find((i) => i.similarTo && !off.has(i.name))
          const isOpen = open === kind
          return (
            <li key={kind} className="moving-box" data-kind={kind} data-state={marked === 0 ? 'fora' : marked < group.length ? 'parte' : 'vai'} data-open={isOpen || undefined}>
              <button type="button" className="moving-box-label" aria-expanded={isOpen} aria-controls={`${uid}-${kind}`} onClick={() => setOpen(isOpen ? null : kind)}>
                <strong>
                  {kindPlural(kind)} · {marked === group.length ? group.length : `${marked} de ${group.length}`}
                </strong>
                <small>{marked === 0 ? 'deixada de fora por você' : boxCounts(group, items.filter((i) => i.kind === kind && i.status === 'igual').length)}</small>
                {doubt && (
                  <small className="moving-box-doubt">
                    “{doubt.name}” parece com “{doubt.similarTo}”
                  </small>
                )}
              </button>
              <div className="moving-box-foot">
                <span className="moving-box-faces" aria-hidden="true">
                  {group.slice(0, 3).map((i) => (
                    <Rosto key={i.name} ficha={{ id: i.name, name: i.name, kind }} size="p" />
                  ))}
                </span>
                <label className="moving-box-check">
                  <input
                    type="checkbox"
                    checked={marked > 0}
                    disabled={readOnly}
                    aria-label={`Trazer a caixa ${kindPlural(kind)}`}
                    ref={(el) => {
                      if (el) el.indeterminate = marked > 0 && marked < group.length
                    }}
                    // Caixa pela metade: um toque completa; cheia, tira tudo.
                    onChange={() => setAll(group, marked < group.length)}
                  />
                  <span className="moving-box-mark" aria-hidden="true">
                    {marked === 0 ? null : marked < group.length ? '–' : <Check size={16} strokeWidth={3} />}
                  </span>
                </label>
              </div>
              {isOpen && (
                <ul className="moving-box-items" id={`${uid}-${kind}`}>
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
              )}
            </li>
          )
        })}
        {extra && (
          <li className="moving-box is-wide">
            <div className="moving-box-label">
              <strong>Junto com elas</strong>
              <small>{extra}</small>
            </div>
          </li>
        )}
      </ul>
      <p className="moving-safe">
        <ShieldCheck size={20} aria-hidden="true" />
        <span>Nada que você já escreveu é trocado: trazer só completa o que falta. Dá para desfazer.</span>
      </p>
    </div>
  )
}
