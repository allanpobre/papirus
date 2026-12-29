import { modKey } from '../ui/keys'

/** Um passo do tour de uma tela: o que destacar (seletor) e o que dizer. */
export interface PageStep {
  /** Sem alvo (ou com o alvo fora da tela), o balão fica no centro. */
  target?: string
  title: string
  body: string
  /** Pula o passo quando o alvo não está na tela (partes que só existem com conteúdo). */
  optional?: boolean
}

export interface PageTourDef {
  title: string
  steps: PageStep[]
}

/** O caminho até os nomes novos, que o Papirus conta mas não marca no texto. */
const NOMES_NOVOS =
  'O Papirus não marca nomes novos no texto: ele conta. Quando aparece uma palavra com maiúscula, no meio da frase, que ainda não tem ficha, o rodapé da Página mostra “1 nome novo” (no celular, a barra acima do teclado também). Na Revisão, o botão Revisar mostra “1 nome novo” na margem. Um toque abre a lista e, para cada nome, dá para criar a ficha, juntar como apelido de outra ficha ou ignorar.'

/** A faixa "Livro" no alto, num universo com mais de um livro (o passo some quando ela não existe). */
const LIVRO_ATUAL = {
  target: '[data-tour="livro-atual"]',
  title: 'Qual livro',
  body: 'Num universo com vários livros, escolha em qual você está (no Início ou no alto da lista de cenas). Escrever, Trama, Mundo e Publicar passam a mostrar só esse livro: as cenas dele, quem aparece nele, as tramas que passam por ele. Nas outras telas, um selo pequeno lembra o livro escolhido; “Todos os livros” mostra tudo junto. Ficha criada com um livro escolhido entra na lista dele até aparecer no texto de algum.',
  optional: true,
} as const

/**
 * Os tours de cada tela, abertos pelo botão (?) dela. Só explicam o que está na tela;
 * não trocam de tela nem mexem em nada.
 */
