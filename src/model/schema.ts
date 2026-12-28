import { z } from 'zod'

/** Versão atual do formato salvo. Toda mudança de formato exige uma migração em `migrations.ts`. */
export const CURRENT_SCHEMA_VERSION = 3

const id = z.string().min(1)
const ref = id.nullable()
const timestamps = { createdAt: z.string(), updatedAt: z.string() }

/** Natureza da informação dentro do universo. */
export const CANON_STATES = [
  'estabelecido',
  'rumor',
  'lenda',
  'disputado',
  'secreto',
  'falso',
  'desconhecido',
] as const
export const canonSchema = z.enum(CANON_STATES)

/** Maturidade do conteúdo para o autor; independente do canon. */
export const EDITORIAL_STATES = ['rascunho', 'provisorio', 'definido', 'nao-decidido'] as const
export const editorialSchema = z.enum(EDITORIAL_STATES)

/**
 * Documento de uma cena no formato JSON do editor (ProseMirror/TipTap).
 * Validamos apenas a forma mínima; o conteúdo interno pertence ao editor.
 */
export const sceneDocSchema = z.looseObject({
  type: z.literal('doc'),
  content: z.array(z.looseObject({ type: z.string() })).optional(),
})

/** Data narrativa: ano do calendário do universo e, opcionalmente, o dia. */
export const narrativeDateSchema = z.object({
  year: z.number(),
  day: z.number().nullable(),
})

/** Modelos de estrutura para o Mapa: só um guia, nunca uma regra. */
export const STORY_STRUCTURES = ['livre', 'tres-atos', 'save-the-cat', 'jornada'] as const

export const storySchema = z.object({
  id,
  title: z.string(),
  synopsis: z.string(),
  /** Como o Mapa divide a história: livre, três atos, Save the Cat ou Jornada do herói. */
  structure: z.enum(STORY_STRUCTURES).default('livre'),
  /** A coleção a que o livro pertence (uma casa só). Sem valor: solto, fora de coleção. */
  collectionId: z.string().optional(),
  ...timestamps,
})

/** Uma coleção de livros do universo (ex.: "Tales of Papilio"). Pode estar dentro de outra (`parentId`). */
export const collectionSchema = z.object({
  id,
  name: z.string(),
  parentId: z.string().optional(),
})

/** Como a cena termina para quem a vive (o autor marca; o app não julga o texto). */
export const SCENE_SHIFTS = ['', 'melhor', 'pior', 'igual'] as const

export const SCENE_STATUSES = ['ideia', 'rascunho', 'revisao', 'pronta'] as const

export const sceneSchema = z.object({
  id,
  title: z.string(),
  /** `null` = cena solta, sem história. */
  storyId: ref,
  /** Ordem dentro da história (ou entre as cenas soltas). */
  order: z.number(),
  doc: sceneDocSchema,
  /** Projeção em texto puro do documento, usada em busca e detecção. Só na memória: não é gravada (sai do documento ao abrir). */
  text: z.string(),
  synopsis: z.string(),
  status: z.enum(SCENE_STATUSES),
  /** Quando ficou pronta (o app anota ao mudar o estado; sai se deixar de estar pronta). */
  doneAt: z.string().optional().catch(undefined),
  povId: ref,
  placeId: ref,
  date: narrativeDateSchema.nullable(),
  /** Elenco presente na cena, registrado pelo autor. */
  presentIds: z.array(id),
  notes: z.string(),
  /** O cartão da cena (cena e sequela, de Dwight Swain): quem quer o quê, o que atrapalha, como termina. */
  want: z.string().default(''),
  obstacle: z.string().default(''),
  outcome: z.string().default(''),
  /** Termina melhor, pior ou igual (vazio = não marcado). */
  shift: z.enum(SCENE_SHIFTS).default(''),
  /** Versões guardadas do texto, para comparar e voltar atrás. */
  versions: z
    .array(z.object({ id, name: z.string(), at: z.string(), doc: sceneDocSchema, text: z.string() }))
    .default([]),
  /** Comentários do autor presos a trechos do texto (marca `comment` no documento). */
  comments: z
    .array(z.object({ id, text: z.string(), quote: z.string(), resolved: z.boolean(), at: z.string() }))
    .default([]),
  ...timestamps,
})

/** Tipos de ficha. O autor também pode usar tipos próprios (texto livre). */
export const ENTITY_KINDS = [
  'personagem',
  'lugar',
  'faccao',
  'cultura',
  'religiao',
  'magia',
  'artefato',
  'especie',
  'reino',
  'conceito',
  /** Lendas e documentos: textos de dentro do mundo (lenda, carta, decreto, canção, profecia). */
  'documento',
] as const

/** Tipos de referência de uma ficha: imagem, link, trecho (citação) ou outra obra (personagem, pessoa, filme). */
export const REF_KINDS = ['imagem', 'link', 'trecho', 'obra'] as const

/** Que tipo de valor um campo guarda: texto livre, número, ano do calendário ou outra ficha. */
export const FIELD_TYPES = ['texto', 'numero', 'ano', 'ficha'] as const

export const entityFieldSchema = z.object({
  key: z.string(),
  value: z.string(),
  /** Sem tipo é texto (fichas antigas). */
  type: z.enum(FIELD_TYPES).optional(),
  /** Campo do tipo ficha: para qual ficha ele aponta ("Mãe: Ilsa"). */
  ref: z.string().nullable().optional(),
  /** Exceção à regra: muda (ou tira, se vazio) o que a ficha herdaria ("este ciborgue sente frio"). */
  exception: z.boolean().optional(),
})

/** Uma lista de uma ficha ("Raças", "Membros"): quem entra vira uma ligação com o id dela. */
export const entityListSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Que tipos de ficha entram (vazio: qualquer um). */
  accepts: z.array(z.string()).default([]),
  /** O que todos da lista têm: passa para a ficha de cada um. */
  shared: z.array(z.object({ key: z.string(), value: z.string() })).default([]),
  /** Lista de uma opção do "Quem é" (o id do item que ela define): quem está nela é assim. */
  definer: z.string().optional(),
})

/** O papel de um personagem na história (opcional). */
export const STORY_ROLES = ['protagonista', 'antagonista', 'secundario', 'figurante'] as const
export type StoryRole = (typeof STORY_ROLES)[number]

