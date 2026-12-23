import type { SupabaseClient } from '@supabase/supabase-js'
import { listCloudImages, removeCloudImages } from '../images/cloud'
import { imagesInUseHere } from '../images/cleanup'
import { imageIdsIn } from '../images/ref'
import { imageUrl, setImageServer } from '../images/resolve'
import { loadImage, savedImageIds, saveImage } from '../images/store'
import { markSent } from '../images/useImageSync'
import type { Library } from '../persistence/repository'
import { deleteCodex, type ServerConfig } from '../share/server'
import { bringAllTreinos } from '../treino/cloud'
import { authClient, forgetAccount } from './auth'
import { pendingConflicts, syncedMap } from './cloud'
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

const offline = (message: string) => /Failed to fetch|NetworkError|Load failed/i.test(message)

/** O login já não existe no servidor? (a resposta de quem apagou pode ter se perdido no caminho) */
export async function accountGone(server: ServerConfig): Promise<boolean> {
  try {
    const { error } = await (await authClient(server)).auth.getUser()
    return !!error && (error.code === 'user_not_found' || /does not exist/i.test(error.message))
  } catch {
    return false
  }
}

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
 * Traz para este aparelho tudo que só está na conta: os universos (pela sincronização), as imagens deles e os
 * treinos. Se algo não vier, para com um erro: apagar depois disso perderia de vez.
 * Só com a biblioteca de verdade e nenhum universo aberto (a tela Seus universos).
 */
export async function bringHome(library: Library, server: ServerConfig, userId: string): Promise<void> {
  if (library.store.kind === 'memory') throw new Error('Este navegador não está guardando nada (janela anônima?). Baixe uma cópia dos seus universos antes.')
  if (!(await syncLibrary(library, server, userId))) throw new Error('Não deu para trazer tudo da conta para este aparelho. Confira a internet e tente de novo.')
  const here = new Set((await library.list()).map((e) => e.id))
  if (Object.keys(pendingConflicts(userId)).some((id) => here.has(id))) throw new Error('Um universo está diferente aqui e na conta. Em Seus universos, escolha com qual versão ficar e volte aqui.')

  const sb = await authClient(server)
  try {
    await bringAllTreinos(sb, userId)
  } catch (err) {
    // Servidor sem os treinos: não há nada lá.
    if (!(err instanceof Error && err.message.startsWith('O servidor ainda não'))) throw new Error('Os seus treinos não chegaram a este aparelho. Confira a internet e o espaço livre, e tente de novo.')
  }

  setImageServer(server)
  const inCloud = new Set(await myImages(sb))
  const used = await imagesInUseHere(library)
  // Quem está na lixeira pode voltar por 30 dias: as imagens dele também vêm.
  for (const t of await library.trashed()) imageIdsIn(t.universe, used)
  const wanted = [...used].filter((id) => inCloud.has(id))
  for (const id of wanted) await imageUrl(id)
  let saved = await savedImageIds()
  // Numa tentativa anterior sem espaço, ela ficou só na memória: gravar de novo.
  for (const id of wanted)
    if (!saved.has(id)) {
      const kept = await loadImage(id)
      if (kept) await saveImage(kept)
    }
  saved = await savedImageIds()
  const missing = wanted.filter((id) => !saved.has(id)).length
  if (missing) throw new Error(`${missing === 1 ? 'Uma imagem não ficou guardada' : `${missing} imagens não ficaram guardadas`} neste aparelho. Confira a internet e o espaço livre, e tente de novo.`)
}

/**
 * Os Codex dos universos da conta param de publicar: sem isso, abrir um deles poria o link de volta no ar.
 * No servidor eles já saíram com a conta (apagar-conta.sql); pedir de novo aqui pega um link criado neste instante.
 * Os universos que não eram desta conta (de outra, ou de nenhuma) continuam publicando.
 */
async function stopCodex(library: Library, server: ServerConfig, userId: string) {
  const mine = syncedMap(userId)
  for (const e of await library.list()) {
    if (!mine[e.id]) continue
    const repo = library.repository(e.id)
    const u = await repo.load().catch(() => null)
    if (!u?.groups.some((g) => g.share)) continue
    for (const g of u.groups) if (g.share) await deleteCodex(server, g.share.id, g.share.key).catch(() => undefined)
    await repo.save({ ...u, groups: u.groups.map((g) => ({ ...g, share: null })) })
  }
}

/** Apaga a conta de quem está entrando: as imagens (pela API de arquivos) e depois o resto, de uma vez, no servidor. */
export async function deleteAccount(library: Library, server: ServerConfig, userId: string): Promise<void> {
  const sb = await authClient(server)
  let imagesGone = false
  // Uma sincronização no meio pode enviar mais uma imagem: o servidor avisa, e tentamos de novo.
  for (let attempt = 1; ; attempt++) {
    const ids = await myImages(sb)
    if (ids.length) {
      await removeCloudImages(sb, ids)
      // Se a conta continuar (ou a pessoa criar outra), elas precisam subir de novo.
      markSent(server, ids, false)
      imagesGone = true
    }
    const { error } = await sb.rpc('papirus_delete_account')
    if (!error || (await accountGone(server))) break
    if (attempt < 3 && /ainda há imagens/i.test(error.message)) continue
    const images = imagesGone ? ' As imagens já saíram da nuvem; as que estão neste aparelho sobem de novo se você ficar com a conta.' : ''
    throw new Error(offline(error.message) ? `Sem conexão com o servidor: não deu para confirmar se a conta foi apagada. Tente de novo.${images}` : `A conta não foi apagada: ${error.message}.${images}`)
  }
  await afterDeleted(library, server, userId)
}

/** Depois que a conta sumiu do servidor: este navegador a esquece (os universos daqui ficam). */
export async function afterDeleted(library: Library, server: ServerConfig, userId: string): Promise<void> {
  await stopCodex(library, server, userId).catch(() => undefined)
  for (const k of ['nuvem', 'conflitos', 'avisos-vistos', 'capitulos-vistos', 'progresso-contado'])
    try {
      localStorage.removeItem(`papirus:${k}:${userId}`)
    } catch {
      // Sem armazenamento: não havia o que esquecer.
    }
  await forgetAccount(server)
}
