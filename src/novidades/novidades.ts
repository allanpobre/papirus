/*
 * O que mudou no Papirus, para quem usa (não é o changelog técnico). A mais nova primeiro. Ao mudar o app de um
 * jeito que a pessoa note, acrescente uma entrada no alto (com um id novo): quem abrir depois vê o aviso.
 */
export interface Novidade {
  /** Único e crescente (a data, e uma letra se houver duas no mesmo dia). */
  id: string
  /** Quando, como se lê ("19 de novembro"). */
  when: string
  title: string
  items: string[]
}

export const NOVIDADES: Novidade[] = [
  {
    id: '2027-03-19a',
    when: '29 de dezembro',
    title: 'A história até aqui',
    items: [
      'Em Mesa, Sessões, o botão “A história até aqui” mostra a campanha inteira para reler, noite por noite: onde o grupo parou, quem jogou, o resumo e o que descobriram.',
      '“Baixar para o grupo” guarda tudo num arquivo que abre em qualquer navegador, só com o que os jogadores já sabem.',
      'No celular dos jogadores, o diário da campanha agora diz também onde pararam, quem estava e o que descobriram.',
    ],
  },
  {
    id: '2027-03-18a',
    when: '29 de dezembro',
    title: 'Modelos de RPG com listas próprias',
    items: [
      'As perícias e condições dos modelos “d20 direto”, “Vários d20”, “Porcentagem” e “Parada de dados” ficaram mais curtas e em palavras simples. Só vale para sistemas novos: as suas campanhas continuam como estão.',
      'O clima “Paranormal” da Mesa agora se chama “Vigília”. As cores são as mesmas.',
      'Uma ponta solta com título comprido não toma mais a janela inteira.',
    ],
  },
  {
    id: '2027-03-17a',
    when: '29 de dezembro',
    title: 'A vez do jogador, sempre à mão',
    items: ['No celular do jogador, os ataques, o dano e “Terminei” ficam no pé da tela enquanto é a vez dele, em qualquer aba. Fechar o aviso da vez não esconde mais o “Terminei”.'],
  },
  {
    id: '2027-03-16a',
    when: '29 de dezembro',
    title: 'Grafo de mundo grande',
    items: ['Com muitas fichas ligadas, o “Grafo completo” abre só com quem está perto da ficha do mural, sem travar. Para ver tudo, toque em “Ver todas as fichas”.'],
  },
  {
    id: '2027-03-15a',
    when: '29 de dezembro',
    title: 'Acertos no celular e mundos grandes mais leves',
    items: [
      'Com centenas de fichas, a lista, a ficha e o Início do Mundo abrem bem mais rápido, e o “Grafo completo” deixou de travar por mais de um minuto.',
      'Cena sem título aparece como “Cena 1” para quem lê e no livro, e não como “Nova cena”.',
      'Menu “Baixar”, botões da luta, nomes compridos e os dados da ficha cabem na tela.',
    ],
  },
  {
    id: '2027-03-14a',
    when: '29 de dezembro',
    title: 'A História desde o primeiro livro',
    items: [
      'No jeito Simples, a Visão convida a anotar o que ficou no ar na sua história e, depois, quem guarda um segredo.',
      'As Pontas soltas e o Quem sabe o quê aparecem no alto da História quando houver algo anotado, sem trocar para o Completo.',
    ],
  },
  {
    id: '2027-03-13a',
    when: '29 de dezembro',
    title: 'Quem sabe o quê, com rosto',
    items: [
      'Na História, cada segredo mostra os rostos de quem sabe e desde qual cena. Escolha até onde da história, e a tela mostra quem já sabia ali.',
      'A busca acha um segredo ou uma pessoa. Toque num rosto para ver tudo o que ela sabe; “O leitor” é mais um deles.',
      '“Anotar um segredo” pede só uma frase. Tudo o que você já tinha marcado continua igual.',
    ],
  },
  {
    id: '2027-03-12a',
    when: '29 de dezembro',
    title: 'Som de ambiente na sessão',
    items: [
      'Chuva, mar, taverna cheia, caverna, tambores de luta: doze sons de fundo, feitos pelo próprio Papirus. Funcionam sem internet.',
      'Em “Acompanhar a cena”, o som muda junto com a cena e vira tambor na luta. Ou escolha um só.',
      'Fica em “Som”: no ⋯ do celular, ou à direita no computador. Começa desligado e toca só no seu aparelho.',
    ],
  },
  {
    id: '2027-03-11a',
    when: '29 de dezembro',
    title: 'A sessão na TV',
    items: [
      'A cena, o grupo, a luta e as cartas reveladas, bem grandes, para a mesa inteira ver.',
      'Na sessão, abra o “⋯” e escolha “Mostrar na TV”. Com a TV ligada no computador, é só arrastar a janela para ela: funciona sem internet.',
      'Em outro aparelho, a TV abre por um link, como o celular dos jogadores.',
      'Ela mostra só o que os jogadores podem saber. O roteiro, as notas e os segredos ficam com você.',
    ],
  },
  {
    id: '2027-03-10a',
    when: '29 de dezembro',
    title: 'No computador, a sessão também virou palco',
    items: [
      'A cena enche a tela, com o grupo e os botões do jogo embaixo. As três colunas saíram.',
      'O roteiro é uma gaveta à esquerda, só para você: os tracinhos das cenas abrem e fecham.',
      'Grupo, Registro, Dados, Relógios e Iniciativa ficam à direita, a um clique. O app lembra o que você deixou aberto.',
      'A luta é a mesma do celular, com o tabuleiro grande e os golpes ao lado.',
    ],
  },
  {
    id: '2027-03-09a',
    when: '29 de dezembro',
    title: 'Revelar virou carta, e a noite ganhou um fim',
    items: [
      'No celular do mestre, “Revelar” abre as cartas de quem você pôs na sessão. Toque na da frente para virar: ela vira no celular de todos. Dá para desfazer.',
      'Os segredos e a busca continuam ali, logo embaixo das cartas.',
      'O celular de quem joga fica com a tela acesa, mas escura, e acende na vez dele ou quando o mestre mostra algo. Dá para desligar em “Eu”.',
      'No fim da sessão: o caminho no mapa, o tempo de jogo, as cenas, as descobertas e o momento da noite.',
    ],
  },
  {
    id: '2027-03-08a',
    when: '28 de dezembro',
    title: 'Tabuleiro: esconda partes e guarde os seus',
    items: [
      'No montador, a aba “Esconder” cobre com o dedo o que os jogadores ainda não podem ver. Quem está no escuro some do celular deles, até o nome.',
      'Na luta, o botão “Mostrar” descobre com o dedo o que eles passaram a ver.',
      'Guarde um tabuleiro com nome, na aba “Chão”, para usar de novo. Ligado a um lugar do mundo, ele já vem pronto nas cenas desse lugar.',
      'No roteiro, cada cena pode ter o tabuleiro dela, montado antes da sessão.',
    ],
  },
  {
    id: '2027-03-07a',
    when: '28 de dezembro',
    title: 'A luta ganhou um tabuleiro',
    items: [
      'Na primeira luta, o Papirus pergunta: rostos ou grade? O grupo escolhe, e dá para trocar a qualquer hora.',
      'Na grade, todos já aparecem no lugar, com o chão da cena. Os quadrados acesos mostram até onde a peça anda, e o golpe avisa quem está longe.',
      'O tabuleiro é seu: ponha árvores, paredes e água com o dedo, troque o chão e o tamanho, use a foto de um mapa no papel e mude a cor e o tamanho das peças.',
      'Na vez dele, cada jogador anda com a própria peça pelo celular.',
      'No roteiro, cada cena pode guardar os seus inimigos: ao tocar em “Luta!”, eles já entram.',
    ],
  },
  {
    id: '2027-03-06a',
    when: '28 de dezembro',
    title: 'A sessão de RPG virou um palco',
    items: [
      'No celular, a cena enche a tela, com um cenário pintado que combina com o nome dela. Dá para trocar por outro dos doze ou pela imagem de um lugar do seu mundo.',
      'A sessão abre com “Da última vez…”, para ler em voz alta. Alguém não veio? Toque no rosto.',
      'O dado cai no meio da tela, no seu celular e no de quem joga. Segure o dado para ver os outros.',
      'Embaixo ficam o grupo, com a vida em volta do rosto, e três botões: Revelar, o dado e Luta!. Pedir teste, Anunciar, Grupo e Registro estão no ⋯.',
    ],
  },
  {
    id: '2027-03-05a',
    when: '28 de dezembro',
    title: 'Pontas soltas: um nome só para o que ficou no ar',
    items: [
      'Trama, semente, mistério e promessa agora se chamam pontas soltas. Tudo o que você já tinha anotado continua lá.',
      'As soltas vêm primeiro, com o caminho de cada uma pelo livro. As amarradas ficam dobradas embaixo.',
      'Três respostas num toque: “Já amarrei”, “Vai voltar em…” e “Deixar em aberto”. Ao abrir uma ponta, você vê cena por cena onde ela passou.',
    ],
  },
  {
    id: '2027-03-04a',
    when: '28 de dezembro',
    title: 'A História abre na história',
    items: [
      'A História agora começa pela Visão: em que cena você está, a faixa do livro inteiro, uma pergunta de cada vez e o que ficou no ar. Se algo é de propósito, diga, e o Papirus não pergunta mais.',
      'A Estrutura saiu de Escrever e virou a parte Cenas da História. O Mural, a Presença e o Ritmo estão todos em “Ver por”.',
      'Quem usa o jeito Simples também vê a História na barra, com a Visão e as Cenas.',
    ],
  },
  {
    id: '2027-03-03a',
    when: '28 de dezembro',
    title: 'Dados na barra, e a Mesa com as suas cores',
    items: [
      'Na Mesa, “Regras” virou “Dados”: rolar, tabelas e inimigos prontos. As regras do sistema continuam iguais, no “⋯” da Mesa e em “Sistema e grupos”.',
      'A Mesa agora usa as cores do seu tema, em vez de escolher sozinha pelo sistema. Terror, neon, pergaminho e os outros climas estão em “⋯”, “Tema da Mesa”. Quem já tinha escolhido um continua com ele.',
    ],
  },
  {
    id: '2027-03-02a',
    when: '28 de dezembro',
    title: 'O Codex agora é “O grupo sabe”',
    items: [
      'Na Mesa, a busca para revelar fica no alto: ache alguém ou algum lugar e escolha contar só o nome, o resumo ou tudo.',
      'O que o grupo já descobriu aparece por sessão, com o rosto de cada um e as ligações dentro da ficha. No celular, “Ver como o jogador vê” mostra a tela deles.',
      'No celular dos jogadores, só o nome mudou. O que você já revelou e o link continuam os mesmos.',
    ],
  },
  {
    id: '2027-03-01a',
    when: '28 de dezembro',
    title: 'O grupo com rostos',
    items: [
      'No celular, Personagens da Mesa abre no grupo inteiro: o rosto, a vida e quem joga. Um toque abre a ficha de cada um.',
      '“Pôr personagens” cria todos de uma vez: escreva os nomes, com quem joga, ou cole uma lista. No computador, é “Vários de uma vez”.',
    ],
  },
  {
    id: '2027-02-28a',
    when: '27 de dezembro',
    title: 'No celular, o jogo cabe numa tela',
    items: [
      'A sessão ao vivo do mestre junta a cena, o grupo com a vida de cada um, a luta e as anotações. Rolar, Revelar, Grupo e Roteiro abrem por cima, sem sair do jogo.',
      'Na luta, a vida e a Defesa de quem age ficam ao lado do nome, e um botão rola a iniciativa de todos os que faltam.',
      '“Encerrar sessão” foi para o ⋯ do alto. No computador, nada mudou.',
    ],
  },
  {
    id: '2027-02-27a',
    when: '26 de dezembro',
    title: 'Compartilhar ficou mais simples',
    items: [
      'Agora são duas abas: “Mandar um link”, para quem só vai ler, e “Convidar pessoas”, para ver ou escrever junto. O botão “Começar a compartilhar” saiu: basta criar o link ou convidar alguém.',
      'Escolha o que o link abre (livro, wiki ou universo inteiro) e toque em Enviar. “Copiar com o título”, trocar e desligar o link ficam em “Opções do link”. Os links que você já mandou continuam abrindo.',
    ],
  },
  {
    id: '2027-02-26a',
    when: '25 de dezembro',
    title: 'O link de leitura mostra o título e a capa',
    items: [
      'Numa conversa, o link de leitura agora mostra o título, o nome de quem escreveu, a sinopse e a capa da obra. Os trechos secretos nunca aparecem. Copie o link de novo em Compartilhar para mandar com a prévia nova; os antigos continuam abrindo.',
      'Tem vários livros no mesmo universo? Em Compartilhar, escolha qual o link abre: ele leva só aquele livro, com o título e a capa dele. “Todos os livros” continua na lista.',
      'Falta algo na prévia? Compartilhar avisa e leva ao livro. A sinopse agora se escreve ali, na “Folha de rosto”, mesmo sem pôr o livro no perfil.',
    ],
  },
  {
    id: '2027-02-25a',
    when: '25 de dezembro',
    title: 'O link de leitura com cara de convite',
    items: [
      'O link de leitura agora chega no WhatsApp e no Discord com imagem e convite próprios: “Tem uma história te esperando” para o livro, “Tem um mundo te esperando” para a wiki e o universo. Os links que você já mandou continuam abrindo; para ter a prévia nova, copie o link de novo em Compartilhar.',
      'Em Compartilhar, “Copiar com o título” leva junto o nome da obra, pronto para colar na conversa.',
    ],
  },
  {
    id: '2027-02-24a',
    when: '25 de dezembro',
    title: 'A Comunidade agora é para 16 anos ou mais',
    items: [
      'Ao entrar na Comunidade, o Papirus pergunta uma vez quando você nasceu. Guardamos só se você pode entrar ou não, nunca a data.',
      'Quem tem menos de 16 continua com todo o resto: escrever, criar mundos, jogar na mesa e a nuvem. O perfil e os livros que já estavam na Comunidade ficam guardados, sem ninguém ver, e voltam quando a pessoa puder entrar.',
    ],
  },
  {
    id: '2027-02-23a',
    when: '24 de dezembro',
    title: 'A mesa no chat do grupo',
    items: [
      'O link para os jogadores agora chega no Discord e no WhatsApp com imagem e convite: “A mesa está te chamando”. Os links que você já mandou continuam valendo.',
      'Cada rolagem tem um botão de copiar, na mesa do mestre e no celular do jogador. Cole no chat: quem rolou, o que saiu em cada dado e o total. A Defesa do inimigo não vai junto.',
    ],
  },
  {
    id: '2027-02-22a',
    when: '24 de dezembro',
    title: 'Medalhas são surpresa',
    items: [
      'A lista de medalhas agora mostra só as que você já ganhou, e pelo quê. As que faltam saíram da lista: elas chegam enquanto você escreve, sem virar tarefa.',
      'Medalha ganha não se perde mais, mesmo que você apague fichas ou mude a meta.',
      'Não gosta de medalhas nem de nível? Desligue os dois na própria janela das medalhas ou em Ajustes e dados, Escrita.',
    ],
  },
  {
    id: '2027-02-21a',
    when: '24 de dezembro',
    title: 'Quando você quer escrever?',
    items: [
      'Combine um momento com você, como “Depois do café, escrever 10 minutos”. Nos dias escolhidos, o Início lembra, e “Começar agora” abre a cena com o relógio ligado.',
      'Quer um aviso na hora? Escolha o horário e ponha o lembrete na agenda do celular: ela avisa mesmo com o Papirus fechado.',
      'É opcional e não cobra o dia perdido. Para mudar ou tirar: Ajustes e dados, Escrita.',
      'Conserto: com o Papirus aberto de um dia para o outro, as palavras da manhã contavam no dia anterior.',
    ],
  },
  {
    id: '2027-02-20a',
    when: '24 de dezembro',
    title: 'A história anda, e vai para onde você posta',
    items: [
      'O Início agora mostra “Esta semana na história”: as cenas que ficaram prontas, as pistas resolvidas, as cenas novas e as sessões jogadas nos últimos 7 dias. No celular, fica em “Ver tudo”. Para uma cena contar como pronta, mude o Estado dela nos detalhes da cena.',
      'Se a semana foi só de fichas, ele sugere alguém do seu mundo para uma cena. Dá para esconder, e quem escolheu “Criar um mundo” não vê.',
      'Em Publicar, Baixar o livro, tem “Copiar para postar”: um capítulo por vez, com negrito e itálico, para colar no Spirit, no Wattpad ou onde você publica. Os trechos marcados como segredo não vão.',
      'Os Primeiros passos já começam com um feito: você criou o universo.',
      'Conserto: um trecho marcado como segredo que passava por vários parágrafos podia deixar o do meio aparecer no livro baixado e no link de leitura. Agora some inteiro. Se você já compartilhou um universo com um segredo assim, abra-o com internet: o link se conserta sozinho. Um livro que você baixou antes não muda: baixe de novo.',
    ],
  },
  {
    id: '2027-02-19a',
    when: '24 de dezembro',
    title: 'Este universo nunca usa IA',
    items: [
      'Uma opção nova em Ajustes e dados, Universo: com ela ligada, nada daquele universo vai para uma IA. O “Perguntar ao mundo”, a única parte do Papirus com IA, fica fechado nele, e o Trazer deixa de oferecer o pedido pronto para uma IA. A escolha continua valendo se você voltar a uma versão antiga ou trouxer um backup.',
      'Ela vem desligada, e nada muda para quem não mexer: a IA continua só funcionando com uma chave sua, quando você pergunta.',
    ],
  },
  {
    id: '2027-02-18a',
    when: '24 de dezembro',
    title: 'A wiki do mundo, refeita',
    items: [
      'A wiki abre numa capa de verdade: quem é quem, com os retratos, o mapa, a linha do tempo e um cartão para cada assunto.',
      'Em cada ficha, as ligações viraram cartões com o rosto de cada um, e os lugares mostram o pedaço do mapa onde ficam. No celular, os nomes do mapa não se atropelam mais.',
      'A busca mostra o trecho achado, e “Ao acaso” abre uma ficha qualquer. O link que você já mandou mostra a wiki nova sozinho; o arquivo baixado antes não muda: é só baixar de novo.',
      'Na página Wiki, a prévia abre em tela cheia e acompanha o que você escolhe em “O que entra” (o botão “Ver antes” de lá virou esse).',
    ],
  },
  {
    id: '2027-02-17a',
    when: '24 de dezembro',
    title: 'A Noite, de ponta a ponta',
    items: [
      'O tema Noite (azul-tinta e ouro) agora vale também para a Casa, o Início e o menu do celular, que continuavam cor de vinho. É o tema de quem chega ao Papirus.',
      'As suas cores não mudaram. Para experimentar: Ajustes, Aparência, “Noite”. O ícone do Papirus também ficou azul e dourado.',
    ],
  },
  {
    id: '2027-02-16a',
    when: '23 de dezembro',
    title: 'Estante sem livro repetido',
    items: [
      'Ao arrumar universos repetidos, os livros dos que deixam de ser universo também saem da sua estante. Se isso for apagar comentários de quem leu, o Papirus avisa antes.',
      'Ficou algum livro solto na sua estante, de um universo que não está mais na conta? No seu perfil, ele agora tem “Tirar da estante”.',
    ],
  },
  {
    id: '2027-02-15a',
    when: '23 de dezembro',
    title: 'Letras e botões mais fáceis de ler e de tocar',
    items: [
      'As letras miúdas cresceram no app inteiro: na barra de baixo, nas fichas, nos mapas e na Mesa. Quer ainda maior? Ajustes, “Tamanho da letra do app”.',
      'No celular, os botões e campos baixinhos ficaram mais altos, e os links soltos aceitam o toque em volta deles.',
      'Na Oficina, as cores das trilhas ficaram mais legíveis, no claro e no escuro.',
    ],
  },
  {
    id: '2027-02-14a',
    when: '23 de dezembro',
    title: 'Apagar a conta, sem pedir a ninguém',
    items: ['Em Seus universos, abra Sua conta: na parte Conta, “Apagar a conta” tira da nuvem tudo que é seu. Antes, o Papirus traz para o aparelho o que só estava lá.'],
  },
  {
    id: '2027-02-13a',
    when: '23 de dezembro',
    title: 'O que o Papirus guarda, e onde',
    items: [
      'Uma página nova conta, sem juridiquês, o que fica no seu aparelho, o que vai para a nuvem e quem vê. Está em Ajustes, na parte “Menu e ajuda”, e no pé da apresentação.',
      'Apagar um universo agora tira também os livros dele da estante e desliga o Codex dos jogadores. Apagar pelos Ajustes passou a valer para a conta também.',
      '“Perguntar ao mundo” não envia mais trechos [segredo] de campos, eventos e tramas se você não marcar “Enviar segredos”.',
    ],
  },
  {
    id: '2027-02-12a',
    when: '23 de dezembro',
    title: 'No iPhone, guarde antes de instalar',
    items: [
      'O Papirus na Tela de Início começa vazio: ele não enxerga o que você escreveu no Safari. O aviso do Início agora diz isso e traz os botões para guardar na conta ou baixar uma cópia antes.',
      'Já instalou e abriu vazio? O texto não sumiu: a Casa explica como trazer o que ficou no Safari.',
    ],
  },
  {
    id: '2027-02-11a',
    when: '23 de dezembro',
    title: 'Mundo e Mesa mais limpos no celular',
    items: [
      'Na Mesa, o grupo fica no alto da tela, e cada parte ganhou uma linha a mais de espaço. O Codex mostra cada revelação numa linha só.',
      'Na Linha do tempo, os eventos começam mais em cima. As festas de todo ano abrem com um toque.',
      'Rolar e a Wiki saíram do alto das partes do Mundo: são botões do Início do Mundo.',
    ],
  },
  {
    id: '2027-02-10a',
    when: '22 de dezembro',
    title: 'Cada seção do celular tem o seu Início',
    items: [
      'O Mundo ganhou um Início: a última ficha que você mexeu, uma ficha nova, Rolar, a Wiki, o que falta no mundo e o atlas.',
      'Na barra, “Preparar” (Mesa) e “Arrumar” (Organizar) agora se chamam “Início”. As telas são as mesmas.',
    ],
  },
  {
    id: '2027-02-09a',
    when: '22 de dezembro',
    title: 'O Início do celular cabe numa tela',
    items: [
      'Onde você parou, o bilhete, as escolhas do dia e “Fechar o dia” aparecem juntos, sem rolar.',
      'O que ficava lá embaixo (para quando der, o mundo, os livros, a estante e o seu ritmo) abre em “Ver tudo”.',
    ],
  },
  {
    id: '2027-02-08a',
    when: '22 de dezembro',
    title: 'No celular, a barra diz onde você está',
    items: [
      'O primeiro botão da barra é a seção aberta, com o nome e a cor dela: Escrita, Mundo, Mesa ou Organizar. Toque nele para trocar.',
      'Cada seção lembra onde você parou: da cena você vai à ficha e volta para a mesma cena.',
      'Ideias, Guia, Oficina, Ajustes e o resto do Menu ficam em “Mais”, na mesma janelinha.',
      'O Início abre sempre com a mesma barra.',
    ],
  },
  {
    id: '2027-02-07a',
    when: '22 de dezembro',
    title: 'O Painel da Mesa de cara nova',
    items: [
      'O Painel abre com o mapa da campanha, parado onde o grupo parou, o que aconteceu da última vez e a sua preparação num papel amarelo.',
      '“Hoje é dia de…”: preparar em 15 minutos, começar agora ou abrir a sessão, em botões grandes.',
      'Segredos e mistérios ficam numa linha só (toque para ver). “Sistema e grupos” fica recolhido, embaixo.',
    ],
  },
  {
    id: '2027-02-06a',
    when: '22 de dezembro',
    title: 'A estrada do grupo',
    items: [
      'As sessões da Mesa agora são uma estrada: cada sessão jogada vira uma parada no mapa da campanha, com a data, o tempo de jogo e o que foi descoberto. No celular, dá para voltar à lista e abrir qualquer sessão.',
      'Estrelas e desejos: ao encerrar a sessão, cada jogador diz ao mestre, no próprio celular, do que gostou e o que quer ver na próxima. Sem celular, o mestre anota na mesma tela.',
      'Os desejos aparecem no “Preparar em 15 minutos” da sessão seguinte.',
      'No celular do jogador, o que o mestre acabou de mostrar aparece grande no Palco, com a imagem.',
    ],
  },
  {
    id: '2027-02-05a',
    when: '21 de dezembro',
    title: 'Cuidar do mundo ficou leve',
    items: [
      'Dez minutos, três coisas pequenas: um nome sem ficha, uma ficha solta e um lugar fora do mapa, resolvidos ali mesmo. Fica no Início e no Para arrumar.',
      'Nomes: um por vez, com o trecho onde aparece. Se “Leão” já é parte de “Leão Covarde”, um toque diz que são o mesmo. A lista continua em “Ver em lista”.',
      'Trazer: o que vem de outro app chega em caixas, uma por tipo de ficha. Escolha as caixas ou abra uma e escolha ficha por ficha. Trazer do Kanka, do Obsidian e do World Anvil agora também tem Desfazer.',
      'No celular, o botão com a capa, no alto, também leva direto a outro universo, e lembra do bilhete para amanhã.',
    ],
  },
  {
    id: '2027-02-04a',
    when: '21 de dezembro',
    title: 'A Estrutura em lista',
    items: [
      'Uma linha por cena, com a cor do lugar, as palavras e quem está nela. Arraste pelo número para mudar a ordem; “+ Cena entre…” põe uma nova logo depois de onde você parou.',
      'Por lugar e Por pessoa: as cenas juntas de cada lugar e de cada personagem.',
      'Os cartões, a faixa e as promessas estão no Mural. No celular a Estrutura abre na Lista; no computador, no Mural.',
    ],
  },
  {
    id: '2027-02-03a',
    when: '21 de dezembro',
    title: 'O Menu do celular em blocos',
    items: [
      'Escrita, Mundo, Mesa e Organizar viraram quatro blocos coloridos, cada um com as suas partes a um toque e o que tem dentro (“30 cenas · 46 mil palavras”).',
      'Oficina, Ideias, Guia e Ajustes ficam embaixo, em botões pequenos.',
    ],
  },
  {
    id: '2027-02-02a',
    when: '21 de dezembro',
    title: 'O Início recebe você',
    items: [
      'As Boas-vindas e o Início viraram uma tela só: onde você parou, o seu bilhete e “Hoje é dia de…”. Na primeira vez do dia, o universo abre aqui, também nos exemplos.',
      'Quem cria mundos vê o mapa e a última ficha; numa campanha, a próxima sessão, com “Preparar” já abrindo os 15 minutos.',
      'Pergunta do dia, carta da semana e Cuidar do mundo aparecem uma por vez.',
      'No celular, 15 minutos, Nova cena e Compartilhar estão no “⋯”. O nível do mundo (Vila, Cidade…) virou uma linha no fim do cartão do mundo.',
    ],
  },
  {
    id: '2027-02-01a',
    when: '21 de dezembro',
    title: 'Fechar o dia conta a sua história',
    items: [
      'No lugar da lista de números, uma manchete do que aconteceu (“Hoje Dorothy passou por Kansas”), quem apareceu e onde foi.',
      '“Ver como fica no livro” mostra a página de hoje já diagramada, com a cara do seu livro.',
      'O livro do dia vai para a estante inteira, em prateleiras. Toque num livro para lembrar daquele dia. No Início, “Ver a estante” abre ela a qualquer hora.',
      'O bilhete para amanhã ganhou letra de mão.',
    ],
  },
  {
    id: '2027-01-31a',
    when: '21 de dezembro',
    title: 'No celular, a Página é só o texto',
    items: [
      'Escrever no celular ficou limpo: no alto, a cena e quem está nela; embaixo, as palavras e o “Fechar o dia”. A página já abre onde você parou.',
      'Estrutura, Revisão, Sprint, nomes novos e as outras ferramentas estão no “⋯” do alto. O Menu está no canto da barra de baixo.',
      'O Fechar o dia não conta mais um mundo ou um livro trazido de fora como trabalho do dia.',
    ],
  },
  {
    id: '2027-01-30a',
    when: '19 de dezembro',
    title: 'Escreva o treino ali mesmo',
    items: [
      'Na Oficina, o treino de hoje tem um espaço para começar a escrever sem abrir nada. O relógio só liga quando você toca em “Continuar com o relógio”, e a página do passo continua do mesmo texto, com o cursor no fim.',
    ],
  },
  {
    id: '2027-01-29a',
    when: '19 de dezembro',
    title: 'Oficina e Comunidade na Casa',
    items: [
      'Na Casa, o treino de hoje ganhou um papel claro, e a Comunidade virou um cartão curto: toque para ver os amigos, a estante e os desafios.',
    ],
  },
  {
    id: '2027-01-28a',
    when: '19 de dezembro',
    title: 'Histórias e Campanhas viraram a Casa',
    items: [
      'O início do app tem agora três lugares: Casa, Oficina e Comunidade. A Casa abre com o dia, o universo em que você parou e os seus universos.',
      'As campanhas ficam no cartão “Mesa de RPG”, na Casa: “Ver as campanhas” abre tudo o que estava em Campanhas (criar, continuar, mesas nos livros).',
    ],
  },
  {
    id: '2027-01-27a',
    when: '19 de dezembro',
    title: 'O treino de hoje, direto na Oficina',
    items: [
      'Na Oficina, o passo de hoje virou o alto da página: o nome da lição, a trilha numa barra de passos e duas partes, o que ler (1 minuto) e o que escrever.',
    ],
  },
  {
    id: '2027-01-26a',
    when: '19 de dezembro',
    title: 'Seus universos em capas',
    items: [
      'No celular, a lista de universos virou uma estante: as capas lado a lado, três por linha, com o nome embaixo. O ··· de cada um fica no canto da capa.',
    ],
  },
  {
    id: '2027-01-25a',
    when: '18 de dezembro',
    title: 'A ficha mostra as abas logo no celular',
    items: [
      'Numa ficha ainda sem referências, o convite “Referências” fica numa linha só no celular, e as abas (Visão, Ligações, Trajetória…) aparecem sem rolar. Com referências, elas continuam no alto, como antes.',
    ],
  },
  {
    id: '2027-01-24a',
    when: '18 de dezembro',
    title: 'Mapa e Publicar no celular',
    items: [
      'Nos Mapas, o mapa agora ocupa a tela do celular e já abre aproximado, com os nomes dos lugares à vista. Dois dedos afastam para ver o mapa inteiro.',
      'No Publicar do celular, os números do livro (capítulos e palavras) ficam ao lado da capa, e o caminho até publicar mostra os quatro passos lado a lado, com o próximo logo embaixo.',
    ],
  },
  {
    id: '2027-01-23a',
    when: '18 de dezembro',
    title: 'Busca, Ligações e Linha do tempo no celular',
    items: [
      'A busca ocupa a tela inteira no celular, com os resultados em grupos (Fichas, No texto, Pistas…) e cada um num cartão.',
      'Nas Ligações, a ficha do centro virou uma etiqueta “Ao redor de…”, na mesma linha do Grafo completo.',
      'Na Linha do tempo do celular, a Máquina do tempo ficou mais compacta e a faixa de eras saiu do alto da lista: o nome da era continua em cada ano, e as Faixas mostram todas.',
    ],
  },
  {
    id: '2027-01-22a',
    when: '18 de dezembro',
    title: 'A Mesa no celular: ficha de jogo e preparar em 15 minutos',
    items: [
      'Na Mesa, a ficha do personagem mostra o retrato redondo ao lado do nome, os seis atributos numa linha só e as perícias em duas colunas.',
      'A barra do grupo ficou numa linha: o convite virou só o ícone.',
      'Novo: “Preparar em 15 minutos”, no cartão da próxima sessão. Seis passos (começo forte, cenas, pistas, quem aparece, lugares e monstros), um de cada vez, com um relógio que só dá ritmo.',
    ],
  },
  {
    id: '2027-01-21a',
    when: '18 de dezembro',
    title: 'O alto do celular numa linha só',
    items: ['No celular, o alto de cada tela tem só a capa do universo e o título, como nos desenhos. Escrita, Mundo, Mesa e Organizar agora ficam no botão com a capa (e continuam no Menu).'],
  },
  {
    id: '2027-01-20a',
    when: '18 de dezembro',
    title: 'Mapa e Comunidade mais limpos',
    items: ['No celular, as ferramentas do mapa (Marcar lugar, Rota, Mais, Ampliar) ficam numa linha só, e o mapa sobe.', 'A Comunidade, sem servidor, mostra a estante dos amigos vazia e explica o que vai aparecer ali.'],
  },
  {
    id: '2027-01-19a',
    when: '18 de dezembro',
    title: 'Estrutura mais limpa no celular',
    items: ['Os capítulos aparecem primeiro, em cartões curtos (título, lugar, palavras e quem está na cena). A faixa, as promessas e o “Vale olhar” ficam em “Ver o desenho da história”; como a cena termina e o estado continuam em “Esta cena”, no Escrever.'],
  },
  {
    id: '2027-01-18a',
    when: '18 de dezembro',
    title: 'Início: “Hoje é dia de…”',
    items: ['No celular, o Início ganhou botões grandes para os outros caminhos do dia: Mundo, Ler e Mesa. O “Ler” saiu da linha de cima e virou um deles.'],
  },
  {
    id: '2027-01-17a',
    when: '18 de dezembro',
    title: 'Biblioteca no escuro e Publicar arrumado, no celular',
    items: [
      'A biblioteca ficou no escuro, como no desenho, e os setores viraram a mesma pílula de baixo das outras telas.',
      'No Publicar, a capa ficou maior e o “Hoje é dia de…” voltou a ocupar a largura toda (estava espremido).',
      'No Escrever, a barra de baixo cabe numa linha só; a meta do dia segue no Início e no Fechar o dia.',
    ],
  },
  {
    id: '2027-01-16a',
    when: '18 de dezembro',
    title: 'A Mesa no escuro, no celular',
    items: ['No celular, a Mesa inteira fica no escuro, como uma mesa à noite, e não só durante a sessão.'],
  },
  {
    id: '2027-01-15a',
    when: '18 de dezembro',
    title: 'Ficha, Ligações, Mapa e Linha do tempo com a cara nova no celular',
    items: [
      'A ficha abre com o retrato grande no meio, em arco, e o nome e o resumo logo embaixo; as abas viraram botões redondos.',
      'As Ligações ficam no escuro, como um céu, com a pessoa no centro.',
      'O mapa ocupa a largura toda, e a Máquina do tempo ganhou um cartão escuro.',
    ],
  },
  {
    id: '2027-01-14a',
    when: '18 de dezembro',
    title: 'Barras novas no celular',
    items: [
      'A barra de cima toma a cor da tela (sem o vinho), e a de baixo virou uma pílula escura que flutua, com o lugar aberto em dourado.',
      'Nas Fichas, a busca e os Filtros ficam lado a lado, e o alto ficou mais curto.',
    ],
  },
  {
    id: '2027-01-13a',
    when: '18 de dezembro',
    title: 'O Início e o Escrever com a cara nova no celular',
    items: [
      'No celular, o Início ficou escuro de ponta a ponta, com o lugar da sua última cena ao fundo e um “Boa tarde.” grande.',
      'O Escrever virou só papel: a página ocupa a tela, as barras de cima e de baixo tomam a cor do papel e o título fica menor.',
    ],
  },
  {
    id: '2027-01-12a',
    when: '18 de dezembro',
    title: 'Para arrumar com cara nova',
    items: ['O “Próximo passo” do Organizar ficou no mesmo escuro do Início, com o título maior.'],
  },
  {
    id: '2027-01-11a',
    when: '18 de dezembro',
    title: 'O “Continuar” da biblioteca com cara nova',
    items: ['O cartão para voltar de onde parou ficou escuro, com a capa do universo ao fundo e a última frase em destaque.'],
  },
  {
    id: '2027-01-10a',
    when: '18 de dezembro',
    title: 'A Mesa ao vivo com cara nova',
    items: [
      'Durante a sessão, a Mesa fica no escuro, com um ponto verde de “ao vivo”.',
      'A cena atual vira um cartão grande e quente, e a vez de quem joga brilha em dourado no combate.',
    ],
  },
  {
    id: '2027-01-09a',
    when: '18 de dezembro',
    title: 'Fechar o dia com cara nova',
    items: [
      'O que você fez hoje vira uma frase grande, com os rostos e os nomes de quem apareceu.',
      'Mostra onde foi hoje, a frase do dia num cartão e o bilhete para amanhã num papel amarelo.',
    ],
  },
  {
    id: '2027-01-08a',
    when: '18 de dezembro',
    title: 'Boas-vindas com cara nova',
    items: [
      'Ao abrir o universo no outro dia, o lugar da cena aparece ao fundo, com quem estava nela.',
      'O seu bilhete vem num papel amarelo, e o “Hoje é dia de…” virou botões grandes.',
    ],
  },
  {
    id: '2027-01-07a',
    when: '18 de dezembro',
    title: 'A ficha com cara nova',
    items: [
      'No celular, o retrato fica ao lado do nome, com as etiquetas logo embaixo.',
      'O resumo da ficha virou um cartão “O que se sabe”, no alto da leitura.',
    ],
  },
  {
    id: '2027-01-06a',
    when: '18 de dezembro',
    title: 'Escrever com quem está na cena',
    items: [
      'No alto da página, os rostos de quem está na cena (o ponto de vista e os presentes).',
      'A barra de baixo flutua e ganhou “Fechar o dia”, à mão enquanto se escreve.',
      'O “Onde você parou” ficou mais discreto, para o texto vir primeiro.',
    ],
  },
  {
    id: '2027-01-05a',
    when: '18 de dezembro',
    title: 'O Início com cara nova',
    items: [
      'O alto do Início ficou escuro, com o lugar onde a história parou ao fundo (sem imagem, a capa ou o lugar mais visitado do mundo).',
      'O cartão de onde você parou mostra os rostos de quem está na cena, e o bilhete para amanhã virou um papel amarelo.',
      'Nada saiu do lugar: os botões e atalhos são os mesmos.',
    ],
  },
  {
    id: '2027-01-04a',
    when: '18 de dezembro',
    title: 'A mesa nas boas-vindas',
    items: [
      'Ao abrir uma campanha, as boas-vindas mostram a sessão que vem e o que o roteiro dela já tem.',
      '“Da última vez…” traz as notas que você escreveu no registro da última sessão (sem as rolagens).',
      'Um toque leva direto à Mesa. Só aparece quando há uma mesa, e some junto com as boas-vindas em Ajustes.',
    ],
  },
  {
    id: '2027-01-03a',
    when: '18 de dezembro',
    title: 'O atlas que se acende',
    items: [
      'Para quem escolheu “Crio mundos”, o Início ganha “O seu atlas”: cada lugar com resumo que aparece numa cena ou ligação acende. Os outros ficam em névoa, e tocar abre a ficha.',
      'O que acendeu nunca apaga. Lugares secretos ficam de fora.',
      'Nas boas-vindas, quando o universo ainda não tem cena escrita, o app diz em que ficha você parou e “Cuidar do mundo” volta a ela.',
    ],
  },
  {
    id: '2027-01-02a',
    when: '18 de dezembro',
    title: 'Uma folga por semana não quebra a sequência',
    items: [
      'Se faltar um dia, a sua sequência de dias escrevendo continua. O dia de folga não conta como escrito, e só vale uma folga a cada 7 dias.',
      'Vale para a frase do Início e para o calendário de escrita. Em Ajustes › Menu e ajuda dá para desligar.',
    ],
  },
  {
    id: '2027-01-01a',
    when: '18 de dezembro',
    title: 'O livro pronto vai para a estante',
    items: [
      'Quando a página Publicar não pede mais nada, o livro ganha um aviso de que está pronto e o botão “Pôr na estante”.',
      'Ele entra na estante do Início como um livro maior que os livros de cada dia. Fica ao lado deles, nunca no lugar, e a estante só cresce.',
    ],
  },
  {
    id: '2026-12-31a',
    when: '18 de dezembro',
    title: 'Cuidar do mundo, uma coisa por vez',
    items: [
      'Nas boas-vindas, o cartão “Cuidar do mundo” traz até três coisas pequenas, uma por vez: um nome do texto que ainda não tem ficha, uma ficha solta e um lugar fora do mapa.',
      'Você decide cada uma: criar a ficha, dizer que é outro nome de alguém, ignorar, abrir ou pular. Tudo desfaz, e nada é feito sem o seu toque.',
      'Em Ajustes › Menu e ajuda, escolha o “Dia de cuidar do mundo”: nesse dia o cartão vem em destaque. O Organizar continua inteiro no Menu.',
    ],
  },
  {
    id: '2026-12-30a',
    when: '18 de dezembro',
    title: 'Recomeços e o ano em dezembro',
    items: [
      'Ao abrir um universo no começo de um mês, ou depois de duas semanas fora, as boas-vindas oferecem uma meta pequena: 100, 300 ou 500 palavras por dia. “Agora não” deixa tudo como estava.',
      'Em dezembro, uma vez por ano e por universo, aparece “O ano de…”: palavras e dias escritos, fichas e ligações novas, quem mais apareceu nas cenas e uma frase sua.',
      'No domingo, “A sua semana” também diz por onde começar: a ficha mais citada que ainda não tem resumo.',
      'Tudo isso fica só no seu aparelho. Fichas secretas e trechos marcados como segredo não entram.',
    ],
  },
  {
    id: '2026-12-29a',
    when: '18 de dezembro',
    title: 'A sua semana',
    items: [
      'No primeiro acesso de cada domingo, as boas-vindas mostram o que nasceu no universo nos últimos 7 dias: palavras escritas, fichas novas e ligações.',
      '“Entendi” tira o cartão até o próximo domingo. Se a semana foi parada, o cartão não aparece, e nada é cobrado.',
      'Tudo é contado no seu aparelho e só aparece para você. Quem desligou as boas-vindas em Ajustes não vê o cartão.',
    ],
  },
  {
    id: '2026-12-28a',
    when: '18 de dezembro',
    title: 'Pergunta do dia',
    items: [
      'Nas boas-vindas, uma pergunta do seu mundo: “Quem é a Bruxa do Oeste? Uma frase basta.” A resposta vira o resumo da ficha.',
      'Ela vem das fichas que ainda não têm resumo, as mais citadas primeiro. “Outra pergunta” troca, “Pular” deixa para outro dia, e a que você respondeu ou pulou não volta por 30 dias.',
      'Um resumo que você já escreveu nunca é trocado, e fichas secretas nunca viram pergunta.',
    ],
  },
  {
    id: '2026-12-27a',
    when: '18 de dezembro',
    title: 'Boas-vindas ao abrir o universo',
    items: [
      'Ao abrir um universo pela primeira vez no dia (ou depois de umas horas fora), aparece uma tela de boas-vindas: o seu bilhete, o fim da cena onde você parou, quem estava nela e “Hoje é dia de…”.',
      'A luz muda com a hora: manhã clara, tarde dourada, noite quente. “Só quero olhar” fecha e volta para onde você estava.',
      'Não gostou? Desligue em Ajustes › Menu e ajuda › “Mostrar as boas-vindas ao abrir um universo”. Nos exemplos e depois de criar um universo novo, ela não aparece.',
    ],
  },
  {
    id: '2026-12-26a',
    when: '18 de dezembro',
    title: 'Fechar o dia',
    items: [
      'No Início (e na busca, Ctrl+K) tem agora “Fechar o dia”: mostra o que você fez hoje, uma frase do dia (você troca por outra, se quiser) e o bilhete para amanhã.',
      'Cada dia fechado põe um livro na estante, na cor do lugar da cena. A estante só cresce: uma pausa não tira nada.',
      'Fica guardado só neste aparelho. Dia sem nada também pode ser fechado: “Por hoje está ótimo.”',
    ],
  },
  {
    id: '2026-12-25a',
    when: '17 de dezembro',
    title: 'Um alto só no celular',
    items: [
      'No celular, o alto da tela virou uma linha só: o botão do universo, com a capa, e os modos. Sobra mais espaço para o texto.',
      'Tocar no botão do universo abre o que antes ocupava duas faixas: trocar de livro, o aviso do exemplo, “Ler como livro” e “Sair”.',
    ],
  },
  {
    id: '2026-12-24z',
    when: '17 de dezembro',
    title: 'Fichas com cara nova',
    items: [
      'As fichas viraram cartões: o retrato, o nome, uma linha sobre ela e, embaixo, o papel na história e em quantas cenas aparece.',
      'Os tipos (Personagens, Lugares…) ficam à vista no alto da lista, com quantas fichas cada um tem. Antes moravam dentro de “Filtros”.',
      'Sem imagem, cada pessoa ganha uma cor só dela, sempre a mesma, para dois personagens lado a lado não ficarem iguais. Ficha em rascunho tem a borda tracejada.',
    ],
  },
  {
    id: '2026-12-24y',
    when: '11 de dezembro',
    title: 'Ler como novela visual',
    items: [
      'No modo leitor, o botão “Novela visual” mostra a cena como nos jogos: o lugar no fundo, o texto numa caixa embaixo, um trecho por toque, e o rosto e o nome de quem fala. “Texto” volta ao livro no mesmo parágrafo.',
      'Sem imagens, o rosto é a inicial do nome numa cor. Quando o Papirus não tem certeza de quem fala, a fala fica sem rosto: um rosto errado é pior que nenhum.',
      'Quer o trecho inteiro de uma vez, sem letra por letra? Em “Como ler”, com a novela aberta.',
      'Na sua prévia, cada fala tem um “Quem fala?” para corrigir o palpite. A correção fica no próprio parágrafo. Se o texto diz “disse a mulherzinha”, o Papirus oferece pôr “a mulherzinha” nos apelidos da ficha.',
      'Prefere que leiam só o texto? Desligue em Ajustes › Universo (“Deixar ler como novela visual”).',
      'No exemplo do Oz, os personagens principais têm o retrato das ilustrações de W. W. Denslow para a primeira edição (1900, domínio público), e a Cidade das Esmeraldas tem a sua paisagem. Quem não tem imagem continua com a inicial numa cor.',
      'Sem as mãos: “Automático” avança no tempo de ler cada trecho, e “Ouvir” lê em voz alta e avança quando a voz acaba. Os dois seguem para a próxima cena; um toque em qualquer lugar para.',
    ],
  },
  {
    id: '2026-12-24x',
    when: '10 de dezembro',
    title: 'Um menu só',
    items: [
      'O menu de antes, com todas as áreas juntas (que voltava ao desligar “Usar modos”), saiu: agora o Papirus tem um menu só, o dos modos: Escrita, Mundo, Mesa e Organizar. Nada sumiu: toda área continua no Menu e na busca.',
      'Quer um menu mais curto? Em Ajustes › Menu e ajuda, esconda as áreas que você não usa. Elas saem do menu, continuam na busca, e nada é apagado.',
    ],
  },
  {
    id: '2026-12-24w',
    when: '10 de dezembro',
    title: 'A busca leva mais longe',
    items: [
      'A busca (a lupa no alto de cada tela, ou Ctrl+K) agora leva direto às abas da Mesa: escreva “tabelas” e caia em Dados e tabelas, ou “sessões” e caia nas Sessões, sem passar por Preparar ou Regras.',
      'Ela também abre as partes dos Ajustes pelo nome ou pelo assunto: “aparência”, “backup”, “calendário”…',
    ],
  },
  {
    id: '2026-12-24v',
    when: '10 de dezembro',
    title: 'Menu com a cara dos modos',
    items: [
      'No celular, o Menu agora tem os mesmos grupos dos modos do alto: Escrita, Mundo, Mesa e Organizar, cada um com as suas partes (Fichas, Ligações, Mapas… Preparar, Personagens, Codex, Regras), e as Ferramentas no fim.',
      'A Linha do tempo mora no Mundo, ao lado de Fichas, Ligações e Mapas. Na História, um botão leva até ela.',
      'Um nome só para cada coisa: “Para arrumar” (no modo Organizar), “História” (onde ainda dizia Trama) e “Versões guardadas” (nos Ajustes, onde dizia Cópias). Na lista de universos, o setor “Escrita” agora se chama “Histórias”.',
    ],
  },
  {
    id: '2026-12-24u',
    when: '10 de dezembro',
    title: 'Por onde começar',
    items: [
      'Quem chega pela primeira vez escolhe o que quer fazer: escrever uma história, criar um mundo, mestrar RPG ou só conhecer. O app abre no lugar certo, e nada fica trancado.',
      'Já usa o Papirus? Dá para escolher também, em Ajustes › Menu e ajuda, em “O que você faz no Papirus”. Muda só onde os universos novos começam; os que você já tem ficam como estão.',
    ],
  },
  {
    id: '2026-12-24t',
    when: '9 de dezembro',
    title: 'Completar mais leve',
    items: [
      'No Completar, o nome e o campo da frase vêm logo no alto, e “O que já se sabe” mostra três linhas, com “Ver tudo”. Tipo, onde fica e “Quem é” ficam em “Mais detalhes”, fechado.',
      'Os botões ficam numa barra fixa embaixo da tela: “Pular” e “Pronta”. “Quase pronta” e “Está bom assim” ficam em “Mais”.',
      'O contador agora diz a etapa (“Só com o nome: 3 de 23”) e, ao lado da barra, onde você está na fila toda. Em “Filtrar” dá para ver só um tipo de ficha ou só as que aparecem nas cenas (deixa os figurantes de fora).',
    ],
  },
  {
    id: '2026-12-24s',
    when: '9 de dezembro',
    title: 'Organizar: por onde começar',
    items: [
      'Ao trazer um mundo, o app agora leva para o “Para arrumar”, com um cartão dizendo o que chegou e um destaque “Por onde começar” (por exemplo, completar as fichas que nasceram só com o nome, começando pela mais citada).',
      'Os avisos ficaram em linhas curtas, com “Revisar” e “Esconder” escritos por extenso. Nada é obrigatório: dá para esconder qualquer aviso e ele volta em “Avisos escondidos”.',
      'No modo Simples, o Organizar aparece sozinho quando um mundo trazido tem muitas fichas só com o nome (5 ou mais). Com poucas, continua escondido; em Ajustes › Universo você muda o nível quando quiser.',
    ],
  },
  {
    id: '2026-12-24r',
    when: '9 de dezembro',
    title: 'Juntar duas fichas que são a mesma',
    items: [
      'Nos “Nomes parecidos” do Organizar, o botão “Juntar…” deixa você escolher qual das duas fichas fica. O que estava ligado à outra (ligações, cenas, datas, fatos, mapa, ficha de jogo) passa para ela, o nome da que sai vira apelido e o que estava escrito não se perde.',
      'Antes de juntar, a janela mostra o que vai passar. Depois, o aviso tem “Desfazer”, e a ficha que saiu fica 30 dias na Lixeira, em Ajustes.',
    ],
  },
  {
    id: '2026-12-24q',
    when: '9 de dezembro',
    title: 'Organizar: nomes sem ficha e nomes parecidos',
    items: [
      'Uma nova parte do Organizar, “Nomes”: mostra os nomes que as suas cenas citam e ainda não têm ficha, dos mais citados para os menos. Em cada um você cria a ficha (com o tipo que o texto sugere), diz que é outro nome de alguém ou ignora. Dá para marcar vários e resolver de uma vez.',
      'Também avisa de fichas com nomes quase iguais (“Waterbloom” e “Waterloom”): pode ser um erro de digitação. “São diferentes” tira o par da lista; nada é juntado sem você.',
      'O “Para arrumar” ganhou os dois avisos, e a Revisão da cena passou a usar a mesma conta de nomes.',
    ],
  },
  {
    id: '2026-12-24p',
    when: '9 de dezembro',
    title: 'Trazer, numa página só, com a lista antes',
    items: [
      'O “Trazer de outro app” virou uma página do modo Organizar. Antes de trazer, você vê a lista das fichas do arquivo por tipo: as novas, as que nascem só com o nome e as que já existem e ganham o que falta.',
      'Cada ficha tem uma caixa: desmarcou, ela não entra (e a tela diz quanto deixa de entrar). “Parece com…” avisa de um nome parecido com outro, como um erro de digitação.',
      'O botão “Trazer de outro app” e o “Mundo em JSON” do cartão do mundo levam para essa página. Em Ajustes ficou um atalho.',
    ],
  },
  {
    id: '2026-12-24o',
    when: '9 de dezembro',
    title: 'Organizar: as partes chatas num lugar só',
    items: [
      'Um quarto modo no alto, “Organizar”, para cuidar do mundo sem se perder. No nível Simples ele fica escondido; no Completo aparece sozinho.',
      '“Para arrumar” mostra o que falta em grupos (fichas que nasceram só com o nome, em rascunho, soltas, fora do mapa, ideias paradas), cada um com o número e um botão “Revisar”.',
      '“Completar” leva as fichas em rascunho uma por vez, das mais citadas para as menos: uma frase, o tipo e onde fica, e “Pronta” ou “Quase pronta”. A fila lembra de onde você parou.',
      'Nada é obrigatório: “Está bom assim” esconde um aviso ou tira uma ficha da fila, sem apagar nada, e o “Desfazer” volta o último passo.',
    ],
  },
  {
    id: '2026-12-24n',
    when: '9 de dezembro',
    title: 'O mundo em JSON não perde mais nada',
    items: [
      'Quando o arquivo cita alguém que não tem ficha (o protagonista que a IA esqueceu, ou uma parte que ainda não veio), o Papirus cria a ficha só com o nome, com o tipo tirado de onde ela aparece. Assim as ligações e os fatos com ela não ficam de fora. Dá para desmarcar, e aí a tela diz quanto fica de fora.',
      'Dá para colar a resposta da IA direto na janela (“Colar o JSON”), mesmo com o texto em volta, sem salvar um arquivo.',
      'Se o JSON acaba no meio (a resposta da IA parou), o aviso diz isso; se tem um erro, diz a linha.',
      'O pedido para a IA ficou mais claro: toda ficha citada precisa existir, as relações vão nas ligações e um mundo grande vem em partes.',
    ],
  },
  {
    id: '2026-12-24m',
    when: '8 de dezembro',
    title: 'O mundo em JSON, mais à mão',
    items: [
      'No Início, o cartão do mundo ganhou o botão “Mundo em JSON”: um toque abre a janela já na parte de baixar o mundo, baixar um modelo para preencher e copiar o pedido para uma IA.',
      'Para trazer um arquivo de volta, é o “Escolher arquivos” da mesma janela.',
    ],
  },
  {
    id: '2026-12-24l',
    when: '8 de dezembro',
    title: 'O mundo em JSON',
    items: [
      'Em “Trazer de outro app” (no cartão do mundo, no Início), um arquivo .json cria tudo de uma vez: fichas, ligações, linha do tempo, o “Quem é”, histórias e cenas (até com o texto), pistas e mistérios, fatos e quem sabe cada um, e o bestiário. Os nomes ligam as coisas (“Mira” é “membro de” “Ordem da Maré”).',
      '“Copiar pedido para uma IA” copia um texto pronto com o formato: cole numa IA, diga o que quer criar (um mundo, o roteiro das cenas, um mistério) e traga o JSON que ela responder.',
      '“Baixar o mundo em JSON” leva o mundo para editar fora ou para outro universo. Trazer de volta não repete nada: o que já existe só ganha o que falta, e o que você escreveu nunca é trocado. Dá para desfazer.',
    ],
  },
  {
    id: '2026-12-24k',
    when: '7 de dezembro',
    title: 'Sincronizar mais leve',
    items: [
      'Cada envio para a nuvem pesa bem menos: o texto da cena não vai mais em dobro, e as versões que a cena guarda sozinha (uma por dia) ficam neste aparelho e no backup. No exemplo de Oz, cada envio caiu de 748 kB para 487 kB; com duas semanas de versões do dia, de 9 MB para menos de meio.',
      'As versões que você guarda com nome continuam indo para a nuvem e chegam no outro aparelho.',
      'Um aparelho ainda com o Papirus antigo pede para atualizar o app antes de abrir um universo gravado assim.',
    ],
  },
  {
    id: '2026-12-24j',
    when: '7 de dezembro',
    title: 'Modelos de RPG com o nome do jeito de rolar',
    items: [
      'Os modelos de sistema agora se chamam pelo jeito de rolar: “d20 com modificador”, “d20 direto”, “Vários d20, fica o maior”, “Porcentagem (d100)” e “Parada de dados (d10)”. Trazem só a estrutura (atributos, perícias, fórmulas), sem texto de livro, e servem para muitos jogos de mesa.',
      'Graus de treino: nos modelos de d20, cada perícia da ficha ganha um seletor (“Treinado”, “Veterano”…) que põe o número do grau. Em Regras, “Graus de treino” cria os seus em qualquer sistema.',
      'Os sistemas que você já criou continuam com o nome e as regras que tinham.',
    ],
  },
  {
    id: '2026-12-24i',
    when: '7 de dezembro',
    title: 'Mural do universo',
    items: [
      'No alto do Mundo, “Mural” junta as referências de todas as fichas num lugar só, ficha por ficha. Toque em “personalidade”, “voz” ou “clima” para ver só o que pegou de cada uma.',
      'Na referência aberta em grande, “Editar” muda o nome, o texto, o endereço e o que ela não é, sem ir ao formulário da ficha.',
      'Um trecho ou outra obra (sem figura) agora também abre em grande: toque no cartão.',
    ],
  },
  {
    id: '2026-12-24h',
    when: '7 de dezembro',
    title: 'Digitar mais leve',
    items: [
      'Em capítulos longos, num celular mais simples, cada letra aparece mais rápido: o resto da tela (contagem, “Salvo”, margem) se arruma sem segurar a tecla.',
      'Acabou a travadinha depois de uma pausa na escrita, quando o Papirus relia o livro inteiro: agora ele relê só a cena que mudou.',
      'Tocar num botão da barra (negrito, separador…) e continuar digitando na hora não perde mais as primeiras letras.',
    ],
  },
  {
    id: '2026-12-24g',
    when: '7 de dezembro',
    title: 'Para quem chega: começar no Simples',
    items: [
      'O primeiro universo de escrita de quem chega começa no Simples: o essencial à vista. Nos Primeiros passos do Início, “Mostrar tudo” traz o resto (e Ajustes › Universo troca quando quiser).',
      'No Simples, a seleção no texto fica sem “Fato” e “Muda ou revela”, e a ficha fica sem “Nova versão”, sem Fatos e sem “o que sabe”. Nada é apagado: “Mostrar tudo nesta ficha” traz de volta.',
      'Quem já usava não vê nada mudar, e as campanhas continuam no Completo.',
    ],
  },
  {
    id: '2026-12-24f',
    when: '5 de dezembro',
    title: 'Fichas no computador',
    items: [
      'No computador, as fichas ocupam a tela: vários retratos por linha, e o resumo do mundo numa coluna ao lado. Abrindo uma ficha, a lista fica estreita, com três retratos por linha.',
      'Um resumo longo numa carta não empurra mais a lista para o lado.',
    ],
  },
  {
    id: '2026-12-24e',
    when: '5 de dezembro',
    title: 'Capa das músicas nas Referências',
    items: [
      'Um link do Spotify, do SoundCloud ou do Vimeo nas Referências agora mostra a capa e o nome da música ou do vídeo, em vez do endereço.',
      'Nada aparece duas vezes: a faixa de referências fica só na aba Visão, e a aba Referências mostra só o mural, com o seu próprio “Nova referência”.',
    ],
  },
  {
    id: '2026-12-24d',
    when: '5 de dezembro',
    title: 'Comunidade para quem chega',
    items: [
      'A Comunidade já mostra os livros abertos para ler e quem escreve aqui, mesmo sem conta: dá para ler e ver os perfis antes de entrar. Com conta, as abas vazias (Atividade, Lendo, Pessoas) mostram o mesmo, em vez de só um aviso.',
      'A aba Perfil mostra você como os outros veem: foto, nome, quem segue e a estante, com “Editar perfil”.',
      'Nomes mais claros: o que era “Novidades” na Comunidade agora é “Atividade” (para não confundir com as novidades do app), e “Seus livros” virou “Seus leitores”: até onde leram os seus livros, só números.',
    ],
  },
  {
    id: '2026-12-24c',
    when: '5 de dezembro',
    title: 'Referências com cara de mural',
    items: [
      'As Referências da ficha viraram um mural em colunas, como num Pinterest: as imagens aparecem inteiras, sem corte, e os trechos ganham cartão próprio.',
      'Cole o endereço de uma imagem ou de um vídeo do YouTube: ele vira figura na faixa e no mural (o vídeo com o botão de tocar). Toque numa figura para ver em grande.',
    ],
  },
  {
    id: '2026-12-24b',
    when: '5 de dezembro',
    title: 'Tudo vai para a nuvem',
    items: [
      'Com a conta, algumas mudanças ficavam só no aparelho mesmo com o aviso “Sincronizado”: o nome e a descrição do universo, os ajustes, as coleções, quase tudo da Mesa, as Ideias e as listas. Agora toda mudança vai para a nuvem e chega aos seus outros aparelhos.',
      'Se algo ainda não chegou ao outro aparelho, abra o universo no aparelho que tem a versão certa e mude qualquer coisa nele: aí tudo o que ficou para trás sobe junto.',
    ],
  },
  {
    id: '2026-12-24a',
    when: '5 de dezembro',
    title: 'Publicar, mais simples',
    items: [
      'A tela de Publicar ficou mais curta, principalmente no celular: a capa pequena fica ao lado do título e o botão principal é “Baixar o livro”, com todos os formatos (PDF, e-book, Word, texto, capa para gráfica e a wiki).',
      'Com mais de um livro, a estante virou uma tira com a capinha e o nome de cada um; o escolhido tem a borda e o ✓.',
      '“Antes de publicar” mostra quatro linhas: o texto, revisar, leitores e diagramar. Cada uma diz o que achou (✓ pronto, ! vale olhar) e, num toque, leva aonde resolver. Para diagramar, toque na linha “Diagramar” ou na capa.',
      '“Importar um texto” agora fica no “⋯” do livro (e à vista quando a estante está vazia).',
    ],
  },
  {
    id: '2026-12-23a',
    when: '4 de dezembro',
    title: 'Entrar com o código do e-mail',
    items: [
      'Ao pedir “Entrar sem senha”, “Esqueci a senha” ou criar uma conta, a janela agora tem o campo “Código do e-mail”. Se o e-mail trouxer um código de 6 números, é só digitar ali: dá para entrar sem abrir o link.',
      'Isso resolve o iPhone: o link do e-mail abre no Safari e a conta não chegava ao app da tela inicial; com o código, você digita no próprio app. O código vale uma vez só e por pouco tempo.',
      'O código só vem no e-mail depois que o dono do projeto troca os modelos de e-mail no Supabase (os textos prontos, em português, estão em supabase/emails.md). Até lá, o link continua funcionando como sempre.',
    ],
  },
  {
    id: '2026-12-22a',
    when: '4 de dezembro',
    title: 'Entrar e criar conta, de cara nova',
    items: [
      'A janela de entrar ficou mais simples e bonita: no celular ela ocupa a tela toda, e “Entrar” e “Crie sua conta” trocam com um toque. Para criar conta basta o e-mail, a senha e, se quiser, o seu nome: o perfil já fica pronto, sem segundo passo.',
      'Esqueceu a senha? O botão fica logo abaixo dela. Não chegou o e-mail de confirmação? Dá para mandar de novo dali mesmo. E a janela diz que os universos deste aparelho vão junto para a conta, sem nada ser apagado.',
      'Na tela inicial, um convite discreto aparece quando você já tem um universo e ainda não tem conta. Tocar no X fecha de vez.',
    ],
  },
  {
    id: '2026-12-21a',
    when: '4 de dezembro',
    title: 'Arrume as cópias “(versão de …)”',
    items: [
      'Quando dois aparelhos mudavam a mesma coisa, antes o app guardava a outra versão ao lado, com “(versão de …)” no nome. Hoje ele junta sozinho o que mudou em campos diferentes, mas as cópias antigas ficaram (e ainda nasce uma quando os dois mudam o mesmo campo de uma ficha). Em Ajustes › Lixeira e histórico, o cartão “Cópias de conflitos” mostra cada uma com o que difere da original.',
      'Dá para apagar a cópia (vai para a Lixeira por 30 dias), guardar o texto dela como versão da cena, ou apagar de uma vez todas as que são iguais às originais. Nada some sem você tocar.',
    ],
  },
  {
    id: '2026-12-20a',
    when: '4 de dezembro',
    title: 'O que mudou, tipo GitHub',
    items: [
      'Em Ajustes › Lixeira e histórico, “O que mudou” mostra quem mudou o quê, de que aparelho (celular, tablet ou computador) e quando. Toque numa mudança para ver as palavras que entraram (sublinhadas) e as que saíram (riscadas), ou, nas fichas, o antes e o depois de cada campo. Dali você pode voltar a como estava.',
      'Quando outro aparelho seu, ou outra pessoa, muda algo enquanto você está no universo, um aviso diz “Do seu celular: 3 itens mudaram” e o botão “Ver o que mudou” abre a lista já na primeira mudança. Também dá para abrir pelo Ctrl K.',
    ],
  },
  {
    id: '2026-12-19a',
    when: '4 de dezembro',
    title: 'Cada parte e cada modo com a sua cor',
    items: [
      'Na barra de baixo (e no menu do lado), Ligações, Mapas e Tempo no Mundo, e Preparar, Personagens, Codex e Regras na Mesa, ganharam cada um a sua cor, como a Escrita já tinha. No tema Vinho e ouro, a barra também passou a ter cores (antes os ícones eram todos claros).',
      'No alto, Escrita, Mundo e Mesa têm cada um a sua cor na letra e no ícone. Em todos os temas, as letras passam do contraste mínimo para ler.',
    ],
  },
  {
    id: '2026-12-18a',
    when: '4 de dezembro',
    title: 'Entrar e sair não mexe mais no seu texto',
    items: [
      'Abrir uma cena e sair, sem escrever nada, não grava mais nada. Antes isso podia fazer dois aparelhos “discordarem” sozinhos e criar itens “(versão de …)” à toa.',
      'Quando dois aparelhos mexem na mesma cena em campos diferentes (um na sinopse, outro nas notas), as duas mudanças entram juntas, sem cópia.',
      'Se os dois mudaram o próprio texto, fica o seu e o do outro lado vira uma versão da cena (em Versões), em vez de uma cena nova ao lado. O aviso diz onde ficou, e diz “outro aparelho” quando é a sua própria conta.',
    ],
  },
  {
    id: '2026-12-17a',
    when: '4 de dezembro',
    title: 'Mudança pequena também fica guardada',
    items: [
      'Se o app fecha logo depois de mudar só o nome do universo ou um ajuste, essa mudança agora também é recuperada na próxima vez que você abrir.',
    ],
  },
  {
    id: '2026-12-16a',
    when: '4 de dezembro',
    title: 'Mapa grande no celular',
    items: [
      'Em Mapas, o botão “Ampliar” abre o mapa em tela cheia, já aproximado. “Lugares” abre uma gaveta com todos os nomes: tocar num deles leva o mapa até o lugar. “Reduzir” volta ao mapa inteiro.',
    ],
  },
  {
    id: '2026-12-15a',
    when: '4 de dezembro',
    title: 'Menos formulário no alto, no celular',
    items: [
      'Em Pistas e mistérios e na Linha do tempo, a lista vem primeiro: “Nova trama” e “Novo evento” viram um botão, que abre o campo na hora de criar. Sem nada ainda, o campo já aparece.',
      'O Menu ficou mais curto: o que já está na barra de baixo aparece sem a frase de explicação.',
    ],
  },
  {
    id: '2026-12-14a',
    when: '3 de dezembro',
    title: 'Mais seguro ao fechar',
    items: [
      'Fechar ou recarregar o app bem na hora em que ele está salvando não perde mais a última mudança: ela fica guardada à parte e volta quando você abre de novo.',
      'Oficina: conferimos as curiosidades e os livros dos guias novos (um título e uma data foram corrigidos).',
    ],
  },
  {
    id: '2026-12-13a',
    when: '3 de dezembro',
    title: 'Oficina: arquétipos, enredo e motivação',
    items: [
      'A Oficina ganhou uma prateleira de Arquétipos: “Herói e quem o guia” (herói, mentor, guardião do limiar, arauto e aliado) e “Quem complica” (sombra, trapaceiro, camaleão…). Cada lição tem um exemplo de “O Mágico de Oz” ou “O Alienista”, uma pergunta para a ficha e um exercício que vira cena.',
      'Dois guias de técnica novos: “Formatos de enredo” (três atos, jornada em doze passos, kishōtenketsu e sete pontos) e “Motivação e falha” (o que a personagem quer, do que precisa e em que mentira acredita).',
      'Cada guia novo também vira uma trilha, com revisão, imitação de um trecho de Machado de Assis e desafio. Para quem mestra, a prateleira dos mestres continua em primeiro.',
    ],
  },
  {
    id: '2026-12-12a',
    when: '3 de dezembro',
    title: 'Campanha mais simples, e Seus universos à vista',
    items: [
      'Numa campanha, os modos agora são só Mundo e Mesa: a Escrita sai do alto, já que a campanha não tem Escrever nem Publicar. A História (com a Linha do tempo dentro) passa para o Mundo. Mostrar o Escrever em Ajustes › Menu e ajuda traz a Escrita de volta.',
      'No celular, o botão da estante, no canto do alto, leva direto a “Seus universos” (a tela inicial). Antes era preciso abrir o Menu e rolar.',
      'Na barra da Mesa, “Personagens” agora aparece inteiro.',
    ],
  },
  {
    id: '2026-12-11a',
    when: '3 de dezembro',
    title: 'Faxina: menos coisa na tela',
    items: [
      'Fichas: a lista vem primeiro. A grade “O que vamos criar hoje?” agora mora no “+” (no computador, no botão de grade ao lado de “Nova ficha…”), junto com árvore, tabela, mapa, linha do tempo e várias fichas de uma vez.',
      'A régua da história (até qual cena, e “Ver como o leitor”) fica atrás de um olho no alto da ficha e do mural das Ligações. Aberta uma vez, fica aberta; ligada, o olho fica marcado.',
      'Pistas e mistérios no celular: uma lista só, do estado escolhido no alto (aberta, parcial, resolvida, abandonada), em vez de colunas que rolavam de lado.',
      'A Máquina do tempo perdeu o parágrafo de explicação: ele mora no (?) da Linha do tempo.',
    ],
  },
  {
    id: '2026-12-10a',
    when: '3 de dezembro',
    title: 'Cara de livro',
    items: [
      'O Início virou uma folha de rosto: o nome do universo no centro, com um florão embaixo.',
      '“Onde você parou” ganhou uma fita marcadora, como a de um livro.',
      'As fichas viraram retratos emoldurados, em arco, três por linha no celular. O “+” das fichas virou um lacre de cera, e os botões principais ganharam uma moldura fina.',
      'Nada mudou de lugar: é só a aparência.',
    ],
  },
  {
    id: '2026-12-09a',
    when: '3 de dezembro',
    title: 'Modos: Escrita, Mundo e Mesa',
    items: [
      'O menu agora tem três modos. Cada um mostra só as partes dele: Escrita (Início, Escrever, História e Publicar), Mundo (Fichas, Ligações, Mapas e Linha do tempo) e Mesa (Preparar, Personagens, Codex e Regras). Um toque troca de modo.',
      'No celular, os modos ficam numa linha no alto da tela, e a barra de baixo mostra as partes do modo aberto. As caixas grandes de Fichas, Ligações e Mapas saíram do alto da tela, e a História ganhou abas finas.',
      'O modo segue a tela: tocou num nome no texto e a ficha abriu, o app passa para o Mundo, e o “voltar” traz de volta. O app lembra o último modo de cada universo.',
    ],
  },
  {
    id: '2026-12-08a',
    when: '3 de dezembro',
    title: 'Cara nova: Vinho e ouro',
    items: [
      'As cores do Papirus agora são vinho e amarelo. No claro, o papel é creme e as barras (o menu, a barra de baixo e a faixa do livro) são vinho, com a tela aberta em amarelo. No escuro, o app inteiro fica vinho.',
      'Os tipos de ficha trocaram o arco-íris por tons de tinta antiga (âmbar, petróleo, lavanda, terracota…), que combinam com o vinho.',
      'Em Ajustes › Aparência ficaram três temas: Vinho e ouro, Floresta (a cara verde de antes, do jeito que era) e Noite (azul-tinta e ouro). Quem tinha escolhido uma das cores antigas passou para o tema mais parecido.',
    ],
  },
  {
    id: '2026-12-07a',
    when: '2 de dezembro',
    title: 'A verdade da ficha, e a aba Trajetória',
    items: [
      'Ao editar uma ficha, abaixo da descrição, o campo “A verdade” guarda o que só você sabe. Você escolhe a cena em que o leitor descobre e, se quiser, escreve o que se conta até lá.',
      'Até a cena, a verdade fica escondida na wiki com limite, no modo leitor e no link de leitura; depois dela, aparece (e o que se contava some). Por baixo é o mesmo “Esconder do leitor até…” de antes, então o que você já marcou continua valendo.',
      'A aba “Diário” da ficha agora se chama “Trajetória”: ela só junta as versões, a linha do tempo e “Aparece em”.',
    ],
  },
  {
    id: '2026-12-06a',
    when: '28 de novembro',
    title: 'Telas mais limpas, retratos por tipo e quadros mais bonitos',
    items: [
      'O topo ficou mais baixo: a faixa do livro atual é de uma linha só e some onde o livro não muda nada (Mesa, Oficina, Guia, Ideias e Ajustes).',
      'Em Escrever, a lista de cenas voltou a ficar alinhada dentro da coluna (estava em zigue-zague e cortada), e os ícones da barra do editor têm nome ao passar o mouse.',
      'Na ficha, sem versões vem só um botão pequeno “+ Nova versão”. Sem imagem, o retrato é o desenho do tipo (pessoa, lugar, reino, facção…) na cor dele, com a inicial pequena, e não mais uma letra gigante.',
      'No Início, o “onde você parou” vem primeiro e a escolha de livro fica embaixo, com capas menores.',
      'Em Ligações, a Árvore agora é desenhada deitada, com curvas, e a Diplomacia fica em arcos de cor e traço; “em paz com” conta como paz, não como tensão. O exemplo de Oz ganhou ligações entre países e povos para mostrar isso.',
      'Em Mapas, os tipos de lugar e as camadas ficam num botão “Camadas”, e “Apagar mapa” num menu ⋯.',
      'Na Mesa, a iniciativa do sistema aparece em palavras (“1d20 + modificador de Destreza”), sem as chaves da fórmula.',
    ],
  },
  {
    id: '2026-12-05c',
    when: '28 de novembro',
    title: 'Ler como livro, por coleção',
    items: [
      'Com uma coleção escolhida no alto, “Ler como livro” lê só os livros dela: começa no primeiro, termina no último e o leitor só conhece o que está neles (nada dos outros livros do universo).',
      'Com um livro só, continua como antes: quem lê o terceiro já leu os dois primeiros.',
    ],
  },
  {
    id: '2026-12-05b',
    when: '28 de novembro',
    title: 'O nível do mundo',
    items: [
      'No Início, o cartão do mundo ganhou um desenho que cresce com ele: de Semente a Lenda (vilarejo, cidade, reino, império, continente). Conta o que você constrói: fichas com resumo, ligações, datas, lugares no mapa, cenas escritas e sessões de jogo encerradas.',
      '“Como o mundo cresce” mostra a conta. Não tem cobrança, e nada se perde se o número baixar.',
    ],
  },
  {
    id: '2026-12-05a',
    when: '28 de novembro',
    title: 'Criar e ver o mundo ficou mais à mão',
    items: [
      'Em Mundo › Fichas, a grade “O que vamos criar hoje?” cria personagem, facção, reino, item, lugar, espécie, árvore, tabela, mapa ou linha do tempo num toque. No celular ela começa fechada.',
      'Árvores: qualquer ficha pode virar uma árvore (tipos de uma espécie, ordens de uma facção, cidades de um reino). O + cria um galho, Mover troca de lugar e Tirar solta. Aparece na leitura da ficha, e em Ligações › Árvores.',
      'Ligações ganhou uma faixa: Mural, Família (a árvore de parentesco, que estava escondida no grafo), Árvores e Diplomacia (facções e reinos com cor e traço para aliança, guerra e paz tensa, com um controle de ano).',
      'Tabelas de sorteio: uma linha pode chamar outra tabela pelo nome, como {Taverna}, e as fichas citadas entram em “Virar pista”. A Mesa rola do mesmo jeito.',
    ],
  },
  {
    id: '2026-12-04a',
    when: '27 de novembro',
    title: 'Wiki só de uma coleção',
    items: [
      'Na página Wiki, Personalizar › O que entra › “Só os livros de uma coleção” faz a wiki (site, .md, .json e o link) trazer só o que é daqueles livros: quem aparece neles e o que é do mundo todo, como lugares e povos sem livro. Quem aparece nos dois lados (crossover) entra nos dois.',
      'O título da wiki passa a ser “Mundo: Coleção”, a menos que você escreva o seu.',
    ],
  },
  {
    id: '2026-12-03b',
    when: '27 de novembro',
    title: 'Poderes na wiki',
    items: [
      'A wiki do mundo (site, .md e .json, e também a do link) agora traz os poderes: a ficha do sistema mostra a árvore nível por nível, com o que cada poder faz, o custo e o que pede antes.',
      'Em cada personagem aparece o que ele tem, de nascença ou aprendido. Sem spoiler: na wiki até uma cena, só entra o que ele já tinha até ali. Ficha escondida da wiki esconde os poderes dela.',
    ],
  },
  {
    id: '2026-12-03a',
    when: '27 de novembro',
    title: 'Coleções em Publicar',
    items: [
      'Em Publicar › Novo livro, “Com os livros de uma coleção” cria o volume já com as histórias dela (as das coleções de dentro também) e o nome da coleção como título: “Tales of Malkai” vira um volume em um passo.',
      'Escolhendo uma coleção no alto, Publicar abre o volume que tem exatamente esses livros.',
    ],
  },
  {
    id: '2026-12-02b',
    when: '27 de novembro',
    title: 'Mesa mais clara e leitor mais limpo',
    items: [
      'Na Mesa, a aba “Grupo” passou a se chamar “Personagens” (é onde ficam as fichas de jogo), e a lista de grupos virou “Grupos de jogo”.',
      'No leitor, o sublinhado dos nomes ficou mais discreto; ao passar ou focar, ele aparece. Quem abriu o livro pela apresentação (“Ou só ler o livro”) volta para lá ao fechar.',
    ],
  },
  {
    id: '2026-12-02a',
    when: '27 de novembro',
    title: 'Ajustes pedidos por quem usa',
    items: [
      'Trouxe um mundo de outro app e as notas já diziam “irmão de [[Mira]]”? O app leva direto para Ligações, e o Início avisa quantas ligações escritas esperam um toque.',
      'No leitor do celular, o nome da cena tem uma linha inteira e as abas do Caderno não cortam mais.',
      'O “Salvo” do celular fica pequeno no canto, sem tampar o texto. O título vazio da cena (“Título (opcional)”) ficou mais discreto.',
      'No computador, as capas dos livros do Início ficam em fileira.',
      'No modo sessão, o Codex fica logo abaixo dos personagens. A campanha nova não vem com sistema marcado: sem escolher, começa no Narrativo.',
    ],
  },
  {
    id: '2026-12-01a',
    when: '27 de novembro',
    title: 'Coleções de livros',
    items: [
      'Em “Trocar livro” (a faixa do alto), “Agrupar em coleções” junta os livros do universo em coleções, uma dentro da outra: o “Tales of Malkai” dentro do “Tales of Papilio”, por exemplo. Cada livro fica em uma coleção só.',
      'Escolher “Todos de …” mostra, em todas as telas, só os livros daquela coleção (com os das coleções de dentro). As fichas continuam sendo do universo todo, então os crossovers funcionam.',
    ],
  },
  {
    id: '2026-11-30e',
    when: '26 de novembro',
    title: 'Abas perto do polegar e o Codex na sessão',
    items: [
      'No celular, Ajustes › Aparência tem uma opção nova: as partes de cada área (Fichas, Ligações, Mapas…) ficam embaixo, logo acima da barra, perto do polegar.',
      'No modo sessão, o painel do Grupo tem “Codex: mostrar aos jogadores”: revele um mapa, um marcador, um evento ou uma ligação sem sair da mesa, e veja o que já foi mostrado hoje.',
    ],
  },
  {
    id: '2026-11-30d',
    when: '26 de novembro',
    title: 'Atalhos de teclado',
    items: [
      'No computador, aperte “?” para ver todos os atalhos (eles também estão no fim do Guia e na busca, Ctrl+K).',
      'Alt+1 a 9 vai direto para as áreas do menu; [ e ] passam para a parte anterior e a próxima (Fichas, Ligações, Mapas…).',
      'Na lista de fichas, J e K descem e sobem; E alterna entre ler e editar a ficha aberta. As teclas de uma letra nunca atrapalham quem está escrevendo.',
    ],
  },
  {
    id: '2026-11-30c',
    when: '26 de novembro',
    title: 'Letra que se lê e nada só por cor',
    items: [
      'Ajustes › Aparência › “Tamanho da letra do app”: Normal, Grande ou Maior, para menus, listas e fichas (o texto da cena continua no “Aa”).',
      'As letras pequenas cresceram: dicas, resumo e tipo das fichas na lista, rótulos e o selo de papel nas cartas.',
      'Na faixa da Estrutura, como a cena termina também se vê pela textura (pior listrado, igual pontilhado), além da cor. No leitor do celular, Ouvir, Como ler e Caderno aparecem com o nome.',
    ],
  },
  {
    id: '2026-11-30b',
    when: '26 de novembro',
    title: 'Cada coisa num lugar',
    items: [
      'Na primeira tela, o setor das campanhas se chama “Campanhas”; dentro de cada campanha, a Mesa é onde se joga.',
      'No computador, a barra lateral também diz “História” (antes ainda dizia “Trama”).',
      'Quem traz um mundo de outro app vê todas as partes do Mundo e da História desde já. E em Publicar, cada botão (Diagramar, Ler, Folhear) diz o que abre.',
    ],
  },
  {
    id: '2026-11-30a',
    when: '26 de novembro',
    title: 'A Nova cara é a de todos',
    items: [
      'O que era “Nova cara (teste)” agora vale para todo mundo: a barra de baixo com os lugares grandes (Escrever, Mundo, História, Mesa ou Publicar, Menu), a História com as pistas, quem sabe o quê e a linha do tempo, e o clima de cada mundo no app inteiro.',
      'O clima de cada mundo continua em Ajustes › Universo: o Caderno é o de sempre.',
    ],
  },
  {
    id: '2026-11-29d',
    when: '26 de novembro',
    title: 'Mesa: preparar e jogar com menos fita adesiva',
    items: [
      'Na sessão, “Nesta sessão” junta os NPCs, lugares e pistas que devem aparecer, à mão (e o Painel mostra quem está na próxima).',
      'Dado de verdade, resultado num toque: escolha quem rolou e toque em Acertou, Errou, Crítico, Passou… vai para o registro com a hora.',
      'O sistema se escolhe antes de criar a campanha; a preparação da sessão 1 nasce em branco (a pergunta virou dica); o nome do sistema em Regras aparece inteiro; e, no celular, o “×” de cada revelação do Codex fica na linha do nome.',
    ],
  },
  {
    id: '2026-11-29c',
    when: '26 de novembro',
    title: 'Para quem traz um mundo pronto',
    items: [
      'Anos escritos nas fichas (“a tempestade de 340”) viram propostas de evento na Linha do tempo, ligadas à ficha. Você troca o título e escolhe quais entram.',
      'Lista de fichas: os filtros não ficam mais cortados no computador, e “Guardar esta vista” transforma os filtros de agora num atalho.',
      'Ajustes › Importar e wiki: “Levar para o Obsidian” baixa um .zip com uma pasta por tipo e uma nota por ficha, com as [[ligações]].',
    ],
  },
  {
    id: '2026-11-29b',
    when: '26 de novembro',
    title: 'Seu livro, guardado e com histórico à mão',
    items: [
      'Quando o livro passa de mil palavras e ainda só existe neste aparelho (sem conta), o Início avisa com todas as letras e oferece guardar na sua conta ou baixar uma cópia. “Agora não” some por duas semanas.',
      'No rodapé da escrita, o histórico da cena fica à mão: o número de versões guardadas, num toque.',
    ],
  },
  {
    id: '2026-11-29a',
    when: '26 de novembro',
    title: 'Para quem escreve, mestra e constrói mundos',
    items: [
      'Mesa: todo NPC criado no Grupo já ganha a ficha no Mundo, então dá para revelá-lo no Codex sem criar nada à mão. Fichas de jogo antigas ganharam “Criar a ficha no mundo”.',
      'Ligações: o Papirus lê as fichas e propõe as ligações que já estão escritas (“Irmão de Mira”, “serve à Casa Vaelor”). Você aceita uma por uma, ou todas.',
      'Primeira tela: “Já tenho um mundo em outro app” cria o universo e abre o importador (Obsidian, Kanka, World Anvil). Na apresentação, “Ou só ler o livro” abre o exemplo direto no leitor.',
      'Escrever: o “Salvo” do celular desceu e não cobre mais as abas; um nome que abre duas frases já aparece em “nomes novos”; e o primeiro livro nasce com o nome do universo.',
    ],
  },
  {
    id: '2026-11-28e',
    when: '26 de novembro',
    title: 'Lista de Lugares do mapa, no celular',
    items: [
      'Com muitos marcadores no mapa, a lista de “Lugares” embaixo dele agora tem altura própria e rola por dentro, em vez de empurrar a tela.',
    ],
  },
  {
    id: '2026-11-28d',
    when: '26 de novembro',
    title: 'Barra lateral mais calma e uma cor para cada área',
    items: [
      'No computador, “Ideias”, “Perguntar ao mundo”, “Oficina” e “Guia” ficam num grupo chamado “Ferramentas”, que se recolhe (e o app lembra). A Oficina deixou de ser um cartão colorido: é um item como os outros.',
      'Cada área tem a sua cor num filete fino no alto da tela (Mundo verde, Trama roxa, Publicar laranja…), para você saber onde está sem ler.',
    ],
  },
  {
    id: '2026-11-28c',
    when: '26 de novembro',
    title: 'Pequenos movimentos com sentido',
    items: [
      'A ficha troca o nome, o retrato e o resumo com um fade curto quando eles mudam ao longo da história (e ao trocar de versão).',
      'A lista de fichas entra em cascata; no mapa, os marcadores caem no lugar e as rotas aparecem; o anel da meta no Início enche e o número sobe; o “Salvo” tem um pontinho que pulsa enquanto grava e faz um “pop” ao terminar.',
    ],
  },
  {
    id: '2026-11-28b',
    when: '26 de novembro',
    title: 'O app responde mais suave ao toque',
    items: [
      'O fundo da aba aberta desliza de uma parte para a outra (Fichas, Ligações, Mapas; Estrutura, Página, Revisão; e a barra de baixo do celular), em vez de pular.',
      'Botões, abas e escolhas trocam de cor com uma transição curta, e afundam um pouquinho enquanto o dedo está neles. Trocar o tema ganhou um fade. “Carregando…” virou barras que brilham de leve.',
      'Quem pede menos movimento no aparelho não vê nada disso.',
    ],
  },
  {
    id: '2026-11-28a',
    when: '26 de novembro',
    title: 'Telas do celular menos apertadas',
    items: [
      'Mapas: as ferramentas ocupam menos linhas, os nomes dos marcadores saem de cima do mapa inteiro e ficam numa lista de “Lugares” logo abaixo (toque para abrir), e os rótulos de região e de rota ficam menores.',
      'Trama: os quatro estados cabem na barra de pular. A barra de baixo diz “Ajustes”, e o aviso “Salvo” não cobre mais o botão da faixa do exemplo.',
      'Primeira tela: “Ou abrir o exemplo pronto” aparece logo abaixo de “Criar universo”.',
    ],
  },
  {
    id: '2026-11-27i',
    when: '26 de novembro',
    title: 'Botões com nome e um (?) em cada janela',
    items: [
      'Na ficha, “Editar” e “E se sumir?” aparecem com o nome também no celular, o lápis de cada bloco diz “Editar”, e “Arrumar a página” foi para o “Mais da ficha”. Os ícones que ficaram sozinhos estão maiores para o dedo.',
      'As janelas que não tinham ajuda ganharam um (?) com uma frase sobre para que servem.',
    ],
  },
  {
    id: '2026-11-27h',
    when: '26 de novembro',
    title: 'Ligações mais legíveis no celular',
    items: [
      'No mapa de Ligações, menos linhas passam por cima dos nomes: o nome procura mais lugares em volta da bolinha, e a bolinha pode se afastar um pouco mais para sair do caminho.',
      'Tocar numa bolinha logo depois de arrastar o mapa agora seleciona na hora.',
    ],
  },
  {
    id: '2026-11-27g',
    when: '26 de novembro',
    title: 'Tocar logo depois de arrastar',
    items: [
      'No celular, tocar num marcador do mapa ou numa pessoa da Árvore da família logo depois de arrastar o desenho às vezes não abria nada. Agora abre na hora.',
    ],
  },
  {
    id: '2026-11-27f',
    when: '25 de novembro',
    title: 'Editar a ficha por partes',
    items: [
      'Em Editar, a ficha agora vem em abas: Básico, Ligações, Mundo, Tempo e Referências, em vez de uma página enorme. “Tudo” mostra o formulário inteiro, como antes, e o app lembra a última aba.',
      'A barra de Versões também aparece em Editar: dá para criar uma versão nova sem voltar para a leitura.',
    ],
  },
  {
    id: '2026-11-27e',
    when: '25 de novembro',
    title: 'O exemplo de Oz mostra as oficinas do mundo',
    items: [
      'Os povos de Oz agora são culturas: os Munchkins têm costumes, a Festa da libertação e uma língua; os Winkies, o seu feriado.',
      'Uma crença (“O respeito às Bruxas”) com as quatro Bruxas no panteão, tensões entre a Bruxa do Oeste, o Mágico e Glinda, e comércio de joias entre Winkies e a Cidade.',
      'No mapa, as rotas da viagem com os dias a pé; na Linha do tempo, o que causou o quê.',
    ],
  },
  {
    id: '2026-11-27d',
    when: '25 de novembro',
    title: 'Nova cara: a ajuda com os mesmos nomes da tela',
    items: [
      'Com a Nova cara ligada, os passeios (?), o Guia e esta lista falam “História” (e não Trama), põem a Linha do tempo dentro da História e chamam o “Mais” do celular de “Menu”, como a barra de baixo.',
    ],
  },
  {
    id: '2026-11-27c',
    when: '25 de novembro',
    title: 'A Comunidade não começa vazia',
    items: [
      'Na primeira visita, em vez de só “procure o @ de alguém”, aparecem os livros que estão abertos para todo mundo ler, com um toque para abrir, e o atalho para os desafios da semana.',
    ],
  },
  {
    id: '2026-11-27b',
    when: '25 de novembro',
    title: '“Perguntar ao mundo” explica antes de pedir a chave',
    items: [
      'A tela agora começa dizendo o que a ferramenta faz, com perguntas de exemplo usando os nomes do seu mundo. A chave da Anthropic só aparece quando você toca em “Ligar com uma chave”.',
    ],
  },
  {
    id: '2026-11-27a',
    when: '25 de novembro',
    title: 'Nomes mais simples',
    items: [
      '“Snapshots” agora se chama “Cópias guardadas”, e “Restaurar” virou “Voltar para esta”.',
      '“Pedir para manter” virou “Pedir para não apagar”, e a ficha “Quase” agora diz “Quase pronta”.',
    ],
  },
  {
    id: '2026-11-26d',
    when: '25 de novembro',
    title: 'A busca entende erro de digitação',
    items: [
      'Buscou “doroti”? A busca pergunta “Você quis dizer Dorothy?” antes de oferecer criar uma ficha nova.',
      'Para uma ação (“nova cena”, “tema escuro”) ou um nome que já existe, ela não oferece mais “Criar ficha”.',
    ],
  },
  {
    id: '2026-11-26c',
    when: '25 de novembro',
    title: 'Imagem que não abre agora avisa',
    items: [
      'Escolher um arquivo de imagem estragado (no retrato ou no mapa) não falha mais calado: aparece “Não consegui abrir esta imagem. Tente outro arquivo (JPG, PNG ou WebP).”',
    ],
  },
  {
    id: '2026-11-26b',
    when: '25 de novembro',
    title: 'Aviso de nome repetido',
    items: [
      'Ao criar uma ficha com um nome (ou apelido) que já existe, aparece “Já existe Kael (personagem). Abrir essa?”. Dá para criar mesmo assim, se for de propósito.',
    ],
  },
  {
    id: '2026-11-26a',
    when: '25 de novembro',
    title: 'Universo apagado tem volta',
    items: [
      'Apagar um universo agora manda para “Apagados recentemente”, no fim de Seus universos, onde ele fica por 30 dias.',
      '“Recuperar” traz tudo de volta, como estava. “Apagar de vez” some com ele na hora.',
    ],
  },
  {
    id: '2026-11-25e',
    when: '25 de novembro',
    title: 'Mais coisas com “Desfazer”',
    items: [
      'Tirar uma ligação, algo do que a ficha sabe, uma tensão, um deus do panteão ou um fiel agora mostra “Desfazer”, como já acontecia ao apagar ficha, cena, evento e trama.',
      'Fechar a janela de nova versão com algo escrito pergunta antes: “Descartar o que você escreveu?”.',
    ],
  },
  {
    id: '2026-11-25d',
    when: '25 de novembro',
    title: 'Aviso para quem escreve no Safari do iPhone',
    items: [
      'No iPhone e no iPad, o Safari apaga o que um site guardou se ele passar 7 dias sem ser aberto. Quem escreve só no aparelho, sem conta e sem instalar, agora vê um aviso no Início com as duas saídas: instalar na Tela de Início ou entrar com uma conta.',
    ],
  },
  {
    id: '2026-11-25c',
    when: '25 de novembro',
    title: '“Salvo” também no celular',
    items: [
      'No celular, um selo pequeno no alto diz “Salvo” por um instante depois de cada gravação (e “Salvando…” se demorar).',
      'Se o aparelho ficar sem espaço, ele avisa “Sem espaço neste aparelho”, com “Liberar espaço”, e tenta salvar de novo sozinho.',
      'Com conta e sem internet: “Sem internet · salvo neste aparelho”.',
    ],
  },
  {
    id: '2026-11-25b',
    when: '25 de novembro',
    title: 'Segredos mais seguros',
    items: [
      'Na cena, selecione um trecho e toque em “Segredo”: o Papirus põe [segredo] e [/segredo] juntos, e o cursor continua fora.',
      'Um [segredo] esquecido sem fechar não vaza mais: esconde até o fim do parágrafo, e a cena avisa. Uma marca escrita errada (“[segrdo]”) também avisa.',
      'O livro que você baixa (EPUB, Word, PDF, Markdown) não leva os trechos [segredo] das cenas.',
    ],
  },
  {
    id: '2026-11-25a',
    when: '25 de novembro',
    title: 'Duas abas não apagam mais o texto uma da outra',
    items: [
      'Abriu o mesmo universo em outra aba (ou no app instalado e no navegador)? A mais nova fica com ele; a outra salva o que tinha e fica só para ler, com o aviso “Este universo está aberto em outra aba”.',
      '“Continuar aqui” traz o universo de volta, já com o que foi escrito na outra aba.',
    ],
  },
  {
    id: '2026-11-24a',
    when: '24 de novembro',
    title: 'Versões do personagem na própria ficha',
    items: [
      'No alto da ficha, a barra “Versões”: o começo, cada versão do personagem e “+ Nova versão”.',
      'A versão nova já vem com a ficha de antes preenchida: troque só o que muda (nome, retrato, resumo, cada campo) e diga desde qual cena, ou deixe planejada.',
      'Tocar numa versão mostra a ficha inteira como ela é ali; “Editar esta versão” e “Voltar para agora” ficam no aviso.',
    ],
  },
  {
    id: '2026-11-21c',
    when: '21 de novembro',
    title: 'A ficha nasce em cartas',
    items: [
      'Ao criar e abrir uma ficha, ela nasce em cartas na cor do tipo: o rosto (retrato, uma linha e as referências), as faíscas e o lugar no mundo.',
      'Faíscas: uma pergunta por carta. Sem ideia? “Sortear do meu mundo” inventa uma resposta com os lugares, grupos e pessoas que já existem.',
      'Lugar no mundo: toque numa ficha e escolha como se ligam (“nasceu em”, “rival de”…). No fim, a carta vira a ficha pronta.',
      'Prefere o jeito rápido? “Pular” em qualquer carta, ou desligue em Ajustes › Escrita.',
    ],
  },
  {
    id: '2026-11-21b',
    when: '21 de novembro',
    title: 'Referências à vista',
    items: [
      'As referências saíram do fim da ficha: agora ficam numa faixa logo abaixo do nome, em Ler e em Editar.',
      'No +, cole um link, uma frase, o nome de um personagem de outra obra ou uma imagem (colada ou solta): o Papirus entende o que é.',
      'Tocar numa referência abre em grande, para marcar o que você pegou dela. Continuam só suas: nunca vão para a wiki nem para o leitor.',
    ],
  },
  {
    id: '2026-11-21a',
    when: '21 de novembro',
    title: 'Fases planejadas',
    items: [
      'Uma fase do personagem pode existir antes da cena: “Fase planejada”, com um “quando” em texto livre (“Livro 2”, “depois da guerra”).',
      'Ela aparece em “Ao longo da história”, com como a ficha ficaria, e só você vê: não vai para o leitor, a wiki nem o link de leitura.',
      'Quando a cena existir, escolha-a na fase e ela passa a valer dali em diante.',
    ],
  },
  {
    id: '2026-11-20c',
    when: '20 de novembro',
    title: 'As oficinas do mundo na wiki',
    items: [
      'A wiki agora mostra as festas de cada cultura e as palavras do dicionário da língua.',
      'Na linha do tempo da wiki, cada evento diz por causa de quê aconteceu.',
      'Os mapas da wiki mostram as rotas, com os dias de viagem.',
    ],
  },
  {
    id: '2026-11-20b',
    when: '20 de novembro',
    title: 'Poder e tensões',
    items: [
      'Num lugar, reino ou grupo, “Poder e tensões”: quem manda, com “E se cair?” (quem sente o golpe e quem pode herdar).',
      'O que produz e o que precisa: o Papirus sugere comércio entre quem produz e quem precisa, e cria a ligação com um toque.',
      'Tensões num medidor (calmo, tenso, em guerra), que aparecem no mapa como linhas amarelas ou vermelhas (camada “Tensões”).',
      'As oficinas do mundo (cultura, panteão e poder) agora aparecem também na leitura da ficha, para quem escreve.',
    ],
  },
  {
    id: '2026-11-20a',
    when: '20 de novembro',
    title: 'Panteão e crenças',
    items: [
      'Numa religião, “Panteão e crenças”: os deuses viram estrelas num céu, com o domínio de cada um e linhas de quem é filho de quem.',
      '“Nova lenda” cria uma lenda ligada ao deus (ou à fé), pronta para o mito.',
      '“Quem acredita”: povos, grupos e pessoas que seguem a fé, com o que ela promete, proíbe e o ritual.',
      'Tudo vira ligação comum entre fichas: aparece em Ligações, no grafo e na wiki.',
    ],
  },
  {
    id: '2026-11-19g',
    when: '19 de novembro',
    title: 'Linha do tempo em faixas',
    items: [
      'Na Linha do tempo, “Faixas”: uma faixa por personagem, por reino ou grupo, ou por lugar, com as eras no fundo.',
      'Arraste um evento para o lado para mudar o ano (com “Desfazer”).',
      'Causa e consequência: no evento, “Causado por”. Nas faixas, uma seta liga os dois, e um aviso aparece se a consequência ficar antes da causa.',
      'Com a régua da história numa cena, uma linha mostra em que ano a história está.',
    ],
  },
  {
    id: '2026-11-19f',
    when: '19 de novembro',
    title: 'Mapas com rotas e dias de viagem',
    items: [
      'No mapa, “Rota” liga dois lugares: estrada, trilha, rio ou mar, com os dias de viagem a pé, a cavalo ou de barco.',
      'Dê a escala do mapa (dias a pé de ponta a ponta) e as rotas calculam os dias sozinhas; ou escreva os dias.',
      'No “Caminho de” um personagem, aparece quanto leva cada trecho e um aviso quando a história o faz viajar rápido demais.',
      'Camadas: mostre ou esconda fronteiras, povos e línguas, crenças e rotas. Regiões agora também podem ser de um povo ou de uma religião.',
      'Sem mapa? “Gerar” cria um continente (costa, montanhas, rios e florestas) para marcar os lugares por cima.',
    ],
  },
  {
    id: '2026-11-19e',
    when: '19 de novembro',
    title: 'Culturas vivas',
    items: [
      'Numa cultura, a “Oficina da cultura” traz cartas sobre o dia a dia: comida, roupa, cumprimento, tabu, mortos, o que é belo, trabalho e como se vira adulto.',
      'Toque numa carta e escolha uma ideia ou escreva a sua: a resposta vira um campo da ficha.',
      '“Um dia na vida”: um texto curto montado com as respostas (e o “olá” na língua do povo), para pôr na descrição.',
      'Festas de todo ano, com mês e dia do calendário do mundo, aparecem no alto da Linha do tempo.',
    ],
  },
  {
    id: '2026-11-19d',
    when: '19 de novembro',
    title: 'Línguas de verdade',
    items: [
      'Num povo ou cultura, a parte “Língua” começa com cartas de som (áspero, macio, muitas vogais…) que montam as sílabas.',
      'Nomes de pessoa, de lugar (com um fim como “-heim”) e de família (com um começo como “Mac”).',
      'Um dicionário pequeno, com “Gerar” palavra, e uma frase traduzida palavra a palavra.',
      'Lugares sugeridos no estilo de um povo já saem com o fim de lugar dele.',
    ],
  },
  {
    id: '2026-11-19c',
    when: '19 de novembro',
    title: 'Rolar no mundo',
    items: [
      'No Mundo, o botão “Rolar” sorteia boatos, encontros na estrada, nomes de taverna, segredos, o clima do dia e festas.',
      'O sorteio usa o seu mundo: lugares, povos, personagens e grupos que já existem (nunca os secretos), e nomes novos na língua de um povo.',
      'Gostou? “Virar pista” leva para a Trama; “Virar ideia” guarda em Ideias. As tabelas que você cria na Mesa também aparecem.',
    ],
  },
  {
    id: '2026-11-19b',
    when: '19 de novembro',
    title: 'Cada ficha é dos seus livros',
    items: [
      'Escolhendo um livro no alto, só aparecem as fichas daquele livro: as que estão no texto dele e as que você pôs nele.',
      'Ficha criada com um livro escolhido já nasce dele. Ficha sem livro e sem cena fica em “Todos os livros”.',
      'Para dizer de qual livro é: na ficha, “Livros desta ficha”; para várias de uma vez, “Selecionar” → “Livro”.',
      'Consertado: textos do “Quem é” que ficavam um em cima do outro no celular.',
      'Esta janela de novidades: ela aparece depois de cada atualização e fica no Menu.',
    ],
  },
  {
    id: '2026-11-19a',
    when: '19 de novembro',
    title: 'Nova cara (teste)',
    items: [
      'Cada mundo pode ter o seu clima: fantasia, ficção científica, terror ou caderno, em escuro ou claro. Ligue em Ajustes › Universo › “Nova cara (teste)”.',
      'Escolha o livro pelas capas; uma faixa no alto mostra sempre em qual livro você está.',
      'Barra de baixo com lugares fixos: Escrever, Mundo, História, Mesa e Menu. A Linha do tempo foi para a História.',
      'A ficha vira tela de personagem: retrato em moldura, atributos em volta, selos do “Quem é” e abas.',
      'Personagem novo abre num criador: papel e espécie (ou povo) escolhidos em cartas.',
      'Poderes como constelação: as estrelas acendem conforme a história; arraste uma até outra para ligar.',
      'Fichas como cartas com rosto; o Mundo abre no mapa e cada país mostra quem vive lá.',
      'Ligações como mural: uma ficha no centro e só as ligações dela, seguindo a régua da história.',
    ],
  },
  {
    id: '2026-11-18',
    when: '19 de novembro',
    title: 'A ficha acompanha a história',
    items: [
      'Régua “Até onde na história”: veja a ficha como ela está numa cena, e “Ver como o leitor” esconde o que ele ainda não sabe.',
      'Fases: o personagem muda ao longo da história (nome, campos, retrato), com o porquê.',
      'Revelações: o leitor só descobre a espécie, uma ligação ou um trecho numa cena; até lá, vê uma máscara.',
      'A ficha é uma página de blocos editada no lugar; “Aparece em” mostra o nome em destaque.',
      'Referências (o que inspirou a ficha), poderes e magia em árvore, e sugestões tiradas do texto.',
      'Série: vários livros juntos no seletor; “Ouvir o livro” para no fim do livro e lembra onde parou.',
      'Backup completo, com as versões guardadas; histórias inteiras do universo alternativo podem virar canon.',
    ],
  },
]

