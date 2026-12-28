import { CURRENT_SCHEMA_VERSION, savedFileSchema, type SavedFile } from './schema'
import { docText } from './sceneText'

type Data = Record<string, unknown>

/**
 * Cada migração recebe um arquivo na versão N e devolve na versão N + 1.
 * Migrações nunca descartam dados nem trocam IDs existentes.
 */
const migrations: Record<number, (data: Data) => Data> = {
  // v1 → v2: universo ganha fichas, relações, timeline, fatos, RPG etc.;
  // histórias e cenas ganham metadados. Tudo começa vazio.
  1: (data) => {
    const u = data.universe as Data
    return {
      ...data,
      universe: {
        description: '',
        entities: [],
        relations: [],
        events: [],
        facts: [],
        knowledge: [],
        seeds: [],
        groups: [],
        sessions: [],
        revelations: [],
        inbox: [],
        maps: [],
        continuity: [],
        settings: { calendarSuffix: '', dailyWordGoal: 0, ignoredNames: [], calendarMonths: [], fieldTemplates: {} },
        dailyStart: {},
        ...u,
        stories: ((u.stories as Data[]) ?? []).map((s) => ({ synopsis: '', ...s })),
        scenes: ((u.scenes as Data[]) ?? []).map((s) => ({
          synopsis: '',
          status: 'rascunho',
          povId: null,
          placeId: null,
          date: null,
          presentIds: [],
          notes: '',
          versions: [],
          ...s,
        })),
      },
    }
  },
  // v2 → v3: o texto puro da cena (e das versões) deixa de ser gravado; ele sai do documento ao abrir (`withSceneText`).
  // Nada muda no que já existe: o número novo só impede uma versão antiga do app de abrir um arquivo sem o texto.
  2: (data) => data,
}

/** Põe em cada cena (e versão) o texto puro tirado do documento. Vale para qualquer formato: o documento manda. */
function withSceneText(data: Data): Data {
  const u = data.universe as Data
  if (!Array.isArray(u.scenes)) return data
  const fill = (x: unknown) => {
    if (!x || typeof x !== 'object') return x
    const o = x as Data
    return o.doc && typeof o.doc === 'object' ? { ...o, text: docText(o.doc as never) } : o
  }
  const scenes = u.scenes.map((s) => {
    const filled = fill(s) as Data
    return filled && Array.isArray(filled.versions) ? { ...filled, versions: filled.versions.map(fill) } : filled
  })
  return { ...data, universe: { ...u, scenes } }
}

export class MigrationError extends Error {}

export function migrate(raw: unknown): SavedFile {
  if (typeof raw !== 'object' || raw === null) {
    throw new MigrationError('Arquivo salvo inválido: não é um objeto.')
  }

  let data = raw as Data
  let version = data.schemaVersion

  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new MigrationError('Arquivo salvo inválido: versão de formato ausente ou inválida.')
  }
  if (version > CURRENT_SCHEMA_VERSION) {
    throw new MigrationError(
      `Este arquivo foi salvo por uma versão mais nova do Papirus (formato ${version}). ` +
        'Atualize o aplicativo antes de abri-lo.',
    )
  }
  if (typeof data.universe !== 'object' || data.universe === null) {
    throw new MigrationError('Arquivo salvo inválido: universo ausente.')
  }

  while (version < CURRENT_SCHEMA_VERSION) {
    const step = migrations[version]
    if (!step) throw new MigrationError(`Não há migração a partir do formato ${version}.`)
    data = { ...step(data), schemaVersion: version + 1 }
    version += 1
  }

  const result = savedFileSchema.safeParse(withSceneText(data))
  if (!result.success) {
    // Só o primeiro problema, em uma linha: a lista inteira do validador enchia a tela.
    const { issues } = result.error
    const where = issues[0]?.path.join(' › ')
    const more = issues.length > 1 ? ` (e mais ${issues.length - 1})` : ''
    throw new MigrationError(`Arquivo salvo inválido: há dados fora do formato do Papirus, em ${where || 'universo'}${more}.`)
  }
  return result.data
}
