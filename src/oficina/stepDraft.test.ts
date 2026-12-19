import { beforeEach, describe, expect, it, vi } from 'vitest'
import { recall, remember } from '../state/prefs'
import { DRAFT, readDraft, writeStepDraft } from './stepDraft'

describe('rascunho do passo', () => {
  beforeEach(() => {
    const m = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) })
    remember(DRAFT, null)
  })

  it('guarda o texto do passo e devolve só para o mesmo passo', () => {
    writeStepDraft('fundamentos:a', 'Ela queria a chave.')
    expect(readDraft('fundamentos:a')?.text).toBe('Ela queria a chave.')
    expect(readDraft('fundamentos:b')).toBeNull()
  })

  it('apagar o texto de um passo não apaga o rascunho de outro', () => {
    writeStepDraft('fundamentos:a', 'Texto do passo A')
    writeStepDraft('fundamentos:b', '')
    expect(readDraft('fundamentos:a')?.text).toBe('Texto do passo A')
    writeStepDraft('fundamentos:a', '   ')
    expect(recall(DRAFT)).toBeNull()
  })
})
