import { Download, EyeOff, MapPin, Star, Users } from 'lucide-react'
import { useMemo } from 'react'
import { downloadText, fileNameFor } from '../../export/download'
import { storyHtml } from '../../export/story'
import type { Group } from '../../model/schema'
import { durationLabel } from '../../rpg/sessionLife'
import { nightDate, nightsOf, type Night } from '../../rpg/story'
import { useWorkspace } from '../../state/workspace'
import { Modal } from '../../ui/Modal'

/** A história até aqui: a campanha inteira para reler, da primeira noite à última. */
export function StorySoFar({ group, onOpen, onClose }: { group: Group; /** Abre a sessão, para escrever ou mudar o resumo. */ onOpen: (id: string) => void; onClose: () => void }) {
  const { universe, readOnly } = useWorkspace()
  const nights = useMemo(() => nightsOf(universe, group.id), [universe, group.id])
  const unshared = nights.filter((n) => n.recap?.from === 'so-mestre').length
  return (
    <Modal
      title="A história até aqui"
      about="A campanha inteira, uma noite por quadro. Ela se monta com o que você já guardou: onde o grupo parou, quem jogou e o que descobriram."
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={() => downloadText(fileNameFor(`a historia ate aqui ${group.name}`, 'html'), storyHtml(group.name, nights), 'text/html')}>
            <Download size={15} aria-hidden="true" /> Baixar para o grupo
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Pronto
          </button>
        </>
      }
    >
      {/* O foco começa na lista: no primeiro botão, a janela abriria já rolada até o fim da primeira noite. */}
      <ol className="saga" aria-label="As noites da campanha" tabIndex={-1} data-autofocus>
        {nights.map((n) => (
          <NightCard key={n.session.id} night={n} onOpen={readOnly ? undefined : () => onOpen(n.session.id)} />
        ))}
      </ol>
      <p className="muted small">
        O arquivo leva só o que o grupo já sabe.
        {unshared > 0 && ` ${unshared === 1 ? 'Um resumo ainda não foi publicado e fica' : `${unshared} resumos ainda não foram publicados e ficam`} de fora.`}
      </p>
    </Modal>
  )
}

function NightCard({ night: n, onOpen }: { night: Night; onOpen?: () => void }) {
  // Uma noite cheia não empurra as outras para longe: as primeiras à vista, o resto num toque.
  const few = n.found.length > 7 ? 5 : 7
  const mine = n.recap && n.recap.from !== 'publicado'
  return (
    <li className="saga-night">
      <span className="saga-num" aria-hidden="true">
        {n.number}
      </span>
      <h3>
        <span className="sr-only">Sessão {n.number}: </span>
        {n.name ?? `Sessão ${n.number}`}
      </h3>
      <p className="saga-line">{[nightDate(n.session.playedOn), n.minutes !== null && durationLabel(n.minutes)].filter(Boolean).join(' · ')}</p>
      {n.place && (
        <p className="saga-line">
          <MapPin size={14} aria-hidden="true" /> {n.place.name}
          {!n.place.known && <OnlyYou />}
        </p>
      )}
      {n.who.length > 0 && (
        <p className="saga-line">
          <Users size={14} aria-hidden="true" /> {n.who.join(', ')}
        </p>
      )}
      {n.recap && (
        <div className="saga-recap">
          {mine && (
            <p className="saga-line">
              {n.recap.from === 'notas' ? 'Das suas notas' : 'Resumo não publicado'}
              <OnlyYou />
            </p>
          )}
          {n.recap.text.split(/\n+/).map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}
      {n.found.length > 0 && (
        <div className="saga-found">
          <h4>O que descobriram</h4>
          <ul>
            {n.found.slice(0, few).map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
          {n.found.length > few && (
            <details>
              <summary>Mais {n.found.length - few}</summary>
              <ul>
                {n.found.slice(few).map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      {n.star && (
        <p className="saga-star">
          <Star size={14} aria-label="Estrela" /> “{n.star.text}”{n.star.who && <span className="muted"> · {n.star.who}</span>}
        </p>
      )}
      {onOpen && (
        <button type="button" className="btn btn-sm saga-open" onClick={onOpen}>
          {!n.recap || n.recap.from === 'notas' ? 'Escrever o resumo' : 'Abrir a sessão'}
          <span className="sr-only"> {n.number}</span>
        </button>
      )}
    </li>
  )
}

const OnlyYou = () => (
  <span className="saga-mine">
    <EyeOff size={12} aria-hidden="true" /> só você vê
  </span>
)