export const entitySchema = z.object({
  id,
  kind: z.string().min(1),
  name: z.string(),
  /** Outros nomes, títulos, epítetos e identidades pelas quais a entidade aparece. */
  aliases: z.array(z.string()),
  summary: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  canon: canonSchema,
  editorial: editorialSchema,
  /** Lugar ou entidade que contém esta (cidade dentro de reino, etc.). */
  parentId: ref,
  /** Início e fim da existência (nascimento/fundação e morte/queda), em anos do universo. */
  startYear: z.number().nullable(),
  endYear: z.number().nullable(),
  fields: z.array(entityFieldSchema),
  /** Retrato ou imagem da ficha ("img:…"). */
  image: z.string().nullable().optional(),
  /** As listas desta ficha (Raças, Criaturas, Membros…). */
  lists: z.array(entityListSchema).optional(),
  /** Fica fora da wiki do mundo, sem ser segredo (o nome pode aparecer no texto de outras fichas). */
  wikiHidden: z.boolean().optional(),
  /**
   * O leitor só conhece esta ficha a partir de uma cena (a espécie secreta, o vilão de verdade), mesmo que
   * ela seja citada antes. Sem isso, ela entra na primeira cena em que aparece.
   */
  reveal: z.object({ sceneId: z.string() }).optional().catch(undefined),
  /**
   * Os blocos da página da ficha, na ordem escolhida (como no Notion). Sem isso, a ficha usa a ordem padrão do
   * tipo dela. Os blocos de dados (Quem é, campos, ligações…) só mostram o que já está na ficha; os de conteúdo
   * (nota, citação, galeria) guardam o que têm aqui.
   */
  blocks: z
    .array(
      z.object({
        id: z.string(),
        type: z.string(),
        /** Bloco de dados que a pessoa tirou da página (os dados continuam na ficha). */
        hidden: z.boolean().optional(),
        title: z.string().optional(),
        text: z.string().optional(),
        /** Citação: a cena de onde veio. */
        sceneId: z.string().nullable().optional(),
        /** Galeria: as imagens. */
        images: z.array(z.string()).optional(),
      }),
    )
    .optional()
    .catch(undefined),
  /**
   * Poderes (numa ficha de sistema de magia): a árvore. Cada nó pede outros antes (todos), pode ter um custo ou
   * condição e pode vir de nascença para quem é de uma ficha (uma espécie, uma linhagem, um clã).
   */
  nodes: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        summary: z.string().optional(),
        requires: z.array(z.string()).default([]),
        cost: z.string().optional(),
        innate: z.array(z.string()).optional(),
      }),
    )
    .optional()
    .catch(undefined),
  /** Os poderes que esta ficha aprende, e em que cena (sem cena: desde o começo). */
  learned: z
    .array(z.object({ systemId: z.string(), nodeId: z.string(), sceneId: z.string().nullable().optional() }))
    .optional()
    .catch(undefined),
  /**
   * Referências: o que inspirou a ficha (imagem, link, trecho, personagem de outra obra), com o que se pegou de
   * cada uma e o que ela não é. Só do autor: nunca vai para wiki, leitor ou link de leitura.
   */
  refs: z
    .array(
      z.object({
        id: z.string(),
        kind: z.enum(REF_KINDS).catch('trecho'),
        title: z.string().default(''),
        image: z.string().nullable().default(null),
        url: z.string().default(''),
        text: z.string().default(''),
        /** O que se pegou daqui (aparência, voz…). */
        took: z.array(z.string()).default([]),
        /** O que não é (para não copiar demais). */
        notThis: z.string().default(''),
      }),
    )
    .optional()
    .catch(undefined),
  /**
   * As fases: como a ficha muda ao longo da história. Cada fase vale a partir de uma cena e guarda só o que
   * muda (o resto vem de antes), com o porquê. A ficha "de base" é como ela começa.
   */
  phases: z
    .array(
      z.object({
        id: z.string(),
        /** A cena em que começa; null = planejada (ainda sem cena: só o autor vê). */
        sceneId: z.string().nullable().catch(null),
        /** Planejada: quando, em texto livre ("Livro 2", "depois da guerra"). */
        when: z.string().optional().catch(undefined),
        /** Nome curto da fase ("General", "Depois da queda"). */
        name: z.string().default(''),
        /** Por quê: o que aconteceu. */
        cause: z.string().default(''),
        /** O nome pelo qual é conhecido a partir daqui (vazio = o mesmo). */
        nameNow: z.string().default(''),
        /** O resumo a partir daqui (vazio = o mesmo). */
        summary: z.string().default(''),
        /** Retrato a partir daqui (vazio = o mesmo). */
        image: z.string().nullable().default(null),
        /** Os campos que mudam, pela chave (os outros ficam como estavam). */
        fields: z.array(z.object({ key: z.string(), value: z.string() })).default([]),
      }),
    )
    .optional()
    .catch(undefined),
  /**
   * "No jogo" (espécies, culturas e origens): traços e modificadores para a Mesa, separados da história.
   * Os modificadores são pela sigla do atributo ("FOR": 2), para valer em qualquer sistema com a mesma sigla.
   */
  game: z.object({ traits: z.array(z.string()).default([]), mods: z.record(z.string(), z.number()).default({}) }).optional(),
  /**
   * O idioma de um povo ou cultura (e de qualquer opção do "Quem é"): as sílabas com que se montam nomes ("kar-" só no
   * começo, "-dor" só no fim), como ele soa e um exemplo. O "Sugerir nomes" usa as sílabas.
   */
  language: z
    .object({
      syllables: z.array(z.string()).default([]),
      sounds: z.string().default(''),
      example: z.string().default(''),
      /** Mini dicionário: palavra no idioma → o que quer dizer. */
      words: z.array(z.object({ word: z.string(), meaning: z.string() })).optional().catch(undefined),
      /** Como se fecha um nome de lugar ("-heim") e como começa o de família ("Mac ", "de "). */
      placeEnding: z.string().optional().catch(undefined),
      familyPrefix: z.string().optional().catch(undefined),
    })
    .optional()
    .catch(undefined),
  /** Personagem: protagonista, antagonista, secundário ou figurante. Um valor desconhecido (de outra versão) vira vazio. */
  role: z.enum(STORY_ROLES).optional().catch(undefined),
  /**
   * O papel por livro (id da história → papel), para quem muda de papel numa série: secundário no livro 1 e protagonista
   * no 2. Opcional: sem marcação, vale o papel geral (`role`). Um valor desconhecido é ignorado ao ler.
   */
  bookRoles: z.record(z.string(), z.string()).optional().catch(undefined),
  /** Os livros desta ficha, escolhidos à mão (além dos livros em que ela aparece no texto). */
  books: z.array(z.string()).optional().catch(undefined),
  /** Cultura: as festas de todo ano (mês e dia no calendário do mundo, se houver). */
  feasts: z
    .array(z.object({ id: z.string(), name: z.string(), month: z.number().int().optional(), day: z.number().int().optional(), about: z.string().default('') }))
    .optional()
    .catch(undefined),
  ...timestamps,
})

export const RELATION_SCOPES = ['geral', 'periodo', 'historia', 'cenas'] as const

/** Quando uma relação vale: sempre, num intervalo de anos, numa história/arco ou em cenas específicas. */
export const relationScopeSchema = z.object({
  kind: z.enum(RELATION_SCOPES),
  fromYear: z.number().nullable(),
  toYear: z.number().nullable(),
  storyIds: z.array(id),
  sceneIds: z.array(id),
})

