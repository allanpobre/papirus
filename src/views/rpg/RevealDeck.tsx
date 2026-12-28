import { Eye, Undo2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { unmarkReveals } from '../../logic/reveals'
import { stripSecrets } from '../../logic/secrets'
import { kindLabel } from '../../model/labels'
import type { Entity, Revelation, Session } from '../../model/schema'
import { deeper, revealDeck, revealNow } from '../../rpg/reveal'
import { useWorkspace } from '../../state/workspace'
import { CardArt } from '../../ui/CardArt'
import { useRpg } from './rpgContext'
import { useReveal } from './useReveal'

type Depth = Revelation['depth']
const KNOWN: Record<Depth, string> = { nome: 'O grupo só sabe o nome', resumo: 'O grupo sabe o resumo', completo: 'O grupo sabe tudo' }

/**
 * Revelar é virar uma carta (protótipo "A sessão como palco"): as que o mestre separou no preparo, em leque. Tocar numa de
 * trás traz para a frente; tocar na da frente vira, aqui e no celular de todos. Virada, ela não reage mais: um toque duplo
 * não conta outra coisa, e o Desfazer fica logo embaixo.
 */
export function RevealDeck({ session, onBack }: { session: Session; onBack: () => void }) {
  const { universe } = useWorkspace()
  const { group } = useRpg()
  const reveal = useReveal()
  const [frontId, setFrontId] = useState<string | null>(null)
  const [turned, setTurned] = useState<{ entity: Entity; depth: Depth; undo: () => void } | null>(null)
  const deck = useMemo(() => revealDeck(universe, group.id, session.cast ?? []), [universe, group.id, session.cast])
  const at = Math.max(0, deck.findIndex((c) => c.entity.id === frontId))
  const front = deck[at]
  // A da frente e uma de cada lado; com duas, só a da direita.
  const around = [deck.length > 2 ? deck[(at - 1 + deck.length) % deck.length] : undefined, deck.length > 1 ? deck[(at + 1) % deck.length] : undefined]

  const turn = (depth: Depth) => {
    const { entity } = front
    const undo = reveal(null, (u) => revealNow(u, group.id, session.id, 'entidade', entity.id, depth))
    // A que virou continua sendo a da frente, mesmo que saia do monte: a próxima é a que vinha depois dela.
    setFrontId(depth === 'completo' ? (around[1]?.entity.id ?? null) : entity.id)
    setTurned({ entity, depth, undo })
  }

  if (turned) {
    const summary = turned.depth === 'nome' ? '' : unmarkReveals(stripSecrets(turned.entity.summary)).trim()
    const next = deck.find((c) => c.entity.id !== turned.entity.id)
    return (
      <section className="cartas" aria-label="Cartas">
        <h3 className="palco-titulo" role="status">
          Agora o grupo sabe
        </h3>
        <div className="leque">
          <div className="carta is-virada">
            <CardArt name={turned.entity.name} image={turned.entity.image} />
            <span className="carta-texto">
              <strong>{turned.entity.name}</strong>
              <span>{summary || KNOWN[turned.depth]}</span>
            </span>
          </div>
        </div>
        <div className="cartas-acoes">
          <button
            type="button"
            className="btn"
            onClick={() => {
              turned.undo()
              setFrontId(turned.entity.id)
              setTurned(null)
            }}
          >
            <Undo2 size={16} aria-hidden="true" /> Desfazer
          </button>
          {next && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (frontId === turned.entity.id) setFrontId(deck[(at + 1) % deck.length].entity.id)
                setTurned(null)
              }}
            >
              Outra carta
            </button>
          )}
          <button type="button" className="btn btn-primary is-larga" onClick={onBack}>
            Voltar à cena
          </button>
        </div>
      </section>
    )
  }

  if (!front) return <p className="cartas-vazio">Nenhuma carta separada para hoje. Ao preparar a sessão, escolha em “Nesta sessão” quem pode aparecer. Ou procure aqui embaixo.</p>
  const next = front.depth ? deeper(front.depth)! : 'resumo'
  const what = next === 'resumo' ? 'o resumo' : 'tudo'
  return (
    <section className="cartas" aria-label="Cartas">
      <h3 className="palco-titulo">O que eles descobrem?</h3>
      <div className="leque">
        {around.map(
          (c, i) =>
            c && (
              <button key={c.entity.id} type="button" className={`carta is-coberta ${i ? 'is-dir' : 'is-esq'}`} aria-label={`Trazer para a frente: ${c.entity.name}`} onClick={() => setFrontId(c.entity.id)}>
                <CardArt name={c.entity.name} image={c.entity.image} />
                <span className="carta-texto">
                  <strong>{c.entity.name}</strong>
                </span>
              </button>
            ),
        )}
        <button key={front.entity.id} type="button" className="carta is-coberta is-frente" aria-label={`Virar a carta: mostrar ${what} de ${front.entity.name}`} onClick={() => turn(next)}>
          <CardArt name={front.entity.name} image={front.entity.image} />
          <span className="carta-texto">
            <strong>{front.entity.name}</strong>
            <span>{front.depth ? KNOWN[front.depth] : `Só você vê · ${kindLabel(front.entity.kind)}`}</span>
          </span>
        </button>
      </div>
      <p className="cartas-dica">
        Toque na carta da frente para virar. Mostra {what} no celular de todos.
        {deck.length > 1 && <span className="cartas-conta"> {at + 1} de {deck.length}</span>}
      </p>
      {front.depth === null && (
        <button type="button" className="btn btn-sm cartas-nome" onClick={() => turn('nome')}>
          <Eye size={15} aria-hidden="true" /> Mostrar só o nome
        </button>
      )}
    </section>
  )
}
