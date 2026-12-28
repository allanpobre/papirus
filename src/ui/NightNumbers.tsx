import { durationLabel } from '../rpg/sessionLife'

/** Os números da noite, no fim da sessão: no Papirus do mestre e no celular de quem jogou. Zero não se conta. */
export function NightNumbers({ minutes, scenes, found }: { minutes: number | null; scenes: number; found: number }) {
  const all: [string, string][] = [
    ...(minutes !== null ? [['de jogo', durationLabel(minutes)] as [string, string]] : []),
    ...(scenes ? [[scenes === 1 ? 'cena' : 'cenas', String(scenes)] as [string, string]] : []),
    ...(found ? [[found === 1 ? 'descoberta' : 'descobertas', String(found)] as [string, string]] : []),
  ]
  if (!all.length) return null
  return (
    <dl className="noite-numeros">
      {all.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd className="tabular">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