export const relationSchema = z.object({
  id,
  fromId: id,
  toId: id,
  /** Tipo livre: "irmão de", "serve a", "rival de"… */
  type: z.string(),
  note: z.string(),
  canon: canonSchema,
  /**
   * Quem está por trás ou junto, com o papel em texto livre:
   * "Luan envenenou João, a mando de José" → via = [{ José, "a mando de" }].
   */
  via: z.array(z.object({ entityId: id, role: z.string() })).default([]),
  scope: relationScopeSchema.default({ kind: 'geral', fromYear: null, toYear: null, storyIds: [], sceneIds: [] }),
  /** Ligação de lista: em que lista da ficha de destino esta ficha está ("Membros" do clã). */
  listId: z.string().optional(),
  /** O papel dentro da lista: "líder", "rainha". */
  role: z.string().optional(),
  /**
   * O leitor só descobre esta ligação numa cena (a espécie verdadeira, o pai de verdade). Até lá, vê a
   * máscara: outra ficha no lugar (outra espécie, outro pai) ou nada. Sem isso, vale desde o começo.
   */
  reveal: z
    .object({ sceneId: z.string(), maskId: z.string().nullable().default(null) })
    .optional()
    .catch(undefined),
  ...timestamps,
})

export const eventSchema = z.object({
  id,
  title: z.string(),
  /** `era` desenha uma faixa na Timeline. */
  kind: z.enum(['evento', 'era']),
  year: z.number(),
  endYear: z.number().nullable(),
  description: z.string(),
  entityIds: z.array(id),
  placeId: ref,
  importance: z.number().int().min(1).max(3),
  canon: canonSchema,
  /** Os eventos que causaram este ("a guerra causou a fome"): setas na Linha do tempo em faixas. */
  causes: z.array(id).optional().catch(undefined),
  ...timestamps,
})

/** Um fato capturado: sujeito · relação · valor, com a fonte no texto. */
export const factSchema = z.object({
  id,
  subjectId: ref,
  predicate: z.string(),
  /** Valor como texto livre, ou uma ficha (`objectId`). */
  value: z.string(),
  objectId: ref,
  /** Quem afirma. `null` = narrador/autor. */
  speakerId: ref,
  sourceSceneId: ref,
  quote: z.string(),
  canon: canonSchema,
  editorial: editorialSchema,
  note: z.string(),
  ...timestamps,
})

export const KNOWLEDGE_STATES = ['sabe', 'suspeita', 'acredita', 'esqueceu'] as const

/** O que um personagem ou grupo sabe, suspeita ou acredita. */
export const knowledgeSchema = z.object({
  id,
  holderId: id,
  factId: id,
  state: z.enum(KNOWLEDGE_STATES),
  /** A partir de qual cena. `null` = desde sempre. */
  sinceSceneId: ref,
  note: z.string(),
  ...timestamps,
})

export const SEED_STATUSES = ['aberta', 'parcial', 'resolvida', 'abandonada'] as const

export const seedSchema = z.object({
  id,
  kind: z.enum(['semente', 'misterio']),
  title: z.string(),
  description: z.string(),
  status: z.enum(SEED_STATUSES),
  /** Quando foi resolvida (o app anota ao mudar o estado; sai se voltar a ficar aberta). */
  doneAt: z.string().optional().catch(undefined),
  setupSceneId: ref,
  payoffSceneId: ref,
  entityIds: z.array(id),
  clues: z.array(z.object({ id, text: z.string(), sceneId: ref })),
  ...timestamps,
})

/** Os jeitos de iniciativa: cada um rola; heróis contra inimigos; quem agiu escolhe o próximo. */
export const INITIATIVE_MODES = ['classica', 'lados', 'pipoca'] as const

/** Como a luta aparece: os rostos de quem age e dos alvos, ou o tabuleiro de quadrados. */
export const FIGHT_VIEWS = ['rostos', 'grade'] as const
/** O chão do tabuleiro. */
export const FLOORS = ['grama', 'pedra', 'madeira', 'areia', 'neve', 'agua', 'caverna'] as const
/** O que se põe no tabuleiro. */
export const THINGS = ['arvore', 'pedra', 'parede', 'porta', 'agua', 'fogo'] as const

export const groupSchema = z.object({
  id,
  name: z.string(),
  /** Sistema de jogo da mesa. `null` = sem sistema. */
  systemId: ref.default(null),
  /** Mostrar as fichas dos personagens dos jogadores no Codex da mesa. */
  showSheetsInCodex: z.boolean().default(true),
  /** Tema da mesa (cores por gênero), escolhido pelo mestre. `null` (e "nenhum", guardado antes) = as cores do tema de cada pessoa. */
  theme: z.string().nullable().default(null),
  /** Codex ao vivo: id público (vai no link) e chave secreta do mestre. `null` = não compartilha. */
  share: z.object({ id, key: z.string() }).nullable().default(null),
  /** Como a mesa faz a iniciativa: cada um rola (clássica), por lados ou pipoca. */
  initiativeMode: z.enum(INITIATIVE_MODES).default('classica'),
  /**
   * Relógios de progresso (como os de Blades in the Dark): "A guarda chega", 2 de 4.
   * Ficam na mesa, de uma sessão para a outra; os escondidos só o mestre vê.
   */
  clocks: z.array(z.object({ id, name: z.string(), size: z.number().int().min(2).max(12), filled: z.number().int().min(0), hidden: z.boolean().default(false) })).default([]),
  /** Como a mesa vê a luta: só os rostos ou o tabuleiro. Sem valor, ainda não escolheu. */
  fightView: z.enum(FIGHT_VIEWS).optional().catch(undefined),
  /** As regras do tabuleiro: quanto vale o quadrado, quantos se anda por vez, se vale na diagonal e se há limite. */
  grid: z
    .object({ step: z.number().positive(), unit: z.string(), move: z.number().int().positive(), diagonal: z.boolean(), free: z.boolean() })
    .optional()
    .catch(undefined),
  /** A cara das peças: por ficha, por inimigo pronto ou, para os avulsos, pelo nome. */
  pieces: z
    .record(z.string(), z.object({ color: z.string().optional(), size: z.number().int().min(1).max(4).optional(), move: z.number().int().positive().optional() }))
    .optional()
    .catch(undefined),
  ...timestamps,
})

/** Como o resultado de uma rolagem é lido. */
export const RESOLUTION_MODES = ['total', 'sucessos', 'abaixo'] as const
/** Como um atributo vira modificador. */
export const MODIFIER_RULES = ['nenhum', 'direto', 'd20'] as const

/**
 * Sistema de jogo editável: atributos, recursos, perícias, fórmulas de rolagem e
 * condições. Pode nascer de um modelo pronto ou do zero.
 */
export const gameSystemSchema = z.object({
  id,
  name: z.string(),
  /** Modelo de origem, só para referência. */
  template: z.string().nullable(),
  attributes: z.array(
    z.object({ id, abbr: z.string(), name: z.string(), default: z.number(), min: z.number(), max: z.number() }),
  ),
  modifierRule: z.enum(MODIFIER_RULES),
  resources: z.array(z.object({ id, abbr: z.string(), name: z.string(), default: z.number() })),
  skills: z.array(z.object({ id, name: z.string(), attributeId: ref })),
  /** Fórmulas com marcadores: {atr}, {mod}, {per}, {SIGLA}, {mod:SIGLA}. */
  skillFormula: z.string(),
  attributeFormula: z.string(),
  initiativeFormula: z.string(),
  resolution: z.enum(RESOLUTION_MODES),
  /** No modo "sucessos": valor mínimo de um dado para contar como sucesso. */
  successTarget: z.number().int(),
  /** Zero (ou menos) dados vira "rola 2 e fica com o pior". */
  zeroDiceRule: z.boolean(),
  conditions: z.array(z.string()),
  /** Campos de texto da ficha: classe, origem, trilha… */
  fields: z.array(z.string()),
  /**
   * Graus de treino das perícias ("Treinado" +5, "Veterano" +10…): na ficha, escolher um grau põe o número dele na
   * perícia. "Sem treino" (0) vem sempre. Opcional: sistemas antigos e sem graus continuam só com o número.
   */
  skillGrades: z.array(z.object({ name: z.string(), bonus: z.number() })).optional(),
  /** Partes da mesa que este sistema usa. */
  features: z.object({
    initiative: z.boolean(),
    resources: z.boolean(),
    conditions: z.boolean(),
    rollLog: z.boolean(),
  }),
  ...timestamps,
})

