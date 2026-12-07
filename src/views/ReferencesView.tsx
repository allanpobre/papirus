import { BookMarked, ExternalLink, Image as ImageIcon, Link2, Lock, Maximize2, Music, Pencil, Play, Plus, Quote, Trash2 } from 'lucide-react'
import { useState, type ClipboardEvent, type DragEvent, type ReactNode } from 'react'
import { ImageButtons, Picture } from '../images/Picture'
import { useImagePicker } from '../images/useImagePicker'
import { isAudio, previewOf, providerOf, siteOf, type RefProvider } from '../logic/refPreview'
import type { Entity } from '../model/schema'
import { newId, patch } from '../model/universe'
import { useWorkspace } from '../state/workspace'
import { Modal } from '../ui/Modal'
import { useRefMeta } from './useRefMeta'

/*
 * Referências (como um mural do Pinterest, do Milanote ou do PureRef): o que inspirou a ficha. Cada uma diz o
 * que se pegou dela e o que ela não é. São só do autor: não vão para a wiki, o leitor nem o link de leitura.
 * Cara de mural: imagens inteiras em colunas; um endereço de imagem, de vídeo (YouTube, Vimeo) ou de música
 * (Spotify, SoundCloud) vira figura, com o nome da música ou do vídeo.
 */

type Reference = NonNullable<Entity['refs']>[number]

/** O que dá para pegar de uma referência. */
const TOOK = ['aparência', 'voz', 'jeito de falar', 'personalidade', 'história', 'poder', 'nome', 'lugar', 'clima'] as const

const KIND_LABEL: Record<Reference['kind'], string> = { imagem: 'Imagem', link: 'Link', trecho: 'Trecho', obra: 'Outra obra' }

