import type { SupabaseClient } from '@supabase/supabase-js'
import { listCloudImages, removeCloudImages } from '../images/cloud'
import { imagesInUseHere } from '../images/cleanup'
import { imageUrl, setImageServer } from '../images/resolve'
import type { Library } from '../persistence/repository'
import type { ServerConfig } from '../share/server'
import { authClient, forgetAccount } from './auth'
import { pendingConflicts } from './cloud'
import { syncLibrary } from './useCloud'

/** O servidor sabe apagar contas (supabase/apagar-conta.sql)? Na dúvida, não: a tela mostra o contato. */
export async function canDeleteAccount(server: ServerConfig): Promise<boolean> {
  try {
    const { data, error } = await (await authClient(server)).rpc('papirus_can_delete_account')
    return !error && data === true
  } catch {
    return false
  }
}

const explain = (message: string) => (/Failed to fetch|NetworkError|Load failed/i.test(message) ? 'Sem conexão com o servidor. Nada foi apagado do login: tente de novo.' : message)

/** As imagens da conta; sem a pasta de imagens no servidor, nenhuma. */
async function myImages(sb: SupabaseClient): Promise<string[]> {
  try {
    return (await listCloudImages(sb)).map((i) => i.id)
  } catch (err) {
    if ((err as { reason?: string }).reason === 'sem-servidor') return []
    throw err
  }
}

/**
 * Traz para este aparelho tudo que só está na conta: os universos (pela sincronização) e as imagens deles.
 * Se algo não vier, para com um erro: apagar depois disso perderia de vez.
 */
export async function bringHome(library: Library, server: ServerConfig, userId: string): Promise<void> {
  if (!(await syncLibrary(library, server, userId))) throw new Error('Não deu para trazer tudo da conta para este aparelho. Confira a internet e tente de novo.')
  if (Object.keys(pendingConflicts(userId)).length) throw new Error('Um universo está diferente aqui e na conta. Em Seus universos, escolha com qual versão ficar e volte aqui.')
  setImageServer(server)
  const inCloud = new Set(await myImages(await authClient(server)))
  let missing = 0
  for (const id of await imagesInUseHere(library)) if (inCloud.has(id) && !(await imageUrl(id))) missing++
  if (missing) throw new Error(`${missing === 1 ? 'Uma imagem não chegou' : `${missing} imagens não chegaram`} a este aparelho. Confira a internet e tente de novo.`)
}

/** Apaga a conta de quem está entrando: as imagens (pela API de arquivos) e depois o resto, de uma vez, no servidor. */
export async function deleteAccount(server: ServerConfig, userId: string): Promise<void> {
  const sb = await authClient(server)
  // Uma sincronização no meio pode enviar mais uma imagem: o servidor avisa, e tentamos de novo.
  for (let attempt = 1; ; attempt++) {
    const ids = await myImages(sb)
    if (ids.length) await removeCloudImages(sb, ids)
    const { error } = await sb.rpc('papirus_delete_account')
    if (!error) break
    if (attempt < 3 && /ainda há imagens/i.test(error.message)) continue
    throw new Error(explain(error.message))
  }
  // O que este navegador lembrava desta conta (os universos daqui ficam).
  for (const k of ['nuvem', 'conflitos', 'avisos-vistos', 'capitulos-vistos', 'progresso-contado'])
    try {
      localStorage.removeItem(`papirus:${k}:${userId}`)
    } catch {
      // Sem armazenamento: não havia o que esquecer.
    }
  await forgetAccount(server)
}
