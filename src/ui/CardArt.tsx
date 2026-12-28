import type { CSSProperties } from 'react'
import { Picture } from '../images/Picture'
import { faceTone, initialOf } from './rosto'

/** O alto de uma carta: a imagem ou, sem ela, a inicial grande. A cor sai do nome, para ser a mesma no celular de todos. */
export function CardArt({ name, image }: { name: string; image?: string | null }) {
  if (image) return <Picture value={image} className="carta-arte" />
  return (
    <span className="carta-arte is-letra" style={{ '--carta': `var(--face-${faceTone(name)})` } as CSSProperties} aria-hidden="true">
      {initialOf(name)}
    </span>
  )
}
