import type { GameSystem } from '../model/schema'
import { newId, now } from '../model/universe'

export type SystemDraft = Omit<GameSystem, 'id' | 'createdAt' | 'updatedAt'>

interface TemplateSpec {
  id: string
  name: string
  description: string
  attributes: [abbr: string, name: string][]
  attrDefault: number
  attrMin: number
  attrMax: number
  modifierRule: GameSystem['modifierRule']
  resources: [abbr: string, name: string, def: number][]
  /** Perícia e sigla do atributo ligado (ou null). */
  skills: [name: string, attr: string | null][]
  skillFormula: string
  attributeFormula: string
  initiativeFormula: string
  resolution: GameSystem['resolution']
  successTarget?: number
  zeroDiceRule?: boolean
  conditions: string[]
  fields: string[]
  /** Graus de treino das perícias (o que se soma em cada um); "Sem treino" (0) vem sempre. */
  skillGrades?: [name: string, bonus: number][]
}

/**
 * Modelos de partida. São só a estrutura (nomes de atributos e perícias, fórmulas e condições): sem texto de
 * livros e sem o nome de nenhum jogo comercial (os nomes dizem como se rola). Servem para muitos jogos de mesa
 * diferentes, e tudo é editável depois de criado. As listas são do Papirus, em palavras do dia a dia: não copiar a
 * lista de perícias ou condições de um jogo. A exceção é o "d20 com modificador", que segue o documento de referência
 * livre (SRD 5.1), com o crédito em `public/creditos.txt`. Mudar uma lista só vale para sistemas novos.
 * Os ids antigos (`d20-5e`, `t20`, `op`) ficam, porque já estão
 * guardados nos sistemas criados.
 */