export const PAGE_TOURS = {
  // ─── Dentro de um universo ────────────────────────────────────────
  inicio: {
    title: 'Início',
    steps: [
      LIVRO_ATUAL,
      {
        target: '.update-notice',
        title: 'Versão nova',
        body: 'Quando sai uma versão nova do Papirus, um aviso pequeno aparece embaixo. “Atualizar” recarrega na hora (o que você escreveu já está salvo); o X deixa para depois.',
        optional: true,
      },
      { target: '.world-level', title: 'O nível do mundo', body: 'O desenho cresce com o seu mundo: de Semente a Lenda, passando por vilarejo, cidade, reino, império e continente. Contam as fichas com resumo, as ligações, as datas, os lugares no mapa, as cenas escritas e as sessões de jogo encerradas. “Como o mundo cresce” mostra a conta; não tem cobrança nem perda.', optional: true },
      {
        target: '[data-tour="continuar"]',
        title: 'Bom te ver',
        body: 'Onde você parou: a cena, com a última frase e quem estava nela. Se você cria mundos, a última ficha; numa campanha, a mesa e a próxima sessão. No celular, cabe tudo numa tela. Na primeira vez do dia, o universo abre aqui.',
      },
      { target: '.entry-today', title: 'Hoje é dia de…', body: 'Os caminhos do dia, a um toque. O amarelo é o que continua de onde você parou.' },
      { target: '.home-quick', title: 'Atalhos', body: `Fechar o dia, Ideia (anotar rápido) e Buscar (${modKey} K). No ⋯ ficam a capa do universo, Seus universos e, no celular, voltar para onde você estava, 15 minutos, Nova cena e Compartilhar.` },
      {
        target: '.home-stats',
        title: 'O seu dia',
        body: 'As palavras de hoje, com a meta do dia (ou a que sai do prazo do livro), a semana em bolinhas e os dias seguidos. Se ontem não deu, tudo bem: hoje conta.',
        optional: true,
      },
      { target: '.entry-one > :first-child', title: 'Uma coisa por vez', body: 'Uma pergunta do seu mundo, a carta da semana ou dez minutos para cuidar das fichas. Dá para pular, e só vem uma por vez.', optional: true },
      {
        target: '.next-note, .next-note-add',
        title: 'Bilhete para amanhã',
        body: 'Antes de parar, deixe uma linha sobre o que vem depois. Ela aparece aqui e no fim da cena, para amanhã começar sem travar.',
        optional: true,
      },
      { target: '.home-all', title: 'Ver tudo', body: 'O resto do universo numa folha: o que pede um olhar, o mundo em números, os livros, a estante e o seu ritmo (prazo, calendário e medalhas).', optional: true },
      { target: '.home-story-week', title: 'Esta semana na história', body: 'O que andou nos últimos 7 dias: cenas prontas, pistas resolvidas, cenas novas e sessões jogadas. Para uma cena contar como pronta, mude o Estado dela nos detalhes.', optional: true },
      { target: '.home-later', title: 'Para quando der', body: 'Até três coisas que pedem um olhar: perguntas da Revisão, ideias esperando e a próxima sessão. Nada aqui é urgente.', optional: true },
      { target: '.home-first', title: 'Primeiros passos', body: 'Num universo novo, o primeiro já vem feito: você criou o universo. Os outros três levam ao lugar certo e ficam riscados quando estão feitos. Dá para esconder; o treino de escrita fica na Oficina.', optional: true },
      { target: '.home-world', title: 'O seu mundo', body: 'Quanto já tem em cada parte do universo, numa linha. Toque num número para ir até lá.', optional: true },
      { target: '.world-card', title: 'O que falta no mundo', body: 'Fichas sem resumo, soltas, lugares fora do mapa: toque para ir à primeira. Daqui também saem a semente (com o mundo vazio), uma lenda nova, trazer de outro app e a wiki.', optional: true },
      { target: '.home-day', title: 'Seu ritmo', body: 'Dobrado para não pesar: o prazo, o calendário de escrita, o nível e as medalhas (dá para desligar esses dois em Ajustes e dados, Escrita). Abra quando quiser.', optional: true },
    ],
  },
  escrever: {
    title: 'Escrever',
    steps: [
      LIVRO_ATUAL,
      {
        target: '[data-tour="modos"], .clean-tools-btn',
        title: 'Página e Revisão',
        body: 'No celular, tudo isto fica no “⋯” do alto, em Ferramentas da cena. Dois momentos da escrita. A Página é só o texto, sem nada em volta puxando o olho. A Revisão traz de volta a margem, com as perguntas e a lista da cena.',
      },
      { target: '.write-tree', title: 'Manuscrito', body: 'Histórias, capítulos e cenas, na ordem do livro. Toque numa cena para abrir. O botão no canto da barra esconde ou mostra esta lista.', optional: true },
      {
        target: '.write-pos, .page-pos',
        title: 'Onde você está',
        body: 'A história e a posição da cena (“cena 3 de 8”). Um toque abre a lista de cenas.',
        optional: true,
      },
      {
        target: '[data-tour="editor"]',
        title: 'A página',
        body: `Escreva aqui; o título fica em cima. Na Revisão, os nomes das fichas que você já tem ficam com um sublinhado pontilhado (na Página, não). ${modKey} + clique num nome abre a ficha.`,
      },
      {
        target: '.scene-frame, .scene-frame-add',
        title: 'O que esta cena precisa fazer',
        body: 'Até três linhas: quem quer o quê, o que atrapalha e como termina. Fica no alto da Página para lembrar o rumo da cena. É opcional.',
        optional: true,
      },
      {
        target: '.scene-end',
        title: 'Depois desta cena',
        body: 'No fim do texto: a próxima cena da história e “Nova cena depois desta”, que entra logo em seguida (e não no fim do livro).',
        optional: true,
      },
      { target: '.resume', title: 'Onde você parou', body: 'A última frase da cena. “Continuar” leva o cursor para o fim do texto. Some quando você começa a escrever.', optional: true },
      {
        target: '.scene-text',
        title: 'Selecione um trecho',
        body: 'Aparece uma barra para: Vincular o trecho a uma ficha, guardar um Fato (com quem disse e se é verdade), criar uma Ficha, “Muda ou revela” (o trecho vira uma fase do personagem ou marca quando o leitor descobre algo), Comentar ou Guardar em Ideias. No celular, a barra fica em cima do teclado. Nada vira ficha sozinho.',
      },
      {
        target: '.scene-review',
        title: 'Esta cena',
        body: 'Na Revisão: como a cena termina (melhor, pior ou igual), o cartão, as pistas que ela planta, avança ou paga e as perguntas abertas. As setas passam para a cena vizinha.',
        optional: true,
      },
      { target: '.margin-review, [aria-label="Mostrar margem"], .margin-sheet-handle', title: 'Nomes novos', body: NOMES_NOVOS, optional: true },
      { target: '[data-tour="margem"]', title: 'A margem', body: 'Sugestões do texto (um primeiro nome sozinho vira apelido; “Ilvani, uma dunmer” sugere a espécie), quem aparece no parágrafo e na cena, comentários, leitores beta, pistas ligadas a quem está em cena e perguntas de continuidade. Dá para fechar.', optional: true },
      {
        target: '.margin-sheet-handle',
        title: 'A margem no celular',
        body: 'Na Revisão do celular, a margem fica numa gaveta embaixo: o texto continua à vista em cima. Toque na alça para abrir ou fechar.',
        optional: true,
      },
      {
        target: '.text-menu-btn',
        title: 'Aa: o jeito da página',
        body: 'Tamanho e fonte da letra, largura da página, a linha no meio da tela, só o parágrafo atual e o som ao digitar. Muda na hora e vale para este aparelho.',
        optional: true,
      },
      {
        target: '.write-bar-actions, .clean-tools-btn',
        title: 'Detalhes da cena',
        body: `Estado, história, ponto de vista, local, data, elenco, sinopse e notas. No menu de três pontos: procurar e trocar (${modKey}+F, na cena ou no livro todo), versões da cena, ler, exportar e apagar. Ao lado, o modo foco (e, na Revisão, a margem).`,
      },
      { target: '.write-foot', title: 'Rodapé', body: 'As palavras da cena e as de hoje (com a meta), o Sprint (escrever sem parar por alguns minutos) e, na Página, quantas perguntas esperam a Revisão. No celular, ficam as palavras, “Fechar o dia” e, no canto, o Menu.' },
    ],
  },
  'escrever-vazio': {
    title: 'Escrever',
    steps: [
      { target: '.write-welcome .btn', title: 'A primeira cena', body: 'Cria uma cena e abre a página para escrever. Histórias e capítulos podem vir depois, no Manuscrito, ou nunca.' },
      {
        title: 'Depois da primeira cena',
        body: 'Esta tela vira a página de escrever. O (?) passa a mostrar o texto, a barra da seleção, os nomes novos (contados no botão Revisar da margem), os detalhes da cena e o rodapé com as metas e o Sprint.',
      },
    ],
  },
  organizar: {
    title: 'Cenas',
    steps: [
      LIVRO_ATUAL,
      { target: '.organize-by', title: 'Ver por', body: 'As mesmas cenas de seis jeitos: em ordem (uma linha por cena), no Mural (o modelo, a faixa e os cartões), por lugar, por pessoa, a Presença (quem aparece em cada uma) e o Ritmo (o tamanho delas).', optional: true },
      {
        target: '.scene-list',
        title: 'As cenas',
        body: 'Uma linha por cena: a cor do lugar na beirada, as palavras e quem está nela. Toque para abrir. Vendo em ordem, arraste pelo número para mudar a ordem; no teclado, use as setas no número.',
        optional: true,
      },
      {
        target: '.story-map-structure',
        title: 'Modelo da história',
        body: 'Livre, Três atos, Save the Cat ou Jornada do herói, para cada história. O modelo só desenha os atos e os momentos sobre a faixa; não muda nada no texto.',
        optional: true,
      },
      {
        target: '.map-strip-wrap',
        title: 'A faixa',
        body: 'Cada cena ocupa o tamanho que tem no livro, na cor de como termina: melhor, pior ou igual (você marca no cartão). Os traços mostram onde os momentos do modelo costumam cair. Toque numa cena para achar o cartão.',
        optional: true,
      },
      {
        target: '.cork-acts',
        title: 'Os cartões',
        body: 'Cada cena com o cartão (quem quer o quê, o que atrapalha, como termina), a marca de como ela termina e o estado, separados por ato (numa tela larga, os atos ficam lado a lado). Arraste pela alça ⠿ para mudar a ordem ou levar para outra história; no teclado, use as setas na alça.',
        optional: true,
      },
      { target: '.organize-view .table-wrap', title: 'Presença', body: 'Cada linha é uma cena e cada coluna um personagem: ponto de vista, presente ou só mencionado. Bom para ver quem sumiu da história.', optional: true },
      { target: '.rhythm', title: 'Ritmo', body: 'O tamanho de cada cena, quantas cenas cada ponto de vista tem e as tramas ainda abertas.', optional: true },
      { title: 'Tudo vem das cenas', body: 'Estado, história, ponto de vista e elenco são os Detalhes da cena, no Escrever. Mudou lá, muda aqui.' },
    ],
  },
  guia: {
    title: 'Guia',
    steps: [
      { target: '.guide-search', title: 'Procurar', body: 'Escreva o que quer fazer (mapa, segredo, dados, capa): o Guia mostra as partes que tratam disso, já abertas.' },
      { target: '.guide-area', title: 'Área por área', body: 'Cada área do Papirus com as suas partes. Toque numa parte para ver tudo o que ela faz; “Abrir” leva até ela.' },
    ],
  },
  mundo: {
    title: 'Início do Mundo',
    steps: [
      { target: '.world-home .entry-next', title: 'O seu mundo', body: 'O começo da seção Mundo, no celular: quanto já existe, a última ficha que você mexeu e o que dá para criar daqui.' },
      { target: '.world-home .entry-tiles', title: 'Criar e brincar', body: 'Uma ficha nova, uma lenda (um texto de dentro do mundo), Rolar (boatos, encontros e segredos tirados do seu mundo) e a Wiki. Com o mundo vazio, a semente: cinco perguntas e nascem as primeiras fichas.' },
      { target: '.world-lines .day-line', title: 'O que falta no mundo', body: 'Fichas sem resumo, soltas, lugares fora do mapa. Toque para ver a lista, trazer um mundo de outro app e o nível do mundo.' },
      { target: '.world-lines [aria-label="O seu atlas"]', title: 'O atlas', body: 'Um lugar acende quando tem resumo e aparece numa cena ou ligação. O que acendeu nunca apaga.', optional: true },
    ],
  },
  arrumar: {
    title: 'Para arrumar',
    steps: [
      { title: 'Para arrumar', body: 'As partes chatas de cuidar do mundo, num lugar só. Nada aqui é obrigatório: a página só aponta o que ainda falta, e você decide o que vale a pena.' },
      { target: '[data-tour="tidy-arrival"]', title: 'O que chegou', body: 'Depois de trazer um mundo, este cartão resume o que entrou (fichas, ligações, datas). “Entendi” tira o cartão e ele não volta.', optional: true },
      { target: '[data-tour="tidy-next"]', title: 'Por onde começar', body: 'Um passo de cada vez: a página destaca o aviso que mais ajuda agora. “Começar” (ou “Revisar”) leva até ele. Os outros ficam logo abaixo, mais compactos.', optional: true },
      { target: '[data-tour="tidy-care"]', title: 'Dez minutos', body: 'Três coisas pequenas, uma por vez: um nome sem ficha, uma ficha solta e um lugar fora do mapa. Resolva ali mesmo ou pule; o resto espera aqui. O céu embaixo acende conforme as fichas ganham ligação.', optional: true },
      { target: '[data-tour="tidy-groups"]', title: 'O que arrumar', body: 'As partes chatas de cuidar do mundo, num lugar só: fichas que nasceram só com o nome, fichas em rascunho, soltas, fora do mapa, ideias paradas. Cada aviso diz quantas são e por que importa. “Revisar” leva até elas; as fichas em rascunho vão para o Completar.', optional: true },
      { target: '.tidy-aviso .btn-ghost', title: 'Está bom assim', body: 'Nada aqui é obrigatório. “Esconder” tira um aviso que não importa para você (um mundo sem mapa, por exemplo). Ele não some do mundo: volta em “Avisos escondidos”, no fim da página.', optional: true },
      { target: '.tidy-empty', title: 'Tudo em dia', body: 'Quando não há nada esperando, a página diz isso. Ela só mostra o que ainda falta; não dá nota nem cobra o mundo inteiro.', optional: true },
    ],
  },
  completar: {
    title: 'Completar',
    steps: [
      { target: '[data-tour="completar-fila"]', title: 'A fila', body: 'As fichas em Rascunho, uma por vez. Vêm primeiro as que nasceram só com o nome e, dentro de cada etapa, as mais citadas nas cenas e nas ligações. O contador diz onde você está na etapa (“Só com o nome: 3 de 23”) e, ao lado da barra, na fila toda. “Filtrar” deixa só um tipo de ficha ou só as que aparecem nas cenas. A fila lembra de onde você parou: a ficha marcada sai, a pulada vai para o fim, e “Desfazer” volta o último passo.' },
      { target: '[data-tour="completar-ficha"]', title: 'A ficha', body: 'No alto, uma frase sobre ela (o que aparece nas listas e na wiki). Logo abaixo, “O que já se sabe” junta o que o mundo conta dela (cenas, fatos, ligações), em três linhas; “Ver tudo” mostra o resto. O tipo, onde fica e “Quem é” ficam em “Mais detalhes”, fechado. O resto está em “Abrir a ficha inteira”.', optional: true },
      { target: '[data-tour="completar-botoes"]', title: 'Os botões', body: 'A barra fica fixa embaixo da tela, ao alcance do polegar. “Pronta” muda o “Quão pronta” da ficha e passa para a próxima. “Pular” deixa para depois. Em “Mais”: “Quase pronta” (também muda o “Quão pronta”) e “Está bom assim”, que tira a ficha da fila sem mudar nada nela (uma figurante que só precisa do nome, por exemplo). Nada aqui é obrigatório.', optional: true },
    ],
  },
  nomes: {
    title: 'Nomes',
    steps: [
      { title: 'Nomes', body: 'Duas coisas que o texto e as fichas deixam passar: nomes que as cenas citam e ainda não têm ficha, e fichas com nomes quase iguais. Nada é criado nem juntado sem o seu toque.' },
      { target: '[data-tour="nomes-texto"]', title: 'Nomes sem ficha', body: 'Um nome por vez, dos mais citados para os menos, com o trecho onde aparece. Diga quem é e toque em “Criar a ficha”; se for outro jeito de chamar alguém, “É outro nome…”; “Não é nome” nunca mais sugere (volta em Ajustes) e “Depois” só tira da frente. “Ver em lista” mostra todos, para resolver vários de uma vez.', optional: true },
      { target: '[data-tour="nomes-parecidos"]', title: 'Nomes parecidos', body: 'Duas fichas do mesmo tipo com nomes quase iguais (um erro de digitação, talvez). Só você sabe se são a mesma. Se forem, “Juntar…” deixa você escolher qual fica: o que está ligado à outra (ligações, cenas, datas, mapa) passa para ela, o nome dela vira apelido e nada escrito se perde; a que sai fica 30 dias na Lixeira. Se não forem, “São diferentes” tira o par da lista, e ele volta em “Pares que são diferentes”.', optional: true },
    ],
  },
  trazer: {
    title: 'Trazer',
    steps: [
      { title: 'Trazer um mundo', body: 'Se o seu mundo já existe em outro lugar (notas do Obsidian, uma exportação do Kanka ou do World Anvil, um .zip ou um mundo em JSON), traga para cá. Nada é apagado, o que já existe aqui não se repete e o texto que você escreveu nunca é trocado.' },
      { target: '[data-tour="trazer-lista"]', title: 'As caixas da mudança', body: 'Uma caixa por tipo de ficha, com o que há dentro na etiqueta: novas, só com o nome (citadas no arquivo sem ter a sua) e as que já existem e ganham o que falta. A marca da caixa leva ou deixa tudo dela; um toque na etiqueta abre a lista, para escolher ficha por ficha. “Parece com…” avisa de um nome parecido com outro (um erro de digitação, talvez).', optional: true },
      { target: '.foreign-json', title: 'Mundo em JSON', body: 'Baixe o seu mundo, um modelo para preencher ou cole aqui um JSON. O “Desfazer” volta tudo o que foi trazido, de uma vez.', optional: true },
    ],
  },
  wiki: {
    title: 'Wiki',
    steps: [
      { target: '.wiki-view-preview', title: 'Prévia', body: 'A wiki como os leitores vão ver, atualizada a cada mudança. Dá para clicar e navegar nela, ou abrir em tela cheia. A capa mostra primeiro quem tem papel na história e quem mais aparece no mundo.', optional: true },
      { target: '.wiki-styles', title: 'Estilo', body: 'Clássico, Moderno, Pergaminho ou Noturno. Embaixo, a cor e a letra; em “Abertura”, o título e as boas-vindas; em “O que aparece” e “Seções”, o que entra.', optional: true },
      { target: '[data-tour="wiki-link"]', title: 'Link para mandar', body: 'Um endereço para mandar aos jogadores ou leitores: abre a wiki no celular, sem conta e sem segredos, e acompanha as mudanças do mundo. Ele mora em Compartilhar (precisa da conta), onde você também escolhe até que cena a wiki do link vai (para não dar spoiler); dá para trocar ou desligar o link quando quiser.', optional: true },
      { target: '.wiki-view [aria-labelledby="wiki-titulo"]', title: 'Baixar', body: 'O que entra (tudo menos segredos, ou só até uma cena) e o formato: site, texto ou dados.' },
    ],
  },
  livro: {
    title: 'Publicar',
    steps: [
      LIVRO_ATUAL,
      { target: '.book-head-actions', title: 'Novo livro', body: 'Junte histórias num livro à parte, com a sua capa (uma série pode ter um por volume, no mesmo estilo).', optional: true },
      { target: '.shelf', title: 'Estante', body: 'Com mais de um livro, toque num deles para ver; o escolhido tem a borda e o ✓.', optional: true },
      { target: '.book-hero', title: 'Seu livro', body: 'A capa e o título. Toque na capa para diagramar; arraste para girar o livro. Ainda sem livro? “Criar o livro” junta as histórias com uma capa.' },
      {
        target: '[data-tour="livro-acoes"]',
        optional: true,
        title: 'Baixar, ler e folhear',
        body: '“Baixar o livro” tem todos os formatos, sempre do livro: PDF para imprimir, e-book, Word, texto, a capa para gráfica e a wiki do mundo. “Ler” é o texto como o leitor vê; “Folhear”, as páginas diagramadas virando. No “⋯”: o próximo volume com o mesmo estilo, importar um texto (.docx, .md ou .txt) e tirar da estante.',
      },
      {
        target: '[data-tour="livro-caminho"]',
        optional: true,
        title: 'Antes de publicar',
        body: 'Quatro linhas, cada uma com o que achou: o texto, revisar, o que os leitores disseram e a diagramação (capa, letras e estilo). ✓ está pronto; ! vale olhar. Nada é obrigatório: toque na linha para ir resolver.',
      },
      { target: '.shelf-publish', title: 'No seu perfil', body: 'Com uma conta, escolha quem vê este livro no seu perfil: só você, os amigos ou todo mundo, com uma sinopse de contracapa.', optional: true },
      { target: '.book-how', title: 'Como funciona', body: 'Os passos para chegar ao livro pronto.', optional: true },
    ],
  },
  fichas: {
    title: 'Fichas',
    steps: [
      LIVRO_ATUAL,
      {
        target: '.edit-tabs',
        title: 'Editar por partes',
        body: 'Em Editar, a ficha vem em abas: Básico (nome, Quem é, descrição, campos), Ligações, Mundo (cultura, língua, crença, poderes), Tempo (as versões ao longo da história) e Referências. “Tudo” mostra o formulário inteiro. A barra de Versões fica no alto, como na leitura.',
        optional: true,
      },
      {
        target: '.entity-role',
        title: 'O papel na história',
        body: 'Protagonista, antagonista, secundário ou figurante. Aparece na ficha e na lista (que pode ordenar por papel). Num universo com vários livros, o papel pode mudar de um livro para outro (em “O básico”, no lápis do topo da ficha).',
        optional: true,
      },
      { target: '[data-tour="partes"]', title: 'As partes do Mundo', body: 'Fichas, Ligações, Mapas e a Linha do tempo (que também aparece na História). Toque para trocar de parte.', optional: true },
      { target: '.area-roll', title: 'Rolar no mundo', body: 'Sem ideia? Role um boato, um encontro, um segredo ou uma festa: o sorteio usa os lugares, povos e personagens do seu mundo, e os nomes novos saem na língua de um povo. O que gostar vira pista (Trama) ou ideia. As tabelas que você cria na Mesa entram também.', optional: true },
      { target: '.area-mural', title: 'Mural', body: 'As referências de todas as fichas juntas, ficha por ficha: imagens, músicas, vídeos, trechos e outras obras. Os botões do alto mostram só o que você pegou de cada uma (voz, clima…). Só você vê. Aparece quando alguma ficha já tem referências.', optional: true },
      { target: '.truth-field', title: 'A verdade', body: 'Ao editar a ficha, “A verdade” é o que só você sabe: o leitor descobre na cena que você escolher e, até lá, lê o que se conta (se você escrever). Fica escondida na wiki com limite, no modo leitor e no link de leitura, como o “Esconder do leitor até…”.', optional: true },
      { target: '.ftree-section', title: 'Árvore da ficha', body: 'Espécie, facção, reino ou religião podem ser divididos em galhos (Dragões → Cromáticos → Vermelho). Toque em “Dividir em tipos” ou use “Árvore” no “+” das Fichas: o + cria um galho novo, Mover troca de lugar e Tirar solta. Por baixo são as listas e o “fica dentro de” da ficha.', optional: true },
      {
        target: '.split-list .quick-create, .fichas-view .fab',
        title: 'Nova ficha',
        body: 'Escreva o nome, escolha o tipo (os seus também: navio, idioma…) e crie. No “+” (no computador, o botão de grade ao lado), “O que vamos criar hoje?”: os tipos mais usados num toque, e também árvore, tabela de sorteio, mapa, linha do tempo e várias fichas de uma vez.',
        optional: true,
      },
      { target: '.name-ideas', title: 'Sugerir nomes', body: 'Sem ideia de nome? O Papirus sugere nomes no estilo dos que você já tem e do gênero do mundo.' },
      { target: '.list-tools', title: 'Achar e ordenar', body: 'A busca acha pelo nome, apelido, etiqueta, campos e descrição. A lista pode ir por nome, pelas que mais aparecem nas cenas ou pelas mexidas por último.' },
      {
        target: '.list-modes',
        title: 'Tabela e seleção',
        body: 'Tabela mostra as fichas lado a lado, com os campos em colunas: ordene por qualquer coluna e edite na célula. Selecionar marca várias para pôr numa lista, dar uma etiqueta, mudar o tipo ou apagar.',
        optional: true,
      },
      { target: '.entity-list', title: 'A lista', body: 'Toque numa ficha para abrir ao lado (no celular, ela abre por cima). Ao lado do nome, em quantas cenas ela aparece, ou “só nas notas”.', optional: true },
      { target: '.where-chips', title: 'Nas cenas ou só nas notas', body: 'Mostre só o que a história já usa, ou só o que está nas notas. Nada precisa entrar no livro: parte do mundo fica embaixo d’água, como num iceberg.', optional: true },
      { target: '.world-overview', title: 'O mundo até aqui', body: 'Sem ficha aberta, um resumo: o que mais aparece nas cenas, o que está só nas notas e as fichas que ainda são só um nome.', optional: true },
      {
        target: '.reader-head .more-menu',
        title: 'Uma página só',
        body: 'A ficha é uma página, como numa enciclopédia, e se edita ali mesmo. O lápis do topo muda o básico (nome, resumo, apelidos e “Mais opções”). No “⋯”: editar tudo de uma vez num formulário, a ficha de jogo (num personagem da Mesa) e apagar.',
        optional: true,
      },
      {
        target: '.block-tools',
        title: 'Uma página de blocos',
        body: 'Na leitura, o lápis de cada bloco edita ali mesmo. “Arrumar a página” (no topo) sobe, desce e tira blocos; tirar não apaga os dados. “+ Bloco”, no fim, acrescenta nota, citação de uma cena ou galeria, e traz de volta o que foi tirado.',
        optional: true,
      },
      {
        target: '.reader-head .ruler-eye, .story-point',
        title: 'Até onde na história',
        body: 'O olho do alto abre a régua: a ficha muda com a história. Escolha uma cena e veja como ela está ali (a idade, as fases). “Ver como o leitor” esconde o que ele ainda não descobriu; você sempre vê a verdade, com o aviso de quando o leitor descobre. Ligada, o olho fica marcado.',
        optional: true,
      },
      {
        target: '.versions-bar',
        title: 'Versões',
        body: 'Outras versões do mesmo personagem, na própria ficha: “+ Nova versão” cria uma (outro nome, outro retrato, outro posto), a partir de uma cena ou planejada, sem cena ainda. Tocar numa mostra a ficha inteira como ela é ali; “Editar esta versão” muda só o que muda.',
        optional: true,
      },
      {
        target: '.refs-strip',
        title: 'Referências',
        body: 'O que inspira esta ficha, à vista na aba Visão e só para você: toque no + e cole um link, uma frase, o nome de um personagem de outra obra ou uma imagem. O endereço de uma imagem, de um vídeo (YouTube, Vimeo) ou de uma música (Spotify, SoundCloud) vira figura, com a capa e o nome. Tocar numa abre em grande, com o que você pegou dela.',
        optional: true,
      },
      {
        target: '.phases-read',
        title: 'Ao longo da história',
        body: 'As fases: a partir de uma cena, o que muda (nome, resumo, campos) e por quê. “Comparar” mostra o que mudou entre dois momentos. Ainda sem a cena? Uma fase planejada guarda a ideia (só você vê) até você prendê-la a uma cena. Em Editar, “Ao longo da história” cria as fases.',
        optional: true,
      },
      {
        target: '.power-tree',
        title: 'Poderes e magia',
        body: 'Num “Sistema de magia”, a árvore: cada poder pede outros antes, pode ter um custo e vir de nascença para uma espécie ou linhagem. Comece por um modelo (escolas, elementos, graus, pactos, ofícios). No personagem, o bloco Poderes diz em que cena ele aprende cada um; a árvore acende pela régua e avisa se ele usa um poder antes de aprender.',
        optional: true,
      },
      {
        target: '.refs-read',
        title: 'Referências',
        body: 'O mural do que inspirou a ficha, em colunas como num Pinterest: imagens inteiras, vídeos, músicas, links, trechos e personagens de outras obras, com o que você pegou de cada um. Toque num cartão para ver em grande (lá, “Editar” muda o nome, o texto e o que ela não é); “Nova referência” acrescenta outra. Só você vê: não vai para a wiki, o leitor nem o link.',
        optional: true,
      },
      {
        target: '.reveal-control',
        title: 'O leitor descobre depois',
        body: 'No Quem é: em que cena o leitor descobre (a espécie verdadeira, por exemplo) e o que ele vê até lá. Nos campos, “até lá…” faz o mesmo com o texto. O app avisa se a revelação chega sem nenhuma pista antes.',
        optional: true,
      },
      { target: '.kind-questions', title: 'Para começar', body: 'Numa ficha vazia, três ou quatro perguntas do tipo dela. Uma linha basta, e as respostas viram campos. Dá para pular.', optional: true },
      {
        target: '.entity-lists',
        title: 'Listas',
        body: 'Qualquer ficha junta outras com o nome que você quiser: as Raças e Criaturas de um reino, os Membros de um clã. “Adicionar” põe várias de uma vez. O que todos de uma lista têm aparece na ficha de cada um, com “de onde veio” ao lado.',
        optional: true,
      },
      { target: '.language-editor', title: 'Língua', body: 'Num povo ou cultura (e em qualquer opção do “Quem é”): escolha cartas de som, teste nomes de pessoa, lugar e família, guarde palavras num dicionário e traduza uma frase palavra a palavra. “Sugerir nomes” e “Rolar no mundo” usam esta língua.', optional: true },
      { target: '.culture-workshop', title: 'Oficina da cultura', body: 'Numa cultura: cartas sobre o dia a dia (comida, cumprimento, tabu, mortos…). Toque, escolha uma ideia ou escreva a sua: vira campo da ficha. Com as respostas, sai “Um dia na vida”. As festas de todo ano aparecem na Linha do tempo.', optional: true },
      { target: '.pantheon', title: 'Panteão e crenças', body: 'Numa religião: junte os deuses (cada um vira uma estrela, com o seu domínio) e diga quem é filho de quem. “Nova lenda” cria uma lenda ligada ao deus, para escrever o mito. Em “Quem acredita”, junte povos, grupos e pessoas. Tudo vira ligação comum: aparece em Ligações e na wiki.', optional: true },
      { target: '.power-panel', title: 'Poder e tensões', body: 'Num lugar, reino ou grupo: quem manda (com “E se cair?”, que mostra quem sente o golpe e quem pode herdar), o que produz e o que precisa (o Papirus sugere comércio entre quem produz e quem precisa) e as tensões com os outros, num medidor: calmo, tenso, em guerra. As tensões aparecem no mapa.', optional: true },
      { target: '.kv-typed', title: 'Campos com tipo', body: 'Cada campo pode ser texto, número, ano ou uma ficha. “Mãe: Ilsa” leva à ficha da Ilsa e vira ligação dos dois lados.', optional: true },
      { title: 'Fichas nascem do texto também', body: 'No Escrever, selecione um nome e escolha “Ficha”. E os nomes novos que você ainda não cadastrou aparecem no botão Revisar da margem.' },
    ],
  },
  relacoes: {
    title: 'Ligações',
    steps: [
      LIVRO_ATUAL,
      { target: '.quadro-modes', title: 'Formas de ver as ligações', body: 'Mural é o de sempre. Família mostra a árvore de parentesco (pai de, filha de, casado com…). Árvores mostra o que está dentro de quê (tipos de dragão, ordens, cidades) e deixa criar galhos. Diplomacia mostra facções e reinos com linhas de cor: aliança, guerra, paz tensa; um controle de ano mostra como mudou.', optional: true },
      { target: '[data-tour="partes"]', title: 'As partes do Mundo', body: 'Fichas, Ligações, Mapas e a Linha do tempo (que também aparece na História). Toque para trocar de parte.', optional: true },
      { target: '.area-roll', title: 'Rolar no mundo', body: 'Sem ideia? Role um boato, um encontro, um segredo ou uma festa: o sorteio usa os lugares, povos e personagens do seu mundo, e os nomes novos saem na língua de um povo. O que gostar vira pista (Trama) ou ideia. As tabelas que você cria na Mesa entram também.', optional: true },
      { target: '.graph-filters-btn', title: 'Filtros', body: 'No celular, o grafo vem primeiro. Os filtros (centrar numa ficha, tipos, um ponto da história) ficam aqui.', optional: true },
      { target: '.graph-find-btn', title: 'Achar uma ficha', body: 'A lupa leva o desenho até a ficha que você escolher e a deixa em destaque, com as ligações dela. Se ela não estiver no mapa agora, aparece só ela e quem se liga a ela.', optional: true },
      {
        target: '.graph-controls',
        optional: true,
        title: 'Centrar e filtrar',
        body: 'Centre numa ficha para ver só quem está perto dela, e até que distância. “Incluir fica em” mostra onde cada lugar fica; “Só fichas com ligações” esconde as soltas.',
      },
      { target: '.graph-mode', title: 'Ligações ou família', body: 'Com ligações de família (pai de, casado com…), dá para ver a Árvore da família. Arraste para andar por ela e aproxime com dois dedos (ou os botões + e −).', optional: true },
      { target: '.graph-bar', title: 'Tipos e tempo', body: 'Mostre ou esconda tipos de ficha. “Num ponto da história” mostra só o que vale numa cena, e o botão de tocar passa a história cena a cena.', optional: true },
      { target: '.graph-wrap', title: 'O mapa', body: 'Arraste as fichas para arrumar e o fundo para mover. Os botões + e − aproximam e afastam. Toque numa ficha para ver as ligações dela.', optional: true },
      { title: 'De onde vêm', body: 'As ligações nascem nas fichas: no modo Editar, adicione “irmão de”, “serve a”, “rival de”… Elas aparecem aqui sozinhas.' },
    ],
  },
  timeline: {
    title: 'Linha do tempo',
    steps: [
      LIVRO_ATUAL,
      { target: '[data-tour="partes"]', title: 'As partes do Mundo', body: 'Fichas, Ligações, Mapas e a Linha do tempo (que também aparece na História). Toque para trocar de parte.', optional: true },
      { target: '.area-roll', title: 'Rolar no mundo', body: 'Sem ideia? Role um boato, um encontro, um segredo ou uma festa: o sorteio usa os lugares, povos e personagens do seu mundo, e os nomes novos saem na língua de um povo. O que gostar vira pista (Trama) ou ideia. As tabelas que você cria na Mesa entram também.', optional: true },
      { target: '.timeline-view .quick-create, .timeline-view .quick-create-open', title: 'Novo evento', body: 'O nome e o ano, no calendário do seu mundo. Toque num evento para mudar o tipo (uma Era é uma faixa de tempo), a importância, quem participa e onde.' },
      { target: '.timeline-filters', title: 'Filtrar', body: 'Mostre só o que envolve certas fichas, só o que aconteceu num lugar (e nos lugares dentro dele) ou numa região pintada no mapa, só os eventos mais importantes, e escolha se as cenas com data e as sessões de jogo aparecem.' },
      { target: '.time-machine', title: 'Máquina do tempo', body: 'Arraste a régua (ou use − e +) para ver o mundo num ano: quem vivia e com que idade, quem mandava, o que existia. As Fichas e os Mapas passam a mostrar só o que existia nesse ano, com um aviso e o botão “Sair do ano”.', optional: true },
      { target: '.feast-strip', title: 'Festas de todo ano', body: 'As festas das culturas, na ordem do calendário do mundo. Toque numa para abrir a cultura.', optional: true },
      { target: '.timeline-modes', title: 'Lista ou faixas', body: '“Faixas” mostra uma faixa por personagem, reino ou lugar, com as eras no fundo. Arraste um evento para o lado para mudar o ano. As setas vão da causa para a consequência (no evento, “Causado por”), e o Papirus avisa quando a consequência ficou antes da causa. Com a régua da história num ponto, uma linha mostra onde a história está.', optional: true },
      { target: '.era-strip', title: 'Eras', body: 'As faixas de tempo do mundo, uma por linha.', optional: true },
      { target: '.timeline', title: 'Ano a ano', body: 'Os eventos, as cenas com data narrativa e as sessões de jogo com ano no mundo. Quem tem nascimento na ficha aparece com a idade daquele ano. Toque num evento para editar; numa cena, para abrir no editor; numa sessão, para abrir na Mesa.', optional: true },
      { title: 'O calendário', body: 'Meses, dias e o rótulo dos anos (como “DC”) ficam em Ajustes → Universo. O Papirus avisa datas impossíveis.' },
    ],
  },
  atlas: {
    title: 'Mapas',
    steps: [
      { target: '[data-tour="partes"]', title: 'As partes do Mundo', body: 'Fichas, Ligações, Mapas e a Linha do tempo (que também aparece na História). Toque para trocar de parte.', optional: true },
      { target: '.area-roll', title: 'Rolar no mundo', body: 'Sem ideia? Role um boato, um encontro, um segredo ou uma festa: o sorteio usa os lugares, povos e personagens do seu mundo, e os nomes novos saem na língua de um povo. O que gostar vira pista (Trama) ou ideia. As tabelas que você cria na Mesa entram também.', optional: true },
      { target: '.atlas-view .area-tools', title: 'Mapas', body: 'Cada mapa numa aba. “Adicionar mapa” envia uma imagem: desenho à mão, Inkarnate, qualquer coisa. Sem mapa? “Gerar” cria um continente com costa, montanhas, rios e florestas; “Outro” no aviso troca por outro.' },
      { target: '.atlas-toolbar', title: 'Marcar lugares', body: '“Marcar lugar” e toque no mapa para pôr um marcador ligado a uma ficha. Os botões − e + mudam o zoom, e os tipos mostram ou escondem marcadores.', optional: true },
      { target: '.atlas-route-pick', title: 'Caminho de', body: 'Escolha um personagem: o trajeto dele pelas cenas aparece no mapa, numerado na ordem.', optional: true },
      { target: '.atlas-toolbar', title: 'Rotas e dias de viagem', body: '“Rota”: toque num lugar e depois em outro para ligar os dois. Toque no número da rota para escolher estrada, trilha, rio ou mar e os dias (ou dê a escala do mapa). No “Caminho de” um personagem, o Papirus avisa quando a história o faz viajar rápido demais entre duas cenas com data. Em “Mais”, as camadas mostram ou escondem fronteiras, povos, crenças e rotas.', optional: true },
      { target: '.atlas-scroll', title: 'O mapa', body: 'No celular, um dedo move o mapa e dois dedos aproximam (um arrasto que começa num marcador não o abre). Toque num marcador para ver a ficha, mudar o nome que aparece no mapa, Mover ou Remover. “Ampliar” abre o mapa em tela cheia, com os lugares numa gaveta (“Lugares”). Com o mouse, dá para arrastar o marcador.', optional: true },
      { title: 'Nas fichas também', body: 'Cada ficha mostra o pedaço do mapa onde ela está (num personagem, o caminho dele pelas cenas). Numa campanha, o mestre revela o mapa aos jogadores; no celular deles aparecem só os marcadores que a mesa já conhece.' },
    ],
  },
  historia: {
    title: 'História',
    steps: [
      LIVRO_ATUAL,
      { target: '[data-tour="partes"]', title: 'As partes da História', body: 'A Visão, as Cenas, as Pistas e Quem sabe o quê: a história de cima, cena por cena, o que ficou no ar e o que cada um sabe. Toque para trocar de parte.', optional: true },
      { target: '.story-here', title: 'Onde você está', body: 'A cena em que você parou, dentro do livro inteiro. Cada pedaço da faixa é uma cena, do tamanho que ela tem; toque para abrir.' },
      { target: '.story-look', title: 'Vale olhar', body: 'Uma pergunta por vez, tirada só do que você marcou e do que dá para contar (quem some, o que está parado, onde cai o meio). Se é de propósito, diga, e ela não volta.', optional: true },
      { target: '.story-clues', title: 'O que ficou no ar', body: 'As pontas soltas, com o caminho de cada uma pelo livro. Tracejada quer dizer que ela começou e está parada há um bom pedaço.', optional: true },
      { target: '.story-knowing', title: 'Quem sabe o quê', body: 'A porta para os fatos: o que é verdade, quem sabe e se o leitor já viu.', optional: true },
    ],
  },
  tramas: {
    title: 'Pontas soltas',
    steps: [
      LIVRO_ATUAL,
      { target: '[data-tour="partes"]', title: 'As partes da História', body: 'As promessas ao leitor, o que cada um sabe e as outras partes da história. Toque para trocar.', optional: true },
      { target: '.seeds-view .quick-create, .seeds-view .quick-create-open', title: 'Anotar', body: 'Uma arma na parede, uma frase que vai voltar, uma pergunta sem resposta. Uma linha basta.', optional: true },
      { target: '.seeds-view .end-card', title: 'O caminho de cada uma', body: 'A linha mostra onde ela começa, por onde passa e onde volta. Toque no nome para ver cena por cena, pôr uma pista ou mudar qualquer coisa.', optional: true },
      { target: '.seeds-view .end-answers', title: 'Três respostas', body: 'Já amarrei, vai voltar em tal cena, ou deixar em aberto de propósito. As amarradas ficam dobradas embaixo. Nenhuma precisa ser resolvida.', optional: true },
      { title: 'Lembretes no texto', body: 'Quando alguém ligado a uma ponta solta volta a uma cena, ela aparece na margem do Escrever, para você não esquecer.' },
    ],
  },
  conhecimento: {
    title: 'Quem sabe o quê',
    steps: [
      LIVRO_ATUAL,
      { target: '[data-tour="partes"]', title: 'As partes da História', body: 'As promessas ao leitor, o que cada um sabe e as outras partes da história. Toque para trocar.', optional: true },
      { target: '.secret-search', title: 'Procurar', body: 'Um segredo, por qualquer palavra dele, ou uma pessoa, para ver o que ela sabe.' },
      { target: '.secret-people', title: 'O que alguém sabe', body: 'Toque num rosto: o que a pessoa sabe até ali e, dobrado embaixo, o que ainda não. “O leitor” é mais um deles.', optional: true },
      { target: '.secret-where', title: 'Até onde da história', body: 'Começa na cena em que você está. Troque a cena para ver quem já sabia naquela hora. Ao lado, dá para ver só segredos, boatos ou mentiras.', optional: true },
      { target: '.secret-cards', title: 'Um cartão por segredo', body: 'Os rostos de quem sabe e desde qual cena. Os apagados só ficam sabendo depois. Toque para marcar mais alguém ou mudar qualquer coisa.', optional: true },
      { target: '.secret-new', title: 'Anotar um segredo', body: 'Uma frase basta. Também dá para selecionar um trecho no Escrever e escolher “Fato”: o trecho fica guardado junto.', optional: true },
    ],
  },
  inbox: {
    title: 'Ideias',
    steps: [
      { target: '.inbox-capture', title: 'Anotar', body: `Escreva antes que fuja e guarde. De qualquer tela: ${modKey} Shift I.` },
      { target: '.inbox-view .view-top .btn', title: 'Importar', body: 'Traga notas de um arquivo .txt ou .md; textos longos viram vários itens.' },
      { target: '.inbox-view .filter-chips', title: 'Abertos e guardados', body: 'O que ainda espera, o que você já resolveu (Feito) e o que arquivou.' },
      { target: '.inbox-actions', title: 'O que fazer com cada ideia', body: 'Criar ficha, Virar cena, guardar como Fato ou procurar Nomes novos no texto. Depois, marque como Feito ou arquive. Nada vira ficha sozinho.', optional: true },
    ],
  },
  archivist: {
    title: 'Perguntar ao mundo',
    steps: [
      { target: '.archivist-intro:not(.archivist-closed)', title: 'Pergunte ao seu mundo', body: 'O que a ferramenta faz e perguntas de exemplo com os nomes do seu mundo. Toque numa para começar. É opcional: precisa de uma chave da Anthropic.', optional: true },
      { target: '.archivist-view .view-top .btn', title: 'Chave e modelo', body: 'Usa a sua chave da API da Anthropic, guardada só neste navegador; cada pergunta é cobrada na sua conta. Escolha o modelo e a profundidade.', optional: true },
      { target: '.archivist-ask', title: 'Pergunte', body: 'Sobre a sua lore: quem sabe o quê, o que não fecha, como algo aconteceu. A resposta só lê; nunca muda nada no universo.', optional: true },
      { target: '.archivist-options', title: 'O que vai junto', body: 'Só vai o que tem a ver com a pergunta. Escolha fichas extras, se vão segredos e trechos do manuscrito, e veja exatamente o que será enviado antes.', optional: true },
      { title: 'Sem IA, se você quiser', body: 'Em Ajustes e dados, Universo, “Este universo nunca usa IA” fecha esta tela e não deixa nada sair para uma IA.' },
      { target: '.archivist-history', title: 'Respostas', body: 'Ficam só nesta visita. Guarde em Ideias o que quiser manter.', optional: true },
    ],
  },
  // Os modos (dez/2026): o passeio mora no Guia (parte do Início) e explica o menu de quatro modos.
  modos: {
    title: 'Modos',
    steps: [
      {
        target: '[data-tour="modos-app"], [data-tour="secao"]',
        title: 'Escrita, Mundo, Mesa e Organizar',
        body: 'Quatro modos, cada um com as suas partes (no celular, no primeiro botão da barra). Escrita: Início, Escrever, História e Publicar. Mundo: Fichas, Ligações, Mapas e Linha do tempo. Mesa: Preparar, Personagens, O grupo sabe e Dados. Organizar: Para arrumar, Completar, Nomes e Trazer (no nível Completo). Um toque troca de modo.',
        optional: true,
      },
      { target: '[data-tour="menu"]', title: 'As partes do modo', body: 'No celular, a barra de baixo mostra as partes do modo aberto; no computador, o menu do lado. Ideias, Guia e Ajustes ficam no menu em todos os modos (no celular, em “Mais”).' },
      { title: 'O modo segue a tela', body: 'Tocou num nome no texto e a ficha abriu? O app passa para o Mundo sozinho, e o “voltar” traz de volta para a Escrita. A Linha do tempo mora no Mundo, e a História tem um botão que leva até ela. O app lembra o último modo de cada universo.' },
      { title: 'Menu mais curto', body: 'Não usa alguma área? Esconda em Ajustes › Menu e ajuda: ela sai do menu, mas continua na busca, e nada é apagado.' },
    ],
  },
  config: {
    title: 'Ajustes',
    steps: [
      { target: '.settings-search', title: 'Procurar', body: 'Escreva o que procura (tema, backup, calendário) e só aparece o que tem a ver.' },
      {
        target: '.settings-nav',
        title: 'Três grupos',
        body: 'Este universo (nome, tipo, metas, calendário, dados e backup, lixeira, importar e wiki), este aparelho (aparência, escrita, menu) e a sua conta. O servidor próprio fica em Avançado, fechado: só quem hospeda o próprio Papirus precisa dele.',
      },
      { target: '.settings-scope', title: 'Para quem vale', body: 'Cada painel diz se vale só para este universo, para este aparelho ou para a conta.', optional: true },
      { target: '.settings-grid', title: 'Os ajustes', body: 'Tudo muda na hora e fica salvo. Apagar o universo fica no fim de Universo e pede confirmação. Baixar o livro (Word, EPUB, PDF) fica em Publicar.' },
      { target: '#historico-titulo', title: 'O que mudou', body: 'Em Lixeira e histórico: quem mudou o quê, de que aparelho e quando. Toque numa mudança para ver as palavras que entraram e saíram e, se quiser, voltar atrás. Quando outro aparelho ou outra pessoa muda algo, um aviso diz e leva para cá. Também dá para abrir pelo Ctrl K (“Ver o que mudou”). Se aparecer “Cópias de conflitos”, são itens “(versão de …)” guardados quando dois aparelhos mudaram a mesma coisa: compare e apague os que não precisa.', optional: true },
      { target: '.settings-nav', title: 'Não acha uma função?', body: 'Em “Todas as ferramentas” está cada área do Papirus com uma frase do que ela faz e um toque para abrir. No celular, o mesmo atalho fica no fim do menu “Mais”.', optional: true },
      { title: 'Simples ou Completo', body: 'Em Universo, o exemplo ao lado das opções mostra o que muda na ficha: o Simples guarda só o essencial; o Completo acrescenta verdade/boato/segredo, “Quão pronta”, listas, “No jogo” e a Trama. Trocar não apaga nada.' },
      { title: 'Ajuda', body: 'Em Menu e ajuda dá para refazer o tour completo. Em cada tela, o botão (?) explica só ela.' },
    ],
  },

  // ─── Janelas que funcionam como tela ─────────────────────────────
  revisao: {
    title: 'Revisão',
    steps: [
      {
        target: '.modal .tabs',
        title: 'Três listas',
        body: 'Nomes novos (palavras com maiúscula, no meio da frase, que ainda não têm ficha), Perguntas de continuidade e Pendências (o que você marcou como erro, fatos em rascunho e ideias esperando).',
      },
      { target: '.review-toolbar', title: 'Onde procurar', body: 'Só nesta cena ou em todo o manuscrito. Marque vários nomes para criar as fichas ou ignorar de uma vez.', optional: true },
      {
        target: '.candidate',
        title: 'Cada nome novo',
        body: 'Quantas vezes aparece e um trecho onde está. Criar ficha (escolha o tipo), “É outro nome de…” (vira apelido de uma ficha), Deixar em aberto ou Ignorar (nunca mais sugerir; dá para desfazer em Ajustes → Escrita).',
        optional: true,
      },
      { title: 'Só uma sugestão', body: 'A busca é simples e pode errar ou deixar passar nomes. Nada é criado sem o seu clique.' },
    ],
  },
  nascimento: {
    title: 'Nascimento da ficha',
    steps: [
      { target: '.birth-face', title: 'Rosto', body: 'Toque no círculo para pôr um retrato, escreva em uma linha quem é e cole as referências que inspiram a ficha (imagem, link, frase, outra obra).', optional: true },
      { target: '.birth-spark', title: 'Faísca', body: 'Uma pergunta por carta. Sem ideia? “Sortear do meu mundo” inventa uma resposta com os lugares, grupos e pessoas que já existem. As respostas viram campos da ficha.', optional: true },
      { target: '.birth-world', title: 'Lugar no mundo', body: 'Toque numa ficha e escolha como as duas se ligam (“nasceu em”, “faz parte de”, “rival de”…). As ligações nascem junto.', optional: true },
      { target: '.birth-dots', title: 'No seu ritmo', body: 'Deslize ou use Próxima e Voltar. “Pular” vai direto para a ficha; tudo o que você escreveu fica guardado.' },
    ],
  },
  versoes: {
    title: 'Versões',
    steps: [
      { target: '#version-name', title: 'Guardar o texto atual', body: 'Dê um nome (como “antes de mudar o final”) e guarde: essa vai junto com o universo para a nuvem. Além disso, a cena guarda sozinha uma versão por dia, neste aparelho (e no backup).' },
      { target: '.version-list', title: 'As versões', body: 'Toque numa para comparar com o texto de agora.', optional: true },
      { target: '.version-detail', title: 'Comparar e voltar', body: 'O que entrou e o que saiu desde aquela versão. “Voltar para esta versão” guarda o texto atual como versão antes, então nada se perde.', optional: true },
    ],
  },
  'revisar-livro': {
    title: 'Revisar o livro',
    steps: [
      { target: '.review', title: 'Só apontamentos', body: 'O livro é seu: nada aqui muda sozinho. Primeiro o que o Papirus arruma; depois, cena a cena, o que vale olhar.' },
      { target: '[aria-label="O Papirus arruma"]', title: 'O Papirus arruma', body: 'Tipografia de livro (travessões, aspas, reticências, espaços): “Arrumar tudo” corrige no livro todo de uma vez, e dá para desfazer.', optional: true },
      {
        target: '[aria-label="Vale olhar"]',
        title: 'Vale olhar',
        body: 'Cena a cena, começando pelas que têm mais: frases longas, repetições, cenas curtas e nomes escritos de jeitos diferentes. Nada aqui é erro.',
        optional: true,
      },
      { target: '.review-words', title: 'Repetições', body: 'As palavras que mais se repetem na cena, com quantas vezes. O olho riscado ignora uma palavra que é tema do livro.', optional: true },
      { target: '.review-item', title: 'Ir até o trecho', body: 'Toque num apontamento para abrir a cena.', optional: true },
    ],
  },
  compartilhar: {
    title: 'Compartilhar',
    steps: [
      { target: '.share-tabs', title: 'Dois jeitos', body: 'Mandar um link: quem tiver o link lê, sem conta. Convidar pessoas: cada uma entra com o e-mail dela, para ver ou para escrever junto com você. Este passeio mostra a aba aberta.' },
      { target: '.share-what', title: 'O que o link abre', body: 'O livro, cena por cena; a wiki do mundo, com o visual da página Wiki e só até a cena que você escolher; ou o universo inteiro. Com vários livros, você escolhe qual.', optional: true },
      { target: '.share-send', title: 'Mandar', body: 'Enviar abre os seus aplicativos, com o nome da obra no recado. Copiar leva só o endereço.', optional: true },
      { target: '[aria-labelledby="share-link"]', title: 'Opções do link', body: 'Copiar com o título, trocar ou desligar o link. Trocar ou desligar faz o que você já mandou parar de funcionar.', optional: true },
      { target: '.share-invite', title: 'Convidar', body: 'O e-mail da pessoa e o que ela pode fazer. Ela entra no Papirus com esse e-mail e o universo aparece em “Compartilhados com você”.', optional: true },
      { target: '.share-members', title: 'Quem tem acesso', body: 'Troque o que cada pessoa pode fazer, ou tire o acesso, quando quiser.', optional: true },
      { target: '[aria-labelledby="share-segredos"]', title: 'Segredos', body: 'Vale para o link e para quem só pode ver. Desmarcado, fichas, fatos e ligações secretas e os trechos de segredo não saem do seu Papirus. Quem pode editar vê tudo.', optional: true },
      { title: 'Quem garante', body: 'Quem pode o quê é o servidor que garante, não só a tela.' },
    ],
  },
  entrar: {
    title: 'Entrar',
    steps: [
      { target: '.auth-seal', title: 'A conta é opcional', body: 'Sem conta, tudo fica neste aparelho. Com conta, os universos vão para todos os seus aparelhos e você ganha um perfil para amigos verem a sua estante.' },
      { target: '.auth-form', title: 'E-mail e senha', body: 'O olho ao lado da senha mostra o que você digitou. Para criar conta basta o e-mail e uma senha; o @ sai do e-mail e dá para trocar depois, em Sua conta.', optional: true },
      { target: '.auth-google', title: 'Entrar com o Google', body: 'Se o seu Papirus tem o Google ligado, este botão entra com a sua conta Google, sem senha. O perfil já nasce com o seu nome, e o @ sai do e-mail.', optional: true },
      { target: '.auth-code', title: 'Código do e-mail', body: 'Pediu o link por e-mail? Se ele trouxe um código de 6 números, digite aqui e entre sem abrir o link. É o jeito certo no iPhone com o app na tela inicial, onde o link abre no Safari.', optional: true },
      { target: '.auth-switch', title: 'Entrar ou criar', body: 'Já tem conta? Entre. Senão, toque em “Criar conta”. Sem senha? “Entrar sem senha” manda um link para o seu e-mail.', optional: true },
    ],
  },
  conta: {
    title: 'Sua conta',
    steps: [
      { target: '.social-me', title: 'Você', body: 'O seu nome, o seu @ e o e-mail da conta.' },
      {
        target: '.social-tabs',
        title: 'As seções',
        body: 'Atividade (o que os amigos fizeram), Perfil (como os outros te veem, com “Editar perfil”, o seu link e se os amigos sabem quando você bate a meta), Amigos (procure pelo @ e aceite pedidos), Desafios (entre amigos) e Conta (sincronização dos universos e sair).',
      },
      { title: 'Seus livros', body: 'Só aparecem no seu perfil se você escolher, livro por livro, em Publicar: só você, amigos ou todo mundo.' },
    ],
  },
  perfil: {
    title: 'Perfil',
    steps: [
      { target: '.social-profile-head', title: 'A pessoa', body: 'Nome, @ e a apresentação. Aqui você pede amizade, aceita um pedido ou desfaz a amizade.' },
      { target: '.social-person-view .social-h', title: 'Estante', body: 'Os livros que a pessoa mostrou para você (só os de amigos ou de todo mundo). Dá para ler direto, dizer que quer ler e comentar.', optional: true },
    ],
  },
  treinos: {
    title: 'Seus treinos',
    steps: [
      { target: '.treino-stats', title: 'Os números', body: 'Quantos treinos, quantos bateram o mínimo, os dias seguidos e o seu melhor ritmo.', optional: true },
      { target: '.treino-list', title: 'Cada treino', body: 'A proposta e o resultado. Toque para ler o texto e refazer o mesmo desafio.', optional: true },
      { target: '.treino-text', title: 'O texto', body: 'O que você escreveu naquele treino.', optional: true },
      { target: '.treino-detail-actions', title: 'Refazer', body: 'Faça o mesmo desafio de novo e compare com as outras tentativas.', optional: true },
      { target: '.treino-cloud', title: 'Onde ficam', body: 'Só neste aparelho, ou na nuvem com uma conta (e aí no placar).' },
    ],
  },
  placar: {
    title: 'Placar',
    steps: [
      { target: '.placar-switches', title: 'De quem e quando', body: 'Entre amigos ou de todo mundo; na semana ou no mês.' },
      { target: '.placar-list', title: 'As posições', body: 'Os pontos, os dias e os treinos de cada um. Só números: o texto nunca aparece.', optional: true },
      { target: '.placar-empty', title: 'Sem conta', body: 'Os seus pontos neste aparelho. Com uma conta, você entra no placar.', optional: true },
      { target: '.placar-vis', title: 'Quem vê os seus pontos', body: 'Ninguém, os amigos ou todo mundo. Você sempre vê a sua linha.', optional: true },
      { target: '.placar-how', title: 'Como contam os pontos', body: 'Os minutos de treino com o mínimo batido, até 60 por dia. O servidor confere cada treino e deixa de fora o que foi colado ou chegou dias depois.' },
    ],
  },
  medalhas: {
    title: 'Medalhas',
    steps: [{ target: '.play-medal-list', title: 'As medalhas', body: 'As que você já ganhou, e pelo quê. As outras vêm como surpresa, enquanto você escreve. Não quer? Desligue aqui embaixo; para voltar, é em Ajustes e dados, Escrita.' }],
  },
  'dado-fisico': {
    title: 'Dado de verdade',
    steps: [
      { target: '.physical-roll-what', title: 'A rolagem', body: 'Quem rola, o quê e a fórmula, com os bônus da ficha já somados.' },
      { target: '.physical-roll-dice, .physical-roll .field', title: 'O que saiu', body: 'Role os dados de verdade e digite o número de cada um. Com muitos dados, um campo só, com os números separados por espaço.', optional: true },
      { target: '.physical-roll-result', title: 'A conta', body: 'O total, o crítico e, num ataque com alvo, se acerta.' },
      { target: '.physical-roll .inline-fields', title: 'Registrar', body: '“Registrar” manda para a bandeja e o registro. Sem dados à mão? “Rolar no app” sorteia.' },
    ],
  },

  convidar: {
    title: 'Convidar jogadores',
    steps: [
      { title: 'Chamar quem vai jogar', body: 'Um link só para o grupo todo. Cada pessoa abre no próprio celular e escolhe o personagem dela.' },
      { target: '.invite-qr', title: 'O código', body: 'Cada jogador aponta a câmera do celular para o código e a mesa abre, sem conta e sem instalar nada.', optional: true },
      { target: '.invite-side', title: 'O link', body: 'Copie e mande no grupo de mensagens, ou use “Enviar” para escolher o aplicativo. É o mesmo link para todos.', optional: true },
      { target: '.invite:not(.is-on)', title: 'Criar o link', body: 'A primeira vez, crie o link do grupo. Ele continua o mesmo nas próximas sessões.', optional: true },
      { target: '.invite-who', title: 'Conectados agora', body: 'Quem está com o link aberto, pelo personagem que escolheu. Aparece também no alto da Mesa, ao lado de “Convidar”.', optional: true },
    ],
  },

  anunciar: {
    title: 'Anunciar para o grupo',
    steps: [
      { target: '.announce-presets', title: 'Atalhos', body: 'Para improvisar rápido: um toque e o aviso fica pronto, já com o tom certo. Dá para mudar o texto depois.' },
      { target: '.announce-tones', title: 'O tom', body: 'Aviso (uma notícia, uma pausa), Perigo (o celular vibra mais forte) ou Mistério. Muda a cor do aviso no celular.' },
      { target: '.announce-who', title: 'Quem aparece', body: 'Opcional. Escolha ou crie na hora quem entra em cena: o grupo fica sabendo o nome e, se for briga, ele entra na iniciativa.' },
      { target: '.modal-footer', title: 'Anunciar', body: 'Vai na hora para a tela inteira de cada celular e fica no registro da sessão. Ctrl+Enter também anuncia.' },
    ],
  },

  sessao: {
    title: 'Modo sessão',
    steps: [
      { target: '.sm-title', title: 'A sessão ao vivo', body: 'Com a sessão começada, o app vira a mesa do mestre: a cena, o grupo, a luta e o roteiro. Aqui, o nome da sessão.' },
      { target: '.sm-clock', title: 'Tempo de jogo', body: 'Quanto tempo desde que a sessão começou.', optional: true },
      { target: '.sm-bar .mesa-presence', title: 'Quem está conectado', body: 'Os jogadores com o link aberto no celular. “Convidar” mostra o QR code e o link.', optional: true },
      { target: '.sm-ask', title: 'Pedir teste', body: '“Todos rolem Percepção”: escolha o quê, para quem e a dificuldade (só você vê). Aparece no meio da tela de cada celular com o botão que rola pela ficha.', optional: true },
      { target: '.sm-announce', title: 'Anunciar', body: 'Para improvisar: “Um inimigo aparece!”, “Emboscada!”, uma pausa. Aparece na tela inteira de cada celular, na hora.', optional: true },
      { target: '.shield-start', title: 'Roteiro: início forte', body: 'A primeira cena, já com algo acontecendo. O roteiro é a sua folha de preparação: só você vê.', optional: true },
      { target: '.beat-list', title: 'Cenas', body: 'As cenas que podem acontecer. Tocar numa cena começa ela (os celulares mostram); riscar a atual passa para a próxima.', optional: true },
      { target: '.table-secrets', title: 'Segredos e pistas', body: 'O que o grupo ainda não sabe, com “Revelar” a um toque: vai na hora para o celular dos jogadores.', optional: true },
      { target: '.palco-relogios', title: 'Relógios', body: 'O que está para acontecer (“A guarda chega”, 1 de 4). Um toque enche um pedaço; o olho esconde dos jogadores.', optional: true },
      {
        target: '.sm-combate',
        title: 'Combate',
        body: 'Escolha o jeito de iniciativa (clássica, por lados ou pipoca) e toque em “Combate!”. Ponha os inimigos e defina os turnos: a fila mostra quem age, com a vida de cada um.',
        optional: true,
      },
      { target: '.luta-pergunta, .luta-modo', title: 'Rostos ou grade', body: 'Rostos mostra quem age e em quem. Grade é um tabuleiro de quadrados, com o chão da cena e todos já no lugar. O grupo escolhe na primeira luta e troca quando quiser.', optional: true },
      { target: '.luta-tab', title: 'O tabuleiro', body: 'Os quadrados acesos mostram até onde a peça da vez anda. Toque num deles para andar, num rosto para mirar e em qualquer lugar para saber a distância. A chave inglesa abre o montador: obstáculos, chão, o que fica escondido dos jogadores, peças e os tabuleiros guardados.', optional: true },
      { target: '.luta-golpes', title: 'O golpe', body: 'O ataque já sai no alvo escolhido. Se ele estiver longe, o botão avisa; quem decide é você.', optional: true },
      { target: '.shield-mesa details:has(.sm-codex)', title: 'Mostrar sem trocar de aba', body: 'Mostre aos jogadores um mapa, um marcador, um evento ou uma ligação na hora. O título conta o que já foi mostrado hoje.', optional: true },
      { target: '.palco-regua', title: 'O resto da mesa', body: 'Grupo (a vida e as condições), Registro, Dados e tabelas, Relógios, o jeito da iniciativa e o Som de fundo. Um clique abre ao lado da cena, outro fecha; o app lembra o que ficou aberto.', optional: true },
      { target: '.palco-trilha', title: 'As cenas da noite', body: 'Um tracinho por cena. Toque para abrir o roteiro: só você vê o que vem depois.', optional: true },
      { target: '.palco-cena', title: 'A cena', body: 'Começada a cena, ela enche também o celular de cada jogador, com o mesmo cenário. O botão da imagem troca o cenário; o do caderno anota o que aconteceu.', optional: true },
      { target: '.palco-gente', title: 'O grupo', body: 'A vida é o anel em volta do rosto. Um toque abre a ficha.', optional: true },
      { target: '.palco-dock', title: 'À mão', body: 'Revelar algo ao grupo, rolar o dado e começar uma luta. Segure o dado para ver os outros dados e as tabelas.', optional: true },
      { target: '.sm-end', title: 'Encerrar', body: 'No fim do jogo, o app pergunta “O que aconteceu?”: o resumo entra no “Aparece em” das fichas citadas e, com o ano no mundo, na Linha do tempo. O registro vai para Ideias.', optional: true },
      { target: '.sm-acts .more-menu', title: 'Mais', body: '“Mostrar na TV” põe a cena e a luta grandes para todos, sem os seus segredos. Aqui ficam também os dados (de verdade ou do app), o tema, a tela cheia e “Sair do modo sessão” (a sessão continua, e “Sessão ao vivo” traz você de volta). No celular, Pedir teste, Anunciar, Roteiro, Grupo, Registro e “Encerrar sessão” também ficam aqui.' },
    ],
  },

  'pedir-teste': {
    title: 'Pedir teste',
    steps: [
      { target: '#pedir-o-que', title: 'O que rolar', body: 'Uma perícia, um atributo ou uma rolagem livre (como 1d6 de Sorte). Cada jogador rola pela própria ficha, com o bônus dele.' },
      { target: '.ask-who', title: 'Para quem', body: 'Todos que estão na sessão, ou só alguns. Quem ficou de fora não entra.' },
      { target: '#pedir-cd', title: 'Dificuldade', body: 'Só você vê. Com ela, o Papirus diz quem passou e quem falhou, e o celular de cada um recebe o resultado.', optional: true },
      { target: '.modal-footer', title: 'Pedir', body: 'O pedido aparece no celular de cada um. No painel Grupo, você vê quem já rolou; por quem você conduz (ou está sem celular), toque em “Rolar”.' },
    ],
  },

  // ─── Mesa (uma aba de cada vez) ───────────────────────────
  'rpg-mestre': {
    title: 'Preparar',
    steps: [
      { target: '.rpg-view [data-tour="partes"], .rail-mesa-parts', title: 'A Mesa em quatro partes', body: 'A primeira tem o painel e as sessões; depois vêm Personagens, O grupo sabe (o que os jogadores já descobriram) e Dados (rolar, tabelas e inimigos). As regras do sistema abrem do “⋯”. Cada uma tem o seu (?). Durante o jogo, o app vira o modo sessão.' },
      { target: '.rpg-view .mesa-bar-group', title: 'O grupo', body: 'Com qual grupo de jogadores você está. Com uma sessão ao vivo, a hora em que começou e o “Voltar para a sessão” aparecem logo abaixo.', optional: true },
      { target: '.mesa-presence', title: 'Quem está conectado', body: 'Os jogadores com o link aberto no celular aparecem aqui, pelo personagem. “Convidar” mostra o QR code e o link para eles entrarem.', optional: true },
      { target: '.mesa-dice-mode', title: 'Dados', body: 'De verdade (o padrão): você rola os dados na mesa e diz o que saiu; o app soma o bônus e vê o crítico. Do app: ele sorteia.' },
      { target: '[aria-label="Tema da Mesa"]', title: 'Tema', body: 'A Mesa usa as cores do seu tema. Se quiser, escolha um clima pelo gênero do jogo: os jogadores veem o mesmo no celular.', optional: true },
      { target: '.mesa-sub', title: 'Painel e Sessões', body: 'O Painel mostra o que importa agora; Sessões tem todas, com a preparação, o registro e o diário de cada uma.', optional: true },
      { target: '.gm-hero .entry-where', title: 'Da última vez', body: 'O que ficou anotado na última sessão, quem está no grupo e o que o roteiro da próxima já tem. Ao fundo, o mapa, parado onde o grupo parou.', optional: true },
      { target: '[data-tour="gm-segredos"]', title: 'O que o grupo não sabe', body: 'Toque para abrir: os segredos guardados, o que o grupo conhece só em parte e as pontas soltas.', optional: true },
      { target: '.gm-hero-note', title: 'A sua preparação', body: 'O que você anotou para a próxima sessão. Só você vê. Para mudar, “Abrir sessão”.', optional: true },
      { target: '.gm-hero .entry-today', title: 'Hoje é dia de…', body: '“Preparar em 15 minutos” leva pelos seis passos. “Começar agora” abre a sessão na tela inteira, com tudo do jogo. “Abrir sessão” mostra a sessão completa.', optional: true },
      { target: '[data-tour="gm-grupo"]', title: 'Personagens', body: 'Os personagens de jogador, com a vida e as condições de cada um. “Convidar jogadores” manda o link da mesa para os celulares.', optional: true },
      { target: '.gm-setup', title: 'Sistema e grupos', body: 'As regras deste grupo e os grupos de jogadores deste universo, cada um com o que já descobriu. Fica recolhido depois de escolhido.', optional: true },
    ],
  },
  'rpg-sessoes': {
    title: 'Sessões',
    steps: [
      { target: '.split-list[aria-label="Sessões"]', title: 'A estrada do grupo', body: 'Cada sessão jogada é uma parada, no mapa quando dá para saber onde o grupo parou. Crie a próxima e toque numa para abrir: número, data, preparação, registro e o que foi revelado nela.' },
      { target: '.road-read', title: 'A história até aqui', body: 'A campanha inteira para reler, noite por noite: onde pararam, quem jogou, o resumo e o que descobriram. Dá para baixar e mandar ao grupo, sem os seus segredos.', optional: true },
      { target: '.road-wishes', title: 'Desejos para a próxima', body: 'O que o grupo pediu no fim da última sessão. Aparece também no “Preparar em 15 minutos”.', optional: true },
      { target: '.session-head', title: 'Começar e encerrar', body: '“Começar” abre a sessão na tela inteira; as rolagens vão para o registro dela. Ao encerrar, vêm as Estrelas e desejos (do que cada um gostou e o que quer ver), o app pergunta “O que aconteceu?” e o registro vai para Ideias, para você revisar com calma. Com o “Ano no mundo”, a sessão entra na Linha do tempo.', optional: true },
      { target: '.session-attendance', title: 'Quem joga', body: 'Cada personagem com o seu jogador. Quem não veio: o mestre conduz o personagem nesta sessão, ou ele fica de fora. Dá para marcar antes, ao planejar.', optional: true },
      { target: '.session-journal', title: 'Diário', body: 'O resumo da sessão para os jogadores. Comece pelas notas do registro, revise e publique: aparece no celular deles, no diário da campanha. Segredos só vão se você escrever.', optional: true },
      { target: '.session-log', title: 'Registro da mesa', body: 'O que aconteceu, com a hora. Nada vira canon sem a sua revisão.', optional: true },
      { target: '.session-reveal', title: 'Revelado nesta sessão', body: 'Revele uma ficha (só o nome, nome e resumo, ou tudo) ou um fato. Os jogadores recebem na hora.', optional: true },
      { target: '.session .initiative', title: 'Iniciativa', body: 'A ordem do combate desta sessão, a mesma do Palco.', optional: true },
    ],
  },
  'rpg-personagens': {
    title: 'Personagens',
    steps: [
      { target: '.grp-list', title: 'O grupo', body: 'Quem joga, com o rosto e a vida de cada um. Um toque abre a ficha; a seta do alto volta para cá.', optional: true },
      { target: '.grp-acts, .grp-add', title: 'Pôr personagens', body: 'Escreva todos de uma vez, com quem joga, ou cole uma lista. “Convidar” manda o link, e cada jogador cria o seu pelo celular.', optional: true },
      { target: '[aria-label="Personagens da mesa"] .quick-create', title: 'Novo personagem', body: 'De jogador ou NPC, já com os atributos e recursos do sistema da mesa. “Vários de uma vez” aceita uma lista de nomes.', optional: true },
      { target: '[aria-label="Personagens da mesa"] .filter-chips', title: 'Mostrar', body: 'Todos, só os jogadores ou só os NPCs.', optional: true },
      { target: '[aria-label="Modo da ficha de jogo"]', title: 'Jogar ou editar', body: 'Jogar é a ficha feita para a mesa: tudo a um toque. Editar monta a ficha: atributos, perícias, quem joga e a ficha ligada no mundo.', optional: true },
      { target: '.sp-pools', title: 'Vida e mana', body: 'Grandes, com − e +. Toque no número para dano ou cura maiores.', optional: true },
      { target: '.sp-attrs', title: 'Toque para rolar', body: 'Atributos e perícias rolam com o bônus da ficha. Com dados na mesa, você diz o que saiu.', optional: true },
      { target: '[aria-labelledby^="sp-atq-"]', title: 'Ataques', body: 'O teste e o dano a um toque. Em combate, o app pergunta em quem, diz se acerta pela Defesa e oferece tirar o dano da vida do alvo.', optional: true },
      { target: '.sp-init', title: 'Entrar na iniciativa', body: 'Com uma sessão em andamento, coloca o personagem no combate, já com a iniciativa rolada.', optional: true },
      { title: 'E mais', body: 'Condições, poderes (Usar desconta o PM), perícias com busca, inventário (“3 tochas” vira 3 × tochas) e anotações.' },
    ],
  },
  'rpg-codex': {
    title: 'O grupo sabe',
    steps: [
      { target: '.gsabe-search', title: 'Revelar', body: 'Procure alguém ou algum lugar e escolha quanto contar: só o nome, o resumo ou tudo. Fatos, pistas, mapas e ligações ficam no botão embaixo. Trechos secretos das fichas nunca aparecem.', optional: true },
      { target: '.gsabe-session', title: 'O que já descobriram', body: 'Por sessão, da mais nova para a mais antiga. Toque numa ficha para contar mais, ver as ligações dela ou esconder de novo.', optional: true },
      { target: '.codex-preview, .gsabe-see', title: 'Como o jogador vê', body: 'Exatamente o que chega ao celular dos jogadores. Dá para copiar ou baixar.' },
      {
        target: '.share-panel',
        title: 'Link dos jogadores',
        body: 'Um link (e um QR code) para o celular dos jogadores. Cada revelação chega na hora; em combate, eles veem a ordem e de quem é a vez.',
        optional: true,
      },
      {
        title: 'Os jogadores na mesa',
        body: 'No celular, cada jogador diz quem é e rola pela própria ficha, com o dado de verdade ou no celular. A rolagem chega para você (na bandeja e no registro) e para o grupo, e o “acerta” ou “erra” volta para todos.',
      },
    ],
  },
  'rpg-dados': {
    title: 'Dados',
    steps: [
      { target: '.dice-form', title: 'Qualquer rolagem', optional: true, body: 'Escreva e role: 2d6+3, 4d6kh3 (os 3 maiores), 2d20kh1 (vantagem), 2d20kl1 (desvantagem), d%.' },
      { target: '.dice-quick', title: 'Dados rápidos', body: 'Um toque em cada dado, mais vantagem e desvantagem. No celular, “Outro” abre o campo para escrever qualquer rolagem, como 2d6+3.' },
      { target: '.dice-result', title: 'Resultado', body: 'O total e cada dado que saiu. Com uma sessão em andamento, vai para o registro.' },
      { target: '.dice-history', title: 'Histórico', body: 'As últimas rolagens.', optional: true },
      { target: '.tables', title: 'Tabelas aleatórias', body: 'Nomes de taverna, rumores, encontros: crie a lista e sorteie uma linha na hora. Uma linha pode sortear do seu mundo ({lugar}, {personagem}, {grupo}) ou chamar outra tabela pelo nome, como {Taverna}. Também dá para criar tabelas em Mundo › Fichas, no botão Tabela.', optional: true },
      { target: '.bestiary', title: 'Inimigos prontos', body: 'O bestiário da campanha: vida, Defesa, iniciativa e ataques de cada inimigo. No combate, “3” goblins entram na iniciativa numerados, com os ataques a um toque na vez deles. As espécies do Mundo aparecem em “Do Mundo”, para virar inimigo com um toque. Primeira vez mestrando? Com o bestiário vazio, “Trazer inimigos comuns” põe Goblin, Lobo, Esqueleto, Bandido e Ogro (números de um d20 comum, para você acertar ao seu sistema). Uma espécie (ou qualquer ficha) do Mundo vira inimigo com um toque, já com o “No jogo” dela; com quatro ou mais, aparecem a busca e os filtros por tipo e por nível.', optional: true },
    ],
  },
  'rpg-sistemas': {
    title: 'Regras do sistema',
    steps: [
      { target: '.split-list[aria-label="Sistemas"]', title: 'Os sistemas', body: 'As regras dos seus grupos. Cada grupo usa um; vários podem usar o mesmo.' },
      { target: '.template-picker', title: 'Começar de um modelo', body: 'd20 com modificador, d20 direto, vários d20 (fica o maior), porcentagem (d100), parada de dados ou sem sistema. O nome diz como se rola: servem para muitos jogos de mesa. Os modelos trazem só a estrutura (atributos, perícias, fórmulas), sem texto de livro; ajuste tudo.', optional: true },
      { target: '.system-editor', title: 'Editar', body: 'Atributos, recursos (PV, PM, Defesa), perícias, fórmulas de rolagem e condições. As fichas da mesa seguem o sistema.', optional: true },
      { target: '.system-grades', title: 'Graus de treino', body: 'Opcional: “Treinado” +5, “Veterano” +10… Na ficha, cada perícia ganha um seletor com os graus, que põe o número sozinho. Sem graus, a ficha fica só com o número.', optional: true },
      { target: '.split-list[aria-label="Sistemas"]', title: 'Levar para outra campanha', body: '“Exportar (.json)”, no sistema aberto, guarda as regras num arquivo (só a estrutura: nada de fichas ou sessões). “Importar sistema” traz esse arquivo em outro universo e diz o que não deu para trazer.', optional: true },
    ],
  },

  // ─── Fora de um universo ─────────────────────────────────────────
  'hub-escrita': {
    title: 'Casa',
    steps: [
      { target: '.hub-tabs', title: 'Os lugares', body: 'Casa (seus livros, mundos e campanhas), Oficina (aprender) e Comunidade. Cada um com a sua cara.' },
      { target: '.hub-continue', title: 'Continuar', body: 'O universo em que você mexeu por último, a um toque.', optional: true },
      { target: '.treino-card', title: 'Treino de hoje', body: 'A proposta do dia num sprint com tempo e mínimo de palavras ou caracteres. Seus treinos ficam guardados, e há um placar entre amigos.' },
      {
        target: '.library-list[aria-label="Universos"]',
        title: 'Seus universos',
        body: 'Todos os seus mundos de escrita, o exemplo no fim. Toque para abrir; no ··· de cada um, baixar o backup ou apagar. Com uma conta, cada um mostra os dois lados: neste aparelho e na nuvem.',
        optional: true,
      },
      { target: '.hub-mesa-card', title: 'Mesa de RPG', body: 'As suas campanhas moram aqui. “Ver as campanhas” abre todas, cria uma nova e mostra as mesas dentro dos livros.', optional: true },
      { target: '.perfil-pergunta', title: 'Por onde começar', body: 'Escolha o que você quer fazer e o app abre no lugar certo: escrever, criar um mundo ou mestrar. Nada fica trancado, e dá para trocar em Ajustes › Menu e ajuda.', optional: true },
      { target: '.start-card, .library-new', title: 'Novo universo', body: 'Dê um nome e comece. Dá para começar em branco ou com um modelo de gênero.', optional: true },
      { target: '.sample-card', title: 'O exemplo', body: 'Um mundo já montado, para ver tudo funcionando. Fica só neste aparelho; mexa à vontade.', optional: true },
      { target: '.library-alt', title: 'Instalar e importar', body: 'Instale o Papirus como app, traga um backup (.json) ou abra uma pasta do computador.', optional: true },
      { target: '.hub-social', title: 'Com os amigos', body: 'Atividade, amigos, desafios e o seu perfil. Precisa de uma conta, que é opcional.', optional: true },
      { target: '[data-tour="conta"]', title: 'Conta', body: 'Sem conta, tudo fica neste navegador. Com conta, os universos aparecem em todos os seus aparelhos.', optional: true },
    ],
  },
  'hub-rpg': {
    title: 'Campanhas',
    steps: [
      { target: '.hub-tabs', title: 'Os lugares', body: 'Casa, Oficina e Comunidade. As campanhas são parte da Casa; toque em Casa para voltar aos livros. Dentro de cada campanha, a Mesa é onde se joga.' },
      { target: '.hub-continue', title: 'Continuar a campanha', body: 'A campanha em que você mexeu por último.', optional: true },
      { target: '.library-list[aria-label="Campanhas"]', title: 'Suas campanhas', body: 'Toque para abrir a Mesa.', optional: true },
      { target: '.start-card, .library-new', title: 'Nova campanha', body: 'Dê um nome e escolha o sistema. A mesa já vem pronta: o sistema, a sessão 1 e uma tabela de rumores.' },
      { target: '.hub-player', title: 'É jogador?', body: 'Peça ao mestre o link da mesa. Ele abre no navegador, sem conta, com a sua ficha, o mapa e o que o grupo já descobriu, e dá para rolar por ele.', optional: true },
    ],
  },
  'hub-comunidade': {
    title: 'Comunidade',
    steps: [
      { target: '.social-tabs', title: 'A Comunidade', body: 'Atividade (pedidos, comentários, capítulos novos de quem você segue e de amigos), Lendo (onde você parou em cada livro), Pessoas (amigos, quem você segue, seguidores e bloqueados), Seus leitores (até onde leram os seus livros, só números), Desafios e o seu Perfil (como os outros te veem, com “Editar perfil”).' },
      { title: 'Para começar', body: 'Sem nada ainda, a Comunidade mostra os livros abertos para ler e quem escreve aqui. Sem conta também: dá para ler e ver os perfis antes de entrar.' },
      { title: 'Seguir e ser amigo', body: 'Amizade é dos dois lados e abre os livros “Amigos”. Seguir é de um lado só: traz os capítulos novos dos livros públicos de quem você segue, sem pedir nada.' },
      { title: 'Você no controle', body: 'No perfil de alguém dá para bloquear; nos comentários, denunciar (vai para quem cuida do servidor) e, nos seus livros, apagar. Quem foi bloqueado não comenta, não reage, não segue e não pede amizade nem AU.' },
      { title: 'Pedidos de AU', body: 'No Compartilhar de um universo, ligue “Aceitar pedidos de AU pelo meu perfil”: o mundo aparece no seu perfil, as pessoas pedem e você aceita ou não.' },
    ],
  },
  'hub-oficina': {
    title: 'Oficina',
    steps: [
      { target: '.hub-tabs', title: 'Os setores', body: 'Histórias, Campanhas, Oficina e Comunidade. Aqui você aprende.' },
      { target: '.oficina-hero', title: 'Oficina', body: 'Gêneros, técnicas, arquétipos (herói, mentor, sombra…) e guias para mestres: dicas, armadilhas, livros para estudar, curiosidades e exercícios. O seu progresso fica marcado.' },
      { target: '.oficina-tip', title: 'Dica do dia', body: 'Uma dica nova por dia. Toque para abrir o guia dela.' },
      { target: '.oficina-shelf-section', title: 'Os guias', body: 'Toque num gênero ou técnica para abrir o guia.' },
      { target: '.oficina-ideas', title: 'Gerador de ideias', body: 'Para escrever (quem, quer, mas, onde) ou para a mesa (ganchos de aventura).', optional: true },
    ],
  },
  oficina: {
    title: 'Oficina',
    steps: [
      { target: '.oficina-hero', title: 'Oficina', body: 'Um lugar para treinar um pouco por dia: ler uma técnica em um minuto, escrever dez e olhar o que escreveu. Sem nota e sem IA.' },
      { target: '.oficina-tabs', title: 'Quatro partes', body: 'Hoje (o seu próximo passo), Trilhas (cada guia vira um caminho curto), Caderno (tudo o que você escreveu) e Biblioteca (os guias completos para ler).' },
      { target: '.oficina-first', title: 'Por onde começar', body: 'Escolha o que quer treinar. A resposta escolhe a trilha do passo de hoje; dá para trocar quando quiser.', optional: true },
      { target: '.oficina-today-card', title: 'O passo de hoje', body: 'O próximo passo da sua trilha, com quanto tempo leva. “Começar” abre a lição e o exercício.', optional: true },
      { target: '.oficina-trail-rows', title: 'Suas trilhas', body: 'Quanto você já andou em cada uma. Trilha completa ganha o selo.', optional: true },
      { target: '.oficina-path', title: 'A trilha', body: 'Lições, uma revisão (reescrever o primeiro texto com a técnica nova), uma imitação de Machado de Assis (e, em alguns guias, de O Mágico de Oz: lugar, diálogo, ritmo) e o desafio final. Toque em qualquer passo.', optional: true },
      { target: '.oficina-cad', title: 'O caderno', body: 'Cada texto, com a data e as suas respostas. Toque para reler ou refazer o passo.', optional: true },
      { target: '.oficina-ideas', title: 'Gerador de ideias', body: 'Sorteie uma ideia para escrever ou um gancho para a mesa. Dentro de um universo, ela vira uma cena com um toque.', optional: true },
      { target: '.oficina-shelf-section', title: 'Os guias', body: 'Toque num gênero ou técnica para ler o guia inteiro. A etiqueta mostra o do seu universo.', optional: true },
    ],
  },
  'oficina-guia': {
    title: 'Guia',
    steps: [
      { target: '.oficina-guide-hero', title: 'O guia', body: 'Um gênero ou uma técnica. O botão no alto abre a trilha dele: praticar, e não só ler.' },
      { target: '.oficina-fold', title: 'Seções que abrem e fecham', body: 'O que funciona, armadilhas, livros para estudar e mais exercícios. Toque no título para abrir.', optional: true },
      { target: '.oficina-facts', title: 'Você sabia?', body: 'Uma curiosidade de cada vez. As setas passam para a próxima.', optional: true },
      { title: 'Mais exercícios', body: 'Cada exercício do guia dá para treinar aqui mesmo, com o relógio. Dentro de um universo, também vira uma cena.' },
    ],
  },
  'oficina-passo': {
    title: 'Passo da trilha',
    steps: [
      { target: '.step-title', title: 'A técnica', body: 'Leia em um minuto. Quando tem, o antes e depois mostra a diferença.' },
      { target: '.step-passage', title: 'O trecho', body: 'Na imitação: leia com calma. Depois ele some, ficam só as palavras-chave, e você reescreve de memória.', optional: true },
      { target: '.step-prompt', title: 'O exercício', body: 'A proposta, o tempo e o mínimo de palavras. Algumas têm palavras proibidas: o app avisa na hora se uma aparecer.', optional: true },
      { target: '.step-moving', title: 'Mão em movimento', body: 'Ligado, apagar fica desligado até o fim: escreva sem parar e sem corrigir, como no treino de Natalie Goldberg.', optional: true },
      { target: '.step-go', title: 'Escrever', body: 'O relógio corre em cima e a contagem fica embaixo. O texto vai para o caderno.' },
    ],
  },
  'oficina-olhar': {
    title: 'Olhe o que escreveu',
    steps: [
      { target: '.step-counts', title: 'As contas', body: 'O que dá para contar sem ler por você: palavras, frases (cada barra é uma), quanto é fala, palavras proibidas, advérbios e repetições.', optional: true },
      { target: '.step-compare', title: 'Lado a lado', body: 'Na imitação: as palavras que os dois textos têm ficam marcadas. O que você trocou não é erro: é o seu jeito.', optional: true },
      { target: '.step-ask', title: 'As perguntas', body: 'Você responde sobre o seu próprio texto. As respostas ficam só no caderno; o app não dá nota.' },
      { target: '.treino-result-actions', title: 'Concluir ou reescrever', body: 'Concluir conta o passo na trilha. Reescrever volta ao texto, com o relógio de novo.' },
    ],
  },
  treino: {
    title: 'Treino',
    steps: [
      { target: '.treino-prompt-card', title: 'O desafio', body: 'A proposta de hoje. Não gostou? Toque em “Outra proposta”.' },
      { target: '.treino-units', title: 'Contar em', body: 'Palavras ou caracteres.' },
      { target: '.treino-presets', title: 'Escolha o treino', body: 'Um tempo e um mínimo prontos, do leve ao puxado.' },
      { target: '.treino-custom', title: 'Do seu jeito', body: 'Outro tempo e outro mínimo.', optional: true },
      { target: '.treino-go', title: 'Começar', body: 'O relógio corre em cima; dá para pausar e terminar antes. Embaixo, quanto você já escreveu e quanto falta para o mínimo.' },
      { title: 'Depois', body: 'Cada treino fica guardado com o texto, para refazer e comparar. Com conta, vai para a nuvem e entra no placar: pontos são os minutos com o mínimo batido, até 60 por dia.' },
    ],
  },
  'treino-resultado': {
    title: 'Resultado do treino',
    steps: [
      { target: '.treino-stats', title: 'Como foi', body: 'Palavras, caracteres, o tempo e o ritmo. Quando você bate o seu melhor neste desafio, aparece o recorde.', optional: true },
      {
        target: '.treino-result-actions',
        title: 'E agora',
        body: 'Refazer o mesmo desafio, guardar o texto como uma cena (dentro de um universo), escolher outro treino ou ver todos os seus treinos.',
      },
    ],
  },
  rolar: {
    title: 'Rolar',
    steps: [
      { target: '.player-sheet .segmented', title: 'Dado de verdade ou no celular', body: 'Com o dado de verdade, você rola na mesa e digita o que saiu. No celular, ele sorteia.' },
      { target: '.player-sheet-attacks', title: 'Ataques', body: 'O teste (com o bônus) e o dano. Em combate, você escolhe em quem; o mestre confere a Defesa e o “acerta” volta para todos.', optional: true },
      { target: '[aria-labelledby="ps-atr"]', title: 'Atributos', body: 'Toque para rolar, já com os números da sua ficha.', optional: true },
      { target: '[aria-labelledby="ps-per"]', title: 'Perícias', body: 'As treinadas aparecem primeiro; procure qualquer outra pelo nome.', optional: true },
      { target: '[aria-labelledby="ps-dados"]', title: 'Dado livre', body: 'Um d4, d6, d8, d10, d12, d20 ou d100, sem ficha.' },
    ],
  },
  'codex-jogador': {
    title: 'A mesa no seu celular',
    steps: [
      { target: '.player-live', title: 'Ao vivo', body: 'A mesa se atualiza sozinha quando o mestre revela algo. “Novidades do mestre” aparece quando chega coisa nova.' },
      { target: '.player-session', title: 'Sessão ao vivo', body: 'Aparece quando o mestre começa a sessão. O celular vibra no começo e avisa quando ela termina.', optional: true },
      { target: '.player-tabs', title: 'Eu, Palco e O grupo sabe', body: 'Eu: a sua ficha para jogar. Palco: a cena, o combate e as rolagens de todos. O grupo sabe: o que vocês já descobriram.', optional: true },
      { target: '.player-who', title: 'Quem é você?', body: 'Escolha o seu personagem para rolar pela ficha dele. Fica lembrado neste aparelho. Se ele não está na lista, “Criar o meu personagem” manda a sua ficha para o mestre.', optional: true },
      { target: '.me-card', title: 'A sua ficha', body: 'A vida, a defesa, os ataques e os testes a um toque. A ficha completa fica embaixo, recolhida.', optional: true },
      { target: '.player-voice', title: 'Estrelas e desejos', body: 'Terminou a sessão: diga ao mestre do que gostou e o que quer ver na próxima.', optional: true },
      { target: '.player-shown', title: 'O mestre mostrou', body: 'A última coisa que o mestre revelou nesta sessão. Fica também em “O grupo sabe”.', optional: true },
      { target: '.player-people', title: 'Conectados agora', body: 'O mestre e os outros jogadores que estão com o link aberto, pelo personagem.', optional: true },
      { target: '.pj-palco', title: 'A cena', body: 'O que está acontecendo, com o clima que o mestre escreveu. Os relógios mostram o que está para acontecer.', optional: true },
      {
        target: '.player-combat',
        title: 'Combate',
        body: 'A fila de turnos, com você marcado. Na sua vez, o celular vibra e mostra os seus ataques, no meio ou no pé da tela; depois, “Terminei” (na pipoca, você escolhe quem vem).',
        optional: true,
      },
      { target: '.luta-tab', title: 'O tabuleiro', body: 'Na sua vez, os quadrados acesos mostram até onde você anda: toque num deles. Toque num inimigo para mirar e ver a distância.', optional: true },
      { target: '.player-notice', title: 'Avisos do mestre', body: 'Quando o mestre anuncia algo (“Um inimigo aparece!”), aparece na tela inteira e o celular vibra. O último aviso fica aqui.', optional: true },
      { target: '.player-request', title: 'Teste pedido', body: 'Pedidos do mestre aparecem no meio da tela, com o botão que já rola pela sua ficha. “Depois” guarda aqui.', optional: true },
      { target: '.codex-sec', title: 'O que o grupo sabe', body: 'Uma linha por parte: personagens, lugares, ligações, diário… O que é novo vem marcado e abre sozinho.', optional: true },
      {
        target: '.player-dock-actions',
        title: 'Rolar',
        body: 'Role pela sua ficha (ataques, atributos, perícias) ou um dado livre, com o dado de verdade ou no celular. A rolagem aparece para o mestre e para o grupo; num ataque, o mestre confere a Defesa e o “acerta” volta para todos.',
      },
    ],
  },
  leitor: {
    title: 'Modo leitor',
    steps: [
      { target: '.leitor-where', title: 'Onde você está', body: 'O livro e a cena. Escolha outra na lista; a barra mostra quanto já leu.' },
      { target: '.leitor-aids-wrap', title: 'Como ler', body: 'O que aparece durante a leitura (caderno, novidades) e o jeito da página.' },
      { target: '.leitor-novela-btn', title: 'Novela visual', body: 'Leia como nos jogos de novela visual: um trecho por toque, com o rosto e o nome de quem fala. “Automático” e “Ouvir” avançam sozinhos (um toque para). “Texto” volta ao livro no mesmo ponto.' },
      { target: '.leitor-caderno-btn', title: 'Caderno', body: 'Quem é quem, o que já se sabe, ligações e linha do tempo, só até onde você leu. Sem spoiler.', optional: true },
      { target: '[title="Ouvir o capítulo em voz alta"]', title: 'Ouvir', body: 'O capítulo em voz alta, para revisar de olhos fechados.', optional: true },
      { target: '.leitor-reactions', title: 'Reagir', body: 'Deixe uma reação no capítulo para quem escreveu.', optional: true },
      { target: '.leitor-nav', title: 'Próxima cena', body: 'Avance ou volte; o Papirus lembra onde você parou.', optional: true },
    ],
  },
  diagramar: {
    title: 'Diagramar',
    steps: [
      { target: '.book-top-title', title: 'O livro', body: 'Capítulos, palavras e páginas, contados enquanto você muda o estilo.' },
      {
        target: '.book-panel',
        title: 'Começo, miolo e fim',
        body: 'Na ordem do livro: a capa, a folha de rosto e a dedicatória; o modelo, o que entra, a página, o texto e os capítulos; e, no fim, agradecimentos, “sobre a autoria”, “Também de” e a capa para gráfica. Tudo aparece na prévia na hora.',
      },
      { target: '.book-measure', title: 'Caracteres por linha', body: 'De 45 a 75 é confortável (Bringhurst). Muda com o tamanho da página, as margens e a letra.', optional: true },
      { target: '.book-panel-toggle', title: 'Opções ou páginas', body: 'No celular, alterna entre as opções e a prévia.', optional: true },
      { target: '.book-preview', title: 'Prévia', body: 'As páginas como vão sair.', optional: true },
      { target: '.book-top .more-menu', title: 'Baixar', body: 'PDF (abre a impressão: escolha “Salvar como PDF”), um arquivo para imprimir depois, o e-book (EPUB) e o molde da capa para gráfica.' },
    ],
  },
} satisfies Record<string, PageTourDef>

export type PageTourId = keyof typeof PAGE_TOURS
