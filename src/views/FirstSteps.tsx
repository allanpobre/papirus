import { CheckCircle2, Circle, Compass, X } from 'lucide-react'
import { useState } from 'react'
import { firstStepsDone } from '../logic/stepsDone'
import { worldLevel } from '../model/kind'
import { isSample } from '../model/sample'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'

interface FirstStep {
  id: string
  label: string
  hint: string
  done: boolean
  go: () => void
}

/**
 * Os primeiros passos de um universo novo, no Início: três coisas que levam ao lugar certo e ficam
 * riscadas quando estão feitas. Antes delas, a que a pessoa já fez (criar o universo): quem vê o caminho
 * começado vai mais longe. Ela não conta como passo dado nas regras do Início (`firstStepsDone`). No lugar da janela do tour na primeira abertura.
 */
export function FirstSteps({ onScene, onTour }: { onScene: () => void; onTour?: () => void }) {
  const { universe, go, readOnly, kind, startTour, update, toast, showAllParts } = useWorkspace()
  const key = `primeiros-passos:${universe.id}`
  const [closed, setClosed] = useState(() => recall(key) === 'fechado')
  if (readOnly || closed || isSample(universe)) return null

  const openMesa = (tab: string) => {
    remember('rpg-aba', tab)
    go('rpg')
  }
  const done = firstStepsDone(universe, kind === 'campanha')
  const steps: FirstStep[] =
    kind === 'campanha'
      ? [
          {
            id: 'grupo',
            label: 'Crie o personagem de cada jogador',
            hint: 'Em Mesa › Grupo, ou cada jogador cria o seu pelo convite.',
            done: done.grupo,
            go: () => openMesa('personagens'),
          },
          {
            id: 'convite',
            label: 'Convide o grupo',
            hint: 'Um link para o celular de cada um, sem conta.',
            done: done.convite,
            go: () => openMesa('mestre'),
          },
          {
            id: 'sessao',
            label: 'Comece a sessão 1',
            hint: 'No Painel, “Começar agora”.',
            done: done.sessao,
            go: () => openMesa('mestre'),
          },
        ]
      : [
          {
            id: 'cena',
            label: 'Escreva a primeira cena',
            hint: 'Só o texto; capítulos e fichas podem vir depois.',
            done: done.cena,
            go: onScene,
          },
          {
            id: 'ficha',
            label: 'Transforme um nome em ficha',
            hint: 'No texto, selecione um nome e toque em “Ficha”.',
            done: done.ficha,
            go: () => go('escrever'),
          },
          {
            id: 'bilhete',
            label: 'Deixe um bilhete para amanhã',
            hint: 'No fim da cena, uma linha sobre o que vem depois.',
            done: done.bilhete,
            go: () => go('escrever'),
          },
        ]
  if (steps.every((s) => s.done)) return null
  const created = kind === 'campanha' ? 'Criou a campanha' : 'Criou o universo'
  const doneCount = 1 + steps.filter((s) => s.done).length

  return (
    <section className="home-card home-first" aria-labelledby="primeiros-passos">
      <div className="home-first-head">
        <h2 id="primeiros-passos" className="section-title">
          Primeiros passos
        </h2>
        <span className="first-steps-count small muted">
          {doneCount} de {steps.length + 1}
        </span>
        <button
          type="button"
          className="btn-icon btn-sm"
          aria-label="Esconder os primeiros passos"
          title="Esconder"
          onClick={() => {
            remember(key, 'fechado')
            setClosed(true)
          }}
        >
          <X size={15} />
        </button>
      </div>
      <ol className="first-steps">
        <li className="is-done">
          <CheckCircle2 size={18} aria-hidden="true" className="first-step-icon" />
          <span className="first-step-label">
            {created}
            <span className="sr-only"> (feito)</span>
          </span>
        </li>
        {steps.map((s) => (
          <li key={s.id} className={s.done ? 'is-done' : undefined}>
            {s.done ? <CheckCircle2 size={18} aria-hidden="true" className="first-step-icon" /> : <Circle size={18} aria-hidden="true" className="first-step-icon" />}
            <span className="first-step-text">
              {s.done ? (
                <span className="first-step-label">
                  {s.label}
                  <span className="sr-only"> (feito)</span>
                </span>
              ) : (
                <button type="button" className="link-btn first-step-label" onClick={s.go}>
                  {s.label}
                </button>
              )}
              <span className="muted small">{s.hint}</span>
            </span>
          </li>
        ))}
      </ol>
      {kind !== 'campanha' && worldLevel(universe) === 'simples' && (
        <p className="muted small first-steps-level">
          No Simples: só o essencial à vista.{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              update((u) => ({ ...u, settings: { ...u.settings, worldLevel: 'completo' } }))
              // “Tudo à vista” inclui as partes que esperavam o uso (o Quem sabe o quê, a Linha do tempo).
              showAllParts()
              toast('Tudo à vista. Para voltar ao Simples: Ajustes › Universo.')
            }}
          >
            Mostrar tudo
          </button>
        </p>
      )}
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
          onTour?.()
          startTour()
        }}>
        <Compass size={15} /> Fazer o tour
      </button>
    </section>
  )
}
