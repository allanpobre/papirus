import { Eraser, Eye, EyeOff, ImagePlus, Minus, Move, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useImagePicker } from '../../images/useImagePicker'
import { FLOORS, type Session, THINGS, type Universe } from '../../model/schema'
import { byId, patch } from '../../model/universe'
import { benchFor, boardOf, editBoard, editSaved, fieldOf, gridOf, type GridRules, hideAll, hideCell, MAX_SIDE, MIN_SIDE, movePiece, paintThing, resetBoard, resizeBoard, styleKey, stylePiece } from '../../rpg/board'
import { baseName } from '../../rpg/bestiary'
import { BLOCKS, FLOOR_LABEL, THING_LABEL, type ThingKind } from '../../rpg/grid'
import { useWorkspace } from '../../state/workspace'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { Modal } from '../../ui/Modal'
import { Obstaculo, Tabuleiro } from '../../ui/Tabuleiro'
import { useTabPieces } from './BattleBoard'
import { useRpg } from './rpgContext'
import { SavedBoards } from './SavedBoards'

type Aba = 'por' | 'chao' | 'esconder' | 'pecas'
const ABAS: [Aba, string][] = [
  ['por', 'Obstáculos'],
  ['chao', 'Chão'],
  ['esconder', 'Esconder'],
  ['pecas', 'Peças'],
]
/** As cores das peças: escuras o bastante para a letra branca. */
const CORES: [string, string][] = [
  ['#2a2c3a', 'Grafite'],
  ['#8c2f2a', 'Vermelho'],
  ['#9a5414', 'Laranja'],
  ['#4d6b1f', 'Verde'],
  ['#1f6b66', 'Turquesa'],
  ['#2c558f', 'Azul'],
  ['#6a3f92', 'Roxo'],
  ['#93406a', 'Rosa'],
]

