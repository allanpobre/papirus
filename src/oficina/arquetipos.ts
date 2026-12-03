import type { Guide } from './guides'
import type { Practice } from './practice'

/**
 * Arquétipos (os papéis que se repetem nas histórias) e dois guias de técnica a mais:
 * formatos de enredo e motivação. Mesmo formato dos outros guias; os exemplos vêm de
 * “O Mágico de Oz” e “O Alienista”, descritos com palavras nossas (sem copiar trechos).
 */
export const ARQUETIPO_GUIDES: Guide[] = [
  {
    id: 'arquetipos',
    section: 'arquetipos',
    label: 'Herói e quem o guia',
    lede: 'Os papéis que quase toda história usa: quem parte, quem ensina, quem barra a porta e quem chama.',
    expect:
      'Arquétipo é um papel, não uma pessoa. O leitor reconhece o papel de longe e se interessa pela pessoa que o ocupa. Quem usa só o papel faz um boneco; quem o ignora perde uma ajuda que o leitor já sabe dar.',
    works: [
      {
        title: 'O herói',
        text: 'O herói é quem atravessa a história: quer algo, sai do que conhece e volta diferente. O que o faz herói é o risco que aceita, não a força. Dorothy é uma menina sem poder nenhum, que só quer voltar para casa, e é isso que a faz seguir a estrada de tijolos amarelos. Pergunta para a ficha: o que ele quer e o que teme perder se for?',
      },
      {
        title: 'O mentor',
        text: 'O mentor dá ao herói o que falta: um conselho, um objeto, um empurrão. Quase sempre sai de cena antes do fim, porque o último trecho é do herói. Em “O Mágico de Oz”, a Bruxa Boa do Norte dá um beijo de proteção na testa de Dorothy, aponta a estrada e some. Pergunta para a ficha: o que o mentor sabe, e por que não resolve ele mesmo?',
      },
      {
        title: 'O guardião do limiar',
        text: 'Todo caminho tem uma porta, e quase sempre alguém diante dela. O guardião testa se o herói está pronto; nem sempre é inimigo, pode ser o porteiro, a regra ou a própria dúvida. Em Oz, o guarda dos portões da Cidade das Esmeraldas só deixa o grupo entrar depois de trancar óculos verdes no rosto de cada um. Pergunta para a ficha: o que o herói precisa provar ou entregar para passar?',
      },
      {
        title: 'O arauto',
        text: 'O arauto anuncia que o mundo vai mudar: a carta, a notícia, a tempestade, o estranho que chega. Não precisa ser simpático nem voltar depois; só precisa tornar impossível continuar como antes. Em Oz, o ciclone que arranca a casa do chão faz esse papel. Pergunta para a ficha: o que chega e quebra a rotina do herói?',
      },
      {
        title: 'O aliado',
        text: 'O aliado acompanha o herói, divide o risco e mostra quem ele é quando alguém está olhando. Traz o que falta: humor, coragem, razão. O Espantalho, o Homem de Lata e o Leão Covarde querem cada um uma coisa que Dorothy não pediu, e é isso que a faz falar do que quer. Em “O Alienista”, o boticário Crispim Soares, braço direito do doutor Bacamarte, concorda com tudo e acaba pagando caro. Pergunta para a ficha: o que o aliado quer em troca de ajudar?',
      },
    ],
    traps: [
      'Usar o arquétipo como etiqueta. “É o mentor” não diz o que essa pessoa quer; dê a ela um desejo próprio.',
      'Papel fixo para sempre. A mesma personagem pode ser mentor numa cena e obstáculo na outra.',
      'Encher a história de papéis só porque a lista existe. Muita história boa tem só um herói e um guardião.',
      'Mentor que resolve o problema no lugar do herói.',
    ],
    books: [
      { title: 'O Herói de Mil Faces', author: 'Joseph Campbell', what: 'Compara mitos de muitos povos e mostra os estágios que se repetem; base de quase tudo que se fala hoje em “jornada do herói”.' },
      { title: 'A Jornada do Escritor', author: 'Christopher Vogler', what: 'Leva Campbell para a oficina de quem escreve, com os papéis: herói, mentor, guardião do limiar, arauto, camaleão, sombra e trapaceiro.' },
      { title: 'Morfologia do Conto Maravilhoso', author: 'Vladimir Propp', what: 'Estuda cem contos populares russos e acha papéis que se repetem, como o doador e o auxiliar.' },
      { title: 'Os Arquétipos e o Inconsciente Coletivo', author: 'Carl Gustav Jung', what: 'De onde veio a palavra “arquétipo”. Texto difícil, mas explica por que certos papéis parecem familiares em qualquer cultura.' },
    ],
    facts: [
      'Carl Jung usou a palavra “arquétipo” para falar de imagens que se repetem em sonhos e mitos de povos muito diferentes.',
      'Em “O Herói de Mil Faces” (1949), Joseph Campbell chamou de “monomito” o caminho que os mitos de várias culturas têm em comum.',
      'Vladimir Propp publicou em 1928 a análise de cem contos populares russos e encontrou sete papéis que se repetem, como o doador (que entrega o objeto mágico) e o falso herói.',
    ],
    exercises: [
      { title: 'Os três de uma vez', prompt: 'Uma personagem pede ajuda a um mentor e, antes de partir, precisa passar por um guardião. Escreva a cena inteira, com a despedida e a porta.' },
      { title: 'O herói em uma linha', prompt: 'Escreva o herói de uma história sua em uma linha: quem é, o que quer e o que teme perder. Depois escreva a cena em que ele aceita partir.' },
      { title: 'O mentor que some', prompt: 'Escreva a despedida de um herói e seu mentor, em que o mentor entrega algo (um conselho, um objeto, um segredo) e não pode ir junto. Por quê?' },
    ],
  },
  {
    id: 'oposicao',
    section: 'arquetipos',
    label: 'Quem complica',
    lede: 'Os papéis que atrapalham, enganam e mudam de lado, e por que cada um deixa a história mais viva.',
    expect:
      'Sem alguém que atrapalhe, o herói só passeia. Quem lê espera uma oposição à altura e com razões: o vilão mau “porque sim” cansa, o que a gente entende assusta mais.',
    works: [
      {
        title: 'A sombra',
        text: 'A sombra é a força contra o herói: um vilão, uma rival, um sistema. A melhor sombra quer o mesmo que o herói, só que por outro caminho, e mostra o que ele poderia virar. Em Oz, a Bruxa Má do Oeste cobiça os sapatos de prata que Dorothy calça e manda lobos, corvos e abelhas para tomá-los. Pergunta para a ficha: o que a sombra quer e por que acha que está certa?',
      },
      {
        title: 'O trapaceiro',
        text: 'O trapaceiro quebra a ordem para rir, testar ou ganhar. Alivia a tensão e mostra que as regras têm furos, mas também pode ser perigoso. Em “O Alienista”, o barbeiro Porfírio aproveita a revolta da vila contra a Casa Verde para tomar a câmara e se pôr no governo. Pergunta para a ficha: que regra ele quebra, e quem paga por isso?',
      },
      {
        title: 'O camaleão',
        text: 'O camaleão muda de aparência, de lado ou de intenção, e nem o herói nem o leitor sabem se podem confiar. Serve para criar dúvida: o aliado traiu, ou finge? Em Oz, o Mágico se mostra de um jeito para cada visitante (uma cabeça enorme para Dorothy, uma moça com asas para o Espantalho, uma fera para o Homem de Lata, uma bola de fogo para o Leão). Pergunta para a ficha: o que ele esconde, e o que o herói vê quando olha?',
      },
      {
        title: 'Razões da sombra',
        text: 'Um opositor fica memorável quando tem razões, mesmo erradas. Não é desculpar o que ele faz: é fazer o leitor entender como chegou ali. Simão Bacamarte, em “O Alienista”, nunca age por maldade; acredita servir à ciência e diz que só presta contas aos mestres, e por isso a vila inteira treme. Pergunta para a ficha: o que ele acha que está protegendo?',
      },
      {
        title: 'Obstáculos que crescem',
        text: 'Os obstáculos funcionam em ordem: um pequeno, um maior, depois o chefe, e cada um obriga o herói a mostrar algo novo. Em Oz, o grupo enfrenta um abismo, as Kalidahs, o campo de papoulas e depois os lobos, os corvos e as abelhas da Bruxa; cada perigo pede o talento de um dos amigos. Pergunta para a ficha: o que cada obstáculo ensina ao herói?',
      },
    ],
    traps: [
      'Vilão mau “porque sim”. Dê a ele um desejo e uma razão que, na cabeça dele, faz sentido.',
      'Sombra mais fraca que o herói em tudo: sem risco, não há tensão.',
      'Trapaceiro que só faz gracinha e nunca causa consequência.',
      'Camaleão que muda de lado sem aviso. O leitor se sente enganado, não surpreendido; deixe pistas antes.',
    ],
    books: [
      { title: 'A Jornada do Escritor', author: 'Christopher Vogler', what: 'Tem capítulos para a sombra, o trapaceiro e o camaleão, com exemplos de filmes conhecidos.' },
      { title: 'Story', author: 'Robert McKee', what: 'Defende que o herói só mostra quem é diante de uma oposição à altura, e explica como ir aumentando a pressão.' },
      { title: 'The Anatomy of Story', author: 'John Truby', what: 'Em inglês: mostra como herói e opositor disputam o mesmo objetivo, por motivos contrários.' },
    ],
    facts: [
      'Carl Jung chamou de “sombra” a parte de nós que a gente nega e prefere não ver; dele a escrita herdou o nome do papel.',
      'Na “Odisseia”, Odisseu engana o ciclope Polifemo dizendo que se chama “Ninguém”: o herói também pode ser trapaceiro.',
      'Loki, na mitologia nórdica, e Anansi, a aranha das histórias do povo akan (Gana), são trapaceiros clássicos: quebram a ordem, e disso nasce algo novo.',
    ],
    exercises: [
      { title: 'Querem a mesma coisa', prompt: 'A sombra e o herói querem a mesma coisa. Escreva o encontro entre os dois, em que cada um tem boas razões. Quem o leitor apoiaria?' },
      { title: 'O trapaceiro na festa', prompt: 'Numa cerimônia solene, alguém quebra uma regra do jeito mais charmoso possível. Escreva o que acontece com quem observa.' },
      { title: 'Três rostos', prompt: 'Uma personagem mostra um rosto diferente para três pessoas. Escreva uma cena curta para cada uma, de modo que o leitor perceba que é a mesma pessoa.' },
    ],
  },
  {
    id: 'enredo',
    section: 'tecnica',
    label: 'Formatos de enredo',
    lede: 'Jeitos de armar uma história, do clássico em três atos ao japonês em quatro partes.',
    expect:
      'Estrutura é um mapa, não uma gaiola. Quem lê não sabe os nomes, mas sente quando falta virada, quando o meio se arrasta ou quando o final não paga o que o começo prometeu.',
    works: [
      {
        title: 'Três atos',
        text: 'Começo, meio e fim: no primeiro, a personagem e o problema; no segundo, as tentativas e o agravamento; no terceiro, a decisão final e o que muda. É a mais usada porque lembra o que o leitor quer: problema, luta, desfecho. Em “O Mágico de Oz”: o Kansas e o ciclone, a estrada até o Mágico e a missão contra a Bruxa, a volta para casa. Pergunta: qual é o problema, e como o primeiro ato termina?',
      },
      {
        title: 'Jornada em doze passos',
        text: 'A versão de Vogler da jornada do herói: mundo comum, chamado, recusa, mentor, primeiro limiar, provas e aliados, aproximação, provação, recompensa, caminho de volta, ressurreição e retorno com o elixir. Não é lista de obrigações: é um jogo de perguntas. Onde está a recusa da sua personagem? Qual é a provação mais difícil? O que ela traz de volta?',
      },
      {
        title: 'Kishōtenketsu',
        text: 'Estrutura do Leste Asiático em quatro partes: ki (apresentar), shō (desenvolver), ten (virar, com algo inesperado) e ketsu (juntar tudo). O motor não é a briga, é a surpresa e o jeito novo de ver as partes. Em “O Alienista”, o final tem essa virada: depois de recolher quase toda a vila e soltar todos de novo, o doutor conclui que o único equilibrado era ele e se tranca na Casa Verde. Pergunta: que virada muda o sentido do começo?',
      },
      {
        title: 'Sete pontos',
        text: 'Popularizada pelo escritor Dan Wells: gancho, primeira virada, primeiro aperto, ponto central, segundo aperto, segunda virada e resolução. O truque é começar pelo fim: escreva a resolução primeiro e volte até o gancho, que fica como o oposto dela. No ponto central, a personagem passa de reagir para agir. Pergunta: que decisão marca esse ponto?',
      },
      {
        title: 'Qual usar quando',
        text: 'Uma estrutura serve quando ajuda a escrever a próxima cena. Aventura pede a jornada; história de cotidiano ou de crônica combina com o kishōtenketsu; trama que emperra no meio ganha com o ponto central dos sete pontos; em dúvida, três atos. Cada formato responde a uma pergunta diferente. Pergunta: em que ponto a sua história emperra?',
      },
    ],
    traps: [
      'Preencher a lista como formulário: a história fica previsível. Estrutura serve para descobrir o que falta, não para mandar.',
      'Primeiro ato longo demais. O leitor quer o problema logo.',
      'Meio que só repete: cada obstáculo precisa mudar alguma coisa.',
      'Final que não responde ao começo.',
    ],
    books: [
      { title: 'Poética', author: 'Aristóteles', what: 'O primeiro texto a falar de começo, meio e fim e de viradas (a peripécia e o reconhecimento). Curto e surpreendentemente atual.' },
      { title: 'Manual do Roteiro', author: 'Syd Field', what: 'Popularizou no cinema o paradigma em três atos, com pontos de virada em lugares marcados.' },
      { title: 'A Jornada do Escritor', author: 'Christopher Vogler', what: 'Os doze passos da jornada do herói, explicados um a um com exemplos.' },
      { title: 'Seven Point Story Structure (palestra em vídeo)', author: 'Dan Wells', what: 'Em inglês: a estrutura de sete pontos, explicada com exemplos de começo a fim.' },
    ],
    facts: [
      'Aristóteles escreveu na “Poética” (século IV a.C.) que uma história bem feita tem começo, meio e fim.',
      'Gustav Freytag desenhou em 1863 a “pirâmide” do drama em cinco partes: exposição, ação ascendente, clímax, ação descendente e desenlace.',
      'O kishōtenketsu vem da poesia clássica chinesa e é usado ainda hoje nos yonkoma, as tirinhas japonesas de quatro quadros.',
      'Os doze passos de Vogler foram tirados dos dezessete estágios que Joseph Campbell descreveu em “O Herói de Mil Faces”.',
    ],
    exercises: [
      { title: 'Sua história em três atos', prompt: 'Resuma uma história sua, ou inventada agora, em três parágrafos: no primeiro, o problema; no segundo, o agravamento; no terceiro, a decisão e o que mudou.' },
      { title: 'Quatro quadros', prompt: 'Conte uma história de quatro partes, sem briga: apresente (ki), desenvolva (shō), vire (ten) e junte (ketsu). Um parágrafo para cada.' },
      { title: 'Do fim para o começo', prompt: 'Escolha o final de uma história e escreva só a primeira cena, de modo que ela já aponte para esse final, sem contá-lo.' },
    ],
  },
  {
    id: 'motivacao',
    section: 'tecnica',
    label: 'Motivação e falha',
    lede: 'O que a personagem quer, do que precisa e em que mentira acredita: o motor do arco.',
    expect:
      'Quem lê quer entender por que alguém faz o que faz e acompanhar a mudança. Uma falha bem escolhida dá à personagem um caminho para atravessar a história.',
    works: [
      {
        title: 'O que ela quer',
        text: 'O desejo é o objetivo de fora: pegar o tesouro, ganhar o campeonato, voltar para casa. Precisa ser concreto, de um jeito que dê para dizer se foi alcançado. Dorothy quer voltar ao Kansas, e a história inteira cabe nisso. Pergunta: como saber, numa cena, se ela conseguiu?',
      },
      {
        title: 'Do que ela precisa',
        text: 'A necessidade é o que falta por dentro: confiar, perdoar, parar de fugir. A personagem não sabe que precisa disso. O Espantalho quer um cérebro, mas pensa bem o caminho inteiro; o que lhe falta é acreditar em si. Pergunta: que verdade ela só aprende no fim?',
      },
      {
        title: 'A mentira em que acredita',
        text: 'Quase toda falha vem de uma crença falsa: “não mereço ajuda”, “se eu não cuidar de tudo, dá errado”. A mentira guia as escolhas ruins do começo. Em “O Alienista”, Simão Bacamarte acredita que há um critério exato para separar o são do louco, e só duvida dele quando a regra se volta contra ele mesmo. Pergunta: que crença falsa explica as primeiras escolhas ruins dela?',
      },
      {
        title: 'A falha que custa',
        text: 'Uma falha só pesa quando custa algo, a ela ou a outra pessoa. Mostre-a em ação, não em lista. O Leão Covarde tem medo de tudo e, mesmo assim, salta o abismo carregando os amigos nas costas: o medo é real, e a escolha também. Pergunta: quando a falha cobra a conta?',
      },
      {
        title: 'A prova final',
        text: 'No fim, a personagem enfrenta a mesma escolha do começo e escolhe diferente (ou escolhe igual, e perde). Assim a mudança aparece sem discurso. No livro de Baum, Dorothy descobre que os sapatos de prata podiam levá-la para casa desde o início: o poder sempre esteve com ela, e só agora ela usa. Pergunta: que escolha do começo volta no final?',
      },
    ],
    traps: [
      'Desejo vago (“quer ser feliz”). Dê um objeto que dê para ver.',
      'Falha decorativa: um defeito que nunca custa nada e só enfeita a ficha.',
      'Mudança por decreto: a personagem muda porque o autor quer. Ponha uma perda no caminho.',
      'Dizer a mentira em voz alta no primeiro capítulo. Deixe o leitor descobrir pelas escolhas.',
    ],
    books: [
      { title: 'Creating Character Arcs', author: 'K. M. Weiland', what: 'Em inglês: o arco da personagem como o caminho de uma mentira até uma verdade, passo a passo.' },
      { title: 'The Anatomy of Story', author: 'John Truby', what: 'Em inglês: liga a fraqueza, a necessidade e o desejo da personagem ao resto da trama.' },
      { title: 'The Art of Dramatic Writing', author: 'Lajos Egri', what: 'Em inglês: defende que a personagem vem antes do enredo e que toda ação nasce de uma motivação clara.' },
    ],
    facts: [
      'Lajos Egri lançou o livro em 1942, com o título “How to Write a Play”, e o revisou em 1946 como “The Art of Dramatic Writing”. Ele defendia que o enredo nasce da personagem, não o contrário.',
      'K. M. Weiland chama de “a Mentira em que a personagem acredita” o ponto de partida do arco de mudança, em “Creating Character Arcs” (2016).',
      'No livro de L. Frank Baum (1900), os sapatos de Dorothy são de prata; no filme de 1939, ficaram vermelhos para aproveitar o Technicolor.',
    ],
    exercises: [
      { title: 'Do desejo à prova', prompt: 'Crie uma personagem com um desejo concreto, uma necessidade, uma mentira e uma falha que custa caro. Escreva a cena em que a falha atrapalha o desejo.' },
      { title: 'A mentira em ação', prompt: 'Escreva uma cena em que uma personagem toma uma decisão ruim por causa de uma crença falsa, que o leitor percebe e ela não.' },
      { title: 'A mesma escolha duas vezes', prompt: 'Escreva duas cenas curtas: no começo, a personagem foge de uma escolha; no fim, ela a encontra de novo. Mostre o que mudou.' },
    ],
  },
]