/** Só endereços da web viram link (nada de "javascript:"). */
const safeUrl = (url: string) => (/^https?:\/\//i.test(url.trim()) ? url.trim() : null)

/** Como um link aparece: a figura (a imagem, a capa do vídeo ou da música), o selo dela, o site e o nome que o site deu. */
type LinkLook = { src: string | null; badge: 'video' | 'audio' | null; provider: RefProvider | null; title: string }

function useLinkLook(r: Reference): LinkLook {
  const url = r.kind === 'link' ? r.url : ''
  const meta = useRefMeta(url)
  const provider = url ? providerOf(url) : null
  const p = url ? previewOf(url) : null
  if (p) return { src: p.src, badge: p.kind === 'video' ? 'video' : null, provider, title: '' }
  if (meta) return { src: meta.thumb, badge: isAudio(provider) ? 'audio' : 'video', provider, title: meta.title }
  return { src: null, badge: null, provider, title: '' }
}

/** A referência tem figura: imagem guardada, ou um link que virou figura. */
const hasFigure = (r: Reference, look: LinkLook) => (r.kind === 'imagem' && !!r.image) || !!look.src

/** O que é a figura de um link ("Vídeo do YouTube", "Spotify", "Imagem"), ou nada. */
function figureKind(look: LinkLook): string | null {
  if (look.provider === 'YouTube' || look.provider === 'Vimeo') return `Vídeo do ${look.provider}`
  if (look.provider) return look.provider
  return look.src ? 'Imagem' : null
}

/** Como a referência se chama (para o leitor de tela e o título da janela). */
const refLabel = (r: Reference, look: LinkLook) => r.title || r.text.slice(0, 30) || look.title || figureKind(look) || (r.url ? siteOf(r.url) : '') || KIND_LABEL[r.kind]

/** O site do link, como aparece embaixo da figura ("YouTube", "Spotify", "example.com"). */
const siteLabel = (r: Reference, look: LinkLook) => look.provider ?? (look.src ? siteOf(r.url) : r.url.replace(/^https?:\/\//, '').slice(0, 40))

/** O convite para abrir o link no site ("Ouvir no Spotify", "Ver no YouTube"). */
const openLabel = (look: LinkLook) => (look.provider ? `${isAudio(look.provider) ? 'Ouvir' : 'Ver'} no ${look.provider}` : null)

/**
 * A figura da referência. A de um endereço vem direto do site (sem mandar de onde veio); se não carregar (sem
 * internet, endereço que mudou), fica o `fallback`. `wrap` põe a figura dentro de um botão ou link.
 */
function RefFigure({ r, className, wrap = (n) => n, fallback = null }: { r: Reference; className: string; wrap?: (img: ReactNode) => ReactNode; fallback?: ReactNode }) {
  const [failed, setFailed] = useState<string | null>(null)
  const look = useLinkLook(r)
  if (r.kind === 'imagem' && r.image) return <>{wrap(<Picture value={r.image} alt={r.title || 'Referência'} className={className} />)}</>
  const src = look.src
  if (!src || failed === src) return <>{fallback}</>
  const Badge = look.badge === 'audio' ? Music : Play
  return (
    <>
      {wrap(
        <span className={`ref-figure${look.badge ? ` is-${look.badge}` : ''}`}>
          <img src={src} alt={r.title || look.title || figureKind(look) || 'Imagem'} className={className} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(src)} />
          {look.badge && (
            <span className={`ref-play is-${look.badge}`} aria-hidden="true">
              <Badge size={18} />
            </span>
          )}
        </span>,
      )}
    </>
  )
}

/**
 * Um cartão do mural: a figura (tocar abre em grande) e, embaixo, o nome, o site, o trecho e o que se pegou. Sem
 * figura (um trecho, outra obra), o cartão inteiro abre, com um botão no canto para o teclado e o leitor de tela.
 */
function RefCard({ r, onOpen }: { r: Reference; onOpen: () => void }) {
  const look = useLinkLook(r)
  const url = r.kind === 'link' ? safeUrl(r.url) : null
  const title = r.title || look.title
  const figure = hasFigure(r, look)
  return (
    <li
      className={`ref-card is-${r.kind}${figure ? ' has-figure' : ' is-openable'}`}
      onClick={figure ? undefined : (ev) => !(ev.target as HTMLElement).closest('a, button') && onOpen()}
    >
      <RefFigure
        r={r}
        className="ref-image"
        wrap={(img) => (
          <button type="button" className="ref-figure-btn" aria-label={`Abrir referência: ${refLabel(r, look)}`} onClick={onOpen}>
            {img}
          </button>
        )}
        // Sem figura (ou se a do site não carregar), o botão do canto abre.
        fallback={
          <button type="button" className="btn-icon ref-card-open" aria-label={`Abrir referência: ${refLabel(r, look)}`} onClick={onOpen}>
            <Maximize2 size={14} aria-hidden="true" />
          </button>
        }
      />
      <div className="ref-card-body">
        {title && <strong className="ref-title">{title}</strong>}
        {r.kind === 'link' &&
          (url ? (
            <a className="ref-link small" href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={12} aria-hidden="true" /> {siteLabel(r, look)}
            </a>
          ) : r.url ? (
            <span className="small muted">{r.url}</span>
          ) : null)}
        {r.text && (r.kind === 'trecho' ? <blockquote className="ref-quote">{r.text}</blockquote> : <p className="small">{r.text}</p>)}
        {r.took.length > 0 && (
          <p className="ref-took">
            {r.took.map((t) => (
              <span key={t} className="chip chip-sm">
                {t}
              </span>
            ))}
          </p>
        )}
        {r.notThis && <p className="ref-not small muted">Não é: {r.notThis}</p>}
      </div>
    </li>
  )
}

/**
 * Ler (só o autor): o mural, em colunas como num Pinterest. Tocar numa figura abre a referência em grande; o "+"
 * do alto acrescenta (aqui a faixa do alto da ficha não aparece, para não mostrar tudo duas vezes).
 */
export function ReferencesReader({ entity }: { entity: Entity }) {
  const refs = entity.refs ?? []
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const adder = useRefAdder(entity)
  if (!refs.length) return null
  return (
    <section className="refs-read" aria-label="Referências" onDragOver={(ev) => ev.preventDefault()} onDrop={adder.onDrop}>
      <h2 className="refs-read-head">
        Referências <span className="refs-private muted small"><Lock size={12} aria-hidden="true" /> só você vê</span>
        {!adder.readOnly && (
          <button type="button" className="btn btn-sm refs-read-add" aria-expanded={adding} onClick={() => setAdding((v) => !v)}>
            <Plus size={14} aria-hidden="true" /> Nova referência
          </button>
        )}
      </h2>
      {adding && <RefQuickAdd adder={adder} />}
      <ul className="refs-wall">
        {refs.map((r) => (
          <RefCard key={r.id} r={r} onOpen={() => setOpenId(r.id)} />
        ))}
      </ul>
      {openId && <RefDialog entity={entity} id={openId} onClose={() => setOpenId(null)} />}
    </section>
  )
}

/** Uma referência em grande: a figura inteira, o link, o trecho, o que se pegou dela (dá para mudar) e "Tirar". */
function RefDialog({ entity: e, id, onClose }: { entity: Entity; id: string; onClose: () => void }) {
  const { update, readOnly } = useWorkspace()
  const r = (e.refs ?? []).find((x) => x.id === id)
  if (!r) return null
  return <RefDialogBody entity={e} r={r} onClose={onClose} save={(next) => update((u) => patch(u, 'entities', e.id, { refs: next.length ? next : undefined }))} readOnly={readOnly} />
}

/** O nome do campo de texto de cada tipo de referência. */
const TEXT_LABEL: Record<Reference['kind'], string> = { imagem: 'Nota', link: 'Nota', trecho: 'O trecho', obra: 'O que lembra' }

function RefDialogBody({ entity: e, r, onClose, save, readOnly }: { entity: Entity; r: Reference; onClose: () => void; save: (next: Reference[]) => void; readOnly: boolean }) {
  const { toast } = useWorkspace()
  const look = useLinkLook(r)
  const url = r.kind === 'link' ? safeUrl(r.url) : null
  const open = openLabel(look)
  // Editar ali mesmo: o nome, o texto, o endereço e o que ela não é (sem ir ao formulário da ficha).
  const [editing, setEditing] = useState(false)
  const change = (changes: Partial<Reference>) => save((e.refs ?? []).map((x) => (x.id === r.id ? { ...x, ...changes } : x)))
  return (
    <Modal about="Uma referência guardada: imagem, link ou nota que inspira esta ficha. Só você vê." title={r.title || look.title || figureKind(look) || KIND_LABEL[r.kind]} onClose={onClose}>
      <div className={`ref-card ref-open is-${r.kind}`}>
        <RefFigure
          r={r}
          className="ref-image"
          wrap={(img) =>
            look.provider && url ? (
              <a
                className="ref-figure-btn"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={isAudio(look.provider) ? `Tocar no ${look.provider}` : `Ver o vídeo no ${look.provider}`}
              >
                {img}
              </a>
            ) : (
              img
            )
          }
        />
        {url && !editing && (
          <a className="ref-link" href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={14} aria-hidden="true" /> {open ?? (look.src ? siteOf(r.url) : r.url.replace(/^https?:\/\//, ''))}
          </a>
        )}
        {editing ? (
          <div className="ref-edit-fields">
            <label className="ref-edit-field">
              <span className="small">Nome</span>
              <input className="input input-sm" autoFocus value={r.title} placeholder={r.kind === 'obra' ? 'Quem ou o quê (ex.: Arya Stark)' : look.title || 'Como chamar esta referência'} onChange={(ev) => change({ title: ev.target.value })} />
            </label>
            {r.kind === 'link' && (
              <label className="ref-edit-field">
                <span className="small">Endereço</span>
                <input className="input input-sm" type="url" value={r.url} placeholder="https://…" onChange={(ev) => change({ url: ev.target.value })} />
              </label>
            )}
            {r.kind === 'imagem' && <ImageButtons value={r.image} use="cena" onChange={(ref) => change({ image: ref })} onError={(m) => toast(m, { tone: 'erro' })} chooseLabel="Trocar a imagem" />}
            <label className="ref-edit-field">
              <span className="small">{TEXT_LABEL[r.kind]}</span>
              <textarea className="input textarea" rows={3} value={r.text} placeholder={r.kind === 'trecho' ? 'A frase ou o trecho' : 'O que ela tem a ver com a ficha'} onChange={(ev) => change({ text: ev.target.value })} />
            </label>
            <label className="ref-edit-field">
              <span className="small">Não é</span>
              <input className="input input-sm" value={r.notThis} placeholder="O que não pegar daqui (para não copiar demais)" onChange={(ev) => change({ notThis: ev.target.value })} />
            </label>
          </div>
        ) : (
          r.text && (r.kind === 'trecho' ? <blockquote className="ref-quote">{r.text}</blockquote> : <p>{r.text}</p>)
        )}
        {!readOnly && (
          <div className="ref-took-edit" role="group" aria-label="O que peguei daqui">
            {TOOK.map((t) => {
              const on = r.took.includes(t)
              return (
                <button key={t} type="button" className="chip chip-sm" aria-pressed={on} onClick={() => change({ took: on ? r.took.filter((y) => y !== t) : [...r.took, t] })}>
                  {t}
                </button>
              )
            })}
          </div>
        )}
        {r.notThis && !editing && <p className="ref-not small muted">Não é: {r.notThis}</p>}
        {!readOnly && (
          <div className="ref-open-actions">
            {editing ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing(false)}>
                Pronto
              </button>
            ) : (
              <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>
                <Pencil size={14} aria-hidden="true" /> Editar
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm ref-remove"
              onClick={() => {
                save((e.refs ?? []).filter((x) => x.id !== r.id))
                onClose()
              }}
            >
              <Trash2 size={14} aria-hidden="true" /> Tirar
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}

/**
 * O mural do universo: as referências de todas as fichas juntas, por ficha (como um quadro do Milanote do mundo
 * inteiro). O filtro mostra só o que se pegou de cada uma (“voz”, “clima”…). Tocar abre a referência em grande.
 */
export function RefsMural({ onClose }: { onClose: () => void }) {
  const { universe, go } = useWorkspace()
  const [took, setTook] = useState<string | null>(null)
  const [open, setOpen] = useState<{ entityId: string; id: string } | null>(null)
  const withRefs = universe.entities.filter((x) => x.refs?.length)
  const used = TOOK.filter((t) => withRefs.some((x) => x.refs!.some((r) => r.took.includes(t))))
  const groups = withRefs.map((x) => ({ e: x, refs: x.refs!.filter((r) => !took || r.took.includes(took)) })).filter((g) => g.refs.length)
  const total = withRefs.reduce((n, x) => n + x.refs!.length, 0)
  const openEntity = open ? universe.entities.find((x) => x.id === open.entityId) : undefined
  return (
    <>
      <Modal size="lg" className="refs-mural" title="Mural do universo" about="As referências de todas as fichas num lugar só: imagens, músicas, vídeos, trechos e outras obras. Só você vê." onClose={onClose}>
        <p className="refs-mural-count small muted">
          <Lock size={12} aria-hidden="true" /> Só você vê · {total === 1 ? '1 referência' : `${total} referências`} em {withRefs.length === 1 ? '1 ficha' : `${withRefs.length} fichas`}
        </p>
        {used.length > 0 && (
          <div className="refs-mural-filter" role="group" aria-label="Mostrar só o que peguei">
            <button type="button" className="chip chip-sm" aria-pressed={!took} onClick={() => setTook(null)}>
              Tudo
            </button>
            {used.map((t) => (
              <button key={t} type="button" className="chip chip-sm" aria-pressed={took === t} onClick={() => setTook(took === t ? null : t)}>
                {t}
              </button>
            ))}
          </div>
        )}
        {groups.map(({ e, refs }) => (
          <section key={e.id} className="refs-mural-group" aria-label={`Referências de ${e.name || 'uma ficha sem nome'}`}>
            <h3 className="refs-mural-head">
              <span>{e.name || 'Sem nome'}</span>
              <button
                type="button"
                className="link-btn small"
                onClick={() => {
                  onClose()
                  go('fichas', e.id)
                }}
              >
                Abrir a ficha
              </button>
            </h3>
            <ul className="refs-wall">
              {refs.map((r) => (
                <RefCard key={r.id} r={r} onOpen={() => setOpen({ entityId: e.id, id: r.id })} />
              ))}
            </ul>
          </section>
        ))}
      </Modal>
      {/* Fora da janela do mural (uma por cima da outra, não uma dentro da outra). */}
      {openEntity && open && <RefDialog entity={openEntity} id={open.id} onClose={() => setOpen(null)} />}
    </>
  )
}

/** Editar: o mural, com o que se pegou de cada referência e o que ela não é. */
export function ReferencesEditor({ entity: e }: { entity: Entity }) {
  const { update, toast, readOnly } = useWorkspace()
  const refs = e.refs ?? []
  const save = (next: Reference[]) => update((u) => patch(u, 'entities', e.id, { refs: next.length ? next : undefined }))
  const change = (id: string, changes: Partial<Reference>) => save(refs.map((r) => (r.id === id ? { ...r, ...changes } : r)))
  const add = (kind: Reference['kind'], image: string | null = null) => save([...refs, { id: newId(), kind, title: '', image, url: '', text: '', took: [], notThis: '' }])
  const picker = useImagePicker('cena', (ref) => add('imagem', ref), (m) => toast(m, { tone: 'erro' }))

  return (
    <div className="refs-edit">
      <p className="muted small">
        <Lock size={12} aria-hidden="true" /> Só você vê. O que inspirou {e.name || 'esta ficha'}: imagens, links, trechos, personagens de outras obras. Diga o que pegou de cada uma (e o que ela não é).
      </p>
      {refs.map((r) => (
        <fieldset key={r.id} className={`ref-card is-${r.kind}`} disabled={readOnly}>
          <legend className="small">{KIND_LABEL[r.kind]}</legend>
          {r.kind === 'imagem' && (
            <>
              {r.image && <Picture value={r.image} alt={r.title || 'Referência'} className="ref-image" />}
              <ImageButtons value={r.image} use="cena" onChange={(ref) => change(r.id, { image: ref })} onError={(m) => toast(m, { tone: 'erro' })} chooseLabel="Trocar a imagem" />
            </>
          )}
          <input className="input input-sm" aria-label="Título da referência" placeholder={r.kind === 'obra' ? 'Quem ou o quê (ex.: Arya Stark)' : 'Título (opcional)'} value={r.title} onChange={(ev) => change(r.id, { title: ev.target.value })} />
          {r.kind === 'link' && <input className="input input-sm" type="url" aria-label="Endereço" placeholder="https://… (imagem, YouTube ou Spotify viram figura)" value={r.url} onChange={(ev) => change(r.id, { url: ev.target.value })} />}
          {r.kind === 'link' && <RefFigure r={r} className="ref-image" />}
          {(r.kind === 'trecho' || r.kind === 'obra') && (
            <textarea
              className="input textarea"
              rows={2}
              aria-label={r.kind === 'trecho' ? 'O trecho' : 'O que lembra'}
              placeholder={r.kind === 'trecho' ? 'Cole a frase ou o trecho' : 'O que dela está aqui'}
              value={r.text}
              onChange={(ev) => change(r.id, { text: ev.target.value })}
            />
          )}
          <div className="ref-took-edit" role="group" aria-label="O que peguei daqui">
            {TOOK.map((t) => (
              <button
                key={t}
                type="button"
                className="chip chip-sm"
                aria-pressed={r.took.includes(t)}
                onClick={() => change(r.id, { took: r.took.includes(t) ? r.took.filter((x) => x !== t) : [...r.took, t] })}
              >
                {t}
              </button>
            ))}
          </div>
          <input className="input input-sm" aria-label="O que não é" placeholder="O que não é (para não copiar demais)" value={r.notThis} onChange={(ev) => change(r.id, { notThis: ev.target.value })} />
          <button type="button" className="btn btn-ghost btn-sm ref-remove" onClick={() => save(refs.filter((x) => x.id !== r.id))}>
            <Trash2 size={14} aria-hidden="true" /> Tirar
          </button>
        </fieldset>
      ))}
      {!readOnly && (
        <div className="refs-add" role="group" aria-label="Nova referência">
          {picker.field}
          <button type="button" className="btn btn-sm" disabled={picker.busy} onClick={picker.open}>
            <ImageIcon size={14} aria-hidden="true" /> Imagem
          </button>
          <button type="button" className="btn btn-sm" onClick={() => add('link')}>
            <Link2 size={14} aria-hidden="true" /> Link
          </button>
          <button type="button" className="btn btn-sm" onClick={() => add('trecho')}>
            <Quote size={14} aria-hidden="true" /> Trecho
          </button>
          <button type="button" className="btn btn-sm" onClick={() => add('obra')}>
            <BookMarked size={14} aria-hidden="true" /> Outra obra
          </button>
        </div>
      )}
    </div>
  )
}

const KIND_ICON = { imagem: ImageIcon, link: Link2, trecho: Quote, obra: BookMarked } as const

/** O que alguém colou vira uma referência: endereço é link, frase longa é trecho, o resto é outra obra ("Arya Stark"). */
export function guessRef(text: string): Pick<Reference, 'kind' | 'title' | 'url' | 'text'> | null {
  const t = text.trim()
  if (!t) return null
  if (/^https?:\/\/\S+$/i.test(t)) return { kind: 'link', title: '', url: t, text: '' }
  if (t.length > 40 || /^["“«]/.test(t)) return { kind: 'trecho', title: '', url: '', text: t.replace(/^["“«]|["”»]$/g, '') }
  return { kind: 'obra', title: t, url: '', text: '' }
}

/** Acrescentar referências a uma ficha: um texto colado, imagens escolhidas, coladas ou soltas em cima. */
function useRefAdder(e: Entity) {
  const { update, toast, readOnly } = useWorkspace()
  // Lê a ficha como está agora: várias imagens soltas de uma vez entram todas (não só a última).
  const append = (ref: Omit<Reference, 'id' | 'took' | 'notThis'>) =>
    update((u) => {
      const now = u.entities.find((x) => x.id === e.id)?.refs ?? []
      return patch(u, 'entities', e.id, { refs: [...now, { ...ref, id: newId(), took: [], notThis: '' }] })
    })
  const picker = useImagePicker('cena', (image) => append({ kind: 'imagem', title: '', image, url: '', text: '' }), (m) => toast(m, { tone: 'erro' }))
  const addText = (text: string) => {
    const g = guessRef(text)
    if (g) append({ ...g, image: null })
    return !!g
  }
  const images = (files: Iterable<File>) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'))
    for (const f of list) void picker.take(f)
    return list.length > 0
  }
  const onDrop = (ev: DragEvent) => {
    if (readOnly) return
    ev.preventDefault()
    images(Array.from(ev.dataTransfer.files))
  }
  return { picker, addText, images, onDrop, readOnly }
}

/** O campo de colar uma referência (link, frase, nome de outra obra ou imagem), com "Imagem" e "Guardar". */
function RefQuickAdd({ adder }: { adder: ReturnType<typeof useRefAdder> }) {
  const [text, setText] = useState('')
  if (adder.readOnly) return null
  const add = () => {
    if (adder.addText(text)) setText('')
  }
  const onPaste = (ev: ClipboardEvent) => {
    if (adder.images(Array.from(ev.clipboardData.files))) ev.preventDefault()
  }
  return (
    <div className="refs-quick" role="group" aria-label="Nova referência">
      {adder.picker.field}
      <input
        className="input input-sm"
        aria-label="Colar uma referência"
        placeholder="Cole um link, uma frase, um nome de outra obra… ou uma imagem"
        value={text}
        autoFocus
        onChange={(ev) => setText(ev.target.value)}
        onPaste={onPaste}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault()
            add()
          }
        }}
      />
      <div className="refs-quick-actions">
        <button type="button" className="btn btn-sm" disabled={adder.picker.busy} onClick={adder.picker.open}>
          <ImageIcon size={14} aria-hidden="true" /> Imagem
        </button>
        <button type="button" className="btn btn-primary btn-sm" disabled={!text.trim()} onClick={add}>
          Guardar
        </button>
      </div>
    </div>
  )
}

/** Uma referência em miniatura na faixa do alto. */
function RefTile({ r, onOpen }: { r: Reference; onOpen: () => void }) {
  const look = useLinkLook(r)
  const Icon = KIND_ICON[r.kind]
  return (
    <button type="button" className={`ref-tile is-${r.kind}${hasFigure(r, look) ? ' is-figure' : ''}`} onClick={onOpen} aria-label={`Abrir referência: ${refLabel(r, look)}`}>
      <RefFigure
        r={r}
        className="ref-tile-img"
        fallback={
          <span className="ref-tile-fallback">
            <Icon size={14} aria-hidden="true" />
            <span className="ref-tile-text">{r.title || r.text || look.title || (r.url ? siteOf(r.url) : '') || KIND_LABEL[r.kind]}</span>
          </span>
        }
      />
    </button>
  )
}

/**
 * A faixa de referências no alto da ficha (só o autor, só na aba Visão): as imagens e o resto em miniatura, e um
 * "+" que aceita colar um link, um trecho, um nome de outra obra ou uma imagem (colada ou solta). Tocar abre em grande.
 */
export function RefsStrip({ entity: e }: { entity: Entity }) {
  const refs = e.refs ?? []
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const adder = useRefAdder(e)
  if (adder.readOnly && !refs.length) return null

  return (
    <section className={`refs-strip${refs.length ? '' : ' is-empty'}`} aria-label="Referências desta ficha" onDragOver={(ev) => ev.preventDefault()} onDrop={adder.onDrop}>
      <p className="refs-strip-head small">
        <strong>Referências</strong>
        <span className="muted">
          <Lock size={11} aria-hidden="true" /> só você vê
        </span>
        {!refs.length && <span className="muted refs-strip-hint">O que inspira {e.name || 'esta ficha'}: imagens, links, frases, outras obras.</span>}
      </p>
      <ul className="refs-strip-row">
        {refs.map((r) => (
          <li key={r.id}>
            <RefTile r={r} onOpen={() => setOpenId(r.id)} />
          </li>
        ))}
        {!adder.readOnly && (
          <li>
            <button type="button" className="ref-tile ref-tile-add" aria-expanded={adding} aria-label="Nova referência" onClick={() => setAdding((v) => !v)}>
              <Plus size={20} aria-hidden="true" />
            </button>
          </li>
        )}
      </ul>
      {adding && <RefQuickAdd adder={adder} />}
      {openId && <RefDialog entity={e} id={openId} onClose={() => setOpenId(null)} />}
    </section>
  )
}
