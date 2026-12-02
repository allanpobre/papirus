import { Eye } from 'lucide-react'
import { useState } from 'react'
import { revealIndex } from '../logic/reveals'
import { joinTruth, splitTruth } from '../logic/truth'
import { manuscriptOrder } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { Field } from '../ui/bits'
import { SecretTextarea } from '../ui/SecretText'

/**
 * A descrição da ficha e, logo abaixo, "A verdade": o que só o autor sabe até a cena em que o leitor descobre (com o
 * que se conta até lá, se quiser). Por baixo é o último parágrafo da descrição, nas marcações de "Esconder do leitor
 * até…", então o leitor, a wiki e o compartilhar já tratam sem nada novo.
 */
export function DescriptionFields({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { universe, readOnly } = useWorkspace()
  const order = manuscriptOrder(universe)
  const truth = splitTruth(value)
  const body = truth ? truth.body : value
  const at = truth ? revealIndex({ sceneTitle: truth.sceneTitle, sceneRef: truth.sceneRef, text: truth.text }, order) : null
  const scene = at !== null ? order[at] : null
  // Apagar o texto da verdade tira o bloco; a cena e o "o que se conta" ficam guardados aqui para voltar se ela escrever de novo.
  const [kept, setKept] = useState({ sceneId: '', mask: '' })
  const save = (changes: Partial<{ body: string; text: string; sceneId: string; mask: string }>) => {
    const sceneId = changes.sceneId ?? scene?.id ?? kept.sceneId
    const mask = changes.mask ?? truth?.mask ?? kept.mask
    if (changes.sceneId !== undefined || changes.mask !== undefined || truth) setKept({ sceneId, mask })
    onChange(joinTruth(changes.body ?? body, { text: changes.text ?? truth?.text ?? '', scene: order.find((s) => s.id === sceneId) ?? null, mask }))
  }
  return (
    <>
      <Field label="Descrição" wide>
        {(id) => <SecretTextarea id={id} value={body} placeholder="Escreva livremente." onChange={(v) => save({ body: v })} />}
      </Field>
      {!readOnly && order.length > 0 && (
        <fieldset className="truth-field">
          <legend>
            <Eye size={14} aria-hidden="true" /> A verdade
          </legend>
          <p className="muted small">Só você vê. O leitor descobre na cena que você escolher; até lá, lê o que se conta (se você escrever).</p>
          <Field label="A verdade" wide>
            {(id) => <textarea id={id} className="input textarea" rows={3} placeholder="O que é verdade, e o leitor ainda não sabe." value={truth?.text ?? ''} onChange={(e) => save({ text: e.target.value })} />}
          </Field>
          {truth && (
            <>
              <Field label="O leitor descobre a verdade em">
                {(id) => (
                  <select id={id} className="input select" value={scene?.id ?? ''} onChange={(e) => save({ sceneId: e.target.value })}>
                    <option value="" disabled>
                      Escolha a cena
                    </option>
                    {order.map((s, i) => (
                      <option key={s.id} value={s.id}>
                        {i + 1}. {s.title || 'Sem título'}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              {!scene && <p className="small muted">Sem cena escolhida, a verdade fica escondida do leitor.</p>}
              <Field label="O que se conta até lá (opcional)" wide>
                {(id) => <input id={id} className="input" placeholder="Nada: a verdade só some" value={truth.mask} onChange={(e) => save({ mask: e.target.value })} />}
              </Field>
            </>
          )}
        </fieldset>
      )}
    </>
  )
}
