import { recall } from '../state/prefs'
import { knewBefore } from './novidades'

/*
 * "Mudou de lugar": quando algo muda de lugar (ou de nome), o lugar antigo mostra por algumas semanas uma dica que
 * leva ao novo. Só para quem já usava o app antes da mudança (quem chegou depois nunca viu o lugar antigo), até a
 * data de fim ou até a pessoa fechar. Regra para as próximas mudanças: uma entrada aqui e um <MovedHint> (`ui/MovedHint.tsx`) no lugar
 * antigo; depois da data, apagar os dois.
 */
export const MOVED = {
  /** Publicar (#356): o "Importar" do alto foi para o "⋯" do livro. */
  importar: { since: '2026-12-24a', until: '2027-01-30' },
  /** Comunidade (#359): "Novidades" virou "Atividade" e "Seus livros" virou "Seus leitores". */
  'comunidade-nomes': { since: '2026-12-24d', until: '2027-01-30' },
  /** Mesa: os modelos de sistema trocaram o nome de jogos comerciais pelo jeito de rolar ("d20 direto"…). */
  'modelos-rpg': { since: '2026-12-24j', until: '2027-02-01' },
  /** Organizar (#376): o "Trazer de outro app" dos Ajustes virou uma página inteira, no modo Organizar. */
  'trazer-pagina': { since: '2026-12-24p', until: '2027-02-03' },
  /** Plano 08, fase 2: a Linha do tempo saiu da História e mora só no Mundo (a História tem um atalho). */
  'linha-do-tempo': { since: '2026-12-24v', until: '2027-02-04' },
  /** Plano 08, fase 2: o setor "Escrita" da Biblioteca virou "Histórias". */
  'setor-historias': { since: '2026-12-24v', until: '2027-02-04' },
  /** Plano 11: Histórias e Campanhas viraram a Casa; as campanhas abrem pelo cartão “Mesa de RPG”. */
  casa: { since: '2027-01-28a', until: '2027-02-18' },
  /** Plano 11, fase 1: o filtro de tipo das Fichas saiu de “Filtros” e ficou à vista, no alto da lista. */
  'tipos-a-vista': { since: '2026-12-24z', until: '2027-02-11' },
  /** Plano 11, fase 2: no celular, o livro, o aviso do exemplo e a saída foram para o botão do universo, no alto. */
  'topo-unico': { since: '2026-12-25a', until: '2027-02-11' },
  /** No celular, Escrita, Mundo, Mesa e Organizar saíram do botão com a capa e viraram o primeiro botão da barra. */
  'secoes-na-barra': { since: '2027-02-08a', until: '2027-02-19' },
  /** O Início do celular cabe numa tela: o mundo, a estante, os livros e o ritmo foram para “Ver tudo”. */
  'inicio-uma-tela': { since: '2027-02-09a', until: '2027-02-22' },
  /** No celular, toda seção começa por um Início: na barra, “Preparar” (Mesa) e “Arrumar” (Organizar) passaram a se chamar assim. */
  'inicio-secoes': { since: '2027-02-10a', until: '2027-02-26' },
  /** No celular, os ícones de Rolar e da Wiki saíram do alto das partes do Mundo: são botões do Início do Mundo. */
  'rolar-wiki': { since: '2027-02-11a', until: '2027-02-26' },
  /** Nomes mostra um por vez: a lista, com as caixas para resolver vários, ficou em “Ver em lista”. */
  'nomes-em-lista': { since: '2027-02-05a', until: '2027-02-25' },
  /** O Escrever do celular ficou só com o texto: os momentos, o Sprint e as ações da cena foram para o ⋯ do alto. */
  'escrever-limpo': { since: '2027-01-31a', until: '2027-02-20' },
  /** A sessão do celular virou um palco: a cena enche a tela, e Grupo, Registro, Pedir teste e Anunciar foram para o ⋯. */
  'sessao-palco': { since: '2027-03-06a', until: '2027-02-28' },
  /** No computador, as três colunas da sessão viraram o palco: o roteiro em gaveta e o resto na régua da direita. */
  'sessao-computador': { since: '2027-03-10a', until: '2027-02-28' },
  /** O Codex da Mesa (e do celular do jogador) passou a se chamar “O grupo sabe”. */
  'codex-nome': { since: '2027-03-02a', until: '2027-02-28' },
  /** Na barra da Mesa, “Regras” virou “Dados”; as regras do sistema foram para o ⋯ e para “Sistema e grupos”. */
  'regras-dados': { since: '2027-03-03a', until: '2027-02-28' },
  /** A Estrutura saiu de Escrever e virou a parte Cenas da História, que agora abre na Visão. */
  'estrutura-cenas': { since: '2027-03-04a', until: '2027-02-28' },
  /** “Pistas e mistérios” (trama, semente, mistério, promessa) virou um nome só: “Pontas soltas”. */
  'pontas-soltas': { since: '2027-03-05a', until: '2027-02-28' },
  /** Quem sabe o quê: as quatro abas viraram uma busca, os rostos e o ponto da história. */
  'quem-sabe': { since: '2027-03-13a', until: '2027-02-28' },
} as const

export type MovedId = keyof typeof MOVED

/** A dica ainda vale para esta pessoa? (Exportada para os testes e para quem precise saber antes de desenhar.) */
export function movedHintOn(id: MovedId, now = Date.now()): boolean {
  const m = MOVED[id]
  if (now > Date.parse(`${m.until}T23:59:59`)) return false
  if (recall(`mudou:${id}`) === 'visto') return false
  return knewBefore(m.since)
}