const KEY = 'papirus:novidades-vistas'

/** A última novidade que esta pessoa já viu (neste aparelho). */
export function lastSeen(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const SINCE_KEY = 'papirus:desde'

/**
 * Desde qual novidade esta pessoa usa o app neste aparelho ("0": de antes de existir esta marca). Serve para as
 * dicas de "mudou de lugar": quem chegou depois da mudança nunca viu o lugar antigo e não precisa da dica.
 */
export function firstSeen(): string {
  try {
    const got = localStorage.getItem(SINCE_KEY)
    if (got) return got
    // Quem já tinha visto novidades usava o app antes desta marca; quem nunca viu nada está chegando agora.
    const value = localStorage.getItem(KEY) === null ? NOVIDADES[0].id : '0'
    localStorage.setItem(SINCE_KEY, value)
    return value
  } catch {
    // Sem armazenamento: trata como quem chegou agora (sem dicas, que não teriam como sumir).
    return NOVIDADES[0].id
  }
}

/** Esta pessoa já usava o app antes da novidade `id`? */
export const knewBefore = (id: string) => firstSeen() < id

export function markSeen() {
  firstSeen()
  try {
    localStorage.setItem(KEY, NOVIDADES[0].id)
  } catch {
    // Sem armazenamento: o aviso volta na próxima vez (sem problema).
  }
}

let warned = false
/** Avisar uma vez só por abertura do app (e já marcar como visto: o aviso não volta a cada abertura). */
export function takeUnseen(): boolean {
  if (warned || !hasUnseen()) return false
  warned = true
  markSeen()
  return true
}

/** Há novidade que ainda não viu? Na primeira vez no app (nunca viu nada), não incomoda: só marca. */
export function hasUnseen(): boolean {
  const seen = lastSeen()
  if (seen === null) {
    markSeen()
    return false
  }
  return seen < NOVIDADES[0].id
}
