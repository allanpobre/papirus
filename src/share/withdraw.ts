import type { SupabaseClient } from '@supabase/supabase-js'
import { authClient } from '../account/auth'
import { holdSync, removeFromCloud, syncedMap } from '../account/cloud'
import type { Library } from '../persistence/repository'
import { closeWorld } from '../social/community'
import { clearShelf } from '../social/social'
import { deleteCodex, type ServerConfig } from './server'
import { stopSharing } from './sharing'

type Share = { id: string; key: string }

/**
 * Os Codex ao vivo que somem com um universo. Uma cópia dele tem as mesmas chaves: se outro universo daqui ainda usa
 * o link, ele fica (as versões guardadas do próprio não contam). `unsure`: não deu para ler o universo.
 */
export async function codexOnlyIn(library: Library, id: string): Promise<{ codex: Share[]; unsure: boolean }> {
  const shares = async (u: string) => ((await library.repository(u).load())?.groups ?? []).flatMap((g) => (g.share ? [g.share] : []))
  let mine: Share[]
  try {
    mine = await shares(id)
  } catch {
    return { codex: [], unsure: true }
  }
  if (!mine.length) return { codex: [], unsure: false }
  const others = new Set<string>()
  // Um universo ilegível não abre, então também não publica: não segura o link dos outros.
  for (const e of await library.list()) if (e.id !== id && e.cloudCopyOf !== id) for (const s of await shares(e.id).catch(() => [])) others.add(s.id)
  return { codex: mine.filter((s) => !others.has(s.id)), unsure: false }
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
 * Volta assim que ele sai daqui; `rest` termina quando o servidor responde, com o que não deu para tirar.
 * Enquanto isso, a sincronização espera: sem isso, a Casa traria de volta o que está sendo apagado.
 */
export async function deleteUniverse(
  library: Library,
  id: string,
  { account, codexServer, toTrash = true }: { account: { user: { id: string } | null; server: ServerConfig | null }; codexServer: ServerConfig | null; toTrash?: boolean },
): Promise<{ rest: Promise<string | null> }> {
  // As chaves do Codex moram no universo: ler antes de apagar.
  const { codex, unsure } = codexServer ? await codexOnlyIn(library, id) : { codex: [], unsure: false }
  await (toTrash ? library.trash(id) : library.remove(id))
  const rest = (async () => {
    const problems: string[] = []
    let codexError: string | null = unsure ? 'não deu para ler o universo' : null
    for (const c of codex)
      try {
        await deleteCodex(codexServer!, c.id, c.key)
      } catch (err) {
        codexError ??= text(err)
      }
    if (codexError) problems.push(`o link dos jogadores pode continuar abrindo (${codexError})`)
    if (account.user && account.server)
      try {
        await withdrawFromServer(await authClient(account.server), account.user.id, id)
      } catch (err) {
        problems.push(`nem tudo saiu da conta (${text(err)})`)
      }
    return problems.length ? `Apagado aqui, mas ${problems.join(', e ')}.` : null
  })()
  holdSync(rest)
  last = rest
  return { rest }
}

let last: Promise<string | null> | null = null
/** O fim da última vez que se apagou (de dentro do universo, a pessoa já voltou para a Casa: é lá que o aviso aparece). */
export const lastDeletion = () => last
/** O aviso já apareceu: não mostrar de novo na próxima vez que a Casa abrir. */
export const deletionSeen = () => void (last = null)
