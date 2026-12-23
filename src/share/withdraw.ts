import type { SupabaseClient } from '@supabase/supabase-js'
import { authClient } from '../account/auth'
import { removeFromCloud, syncedMap } from '../account/cloud'
import type { Library } from '../persistence/repository'
import { closeWorld } from '../social/community'
import { clearShelf } from '../social/social'
import { deleteCodex, type ServerConfig } from './server'
import { stopSharing } from './sharing'

/** Os Codex ao vivo de um universo que nenhum outro universo daqui usa (uma cópia dele tem as mesmas chaves). */
export async function codexOnlyIn(library: Library, id: string): Promise<{ id: string; key: string }[]> {
  const shares = async (u: string) => ((await library.repository(u).load())?.groups ?? []).flatMap((g) => (g.share ? [g.share] : []))
  const mine = await shares(id)
  if (!mine.length) return []
  const others = new Set<string>()
  for (const e of await library.list()) if (e.id !== id) for (const s of await shares(e.id)) others.add(s.id)
  return mine.filter((s) => !others.has(s.id))
}

/** Servidor sem o script daquela parte ("O servidor ainda não tem…"): não havia nada lá para tirar. */
const nothingThere = (err: unknown) => err instanceof Error && err.message.startsWith('O servidor ainda não')

/**
 * Tira da conta tudo que um universo apagado deixou: os livros na estante (o texto sai junto), o mundo aberto a AU,
 * o link e os convites, e a cópia na nuvem. Um passo que falha não impede os outros; no fim, o primeiro erro sobe.
 */
export async function withdrawFromServer(sb: SupabaseClient, userId: string, id: string): Promise<void> {
  const steps = [() => clearShelf(sb, userId, id), () => closeWorld(sb, userId, id), () => stopSharing(sb, userId, id)]
  // Por último: marca como apagado na nuvem, para os outros aparelhos e para ele não voltar para este.
  if (syncedMap(userId)[id]) steps.push(() => removeFromCloud(sb, userId, id))
  let failed: unknown
  for (const step of steps)
    try {
      await step()
    } catch (err) {
      if (!nothingThere(err)) failed ??= err
    }
  if (failed) throw failed
}

const text = (err: unknown) => (err instanceof Error ? err.message : String(err))

/**
 * Apaga um universo daqui (para a lixeira de 30 dias, ou de vez) e tira do servidor o que era dele.
 * Devolve o que não deu para tirar, para a tela dizer.
 */
export async function deleteUniverse(
  library: Library,
  id: string,
  { account, codexServer, toTrash = true }: { account: { user: { id: string } | null; server: ServerConfig | null }; codexServer: ServerConfig | null; toTrash?: boolean },
): Promise<string | null> {
  // As chaves do Codex moram no universo: ler antes de apagar.
  const codex = codexServer ? await codexOnlyIn(library, id).catch(() => []) : []
  await (toTrash ? library.trash(id) : library.remove(id))
  let warning: string | null = null
  try {
    for (const c of codex) await deleteCodex(codexServer!, c.id, c.key)
  } catch (err) {
    warning = `Apagado aqui, mas o link dos jogadores pode continuar abrindo: ${text(err)}`
  }
  if (account.user && account.server)
    try {
      await withdrawFromServer(await authClient(account.server), account.user.id, id)
    } catch (err) {
      warning = `Apagado aqui, mas nem tudo saiu da conta: ${text(err)}`
    }
  return warning
}

let left: string | null = null
/** O aviso de quem apagou de dentro do universo: aparece na Casa, para onde a pessoa volta. */
export const leaveWarning = (w: string | null) => void (left = w)
export const leftWarning = () => left
