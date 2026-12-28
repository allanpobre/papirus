import type { WorldLevel } from '../model/kind'

/*
 * O perfil (plano 08, fase 1): o que a pessoa veio fazer no Papirus, perguntado na primeira tela.
 * Ele só escolhe o ponto de partida: onde a tela inicial abre e como nascem os universos de escrita
 * novos (Simples ou Completo). Nunca reordena o menu nem esconde nada além do que o nível já esconde.
 * "nenhum" é quem pulou a pergunta: tudo fica como era antes dos perfis.
 */
export type Perfil = 'escrever' | 'mundo' | 'mesa' | 'nenhum'

/** As respostas da primeira tela e de Ajustes › Menu, na ordem em que aparecem. */
export const PERFIS: { id: Exclude<Perfil, 'nenhum'>; label: string; short: string; hint: string }[] = [
  { id: 'escrever', label: 'Escrever uma história', short: 'Escrevo histórias', hint: 'Um livro, contos ou uma série. Fichas e mapas aparecem quando você precisar.' },
  { id: 'mundo', label: 'Criar um mundo', short: 'Crio mundos', hint: 'Personagens, lugares, povos e linha do tempo, com tudo à mostra. Dá para trazer de outro app.' },
  { id: 'mesa', label: 'Mestrar RPG', short: 'Mestro RPG', hint: 'Campanha, sessões, fichas de jogo e o que o grupo já sabe, no celular dos jogadores.' },
]

/** Lê o perfil guardado sem quebrar: um valor de outra versão vira "sem resposta". */
export function cleanPerfil(v: unknown): Perfil | undefined {
  return v === 'escrever' || v === 'mundo' || v === 'mesa' || v === 'nenhum' ? v : undefined
}

/**
 * O nível com que nasce um universo de escrita novo. Sem valor: o padrão do app (Completo).
 * Quem cria mundos começa no Completo, com tudo à mostra. Para os outros vale a regra de antes: só o primeiro
 * universo de quem chega nasce no Simples (o perfil não muda nada sozinho depois disso; plano 08, seção 4).
 */
export function newWritingLevel(perfil: Perfil | undefined, firstTime: boolean): WorldLevel | undefined {
  if (perfil === 'mundo') return 'completo'
  return firstTime ? 'simples' : undefined
}

/** O setor da tela inicial que combina com o perfil (a Mesa abre nas Campanhas). */
export const sectorOf = (perfil: Perfil): 'escrita' | 'rpg' => (perfil === 'mesa' ? 'rpg' : 'escrita')