/** Ficha de jogo de um personagem de jogador ou NPC, ligada (ou não) a uma ficha do mundo. */
/** Um ataque pronto: bônus do teste, dano e margem de crítico (o mesmo das fichas). */
const attackSchema = z.object({
  id,
  name: z.string(),
  bonus: z.number(),
  damage: z.string(),
  critical: z.string(),
  /** Até quantos quadrados alcança no tabuleiro; sem dizer, o app deduz pelo nome (`rpg/board.ts`). */
  reach: z.number().int().positive().optional().catch(undefined),
})

export const sheetSchema = z.object({
  id,
  name: z.string(),
  role: z.enum(['pj', 'npc']),
  player: z.string(),
  entityId: ref,
  groupId: ref,
  systemId: ref,
  attributes: z.record(z.string(), z.number()),
  resources: z.record(z.string(), z.object({ current: z.number(), max: z.number() })),
  skills: z.record(z.string(), z.number()),
  conditions: z.array(z.string()),
  fields: z.record(z.string(), z.string()),
  notes: z.string(),
  /** Retrato do personagem ("img:…"). Sem retrato próprio, vale o da ficha do mundo ligada. */
  image: z.string().nullable().optional(),
  /**
   * Bônus que vêm do mundo (a espécie, a cultura…): somados ao atributo e mostrados à vista.
   * O Papirus mantém isto em dia a partir das fichas ligadas; `bonusesOff` desliga nesta ficha.
   */
  bonuses: z.array(z.object({ sourceId: z.string(), name: z.string(), attrs: z.record(z.string(), z.number()), traits: z.array(z.string()) })).optional(),
  bonusesOff: z.boolean().optional(),
  /** Ataques: bônus do teste, dano (dados, pode usar {FOR}…) e margem de crítico ("19/x2"). */
  attacks: z.array(attackSchema).default([]),
  /** Poderes, magias e habilidades, com custo no recurso de mana/esforço. */
  abilities: z.array(z.object({ id, name: z.string(), cost: z.number(), text: z.string() })).default([]),
  /** O que o personagem carrega. */
  inventory: z.array(z.object({ id, name: z.string(), qty: z.number() })).default([]),
  ...timestamps,
})

/** Inimigo pronto (bestiário): entra na iniciativa quantas vezes for preciso, já com vida, Defesa e ataques. */
export const monsterSchema = z.object({
  id,
  name: z.string(),
  hp: z.number().int(),
  defense: z.number().nullable(),
  /** Bônus de iniciativa (soma ao d20). */
  initiative: z.number().int(),
  attacks: z.array(attackSchema).default([]),
  notes: z.string().default(''),
  /** A ficha do Mundo de onde veio (uma espécie, uma criatura): o inimigo herda o "No jogo" dela e fica em dia. */
  entityId: ref.optional(),
  /** O tipo ("fera", "morto-vivo", "goblinoide") e o nível (ou ND), para achar no bestiário. Opcionais. */
  type: z.string().optional(),
  level: z.number().int().nullable().optional(),
  /** O que vem do "No jogo" da ficha do Mundo: traços (aparecem na iniciativa) e modificadores pela sigla ("FOR": 2). */
  traits: z.array(z.string()).optional(),
  mods: z.record(z.string(), z.number()).optional(),
  ...timestamps,
})

/** Tabela aleatória do mestre: nomes, rumores, encontros… */
export const randomTableSchema = z.object({
  id,
  name: z.string(),
  entries: z.array(z.string()),
  ...timestamps,
})

/** O terreno de um tabuleiro: o da luta de agora e os guardados. */
const terrain = {
  w: z.number().int().min(4).max(24),
  h: z.number().int().min(4).max(24),
  floor: z.enum(FLOORS).catch('grama'),
  /** Uma imagem no lugar do chão (o mapa desenhado no papel). */
  image: z.string().nullable().optional(),
  things: z.array(z.object({ x: z.number().int(), y: z.number().int(), kind: z.enum(THINGS).catch('pedra'), block: z.boolean() })),
  /** Os quadrados que os jogadores ainda não veem. */
  dark: z.array(z.object({ x: z.number().int(), y: z.number().int() })).optional().catch(undefined),
}

/** Um tabuleiro guardado, para usar de novo: montado no preparo ou guardado no meio da luta. */
export const savedBoardSchema = z.object({
  id,
  name: z.string(),
  ...terrain,
  /** O lugar do mundo: a luta numa cena desse lugar já começa nele. */
  placeId: z.string().nullable().optional(),
  ...timestamps,
})

export const SESSION_STATUSES = ['planejada', 'em-andamento', 'encerrada'] as const
/** Cada personagem de jogador numa sessão: joga, o mestre conduz ou fica de fora. */
/** Os cenários pintados da sessão ao vivo (`ui/Cenario.tsx`). */
export const SCENERIES = ['campo', 'floresta', 'montanha', 'desfiladeiro', 'castelo', 'cidade', 'salao', 'caverna', 'mar', 'neve', 'deserto', 'espaco'] as const
export type Scenery = (typeof SCENERIES)[number]

export const SESSION_ATTENDANCE = ['joga', 'mestre', 'fora'] as const
/** O tom do aviso do mestre: notícia, perigo ou mistério. */
export const NOTICE_TONES = ['aviso', 'perigo', 'misterio'] as const


/** O que o mestre pede para rolar: uma perícia, um atributo ou uma rolagem livre. */
export const REQUEST_KINDS = ['pericia', 'atributo', 'livre', 'iniciativa'] as const

