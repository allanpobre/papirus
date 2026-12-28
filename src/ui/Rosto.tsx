import type { CSSProperties } from 'react'
import { Picture } from '../images/Picture'
import { faceColor, initialOf } from './rosto'

/*
 * O rosto de uma ficha, igual em toda tela (plano 11, base visual): o retrato redondo, ou a inicial na cor da ficha.
 * Tamanhos: p (24 px, em linhas e tabelas), m (40 px, em listas) e g (64 px, em destaque).
 */
export type RostoFicha = { id: string; name: string; kind: string; image?: string | null; /** A cor já escolhida (no retrato dos jogadores, a mesma que o mestre vê). */ color?: string }

export function Rosto({ ficha, size = 'm', className = '' }: { ficha: RostoFicha; size?: 'p' | 'm' | 'g'; className?: string }) {
  const cls = `rosto rosto-${size}${className ? ` ${className}` : ''}`
  if (ficha.image) return <Picture value={ficha.image} className={`${cls} rosto-img`} />
  return (
    <span className={ficha.kind === 'personagem' ? cls : `${cls} rosto-tipo`} style={{ '--rosto': ficha.color ?? faceColor(ficha.id, ficha.kind) } as CSSProperties} aria-hidden="true">
      {initialOf(ficha.name)}
    </span>
  )
}
