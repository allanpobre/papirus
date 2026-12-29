import { ArrowRight, BookOpenText, Dices, Earth, Feather, House, Keyboard, ListChecks, Search, Sprout, Wrench, type LucideIcon, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { fold } from '../logic/text'
import { novaStep, novaWords } from '../shell/novaWords'
import { PAGE_TOURS, type PageTourId } from '../shell/pageTours'
import { NovidadesDialog } from '../novidades/NovidadesDialog'
import { remember } from '../state/prefs'
import { useWorkspace, type View } from '../state/workspace'
import { ViewTop } from '../ui/ViewTop'
import { ShortcutList } from '../shell/ShortcutsDialog'

/*
 * Guia: todas as ferramentas do Papirus, área por área, e cada parte de cada área a fundo. O texto de
 * cada parte vem do passeio (?) da tela, então o Guia e os passeios dizem sempre a mesma coisa.
 */

interface Part {
  title: string
  /** Uma frase: para que serve. */
  what: string
  tour: PageTourId
  /** Sem tela no universo (fica no início do app): não tem "Abrir". */
  view?: View
  /** Na Mesa: a aba que abre. */
  rpgTab?: string
}

interface Area {
  id: string
  title: string
  icon: LucideIcon
  intro: string
  parts: Part[]
}

const AREAS: Area[] = [
  {
    id: 'inicio',
    title: 'Início',
    icon: House,
    intro: 'A porta do universo: onde você parou, o próximo passo e o que falta no mundo.',
    parts: [
      { title: 'Início', what: 'Onde você parou, o seu bilhete e os caminhos do dia. Na primeira vez do dia, o universo abre aqui.', tour: 'inicio', view: 'inicio' },
      { title: 'Modos: Escrita, Mundo, Mesa e Organizar', what: 'Cada modo mostra no menu só as partes dele, e um toque troca. Abrir uma ficha pelo texto passa para o Mundo sozinho. Não usa uma área? Esconda em Ajustes › Menu e ajuda.', tour: 'modos', view: 'inicio' },
    ],
  },
  {
    id: 'escrita',
    title: 'Escrever e publicar',
    icon: Feather,
    intro: 'Escrever em dois momentos (Página e Revisão) e, no fim, fazer o livro. Com vários livros no universo, escolha em qual você está no Início ou no alto da lista de cenas: Escrever, Trama, Mundo e Publicar mostram só ele.',
    parts: [
      { title: 'Página e Revisão', what: 'A Página é só o texto. A Revisão traz a margem: quem aparece, o que a cena planta e as perguntas.', tour: 'escrever', view: 'escrever' },
      { title: 'Revisar nomes', what: 'Os nomes novos do texto, um por um: virar ficha, juntar como apelido ou ignorar.', tour: 'revisao', view: 'escrever' },
      { title: 'Publicar', what: 'Do manuscrito ao livro: revisar, o que os leitores disseram, diagramar, o livro em 3D, folhear e baixar.', tour: 'livro', view: 'livro' },
      { title: 'Diagramar', what: 'O livro como vai sair: fonte, página, capa e capa para gráfica, vendo as páginas de verdade.', tour: 'diagramar', view: 'livro' },
      { title: 'Ler como leitor', what: 'O livro como o leitor vê, sem spoiler: o caderno, o “Ouvir” e a novela visual (um trecho por toque, com o rosto de quem fala).', tour: 'leitor' },
    ],
  },
  {
    id: 'mundo',
    title: 'Mundo',
    icon: Earth,
    intro: 'Tudo o que existe na história: fichas, como se ligam, quando aconteceu e onde fica.',
    parts: [
      { title: 'Início do Mundo', what: 'No celular, a seção Mundo começa aqui: a última ficha, uma ficha nova, a lenda, Rolar, a Wiki, o que falta no mundo e o atlas.', tour: 'mundo', view: 'mundo' },
      { title: 'Fichas', what: 'Personagens, lugares, facções e o que mais você inventar. Cada ficha tem o “Quem é” (o que a define neste mundo), a descrição, os campos e as ligações, e muda ao longo da história: fases, o que o leitor só descobre depois e a régua “até onde na história”.', tour: 'fichas', view: 'fichas' },
      { title: 'Nascimento da ficha', what: 'Ao criar uma ficha e abri-la, cartas na cor do tipo: rosto (retrato, uma linha e referências), faíscas (perguntas com um dado que sorteia do seu mundo) e as primeiras ligações. No fim, a carta vira a ficha pronta.', tour: 'nascimento', view: 'fichas' },
      { title: 'Ligações', what: 'Quem é o quê de quem, num mapa que você navega cena a cena, e a árvore da família.', tour: 'relacoes', view: 'relacoes' },
      { title: 'Linha do tempo', what: 'Eras, eventos e cenas datadas, com a Máquina do tempo para ver o mundo num ano.', tour: 'timeline', view: 'timeline' },
      { title: 'Mapas', what: 'A imagem do seu mapa com os lugares marcados, o caminho de cada personagem e as regiões de quem manda.', tour: 'atlas', view: 'atlas' },
      { title: 'Wiki', what: 'O mundo como um site para leitores ou jogadores, sem segredos, em quatro estilos. Baixe o arquivo ou mande um link que abre em qualquer celular.', tour: 'wiki', view: 'wiki' },
    ],
  },
  {
    id: 'trama',
    title: 'Trama',
    icon: Sprout,
    intro: 'A história inteira: onde você está, as cenas, o que ela promete e quem sabe de quê.',
    parts: [
      { title: 'Visão', what: 'A história vista de cima: em que cena você está, a faixa do livro, uma pergunta por vez e o que ficou no ar.', tour: 'historia', view: 'historia' },
      { title: 'Cenas', what: 'As cenas em ordem, por lugar ou por pessoa, e o Mural com o modelo (três atos, Save the Cat…), a presença e o ritmo.', tour: 'organizar', view: 'organizar' },
      { title: 'Pontas soltas', what: 'O que ficou no ar: algo que vai voltar ou uma pergunta sem resposta, com o caminho de cada uma pelas cenas.', tour: 'tramas', view: 'tramas' },
      { title: 'Quem sabe o quê', what: 'Cada segredo com o rosto de quem sabe, desde qual cena, e quando o leitor descobre.', tour: 'conhecimento', view: 'conhecimento' },
    ],
  },
  {
    id: 'mesa',
    title: 'Mesa de RPG',
    icon: Dices,
    intro: 'O mesmo mundo, numa campanha: preparar, o grupo, o que os jogadores veem e as regras.',
    parts: [
      { title: 'Preparar', what: 'A próxima sessão, o sistema, o grupo e os segredos ainda guardados.', tour: 'rpg-mestre', view: 'rpg', rpgTab: 'mestre' },
      { title: 'Sessões', what: 'A estrada do grupo: cada sessão é uma parada no mapa, com preparação, registro, diário, iniciativa e as Estrelas e desejos do fim. “A história até aqui” junta todas para reler ou baixar.', tour: 'rpg-sessoes', view: 'rpg', rpgTab: 'sessoes' },
      { title: 'Personagens', what: 'As fichas de jogo dos personagens: vida, ataques e rolagens a um toque.', tour: 'rpg-personagens', view: 'rpg', rpgTab: 'personagens' },
      { title: 'O grupo sabe', what: 'O antigo Codex: o que os jogadores já descobriram, no celular deles. Só aparece o que você revelou.', tour: 'rpg-codex', view: 'rpg', rpgTab: 'codex' },
      { title: 'Dados', what: 'Rolar qualquer dado, as tabelas aleatórias e os inimigos prontos.', tour: 'rpg-dados', view: 'rpg', rpgTab: 'dados' },
      { title: 'Regras do sistema', what: 'Atributos, perícias e fórmulas do seu jogo. Abre do “⋯” da Mesa.', tour: 'rpg-sistemas', view: 'rpg', rpgTab: 'sistemas' },
      { title: 'Sessão ao vivo', what: 'Quando a sessão começa, o app vira a mesa: roteiro, palco e grupo.', tour: 'sessao', view: 'rpg', rpgTab: 'sessoes' },
    ],
  },
  {
    id: 'organizar',
    title: 'Organizar',
    icon: ListChecks,
    intro: 'As partes chatas de cuidar do mundo, num lugar só. Nada é obrigatório.',
    parts: [
      { title: 'Para arrumar', what: 'O que falta no mundo em grupos: fichas só com o nome, em rascunho, soltas, fora do mapa, ideias paradas. A página destaca por onde começar, “Dez minutos” separa três coisas pequenas para resolver ali mesmo, e depois de trazer um mundo resume o que chegou. Cada aviso leva até o problema, e dá para esconder o que não importa.', tour: 'arrumar', view: 'arrumar' },
      { title: 'Completar', what: 'As fichas em rascunho, uma por vez, das mais citadas para as menos: escreva uma frase, veja o que o mundo já sabe dela e marque como pronta (os botões ficam numa barra fixa embaixo). O contador mostra a etapa (“Só com o nome: 3 de 23”) e a fila lembra de onde você parou.', tour: 'completar', view: 'completar' },
      { title: 'Nomes', what: 'Nomes que as cenas citam e ainda não têm ficha (criar a ficha, dizer que é outro nome ou ignorar) e fichas com nomes quase iguais, como um erro de digitação (dá para juntar as duas numa só). Nada é criado nem juntado sem o seu toque.', tour: 'nomes', view: 'nomes' },
      { title: 'Trazer', what: 'Trazer um mundo de outro app (Obsidian, Kanka, World Anvil, .zip) ou em JSON. Antes de trazer, as fichas aparecem em caixas, uma por tipo: leve a caixa inteira ou abra e escolha ficha por ficha.', tour: 'trazer', view: 'trazer' },
    ],
  },
  {
    id: 'ferramentas',
    title: 'Ferramentas',
    icon: Wrench,
    intro: 'O que serve a tudo: anotar, perguntar, aprender e ajustar.',
    parts: [
      { title: 'Ideias', what: 'Anote de qualquer lugar e decida depois: vira cena, ficha ou fica guardada.', tour: 'inbox', view: 'inbox' },
      { title: 'Perguntar ao mundo', what: 'Pergunte à sua lore com IA, usando a sua chave. Ela só lê o que você manda.', tour: 'archivist', view: 'archivist' },
      { title: 'Oficina', what: 'Aprender escrevendo: trilhas curtas por gênero, técnica e arquétipo (herói, mentor, sombra…), exercícios, imitação e o caderno.', tour: 'oficina', view: 'oficina' },
      { title: 'Comunidade', what: 'No início do app (Trocar de universo): livros abertos para ler, atividade, continuar lendo, seguir, seus leitores, o seu perfil, bloquear e pedir AU.', tour: 'hub-comunidade' },
      { title: 'Ajustes e dados', what: 'Este universo (Simples ou Completo, calendário), este aparelho (aparência, backup) e a sua conta. Em “Todas as ferramentas”, cada área com uma frase e um toque para abrir.', tour: 'config', view: 'config' },
    ],
  },
]

/** Os passos de uma parte, sem os que se repetem em todas as partes da área ("O mundo em quatro partes"). */
/** Nova cara: a Trama vira História (a Linha do tempo mora no Mundo, plano 08 D3); os textos com os nomes dela. */
function novaAreas(areas: Area[]): Area[] {
  return areas.map((a) => ({
    ...a,
    title: novaWords(a.title, true),
    intro: novaWords(a.intro, true),
    parts: a.parts.map((p) => ({ ...p, title: novaWords(p.title, true), what: novaWords(p.what, true) })),
  }))
}

function stepsOf(area: Area, part: Part) {
  const own = PAGE_TOURS[part.tour]?.steps ?? []
  const count = new Map<string, number>()
  for (const p of area.parts) for (const s of PAGE_TOURS[p.tour]?.steps ?? []) count.set(s.title, (count.get(s.title) ?? 0) + 1)
  return own.filter((s) => area.parts.length < 2 || (count.get(s.title) ?? 0) < 2).map((s) => novaStep(s, true))
}

export default function GuideView() {
  const [newsOpen, setNewsOpen] = useState(false)
  const { go, kind } = useWorkspace()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const q = fold(query.trim())
  // Os atalhos aparecem no fim (e quando se procura por eles).
  const keysMatch = !q || ['atalho', 'teclado', 'tecla'].some((w) => w.includes(q) || q.includes(w))

  // Numa campanha, a Mesa vem logo depois do Início.
  const areas = useMemo(() => {
    const list = kind === 'campanha' ? [AREAS[0], AREAS[4], ...AREAS.slice(1, 4), AREAS[5]] : AREAS
    return novaAreas(list)
  }, [kind])
  const found = useMemo(
    () =>
      areas
        .map((a) => ({
          area: a,
          parts: a.parts.filter((p) => !q || fold([a.title, p.title, p.what, ...stepsOf(a, p).flatMap((s) => [s.title, s.body])].join(' ')).includes(q)),
        }))
        .filter((x) => x.parts.length),
    [areas, q],
  )

  const openPart = (p: Part) => {
    if (p.rpgTab) remember('rpg-aba', p.rpgTab)
    if (p.view) go(p.view)
  }

  return (
    <div className="view guide-view">
      <ViewTop
        area="Guia"
        tour="guia"
        actions={
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNewsOpen(true)}>
            <Sparkles size={15} aria-hidden="true" /> O que mudou
          </button>
        }
      />
      {newsOpen && <NovidadesDialog onClose={() => setNewsOpen(false)} />}
      <p className="muted guide-lede">Todas as ferramentas do Papirus, área por área. Toque numa parte para ver tudo o que ela faz; “Abrir” leva até ela, e lá o (?) mostra cada coisa no lugar.</p>
      <label className="guide-search">
        <Search size={16} aria-hidden="true" />
        <input className="input" type="search" aria-label="Procurar no guia" placeholder="Procurar: mapa, segredo, dados, capa…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {found.length === 0 && !keysMatch && <p className="muted">Nada com “{query.trim()}” no guia.</p>}
      {found.map(({ area: a, parts }) => {
        const Icon = a.icon
        return (
          <section key={a.id} className="guide-area" aria-labelledby={`guia-${a.id}`}>
            <h2 id={`guia-${a.id}`} className="guide-area-title">
              <Icon size={18} aria-hidden="true" /> {a.title}
            </h2>
            <p className="muted small">{a.intro}</p>
            <ul className="guide-parts">
              {parts.map((p) => {
                const key = `${a.id}:${p.title}`
                const expanded = open === key || Boolean(q)
                const steps = stepsOf(a, p)
                return (
                  <li key={key} className={`guide-part${expanded ? ' is-open' : ''}`}>
                    <div className="guide-part-head">
                      <button type="button" className="guide-part-toggle" aria-expanded={expanded} onClick={() => setOpen(open === key ? null : key)}>
                        <strong>{p.title}</strong>
                        <span className="small muted">{p.what}</span>
                      </button>
                      {p.view && (
                        <button type="button" className="btn btn-sm" onClick={() => openPart(p)} aria-label={`Abrir ${p.title}`}>
                          Abrir <ArrowRight size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {expanded && steps.length > 0 && (
                      <dl className="guide-steps">
                        {steps.map((s) => (
                          <div key={s.title}>
                            <dt>{s.title}</dt>
                            <dd>{s.body}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      {keysMatch && (
        <section className="guide-area" aria-labelledby="guia-atalhos">
          <h2 id="guia-atalhos" className="guide-area-title">
            <Keyboard size={18} aria-hidden="true" /> Atalhos de teclado
          </h2>
          <p className="muted small">No computador: as teclas de uma letra só valem fora de campos de texto. Em qualquer tela, “?” mostra esta lista.</p>
          <ShortcutList />
        </section>
      )}
      <p className="muted small guide-foot">
        <BookOpenText size={14} aria-hidden="true" /> Cada tela tem o seu (?) no alto: ele mostra as mesmas explicações, apontando para cada coisa.
      </p>
    </div>
  )
}