export const sessionSchema = z.object({
  id,
  number: z.number().int(),
  title: z.string(),
  /** Data real da sessão de jogo (AAAA-MM-DD). */
  playedOn: z.string(),
  groupId: ref,
  status: z.enum(SESSION_STATUSES),
  prep: z.string(),
  log: z.array(
    z.object({ id, at: z.string(), text: z.string(), kind: z.enum(['nota', 'rolagem']).default('nota') }),
  ),
  initiative: z.array(
    z.object({
      id,
      name: z.string(),
      value: z.number(),
      hp: z.string(),
      note: z.string(),
      /** Ficha de jogo ligada, para recursos e condições. */
      sheetId: ref.default(null),
      /** Defesa (ou CA) de quem não tem ficha, para saber se um ataque acerta. */
      defense: z.number().nullable().default(null),
      /** Ataques de quem não tem ficha (vindos do bestiário): a um toque na vez dele. */
      attacks: z.array(attackSchema).default([]),
      /** O inimigo pronto de onde veio. */
      monsterId: ref.default(null),
      /** Condições de quem não tem ficha (quem tem ficha usa as da ficha). */
      conditions: z.array(z.string()).default([]),
      /** Já tem iniciativa (o jogador ainda rolando no celular fica `false`). */
      rolled: z.boolean().default(true),
    }),
  ),
  /**
   * O combate: '' (sem combate, ou um antigo já em turnos), 'iniciativa' (os jogadores
   * estão rolando) ou 'turnos' (a ordem está definida).
   */
  fight: z.enum(['', 'iniciativa', 'turnos']).default(''),
  /** O jeito de iniciativa deste combate (fica fixo até ele acabar). */
  fightMode: z.enum(INITIATIVE_MODES).default('classica'),
  /** A cena em que a luta de agora começou: trocar de cena no meio não muda o terreno nem de quem são os inimigos. */
  fightBeatId: z.string().nullable().optional(),
  /** O tabuleiro da luta (`rpg/board.ts`). Sem ele, vale o que combina com a cena; a posição que falta, o app escolhe. */
  board: z
    .object({
      /** A cena em que foi montado: outra luta na mesma cena reaproveita o terreno. */
      beatId: z.string().nullable(),
      ...terrain,
      /** Onde está cada um (pelo id na iniciativa). */
      at: z.record(z.string(), z.object({ x: z.number().int(), y: z.number().int() })),
      /** Quanto cada um já andou na rodada, e de onde saiu (para voltar o passo). */
      walk: z.record(z.string(), z.object({ round: z.number().int(), x: z.number().int(), y: z.number().int(), used: z.number() })),
    })
    .optional()
    .catch(undefined),
  /** Por lados: o que cada lado tirou (quem tirou mais age primeiro em cada rodada). */
  sides: z.object({ heroes: z.number(), foes: z.number() }).nullable().default(null),
  /** Por lados e pipoca: quem age agora (na vez dos heróis, `null` = o grupo escolhe). */
  turnId: ref.default(null),
  /** Por lados e pipoca: quem já agiu nesta rodada. */
  acted: z.array(z.string()).default([]),
  /** “Nesta sessão”: as fichas (NPCs, lugares, facções…) e as pistas que o mestre quer à mão (auditoria 26, Rafa). */
  cast: z.array(z.string()).optional().catch(undefined),
  seedIds: z.array(z.string()).optional().catch(undefined),
  /** O início forte da sessão: a primeira cena, já com algo acontecendo. */
  strongStart: z.string().default(''),
  /** As cenas possíveis da sessão (o roteiro do mestre), para riscar ao jogar. */
  beats: z
    .array(
      z.object({
        id,
        title: z.string(),
        mood: z.string().default(''),
        done: z.boolean().default(false),
        /** O cenário pintado atrás da cena; sem escolha, o app escolhe pelo nome dela (`rpg/scenery.ts`). */
        scenery: z.enum(SCENERIES).optional().catch(undefined),
        /** Um lugar do mundo com imagem, no lugar do cenário pintado. */
        placeId: z.string().optional().catch(undefined),
        /** O tabuleiro guardado que esta cena usa (`boards`). Sem escolha, o do lugar dela ou o que combina com o cenário. */
        boardId: z.string().optional().catch(undefined),
        /** Quem entra na luta desta cena: inimigos prontos, e quantos de cada. */
        foes: z.array(z.object({ monsterId: z.string(), count: z.number().int().positive() })).optional().catch(undefined),
        /** Já houve luta nesta cena: os inimigos marcados não entram de novo. */
        fought: z.boolean().optional().catch(undefined),
      }),
    )
    .default([]),
  /** A cena que está acontecendo agora (os celulares mostram no alto). */
  beatId: ref.default(null),
  /** Quando a sessão começou (a abertura e o tempo de jogo contam daí). */
  startedAt: z.string().nullable().default(null),
  /** Quando ela terminou (para o tempo de jogo na estrada do grupo). */
  endedAt: z.string().optional().catch(undefined),
  /** Onde o grupo parou no fim da sessão: o ponto dela na estrada do grupo. */
  placeId: z.string().nullable().optional().catch(undefined),
  /** Estrelas e desejos: do que cada um gostou e o que quer ver na próxima. */
  voices: z
    .array(z.object({ id, kind: z.enum(['estrela', 'desejo']), who: z.string(), text: z.string() }))
    .optional()
    .catch(undefined),
  /**
   * Quem joga nesta sessão, por ficha de personagem de jogador: joga (o padrão), o mestre
   * conduz (vira NPC por esta sessão) ou fica de fora.
   */
  attendance: z.record(z.string(), z.enum(SESSION_ATTENDANCE)).default({}),
  /** Os avisos do mestre para a mesa, na hora: aparecem na tela de cada celular. */
  notices: z.array(z.object({ id, at: z.string(), text: z.string(), tone: z.enum(NOTICE_TONES) })).default([]),
  /** Testes que o mestre pediu aos jogadores, e o que cada um tirou. */
  requests: z
    .array(
      z.object({
        id,
        at: z.string(),
        kind: z.enum(REQUEST_KINDS),
        /** "Percepção", "Força", ou o nome da rolagem livre. */
        name: z.string(),
        /** Só na rolagem livre: o que rolar ("1d20", "2d6"). */
        expression: z.string().default(''),
        /** A dificuldade, que só o mestre vê (nos sistemas de sucessos, quantos são precisos). */
        dc: z.number().nullable().default(null),
        /** Para quem (fichas); vazio = todos que jogam nesta sessão. */
        sheetIds: z.array(z.string()).default([]),
        results: z
          .array(
            z.object({
              sheetId: z.string(),
              total: z.number(),
              verdict: z.string().nullable(),
              pass: z.boolean().nullable(),
              by: z.enum(['jogador', 'mestre']),
              at: z.string(),
            }),
          )
          .default([]),
        open: z.boolean().default(true),
      }),
    )
    .default([]),
  /** Condições com duração: acabam sozinhas quando começa a rodada `until`. */
  effects: z.array(z.object({ id, entryId: z.string(), name: z.string(), until: z.number().int() })).default([]),
  /** Quando a sessão acontece no mundo (o ano do calendário do universo), para entrar na Linha do tempo. */
  worldYear: z.number().nullable().default(null),
  /** O resumo da sessão para os jogadores (o diário da campanha no Codex). */
  recap: z.string().default(''),
  recapShared: z.boolean().default(false),
  /** Posição na ordem de iniciativa e número da rodada. */
  turn: z.number().int().nonnegative().default(0),
  round: z.number().int().positive().default(1),
  ...timestamps,
})

