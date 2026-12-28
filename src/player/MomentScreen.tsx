import { CardArt } from '../ui/CardArt'
import type { Moment } from './moments'

/** O momento, na tela inteira: some com um toque (ou sozinho, depois de um tempo). */
export function MomentScreen({ moment: m, onClose }: { moment: Moment; onClose: () => void }) {
  return (
    <div className={`player-moment is-${m.kind}${m.tone ? ` tone-${m.tone}` : ''}${m.told ? ' is-told' : ''}${m.card ? ' is-carta' : ''}`} role={m.tone === 'perigo' ? 'alert' : 'status'} onClick={onClose}>
      <p className="player-moment-kicker">{m.kicker}</p>
      {m.card ? (
        <div className="carta is-virada">
          <CardArt name={m.card.name} image={m.card.image} />
          <span className="carta-texto">
            <strong>{m.card.name}</strong>
            {m.card.summary && <span>{m.card.summary}</span>}
          </span>
        </div>
      ) : (
        <p className="player-moment-title">{m.title}</p>
      )}
      {m.told ? (
        <p className="player-moment-told">
          <b>Da última vez…</b> {m.told}
        </p>
      ) : (
        <p className="player-moment-sub">{m.sub}</p>
      )}
    </div>
  )
}