const TEMPLATES: TemplateSpec[] = [
  {
    id: 'narrativo',
    name: 'Sem sistema (narrativo)',
    description: 'Só vida e anotações. Bom para jogos leves ou sistemas que você ainda vai montar.',
    attributes: [],
    attrDefault: 0,
    attrMin: 0,
    attrMax: 10,
    modifierRule: 'nenhum',
    resources: [['PV', 'Vida', 10]],
    skills: [],
    skillFormula: '1d20+{per}',
    attributeFormula: '1d20+{atr}',
    initiativeFormula: '1d20',
    resolution: 'total',
    conditions: ['Ferido', 'Exausto', 'Assustado', 'Inconsciente'],
    fields: ['Conceito', 'Objetivo'],
  },
  {
    id: 'd20-5e',
    name: 'd20 com modificador',
    description: 'Seis atributos (o comum é de 3 a 20) que viram modificador, treino nas perícias, 1d20 contra uma dificuldade.',
    attributes: [
      ['FOR', 'Força'],
      ['DES', 'Destreza'],
      ['CON', 'Constituição'],
      ['INT', 'Inteligência'],
      ['SAB', 'Sabedoria'],
      ['CAR', 'Carisma'],
    ],
    attrDefault: 10,
    attrMin: 1,
    attrMax: 30,
    modifierRule: 'd20',
    resources: [
      ['PV', 'Pontos de vida', 10],
      ['CA', 'Classe de armadura', 10],
    ],
    skills: [
      ['Acrobacia', 'DES'], ['Arcanismo', 'INT'], ['Atletismo', 'FOR'], ['Atuação', 'CAR'], ['Enganação', 'CAR'],
      ['Furtividade', 'DES'], ['História', 'INT'], ['Intimidação', 'CAR'], ['Intuição', 'SAB'], ['Investigação', 'INT'],
      ['Lidar com animais', 'SAB'], ['Medicina', 'SAB'], ['Natureza', 'INT'], ['Percepção', 'SAB'], ['Persuasão', 'CAR'],
      ['Prestidigitação', 'DES'], ['Religião', 'INT'], ['Sobrevivência', 'SAB'],
    ],
    skillFormula: '1d20+{mod}+{per}',
    attributeFormula: '1d20+{mod}',
    initiativeFormula: '1d20+{mod:DES}',
    resolution: 'total',
    conditions: ['Agarrado', 'Amedrontado', 'Atordoado', 'Caído', 'Cego', 'Enfeitiçado', 'Envenenado', 'Exausto', 'Impedido', 'Incapacitado', 'Inconsciente', 'Invisível', 'Paralisado', 'Petrificado', 'Surdo'],
    fields: ['Classe e nível', 'Raça', 'Antecedente', 'Alinhamento'],
    skillGrades: [
      ['Treinado', 2],
      ['Especialista', 4],
    ],
  },
  {
    id: 't20',
    name: 'd20 direto',
    description: 'Seis atributos que já são o bônus (de −5 a +10), vida, mana e Defesa, perícias com treino: 1d20 + atributo + perícia.',
    attributes: [
      ['FOR', 'Força'],
      ['DES', 'Destreza'],
      ['CON', 'Constituição'],
      ['INT', 'Inteligência'],
      ['SAB', 'Sabedoria'],
      ['CAR', 'Carisma'],
    ],
    attrDefault: 0,
    attrMin: -5,
    attrMax: 10,
    modifierRule: 'direto',
    resources: [
      ['PV', 'Pontos de vida', 12],
      ['PM', 'Pontos de mana', 4],
      ['DEF', 'Defesa', 10],
    ],
    skills: [
      ['Atletismo', 'FOR'], ['Luta', 'FOR'], ['Mira', 'DES'], ['Esquiva', 'DES'], ['Furtividade', 'DES'],
      ['Iniciativa', 'DES'], ['Mãos leves', 'DES'], ['Fôlego', 'CON'], ['Estudos', 'INT'], ['Magia', 'INT'],
      ['Ofícios', 'INT'], ['Percepção', 'SAB'], ['Primeiros cuidados', 'SAB'], ['Vida ao ar livre', 'SAB'], ['Coragem', 'SAB'],
      ['Convencer', 'CAR'], ['Blefar', 'CAR'], ['Intimidar', 'CAR'],
    ],
    skillFormula: '1d20+{atr}+{per}',
    attributeFormula: '1d20+{atr}',
    initiativeFormula: '1d20+{DES}+{per:Iniciativa}',
    resolution: 'total',
    conditions: ['Ferido', 'Caído', 'Agarrado', 'Preso', 'Atordoado', 'Assustado', 'Confuso', 'Cego', 'Surdo', 'Envenenado', 'Sangrando', 'Cansado', 'Enfraquecido', 'Lento', 'Inconsciente'],
    fields: ['Raça', 'Classe e nível', 'Passado', 'Crença'],
    skillGrades: [
      ['Treinado', 2],
      ['Experiente', 4],
      ['Mestre', 6],
    ],
  },
  {
    id: 'op',
    name: 'Vários d20, fica o maior',
    description: 'Cinco atributos de 0 a 5 dizem quantos d20 rolar (fica o maior); com 0, rola 2 e fica o pior. Vida, fôlego e calma.',
    attributes: [
      ['AGI', 'Agilidade'],
      ['FOR', 'Força'],
      ['MEN', 'Mente'],
      ['CON', 'Convívio'],
      ['RES', 'Resistência'],
    ],
    attrDefault: 1,
    attrMin: 0,
    attrMax: 5,
    modifierRule: 'nenhum',
    resources: [
      ['PV', 'Pontos de vida', 20],
      ['FOL', 'Fôlego', 2],
      ['CAL', 'Calma', 12],
      ['DEF', 'Defesa', 10],
    ],
    skills: [
      ['Atletismo', 'FOR'], ['Luta', 'FOR'], ['Mira', 'AGI'], ['Esquiva', 'AGI'], ['Furtividade', 'AGI'],
      ['Iniciativa', 'AGI'], ['Dirigir', 'AGI'], ['Abrir fechaduras', 'AGI'], ['Investigar', 'MEN'], ['Observar', 'MEN'],
      ['Computadores', 'MEN'], ['Primeiros socorros', 'MEN'], ['Lendas e símbolos', 'MEN'], ['Conversar', 'CON'], ['Mentir', 'CON'],
      ['Intimidar', 'CON'], ['Aguentar firme', 'RES'], ['Sangue-frio', 'RES'],
    ],
    skillFormula: '{atr}d20kh1+{per}',
    attributeFormula: '{atr}d20kh1',
    initiativeFormula: '{AGI}d20kh1+{per:Iniciativa}',
    resolution: 'total',
    zeroDiceRule: true,
    conditions: ['Ferido', 'Caído', 'Preso', 'Assustado', 'Em pânico', 'Confuso', 'Cego', 'Surdo', 'Cansado', 'Lento', 'Inconsciente', 'À beira da morte'],
    fields: ['Ocupação', 'Passado', 'Nível'],
    skillGrades: [
      ['Treinado', 5],
      ['Veterano', 10],
      ['Especialista', 15],
    ],
  },
  {
    id: 'd100',
    name: 'Porcentagem (d100)',
    description: 'Atributos e perícias de 0 a 99; rola d100 e passa se tirar igual ou menos.',
    attributes: [
      ['FOR', 'Força'],
      ['DES', 'Destreza'],
      ['VIG', 'Vigor'],
      ['RAC', 'Raciocínio'],
      ['SEN', 'Sentidos'],
      ['VON', 'Vontade'],
      ['CAR', 'Carisma'],
    ],
    attrDefault: 50,
    attrMin: 0,
    attrMax: 99,
    modifierRule: 'nenhum',
    resources: [
      ['PV', 'Pontos de vida', 10],
      ['ENE', 'Energia', 10],
      ['CAL', 'Calma', 50],
      ['SOR', 'Sorte', 50],
    ],
    skills: [
      ['Briga', null], ['Tiro', null], ['Esquivar', null], ['Escalar', null], ['Nadar', null],
      ['Esconder-se', null], ['Procurar', null], ['Escutar', null], ['Seguir rastros', null], ['Pesquisar', null],
      ['Consertar', null], ['Dirigir', null], ['Primeiros socorros', null], ['Lendas antigas', null], ['Ler pessoas', null],
      ['Convencer', null], ['Mentir', null], ['Assustar', null],
    ],
    skillFormula: 'd100',
    attributeFormula: 'd100',
    initiativeFormula: '{DES}',
    resolution: 'abaixo',
    conditions: ['Ferido', 'Gravemente ferido', 'Abalado', 'Em pânico', 'Inconsciente', 'À beira da morte'],
    fields: ['Ocupação', 'Idade', 'De onde vem'],
  },
  {
    id: 'parada',
    name: 'Parada de dados (d10)',
    description: 'Atributo + perícia dizem quantos d10 rolar; cada 8, 9 ou 10 é um sucesso.',
    attributes: [
      ['FIS', 'Físico'],
      ['SOC', 'Social'],
      ['MEN', 'Mental'],
    ],
    attrDefault: 2,
    attrMin: 1,
    attrMax: 5,
    modifierRule: 'nenhum',
    resources: [
      ['VIT', 'Vitalidade', 7],
      ['VON', 'Força de vontade', 3],
    ],
    skills: [
      ['Briga', 'FIS'], ['Esportes', 'FIS'], ['Furtividade', 'FIS'], ['Empatia', 'SOC'], ['Persuasão', 'SOC'],
      ['Lábia', 'SOC'], ['Investigação', 'MEN'], ['Ocultismo', 'MEN'], ['Medicina', 'MEN'],
    ],
    skillFormula: '{atr}d10+{per}d10',
    attributeFormula: '{atr}d10',
    initiativeFormula: '1d10+{FIS}',
    resolution: 'sucessos',
    successTarget: 8,
    conditions: ['Ferido', 'Abalado', 'Exausto', 'Em choque'],
    fields: ['Conceito', 'Qualidade', 'Defeito'],
  },
]

