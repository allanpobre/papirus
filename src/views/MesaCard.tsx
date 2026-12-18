import { useMemo } from 'react'
import { mesaArrival } from '../rpg/mesaArrival'
import { useWorkspace } from '../state/workspace'

/**
 * A mesa, nas Boas-vindas (plano 11, fase 10a): "Da última vez…" (as notas do registro da última sessão encerrada)
 * e a próxima sessão com o que o roteiro já tem. Só lê o que o mestre escreveu; sem mesa, o cartão não aparece.
 */
export function MesaCard({ onLeave }: { onLeave: () => void }) {
  const { universe, go } = useWorkspace()
  const m = useMemo(() => mesaArrival(universe), [universe])
  if (!m) return null

  const title = m.next.name ? `Sessão ${m.next.number} — ${m.next.name}` : `Sessão ${m.next.number}`
  const has = [
    m.prep.strongStart && 'começo forte',
    m.prep.beats > 0 && `${m.prep.beats} ${m.prep.beats === 1 ? 'cena' : 'cenas'}`,
    m.prep.cast > 0 && `${m.prep.cast} ${m.prep.cast === 1 ? 'pessoa' : 'pessoas'}`,
  ].filter(Boolean) as string[]

  return (
    <section className="arrival-mesa" aria-label={`A mesa ${m.groupName}`}>
      <h3 className="arrival-h">{m.groupName}</h3>
      {m.last && (
        <div className="arrival-mesa-last">
          <p className="arrival-mesa-label">Da última vez…</p>
          <ul>
            {m.last.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="arrival-mesa-next">
        <strong>{title}</strong>
        {m.next.playedOn ? `, marcada para ${m.next.playedOn.split('-').reverse().join('/')}` : ''}.{' '}
        {has.length ? `No roteiro: ${has.join(', ')}.` : 'O roteiro ainda está em branco.'}
      </p>
      <button
        type="button"
        className="arrival-look"
        onClick={() => {
          onLeave()
          go('rpg')
        }}
      >
        {has.length ? 'Abrir a mesa' : 'Preparar a sessão'}
      </button>
    </section>
  )
}
