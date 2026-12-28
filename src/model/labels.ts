import type { Canon, Editorial, KnowledgeState, SceneStatus, SeedStatus, Session } from './schema'

export const KIND_LABEL: Record<string, string> = {
  personagem: 'Personagem',
  lugar: 'Lugar',
  faccao: 'Facção ou casa',
  cultura: 'Cultura',
  religiao: 'Religião',
  magia: 'Sistema de magia',
  artefato: 'Artefato',
  especie: 'Espécie',
  reino: 'Reino ou plano',
  conceito: 'Conceito',
  documento: 'Lenda ou documento',
}

export const KIND_PLURAL: Record<string, string> = {
  personagem: 'Personagens',
  lugar: 'Lugares',
  faccao: 'Facções e casas',
  cultura: 'Culturas',
  religiao: 'Religiões',
  magia: 'Magia',
  artefato: 'Artefatos',
  especie: 'Espécies',
  reino: 'Reinos e planos',
  conceito: 'Conceitos',
  documento: 'Lendas e documentos',
}

export const kindLabel = (kind: string) => KIND_LABEL[kind] ?? kind
export const kindPlural = (kind: string) => KIND_PLURAL[kind] ?? kind

/** "É verdade no mundo?": em palavras simples (os valores guardados continuam os mesmos). */
export const CANON_LABEL: Record<Canon, string> = {
  estabelecido: 'Verdade',
  rumor: 'Rumor',
  lenda: 'Lenda',
  disputado: 'Fontes discordam',
  secreto: 'Segredo',
  falso: 'Mentira',
  desconhecido: 'Ainda não decidi',
}

export const CANON_HINT: Record<Canon, string> = {
  estabelecido: 'É verdade no mundo',
  rumor: 'Circula, mas ninguém confirmou',
  lenda: 'Contada como lenda; pode ou não ser verdade',
  disputado: 'Cada fonte conta de um jeito',
  secreto: 'É verdade, mas escondida',
  falso: 'Mentira ou engano',
  desconhecido: 'Nem você decidiu ainda',
}

/** A ordem das opções: primeiro o que é verdade (às claras ou escondida), depois o que se diz. */
export const CANON_ORDER: Canon[] = ['estabelecido', 'secreto', 'rumor', 'lenda', 'disputado', 'falso', 'desconhecido']

/** "Quão pronta": a ficha (ou o fato) para você. */
export const EDITORIAL_LABEL: Record<Editorial, string> = {
  rascunho: 'Rascunho',
  provisorio: 'Quase pronta',
  definido: 'Pronta',
  'nao-decidido': 'Ainda não decidi',
}

export const SCENE_STATUS_LABEL: Record<SceneStatus, string> = {
  ideia: 'Ideia',
  rascunho: 'Rascunho',
  revisao: 'Em revisão',
  pronta: 'Pronta',
}

export const SEED_STATUS_LABEL: Record<SeedStatus, string> = {
  aberta: 'Solta',
  parcial: 'Solta, com pistas',
  resolvida: 'Amarrada',
  abandonada: 'Deixada em aberto',
}

export const KNOWLEDGE_LABEL: Record<KnowledgeState, string> = {
  sabe: 'Sabe',
  suspeita: 'Suspeita',
  acredita: 'Acredita (sem ser verdade)',
  esqueceu: 'Esqueceu',
}

export const SESSION_STATUS_LABEL: Record<Session['status'], string> = {
  planejada: 'Planejada',
  'em-andamento': 'Em andamento',
  encerrada: 'Encerrada',
}

/** Formata um ano do calendário do universo. */
export function formatYear(year: number | null | undefined, suffix = ''): string {
  if (year === null || year === undefined) return ''
  return suffix ? `${year} ${suffix}` : String(year)
}

/** O papel do personagem na história, como aparece na ficha e na lista. */
export const ROLE_LABEL: Record<import('./schema').StoryRole, string> = {
  protagonista: 'Protagonista',
  antagonista: 'Antagonista',
  secundario: 'Secundário',
  figurante: 'Figurante',
}
