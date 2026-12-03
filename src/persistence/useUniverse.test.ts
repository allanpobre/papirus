// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createUniverse } from '../model/universe'
import type { Library } from './repository'
import { useUniverse } from './useUniverse'

/** Um armazenamento de mentira: a gravação só termina quando o teste manda. */
function fakeLibrary() {
  let finish: () => void = () => {}
  const repo = {
    save: vi.fn(() => new Promise<void>((resolve) => (finish = resolve))),
    saveEmergency: vi.fn(),
    load: vi.fn(async () => null),
  }
  const library = { repository: () => repo, touch: vi.fn(async () => {}) } as unknown as Library
  return { library, repo, finish: () => finish() }
}

describe('salvar o universo aberto', () => {
  it('fechar a página no meio de uma gravação guarda a cópia de emergência (a gravação pode não terminar)', async () => {
    const { library, repo } = fakeLibrary()
    const { result } = renderHook(() => useUniverse(library, createUniverse('Meu mundo'), false))
    act(() => result.current.update((u) => ({ ...u, name: 'Mundo com fichas' })))
    act(() => void result.current.flush())
    await act(async () => {})
    expect(repo.save).toHaveBeenCalledTimes(1)
    // A gravação começou e não terminou: a página fecha.
    window.dispatchEvent(new Event('pagehide'))
    expect(repo.saveEmergency).toHaveBeenCalledTimes(1)
    expect(repo.saveEmergency.mock.calls[0][0].name).toBe('Mundo com fichas')
  })

  it('com tudo gravado, fechar a página não escreve a cópia de emergência', async () => {
    const { library, repo, finish } = fakeLibrary()
    const { result } = renderHook(() => useUniverse(library, createUniverse('Meu mundo'), false))
    window.dispatchEvent(new Event('pagehide'))
    expect(repo.saveEmergency).not.toHaveBeenCalled()
    act(() => result.current.update((u) => ({ ...u, name: 'Outro nome' })))
    act(() => void result.current.flush())
    await act(async () => {})
    expect(repo.save).toHaveBeenCalledTimes(1)
    await act(async () => {
      finish()
    })
    window.dispatchEvent(new Event('pagehide'))
    expect(repo.saveEmergency).not.toHaveBeenCalled()
  })
})
