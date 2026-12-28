import { useEffect, useRef } from 'react'
import type { Universe } from '../model/schema'
import { newId } from '../model/universe'
import { codexSnapshot, sameContent, type CodexSnapshot } from './snapshot'
import { withImages } from './useCodexSync'

/*
 * A TV ligada ao computador do mestre: uma segunda janela do mesmo navegador. As duas conversam direto, sem servidor
 * nem internet. O que passa é o mesmo retrato que iria para os jogadores, já sem segredos, e só o que a TV usa dele.
 */
const CHANNEL = 'papirus-tv'

type Said =
  /** Da TV: está aberta, neste grupo, o último retrato que ela tem e a janela do Papirus que ela ouve (ninguém: qualquer uma). */
  | { kind: 'tv'; group: string; at: string | null; to: string | null }
  /** Do Papirus: está aberto e ouvindo. */
  | { kind: 'aqui'; group: string; from: string }
  | { kind: 'retrato'; group: string; from: string; data: CodexSnapshot }

export const canOpenTvWindow = () => typeof BroadcastChannel !== 'undefined'

/** Esta janela do Papirus: com duas abertas no mesmo mundo, a TV ouve só a que a abriu. */
export function tvSender(): string {
  try {
    const id = sessionStorage.getItem('papirus-tv') ?? newId()
    sessionStorage.setItem('papirus-tv', id)
    return id
  } catch {
    return 'papirus'
  }
}

/** Sem as fichas por dentro, os mapas nem os textos: a TV só precisa saber o que é novo. */
function forTv(s: CodexSnapshot): CodexSnapshot {
  return {
    ...s,
    party: s.party.map(({ name, player, image, color, pools, conditions, away }) => ({ name, player, fields: [], attrs: [], ...(image ? { image } : {}), color, pools, conditions, ...(away ? { away } : {}) })),
    sections: s.sections.map((sec) => ({ title: sec.title, entries: sec.entries.map(({ name, depth }) => ({ name, depth, summary: '', description: '' })) })),
    maps: s.maps.map((m) => ({ ...m, image: '', pins: [] })),
    create: undefined,
  }
}

/** Sem notícia da TV por este tempo, ela fechou (uma janela escondida avisa só de minuto em minuto). */
const CLOSED_MS = 180_000

/**
 * No Papirus do mestre: enquanto houver uma TV aberta num grupo, manda o retrato dele a cada mudança. Parado (`on` falso:
 * o mundo foi aberto em outra janela), fica quieto, e a TV passa a ouvir a janela que está em uso.
 */
export function useTvFeed(universe: Universe, on: boolean) {
  const now = useRef(universe)
  /** As TVs abertas, por grupo: quando deram sinal, o último retrato e se há um a caminho. */
  const tvs = useRef(new Map<string, { seen: number; last: CodexSnapshot | null; turn: number; busy: boolean }>())
  const post = useRef<(m: Said) => void>(() => undefined)

  const send = useRef((group: string, always: boolean) => {
    const tv = tvs.current.get(group)
    if (!tv || !now.current.groups.some((g) => g.id === group)) return
    const snap = forTv(codexSnapshot(now.current, group))
    if (!always && tv.last && sameContent(tv.last, snap)) return
    tv.last = snap
    tv.busy = true
    // As imagens demoram um pouco: se outro retrato saiu nesse meio-tempo, este já é velho.
    const mine = ++tv.turn
    void withImages(snap)
      .then((data) => mine === tv.turn && post.current({ kind: 'retrato', group, from: tvSender(), data }))
      .catch(() => undefined)
      .finally(() => {
        if (mine === tv.turn) tv.busy = false
      })
  })

  useEffect(() => {
    if (!on || !canOpenTvWindow()) return
    const c = new BroadcastChannel(CHANNEL)
    const me = tvSender()
    post.current = (m) => c.postMessage(m)
    c.onmessage = (e: MessageEvent<Said>) => {
      const m = e.data
      if (m.kind !== 'tv' || (m.to && m.to !== me) || !now.current.groups.some((g) => g.id === m.group)) return
      post.current({ kind: 'aqui', group: m.group, from: me })
      const tv = tvs.current.get(m.group) ?? { seen: 0, last: null, turn: 0, busy: false }
      tv.seen = Date.now()
      tvs.current.set(m.group, tv)
      if (!tv.busy && (!tv.last || tv.last.at !== m.at)) send.current(m.group, true)
    }
    return () => {
      post.current = () => undefined
      c.close()
    }
  }, [on])

  useEffect(() => {
    now.current = universe
    if (!tvs.current.size) return
    const t = setTimeout(() => {
      for (const [group, tv] of tvs.current) {
        if (Date.now() - tv.seen > CLOSED_MS) tvs.current.delete(group)
        else send.current(group, false)
      }
    }, 250)
    return () => clearTimeout(t)
  }, [universe])
}

/** De quanto em quanto tempo a TV avisa que está aberta, e quanto espera antes de dizer que o Papirus fechou. */
const HELLO_MS = 4000
const GONE_MS = 14_000

/** Na TV: recebe os retratos do grupo, da janela `from` (se ela fechar, de outra). Devolve como parar. */
export function watchTvFeed(group: string, from: string | null, on: { data: (s: CodexSnapshot) => void; here: (here: boolean) => void }): () => void {
  if (!canOpenTvWindow()) return () => undefined
  const c = new BroadcastChannel(CHANNEL)
  let to = from
  let at: string | null = null
  let heard = Date.now()
  c.onmessage = (e: MessageEvent<Said>) => {
    const m = e.data
    if (m.group !== group || m.kind === 'tv' || (to && m.from !== to)) return
    to = m.from
    heard = Date.now()
    on.here(true)
    if (m.kind === 'retrato') {
      at = m.data.at
      on.data(m.data)
    }
  }
  const hello = () => {
    if (Date.now() - heard > GONE_MS) {
      to = null
      on.here(false)
    }
    c.postMessage({ kind: 'tv', group, at, to } satisfies Said)
  }
  hello()
  const t = setInterval(hello, HELLO_MS)
  return () => {
    clearInterval(t)
    c.close()
  }
}