/** Um exercício para cada técnica dos guias novos, na mesma ordem de “O que funciona”. */
export const ARQUETIPO_PRACTICE: Record<'arquetipos' | 'oposicao' | 'enredo' | 'motivacao', Practice[]> = {
  arquetipos: [
    {
      prompt: 'Uma personagem comum aceita partir, mesmo com medo. Escreva o momento, mostrando o que ela quer e o que teme perder, sem usar a palavra “coragem”.',
      forbid: ['coragem', 'corajos', 'bravura', 'valente'],
      ask: ['Dá para dizer o que ela quer e o que teme perder?', 'A decisão custou alguma coisa?'],
    },
    {
      prompt: 'Um mentor entrega ao herói um objeto ou um conselho e vai embora. Escreva a despedida, com o mentor guardando algo para si.',
      ask: ['Por que o mentor não pode ir junto?', 'O herói saiu com algo que não tinha antes?'],
    },
    {
      prompt: 'Um guarda barra a entrada e exige uma prova. Sem briga: só regras, perguntas e um jeito de contornar.',
      ask: ['O guarda tem uma regra clara?', 'O herói passa pelo que faz, não por sorte?'],
    },
    {
      prompt: 'A rotina de uma personagem é quebrada por uma notícia, uma carta ou um estranho. Termine a cena quando ela entende que não dá para voltar atrás.',
      ask: ['O que chegou quebra mesmo a rotina?', 'Dá para ver o que ficou diferente?'],
    },
    {
      prompt: 'Uma amiga acompanha o herói na estrada e tem o que ele não tem. Escreva a conversa dos dois, em que cada um revela um desejo diferente.',
      focus: ['dialogo'],
      ask: ['Cada um quer uma coisa diferente?', 'O aliado tem voz própria?'],
    },
  ],
  oposicao: [
    {
      prompt: 'Duas pessoas querem a mesma coisa (uma vaga, um objeto, um lugar). Escreva a conversa, em que cada uma acredita ter razão.',
      focus: ['dialogo'],
      ask: ['As duas têm boas razões?', 'Quem o leitor apoiaria? Isso muda no fim?'],
    },
    {
      prompt: 'Alguém quebra uma regra com charme para conseguir o que quer. Escreva a cena pelos olhos de quem sai perdendo.',
      ask: ['Qual regra foi quebrada?', 'Quem pagou o preço?'],
    },
    {
      prompt: 'Uma personagem se mostra de um jeito diferente a três pessoas. Escreva um parágrafo para cada uma, de modo que o leitor perceba que é a mesma pessoa.',
      target: 180,
      ask: ['O leitor percebe que é a mesma pessoa?', 'O que ela esconde nas três versões?'],
    },
    {
      prompt: 'Uma vilã explica por que acha que está fazendo a coisa certa. Escreva a fala, sem gritos e sem risada de vilã, até quase convencer.',
      focus: ['dialogo'],
      ask: ['Ela quase convence?', 'Que desejo está por baixo da explicação?'],
    },
    {
      prompt: 'Três obstáculos na estrada de uma personagem, cada um maior que o anterior e pedindo um talento diferente. Um parágrafo para cada.',
      target: 180,
      ask: ['Cada obstáculo é maior que o anterior?', 'Cada um exige algo diferente da personagem?'],
    },
  ],
  enredo: [
    {
      prompt: 'Uma viagem que não pode ser adiada, em três parágrafos: o problema, o agravamento e a decisão.',
      ask: ['Cada parágrafo faz uma coisa diferente?', 'A decisão final custou algo?'],
    },
    {
      prompt: 'A recusa do chamado: alguém recebe a convocação para partir e diz “não”, com boas razões. Termine quando ela muda de ideia.',
      ask: ['A recusa tem razões que o leitor entende?', 'O que a fez mudar de ideia?'],
    },
    {
      prompt: 'Quatro parágrafos sem briga: apresente um lugar e uma pessoa, desenvolva a rotina, vire com algo inesperado e junte tudo.',
      target: 180,
      ask: ['A virada muda o sentido do que veio antes?', 'O último parágrafo junta as partes?'],
    },
    {
      prompt: 'O ponto central: a personagem que só reagia passa a agir. Escreva a cena em que isso acontece.',
      ask: ['Antes dessa cena ela só reagia?', 'O que ela faz de diferente depois?'],
    },
    {
      prompt: 'Uma história emperrada: diga em três linhas onde ela trava, escolha uma estrutura (três atos, jornada ou kishōtenketsu) para destravar e escreva a próxima cena.',
      target: 120,
      ask: ['A estrutura escolhida resolveu o ponto em que travava?', 'O que a próxima cena precisa mudar?'],
    },
  ],
  motivacao: [
    {
      prompt: 'Uma personagem quer algo concreto (uma chave, um endereço, um troféu). Escreva a cena de modo que, só pelas ações, dê para saber se ela conseguiu.',
      ask: ['Dá para saber se ela conseguiu?', 'Algum pensamento explica o desejo em vez de mostrá-lo?'],
    },
    {
      prompt: 'Alguém que quer ser a melhor da turma precisa, na verdade, aprender a pedir ajuda. Escreva a cena em que o pedido finalmente sai.',
      ask: ['O pedido custou alguma coisa?', 'Ficou claro, sem explicar, o que ela precisava?'],
    },
    {
      prompt: 'Uma personagem acredita que, se ela não cuidar de tudo, tudo dá errado. Escreva uma cena em que essa crença a leva a uma decisão ruim, sem nunca dizer a frase.',
      forbid: ['se eu não cuidar', 'se não cuidar de tudo'],
      ask: ['Dá para ver a crença pelas escolhas?', 'A decisão ruim parece lógica para ela?'],
    },
    {
      prompt: 'A falha da personagem custa algo a outra pessoa. Escreva a cena em que a conta chega.',
      ask: ['Quem paga a conta?', 'A personagem percebe o preço?'],
    },
    {
      prompt: 'A mesma escolha do começo volta no fim e a personagem escolhe diferente. Escreva só a segunda cena, deixando o leitor sentir a primeira.',
      ask: ['Dá para sentir a primeira cena sem repeti-la?', 'A diferença aparece num gesto, não num discurso?'],
    },
  ],
}
