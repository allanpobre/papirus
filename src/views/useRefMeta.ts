import { useEffect, useState } from 'react'
import { oembedEndpoint, parseOembed } from '../logic/refPreview'

/*
 * A capa e o nome de um link de música ou vídeo (Spotify, Vimeo, SoundCloud), perguntados ao próprio site.
 * Ficam guardados neste aparelho (não no universo: abrir a ficha não muda nada nem sobe para a nuvem).
 * Sem internet, ou se o site não responder, fica o cartão do link.
 */

export type RefMeta = { thumb: string; title: string }

const KEY = 'papirus:capas-de-links'
const MAX = 300
const memory = new Map<string, RefMeta | null>()
const pending = new Map<string, Promise<RefMeta | null>>()

function readStore(): Record<string, RefMeta & { at: number }> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, RefMeta & { at: number }>
  } catch {
    return {}
  }
}

function remember(url: string, meta: RefMeta) {
  try {
    const all = readStore()
    all[url] = { ...meta, at: Date.now() }
    const keep = Object.entries(all)
      .sort(([, a], [, b]) => b.at - a.at)
      .slice(0, MAX)
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keep)))
  } catch {
    // Sem espaço ou sem localStorage: fica só na memória até fechar.
  }
}

/** O que já se sabe deste link (sem perguntar): undefined se ainda não perguntou. */
function known(url: string): RefMeta | null | undefined {
  if (memory.has(url)) return memory.get(url)
  const saved = readStore()[url]
  if (saved && typeof saved.thumb === 'string') {
    const meta = { thumb: saved.thumb, title: saved.title ?? '' }
    memory.set(url, meta)
    return meta
  }
  return undefined
}

function ask(url: string, endpoint: string): Promise<RefMeta | null> {
  const going = pending.get(url)
  if (going) return going
  const p = (async () => {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 8000)
      const res = await fetch(endpoint, { signal: ctrl.signal, referrerPolicy: 'no-referrer', credentials: 'omit' })
      clearTimeout(timer)
      const meta = res.ok ? parseOembed(await res.json()) : null
      // Só a resposta boa fica guardada: a falha (sem internet) tenta de novo na próxima vez que o app abrir.
      memory.set(url, meta)
      if (meta) remember(url, meta)
      return meta
    } catch {
      memory.set(url, null)
      return null
    } finally {
      pending.delete(url)
    }
  })()
  pending.set(url, p)
  return p
}

/** A capa e o nome do link (null: não tem ou não veio; undefined: perguntando). */
export function useRefMeta(url: string): RefMeta | null | undefined {
  const key = url.trim()
  const endpoint = key ? oembedEndpoint(key) : null
  // A resposta fica na memória (e no aparelho); o estado só avisa que ela chegou.
  const [, arrived] = useState(0)
  useEffect(() => {
    if (!endpoint || known(key) !== undefined) return
    let off = false
    void ask(key, endpoint).then(() => !off && arrived((n) => n + 1))
    return () => {
      off = true
    }
  }, [key, endpoint])
  return endpoint ? known(key) : null
}
