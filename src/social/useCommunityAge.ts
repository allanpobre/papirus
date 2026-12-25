import { useEffect, useState, useSyncExternalStore } from 'react'
import { authClient, saveCommunityAge, useAccount } from '../account/auth'
import { recall, remember } from '../state/prefs'
import { ageToStore, askAgainOn, hiddenByAge, readAge, type AgeAnswer } from './age'
import { ensureProfile } from './social'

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
      if (user && server) {
        await saveCommunityAge(server, value)
        // Entrou na Comunidade: o perfil nasce agora, em qualquer tela (sem o script social no servidor, fica sem).
        if (ok) await ensureProfile(await authClient(server), user.id).catch(() => undefined)
        return
      }
      remember(KEY, value)
      listeners.forEach((l) => l())
    },
  }
}

/** A pessoa está escondida dos outros de verdade? Só se respondeu "não" e o servidor tem o script supabase/idade.sql. */
export function useHiddenNow(): boolean {
  const { user, server } = useAccount()
  const hidden = !!user && hiddenByAge(user.community)
  const [server16, setServer16] = useState(false)
  useEffect(() => {
    if (!hidden || !server) return
    let off = false
    void authClient(server)
      .then((sb) => sb.rpc('papirus_esconde_menores'))
      .then(({ data, error }) => !off && setServer16(!error && data === true))
      // Na dúvida, não prometer.
      .catch(() => !off && setServer16(false))
    return () => {
      off = true
    }
  }, [hidden, server])
  return hidden && server16
}
