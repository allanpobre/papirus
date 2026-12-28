import { lazy, Suspense } from 'react'
import type { ServerConfig, TvLink } from '../share/server'

// O celular do jogador só é baixado por quem abre o link da mesa.
const PlayerApp = lazy(() => import('./PlayerApp.tsx'))
const TvApp = lazy(() => import('./TvApp.tsx'))

/** O celular do jogador (`?mesa=`), carregado só quando o link pede. */
export function PlayerLoader({ id, server }: { id: string; server: ServerConfig | null }) {
  return (
    <Suspense fallback={null}>
      <PlayerApp id={id} server={server} />
    </Suspense>
  )
}

/** A tela da TV (`?tv=`): a sessão grande, para todos verem. */
export function TvLoader({ link }: { link: TvLink }) {
  return (
    <Suspense fallback={null}>
      <TvApp link={link} />
    </Suspense>
  )
}
