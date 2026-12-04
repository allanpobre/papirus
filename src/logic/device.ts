import type { HistoryEntry } from '../model/schema'

/**
 * Em que tipo de aparelho o app está aberto: o histórico guarda isso para dizer "você, no celular".
 * Pela menor medida da tela física (um celular deitado continua sendo celular) e por tocar ou não.
 */
export function deviceKind(): NonNullable<HistoryEntry['via']> {
  try {
    const small = Math.min(window.screen.width, window.screen.height)
    if (small < 600) return 'celular'
    return window.matchMedia('(pointer: coarse)').matches ? 'tablet' : 'computador'
  } catch {
    return 'computador'
  }
}

/** O aparelho por extenso, para as frases ("no celular"). */
export const VIA_NO: Record<NonNullable<HistoryEntry['via']>, string> = { celular: 'no celular', tablet: 'no tablet', computador: 'no computador' }