/** Algo revelado a um grupo de jogadores: uma ficha (nome ou ficha completa) ou um fato. */
export const revelationSchema = z.object({
  id,
  groupId: id,
  /**
   * O que foi revelado: uma ficha, um fato, um evento da timeline, uma pista de
   * mistério, um mapa (só a imagem) ou um marcador de mapa.
   */
  target: z.enum(['entidade', 'fato', 'evento', 'pista', 'mapa', 'marcador', 'relacao']),
  targetId: id,
  /** Para fichas: revelar só o nome, o resumo, ou também a descrição. */
  depth: z.enum(['nome', 'resumo', 'completo']),
  sessionId: ref,
  ...timestamps,
})

export const inboxItemSchema = z.object({
  id,
  text: z.string(),
  source: z.enum(['captura', 'arquivo', 'sessao']),
  sourceName: z.string(),
  status: z.enum(['aberto', 'processado', 'arquivado']),
  ...timestamps,
})

/** Tipos de rota no mapa. */
export const ROUTE_KINDS = ['estrada', 'trilha', 'rio', 'mar'] as const

export const atlasMapSchema = z.object({
  id,
  name: z.string(),
  image: z.string(),
  width: z.number(),
  height: z.number(),
  pins: z.array(
    z.object({ id, entityId: id, x: z.number(), y: z.number(), label: z.string() }),
  ),
  /**
   * Mapa político: regiões pintadas (fronteiras), cada uma de uma ficha (reino, facção, lugar).
   * Pontos de 0 a 1, como os marcadores. Com anos, a região só vale nesse período (Máquina do tempo).
   */
  regions: z
    .array(
      z.object({
        id,
        entityId: id,
        points: z.array(z.tuple([z.number(), z.number()])),
        fromYear: z.number().nullable().default(null),
        toYear: z.number().nullable().default(null),
      }),
    )
    .optional(),
  /** Rotas entre dois marcadores: estrada, trilha, rio ou mar, e quantos dias leva a pé (sem número, sai da escala). */
  routes: z
    .array(
      z.object({
        id,
        from: id,
        to: id,
        kind: z.enum(ROUTE_KINDS).catch('estrada'),
        days: z.number().nonnegative().nullable().default(null),
      }),
    )
    .optional()
    .catch(undefined),
  /** Escala: quantos dias a pé de uma ponta à outra do mapa (na largura). */
  widthDays: z.number().positive().optional().catch(undefined),
  ...timestamps,
})

export const CONTINUITY_ANSWERS = ['erro', 'intencional', 'explicacao', 'depois'] as const

export const continuityAnswerSchema = z.object({
  /** Assinatura da pergunta (tipo + cenas + ficha). */
  key: z.string(),
  answer: z.enum(CONTINUITY_ANSWERS),
  note: z.string(),
  at: z.string(),
})

/** Como a wiki do mundo sai: abertura, o que entra, seções e aparência. Tudo opcional. */
export const WIKI_FONTS = ['serifada', 'sem-serifa', 'livro'] as const
/** O jeito da wiki: cores, ornamentos e cabeçalho. */
export const WIKI_STYLES = ['classico', 'moderno', 'pergaminho', 'noturno'] as const
export const wikiSettingsSchema = z.object({
  title: z.string().optional(),
  intro: z.string().optional(),
  author: z.string().optional(),
  /** Tipos de ficha que ficam de fora (os novos entram sozinhos). */
  hiddenKinds: z.array(z.string()).optional(),
  /** Campos que não aparecem, pelo nome ("Notas do mestre"). */
  hiddenFields: z.array(z.string()).optional(),
  timeline: z.boolean().optional(),
  maps: z.boolean().optional(),
  cites: z.boolean().optional(),
  portraits: z.boolean().optional(),
  /** Cor da wiki (#rrggbb); sem valor, a cor da capa do universo. */
  color: z.string().nullable().optional(),
  font: z.enum(WIKI_FONTS).optional(),
  style: z.enum(WIKI_STYLES).optional().catch(undefined),
  /** Até que cena vai a wiki do link (id da cena). Sem valor, vai tudo, menos os segredos. */
  upToScene: z.string().nullable().optional(),
  /** Só os livros de uma coleção (id): entra quem aparece neles e o pano de fundo do mundo. Sem valor, o mundo todo. */
  collectionId: z.string().optional().catch(undefined),
})
export type WikiSettings = z.infer<typeof wikiSettingsSchema>

export const universeSettingsSchema = z.object({
  /** Rótulo depois do ano: "DC", "da Coroa"… */
  calendarSuffix: z.string(),
  dailyWordGoal: z.number().int().nonnegative(),
  /** Palavras que a descoberta de nomes deve ignorar. */
  ignoredNames: z.array(z.string()),
  /** Meses do calendário do universo. Vazio = só o ano e o dia do ano. */
  calendarMonths: z.array(z.object({ name: z.string(), days: z.number().int().positive() })).default([]),
  /** Campos sugeridos por tipo de ficha: toda ficha nova daquele tipo já nasce com eles (vazios). */
  fieldTemplates: z.record(z.string(), z.array(z.string())).default({}),
  /** Listas que cada tipo de ficha sugere ("Raças", "Criaturas" num reino). Sem isso, as do Papirus. */
  listTemplates: z.record(z.string(), z.array(z.string())).optional(),
  /** Modelos de ficha ("Soldado do Clã"): a ficha nova sai preenchida a partir de um deles. */
  entityTemplates: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        kind: z.string(),
        summary: z.string().default(''),
        description: z.string().default(''),
        tags: z.array(z.string()).default([]),
        fields: z.array(entityFieldSchema).default([]),
        /** As listas em que a ficha nova entra (a dona e a lista). */
        memberships: z.array(z.object({ ownerId: z.string(), listId: z.string(), role: z.string().optional() })).default([]),
      }),
    )
    .optional(),
  /** Meta com prazo: chegar a tantas palavras (no universo todo) até a data (AAAA-MM-DD). */
  deadline: z.object({ words: z.number().int().positive(), date: z.string() }).nullable().default(null),
  /** Capa do universo ("img:…"): no Início e na lista de universos. */
  cover: z.string().nullable().optional(),
  /** Como a wiki do mundo sai (Mundo › Wiki › Personalizar). */
  wiki: wikiSettingsSchema.optional(),
  /** Escrita ou campanha de RPG: o setor em que o universo fica. Sem valor, o Papirus deduz. */
  kind: z.enum(['escrita', 'campanha']).optional().catch(undefined),
  /** O jeito do Mundo: Simples mostra o essencial nas fichas e no menu; Completo, tudo. Só esconde, nunca apaga. */
  worldLevel: z.enum(['simples', 'completo']).optional().catch(undefined),
  /** `false`: o leitor não oferece a novela visual neste universo (o autor desligou). Sem valor, oferece. */
  novela: z.boolean().optional().catch(undefined),
  /** `true`: nada deste universo vai para uma IA ("Perguntar ao mundo" fecha). Valor estranho conta como ligado, por segurança. */
  noAi: z.boolean().optional().catch(true),
  /**
   * O que a pessoa disse que está bom assim no Organizar: chaves "ficha:<id>" (a ficha sai do Completar) e
   * "grupo:<chave>" (o aviso some do Para arrumar). Só esconde: nada some do mundo.
   */
  tidyDismissed: z.array(z.string()).optional().catch(undefined),
  /** Quando chegaram coisas de uma vez (mundo trazido, livro importado, exemplo): não contam como trabalho do dia (`logic/arrivals.ts`). */
  arrivals: z.array(z.object({ from: z.string(), to: z.string() })).optional().catch(undefined),
  /** O clima do mundo (com a "Nova cara"): muda cores, letras, molduras e texturas do app inteiro. Sem valor: caderno. */
  clima: z.enum(['caderno', 'fantasia', 'ficcao', 'terror']).optional().catch(undefined),
  /** O clima em claro ou escuro (sem valor: escuro). */
  climaModo: z.enum(['escuro', 'claro']).optional().catch(undefined),
  /** Os personagens de jogador de antes já ganharam a ficha no Mundo (uma vez por universo). */
  playersLinked: z.boolean().optional(),
  /**
   * Bilhete para amanhã: uma linha que quem escreve deixa ao parar, sobre o que vem depois
   * (Hemingway parava sabendo o que vinha a seguir). Aparece no Início e no fim da cena.
   */
  nextNote: z.object({ text: z.string(), sceneId: z.string().nullable(), at: z.string() }).nullable().default(null),
  /**
   * Universos alternativos (AU): quem o autor autorizou a criar um AU deste mundo. Guarda só um
   * resumo (SHA-256) de cada e-mail, para a lista não mostrar os endereços a quem lê a cópia.
   */
  au: z.object({ allowed: z.array(z.string()).default([]) }).optional().catch(undefined),
  /**
   * O que define alguém neste mundo ("Espécie", "Corpo", "Lua de nascimento"): cada item tem as
   * opções (fichas de um tipo) e os tipos de ficha que ele define (personagem, facção, reino…).
   */
  definers: z
    .array(z.object({ id: z.string(), name: z.string(), kind: z.string(), appliesTo: z.array(z.string()).default([]) }))
    .optional()
    .catch(undefined),
})

