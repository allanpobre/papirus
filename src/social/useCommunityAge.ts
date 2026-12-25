import { useSyncExternalStore } from 'react'
import { saveCommunityAge, useAccount } from '../account/auth'
import { recall, remember } from '../state/prefs'
import { ageToStore, askAgainOn, readAge, type AgeAnswer } from './age'

// Sem conta, a resposta fica no aparelho; com conta, vai com ela (e vale nos outros aparelhos).
const KEY = 'comunidade-idade'
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => void listeners.delete(cb)
}

/** Esta pessoa pode entrar na Comunidade? (ver `age.ts`) */
export function useCommunityAge(): { answer: AgeAnswer; again: Date | null; save: (ok: boolean) => Promise<void> } {
  const { user, server } = useAccount()
  const device = useSyncExternalStore(subscribe, () => recall(KEY))
  const stored = user ? user.community : device
  return {
    answer: readAge(stored),
    again: askAgainOn(stored),
    save: async (ok) => {
      const value = ageToStore(ok)
      if (user && server) return saveCommunityAge(server, value)
      remember(KEY, value)
      listeners.forEach((l) => l())
    },
  }
}
