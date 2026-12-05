// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createUniverse } from '../model/universe'
import type { Library } from './repository'
import { laterThan, useUniverse } from './useUniverse'

/** Um armazenamento de mentira: a gravação só termina quando o teste manda. */
function fakeLibrary() {
  let finish: () => void = () => {}
  const repo = {
    save: vi.fn((_universe: unknown, _changeAt?: number) => new Promise<void>((resolve) => (finish = resolve))),
    saveEmergency: vi.fn((_universe: { name: string }, _changeAt?: number) => {}),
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

  it('a mudança feita durante uma gravação vai para a emergência com uma marca mais nova que a da gravação', async () => {
    const { library, repo } = fakeLibrary()
    const { result } = renderHook(() => useUniverse(library, createUniverse('Meu mundo'), false))
    act(() => result.current.update((u) => ({ ...u, name: 'Primeiro nome' })))
    act(() => void result.current.flush())
    await act(async () => {})
    expect(repo.save).toHaveBeenCalledTimes(1)
    // Muda de novo com a gravação ainda no meio (sem mexer na data do universo) e fecha a página.
    act(() => result.current.update((u) => ({ ...u, name: 'Segundo nome' })))
    window.dispatchEvent(new Event('pagehide'))
    const gravando = repo.save.mock.calls[0][1]!
    const [copia, marca] = repo.saveEmergency.mock.calls[0]
    expect(copia.name).toBe('Segundo nome')
    expect(marca!).toBeGreaterThan(gravando)
  })

  it('toda mudança mexe na data do universo, mesmo a que não passa por cena ou ficha (a nuvem compara a data)', () => {
    const { library } = fakeLibrary()
    const inicial = { ...createUniverse('Meu mundo'), updatedAt: '2026-12-01T10:00:00.000Z' }
    const { result } = renderHook(() => useUniverse(library, inicial, false))
    act(() => result.current.update((u) => ({ ...u, name: 'Outro nome' })))
    const depoisDoNome = result.current.universe.updatedAt
    expect(Date.parse(depoisDoNome)).toBeGreaterThan(Date.parse(inicial.updatedAt))
    act(() => result.current.update((u) => ({ ...u, settings: { ...u.settings, cover: 'capa' } })))
    expect(Date.parse(result.current.universe.updatedAt)).toBeGreaterThan(Date.parse(depoisDoNome))
    // O que já traz uma data mais nova (a junção com outro aparelho) fica com ela.
    const deLa = new Date(Date.now() + 3_600_000).toISOString()
    act(() => result.current.update((u) => ({ ...u, name: 'De lá', updatedAt: deLa })))
    expect(result.current.universe.updatedAt).toBe(deLa)
    // Desfazer traz a data de antes: ela não volta (a nuvem acharia a dela mais nova e passaria por cima).
    act(() => result.current.update((u) => ({ ...u, name: 'Outro nome', updatedAt: depoisDoNome })))
    expect(Date.parse(result.current.universe.updatedAt)).toBeGreaterThan(Date.parse(deLa))
    // A arrumação que o app faz sozinho ao abrir (a meta do dia) grava, mas não mexe na data.
    const antes = result.current.universe.updatedAt
    act(() => result.current.update((u) => ({ ...u, dailyStart: { ...u.dailyStart, '2026-12-03': 10 } }), { keepDate: true }))
    expect(result.current.universe.dailyStart['2026-12-03']).toBe(10)
    expect(result.current.universe.updatedAt).toBe(antes)
  })

  it('a data nova nunca empata nem volta, mesmo com o relógio do aparelho atrasado', () => {
    const futuro = new Date(Date.now() + 60_000).toISOString()
    expect(Date.parse(laterThan(futuro))).toBe(Date.parse(futuro) + 1)
    expect(Date.parse(laterThan('2020-01-01T00:00:00.000Z'))).toBeGreaterThan(Date.parse('2026-01-01T00:00:00.000Z'))
  })
})
