import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listCloudImages, removeCloudImages } from '../images/cloud'
import { imagesInUseHere } from '../images/cleanup'
import { imageUrl } from '../images/resolve'
import type { Library } from '../persistence/repository'
import { authClient, forgetAccount } from './auth'
import { pendingConflicts } from './cloud'
import { bringHome, deleteAccount } from './deleteAccount'
import { syncLibrary } from './useCloud'

vi.mock('../images/cloud', () => ({ listCloudImages: vi.fn(), removeCloudImages: vi.fn() }))
vi.mock('../images/cleanup', () => ({ imagesInUseHere: vi.fn() }))
vi.mock('../images/resolve', () => ({ imageUrl: vi.fn(), setImageServer: vi.fn() }))
vi.mock('./auth', () => ({ authClient: vi.fn(), forgetAccount: vi.fn() }))
vi.mock('./cloud', () => ({ pendingConflicts: vi.fn(() => ({})) }))
vi.mock('./useCloud', () => ({ syncLibrary: vi.fn() }))

const server = { url: 'https://x.supabase.co', anonKey: 'k' }
const lib = {} as Library
const img = (id: string) => ({ id, size: 1, at: '' })
const rpc = vi.fn()

describe('apagar a conta', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(authClient).mockResolvedValue({ rpc } as never)
    vi.mocked(syncLibrary).mockResolvedValue({} as never)
    vi.mocked(pendingConflicts).mockReturnValue({})
    vi.mocked(listCloudImages).mockResolvedValue([img('a')])
    vi.mocked(imagesInUseHere).mockResolvedValue(new Set(['a', 'so-daqui']))
    vi.mocked(imageUrl).mockResolvedValue('blob:x')
  })

  it('só segue se tudo que está na conta chegou ao aparelho', async () => {
    await bringHome(lib, server, 'ana')
    // Imagem que não está na conta não segura nada.
    vi.mocked(imageUrl).mockImplementation(async (id) => (id === 'a' ? 'blob:x' : null))
    await bringHome(lib, server, 'ana')
    vi.mocked(imageUrl).mockResolvedValue(null)
    await expect(bringHome(lib, server, 'ana')).rejects.toThrow('Uma imagem não chegou')
    vi.mocked(pendingConflicts).mockReturnValue({ u: {} } as never)
    await expect(bringHome(lib, server, 'ana')).rejects.toThrow('escolha com qual versão ficar')
    vi.mocked(syncLibrary).mockResolvedValue(null)
    await expect(bringHome(lib, server, 'ana')).rejects.toThrow('Não deu para trazer tudo')
  })

  it('tira as imagens antes; se uma chegou no meio, tenta de novo; se falha, a conta segue aberta', async () => {
    rpc.mockResolvedValueOnce({ error: { message: 'ainda há imagens da conta no servidor' } }).mockResolvedValueOnce({ error: null })
    await deleteAccount(server, 'ana')
    expect(removeCloudImages).toHaveBeenCalledTimes(2)
    expect(forgetAccount).toHaveBeenCalledTimes(1)

    rpc.mockReset().mockResolvedValue({ error: { message: 'Failed to fetch' } })
    await expect(deleteAccount(server, 'ana')).rejects.toThrow('Sem conexão')
    expect(forgetAccount).toHaveBeenCalledTimes(1)
  })
})
