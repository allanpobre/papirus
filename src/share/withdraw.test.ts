// @vitest-environment jsdom
import type { SupabaseClient } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authClient } from '../account/auth'
import { setSynced, syncedMap } from '../account/cloud'
import type { Universe } from '../model/schema'
import { createUniverse } from '../model/universe'
import { ostriaUniverse } from '../model/sampleOstria'
import { Library } from '../persistence/repository'
import { memoryStore } from '../persistence/storage'
import { deleteCodex } from './server'
import { codexOnlyIn, deleteUniverse, withdrawFromServer } from './withdraw'

vi.mock('./server', async (original) => ({ ...(await original<typeof import('./server')>()), deleteCodex: vi.fn() }))
vi.mock('../account/auth', async (original) => ({ ...(await original<typeof import('../account/auth')>()), authClient: vi.fn() }))

type Row = Record<string, unknown>

/** O pedaço da API do Supabase que a retirada usa; `broken` são as tabelas que respondem com erro. */
function fake(tables: Record<string, Row[]>, broken: Record<string, string> = {}): SupabaseClient {
  const from = (name: string) => {
    const conds: ((r: Row) => boolean)[] = []
    let act: 'select' | 'delete' | Row = 'select'
    const run = () => {
      if (broken[name]) return { data: null, error: { message: broken[name] } }
      const hit = (tables[name] ?? []).filter((r) => conds.every((c) => c(r)))
      if (act === 'delete') tables[name] = tables[name].filter((r) => !hit.includes(r))
      else if (act !== 'select') for (const r of hit) Object.assign(r, act)
      return { data: hit, error: null }
    }
    const q = {
      select: () => q,
      delete: () => {
        act = 'delete'
        return q
      },
      update: (v: Row) => {
        act = v
        return q
      },
      eq: (k: string, v: unknown) => {
        conds.push((r) => r[k] === v)
        return q
      },
      in: (k: string, v: unknown[]) => {
        conds.push((r) => v.includes(r[k]))
        return q
      },
      then: (ok: (r: unknown) => unknown) => Promise.resolve(run()).then(ok),
    }
    return q
  }
  return { from } as unknown as SupabaseClient
}

const server = () => ({
  papirus_shelf: [
    { owner: 'ana', id: 'u1:livro' },
    { owner: 'ana', id: 'u2:livro' },
    { owner: 'bia', id: 'u1:livro' },
  ] as Row[],
  papirus_open_worlds: [
    { owner: 'ana', universe_id: 'u1' },
    { owner: 'ana', universe_id: 'u2' },
  ] as Row[],
  papirus_shares: [{ owner_id: 'ana', universe_id: 'u1' }] as Row[],
  papirus_universes: [{ user_id: 'ana', id: 'u1', deleted: false, data: {} }] as Row[],
})

describe('apagar um universo tira do servidor o que era dele', () => {
  beforeEach(() => localStorage.clear())

  it('estante, mundo aberto, link e a cópia da conta; os outros universos e as outras pessoas ficam', async () => {
    const t = server()
    setSynced('ana', 'u1', '2026-12-23T00:00:00.000Z')
    await withdrawFromServer(fake(t), 'ana', 'u1')
    expect(t.papirus_shelf.map((r) => `${r.owner}|${r.id}`)).toEqual(['ana|u2:livro', 'bia|u1:livro'])
    expect(t.papirus_open_worlds).toEqual([{ owner: 'ana', universe_id: 'u2' }])
    expect(t.papirus_shares).toEqual([])
    expect(t.papirus_universes[0]).toMatchObject({ deleted: true, data: null })
    expect(syncedMap('ana').u1).toBeUndefined()
  })

  it('um passo que falha não impede os outros, e o erro aparece; servidor sem a Comunidade não é erro', async () => {
    const t = server()
    setSynced('ana', 'u1', '2026-12-23T00:00:00.000Z')
    await expect(withdrawFromServer(fake(t, { papirus_shelf: 'Failed to fetch' }), 'ana', 'u1')).rejects.toThrow()
    expect(t.papirus_shares).toEqual([])
    expect(t.papirus_universes[0].deleted).toBe(true)

    const missing = (n: string) => `Could not find the table 'public.${n}' in the schema cache`
    const semScripts = Object.fromEntries(['papirus_shelf', 'papirus_open_worlds', 'papirus_shares'].map((n) => [n, missing(n)]))
    await withdrawFromServer(fake(server(), semScripts), 'ana', 'u1')
  })

  it('o Codex só desliga se nenhuma cópia do universo usa o mesmo link', async () => {
    const lib = new Library(memoryStore())
    const put = async (u: Universe) => {
      await lib.repository(u.id).save(u)
      await lib.touch(u)
    }
    const base = ostriaUniverse()
    const share = { id: 'c1', key: 'k'.repeat(40) }
    const a: Universe = { ...base, id: createUniverse('x').id, groups: base.groups.map((g, i) => (i ? g : { ...g, share })) }
    const b: Universe = { ...a, id: createUniverse('y').id }
    await put(a)
    expect(await codexOnlyIn(lib, a.id)).toEqual({ codex: [share], unsure: false })
    // Uma versão guardada do próprio não segura o link; um universo ilegível também não.
    await put(b)
    const list = (await lib.store.get('library:index')) as { id: string; cloudCopyOf?: string }[]
    await lib.store.set('library:index', list.map((e) => (e.id === b.id ? { ...e, cloudCopyOf: a.id } : e)))
    expect((await codexOnlyIn(lib, a.id)).codex).toEqual([share])
    // Outro universo de verdade com o mesmo link: fica.
    await lib.store.set('library:index', list)
    expect((await codexOnlyIn(lib, a.id)).codex).toEqual([])
    await lib.store.set(`universe:${b.id}:current`, { lixo: true })
    expect((await codexOnlyIn(lib, a.id)).codex).toEqual([share])
  })

  it('um Codex que não apaga não impede o seguinte nem a conta, e os dois avisos aparecem', async () => {
    const lib = new Library(memoryStore())
    const base = ostriaUniverse()
    const u: Universe = { ...base, groups: ['c1', 'c2'].map((id) => ({ ...base.groups[0], id: createUniverse(id).id, share: { id, key: 'k'.repeat(40) } })) }
    await lib.repository(u.id).save(u)
    await lib.touch(u)
    const tried: string[] = []
    vi.mocked(deleteCodex).mockImplementation(async (_s, id) => {
      tried.push(id)
      if (id === 'c1') throw new Error('Sem conexão com o servidor.')
    })
    vi.mocked(authClient).mockResolvedValue(fake(server(), { papirus_shares: 'Failed to fetch' }))
    const cfg = { url: 'https://x.supabase.co', anonKey: 'k' }
    const { rest } = await deleteUniverse(lib, u.id, { account: { user: { id: 'ana' }, server: cfg }, codexServer: cfg })
    // Já saiu daqui antes de o servidor responder.
    expect(await lib.list()).toEqual([])
    const warning = await rest
    expect(tried).toEqual(['c1', 'c2'])
    expect(warning).toContain('o link dos jogadores pode continuar abrindo')
    expect(warning).toContain('nem tudo saiu da conta')
  })
})
