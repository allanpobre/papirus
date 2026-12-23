import { useState } from 'react'
import { likelyOwner, type TextName } from '../logic/tidyNames'
import { KIND_LABEL, kindLabel } from '../model/labels'
import { ENTITY_KINDS } from '../model/schema'
import { byId, sceneTitle } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { Select } from '../ui/bits'
import { EntityPicker } from '../ui/EntityPicker'
import { useMediaQuery } from '../ui/useMediaQuery'

/** Os tipos que quase todo nome de texto é; os outros ficam em "Outro tipo…". */
const MAIN_KINDS = ['personagem', 'lugar', 'faccao']

/** O trecho onde o nome aparece, com o nome marcado. */
export function NameQuote({ name, radius = 95 }: { name: TextName; radius?: number }) {
  const end = name.index + name.text.length
  // Cortou no meio de uma palavra: ela sai inteira, dos dois lados.
  const cutLeft = name.index > radius
  const cutRight = end + radius < name.source.length
  const left = name.source.slice(Math.max(0, name.index - radius), name.index).replace(cutLeft ? /^\S*\s+/ : /^/, '').replace(/\s+/g, ' ')
  const right = name.source.slice(end, end + radius).replace(cutRight ? /\s+\S*$/ : /$/, '').replace(/\s+/g, ' ')
  return (
    <p className="name-quote-text">
      {cutLeft && '…'}
      {left}
      <mark>{name.text}</mark>
      {right}
      {cutRight && '…'}
    </p>
  )
}

/**
 * Um nome por vez (plano 11, desenho "Um nome por vez"): o nome grande, onde ele aparece, "Quem é?" e as respostas
 * embaixo, ao alcance do polegar. Nada é criado sem o toque, e tudo desfaz.
 */
export function NameFocus({ name, onCreate, onAlias, onIgnore, onLater }: { name: TextName; onCreate: (kind: string) => void; onAlias: (entityId: string) => void; onIgnore: () => void; onLater: () => void }) {
  const { universe, go, readOnly } = useWorkspace()
  const [kind, setKind] = useState<string>(name.guess)
  const [aliasing, setAliasing] = useState(false)
  // Celular baixo: um trecho mais curto, para as respostas presas embaixo não o cobrirem.
  const short = useMediaQuery('(max-width: 760px) and (max-height: 780px)')
  const owner = likelyOwner(universe, name.text)
  const scene = byId(universe, 'scenes', name.sceneId)
  const main = [...new Set([name.guess, ...MAIN_KINDS])]
  const others = ENTITY_KINDS.filter((k) => !main.includes(k))
  return (
    <article className="name-focus" aria-label={name.text}>
      <div className="name-focus-who">
        <span className="name-focus-face" aria-hidden="true">
          ?
        </span>
        <h3>{name.text}</h3>
        <p className="muted small">{name.count === 1 ? 'aparece 1 vez' : `aparece ${name.count} vezes`}</p>
      </div>
      <blockquote className="name-quote">
        <NameQuote name={name} radius={short ? 55 : undefined} />
        {scene && (
          <button type="button" className="link-btn small" onClick={() => go('escrever', scene.id)}>
            {sceneTitle(scene)} · abrir a cena
          </button>
        )}
      </blockquote>
      {!readOnly && (
        <div className="name-focus-answer">
          {!aliasing && (
            <div className="name-focus-kinds" role="group" aria-label={`Quem é ${name.text}?`}>
              <span className="section-label">Quem é?</span>
              {main.map((k) => (
                <button key={k} type="button" className="name-kind" aria-pressed={kind === k} onClick={() => setKind(k)}>
                  {kindLabel(k)}
                </button>
              ))}
              <Select
                label="Outro tipo"
                value={others.includes(kind as (typeof others)[number]) ? kind : ''}
                onChange={(v) => v && setKind(v)}
                options={[{ value: '', label: 'Outro…' }, ...others.map((k) => ({ value: k, label: KIND_LABEL[k] }))]}
              />
            </div>
          )}
          <div className="name-focus-dock">
            {aliasing ? (
              <>
                <EntityPicker label={`“${name.text}” é outro nome de…`} value={null} allowCreate={false} autoFocus onChange={(id) => id && onAlias(id)} />
                <button type="button" className="btn" onClick={() => setAliasing(false)}>
                  Voltar
                </button>
              </>
            ) : (
              <>
                {owner && (
                  <button type="button" className="btn btn-primary name-focus-create" onClick={() => onAlias(owner.id)}>
                    É o mesmo que {owner.name}
                  </button>
                )}
                <button type="button" className={`btn name-focus-create${owner ? '' : ' btn-primary'}`} onClick={() => onCreate(kind)}>
                  Criar a ficha de {name.text}
                </button>
                <button type="button" className="btn" onClick={() => setAliasing(true)}>
                  É outro nome…
                </button>
                <button type="button" className="btn" title="Nunca mais sugerir (volta em Ajustes)" onClick={onIgnore}>
                  Não é nome
                </button>
                <button type="button" className="btn" onClick={onLater}>
                  Depois
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </article>
  )
}
