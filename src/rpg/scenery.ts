import { SCENERIES, type GameSystem, type Scenery, type Session, type Universe } from '../model/schema'
import { fold } from '../logic/text'

/*
 * O cenário de cada cena da sessão: o que o mestre escolheu (pintado ou um lugar do mundo com imagem) ou, sem escolha,
 * o que combina com o nome da cena. Ninguém precisa preparar nada para a cena ocupar a tela.
 */
type Beat = Session['beats'][number]

export const SCENERY_LABEL: Record<Scenery, string> = {
  campo: 'Campo',
  floresta: 'Floresta à noite',
  montanha: 'Montanha',
  desfiladeiro: 'Desfiladeiro',
  castelo: 'Castelo',
  cidade: 'Cidade',
  salao: 'Salão',
  caverna: 'Caverna',
  mar: 'Mar',
  neve: 'Neve',
  deserto: 'Deserto',
  espaco: 'Espaço',
}

/**
 * Da mais certeira para a mais vaga: a primeira que aparece no nome da cena manda. Palavra curta fecha com `s?\b`:
 * "nave" não é "navegar", "torre" não é "torrente", "campo" não é "camponês", "mercado" não é "mercador".
 */
const WORDS: [Scenery, RegExp][] = [
  ['espaco', /\b(espaconave|naves?\b|espacial|orbita|planeta|galaxia|asteroide)/],
  ['caverna', /\b(cavern|grutas?\b|minas?\b|tunel|tuneis|masmorra|subterran|criptas?\b|tumbas?\b|esgoto|porao)/],
  ['castelo', /\b(castelos?\b|torres?\b|palacio|fortaleza|tronos?\b|muralha|templos?\b|catedral)/],
  ['desfiladeiro', /\b(desfiladeiro|pontes?\b|abismo|cachoeira|ravina|precipicio)/],
  ['mar', /\b(mar\b|mares\b|naveg|praias?\b|navios?\b|barcos?\b|porto\b|ilhas?\b|cais\b|ondas?\b|rios?\b|lagos?\b|oceano)/],
  ['salao', /\b(tavern|tabern|estalag|bar\b|salao|sala\b|quarto\b|cozinha|biblioteca|lojas?\b|mansao|casa\b)/],
  ['neve', /\b(neve\b|nevasca|nevando|gelo\b|gelad|inverno|glaci)/],
  ['deserto', /\b(desertos?\b|dunas?\b|areias?\b|oasis)/],
  ['cidade', /\b(cidade|ruas?\b|pracas?\b|mercados?\b|vilas?\b|bairro|becos?\b|telhad|aldeia)/],
  ['montanha', /\b(montanh|falesia|penhasco|serra\b|cumes?\b|pico\b)/],
  ['floresta', /\b(florest|bosque|mata\b|arvore|selvas?\b|lobos?\b|noite)/],
  ['campo', /\b(campos?\b|estrada|planicie|fazenda|flor\b|flores\b|trigo\b|viagem)/],
]
const PLAIN: Scenery[] = ['campo', 'floresta', 'montanha', 'desfiladeiro']

/** O cenário que combina com a cena. O nome vale mais que o clima; sem pista nenhuma, um sorteio que não muda. */
export function autoScenery(title: string, mood = ''): Scenery {
  for (const text of [fold(title), fold(mood)]) {
    const hit = WORDS.find(([, re]) => re.test(text))
    if (hit) return hit[0]
  }
  let sum = 0
  for (const c of title) sum = (sum * 31 + c.charCodeAt(0)) % 9973
  return PLAIN[sum % PLAIN.length]
}

/** O que vai atrás da cena. Um lugar secreto (ou que ficou sem imagem) nunca vai: fica o cenário pintado. */
export function beatScenery(u: Pick<Universe, 'entities'>, beat: Pick<Beat, 'title' | 'mood' | 'scenery' | 'placeId'>): { scenery: Scenery; image: string | null } {
  const place = beat.placeId ? u.entities.find((e) => e.id === beat.placeId) : undefined
  return { scenery: beat.scenery ?? autoScenery(beat.title, beat.mood), image: place && place.canon !== 'secreto' ? (place.image ?? null) : null }
}

/** Um cenário que veio de fora (o celular do jogador pode estar numa versão antiga ou mais nova). */
export const knownScenery = (s: string | undefined, title: string, mood: string): Scenery => SCENERIES.find((x) => x === s) ?? autoScenery(title, mood)

/** Os lugares do mundo que podem ser cenário: com imagem e sem segredo. */
export const sceneryPlaces = (u: Pick<Universe, 'entities'>) => u.entities.filter((e) => (e.kind === 'lugar' || e.kind === 'reino') && e.image && e.canon !== 'secreto')

/** O dado do botão do meio: o que o sistema da mesa usa nos testes ("1d20", "2d6"); sem sistema, o d20. */
export function mainDie(system: Pick<GameSystem, 'attributeFormula'> | undefined): string {
  const m = /(\d+)?d(\d+)/.exec(system?.attributeFormula ?? '')
  return m ? `${m[1] ?? 1}d${m[2]}` : '1d20'
}
