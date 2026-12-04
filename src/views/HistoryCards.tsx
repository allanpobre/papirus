import { History, RotateCcw, Trash2 } from 'lucide-react'
import { useAccount } from '../account/auth'
import { deviceKind } from '../logic/device'
import { KIND_NAME, removeFromTrash, restoreTrash, timeAgo, TRASH_DAYS } from '../logic/history'
import { shortName } from '../share/sharing'
import type { TrashItem, Universe } from '../model/schema'
import { useWorkspace } from '../state/workspace'
import { ConfirmButton } from '../ui/ConfirmButton'
import { ChangesList } from './WhatChanged'

function useWho() {
  const { user } = useAccount()
  const me = user?.email ? shortName(user.email) : null
  return (by: string | null) => (by === null || by === me ? 'Você' : by)
}

/** O que volta junto ao recuperar, quando não está dito no nome (as cenas de um livro, o livro de uma cena). */
function hint(t: TrashItem, universe: Universe) {
  const scenes = t.refs?.filter((r) => r.kind === 'scenes' && 'storyId' in r.changes).length ?? 0
  if (t.kind === 'stories' && scenes)
    return <span className="muted tiny">{scenes === 1 ? 'A cena dele ficou solta; volta' : `As ${scenes} cenas dele ficaram soltas; voltam`} para o livro ao recuperar.</span>
  const book = t.kind === 'scenes' ? universe.trash.find((x) => x.id !== t.id && x.records.stories?.some((s) => t.records.scenes?.some((c) => c.storyId === s.id))) : undefined
  return book ? <span className="muted tiny">O livro dela, “{book.label.replace(/ \(.*$/, '')}”, também está na lixeira e volta junto.</span> : null
}

/** O que foi apagado nos últimos 30 dias, para recuperar. */
export function TrashCard() {
  const { universe, update, toast, readOnly } = useWorkspace()
  const who = useWho()
  const { user } = useAccount()
  const me = user?.email ? shortName(user.email) : null
  const items = universe.trash

  return (
    <section className="settings-card" aria-labelledby="lixeira-titulo">
      <h2 id="lixeira-titulo" className="section-title">
        <Trash2 size={16} aria-hidden="true" /> Lixeira
      </h2>
      <p className="small muted">O que for apagado fica aqui por {TRASH_DAYS} dias, inclusive o que outra pessoa apagou num universo compartilhado. Depois some sozinho.</p>
      {items.length ? (
        <>
          <ul className="history-list">
            {items.map((t) => (
              <li key={t.id}>
                <span className="history-text">
                  <strong>{t.label}</strong>
                  <span className="muted tiny">
                    {KIND_NAME[t.kind]?.replace(/^(a|o) /, '') ?? 'item'} · {who(t.by)} apagou {timeAgo(t.deletedAt)}
                  </span>
                  {hint(t, universe)}
                </span>
                {!readOnly && (
                  <span className="history-actions">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        update((u) => restoreTrash(u, t.id, me, deviceKind()))
                        toast(`“${t.label}” voltou.`)
                      }}
                    >
                      <RotateCcw size={14} /> Recuperar
                    </button>
                    <ConfirmButton className="btn-icon btn-sm" title={`Apagar de vez ${t.label}`} question="Apagar de vez? Não dá para recuperar depois." confirmLabel="Apagar de vez" onConfirm={() => update((u) => removeFromTrash(u, t.id))}>
                      <Trash2 size={14} aria-label={`Apagar de vez ${t.label}`} />
                    </ConfirmButton>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {!readOnly && (
            <ConfirmButton className="btn btn-ghost btn-sm" title="Esvaziar a lixeira" question={`Apagar de vez os ${items.length} itens da lixeira?`} confirmLabel="Esvaziar" onConfirm={() => update((u) => removeFromTrash(u, 'tudo'))}>
              Esvaziar a lixeira
            </ConfirmButton>
          )}
        </>
      ) : (
        <p className="small">A lixeira está vazia.</p>
      )}
    </section>
  )
}

/** O que mudou: quem, de que aparelho e quando; ao tocar, as palavras e os campos que mudaram, com a opção de voltar atrás. */
export function HistoryCard() {
  return (
    <section className="settings-card" aria-labelledby="historico-titulo">
      <h2 id="historico-titulo" className="section-title">
        <History size={16} aria-hidden="true" /> O que mudou
      </h2>
      <p className="small muted">Toque numa mudança para ver o que entrou e o que saiu. Edições seguidas no mesmo item viram uma linha só. As mais recentes guardam como o item estava antes, para voltar atrás.</p>
      <ChangesList />
    </section>
  )
}