/**
 * Diagramação do livro (PDF para imprimir). Cada campo tem padrão, para que
 * opções novas não quebrem livros já configurados. A capa é do autor: uma imagem.
 */
export const BOOK_PAGE_SIZES = ['bolso', 'a5', '14x21', '16x23', 'a4', 'carta'] as const
export const BOOK_BODY_FONTS = ['literata', 'garamond', 'crimson', 'lora', 'baskerville', 'mono'] as const
export const BOOK_TITLE_FONTS = ['igual', 'young', 'cinzel', 'playfair', 'garamond', 'sans'] as const
export const BOOK_CHAPTER_STYLES = ['classico', 'moderno', 'minimalista', 'ornamentado', 'manuscrito'] as const
export const BOOK_CHAPTER_LABELS = ['capitulo-numero', 'capitulo-extenso', 'numero', 'romano', 'nenhum'] as const
export const BOOK_SCENE_BREAKS = ['asterismo', 'asteriscos', 'floral', 'traco', 'linha', 'espaco', 'simbolo'] as const
export const BOOK_HEADERS = ['nada', 'titulo-autor', 'titulo-capitulo'] as const
export const BOOK_PAGE_NUMBERS = ['rodape-centro', 'rodape-externo', 'topo-externo', 'nenhum'] as const

export const bookDesignSchema = z.object({
  /** Histórias que entram, na ordem. Vazio = todas. */
  storyIds: z.array(z.string()).default([]),
  title: z.string().default(''),
  subtitle: z.string().default(''),
  author: z.string().default(''),
  publisher: z.string().default(''),
  year: z.string().default(''),
  dedication: z.string().default(''),
  epigraph: z.string().default(''),
  epigraphSource: z.string().default(''),
  copyright: z.string().default(''),
  acknowledgments: z.string().default(''),
  aboutAuthor: z.string().default(''),
  /** Capa escolhida pelo autor (imagem como data URL). */
  cover: z.string().nullable().default(null),
  backCover: z.string().nullable().default(null),
  pageSize: z.enum(BOOK_PAGE_SIZES).default('14x21'),
  margins: z.enum(['estreitas', 'normais', 'largas']).default('normais'),
  mirrored: z.boolean().default(true),
  bodyFont: z.enum(BOOK_BODY_FONTS).default('garamond'),
  titleFont: z.enum(BOOK_TITLE_FONTS).default('igual'),
  fontSize: z.number().min(8).max(16).default(11),
  lineHeight: z.number().min(1).max(2.2).default(1.45),
  paragraph: z.enum(['recuo', 'espaco']).default('recuo'),
  justify: z.boolean().default(true),
  hyphenate: z.boolean().default(true),
  /** O que vira capítulo: cada cena, ou cada história (com as cenas separadas por quebra). */
  chapterUnit: z.enum(['cena', 'historia']).default('cena'),
  chapterLabel: z.enum(BOOK_CHAPTER_LABELS).default('capitulo-numero'),
  chapterTitles: z.boolean().default(true),
  chapterStyle: z.enum(BOOK_CHAPTER_STYLES).default('classico'),
  chapterRecto: z.boolean().default(false),
  dropCap: z.boolean().default(true),
  smallCapsLead: z.boolean().default(true),
  sceneBreak: z.enum(BOOK_SCENE_BREAKS).default('asterismo'),
  /** Símbolo escolhido para a quebra de cena (quando `sceneBreak` é "simbolo"). */
  sceneBreakSymbol: z.string().max(12).default('✦'),
  /** Ornamento acima do título de cada capítulo (vazio = nenhum). */
  ornament: z.string().max(12).default(''),
  /** Símbolo no meio do floreio sob o título (estilo ornamentado; vazio = só a linha). */
  dividerSymbol: z.string().max(12).default('✦'),
  header: z.enum(BOOK_HEADERS).default('titulo-autor'),
  pageNumbers: z.enum(BOOK_PAGE_NUMBERS).default('rodape-centro'),
  toc: z.boolean().default(true),
  /** Histórias viram "partes" com página própria (quando há mais de uma). */
  parts: z.boolean().default(true),
  /** Sinopse de contracapa: vai na estante do perfil (e no e-book). */
  blurb: z.string().max(2000).default(''),
  /** Na estante do perfil: ninguém vê, amigos ou todo mundo. */
  shelfVisibility: z.enum(['privado', 'amigos', 'publico']).default('privado'),
  /** Quem vê o livro na estante também pode ler o texto ali (sem o que é secreto). */
  shelfReadable: z.boolean().default(false),
  /** No fim, a página "Também de": os outros livros da estante (montada sozinha). */
  alsoBy: z.boolean().default(true),
  /** Palavras que o Revisar não aponta como repetição (um tema do livro, não um descuido). */
  reviewIgnore: z.array(z.string()).default([]),
})

/** Um livro da estante: a diagramação com um id (um universo pode ter vários: série, contos…). */
export const bookRecordSchema = bookDesignSchema.extend({
  id,
  ...timestamps,
})

/**
 * Uma referência que mudou quando o item foi apagado (o ponto de vista de uma cena, as cenas de um livro, o
 * lugar de um evento…), para voltar quando ele for recuperado. Cada campo guarda como era e como ficou.
 */
export const trashRefSchema = z.object({
  /** Coleção do registro que mudou. */
  kind: z.string(),
  id,
  changes: z.record(z.string(), z.object({ before: z.unknown().optional(), after: z.unknown().optional() })),
})

