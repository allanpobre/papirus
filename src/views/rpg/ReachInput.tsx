import { reachOf } from '../../rpg/grid'

/** Até quantos quadrados o ataque alcança no tabuleiro. Vazio, o app deduz pelo nome (arco vai longe; espada, ao lado). */
export function ReachInput({ attack: a, readOnly, onChange }: { attack: { name: string; reach?: number }; readOnly?: boolean; onChange: (reach: number | undefined) => void }) {
  return (
    <input
      className="input input-sm attack-reach"
      inputMode="numeric"
      aria-label={`Alcance de ${a.name || 'ataque'} em quadrados`}
      title="Alcance no tabuleiro, em quadrados"
      placeholder={`Alcance ${reachOf({ name: a.name })}`}
      value={a.reach ?? ''}
      readOnly={readOnly}
      onChange={(e) => onChange(Math.min(99, Number(e.target.value.replace(/\D/g, ''))) || undefined)}
    />
  )
}
