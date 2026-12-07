import { CURRENT_SCHEMA_VERSION, type Scene, type Universe } from './schema'

export type SceneVersion = Scene['versions'][number]

/** O nome das versões que a cena guarda sozinha (uma por dia). Elas ficam no aparelho, fora do universo. */
export const AUTO_VERSION_PREFIX = 'Guardada sozinha'

/** Quantas versões guardadas sozinhas cada cena mantém (as mais novas). */
export const AUTO_VERSIONS_KEPT = 14

export const isAutoVersion = (v: { name?: unknown }) => typeof v.name === 'string' && v.name.startsWith(AUTO_VERSION_PREFIX)

/** A versão como é gravada: sem o texto puro, que sai do documento ao abrir. */
export type StoredVersion = Omit<SceneVersion, 'text'>
export type StoredScene = Omit<Scene, 'text' | 'versions'> & { versions: StoredVersion[] }
export type StoredUniverse = Omit<Universe, 'scenes'> & { scenes: StoredScene[] }

/** O arquivo como é gravado (no aparelho, na nuvem, no backup). Abrir passa por `migrate`, que devolve o texto. */
export interface StoredFile {
  schemaVersion: typeof CURRENT_SCHEMA_VERSION
  revision: number
  universe: StoredUniverse
}

export const storedVersion = ({ text: _text, ...v }: SceneVersion): StoredVersion => v

/**
 * O universo como é gravado: o texto puro de cada cena (uma cópia do documento) fica de fora, e as versões
 * "Guardada sozinha" também (moram no aparelho). Assim cada gravação e cada envio para a nuvem pesa bem menos.
 */
export function storedUniverse(u: Universe): StoredUniverse {
  return {
    ...u,
    scenes: u.scenes.map(({ text: _text, versions, ...s }) => ({ ...s, versions: versions.filter((v) => !isAutoVersion(v)).map(storedVersion) })),
  }
}

export function storedFile(u: Universe, revision = 0): StoredFile {
  return { schemaVersion: CURRENT_SCHEMA_VERSION, revision, universe: storedUniverse(u) }
}
