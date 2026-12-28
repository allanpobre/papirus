import { Minus, Plus } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { Picture } from '../images/Picture'
import { shortName, THING_LABEL, type Floor, type Spot, type Thing, type ThingKind } from '../rpg/grid'

/** Uma peça no tabuleiro: o rosto (ou a inicial) de quem luta. */
export interface TabPiece {
  id: string
  name: string
  x: number
  y: number
  size: number
  hero: boolean
  down?: boolean
  color?: string
  image?: string | null
  /** É a vez dela. */
  now?: boolean
  /** É o alvo escolhido. */
  aim?: boolean
  /** O golpe de quem age alcança. */
  near?: boolean
  /** Os jogadores não veem esta peça. */
  hidden?: boolean
}

const DESENHO: Record<ThingKind, ReactNode> = {
  arvore: (
    <>
      <ellipse cx="28" cy="30" rx="20" ry="18" fill="#0005" />
      <circle cx="25" cy="25" r="20" fill="#2f5540" />
      <circle cx="20" cy="20" r="13" fill="#44704f" />
      <circle cx="16" cy="16" r="5" fill="#6a9463" />
    </>
  ),
  pedra: (
    <>
      <ellipse cx="27" cy="33" rx="20" ry="13" fill="#0005" />
      <path d="M6 30 14 13l14-5 14 10 3 15-12 8H14z" fill="#7d818c" />
      <path d="M14 13l14-5 14 10-15 5z" fill="#a7abb5" />
    </>
  ),
  parede: (
    <>
      <path d="M0 0h50v50H0z" fill="#574f4a" />
      <path d="M0 0h50v44H0z" fill="#8b8078" />
      <path d="M0 15h50M0 30h50M17 0v15M34 15v15M12 30v14M40 0v15M40 30v14" stroke="#574f4a" strokeWidth="2.5" />
    </>
  ),
  porta: (
    <>
      <path d="M0 14h50v22H0z" fill="#3b2716" />
      <path d="M3 17h44v16H3z" fill="#9a6a3a" />
      <path d="M18 17v16M33 17v16" stroke="#6d4824" strokeWidth="2" />
      <circle cx="41" cy="25" r="2.5" fill="#f2c14e" />
    </>
  ),
  agua: (
    <>
      <path d="M0 0h50v50H0z" fill="#2f6f9e" opacity=".82" />
      <path d="M5 16q6-5 12 0t12 0 12 0M9 33q6-5 12 0t12 0 12 0" fill="none" stroke="#a9d8ef" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  fogo: (
    <>
      <circle cx="25" cy="29" r="20" fill="#ff8a2c55" />
      <path d="M25 5c2 9 13 14 13 26a13 13 0 0 1-26 0c0-7 5-9 6-15 4 3 6 6 5 10 4-5 4-13 2-21z" fill="#e4572b" />
      <path d="M25 23c1 5 6 7 6 12a6 6 0 0 1-12 0c0-5 5-6 6-12z" fill="#ffd25e" />
    </>
  ),
}

/** O desenho de um obstáculo (no tabuleiro e na paleta de quem monta). */
export const Obstaculo = ({ kind }: { kind: ThingKind }) => (
  <svg viewBox="0 0 50 50" aria-hidden="true">
    {DESENHO[kind]}
  </svg>
)

/** Os quadrados escondidos em faixas, para não desenhar um por um. */
function stripes(dark: Spot[] | undefined): (Spot & { n: number })[] {
  if (!dark?.length) return []
  const out: (Spot & { n: number })[] = []
  for (const d of [...dark].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const last = out.at(-1)
    if (last && last.y === d.y && last.x + last.n === d.x) last.n++
    else out.push({ ...d, n: 1 })
  }
  return out
}

const MAX_CELL = 76
const MIN_CELL = 16
/** Abaixo disto o dedo erra o quadrado: o tabuleiro passa a rolar em vez de encolher. */
const COMFY = 34
/** Quadrado que ainda dá vontade de aproximar, quando é a altura que aperta. */
const SMALL = 50

/**
 * O tabuleiro da luta, igual no aparelho do mestre e no do jogador. Cabe na largura da tela; o grande rola, e dois
 * dedos aproximam. Só o que se pode tocar vira botão: os quadrados acesos e as peças (ou todos, para quem monta).
 */
export function Tabuleiro({
  w,
  h,
  floor,
  image,
  things,
  dark,
  veil = false,
  pieces,
  label,
  reach,
  stepLabel,
  focus,
  onStep,
  onPiece,
  onGround,
  paint,
  carry,
  around,
  whole = false,
}: {
  w: number
  h: number
  floor: Floor
  image?: string | null
  things: Thing[]
  /** Os quadrados que os jogadores não veem. */
  dark?: Spot[]
  /** No celular do jogador, o escuro tapa tudo; para o mestre, é só uma sombra. */
  veil?: boolean
  pieces: TabPiece[]
  label: string
  /** Os quadrados até onde dá para andar, e quanto custa cada um. */
  reach?: Map<number, number>
  stepLabel?: (cost: number) => string
  /** A peça que deve estar à vista. */
  focus?: string | null
  onStep?: (x: number, y: number) => void
  onPiece?: (id: string) => void
  /** Um toque num quadrado comum (para medir a distância). */
  onGround?: (x: number, y: number) => void
  /** Montar: um toque ou o dedo arrastado põe algo em cada quadrado. */
  paint?: (x: number, y: number) => void
  /** Em vez de pintar, arrastar leva: de onde o dedo pegou até onde soltou. */
  carry?: (from: [number, number], to: [number, number]) => void
  /** Na tela larga, quantos pixels de altura ficam para o que está em volta. Sem isso, só a largura conta. */
  around?: number
  /** Na TV: inteiro no espaço que o cerca, do maior tamanho que couber, sem rolar nem aproximar. */
  whole?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [room, setRoom] = useState(Infinity)
  const [zoom, setZoom] = useState<number | null>(null)
  // Com `around`, na tela larga, o tabuleiro também cabe na altura: os botões da vez ficam à vista.
  const fit = whole ? Math.max(1, Math.floor(Math.min(width / w, room / h))) : Math.min(MAX_CELL, Math.floor(width / w), Math.max(COMFY, Math.floor(room / h)))
  const q = whole ? fit : (zoom ?? (fit >= COMFY ? fit : 40))
  const tight = !whole && (fit < COMFY || (fit < SMALL && fit < Math.floor(width / w)))

  useEffect(() => {
    const el = box.current
    if (!el) return
    const place = whole ? el.parentElement?.parentElement : null
    const measure = () => {
      setWidth(el.clientWidth)
      if (place) return setRoom(place.clientHeight)
      setRoom(around && innerWidth > 760 ? innerHeight - around : Infinity)
    }
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(el)
    if (place) seen.observe(place)
    addEventListener('resize', measure)
    return () => {
      seen.disconnect()
      removeEventListener('resize', measure)
    }
  }, [around, whole])

  // Quem age aparece no meio, no tabuleiro que não cabe inteiro.
  const at = pieces.find((p) => p.id === focus)
  const [fx, fy] = [at?.x, at?.y]
  useEffect(() => {
    const el = box.current
    if (!el || fx === undefined || fy === undefined || !width) return
    el.scrollTo({ left: (fx + 0.5) * q - el.clientWidth / 2, top: (fy + 0.5) * q - el.clientHeight / 2 })
    // Ao aproximar com os dedos, a vista fica onde a pessoa pôs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, fx, fy, width > 0])

  // Dois dedos: aproximar e afastar. O navegador só deixa segurar o gesto num ouvinte que não é passivo.
  const live = useRef({ q, fit })
  useEffect(() => {
    live.current = { q, fit }
  })
  const pinching = useRef(false)
  useEffect(() => {
    const el = box.current
    if (!el || whole) return
    let from: { gap: number; q: number; x: number; y: number } | null = null
    const read = (t: TouchList) => {
      const r = el.getBoundingClientRect()
      return { gap: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), x: (t[0].clientX + t[1].clientX) / 2 - r.left, y: (t[0].clientY + t[1].clientY) / 2 - r.top }
    }
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 2) return
      pinching.current = true
      const m = read(e.touches)
      // O ponto do tabuleiro entre os dedos, em quadrados: ele acompanha o gesto.
      from = { gap: m.gap, q: live.current.q, x: (el.scrollLeft + m.x) / live.current.q, y: (el.scrollTop + m.y) / live.current.q }
    }
    const move = (e: TouchEvent) => {
      if (!from || e.touches.length !== 2) return
      e.preventDefault()
      const m = read(e.touches)
      const next = Math.max(Math.min(live.current.fit, MIN_CELL), Math.min(MAX_CELL, (from.q * m.gap) / Math.max(1, from.gap)))
      setZoom(next)
      const { x, y } = from
      requestAnimationFrame(() => el.scrollTo({ left: x * next - m.x, top: y * next - m.y }))
    }
    const end = (e: TouchEvent) => {
      if (e.touches.length < 2) from = null
      if (!e.touches.length) pinching.current = false
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
    }
  }, [whole])

  const cellAt = (e: { clientX: number; clientY: number }): [number, number] | null => {
    const r = inner.current!.getBoundingClientRect()
    const x = Math.floor((e.clientX - r.left) / q)
    const y = Math.floor((e.clientY - r.top) / q)
    return x >= 0 && y >= 0 && x < w && y < h ? [x, y] : null
  }

  // Pintar com o dedo. O primeiro quadrado espera o dedo andar ou soltar: pode ser o começo de um gesto de dois dedos.
  const stroke = useRef<{ first: [number, number]; at: [number, number]; last: string; waiting: [number, number] | null } | null>(null)
  const brush = paint && {
    onPointerDown: (e: PointerEvent) => {
      const c = cellAt(e)
      if (!c || !e.isPrimary || e.button > 0) return
      stroke.current = { first: c, at: c, last: c.join(), waiting: c }
    },
    onPointerMove: (e: PointerEvent) => {
      const s = stroke.current
      if (!s || !e.isPrimary) return
      if (pinching.current) {
        stroke.current = null
        return
      }
      const c = cellAt(e)
      if (!c || c.join() === s.last) return
      if (carry) {
        stroke.current = { ...s, at: c, last: c.join() }
        return
      }
      if (s.waiting) paint(...s.waiting)
      stroke.current = { first: s.first, at: c, last: c.join(), waiting: null }
      paint(...c)
    },
    onPointerUp: () => {
      const s = stroke.current
      stroke.current = null
      if (!s || pinching.current) return
      if (carry && s.at.join() !== s.first.join()) carry(s.first, s.at)
      else if (s.waiting) paint(...s.waiting)
    },
    onPointerCancel: () => {
      stroke.current = null
    },
    onPointerLeave: () => {
      stroke.current = null
    },
  }

  const place = (x: number, y: number, size = 1): CSSProperties => ({ width: size * q, height: size * q, transform: `translate(${x * q}px, ${y * q}px)` })
  const thingAt = (x: number, y: number) => things.find((t) => t.x === x && t.y === y)
  const pieceAt = (x: number, y: number) => pieces.find((p) => x >= p.x && y >= p.y && x < p.x + p.size && y < p.y + p.size)

  return (
    <div className="tabu-moldura">
      <div ref={box} className={`tabu-rola${paint ? ' is-montando' : ''}`}>
        <div
          ref={inner}
          className={`tabu tabu-${floor}`}
          role="group"
          aria-label={label}
          style={{ width: w * q, height: h * q, '--q': `${q}px`, visibility: width ? undefined : 'hidden' } as CSSProperties}
          onClick={(e) => {
            if (paint || !onGround || (e.target as Element).closest('button')) return
            const c = cellAt(e)
            if (c) onGround(...c)
          }}
          {...brush}
        >
          {image && <Picture value={image} className="tabu-img" />}
          <span className="tabu-linhas" aria-hidden="true" />
          {things.map((t) => (
            <span key={`${t.x},${t.y}`} className={`tabu-coisa is-${t.kind}${t.block ? '' : ' is-passa'}`} style={place(t.x, t.y)} aria-hidden="true">
              <Obstaculo kind={t.kind} />
            </span>
          ))}
          {stripes(dark).map((d) => (
            <span key={`e${d.x},${d.y}`} className={`tabu-escuro${veil ? ' is-fechado' : ''}`} style={{ ...place(d.x, d.y), width: d.n * q }} aria-hidden="true" />
          ))}
          {!paint &&
            onStep &&
            [...(reach ?? [])].map(([cell, cost]) => {
              const [x, y] = [cell % w, Math.floor(cell / w)]
              // Por cima de quem caiu dá para passar, mas o toque ali é na peça.
              if (pieces.some((p) => p.id !== focus && x >= p.x && y >= p.y && x < p.x + p.size && y < p.y + p.size)) return null
              return <button key={cell} type="button" className="tabu-pode" style={place(x, y)} aria-label={`Andar para a coluna ${x + 1}, linha ${y + 1}${stepLabel && cost ? `: ${stepLabel(cost)}` : ''}`} onClick={() => onStep(x, y)} />
            })}
          {pieces.map((p) => {
            const cls = `tabu-peca is-${p.hero ? 'heroi' : 'inimigo'}${p.now ? ' is-vez' : ''}${p.aim ? ' is-alvo' : ''}${p.near ? ' is-perto' : ''}${p.down ? ' is-caida' : ''}${p.hidden ? ' is-oculta' : ''}`
            const face = (
              <span className="tabu-rosto" style={p.color ? ({ '--peca': p.color } as CSSProperties) : undefined}>
                {p.image ? <Picture value={p.image} /> : shortName(p.name)}
              </span>
            )
            return onPiece && !paint ? (
              <button key={p.id} type="button" className={cls} style={place(p.x, p.y, p.size)} aria-pressed={p.aim ?? false} aria-label={`${p.name}${p.now ? ', na vez' : ''}${p.down ? ', fora da luta' : ''}${p.near ? ', ao alcance' : ''}${p.hidden ? ', escondido dos jogadores' : ''}`} onClick={() => onPiece(p.id)}>
                {face}
              </button>
            ) : (
              <span key={p.id} className={cls} style={place(p.x, p.y, p.size)} role="img" aria-label={p.name}>
                {face}
              </span>
            )
          })}
          {paint &&
            Array.from({ length: w * h }, (_, i) => {
              const [x, y] = [i % w, Math.floor(i / w)]
              const t = thingAt(x, y)
              return (
                <button
                  key={i}
                  type="button"
                  className="tabu-quadro"
                  style={place(x, y)}
                  aria-label={`Coluna ${x + 1}, linha ${y + 1}: ${pieceAt(x, y)?.name ?? (t ? THING_LABEL[t.kind] : 'livre')}${dark?.some((d) => d.x === x && d.y === y) ? ', escondido' : ''}`}
                  // O dedo e o mouse pintam pelo tabuleiro (dá para arrastar); aqui, só o teclado.
                  onClick={(e) => e.detail === 0 && paint(x, y)}
                />
              )
            })}
        </div>
      </div>
      {width > 0 && tight && (
        <div className="tabu-zoom">
          <button type="button" className="btn-icon" aria-label="Afastar" disabled={q <= Math.max(fit, MIN_CELL)} onClick={() => setZoom(Math.max(fit, MIN_CELL, q - 10))}>
            <Minus size={16} />
          </button>
          <button type="button" className="btn-icon" aria-label="Aproximar" disabled={q >= MAX_CELL} onClick={() => setZoom(Math.min(MAX_CELL, q + 10))}>
            <Plus size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