function Conta({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="mt-conta" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" className="btn-icon" aria-label={`Menos: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={16} />
      </button>
      <output className="tabular">{value}</output>
      <button type="button" className="btn-icon" aria-label={`Mais: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={16} />
      </button>
    </div>
  )
}

/**
 * Montar o tabuleiro com o dedo: obstáculos, chão, tamanho, o que fica escondido, peças e regras. Tudo vale na hora.
 * Com `savedId`, monta um guardado (sem peças), no preparo.
 */
export function BoardEditor({ session: live, savedId, onClose }: { session: Session; savedId?: string; onClose: () => void }) {
  const { universe: real, update: change, toast } = useWorkspace()
  const bench = useMemo(() => (savedId ? benchFor(real, savedId, live) : null), [real, savedId, live])
  const universe = bench?.universe ?? real
  const session = bench?.session ?? live
  // Montando um guardado, a mudança vai para ele; na luta, para a sessão.
  const update = (fn: (u: Universe) => Universe) => change((u) => (savedId ? editSaved(u, savedId, live, fn) : fn(u)))
  const saved = real.boards.find((b) => b.id === savedId)
  const { group } = useRpg()
  const [aba, setAba] = useState<Aba>('por')
  const [tool, setTool] = useState<ThingKind | 'limpar' | 'mover'>('arvore')
  const [passa, setPassa] = useState<Partial<Record<ThingKind, boolean>>>({})
  const [hiding, setHiding] = useState(true)
  const [held, setHeld] = useState<string | null>(null)
  const abas = saved ? ABAS.filter(([id]) => id !== 'pecas') : ABAS
  const board = boardOf(universe, session)
  const field = fieldOf(universe, session)
  const pieces = useTabPieces(session, universe).map((p) => ({ ...p, aim: aba === 'por' && tool === 'mover' && p.id === held }))
  const grid = gridOf(group)
  const kind = tool === 'limpar' || tool === 'mover' ? null : tool
  const blocks = kind ? (passa[kind] ?? BLOCKS[kind]) : false
  const holding = field.pieces.find((p) => p.id === held)
  const picker = useImagePicker(
    'mapa',
    (image, size) =>
      update((u) => {
        const s = byId(u, 'sessions', session.id)
        if (!s) return u
        // O tabuleiro toma a forma da imagem: nada do mapa fica cortado.
        const { w } = boardOf(u, s)
        const h = Math.max(MIN_SIDE, Math.min(MAX_SIDE, Math.round((w * size.height) / size.width)))
        return editBoard(resizeBoard(u, session.id, w, h), session.id, { image, things: [] })
      }),
    (m) => toast(m, { tone: 'erro' }),
  )
  const rule = (c: Partial<GridRules>) => change((u) => patch(u, 'groups', group.id, { grid: { ...gridOf(byId(u, 'groups', group.id)), ...c } }))

  const touch = (x: number, y: number) => {
    if (aba === 'esconder') return update((u) => hideCell(u, session.id, x, y, hiding))
    if (tool !== 'mover') return update((u) => paintThing(u, session.id, x, y, kind, blocks))
    const p = field.pieces.find((q) => x >= q.x && y >= q.y && x < q.x + q.size && y < q.y + q.size)
    if (p) setHeld(p.id === held ? null : p.id)
    else if (held) {
      update((u) => movePiece(u, session.id, held, x, y))
      setHeld(null)
    }
  }

  // Arrastar uma peça: ela vai de onde o dedo pegou até onde ele soltou.
  const carry = ([x, y]: [number, number], [tx, ty]: [number, number]) => {
    const p = field.pieces.find((q) => x >= q.x && y >= q.y && x < q.x + q.size && y < q.y + q.size)
    if (p) update((u) => movePiece(u, session.id, p.id, tx - (x - p.x), ty - (y - p.y)))
    setHeld(null)
  }
  const cramped = field.pieces.some((p) => p.lost)

  // Cada cara vale para todos iguais: "Goblin 1", "Goblin 2"… aparecem uma vez.
  const kinds = [...new Map(session.initiative.map((e) => [styleKey(e), e])).values()]
  const dica: Record<Aba, string> = {
    por: tool === 'mover' ? (holding ? `Agora toque para onde ${holding.entry.name} vai.` : 'Arraste a peça, ou toque nela e depois no lugar.') : tool === 'limpar' ? 'Toque ou arraste para tirar.' : 'Toque ou arraste o dedo para pôr.',
    chao: saved ? 'O chão, o tamanho e, se quiser, a foto do seu mapa.' : 'O chão, o tamanho, a foto do seu mapa e os tabuleiros guardados.',
    esconder: hiding ? 'Passe o dedo no que os jogadores ainda não podem ver.' : 'Passe o dedo no que eles passaram a ver.',
    pecas: 'A cor, o tamanho e as regras ficam guardados para as próximas lutas deste grupo.',
  }

  const corpo: Record<Aba, () => ReactNode> = {
    por: () => (
      <>
        <div className="mt-paleta" role="radiogroup" aria-label="O que pôr">
          {!saved && (
            <button type="button" role="radio" aria-checked={tool === 'mover'} onClick={() => setTool('mover')}>
              <Move size={24} aria-hidden="true" /> Mover peça
            </button>
          )}
          {THINGS.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={tool === t} onClick={() => setTool(t)}>
              <Obstaculo kind={t} /> {THING_LABEL[t]}
            </button>
          ))}
          <button type="button" role="radio" aria-checked={tool === 'limpar'} onClick={() => setTool('limpar')}>
            <Eraser size={24} aria-hidden="true" /> Tirar
          </button>
        </div>
        {kind && (
          <div className="segmented" role="radiogroup" aria-label={`${THING_LABEL[kind]}: dá para passar?`}>
            <button type="button" role="radio" aria-checked={blocks} onClick={() => setPassa({ ...passa, [kind]: true })}>
              Fecha a passagem
            </button>
            <button type="button" role="radio" aria-checked={!blocks} onClick={() => setPassa({ ...passa, [kind]: false })}>
              Só atrapalha
            </button>
          </div>
        )}
      </>
    ),
    chao: () => (
      <>
        <div className="mt-chaos" role="radiogroup" aria-label="Chão">
          {FLOORS.map((f) => (
            <button key={f} type="button" role="radio" aria-checked={!board.image && board.floor === f} onClick={() => update((u) => editBoard(u, session.id, { floor: f, image: null }))}>
              <span className={`tabu-${f}`} aria-hidden="true" /> {FLOOR_LABEL[f]}
            </button>
          ))}
        </div>
        <div className="mt-imagem">
          {picker.field}
          <button type="button" className="btn btn-sm" disabled={picker.busy} onClick={picker.open}>
            <ImagePlus size={16} aria-hidden="true" /> {board.image ? 'Trocar a imagem' : 'Usar uma imagem ou foto'}
          </button>
          {board.image && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => update((u) => editBoard(u, session.id, { image: null }))}>
              <Trash2 size={15} aria-hidden="true" /> Tirar
            </button>
          )}
        </div>
        {board.image && <p className="muted small">Os jogadores veem esta imagem, menos o que você cobrir em “Esconder”.</p>}
        {board.image && Boolean(board.dark?.length) && <p className="muted small">Mudar o tamanho muda o recorte da imagem: por segurança, tudo volta a ficar escondido.</p>}
        <Conta label="Quadrados de largura" value={board.w} min={MIN_SIDE} max={MAX_SIDE} onChange={(n) => update((u) => resizeBoard(u, session.id, n, board.h))} />
        <Conta label="Quadrados de altura" value={board.h} min={MIN_SIDE} max={MAX_SIDE} onChange={(n) => update((u) => resizeBoard(u, session.id, board.w, n))} />
        {!saved && <SavedBoards session={live} />}
      </>
    ),
    esconder: () => (
      <>
        <div className="segmented" role="radiogroup" aria-label="O que o dedo faz">
          <button type="button" role="radio" aria-checked={hiding} onClick={() => setHiding(true)}>
            <EyeOff size={15} aria-hidden="true" /> Esconder
          </button>
          <button type="button" role="radio" aria-checked={!hiding} onClick={() => setHiding(false)}>
            <Eye size={15} aria-hidden="true" /> Mostrar
          </button>
        </div>
        <div className="mt-imagem">
          <button type="button" className="btn btn-sm" onClick={() => update((u) => hideAll(u, session.id, true))}>
            Esconder tudo
          </button>
          <button type="button" className="btn btn-sm" disabled={!board.dark?.length} onClick={() => update((u) => hideAll(u, session.id, false))}>
            Mostrar tudo
          </button>
        </div>
        <p className="muted small">Quem está no escuro não aparece no celular dos jogadores, nem pelo nome.</p>
      </>
    ),
    pecas: () => (
      <>
        {pecas()}
        <h3 className="section-title">Regras de andar</h3>
        {regras()}
      </>
    ),
  }
  const pecas = () =>
      kinds.length === 0 ? (
        <p className="muted small">Ninguém na luta ainda. Quando alguém entrar, a peça aparece aqui.</p>
      ) : (
        <ul className="mt-pecas">
          {kinds.map((e) => {
            const style = group.pieces?.[styleKey(e)] ?? {}
            const name = e.sheetId ? e.name : baseName(e.name)
            const set = (c: Parameters<typeof stylePiece>[3]) => update((u) => stylePiece(u, session.id, e.id, c))
            return (
              <li key={styleKey(e)}>
                <strong>{name}</strong>
                <div className="mt-cores" role="radiogroup" aria-label={`Cor de ${name}`}>
                  {CORES.map(([cor, nome]) => (
                    <button key={cor} type="button" role="radio" aria-checked={style.color === cor} aria-label={nome} title={nome} style={{ background: cor }} onClick={() => set({ color: style.color === cor ? undefined : cor })} />
                  ))}
                </div>
                <label className="mt-campo">
                  <span>Tamanho</span>
                  <select className="input select input-sm" aria-label={`Tamanho de ${name}`} value={style.size ?? 1} onChange={(ev) => set({ size: Number(ev.target.value) })}>
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} × {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="mt-campo">
                  <span>Anda por vez</span>
                  <select className="input select input-sm" aria-label={`Quantos quadrados ${name} anda`} value={style.move ?? ''} onChange={(ev) => set({ move: Number(ev.target.value) || undefined })}>
                    <option value="">Como todos ({grid.move})</option>
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'quadrado' : 'quadrados'}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
            )
          })}
        </ul>
      )
  const regras = () => (
      <>
        <div className="mt-medida">
          <label className="mt-campo">
            <span>Cada quadrado vale</span>
            <input
              key={grid.step}
              className="input input-sm"
              inputMode="decimal"
              aria-label="Quanto vale cada quadrado"
              defaultValue={String(grid.step).replace('.', ',')}
              onBlur={(e) => {
                const n = Number(e.target.value.replace(',', '.'))
                if (n > 0 && n <= 1000) rule({ step: n })
                else e.target.value = String(grid.step).replace('.', ',')
              }}
            />
          </label>
          <label className="mt-campo">
            <span>Medida</span>
            <input className="input input-sm" aria-label="Medida" maxLength={12} value={grid.unit} onChange={(e) => rule({ unit: e.target.value })} />
          </label>
        </div>
        <Conta label="Quadrados por vez" value={grid.move} min={1} max={20} onChange={(move) => rule({ move })} />
        <label className="mt-liga">
          <input type="checkbox" checked={grid.diagonal} onChange={(e) => rule({ diagonal: e.target.checked })} /> Andar na diagonal conta como um quadrado
        </label>
        <label className="mt-liga">
          <input type="checkbox" checked={grid.free} onChange={(e) => rule({ free: e.target.checked })} /> Sem limite: cada um anda para onde quiser
        </label>
      </>
  )

  return (
    <Modal title={saved ? `Tabuleiro “${saved.name}”` : 'Montar o tabuleiro'} about={saved ? 'Fica guardado: a luta começa com uma cópia dele.' : 'Tudo vale na hora, também no celular dos jogadores.'} className="is-mesa-folha is-montar" size="lg" onClose={onClose}>
      <div data-autofocus tabIndex={-1} className="mt">
        <Tabuleiro w={board.w} h={board.h} floor={board.floor} image={board.image} things={board.things} dark={board.dark} pieces={pieces} label="Tabuleiro para montar" paint={aba === 'por' || aba === 'esconder' ? touch : undefined} carry={aba === 'por' && tool === 'mover' ? carry : undefined} />
        <div className="mt-lado">
          <div className="segmented mt-abas" role="tablist" aria-label="O que montar">
            {abas.map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}>
                {label}
              </button>
            ))}
          </div>
          <p className="muted small">{cramped ? 'Nem todos cabem: aumente o tabuleiro em “Chão”.' : dica[aba]}</p>
          <div className="mt-corpo" role="tabpanel" aria-label={ABAS.find(([id]) => id === aba)![1]}>
            {corpo[aba]()}
          </div>
          {!saved && session.board && (
            <ConfirmButton className="btn btn-ghost btn-sm mt-zerar" question="Voltar ao tabuleiro da cena? O que você montou sai." confirmLabel="Voltar" onConfirm={() => update((u) => resetBoard(u, session.id))}>
              <RotateCcw size={14} /> Voltar ao tabuleiro da cena
            </ConfirmButton>
          )}
        </div>
      </div>
    </Modal>
  )
}