/** Algo apagado, guardado por 30 dias. `records` traz o item e o que saiu junto (relações, fatos…). */
export const trashItemSchema = z.object({
  id,
  /** Coleção do item principal. */
  kind: z.string(),
  label: z.string(),
  records: z.record(z.string(), z.array(z.looseObject({ id }))),
  deletedAt: z.string(),
  /** Quem apagou (nome curto da conta). `null` = sem conta. */
  by: z.string().nullable(),
  /** O que mudou em outros registros por causa da exclusão (opcional: lixeiras antigas não têm). */
  refs: z.array(trashRefSchema).optional(),
  /** Onde cada registro apagado estava na lista (na ordem de `records`), para voltar ao mesmo lugar. */
  index: z.record(z.string(), z.array(z.number())).optional(),
})

/** Uma linha do histórico: quem mudou o quê. Edições seguidas no mesmo item viram uma só. */
export const historyEntrySchema = z.object({
  id,
  action: z.enum(['criou', 'editou', 'apagou', 'recuperou', 'voltou']),
  kind: z.string(),
  recordId: z.string(),
  label: z.string(),
  at: z.string(),
  /** Início da sequência de edições (para juntar as seguintes). */
  since: z.string(),
  by: z.string().nullable(),
  /** Em que tipo de aparelho foi feito (a mesma conta em dois aparelhos fica distinguível). Ausente nas antigas. */
  via: z.enum(['celular', 'tablet', 'computador']).optional().catch(undefined),
  /** Como o item estava antes (só nas entradas mais recentes, para voltar atrás). */
  before: z.looseObject({ id }).nullable().default(null),
})

export const universeSchema = z.object({
  id,
  name: z.string(),
  description: z.string(),
  stories: z.array(storySchema),
  /** As coleções de livros (uma dentro da outra, se for o caso). */
  collections: z.array(collectionSchema).default([]),
  scenes: z.array(sceneSchema),
  entities: z.array(entitySchema),
  relations: z.array(relationSchema),
  events: z.array(eventSchema),
  facts: z.array(factSchema),
  knowledge: z.array(knowledgeSchema),
  seeds: z.array(seedSchema),
  groups: z.array(groupSchema),
  sessions: z.array(sessionSchema),
  revelations: z.array(revelationSchema),
  inbox: z.array(inboxItemSchema),
  maps: z.array(atlasMapSchema),
  continuity: z.array(continuityAnswerSchema),
  systems: z.array(gameSystemSchema).default([]),
  sheets: z.array(sheetSchema).default([]),
  tables: z.array(randomTableSchema).default([]),
  monsters: z.array(monsterSchema).default([]),
  boards: z.array(savedBoardSchema).default([]),
  trash: z.array(trashItemSchema).default([]),
  /** Formato antigo (um livro só). Ao mexer na estante, vira o primeiro de `books`. */
  book: bookDesignSchema.nullable().default(null),
  /** A estante: os livros deste universo. */
  books: z.array(bookRecordSchema).default([]),
  history: z.array(historyEntrySchema).default([]),
  /**
   * Versão guardada de outro universo (o id dele): fica só neste aparelho, dentro do universo, e
   * nunca sobe para a nuvem. Nasce de um conflito entre aparelhos, de um backup importado ou de
   * uma troca ("Ficar com esta versão").
   */
  cloudCopyOf: z.string().nullable().default(null),
  /** De onde veio a versão guardada: da nuvem (conflito), de um backup, ou era o universo antes de uma troca. */
  versionKind: z.enum(['nuvem', 'backup', 'anterior']).nullable().default(null),
  /**
   * Universo alternativo (AU): nasceu do mundo de outra pessoa. `items` guarda, para cada coisa que
   * veio do original (fichas, ligações, datas, mapas e as histórias, que viram lore), um resumo do
   * jeito que ela chegou: se mudar aqui, o resumo não bate e ela aparece como "Mudou no AU".
   */
  derivedFrom: z
    .object({
      ownerId: z.string(),
      ownerEmail: z.string(),
      universeId: z.string(),
      name: z.string(),
      at: z.string(),
      items: z.record(z.string(), z.string()),
    })
    .nullable()
    .optional()
    .catch(undefined),
  settings: universeSettingsSchema,
  /** Total de palavras no início de cada dia (AAAA-MM-DD), para metas diárias. */
  dailyStart: z.record(z.string(), z.number()),
  ...timestamps,
})

export const savedFileSchema = z.object({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  /** Incrementa a cada salvamento; base para controle de revisão. */
  revision: z.number().int().nonnegative(),
  universe: universeSchema,
})

export type Canon = z.infer<typeof canonSchema>
export type Editorial = z.infer<typeof editorialSchema>
export type SceneDoc = z.infer<typeof sceneDocSchema>
export type NarrativeDate = z.infer<typeof narrativeDateSchema>
export type Story = z.infer<typeof storySchema>
export type Collection = z.infer<typeof collectionSchema>
export type Scene = z.infer<typeof sceneSchema>
export type SceneStatus = Scene['status']
export type Entity = z.infer<typeof entitySchema>
export type Relation = z.infer<typeof relationSchema>
export type TimelineEvent = z.infer<typeof eventSchema>
export type Fact = z.infer<typeof factSchema>
export type Knowledge = z.infer<typeof knowledgeSchema>
export type KnowledgeState = Knowledge['state']
export type Seed = z.infer<typeof seedSchema>
export type SeedStatus = Seed['status']
export type Group = z.infer<typeof groupSchema>
export type Session = z.infer<typeof sessionSchema>
export type Revelation = z.infer<typeof revelationSchema>
export type GameSystem = z.infer<typeof gameSystemSchema>
export type Sheet = z.infer<typeof sheetSchema>
export type RandomTable = z.infer<typeof randomTableSchema>
export type Monster = z.infer<typeof monsterSchema>
export type SavedBoard = z.infer<typeof savedBoardSchema>
export type InboxItem = z.infer<typeof inboxItemSchema>
export type AtlasMap = z.infer<typeof atlasMapSchema>
export type ContinuityAnswer = z.infer<typeof continuityAnswerSchema>
export type Universe = z.infer<typeof universeSchema>
export type SavedFile = z.infer<typeof savedFileSchema>

/** Coleções do universo que guardam registros com `id`. */
export type CollectionKey =
  | 'stories'
  | 'scenes'
  | 'entities'
  | 'relations'
  | 'events'
  | 'facts'
  | 'knowledge'
  | 'seeds'
  | 'groups'
  | 'sessions'
  | 'revelations'
  | 'inbox'
  | 'maps'
  | 'systems'
  | 'sheets'
  | 'tables'
  | 'monsters'
  | 'boards'
  | 'books'
export type TrashItem = z.infer<typeof trashItemSchema>
export type TrashRef = z.infer<typeof trashRefSchema>
export type BookDesign = z.infer<typeof bookDesignSchema>
export type BookRecord = z.infer<typeof bookRecordSchema>
export type HistoryEntry = z.infer<typeof historyEntrySchema>
export type RecordOf<K extends CollectionKey> = Universe[K][number]
