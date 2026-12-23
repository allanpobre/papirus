// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listCloudImages, removeCloudImages } from '../images/cloud'
import { imagesInUseHere } from '../images/cleanup'
import { idToRef } from '../images/ref'
import { savedImageIds } from '../images/store'
import { markSent, sentImages } from '../images/useImageSync'
import type { Universe } from '../model/schema'
import { ostriaUniverse } from '../model/sampleOstria'
import { createUniverse } from '../model/universe'
import { Library } from '../persistence/repository'
import { memoryStore, type KeyValueStore } from '../persistence/storage'
import { deleteCodex } from '../share/server'
import { bringAllTreinos } from '../treino/cloud'
import { authClient, forgetAccount } from './auth'
import { pendingConflicts } from './cloud'
import { accountGone, bringHome, deleteAccount } from './deleteAccount'
import { syncLibrary } from './useCloud'

vi.mock('../images/cloud', async (o) => ({ ...(await o<object>()), listCloudImages: vi.fn(), removeCloudImages: vi.fn() }))
vi.mock('../images/cleanup', () => ({ imagesInUseHere: vi.fn() }))
vi.mock('../images/resolve', () => ({ imageUrl: vi.fn(async () => 'blob:x'), setImageServer: vi.fn() }))
vi.mock('../images/store', async (o) => ({ ...(await o<object>()), savedImageIds: vi.fn() }))
vi.mock('../share/server', async (o) => ({ ...(await o<object>()), deleteCodex: vi.fn(async () => undefined) }))
vi.mock('../treino/cloud', () => ({ bringAllTreinos: vi.fn() }))
vi.mock('./auth', async (o) => ({ ...(await o<object>()), authClient: vi.fn(), forgetAccount: vi.fn() }))
vi.mock('./cloud', async (o) => ({ ...(await o<object>()), pendingConflicts: vi.fn() }))
vi.mock('./useCloud', () => ({ syncLibrary: vi.fn() }))

const server = { url: 'https://x.supabase.co', anonKey: 'k' }
const A = 'a'.repeat(32)
const T = 'd'.repeat(32)
const img = (id: string) => ({ id, size: 1, at: '' })
const rpc = vi.fn()
const getUser = vi.fn()

/** Uma biblioteca que se diz guardada no aparelho. */
async function device(...list: Universe[]) {
  const lib = new Library({ ...memoryStore(), kind: 'indexeddb' } as KeyValueStore)
  for (const u of list) {
    await lib.repository(u.id).save(u)
    await lib.touch(u)
  }
  return lib
}

describe('apagar a conta', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    rpc.mockReset()
    getUser.mockReset().mockResolvedValue({ error: null })
    vi.mocked(authClient).mockResolvedValue({ rpc, auth: { getUser } } as never)
    vi.mocked(syncLibrary).mockResolvedValue({} as never)
    vi.mocked(bringAllTreinos).mockResolvedValue()
    vi.mocked(pendingConflicts).mockReturnValue({})
    vi.mocked(listCloudImages).mockResolvedValue([img(A), img(T)])
    vi.mocked(imagesInUseHere).mockImplementation(async () => new Set([A, 'so-daqui']))
    vi.mocked(savedImageIds).mockResolvedValue(new Set([A, T]))
  })

  it('só segue se tudo que está na conta ficou guardado no aparelho', async () => {
    const u = createUniverse('Ilha')
    const lib = await device(u)
    await bringHome(lib, server, 'ana')
    // Chegou à tela, mas não ficou guardada (sem espaço): não vale.
    vi.mocked(savedImageIds).mockResolvedValue(new Set())
    await expect(bringHome(lib, server, 'ana')).rejects.toThrow('Uma imagem não ficou guardada')
    vi.mocked(savedImageIds).mockResolvedValue(new Set([A]))

    // A imagem de um universo da lixeira também precisa vir.
    const novo = createUniverse('Jogado')
    const jogado: Universe = { ...novo, settings: { ...novo.settings, cover: idToRef(T) } }
    const comLixo = await device(u, jogado)
    await comLixo.trash(jogado.id)
    await expect(bringHome(comLixo, server, 'ana')).rejects.toThrow('Uma imagem não ficou guardada')

    vi.mocked(bringAllTreinos).mockRejectedValueOnce(new Error('Sem conexão com o servidor.'))
    await expect(bringHome(lib, server, 'ana')).rejects.toThrow('treinos')
    vi.mocked(bringAllTreinos).mockRejectedValueOnce(new Error('O servidor ainda não tem a tabela de treinos.'))
    await bringHome(lib, server, 'ana')

    // Conflito de um universo que já nem está aqui não segura; de um que está, sim.
    vi.mocked(pendingConflicts).mockReturnValue({ outro: {} } as never)
    await bringHome(lib, server, 'ana')
    vi.mocked(pendingConflicts).mockReturnValue({ [u.id]: {} } as never)
    await expect(bringHome(lib, server, 'ana')).rejects.toThrow('escolha com qual versão ficar')

    vi.mocked(syncLibrary).mockResolvedValue(null)
    await expect(bringHome(lib, server, 'ana')).rejects.toThrow('Não deu para trazer tudo')
    await expect(bringHome(new Library(memoryStore()), server, 'ana')).rejects.toThrow('não está guardando nada')
  })

  it('tira as imagens antes, tenta de novo se uma chegou no meio, e o Codex dos universos daqui não volta', async () => {
    const base = ostriaUniverse()
    const u: Universe = { ...base, groups: base.groups.map((g) => ({ ...g, share: { id: 'c1', key: 'k' } })) }
    const deOutraConta: Universe = { ...u, id: createUniverse('x').id }
    const lib = await device(u, deOutraConta)
    markSent(server, [A, T])
    localStorage.setItem('papirus:nuvem:ana', JSON.stringify({ [u.id]: u.updatedAt }))
    rpc.mockResolvedValueOnce({ error: { message: 'ainda há imagens da conta no servidor' } }).mockResolvedValueOnce({ error: null })
    await deleteAccount(lib, server, 'ana')
    expect(removeCloudImages).toHaveBeenCalledTimes(2)
    // Numa conta nova, as imagens sobem de novo.
    expect(sentImages(server).size).toBe(0)
    expect(deleteCodex).toHaveBeenCalled()
    expect((await lib.repository(u.id).load())!.groups.every((g) => g.share === null)).toBe(true)
    expect((await lib.repository(deOutraConta.id).load())!.groups[0].share).toEqual({ id: 'c1', key: 'k' })
    expect(localStorage.getItem('papirus:nuvem:ana')).toBeNull()
    expect(forgetAccount).toHaveBeenCalledTimes(1)
  })

  it('sem conexão, a conta segue aberta e a tela diz o que já saiu; se apagou e a resposta se perdeu, termina', async () => {
    const lib = await device(createUniverse('Ilha'))
    rpc.mockResolvedValue({ error: { message: 'Failed to fetch' } })
    await expect(deleteAccount(lib, server, 'ana')).rejects.toThrow(/não deu para confirmar.*As imagens já saíram/)
    expect(forgetAccount).not.toHaveBeenCalled()

    getUser.mockResolvedValue({ error: { code: 'user_not_found', message: 'User from sub claim in JWT does not exist' } })
    expect(await accountGone(server)).toBe(true)
    await deleteAccount(lib, server, 'ana')
    expect(forgetAccount).toHaveBeenCalledTimes(1)
  })
})
