import { ArrowLeft, ArrowRight, Play, RotateCcw, Square, Volume2 } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Entity } from '../model/schema'
import { tempoDeLer, type Trecho } from '../logic/novela'
import { Picture } from '../images/Picture'
import { coverLook } from '../ui/coverLook'
import { recall } from '../state/prefs'
import { canSpeak, keepAwake, ptVoice, type Sentinel } from './useReadAloud'

/**
 * Ler a cena como novela visual (plano 09, fase 1): o fundo é o lugar da cena, o texto vem numa caixa
 * embaixo, um trecho por toque, e quem fala aparece com o rosto e o nome. Sem imagem, o rosto é a
 * inicial numa cor tirada do nome, e o fundo, um degradê com o nome do lugar.
 */
export function NovelaStage({
  trechos,
  pessoas,
  lugar,
  inicio,
  inteiro,
  onPosicao,
  fim,
  autor,
  sozinho = 'nao',
  onSozinho,
  onFimSozinho,
}: {
  trechos: Trecho[]
  /** Quem pode ter rosto (já filtrado: conhecido do leitor e sem segredo). */
  pessoas: Map<string, Entity>
  lugar: Entity | null
  /** O trecho onde começar. */
  inicio: number
  /** O trecho aparece inteiro de uma vez (sem letra por letra). */
  inteiro: boolean
  onPosicao: (par: number) => void
  /** O cartão do fim da cena (próxima cena, novidades do caderno). */
  fim: ReactNode
  /** Só para o autor (prévia no próprio Papirus): corrigir quem fala e completar apelidos. */
  autor?: Autor
  /** Avançar sozinho: pelo tempo de leitura (`auto`) ou quando a voz acaba o trecho (`ouvir`). Um toque para. */
  sozinho?: Sozinho
  onSozinho?: (s: Sozinho) => void
  /** No fim da cena, avançando sozinho: vai para a próxima (sem ela, para). */
  onFimSozinho?: () => void
}) {
  const [i, setI] = useState(() => Math.min(Math.max(0, inicio), trechos.length))
  const atual = trechos[i] as Trecho | undefined
  // Com a voz, o trecho aparece inteiro (ouvir e ver letra por letra ao mesmo tempo atrapalha).
  const quieto = inteiro || sozinho === 'ouvir' || matchMedia('(prefers-reduced-motion: reduce)').matches
  const texto = atual && 'text' in atual ? atual.text : ''
  // O contador vale só para o trecho em que nasceu: trecho novo começa do zero, sem piscar o texto do anterior.
  const [conta, setConta] = useState({ de: -1, n: 0 })
  const setLetras = (n: number) => setConta({ de: i, n })
  const letras = quieto ? texto.length : conta.de === i ? conta.n : 0
  const digitando = letras < texto.length

  // Letra por letra, rápido; um toque completa o trecho (e para o relógio, para ele não voltar a contar).
  const relogio = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  useEffect(() => {
    if (quieto) return
    let n = 0
    relogio.current = setInterval(() => {
      n += 2
      setConta({ de: i, n })
      if (n >= texto.length) clearInterval(relogio.current)
    }, 16)
    return () => clearInterval(relogio.current)
  }, [i, texto, quieto])

  const onPosicaoRef = useRef(onPosicao)
  useLayoutEffect(() => {
    onPosicaoRef.current = onPosicao
  })
  useEffect(() => {
    if (atual) onPosicaoRef.current(atual.par)
  }, [atual])

  const proximo = () => {
    if (digitando) {
      clearInterval(relogio.current)
      return setLetras(texto.length)
    }
    if (i < trechos.length) setI(i + 1)
  }
  // Avançando sozinho, qualquer toque (ou tecla) só para: é o "um toque para parar" de quem lê (WCAG 2.2.2).
  const avancar = () => {
    if (sozinho !== 'nao') return onSozinho?.('nao')
    proximo()
  }

  // Automático: espera o tempo de ler o trecho (mais longo, mais tempo) e avança.
  const acabouAqui = i >= trechos.length
  const fimRef = useRef(onFimSozinho)
  const pararRef = useRef(onSozinho)
  useLayoutEffect(() => {
    fimRef.current = onFimSozinho
    pararRef.current = onSozinho
  })
  useEffect(() => {
    if (sozinho === 'nao' || digitando) return
    if (acabouAqui) {
      const t = setTimeout(() => (fimRef.current ? fimRef.current() : onSozinho?.('nao')), 1500)
      return () => clearTimeout(t)
    }
    if (sozinho !== 'auto' && atual && 'text' in atual && atual.text.trim()) return
    const t = setTimeout(() => setI((n) => n + 1), sozinho === 'auto' ? tempoDeLer(texto) : 900)
    return () => clearTimeout(t)
  }, [sozinho, digitando, acabouAqui, atual, texto, onSozinho])

  // Ouvir: a voz lê o trecho e, quando acaba, vem o próximo.
  useEffect(() => {
    if (sozinho !== 'ouvir' || acabouAqui || !texto.trim() || !canSpeak()) return
    let vivo = true
    const u = new SpeechSynthesisUtterance(texto)
    u.lang = 'pt-BR'
    const v = ptVoice()
    if (v) u.voice = v
    u.rate = Number(recall('voz-velocidade')) || 1
    u.onend = () => {
      if (vivo) setI((n) => n + 1)
    }
    // A voz falhou (sem voz, ou o celular bloqueou o som): para, em vez de ficar "lendo" calada.
    u.onerror = (e) => {
      if (vivo && e.error !== 'interrupted' && e.error !== 'canceled') pararRef.current?.('nao')
    }
    speechSynthesis.speak(u)
    return () => {
      // Cancelar a voz dispara o "acabou" em alguns navegadores: o `vivo` impede de pular um trecho.
      vivo = false
      speechSynthesis.cancel()
    }
  }, [sozinho, i, texto, acabouAqui])

  // Tela acesa enquanto a voz lê (sem isso, o celular apaga e a voz para).
  useEffect(() => {
    if (sozinho !== 'ouvir') return
    let s: Sentinel | null = null
    let solto = false
    void keepAwake().then((x) => {
      if (solto) void x?.release().catch(() => undefined)
      else s = x
    })
    return () => {
      solto = true
      void s?.release().catch(() => undefined)
    }
  }, [sozinho])
  const voltar = () => i > 0 && setI(i - 1)

  // Ao abrir, o foco vem para a novela: assim o Espaço avança (e não aperta de novo o botão "Novela").
  const raiz = useRef<HTMLDivElement>(null)
  useEffect(() => raiz.current?.focus({ preventScroll: true }), [])

  // No teclado: Espaço, Enter e → avançam; ← volta. Botões e campos cuidam das próprias teclas.
  const teclas = useRef({ avancar, voltar })
  useLayoutEffect(() => {
    teclas.current = { avancar, voltar }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"], [role="dialog"] .leitor-aids, .leitor-caderno')) return
      if ((e.key === ' ' || e.key === 'Enter') && t.closest('button, a')) return
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        teclas.current.avancar()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        teclas.current.voltar()
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  // Quem está no palco: as duas últimas vozes da cena até aqui (uma pausa ⁂ esvazia o palco).
  const palco = useMemo(() => {
    let lados: (string | undefined)[] = [undefined, undefined]
    let ultimo: string | undefined
    for (let k = 0; k <= Math.min(i, trechos.length - 1); k++) {
      const t = trechos[k]
      if (t.tipo === 'pausa') {
        lados = [undefined, undefined]
        ultimo = undefined
        continue
      }
      if (t.tipo !== 'fala') continue
      const quem = [t.speakerId, ...(t.speakerId ? [] : (t.dupla ?? []))].filter((x): x is string => !!x && pessoas.has(x))
      for (const q of quem) {
        if (lados.includes(q)) continue
        // Entra no lado vazio; senão, no lugar de quem não falou por último.
        const vazio = lados.findIndex((x) => !x)
        const lado = vazio >= 0 ? vazio : lados[0] === ultimo ? 1 : 0
        lados = lados.map((x, j) => (j === lado ? q : x))
      }
      if (t.speakerId && pessoas.has(t.speakerId)) ultimo = t.speakerId
    }
    return lados
  }, [i, trechos, pessoas])

  const fala = atual?.tipo === 'fala' && atual.speakerId && pessoas.has(atual.speakerId) ? atual.speakerId : undefined
  const quem = fala ? pessoas.get(fala) : undefined
  const imagem = atual?.tipo === 'imagem' ? atual : null
  const acabou = i >= trechos.length
  const tom = coverLook(lugar?.name ?? 'Papirus').tone

  return (
    <div className="novela" ref={raiz} tabIndex={-1} aria-label="Novela visual" role="region" style={{ '--novela-tom': tom } as React.CSSProperties}>
      <div className="novela-palco" onClick={acabou ? undefined : avancar} aria-hidden="true">
        {lugar?.image && <Picture value={lugar.image} className="novela-fundo" />}
        {imagem && <Picture value={imagem.src} alt={imagem.alt} className="novela-figura" />}
        {lugar && !imagem && <span className="novela-lugar">{lugar.name}</span>}
        {!imagem && !acabou && (
          <div className="novela-rostos">
            {palco.map((id, lado) => {
              const p = id ? pessoas.get(id) : undefined
              return p ? <Rosto key={`${lado}-${p.id}`} pessoa={p} aceso={p.id === fala} lado={lado} /> : <span key={lado} />
            })}
          </div>
        )}
      </div>

      {acabou ? (
        <div className="novela-fim">
          {fim}
          <button type="button" className="link-btn small" onClick={() => setI(0)}>
            <RotateCcw size={13} aria-hidden="true" /> Ler a cena de novo
          </button>
        </div>
      ) : (
        <div className={`novela-caixa${atual?.tipo === 'fala' ? ' is-fala' : ''}${atual?.tipo === 'fala' && atual.pensa ? ' is-pensa' : ''}${atual?.tipo === 'narra' && atual.titulo ? ' is-titulo' : ''}`} onClick={avancar}>
          {quem && <span className={`novela-nome${palco[1] === quem.id ? ' is-direita' : ''}`}>{quem.name}</span>}
          {/* O leitor de tela recebe o trecho inteiro, uma vez; a letra por letra é só para os olhos. */}
          <p className="sr-only" aria-live="polite">
            {quem ? `${quem.name}: ` : ''}
            {imagem ? `Imagem${imagem.alt ? `: ${imagem.alt}` : ''}` : atual?.tipo === 'pausa' ? 'Pausa.' : texto}
          </p>
          <p className="novela-texto" aria-hidden="true">
            {atual?.tipo === 'pausa' ? <span className="novela-pausa">⁂</span> : imagem ? <span className="muted">{imagem.alt || 'Imagem'}</span> : texto.slice(0, letras)}
          </p>
          {!digitando && <span className="novela-seta" aria-hidden="true">▼</span>}
        </div>
      )}

      {autor && atual?.tipo === 'fala' && <QuemFala key={i} trecho={atual} pessoas={pessoas} autor={autor} />}

      {onSozinho && (
        <div className="novela-sozinho">
          {sozinho === 'nao' ? (
            <>
              <button type="button" className="btn btn-ghost btn-sm" disabled={acabou} onClick={() => onSozinho('auto')} title="Avança sozinho, no tempo de ler cada trecho. Um toque para.">
                <Play size={14} aria-hidden="true" /> Automático
              </button>
              {canSpeak() && (
                <button type="button" className="btn btn-ghost btn-sm" disabled={acabou} onClick={() => onSozinho('ouvir')} title="A voz lê cada trecho e avança. Um toque para.">
                  <Volume2 size={14} aria-hidden="true" /> Ouvir
                </button>
              )}
            </>
          ) : (
            <>
              <span className="small muted" role="status">
                {sozinho === 'ouvir' ? 'Lendo em voz alta.' : 'Avançando sozinho.'} Um toque para.
              </span>
              <button type="button" className="btn btn-sm" onClick={() => onSozinho('nao')}>
                <Square size={13} aria-hidden="true" /> Parar
              </button>
            </>
          )}
        </div>
      )}

      <div className="novela-botoes">
        <button type="button" className="btn btn-ghost btn-sm" disabled={i === 0} onClick={voltar}>
          <ArrowLeft size={15} aria-hidden="true" /> Voltar
        </button>
        <span className="muted small tabular" aria-label={`Trecho ${Math.min(i + 1, trechos.length)} de ${trechos.length}`}>
          {Math.min(i + 1, trechos.length)} / {trechos.length}
        </span>
        <button type="button" className="btn btn-sm" disabled={acabou} onClick={avancar}>
          Avançar <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function Rosto({ pessoa, aceso, lado }: { pessoa: Entity; aceso: boolean; lado: number }) {
  return (
    <span className={`novela-rosto${aceso ? ' is-aceso' : ''}${lado ? ' is-direita' : ''}`} style={{ '--rosto-tom': coverLook(pessoa.name).tone } as React.CSSProperties}>
      {pessoa.image ? <Picture value={pessoa.image} className="novela-rosto-img" /> : <span className="novela-inicial">{pessoa.name.trim().charAt(0).toUpperCase()}</span>}
    </span>
  )
}

export interface Autor {
  /** Quem pode falar, os da cena primeiro. */
  nestaCena: Entity[]
  outras: Entity[]
  /** `null` devolve ao palpite do Papirus; `ninguem` deixa sem rosto. */
  onFala: (par: number, fala: string | null) => void
  onApelido: (entityId: string, apelido: string) => void
}

/** O "Quem fala?" do autor: a correção fica no próprio parágrafo do texto. */
function QuemFala({ trecho, pessoas, autor }: { trecho: Extract<Trecho, { tipo: 'fala' }>; pessoas: Map<string, Entity>; autor: Autor }) {
  const [semApelido, setSemApelido] = useState(false)
  const valor = trecho.marca ?? ''
  const marcado = trecho.marca && trecho.marca !== 'ninguem' ? pessoas.get(trecho.marca) : undefined
  const apelido = trecho.sujeito
  const jaTem = (e: Entity) => [e.name, ...e.aliases].some((n) => n.toLocaleLowerCase('pt-BR') === apelido?.toLocaleLowerCase('pt-BR'))
  const sugerir = marcado && apelido && !jaTem(marcado) && !semApelido
  const palpite = trecho.speakerId && !trecho.marca ? pessoas.get(trecho.speakerId)?.name : undefined
  return (
    <div className="novela-quem">
      <label className="novela-quem-campo small">
        <span>Quem fala?</span>
        <select className="input input-sm" value={valor} onChange={(e) => autor.onFala(trecho.par, e.target.value || null)}>
          <option value="">{palpite ? `Palpite do Papirus (${palpite})` : 'Palpite do Papirus (sem rosto)'}</option>
          <option value="ninguem">Ninguém (sem rosto)</option>
          {autor.nestaCena.length > 0 && (
            <optgroup label="Nesta cena">
              {autor.nestaCena.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </optgroup>
          )}
          {autor.outras.length > 0 && (
            <optgroup label="Outras pessoas">
              {autor.outras.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      {sugerir && (
        <p className="novela-apelido small" role="status">
          Pôr “{apelido}” nos apelidos de {marcado.name}? Assim o Papirus acha sozinho as outras falas.
          <span className="novela-apelido-botoes">
            <button type="button" className="btn btn-sm" onClick={() => autor.onApelido(marcado.id, apelido)}>
              Pôr
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSemApelido(true)}>
              Agora não
            </button>
          </span>
        </p>
      )}
    </div>
  )
}

export type Sozinho = 'nao' | 'auto' | 'ouvir'
