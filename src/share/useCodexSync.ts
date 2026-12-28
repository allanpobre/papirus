import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { Universe } from '../model/schema'
import type { Prefs } from '../state/prefs'
import { BUILD_SERVER, isConfigured, publishCodex, type ServerConfig } from './server'
import { codexSnapshot, sameContent, type CodexSnapshot } from './snapshot'
import { darkenedImage, imageDataUrl, imageThumbDataUrl } from '../images/resolve'

export type SyncState = { state: 'publicando' | 'ok' | 'erro'; at?: string; error?: string }

/** Estado da publicação de cada mesa, para a tela do Codex mostrar. */
const states = new Map<string, SyncState>()
const listeners = new Set<() => void>()
const setState = (groupId: string, s: SyncState) => {
  states.set(groupId, s)
  for (const l of listeners) l()
}

export function useSyncState(groupId: string): SyncState | undefined {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => states.get(groupId),
  )
}

export const serverFrom = (prefs: Prefs): ServerConfig | null => (isConfigured(prefs.server) ? prefs.server : BUILD_SERVER)

/** Um envio por vez em cada mesa: um mais antigo, que demorou, não pode cair por cima do que o mestre acabou de esconder. */
const lines = new Map<string, { asked: number; tail: Promise<unknown> }>()

/** Publica de novo agora (botão "Tentar de novo" e início do compartilhamento). Se já houver um mais novo na fila, este nem sai. */
export function publishNow(server: ServerConfig, groupId: string, share: { id: string; key: string }, snapshot: CodexSnapshot): Promise<boolean> {
  const line = lines.get(share.id) ?? { asked: 0, tail: Promise.resolve() }
  lines.set(share.id, line)
  const mine = ++line.asked
  const sent = line.tail.then(() => (mine === line.asked ? send(server, groupId, share, snapshot) : true))
  line.tail = sent
  return sent
}

/** O retrato com as imagens dentro, já no tamanho de cada lugar: quem joga (e a TV) não abre os arquivos do mestre. */
export async function withImages(snapshot: CodexSnapshot): Promise<CodexSnapshot> {
  // Os jogadores não têm conta: as imagens dos mapas vão dentro do Codex.
  const maps = await Promise.all(snapshot.maps.map(async (m) => ({ ...m, image: (await imageDataUrl(m.image)) ?? '' })))
  // Retratos: miniaturas pequenas, para o Codex continuar leve no celular dos jogadores.
  const sections = await Promise.all(
    snapshot.sections.map(async (sec) => ({
      ...sec,
      entries: await Promise.all(
        sec.entries.map(async ({ image, ...e }) => {
          const thumb = image ? await imageThumbDataUrl(image) : null
          return thumb ? { ...e, image: thumb } : e
        }),
      ),
    })),
  )
  const party = await Promise.all(
    snapshot.party.map(async ({ image, ...p }) => {
      const thumb = image ? await imageThumbDataUrl(image, 200) : null
      return thumb ? { ...p, image: thumb } : p
    }),
  )
  // O que o mestre mostrou aparece grande no Palco: a imagem vai maior que as miniaturas.
  const shownImage = snapshot.shown?.image ? await imageThumbDataUrl(snapshot.shown.image, 720) : null
  const shown = snapshot.shown ? { name: snapshot.shown.name, summary: snapshot.shown.summary, ...(shownImage ? { image: shownImage } : {}) } : null
  // O cenário da cena ocupa a tela do celular; sem a imagem, fica o cenário pintado.
  const sceneImage = snapshot.scene?.image ? await imageThumbDataUrl(snapshot.scene.image, 900) : null
  const scene = snapshot.scene && { title: snapshot.scene.title, mood: snapshot.scene.mood, scenery: snapshot.scene.scenery, ...(sceneImage ? { image: sceneImage } : {}) }
  // O mapa que o mestre pôs no chão do tabuleiro (sem ele, o chão pintado).
  const combat = snapshot.combat?.board?.image ? { ...snapshot.combat, board: { ...snapshot.combat.board, image: (await darkenedImage(snapshot.combat.board.image, snapshot.combat.board)) ?? undefined } } : snapshot.combat
  return { ...snapshot, maps, sections, party, shown, scene, combat }
}

async function send(server: ServerConfig, groupId: string, share: { id: string; key: string }, snapshot: CodexSnapshot) {
  setState(groupId, { state: 'publicando' })
  try {
    const at = await publishCodex(server, share.id, share.key, await withImages(snapshot))
    setState(groupId, { state: 'ok', at })
    return true
  } catch (err) {
    setState(groupId, { state: 'erro', error: err instanceof Error ? err.message : String(err) })
    return false
  }
}

/**
 * Mantém os Codex compartilhados em dia: depois de uma pausa nas mudanças, publica
 * o retrato de cada mesa compartilhada que mudou. Fica montado enquanto o universo está aberto.
 */
export function useCodexSync(universe: Universe, prefs: Prefs) {
  const last = useRef(new Map<string, CodexSnapshot>())
  const server = serverFrom(prefs)

  useEffect(() => {
    if (!server) return
    const shared = universe.groups.filter((g) => g.share)
    if (!shared.length) return
    const timer = setTimeout(() => {
      for (const g of shared) {
        const snap = codexSnapshot(universe, g.id)
        const prev = last.current.get(g.id)
        if (prev && sameContent(prev, snap)) continue
        last.current.set(g.id, snap)
        void publishNow(server, g.id, g.share!, snap).then((ok) => {
          if (!ok) last.current.delete(g.id)
        })
      }
    }, 1500)
    return () => clearTimeout(timer)
  }, [universe, server])
}
