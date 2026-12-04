import { ChevronRight, Copy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { copyAsVersion, copyItems, dropCopy, dropIdenticalCopies, findCopies, keepCopy, type CopyFound } from '../logic/copies'
import { KIND_NAME } from '../logic/history'
import { useWorkspace, type View } from '../state/workspace'
import { ConfirmButton } from '../ui/ConfirmButton'
import { Comparison } from './WhatChanged'

const OPENS: Record<string, View> = { scenes: 'escrever', entities: 'fichas', sessions: 'rpg', seeds: 'tramas', events: 'timeline', inbox: 'inbox' }

/** O nome da cópia vale também para a original, na comparação: o “(versão de …)” é sempre diferente e não é o que importa. */
function sameName(original: { id: string } & Record<string, unknown>, copy: { id: string } & Record<string, unknown>) {
  const key = typeof copy.title === 'string' ? 'title' : 'name'
  return { [key]: copy[key] ?? original[key] }
}

/** A situação de cada cópia, em uma frase. */
function situation(c: CopyFound) {
  if (!c.originalId) return 'A original não existe mais'
  return c.identical ? 'Igual à original' : 'Tem diferenças em relação à original'
}

function CopyRow({ c }: { c: CopyFound }) {
  const { universe, update, toast, go, readOnly } = useWorkspace()
  const [open, setOpen] = useState(false)
  const { copy, original } = copyItems(universe, c)
  const view = OPENS[c.kind]
  const kind = KIND_NAME[c.kind]?.replace(/^(a|o) /, '') ?? 'item'
  return (
    <li className={`change${open ? ' is-open' : ''}`}>
      <button type="button" className="change-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <ChevronRight className="change-chev" size={16} aria-hidden="true" />
        <span className="change-text">
          <strong>{c.label}</strong>
          <span className="muted tiny">
            {kind} · de {c.who} · {situation(c)}
          </span>
        </span>
      </button>
      {open && (
        <div className="change-detail">
          {copy && original ? (
            <Comparison kind={c.kind} before={{ ...original, ...sameName(original, copy) }} after={copy} empty="Não há nada diferente que apareça aqui: dá para apagar a cópia sem perder nada." />
          ) : (
            <p className="small muted">Não há original para comparar. Você pode ficar com a cópia (tira o “versão de {c.who}” do nome) ou apagar.</p>
          )}
          <p className="tiny muted">O que sai vai para a Lixeira, onde fica por 30 dias.</p>
          <div className="change-actions">
            {view && copy && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(view, c.id)}>
                Abrir a cópia
              </button>
            )}
            {!readOnly && c.kind === 'scenes' && c.originalId && !c.identical && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                title="O texto da cópia fica guardado em Versões da cena original, e a cópia sai"
                onClick={() => {
                  update((u) => copyAsVersion(u, c))
                  toast(`O texto de ${c.who} ficou guardado como versão de “${c.baseName}”.`)
                }}
              >
                Guardar como versão da cena
              </button>
            )}
            {!readOnly && !c.originalId && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  update((u) => keepCopy(u, c))
                  toast(`“${c.baseName}” ficou com o nome sem o “versão de”.`)
                }}
              >
                Ficar com a cópia
              </button>
            )}
            {!readOnly && (
              <ConfirmButton
                className="btn btn-ghost btn-sm"
                title={`Apagar a cópia ${c.label}`}
                question={c.identical ? 'Apagar a cópia? Ela é igual à original.' : 'Apagar a cópia? Ela tem diferenças; dá para recuperar da Lixeira.'}
                confirmLabel="Apagar a cópia"
                onConfirm={() => {
                  update((u) => dropCopy(u, c))
                  toast(`A cópia “${c.label}” foi para a Lixeira.`)
                }}
              >
                Apagar a cópia
              </ConfirmButton>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

/**
 * Cópias de conflitos antigos ("… (versão de …)"): quando dois aparelhos mexiam no mesmo item e o app não sabia qual
 * ficar, a versão do outro lado entrava ao lado com esse nome. Aqui dá para ver o que difere e arrumar, sem nada sumir
 * calado: o que sai vai para a Lixeira. Só aparece se houver alguma.
 */
export function CopiesCard() {
  const { universe, update, toast, readOnly } = useWorkspace()
  const copies = useMemo(() => findCopies(universe), [universe])
  if (!copies.length) return null
  const same = copies.filter((c) => c.identical).length
  return (
    <section className="settings-card" aria-labelledby="copias-titulo">
      <h2 id="copias-titulo" className="section-title">
        <Copy size={16} aria-hidden="true" /> Cópias de conflitos
      </h2>
      <p className="small muted">
        Quando dois aparelhos mudavam a mesma coisa ao mesmo tempo, o app guardava a outra versão ao lado, com “(versão de …)” no nome. Hoje ele junta sozinho o que mudou em campos diferentes e só guarda uma cópia quando os dois mudaram o mesmo campo (numa ficha, por exemplo); as cópias que ficaram de antes também aparecem aqui. Toque numa cópia para ver o que difere.
      </p>
      <ul className="changes-list">{copies.map((c) => <CopyRow key={c.id} c={c} />)}</ul>
      {!readOnly && same > 0 && (
        <ConfirmButton
          className="btn btn-sm"
          title="Apagar as cópias iguais às originais"
          question={`Apagar ${same === 1 ? 'a cópia igual' : `as ${same} cópias iguais`} à original? Vão para a Lixeira.`}
          confirmLabel="Apagar"
          onConfirm={() => {
            // Sobre o universo mais novo (não o desta tela): uma mudança que chegou nesse meio-tempo não se perde.
            update((u) => dropIdenticalCopies(u).universe)
            toast(`${same === 1 ? 'Uma cópia foi' : `${same} cópias foram`} para a Lixeira.`)
          }}
        >
          Apagar {same === 1 ? 'a cópia igual' : `as ${same} cópias iguais`} à original
        </ConfirmButton>
      )}
    </section>
  )
}
