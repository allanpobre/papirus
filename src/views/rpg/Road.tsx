import { BookOpenText, Plus, Star, Sprout, X } from 'lucide-react'
import { useState } from 'react'
import { useImageSrc } from '../../images/resolve'
import type { AtlasMap, Group, Session } from '../../model/schema'
import { addVoice, dropVoice, roadOf, sessionPlace, starsOf, VOICE_MAX, wishesOf, type RoadPoint, type RoadStep, type Voice } from '../../rpg/road'
import { durationLabel, partyOf, sessionName } from '../../rpg/sessionLife'
import { useWorkspace } from '../../state/workspace'
import { patch } from '../../model/universe'
import { EntityPicker } from '../../ui/EntityPicker'

/*
 * A estrada do grupo (plano 11, desenho "r-estrada"): as sessões como paradas de um caminho. O mapa mostra por onde o
 * grupo passou; cada parada diz quando foi, quanto durou, as pistas achadas e a estrela da noite.
 */

const dayFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })
const day = (iso: string) => {
  // Data pela metade (o campo grava a cada tecla): fica sem data, em vez de derrubar a tela.
  const d = new Date(`${iso}T12:00`)
  return Number.isNaN(d.getTime()) ? '' : dayFmt.format(d).replace('.', '')
}
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function RoadMap({ map, points, last }: { map: AtlasMap; points: RoadPoint[]; /** O número da última sessão jogada (pode não ter ponto no mapa). */ last: number }) {
  const src = useImageSrc(map.image)
  // Duas sessões no mesmo lugar: as bolinhas ficam lado a lado, em vez de uma tampar a outra.
  const seen = new Map<string, number>()
  const stops = points.map((p) => {
    const key = `${p.x},${p.y}`
    const n = seen.get(key) ?? 0
    seen.set(key, n + 1)
    return { ...p, shift: n }
  })
  const said = `Por onde o grupo passou, em “${map.name || 'Mapa'}”: ${points.map((p) => `sessão ${p.number}`).join(', ')}`
  return (
    <div className="road-map" role="img" aria-label={said} style={{ aspectRatio: `${map.width} / ${map.height}`, backgroundImage: src ? `url("${src}")` : undefined }}>
      {points.length > 1 && (
        <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
          {['road-line-under', 'road-line'].map((c) => (
            <polyline key={c} className={c} points={points.map((p) => `${p.x * 1000},${p.y * 1000}`).join(' ')} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      )}
      {stops.map((p) => (
        <span key={p.number} className={`road-stop${p.number === last ? ' is-last' : ''}`} style={{ left: `calc(${p.x * 100}% + ${p.shift * 20}px)`, top: `${p.y * 100}%` }} aria-hidden="true">
          {p.number}
        </span>
      ))}
    </div>
  )
}

/** O que uma parada conta, numa linha: a data, o tempo de jogo, as pistas e a estrela. */
function stepLine(st: RoadStep): string {
  return [
    day(st.session.playedOn),
    st.minutes !== null && durationLabel(st.minutes),
    st.clues > 0 ? plural(st.clues, 'pista achada', 'pistas achadas') : st.revelations > 0 && plural(st.revelations, 'revelação', 'revelações'),
    st.place?.name,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function GroupRoad({ group, sessions, openId, onOpen, onCreate, onRead }: { group: Group; sessions: Session[]; openId: string | null; onOpen: (id: string) => void; onCreate: () => void; onRead: () => void }) {
  const { universe, readOnly } = useWorkspace()
  const road = roadOf(universe, group.id)
  const stepOf = new Map(road.steps.map((st) => [st.session.id, st]))
  const last = road.steps.at(-1)?.session.id
  return (
    <div className="road">
      <header className="road-head">
        <p className="road-eyebrow">A estrada do grupo</p>
        {!readOnly && (
          <button type="button" className="btn btn-sm road-new" onClick={onCreate}>
            <Plus size={15} aria-hidden="true" /> Nova sessão
          </button>
        )}
        <h2 className="road-title">{road.steps.length ? `${plural(road.steps.length, 'sessão', 'sessões')}, 1 caminho` : 'O caminho começa aqui'}</h2>
        <p className="muted small">{road.map ? 'Cada sessão desenha um trecho no mapa da campanha.' : 'Cada sessão jogada vira uma parada. Diga onde o grupo parou, e ela aparece no mapa.'}</p>
      </header>
      {road.steps.length > 0 && (
        <button type="button" className="btn road-read" onClick={onRead}>
          <BookOpenText size={16} aria-hidden="true" /> A história até aqui
        </button>
      )}
      {road.map && <RoadMap map={road.map.map} points={road.map.points} last={road.steps.at(-1)!.number} />}
      <ol className="road-steps" aria-label="Sessões">
        {sessions.map((s) => {
          const st = stepOf.get(s.id)
          return (
            <li key={s.id}>
              <button type="button" className={`road-step is-${s.status}${s.id === last ? ' is-last' : ''}`} aria-current={s.id === openId ? 'true' : undefined} onClick={() => onOpen(s.id)}>
                <span className="road-num" aria-hidden="true">
                  {s.number}
                </span>
                <span className="road-step-text">
                  <span className="sr-only">Sessão {s.number}: </span>
                  <strong>{sessionName(s.number, s.title) ?? `Sessão ${s.number}`}</strong>
                  <span className="road-step-line">{st ? stepLine(st) : s.status === 'em-andamento' ? 'Acontecendo agora' : ['Planejada', day(s.playedOn)].filter(Boolean).join(' · ')}</span>
                  {st?.star && (
                    <span className="road-star">
                      <Star size={13} aria-hidden="true" /> “{st.star.text}”
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {road.wishes.length > 0 && <Wishes wishes={road.wishes} />}
      {road.steps.length > 0 && <p className="road-foot muted small">Faltou sessão? A estrada só espera.</p>}
    </div>
  )
}

/** O que o grupo quer ver na próxima sessão, dito no fim da última. */
export function Wishes({ wishes }: { wishes: Voice[] }) {
  return (
    <section className="road-wishes" aria-label="Desejos para a próxima">
      <h3>
        <Sprout size={14} aria-hidden="true" /> Desejos para a próxima
      </h3>
      <ul>
        {wishes.map((w) => (
          <li key={w.id}>
            {w.text}
            {w.who && <span className="muted"> · {w.who}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Estrelas e desejos, do lado do mestre: o que chegou dos celulares e um campo para anotar o que se disse em voz alta.
 */
export function StarsAndWishes({ session: s }: { session: Session }) {
  const { universe, update, readOnly } = useWorkspace()
  const party = partyOf(universe, s.groupId)
  const shared = !!universe.groups.find((g) => g.id === s.groupId)?.share
  const [who, setWho] = useState('')
  const [star, setStar] = useState('')
  const [wish, setWish] = useState('')
  const all = [...starsOf(s), ...wishesOf(s)]
  if (readOnly && !all.length) return null
  return (
    <section className="session-opening-card stars" aria-labelledby={`estrelas-${s.id}`}>
      <h3 id={`estrelas-${s.id}`} className="session-what-title">
        Estrelas e desejos
      </h3>
      <p className="muted small">
        Cada um diz do que gostou hoje e o que quer ver na próxima. {shared ? 'O celular do grupo já perguntou; o que chegar aparece aqui.' : 'Anote aqui o que o grupo disser.'}
      </p>
      {all.length > 0 && (
        <ul className="stars-list" aria-live="polite">
          {all.map((v) => (
            <li key={v.id} data-kind={v.kind}>
              {v.kind === 'estrela' ? <Star size={15} aria-label="Estrela" /> : <Sprout size={15} aria-label="Desejo" />}
              <span>
                {v.text}
                {v.who && <span className="muted small"> · {v.who}</span>}
              </span>
              {!readOnly && (
                <button type="button" className="btn-icon btn-sm" aria-label={`Tirar “${v.text}”`} onClick={() => update((u) => dropVoice(u, s.id, v.id))}>
                  <X size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!readOnly && (
        <form
          className="stars-form"
          onSubmit={(e) => {
            e.preventDefault()
            update((u) => addVoice(u, s.id, who, star, wish))
            setStar('')
            setWish('')
          }}
        >
          {party.length > 0 && (
            <div className="chips" role="group" aria-label="Quem disse">
              {['', ...party.map((p) => p.name)].map((name) => (
                <button key={name} type="button" className="chip" aria-pressed={who === name} onClick={() => setWho(name)}>
                  {name || 'O grupo'}
                </button>
              ))}
            </div>
          )}
          <label>
            <span>
              <Star size={14} aria-hidden="true" /> Uma estrela
            </span>
            <input className="input" maxLength={VOICE_MAX} value={star} placeholder="Do que gostou hoje" onChange={(e) => setStar(e.target.value)} />
          </label>
          <label>
            <span>
              <Sprout size={14} aria-hidden="true" /> Um desejo
            </span>
            <input className="input" maxLength={VOICE_MAX} value={wish} placeholder="O que quer ver na próxima" onChange={(e) => setWish(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-sm" disabled={!star.trim() && !wish.trim()}>
            <Plus size={14} aria-hidden="true" /> Anotar
          </button>
        </form>
      )}
    </section>
  )
}

/** Onde o grupo parou: o ponto desta sessão na estrada. Sem dizer, vale o último lugar da sessão (e o campo mostra qual). */
export function PlaceStop({ session: s }: { session: Session }) {
  const { universe, update } = useWorkspace()
  const guess = s.placeId ? null : sessionPlace(universe, s)
  return (
    <div className="place-stop">
      <EntityPicker label="Onde o grupo parou?" value={s.placeId ?? null} onChange={(placeId) => update((u) => patch(u, 'sessions', s.id, { placeId }))} kinds={['lugar', 'reino']} placeholder="Buscar lugar…" />
      <p className="muted small">{guess ? `Sem escolher, a estrada usa ${guess.name}.` : 'É a parada desta sessão na estrada do grupo.'}</p>
    </div>
  )
}
