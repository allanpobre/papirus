import { Check, Eye, Sprout, Star } from 'lucide-react'
import { useState } from 'react'
import { Picture } from '../images/Picture'
import { sessionName } from '../rpg/sessionLife'
import type { CodexSnapshot } from '../share/snapshot'
import { NightNumbers } from '../ui/NightNumbers'

/** Até quando o celular pergunta pela sessão que terminou. */
const ASK_FOR_MS = 36 * 3_600_000

/** A sessão que terminou há pouco (o celular pede a estrela e o desejo dela); mais antiga que isso, não pergunta. */
export const justEnded = (codex: CodexSnapshot, now: number) => (codex.ended && now - Date.parse(codex.ended.at) < ASK_FOR_MS ? codex.ended : null)

/** O fim da noite no celular: o nome da sessão, "Até a próxima." e os números. */
function NightHead({ ended }: { ended: NonNullable<CodexSnapshot['ended']> }) {
  return (
    <>
      <p className="player-voice-kick">{[`Sessão ${ended.number}`, sessionName(ended.number, ended.title)].filter(Boolean).join(' · ')}</p>
      <h2>Até a próxima.</h2>
      {ended.scenes !== undefined && <NightNumbers minutes={ended.minutes ?? null} scenes={ended.scenes} found={ended.found ?? 0} />}
    </>
  )
}

/** Estrelas e desejos no celular do jogador: do que gostou hoje e o que quer ver na próxima. Vai para o mestre (o canal é o da mesa: não é segredo de verdade). */
export function VoiceCard({ state, ended, said, gmHere, onSend, onSkip }: { state: 'pergunta' | 'enviando' | 'chegou'; ended: NonNullable<CodexSnapshot['ended']>; /** A estrela que esta pessoa mandou: o momento que ela guardou. */ said?: string; gmHere: boolean; onSend: (star: string, wish: string) => void; onSkip: () => void }) {
  const [star, setStar] = useState('')
  const [wish, setWish] = useState('')
  if (state !== 'pergunta')
    return (
      <section className="player-fim" aria-label="O fim da sessão">
        <NightHead ended={ended} />
        {said && (
          <figure className="noite-momento">
            <figcaption>O seu momento da noite</figcaption>
            <blockquote>“{said}”</blockquote>
          </figure>
        )}
        <p className="player-voice-sent" role="status">
          <Check size={16} aria-hidden="true" />
          {state === 'chegou' ? 'O mestre recebeu a sua estrela e o seu desejo. Até a próxima!' : gmHere ? 'Mandando para o mestre…' : 'Guardado aqui. Vai para o mestre quando os dois estiverem com a mesa aberta.'}
        </p>
      </section>
    )
  return (
    <form
      className="player-voice player-fim"
      aria-label="Estrelas e desejos"
      onSubmit={(e) => {
        e.preventDefault()
        onSend(star.trim(), wish.trim())
      }}
    >
      <NightHead ended={ended} />
      <label>
        <span>
          <Star size={15} aria-hidden="true" /> Do que você gostou hoje?
        </span>
        <input className="input" maxLength={160} value={star} onChange={(e) => setStar(e.target.value)} />
      </label>
      <label>
        <span>
          <Sprout size={15} aria-hidden="true" /> O que quer ver na próxima?
        </span>
        <input className="input" maxLength={160} value={wish} onChange={(e) => setWish(e.target.value)} />
      </label>
      <div className="player-voice-acts">
        <button type="button" className="btn btn-ghost" onClick={onSkip}>
          Agora não
        </button>
        <button type="submit" className="btn btn-primary" disabled={!star.trim() && !wish.trim()}>
          Mandar para o mestre
        </button>
      </div>
    </form>
  )
}

/** O que o mestre mostrou por último, em destaque (desenho "r-jogador"): a imagem, o nome e o que já se sabe. */
export function ShownCard({ shown }: { shown: NonNullable<CodexSnapshot['shown']> }) {
  return (
    <section className="player-shown" aria-label={`O mestre mostrou: ${shown.name}`}>
      <p className="player-shown-kick">
        <Eye size={14} aria-hidden="true" /> O mestre mostrou
      </p>
      {shown.image && <Picture value={shown.image} alt={`Imagem de ${shown.name}`} className="player-shown-img" />}
      <div className="player-shown-text">
        <h2>{shown.name}</h2>
        {shown.summary && <p>{shown.summary}</p>}
        <p className="player-shown-foot">Agora o grupo sabe</p>
      </div>
    </section>
  )
}
