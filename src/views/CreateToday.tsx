import { Castle, CalendarRange, Dices, GitBranch, Gem, ListPlus, Map as MapIcon, MapPin, PawPrint, User, Users } from 'lucide-react'
import type { ComponentType } from 'react'
import { kindPlural } from '../model/labels'
import type { Universe } from '../model/schema'

type Icon = ComponentType<{ size?: number; 'aria-hidden'?: boolean }>
export type CreateGo = 'atlas' | 'timeline' | 'arvore' | 'tabela'

const KINDS: { kind: string; label: string; icon: Icon }[] = [
  { kind: 'personagem', label: 'Personagem', icon: User },
  { kind: 'faccao', label: 'Facção', icon: Users },
  { kind: 'reino', label: 'Reino', icon: Castle },
  { kind: 'artefato', label: 'Item', icon: Gem },
  { kind: 'lugar', label: 'Lugar', icon: MapPin },
  { kind: 'especie', label: 'Espécie', icon: PawPrint },
]

const OTHERS: { go: CreateGo; label: string; icon: Icon }[] = [
  { go: 'arvore', label: 'Árvore', icon: GitBranch },
  { go: 'tabela', label: 'Tabela', icon: Dices },
  { go: 'atlas', label: 'Mapa', icon: MapIcon },
  { go: 'timeline', label: 'Linha do tempo', icon: CalendarRange },
]

/**
 * "O que vamos criar hoje?", dentro da janela do "+" (Nova ficha): os tipos mais usados num toque, cada um com
 * quantos já existem. Antes ficava no alto das Fichas, empurrando a lista para baixo. Escolher aqui troca o
 * "Tipo" da janela (os outros tipos continuam na lista "Tipo").
 */
export function QuickKinds({ universe, kind, onKind }: { universe: Universe; kind: string; onKind: (kind: string) => void }) {
  return (
    <div className="create-today" role="radiogroup" aria-label="O que vamos criar hoje?">
      <span className="create-today-title" aria-hidden="true">
        O que vamos criar hoje?
      </span>
      <div className="create-today-grid">
        {KINDS.map((t) => {
          const n = universe.entities.filter((e) => e.kind === t.kind).length
          const Icon = t.icon
          return (
            <button
              key={t.kind}
              type="button"
              role="radio"
              aria-checked={kind === t.kind}
              className="create-tile"
              style={{ '--k': `var(--kind-${t.kind})` } as React.CSSProperties}
              title={`${kindPlural(t.kind)}: ${n} já no mundo`}
              onClick={() => onKind(t.kind)}
            >
              <Icon size={18} aria-hidden />
              <b>{t.label}</b>
              <small>{n || 'nenhum'}</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** O que também nasce pelo "+", mas não é uma ficha: árvore, tabela, mapa, linha do tempo, e várias fichas de uma vez. */
export function AlsoCreate({ onGo, onMany }: { onGo: (go: CreateGo) => void; onMany: () => void }) {
  return (
    <div className="create-also" role="group" aria-label="Também dá para criar">
      <span className="create-also-title">Também dá para criar</span>
      <div className="create-also-row">
        {OTHERS.map((t) => {
          const Icon = t.icon
          return (
            <button key={t.go} type="button" className="chip" onClick={() => onGo(t.go)}>
              <Icon size={14} aria-hidden /> {t.label}
            </button>
          )
        })}
        <button type="button" className="chip" onClick={onMany}>
          <ListPlus size={14} aria-hidden /> Várias fichas de uma vez
        </button>
      </div>
    </div>
  )
}
