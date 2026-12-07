import { useEffect, useMemo, useState } from 'react'
import type { Scene } from '../../model/schema'
import type { SceneVersion } from '../../model/stored'
import { onAutoVersions } from '../../persistence/repository'
import { useWorkspace } from '../../state/workspace'

/**
 * As versões da cena, das mais novas às mais velhas: as que ela guarda (sobem com o universo) e as que guardou sozinha
 * neste aparelho (uma por dia; ficam fora do universo para cada gravação pesar menos). `isLocal` diz quais são essas.
 */
export function useSceneVersions(scene: Scene): { versions: SceneVersion[]; isLocal: (id: string) => boolean } {
  const { repo } = useWorkspace()
  const [autos, setAutos] = useState<SceneVersion[]>([])
  useEffect(() => {
    let alive = true
    const read = () =>
      void repo
        .autoVersionsOf(scene.id)
        .then((list) => alive && setAutos(list))
        .catch(() => undefined)
    read()
    const off = onAutoVersions((id) => id === repo.universeId && read())
    return () => {
      alive = false
      off()
    }
  }, [repo, scene.id])
  return useMemo(() => {
    const own = new Set(scene.versions.map((v) => v.id))
    const local = autos.filter((v) => !own.has(v.id))
    const localIds = new Set(local.map((v) => v.id))
    return { versions: [...scene.versions, ...local].sort((a, b) => b.at.localeCompare(a.at)), isLocal: (id: string) => localIds.has(id) }
  }, [scene.versions, autos])
}