export const SYSTEM_TEMPLATES = TEMPLATES.map(({ id, name, description }) => ({ id, name, description }))

/** Cria um sistema a partir de um modelo. Cada criação gera IDs novos. */
export function systemFromTemplate(templateId: string): SystemDraft {
  const t = TEMPLATES.find((x) => x.id === templateId) ?? TEMPLATES[0]
  const attributes = t.attributes.map(([abbr, name]) => ({ id: newId(), abbr, name, default: t.attrDefault, min: t.attrMin, max: t.attrMax }))
  const byAbbr = new Map(attributes.map((a) => [a.abbr, a.id]))
  return {
    name: t.name,
    template: t.id,
    attributes,
    modifierRule: t.modifierRule,
    resources: t.resources.map(([abbr, name, def]) => ({ id: newId(), abbr, name, default: def })),
    skills: t.skills.map(([name, attr]) => ({ id: newId(), name, attributeId: attr ? (byAbbr.get(attr) ?? null) : null })),
    skillFormula: t.skillFormula,
    attributeFormula: t.attributeFormula,
    initiativeFormula: t.initiativeFormula,
    resolution: t.resolution,
    successTarget: t.successTarget ?? 6,
    zeroDiceRule: t.zeroDiceRule ?? false,
    conditions: [...t.conditions],
    fields: [...t.fields],
    ...(t.skillGrades ? { skillGrades: t.skillGrades.map(([name, bonus]) => ({ name, bonus })) } : {}),
    features: { initiative: true, resources: true, conditions: true, rollLog: true },
  }
}

/** Um sistema completo (com ID), útil para testes e para o universo de exemplo. */
export function makeSystem(templateId: string): GameSystem {
  const t = now()
  return { ...systemFromTemplate(templateId), id: newId(), createdAt: t, updatedAt: t }
}
