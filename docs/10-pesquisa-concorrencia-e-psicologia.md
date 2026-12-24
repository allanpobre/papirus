# Escrever, criar mundos e mestrar: concorrência, psicologia e apps vizinhos

**Uma pesquisa para orientar o Papirus**

Data: 16/12/2026. Estado: pesquisa concluída; nada foi mudado no app por causa dela.
Formato: trabalho de conclusão (introdução, método, referencial, análise, discussão, conclusão e referências).

---

## Resumo

O Papirus é um app em português para escrever histórias, criar mundos e mestrar RPG, que guarda tudo no aparelho e funciona no celular. Este trabalho pergunta três coisas:
- **Q1.** Quem são os concorrentes e onde eles falham?
- **Q2.** O que a psicologia sabe sobre por que as pessoas começam, param e voltam a criar?
- **Q3.** O que apps que não são concorrentes ensinam?

**Método.** Revisão narrativa da literatura, com prioridade para meta-análises, experimentos publicados e livros acadêmicos, mais uma análise documental de concorrentes e do contexto brasileiro. Foram mais de 60 buscas, e cada afirmação traz um nível de prova (A a D).

**Resultados.**
1. Nenhum concorrente junta livro, mundo e mesa, e a maioria é em inglês, cobrada em dólar e dependente de internet.
2. A pesquisa mais sólida mostra que:
   - avançar num trabalho com sentido é o que mais motiva;
   - perder pesa mais de duas vezes que ganhar;
   - menus que mudam sozinhos atrapalham;
   - prêmios esperados podem tirar o gosto de fazer;
   - uma sequência quebrada desanima mais quando a pessoa se culpa e menos quando dá para consertar.
3. No Brasil, 60% dos usuários de internet usam só o celular, e os não leitores passaram a ser maioria (53%). Os escritores jovens estão em sites de fanfic, e os mestres, no Discord.

**Conclusão.** O Papirus já acerta em vários pontos (guardar no aparelho, retomar de onde parou, sequência gentil, IA só a pedido). Os maiores ganhos agora estão em:
- dizer com clareza a promessa de confiança;
- tirar a culpa das sequências;
- mostrar o avanço da história, não só das palavras;
- puxar o mundo para dentro das cenas;
- criar pontes com os lugares onde os brasileiros já estão.

**Palavras-chave:** escrita criativa; worldbuilding; RPG de mesa; motivação; autodeterminação; hábitos; software local; Brasil.

---

## 1. Introdução

### 1.1 Contexto

Quem escreve ficção, cria mundos ou mestra RPG faz um trabalho longo, solitário em boa parte do tempo e sem prazo de fora. É comum largar o projeto no meio. Os apps desse nicho prometem organização, mas muitos crescem em recursos até ficarem difíceis.

O Papirus nasceu para juntar três coisas que costumam viver em apps separados (livro, mundo e mesa), com quatro escolhas de princípio (`docs/01`):
- liberdade do autor;
- escrever primeiro;
- silêncio durante a escrita;
- funcionar sem IA.

### 1.2 Problema

Um app que faz muito corre dois riscos: confundir quem chega e virar distração ("arrumar o mundo" no lugar de escrever). O problema deste trabalho é entender **o que mantém uma pessoa criando** e **onde o Papirus está em relação aos concorrentes e ao público brasileiro**, para escolher os próximos passos com base em evidência.

### 1.3 Objetivos

**Geral:** reunir evidência sobre mercado, comportamento e design para orientar as próximas decisões de produto do Papirus.

**Específicos:**
1. Mapear concorrentes diretos e indiretos: recursos, preços e queixas recorrentes.
2. Revisar a psicologia da motivação, do hábito, do bloqueio e da escolha, aplicada a criar.
3. Descrever o contexto brasileiro: celular, leitura, escrita, RPG e dinheiro.
4. Extrair lições de apps vizinhos.
5. Propor mudanças com base teórica e um jeito de verificá-las.

### 1.4 Perguntas de pesquisa

- **Q1.** Que lacunas os concorrentes deixam?
- **Q2.** Que mecanismos psicológicos explicam começar, parar e voltar a criar?
- **Q3.** Que padrões de apps vizinhos funcionam, e quais fazem mal?
- **Q4.** O que, no Papirus, já está de acordo com a evidência, e o que contraria?

### 1.5 Justificativa

O Papirus não coleta dados de uso: não há nenhuma telemetria no código, o que foi conferido. As decisões vêm do dono, de auditorias e de personas fictícias (`docs/07`). Sem dados próprios, a melhor base disponível é a pesquisa publicada. Ela não substitui ouvir pessoas reais, mas evita repetir erros já documentados.

---

## 2. Método

### 2.1 Tipo de estudo

Uma **revisão narrativa** da literatura, ou seja, não sistemática: sem protocolo registrado nem dois revisores. Ela foi combinada com **análise documental** de concorrentes (páginas de preço, documentação, avaliações) e com **benchmarking** de apps vizinhos.

### 2.2 Fontes e buscas

- Foram mais de 60 buscas na web, em inglês e português, em dezembro de 2026.
- Os temas foram: concorrentes de mundo, livro e mesa; preços; motivação e autodeterminação; progresso; hábitos; sequências; bloqueio de escrita; escolha e menus; mundos imaginários; RPG; fanfic; confiança e IA; dados do Brasil.
- Sempre que possível, se foi atrás do artigo original (DOI, repositório da universidade) e não só do resumo de um blog.

### 2.3 Níveis de prova

Cada afirmação importante traz uma letra:

| Nível | O que é | Exemplo |
|---|---|---|
| **A** | Meta-análise ou vários experimentos publicados com revisão por pares | Deci, Koestner e Ryan (1999); Gollwitzer e Sheeran (2006) |
| **B** | Estudo publicado com revisão, sem réplica conhecida, ou levantamento oficial grande | Lally et al. (2010); TIC Domicílios; Retratos da Leitura |
| **C** | Levantamento de empresa ou associação, tese, enquete, estudo pequeno | Cambridge (2025); dados do Duolingo; enquete do EN World |
| **D** | Blog, fórum, relato pessoal, avaliação de site que vende algo | Queixas no fórum do Scrivener; listas de "melhores apps" |

### 2.4 Critérios

- **Entrou:** o que fala de escrever, criar, jogar, hábito, motivação, interface ou mercado do nicho.
- **Saiu:** números sem fonte rastreável e afirmações que só apareciam em sites de quem vende o produto avaliado. Esses aparecem marcados como D, ou não aparecem.
- **Números que divergem:** aparecem com as duas versões.

### 2.5 Limites do método

- Ninguém foi entrevistado e nenhum app concorrente foi aberto.
- Os estudos de psicologia vêm, quase sempre, de outros contextos (lava-rápido, cafeteria, móveis montáveis, escritórios). A ponte com escrever e mestrar é uma **inferência deste trabalho**, não um achado dos autores.
- Preços mudam e divergem entre fontes.

---

## 3. Referencial teórico

### 3.1 Escrever pesa na cabeça

- **Flower e Hayes (1980/1981)** descrevem a escrita como resolver um problema em três processos que se alternam o tempo todo: planejar, transformar ideias em frases e revisar.
- **Kellogg (1996)** juntou esse modelo à memória de trabalho de Baddeley. Escrever ocupa a mesma "mesa de trabalho" mental que o resto, e qualquer coisa a mais disputa espaço com o texto.
- A literatura confirma essa carga alta da escrita em todas as idades, inclusive em escritores experientes (nível **A/B**).

**Implicação:** cada aviso, número ou botão que aparece enquanto se escreve compete com a frase. Isso dá base ao princípio 3 do Papirus ("Silêncio durante a escrita").

### 3.2 Motivação: autonomia, competência e vínculo

- A **teoria da autodeterminação** (Deci e Ryan) diz que a motivação de dentro, a de fazer porque se gosta, depende de três necessidades:
  - **autonomia:** escolher;
  - **competência:** sentir-se capaz;
  - **vínculo:** fazer parte de algo.
- **Ryan, Rigby e Przybylski (2006)** mostraram, em quatro estudos, que é isso que explica o gosto pelos videogames. Disso saiu a escala PENS. "Nem todo jogo satisfaz igual" (nível **B**).
- **Recompensas podem atrapalhar.** A meta-análise de **Deci, Koestner e Ryan (1999)**, com 128 estudos, achou que prêmios concretos e esperados **reduzem** a vontade espontânea de fazer a tarefa depois:
  - prêmio por participar: d = −0,40;
  - prêmio por terminar: d = −0,36;
  - prêmio por desempenho: d = −0,28.
  - Elogio verbal não teve esse efeito (nível **A**). Houve debate com Cameron e Pierce, mas o resultado se manteve como referência.
- **Gamificação na aprendizagem:** a meta-análise de **Sailer e Homner (2020)** achou efeitos pequenos e positivos (nível **A**, com ressalvas):
  - na aprendizagem: g = 0,49;
  - na motivação: g = 0,36;
  - no comportamento: g = 0,25.
  - Só o efeito na aprendizagem se manteve nos estudos mais rigorosos. Os próprios autores dizem que a amostra era pequena.

**Implicação para o Papirus:** nível de escritor e medalhas não são errados, mas a evidência pede três cuidados:
- o prêmio não pode virar o motivo de escrever;
- deve ser simbólico, não uma "moeda";
- é melhor que venha como surpresa do que como contrato.

Escolher onde começar (os perfis) e nunca ser empurrado pela IA atendem à autonomia.

### 3.3 Progresso: o que mais move, e o que mais dói

- **O princípio do progresso.** Amabile e Kramer (2011) leram cerca de 12.000 registros de diário de 238 profissionais em 7 empresas. O que mais aparecia nos melhores dias era **avançar num trabalho com sentido**, mesmo pouco, e o que mais aparecia nos piores era o **revés** (nível **B**). O revés pesa mais que o avanço:
  - reduz a alegria **mais de duas vezes** o quanto o avanço a aumenta;
  - aumenta a frustração **mais de três vezes** o quanto o avanço a reduz.
- **O gradiente de meta.** Kivetz, Urminsky e Zheng (2006) estudaram o cartão de café "compre 10, ganhe 1" (nível **B**):
  - as pessoas compravam mais rápido conforme chegavam perto do prêmio, cerca de 20% mais rápido do primeiro ao último carimbo;
  - quem recebeu um cartão de 12 carimbos já com 2 de presente terminou em uma mediana de **10 dias**, contra **15** de quem tinha um cartão de 10 vazio.
- **Progresso de presente.** Nunes e Drèze (2006), num lava-rápido, compararam dois cartões que valiam o mesmo: um de 8 carimbos vazio e um de 10 com 2 já dados. Completaram o cartão **34%** com o de presente, contra **19%** com o vazio. O efeito depende de haver um motivo para o "presente", ainda que simples (nível **B**).
- **Efeito IKEA.** Norton, Mochon e Ariely (2012) mostraram, com móveis, origami e Lego, que as pessoas valorizam mais o que montaram com as próprias mãos. Mas o efeito **some se a coisa é destruída ou fica pela metade** (nível **A/B**).

**Implicação:** para quem cria, perder trabalho é o pior revés possível. Por isso, a garantia de que "o texto não some" é o centro da motivação, não um detalhe técnico.

Mostrar o avanço da obra (cenas terminadas, pistas resolvidas) motiva mais do que mostrar só o volume.

Começar com algo já feito puxa a pessoa até o fim. Exemplos: o primeiro passo marcado, ou a Semente do mundo.

O mundo que a pessoa constrói vale mais para ela do que um gerado pronto, o que é mais um motivo contra a IA criar por ela.

### 3.4 Hábito e retomada

- **Hábito leva tempo, e um dia perdido não estraga.** Lally et al. (2010) acompanharam 96 pessoas criando um hábito diário de saúde por 84 dias (nível **B**):
  - o tempo até virar automático teve mediana de **66 dias**, variando de 18 a 254 (a parte final é estimativa);
  - **perder um dia não atrapalhou** a formação do hábito, mas quem fazia de forma muito irregular não formou o hábito;
  - o mito dos "21 dias" não tem base.
- **"Se X, então Y."** Gollwitzer e Sheeran (2006) fizeram uma meta-análise com 94 testes e mais de 8.000 pessoas. Planos do tipo "quando eu tomar o café, escrevo 10 minutos" aumentam o cumprimento de metas com efeito médio a grande, **d = 0,65**, além do efeito de só querer (nível **A**).
- **Recomeços.** Dai, Milkman e Riis (2014) mostraram que buscas por "dieta", idas à academia e compromissos com metas sobem depois de marcos como início de semana, de mês, de ano ou aniversário: o "efeito recomeço". O marco "joga para trás" as falhas de antes (nível **B**).
- **Tarefas interrompidas.** O "efeito Zeigarnik" (lembrar melhor do inacabado) **não se confirmou** na meta-análise de Ghibellini e Meier (2025). Já o "efeito Ovsiankina", a **tendência a retomar o que foi interrompido**, apareceu de forma consistente (nível **A**).
  - É isso que explica o conselho de Hemingway: parar quando se sabe o que vem a seguir.
  - O nome "efeito Hemingway" é popular, não científico.

**Implicação:**
- O que o Papirus já faz está certo: "Deixar um bilhete para amanhã", "onde você parou" e a última frase no Início seguem a tendência de retomar o interrompido.
- Faltam três coisas:
  - **perdoar um dia perdido** (Lally);
  - **oferecer o plano "se–então"** ("Quando você quer escrever? Depois do café, antes de dormir…"), sem obrigar;
  - **aproveitar os recomeços** ("Começou a semana. Que tal 10 minutos?"), com cuidado para não virar cobrança.

### 3.5 Sequências de dias

- Silverman e Barasch (2023), no *Journal of Consumer Research*, com sete estudos (nível **B/A**):
  - Uma **sequência intacta** mostrada num registro aumenta o engajamento depois, e uma quebrada diminui. O efeito vem de **como o registro mostra** o comportamento, não do comportamento em si: manter a sequência vira uma meta própria.
  - A queda é **maior quando a pessoa se culpa** pela quebra e **menor quando a sequência pode ser consertada**.
  - Uma mensagem lembrando a falha e pedindo para "voltar aos trilhos" costuma não funcionar.
- O Duolingo diz que **40% a mais** de pessoas mantiveram 7 dias quando a barra mínima baixou. O número é da própria empresa (nível **C**).
- A Mobbin analisou 859 desenhos de sequência em apps e concluiu que quase todos funcionam por medo de perder (nível **D**).

**Implicação:** o Papirus já é gentil: o calendário diz "Escreva hoje para acender a chama", e o Início, "Ontem não deu? Hoje conta.". Pela evidência, falta:
1. **um jeito de consertar** (um dia de folga por semana, ou "recuperar ontem" escrevendo um pouco mais hoje);
2. **barra baixa:** uma frase já conta;
3. **não lembrar a falha**, e sim mostrar o total ("37 dias com escrita este ano"), que não quebra.

### 3.6 Bloqueio, perfeccionismo e escrever pouco todo dia

- Mike Rose (1980) acompanhou 10 estudantes que escreviam bem, 5 deles com bloqueio. Os bloqueados seguiam **regras rígidas** ("a primeira frase tem de ser perfeita", "não pode passar para o parágrafo seguinte sem fechar este"). Os outros tinham regras mais soltas. Foi um estudo pequeno, mas muito citado (nível **B/C**).
- Robert Boice (1990) defendeu sessões curtas e diárias, de 15 a 30 minutos, com registro do que foi feito (nível **C**).
  - Os dados dele vêm de poucos estudos, nunca replicados, e há críticas publicadas ao mantra "escreva todo dia".
  - Num levantamento com 146 escritores, Güss achou que quem escreve diariamente relata bloqueios mais curtos (nível **C**).
- Um relatório de 2026 de uma empresa de revisão (ProWritingAid), sem revisão por pares, aponta perfeccionismo, insegurança e pensar demais como as maiores dificuldades (nível **C/D**).

**Implicação:**
- "Rascunho" deve ser um estado normal e sem culpa. A revisão pode ficar escondida enquanto se escreve.
- Metas pequenas, de minutos ou de uma frase, ajudam mais que metas grandes.
- O Papirus já tem modo foco e "Quão pronta" nas fichas; vale levar a ideia de "pode ser feio agora" também para as cenas.

### 3.7 Escolha, menus e complexidade

- **Excesso de escolha.** O famoso estudo da geleia (mais opções, menos compras) não se sustentou na média. Scheibehenne, Greifeneder e Todd (2010) fizeram uma meta-análise com 50 experimentos, 63 condições e 5.036 pessoas, e o **efeito médio foi perto de zero**. O excesso só atrapalha em certas condições: quando a pessoa não sabe o que quer, quando as opções são difíceis de comparar ou quando há pressa (nível **A**).
- **Menus que mudam sozinhos.** Findlater e McGrenere (2004) testaram três tipos de menu com 27 pessoas (nível **B**):
  - o **fixo** foi mais rápido que o que se reorganiza sozinho;
  - a maioria **preferiu o que ela mesma podia arrumar**.
- **Mostrar aos poucos.** O Nielsen Norman Group recomenda pôr primeiro as poucas opções mais usadas e deixar o resto num segundo nível. Isso melhora aprender, usar e errar menos. O risco é esconder demais e a pessoa não achar (nível **C**, mas consagrado na prática).

**Implicação:** confirma o plano 08:
- o perfil escolhe só onde começar e o menu fica fixo;
- dá para esconder áreas, mas é a pessoa quem decide;
- o Simples/Completo é "mostrar aos poucos".

"Coisas demais" confunde quem chega sem saber o que quer, o que pede bons pontos de partida, não menos recursos.

### 3.8 Mundos imaginários

- **Wolf (2012)**, em *Building Imaginary Worlds*, estuda mundos inventados como objeto próprio, não como pano de fundo da história. A partir da "subcriação" de Tolkien, ele descreve as **infraestruturas** de um mundo:
  - as três básicas, que respondem a espaço, tempo e gente: **mapas, linhas do tempo e genealogias**;
  - as que dão profundidade: natureza, culturas, línguas e mitologias.
  - Inclui uma linha do tempo com mais de 1.400 mundos (nível **B**, livro acadêmico).
- **Root-Bernstein e Root-Bernstein (2006)** compararam ganhadores da bolsa MacArthur com universitários. Criar mundos imaginários na infância ("paracosmos") aparecia em **5% a 26%** dos bolsistas e em **3% a 12%** dos universitários, nas ciências tanto quanto nas artes. As amostras foram por autosseleção, e o resultado mostra associação, não causa (nível **B/C**).
- **"Doença do construtor de mundos"** é um nome informal para quando criar o mundo vira a tarefa principal e a história não sai: um adiamento com cara de trabalho. Não achei pesquisa formal, e quem mais escreve sobre isso é o próprio World Anvil (nível **D**).

**Implicação:**
- As infraestruturas de Wolf batem com as partes do Mundo do Papirus: Mapas, Linha do tempo, Ligações (genealogias), espécies, culturas, idiomas, lendas. É uma boa validação do desenho.
- Para quem escreve, o risco é o mundo virar o fim, e não o meio. Para quem só cria mundos (o perfil "Criar um mundo", a persona Duda), o mundo **é** o fim, e não deve haver cobrança.

### 3.9 RPG de mesa e o mestre

- **Fine (1983)**, em *Shared Fantasy*, foi o primeiro estudo acadêmico dos jogadores de RPG como comunidade. Com a análise de "quadros" de Goffman, ele mostra que os jogadores passam o tempo todo entre três camadas: a pessoa, o jogador e o personagem (nível **B**).
- **McLaren, Oades e Deery** (*International Journal of Role-Playing*, n. 17) ouviram 1.120 jogadores de D&D 5ª edição. O **mestre** é quem mais pode satisfazer, ou frustrar, a autonomia, a competência e o vínculo do grupo. Entre os temas: mundo que prende ou não, personagem que envolve ou não, e agência do jogador apoiada ou podada (nível **B**).
- No Brasil:
  - **Pavão (2000)** estudou os mestres como leitores e escritores: quem lê o livro de regras e escreve a aventura;
  - **Rodrigues (2004)** ligou o RPG à "pedagogia da imaginação" de Calvino;
  - há pesquisa educacional extensa, como uma revisão de 2026 com 20 estudos sobre RPG no ensino de Matemática no Brasil entre 2015 e 2025 (nível **B**).
- **Cansaço do mestre:**
  - numa enquete de fórum, 85% de 150 votos disseram já ter sentido esgotamento como mestre. É uma enquete com quem quis responder, nível **D**;
  - os motivos citados são preparar demais, sistema complicado e jogador difícil;
  - o método "Lazy GM" (Sly Flourish) propõe 8 passos de preparação. O próprio autor diz levar uns **30 minutos**, e tem uma versão de 15 minutos com 3 passos: um bom começo, 3 a 5 lugares e 10 segredos ou pistas (nível **D**, mas muito usado).

**Implicação:**
- O mestre carrega o grupo. Uma ferramenta que encurta a preparação e ajuda a dar agência aos jogadores (pistas, segredos, revelar aos poucos) ataca o problema central.
- O Papirus já tem segredos, pistas e "Quem sabe o quê", que é a base do "10 segredos".

### 3.10 Comunidade e retorno

- **Fanfic e aprendizagem.** No Brasil, **Vargas (2005)** estudou "do fã consumidor ao fã navegador-autor", e há várias dissertações depois dela sobre fanfic e letramento de adolescentes. Fora daqui, Black estudou como comentários e notas de autor ajudam jovens a aprender a língua e a se ver como autores. Um estudo de 2022 com 29 escritores de fanfic mostrou que o retorno que importa vem de **afinidade e confiança**, de "um cantinho" do fandom (nível **B**).
- **Comunidade não garante terminar.** No NaNoWriMo, cerca de **11% a 14%** dos inscritos chegaram às 50 mil palavras entre 2012 e 2016 (dados da própria organização, nível **C**). Mesmo com meta, prazo e comunidade enorme, a maioria não termina.
- **Escrever junto.** A "facilitação social" (render mais perto dos outros) vem de Triplett, no século XIX. Para *body doubling* e *sprints* de escrita, a evidência ainda é fraca: sobretudo relatos e um estudo em andamento (nível **C/D**).

**Implicação:** desafios com amigos e "escrever junto" podem ajudar, mas o retorno que motiva é próximo (um amigo, um leitor beta), não um placar público. O Papirus já tem desafios entre amigos e leitores beta, e o caminho é por aí.

### 3.11 Confiança, propriedade e IA

- **Software local.** Kleppmann, Wiggins, van Hardenberg e McGranaghan (2019) propõem sete ideais (nível **B**, ensaio acadêmico muito citado):
  1. sem tela de espera;
  2. não preso a um aparelho;
  3. internet opcional;
  4. colaboração sem atrito;
  5. durar muito tempo;
  6. privacidade por padrão;
  7. a pessoa é a dona final dos dados.
  - O argumento central é que, na nuvem, "você só pode fazer o que o servidor deixar".
- **Medo de perder o texto.** Há muitos relatos de projetos corrompidos na sincronização (fórum do Scrivener com Dropbox) e de pessoas trancadas fora da conta. Não achei pesquisa formal sobre o tamanho disso (nível **D**), mas o medo é constante nos relatos.
- **IA e autores:**
  - **Cambridge (2025),** 258 romancistas do Reino Unido, mais agentes e editores (nível **C**, levantamento de universidade):
    - 51% acham que a IA pode substituí-los;
    - 39% dizem que a renda já caiu;
    - 85% esperam renda menor;
    - 59% sabem que a obra foi usada para treinar IA sem permissão;
    - nos romances românticos, 66% se sentem "muito ameaçados".
  - **Society of Authors (2024),** 787 respostas (nível **C**): 36% dos tradutores e 26% dos ilustradores já perderam trabalho para a IA.
  - **AO3 (2025):** 12,6 milhões de obras foram raspadas e publicadas para treinar IA. Antes disso, muitos escritores já tinham trancado as obras para quem tem conta, e relataram menos leitores e comentários.

**Implicação:**
- A promessa "fica no seu aparelho, o texto não some, a IA só entra se você pedir" encaixa nos ideais do software local e responde ao medo mais forte de quem escreve hoje.
- **Mas** a promessa precisa ser verdadeira e conferível. O Papirus tem nuvem opcional, link de leitura e o "Perguntar ao mundo", que manda texto a uma IA quando a pessoa pede, com a chave dela. Dizer exatamente o que sai do aparelho, quando e para onde, é o que dá credibilidade.

---

## 4. Concorrência

### 4.1 Categorias

- **Diretos:** fazem parte do que o Papirus faz.
  - mundo: World Anvil, LegendKeeper, Kanka, Campfire;
  - livro: Scrivener, Plottr, Dabble, Reedsy Studio, Novelcrafter, Sudowrite;
  - mesa: Foundry, Roll20, Owlbear Rodeo.
- **Indiretos:** ferramentas gerais montadas para o nicho, como Obsidian com plugins (mapas, fichas, iniciativa), Notion com modelos e bots de Discord.
- **Substitutos:** Word ou Google Docs, caderno, planners em PDF vendidos na Hotmart e o app brasileiro "Eu Escritor".

### 4.2 Preços (dezembro de 2026)

Conversão a cerca de R$ 5,74 por dólar (cotação de 11/12/2026). As fontes divergem em vários preços; vale a versão mais recente, com a outra entre parênteses.

| App | Modelo | Preço | Em reais (aprox.) |
|---|---|---|---|
| World Anvil | assinatura; grátis limitado (mundo público) | Master US$ 7/mês; Grandmaster US$ 12/mês; Sage US$ 34/mês; vitalício US$ 650 e 1.350 | R$ 40, 69 e 195/mês |
| Campfire | módulos; grátis limitado | US$ 12/mês ou US$ 99/ano (125); vitalício US$ 336 (375) | R$ 69/mês; R$ 570/ano |
| LegendKeeper | assinatura; 14 dias de teste | US$ 9/mês ou US$ 90/ano | R$ 52/mês |
| Kanka | grátis generoso + extras | a partir de ~US$ 4,16/mês (anual) | ~R$ 24/mês |
| Dabble | assinatura | US$ 19 a 49/mês; vitalício US$ 699 | R$ 109 a 281/mês |
| Reedsy Studio | grátis + extras | extras até US$ 10,99/mês | até R$ 63/mês |
| Plottr | assinatura ou vitalício | ~US$ 60/ano ou US$ 150 vitalício | R$ 344/ano |
| Novelcrafter | assinatura | a partir de ~US$ 4/mês | R$ 23/mês |
| Sudowrite | assinatura (IA) | US$ 10 a 44/mês | R$ 57 a 253/mês |
| Scrivener | compra única | (preço não verificado) | — |
| Foundry VTT | compra única (só o mestre) | US$ 50 | R$ 287 |
| Roll20 | grátis + Pro | Pro ~US$ 10,99/mês | R$ 63/mês |
| Owlbear Rodeo | grátis completo (200 MB) + mais espaço | — | — |

**Leitura:** para um brasileiro, os planos completos custam de R$ 50 a R$ 200 por mês, e os vitalícios de R$ 1.900 a R$ 7.700. Os modelos mais simpáticos ao bolso são o "grátis de verdade" (Kanka, Owlbear, Reedsy) e a compra única (Foundry, Scrivener, Plottr). O cansaço com assinaturas aparece em levantamentos dos EUA, com 44% dos consumidores cansados delas (Capterra, 2023, nível **C**).

### 4.3 Quem faz o quê

✓ = sim; ✗ = não; ~ = em parte; ? = não confirmado. Segundo as fontes; nenhum app foi testado.

| | Português | Celular sem internet | Livro | Mundo | Mesa | IA dentro | Grátis útil |
|---|---|---|---|---|---|---|---|
| World Anvil | ? | ✗ | ~ | ✓ | ~ | ✓ | ~ (público) |
| Campfire | ? | ✗ | ✓ | ✓ | ✗ | ? | ~ |
| LegendKeeper | ✗ | ✗ (sem app) | ✗ | ✓ | ~ | ✗ | ✗ |
| Kanka | ? | ✗ | ✗ | ✓ | ✓ | ? | ✓ |
| Scrivener | ✗ | ✓ | ✓ | ~ | ✗ | ✗ | ✗ |
| Obsidian + plugins | ~ (comunidade) | ✓ | ~ | ✓ | ~ | opcional | ✓ |
| Foundry | ? | ✗ | ✗ | ~ | ✓ | ✗ | ✗ |
| Eu Escritor (BR) | ✓ | ✓? | ✓ | ✗ | ✗ | ✗ | ✓ (anúncios) |
| Bots de Discord (BR) | ✓ | ✗ | ✗ | ✗ | ~ (fichas) | ✗ | ✓ |
| **Papirus** | ✓ | ✓ | ✓ | ✓ | ✓ | só a pedido | ✓ |

### 4.4 Queixas que se repetem

- **World Anvil: complexidade.** O editor avançado usa BBCode. A própria documentação admite que tabelas e listas "dão trabalho", e há pedido aberto porque o texto colado perde as quebras de linha. Relatos falam que "o que parecia legal virou tedioso" e que o site "supõe que você sabe programar" (nível **D**). Depois veio um editor visual, mas ele convive com o antigo.
- **Campfire: preço confuso** (por módulo, mensal, anual, vitalício, com valores que mudam) e grátis curto (nível **D**).
- **LegendKeeper:** sem plano grátis e **sem app de celular** (nível **C**).
- **Scrivener: sincronização.** Muitos relatos de projeto corrompido ou que não abre entre Mac e iPhone pelo Dropbox (nível **D**).
- **Foundry: "poderoso, mas difícil"**, com curva de aprendizado alta (nível **D**).
- **Kanka:** feito para grupo de RPG; pouco para quem escreve livro (nível **C**).
- Os grandes são todos em inglês, e nenhum junta as três coisas.

### 4.5 No Brasil

- O app brasileiro mais próximo é o **Eu Escritor**: Android, capítulos e cenas, metas diárias, PDF, grátis com anúncios. Não tem mundo nem mesa.
- **Planners em PDF** vendidos na Hotmart fazem as vezes de "fichas de personagem".
- Quem joga **Ordem Paranormal** e **Tormenta20** usa servidores e bots de Discord: o Ordo Realitas (`/opficha` calcula a ficha e tem `/duelo`) e o C.R.I.S., que se diz uma "plataforma completa".
- Não achei app brasileiro de mestre que se compare aos estrangeiros.

**Resposta à Q1:** a lacuna é real e tem quatro partes:
1. português;
2. celular de verdade, sem depender de internet;
3. as três coisas juntas;
4. preço que caiba no bolso brasileiro.

Os concorrentes erram mais em complexidade, preço e dependência da nuvem.

---

## 5. O contexto brasileiro

### 5.1 O celular é o computador

- **TIC Domicílios 2024** (Cetic.br): **60%** dos usuários de internet acessam **só pelo celular**. Nas classes D e E, a proporção chega perto de **86%**, embora uma reportagem cite 57% para outro recorte (nível **B**).
- **IBGE (2024):** 88,9% da população com 10 anos ou mais tinha celular.

**Implicação:** para o Brasil, "funciona no celular" não é um extra, é a condição para existir. O `CLAUDE.md` já põe o celular como prioridade, e a evidência confirma.

### 5.2 Leitura em queda

- **Retratos da Leitura no Brasil, 6ª edição (2024),** com 5.504 entrevistas em 208 municípios: pela primeira vez, os **não leitores (53%)** superaram os leitores (47%). Foram quase 7 milhões de leitores a menos em quatro anos, e a queda atingiu também os estudantes (nível **B**):
  - do 1º ao 5º ano, de 49% para 40%;
  - do 6º ao 9º ano, de 54% para 49%.

**Implicação:** formar leitores é parte do problema de quem escreve. Ler no celular, em trechos curtos e com imagem (a novela visual), pode atrair quem não lê livros "de capa". Isso é uma hipótese, não um achado.

### 5.3 Onde os escritores estão

- O **Spirit Fanfics e Histórias** e o **Nyah! Fanfiction** foram feitos por brasileiros, e o Spirit tem mais de um milhão de fanfics (nível **C**).
- O **Wattpad** pertence ao grupo Webtoon, que tem cerca de 145 milhões de usuários por mês e faturou US$ 1,4 bilhão em 2025. O próprio Wattpad teve baixa contábil grande, e o Brasil aparece entre os principais leitores (nível **B/C**).
- **Autopublicação:**
  - o Clube de Autores diz ter mais de 60 mil autores e 80 mil títulos;
  - uma tese da Uerj (2024) mostra que é difícil medir o tamanho da autopublicação no Brasil, porque os dados estão espalhados (nível **C**).

### 5.4 RPG

- O Brasil tem sistemas próprios fortes (Tormenta20, Ordem Paranormal, da Jambô) e financiamento coletivo ativo: o Catarse é a maior plataforma do país e tem campanhas de RPG acima de R$ 100 mil (nível **C**).
- O RPG também tem tradição nas escolas e na pesquisa em educação (seção 3.9).

### 5.5 Dinheiro

- O dólar passa de R$ 5,70, e assinatura cobrada em dólar pesa.
- O Pix virou o jeito comum de pagar. Não foi pesquisado a fundo aqui, mas é a referência para qualquer cobrança futura.

---

## 6. Apps vizinhos

| App | Mecanismo | O que funciona | O que faz mal | Para o Papirus |
|---|---|---|---|---|
| **Duolingo** | Sequência, barra baixa, "congelar" dia | +40% de sequências de 7 dias com a barra mais baixa (dado da empresa) | Medo de perder vira ansiedade (relatos) | Barra baixa e conserto, sem culpa |
| **Finch** | Bichinho que cresce com autocuidado | Popular (~2,3 mi de downloads em 90 dias, estimativa) | Críticas a enfeite demais e a empurrar o plano pago | Gentil, sem enfeite, sem empurrar |
| **Strava** | Social, "kudos", metas | Estudos de mestrado: motiva pelo **progresso pessoal**, não pela comparação | Número vira obrigação ("corri na chuva só para bater a meta") | Metas da pessoa; sem placar público |
| **Goodreads / StoryGraph** | Desafio anual de leitura | Dá rumo | "Escolhi livro curto para bater a meta" | Contar sem ditar |
| **Canva** | Pergunta o uso e mostra modelos | ~10% mais gente começou a usar num teste deles | — | Feito (perfis) |
| **Obsidian** | Arquivos locais, a pessoa é dona | ~1,5 mi de usuários por mês, crescendo (fontes de concorrentes) | Sincronizar dá trabalho | O mesmo argumento, sem o trabalho |
| **Wattpad / Webtoon** | Ler por capítulos no celular | Público jovem enorme | Wattpad perdendo valor | Ponte: "Copiar para o Wattpad" |
| **Spirit / Nyah!** | Feitos para brasileiros | Onde a fanfic brasileira vive | — | Ponte: "Copiar para o Spirit" com a formatação certa |
| **AO3** | Arquivo aberto, sem fins lucrativos | Comunidade forte | Raspagem para IA; trancar obras = menos leitores | Nunca expor sem querer; dizer que a obra não treina IA |
| **NaNoWriMo** (fechou em 2025) | Meta coletiva de novembro | 11–14% terminavam, mas muitos começavam | Dinheiro acabou; brigas sobre IA e moderação | O essencial não pode depender de servidor; IA às claras |
| **Kindle Vella** (fechou em fev/2025) | Folhetim pago | — | "Não pegou"; sem divulgação; fora de vários países | Publicar como ponte, não loja própria |
| **Character.AI** | Conversar com personagens | 75–80 min/dia (dado da empresa); muita ficção romântica | Menores de 18 sem conversa livre desde nov/2025 | O apetite por história com personagem é enorme. A novela visual atende sem IA |
| **Episode / Choices** | Novela interativa no celular | Público fiel | Receita e usuários do Episode caindo nos EUA (1º tri 2025) | O diferencial é ser a obra **da própria pessoa** |
| **Bots de Discord** | Ficha e dados no chat | Onde os mestres brasileiros estão | Preso ao Discord | Link da mesa com boa prévia; rolagem que se cola no chat |

**Resposta à Q3:** funciona começar perto do que a pessoa quer fazer (Canva), barra baixa com conserto (Duolingo), progresso pessoal (Strava) e a pessoa ser dona dos dados (Obsidian). Faz mal transformar número em obrigação, empurrar o pagamento, depender de um servidor ou de uma comunidade cara para o essencial, e decidir sobre IA sem transparência.

---

## 7. Discussão

### 7.1 O que o Papirus já faz de acordo com a evidência (Q4)

| Evidência | No Papirus |
|---|---|
| Revés pesa mais que avanço (Amabile) | "Seu texto não some", com teste que imita as falhas dos outros apps |
| Retomar o interrompido (Ovsiankina) | Bilhete para amanhã, "onde você parou", última frase |
| Menus fixos, a pessoa escolhe (Findlater) | Perfis só escolhem o começo; esconder áreas é escolha da pessoa |
| Mostrar aos poucos (NN/g) | Simples e Completo; "Mostrar tudo nesta ficha" |
| Autonomia (autodeterminação) | IA só a pedido, com a chave da pessoa; nada some sem Desfazer |
| Software local (Kleppmann) | Guarda no aparelho; nuvem opcional |
| Infraestruturas de mundo (Wolf) | Mapas, Linha do tempo, Ligações, Quem é, idiomas, lendas |
| O mestre carrega o grupo (McLaren et al.) | Segredos, pistas, "Quem sabe o quê", celular do jogador |
| Celular no Brasil (TIC) | Celular como prioridade, PWA |
| Sequência gentil (Silverman e Barasch) | "Ontem não deu? Hoje conta." |

### 7.2 Onde há tensão

1. **Gamificação e vontade própria.** O nível de escritor, as medalhas e a chama ajudam a criar o hábito, mas prêmio esperado pode tirar o gosto (Deci et al.). Saída: manter os prêmios simbólicos e de surpresa, nunca como "pagamento", e deixar desligar.
2. **Mundo e história.** O Mundo e o Organizar são grandes e convidam a cuidar de fichas. Para quem escreve, isso pode virar adiamento. Saída: ligar o mundo às cenas ("aparece em N cenas") e um lembrete leve. Nada disso no perfil "Criar um mundo".
3. **Comunidade e custo.** A Comunidade e o link de leitura dependem de servidor. O NaNoWriMo e o Kindle Vella mostram que comunidade é cara e frágil. Saída: o essencial continua funcionando sem servidor (já é assim), e a comunidade é um extra.
4. **IA e confiança.** O "Perguntar ao mundo" existe e é opcional, e o código é feito com ajuda de IA. Para o público mais desconfiado (seção 3.11), esconder seria pior que dizer. Saída: transparência total, mais uma chave "este universo nunca usa IA".
5. **Muitos recursos e quem chega.** Excesso de escolha só atrapalha quem não sabe o que quer (Scheibehenne). Saída: bons pontos de partida (perfis, exemplos, Semente), não cortar recursos.

---

## 8. Propostas e como verificá-las

O Papirus não mede uso, e não deve passar a medir sem perguntar. Por isso, a verificação proposta é de três tipos:
- **(a)** números guardados só no aparelho, mostrados à própria pessoa;
- **(b)** teste com pessoas (o teste da árvore e as tarefas do `docs/08`);
- **(c)** as personas automáticas.

| # | Proposta | Base | Hipótese | Como verificar |
|---|---|---|---|---|
| P1 | **Confiança dita em voz alta:** página "Como o Papirus é feito" (o que sai do aparelho, quando e para onde; IA só a pedido; código feito com ajuda de IA) e a chave "Este universo nunca usa IA" | Kleppmann; Cambridge; AO3 | Quem desconfia de IA aceita mais o app quando sabe exatamente o que acontece | Teste com 3 a 5 escritores: "você confiaria seu livro a este app?", antes e depois de ler a página |
| P2 | **Sequência que se conserta:** 1 folga por semana, "uma frase já conta", e o total do ano no lugar da chama apagada | Silverman e Barasch; Lally; Duolingo | Menos abandono depois de um dia perdido | No aparelho: dias com escrita nas 2 semanas depois de uma quebra, antes e depois da mudança (só para a pessoa ver) |
| P3 | **Avanço da história no Início:** "Cena 4 terminada", "2 pistas resolvidas esta semana" (feito em 24/12: “Esta semana na história”) | Amabile; gradiente de meta | A pessoa sente que a obra anda, não só as palavras | Teste com pessoas: "o que você fez esta semana?" e se o Início ajudou a responder |
| P4 | **Plano "se–então"** opcional nos Primeiros passos: "Quando você quer escrever?" e um lembrete na hora escolhida (feito em 24/12: o Início oferece depois da primeira cena, e o aviso na hora é da agenda do celular) | Gollwitzer e Sheeran | Mais dias com escrita para quem escolheu um gatilho | No aparelho: dias com escrita com e sem plano |
| P5 | **Primeiro passo de presente:** os Primeiros passos começam com "Criou o universo ✓" (feito em 24/12, com a contagem "1 de 4") | Nunes e Drèze; Kivetz | Mais gente chega ao fim dos Primeiros passos | Personas e teste com pessoas: quantos passos completam |
| P6 | **Mundo puxado para a cena:** "aparece em N cenas" na ficha, e um lembrete leve depois de muito tempo só no Mundo (nunca no perfil "Criar um mundo") (feito em 24/12: o “Aparece em” já existia na ficha; o lembrete mora em “Esta semana na história”) | Doença do construtor de mundos; princípio 2 | Quem escreve volta mais rápido à história | Teste com a persona Lia; contar cenas escritas depois de sessões longas no Mundo |
| P7 | **Pontes com o Brasil:** "Copiar para o Spirit/Wattpad" com a formatação de cada site; link da mesa com boa prévia no Discord e rolagem que se cola no chat (feito em 24/12: “Copiar para postar”, a página `/mesa/` com a prévia do convite e o botão de copiar a rolagem) | Seção 5.3; bots de Discord | Menos atrito para publicar e jogar onde as pessoas já estão | Colar em cada site e conferir a formatação; abrir o link no Discord |
| P8 | **Sessão em 15 minutos** na Mesa: um bom começo, 3 lugares e 10 segredos ou pistas, com o resto para depois | McLaren et al.; Lazy GM | O mestre se sente pronto mais rápido | Persona Rafa: tempo e passos até "pronto para a sessão" |
| P9 | **Prêmios com cuidado:** medalhas como surpresa, nunca como meta, e com opção de desligar (feito em 24/12: só as conquistadas aparecem) | Deci, Koestner e Ryan | Não tira o gosto de escrever | Pergunta aberta em teste com pessoas |
| P10 | **Recomeços:** no início da semana ou do mês, um convite curto ("Semana nova. 10 minutos?"), uma vez e fácil de calar | Dai, Milkman e Riis | Mais retomadas depois de pausas | No aparelho: retomadas após pausa de 7 dias ou mais |

**Ordem sugerida, pelo custo e pela força da prova:** P1, P2, P5, P3, P6, P7, P8, P4, P10, P9. Cada uma cabe num PR pequeno e se desfaz revertendo esse PR.

---

## 9. Limitações

1. **Revisão narrativa, não sistemática:** pode haver estudos importantes que ficaram de fora.
2. **Muitas fontes do nicho são parciais:** o próprio vendedor, sites de indicação, fóruns e enquetes com quem quis responder. Foram marcadas como C ou D.
3. **Transferência de contexto:** experimentos com café, lava-rápido e móveis podem não valer igual para escrever um romance.
4. **Sem pessoas reais:** nenhuma entrevista, nenhum teste de usabilidade, nenhum concorrente aberto.
5. **Números do Brasil incompletos:** não há dados públicos de quantos escrevem no Spirit ou no Wattpad, nem de quantos mestram.
6. **Preços mudam:** a tabela da seção 4.2 é uma foto de dezembro de 2026.
7. **Sem dados de uso do Papirus**, por escolha. As hipóteses da seção 8 só se confirmam com teste.

---

## 10. Conclusão

**Q1.** Existe uma lacuna clara: português, celular de verdade, livro, mundo e mesa juntos, e preço acessível. Os concorrentes falham mais em complexidade, em preço em dólar e em depender da nuvem.

**Q2.** A psicologia mais sólida diz que:
- quem cria se move por **avanço em algo com sentido**;
- **perder** pesa muito mais que ganhar;
- hábitos sobrevivem a um dia perdido;
- planos "se–então" ajudam;
- sequências desanimam quando há culpa;
- prêmios esperados podem tirar o gosto;
- menus fixos e escolhidos pela pessoa funcionam melhor.

**Q3.** Dos apps vizinhos, vale copiar o começo pelo uso (Canva), a barra baixa com conserto (Duolingo), o progresso pessoal (Strava) e a pessoa ser dona dos dados (Obsidian). Vale evitar número como obrigação, empurrão para pagar, dependência de servidor e decisões opacas sobre IA.

**Q4.** O Papirus já segue boa parte da evidência. Os próximos ganhos estão em:
- **dizer a confiança em voz alta;**
- **tirar a culpa das sequências;**
- **mostrar o avanço da obra;**
- **puxar o mundo para a cena;**
- **criar pontes com o Spirit, o Wattpad e o Discord.**

O passo que nenhuma pesquisa substitui é pôr o app na mão de pessoas reais.

---

## Referências

### Psicologia, escrita e design

- AMABILE, T.; KRAMER, S. *The Progress Principle*. Boston: Harvard Business Review Press, 2011. Resumos: [HBS Working Knowledge](https://www.library.hbs.edu/working-knowledge/how-small-wins-unleash-creativity); [AMA](https://www.amanet.org/articles/the-worth-of-small-wins-teresa-amabile-and-steven-kramer-on-the-progress-principle/).
- BOICE, R. *Professors as Writers*. Stillwater: New Forums Press, 1990. Crítica: [Write every day: a mantra dismantled (UCSB)](https://www.research.ucsb.edu/sites/default/files/RD/docs/Write-every-day-a-mantra-dismantled.pdf).
- DAI, H.; MILKMAN, K.; RIIS, J. The Fresh Start Effect. *Management Science*, 60(10), 2014. [PDF](https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf).
- DECI, E.; KOESTNER, R.; RYAN, R. A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin*, 125(6), 1999. [PubMed](https://pubmed.ncbi.nlm.nih.gov/10589297/).
- FINDLATER, L.; McGRENERE, J. A Comparison of Static, Adaptive, and Adaptable Menus. *CHI 2004*. [PDF](https://www.cs.ubc.ca/labs/edapt/papers/findlater2004.pdf).
- FLOWER, L.; HAYES, J. A Cognitive Process Theory of Writing. *College Composition and Communication*, 32(4), 1981. Contexto: [Kellogg, memória de trabalho e escrita](https://www.taylorfrancis.com/chapters/edit/10.4324/9780203811122-4/model-working-memory-writing-ronald-kellogg).
- GHIBELLINI, R.; MEIER, B. Interruption, recall and resumption: a meta-analysis of the Zeigarnik and Ovsiankina effects. *Humanities and Social Sciences Communications*, 12, 2025. [IDEAS](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html).
- GOLLWITZER, P.; SHEERAN, P. Implementation intentions and goal achievement: a meta-analysis. *Advances in Experimental Social Psychology*, 38, 2006. [Konstanz](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes).
- GÜSS, C. D. et al. An Analysis of Writer's Block: Causes and Solutions. UNF. [Digital Commons](https://digitalcommons.unf.edu/unf_faculty_publications/1069).
- KIVETZ, R.; URMINSKY, O.; ZHENG, Y. The Goal-Gradient Hypothesis Resurrected. *Journal of Marketing Research*, 43, 2006. [PDF](https://business.columbia.edu/sites/default/files-efs/pubfiles/1200/goalgradient.pdf).
- LALLY, P. et al. How are habits formed. *European Journal of Social Psychology*, 40, 2010. Resumo: [UCL](https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit); [UCL, o mito dos 21 dias](https://blogs.ucl.ac.uk/bsh/2012/06/29/busting-the-21-days-habit-formation-myth/).
- NIELSEN NORMAN GROUP. Progressive Disclosure. [NN/g](https://www.nngroup.com/articles/progressive-disclosure/).
- NORTON, M.; MOCHON, D.; ARIELY, D. The IKEA effect: When labor leads to love. *Journal of Consumer Psychology*, 22(3), 2012. [Harvard DASH](https://dash.harvard.edu/handle/1/12136084).
- NUNES, J.; DRÈZE, X. The Endowed Progress Effect. *Journal of Consumer Research*, 32(4), 2006. [IDEAS](https://ideas.repec.org/a/oup/jconrs/v32y2006i4p504-512.html).
- ROSE, M. Rigid Rules, Inflexible Plans, and the Stifling of Language. *College Composition and Communication*, 31(4), 1980. [Livro relacionado](https://muse.jhu.edu/book/38865).
- RYAN, R.; RIGBY, C. S.; PRZYBYLSKI, A. The Motivational Pull of Video Games. *Motivation and Emotion*, 30, 2006. [Springer](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf).
- SAILER, M.; HOMNER, L. The Gamification of Learning: a Meta-analysis. *Educational Psychology Review*, 32, 2020. [Springer](https://link.springer.com/article/10.1007/s10648-019-09498-w).
- SCHEIBEHENNE, B.; GREIFENEDER, R.; TODD, P. Can There Ever Be Too Many Options? *Journal of Consumer Research*, 37(3), 2010. [PDF](https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf).
- SILVERMAN, J.; BARASCH, A. On or Off Track: How (Broken) Streaks Affect Consumer Decisions. *Journal of Consumer Research*, 49(6), 2023. [Colorado](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions).
- DUOLINGO. How the streak builds habit. [Blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit). MOBBIN. Streaks are about losing. [Mobbin](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs).

### Mundos, RPG e fanfic

- FINE, G. A. *Shared Fantasy: Role-Playing Games as Social Worlds*. Chicago: University of Chicago Press, 1983. [UChicago Press](https://www.press.uchicago.edu/ucp/books/book/chicago/S/bo5949823.html).
- McLAREN, OADES e DEERY. How Do Dungeon Masters and Players Contribute to the Needs Satisfaction (or Frustration) in D&D 5e? *International Journal of Role-Playing*, 17. [IJRP](https://journals.uu.se/IJRP/article/view/676).
- PAVÃO, A. *A aventura da leitura e da escrita entre mestres de Role Playing Game*. São Paulo: Devir, 2000. [ANPEd](https://legado.anped.org.br/sites/default/files/gt_10_02.pdf).
- RODRIGUES, S. *Role Playing Game e a pedagogia da imaginação no Brasil*. Rio de Janeiro: Bertrand Brasil, 2004. (Algumas fontes citam "do Brasil" no título.)
- ROOT-BERNSTEIN, M.; ROOT-BERNSTEIN, R. Imaginary Worldplay in Childhood and Maturity. *Creativity Research Journal*, 18(4), 2006. [PDF](https://www.psychologytoday.com/sites/default/files/attachments/1035/imaginary-worldplay-in-childhood-and-adulthood.pdf).
- SLY FLOURISH. The Eight Steps of the Lazy DM (2023). [Sly Flourish](https://slyflourish.com/eight_steps_2023.html).
- VARGAS, M. L. B. *O fenômeno fanfiction*. Passo Fundo: UPF, 2005. [Oasisbr](https://oasisbr.ibict.br/vufind/Record/UPF-1_11eca1e65829d7f5e8bd31b47f2808e5).
- WOLF, M. J. P. *Building Imaginary Worlds*. New York: Routledge, 2012. [Routledge](https://www.routledge.com/Building-Imaginary-Worlds-The-Theory-and-History-of-Subcreation/Wolf/p/book/9780415631204).
- Escritores de fanfic, afinidade e retorno (2022). [arXiv](https://ar5iv.labs.arxiv.org/html/2209.12810).
- EN WORLD. Enquete "DM Burnout". [Fórum](https://www.enworld.org/goto/post?id=8722596).
- Revisão de RPG no ensino de Matemática no Brasil (2026). [UFRGS](https://seer.ufrgs.br/index.php/InfEducTeoriaPratica/article/download/153649/99610/710729).

### Confiança, IA e software local

- KLEPPMANN, M. et al. Local-first software: You own your data, in spite of the cloud. *Onward! 2019*. [Ink & Switch](https://inkandswitch.com/local-first/).
- UNIVERSITY OF CAMBRIDGE (Minderoo Centre). Half of UK novelists believe AI is likely to replace their work entirely, 2025. [Cambridge](https://www.cam.ac.uk/stories/generative-ai-novelists).
- SOCIETY OF AUTHORS. AI survey, 2024. [The Bookseller](https://thebookseller.com/news/a-third-of-translators-report-losing-work-to-generative-ai-systems-soa-survey-reveals).
- ORGANIZATION FOR TRANSFORMATIVE WORKS. AI and Data Scraping on the Archive. [OTW](https://www.transformativeworks.org/ai-and-data-scraping-on-the-archive/). [Fanlore](https://fanlore.org/wiki/AO3,_AI_and_scraping).
- Fórum do Scrivener: sincronização e projetos corrompidos. [Literature & Latte](https://forum.literatureandlatte.com/t/dropbox-smart-sync-projects-will-update-between-ipad-and-iphone-but-macos-claims-project-files-are-corrupts/128094).

### Concorrentes e preços

- World Anvil: [preços (Chapter, nov/2026)](https://blog.chapter.pub/world-anvil-pricing/); [BBCode](https://www.worldanvil.com/learn/bbcode-tutorials/basic-bbcode); [editor visual](https://blog.worldanvil.com/announcements/a-new-visual-text-editor-rolling-out-on-world-anvil); [avaliação Kismet](https://www.fantasy.kismetrose.com/ReviewWorldAnvil.html).
- Campfire: [preços oficiais](https://www.campfirewriting.com/pricing); [Chapter](https://blog.chapter.pub/campfire-pricing/); [Kindlepreneur](https://kindlepreneur.com/campfire-review/).
- [LegendKeeper: preços](https://www.legendkeeper.com/pricing). [Kanka: comparação](https://kanka.io/free-worldbuilding-websites). [Dabble](https://academy.techpresso.co/reviews/is-dabble-worth-it). [Reedsy Studio](https://reedsy.com/studio/pricing/).
- Comparações: [Edda](https://edda.ink/blog/best-worldbuilding-software.html); [Revise](https://www.revise.net/blog/world-anvil-alternatives); [Bookishelf](https://www.bookishelf.com/best-novel-writing-software/); [ToolRadar](https://toolradar.com/compare/novelcrafter-vs-scrivener).
- Mesa: [Foundry (FAQ)](https://foundryvtt.com/article/faq/); [Owlbear Rodeo: assinaturas](https://docs.owlbear.rodeo/docs/managing-your-subscription/); [EN World: qual VTT](https://www.enworld.org/goto/post?id=9546310).
- Obsidian: [plugins de RPG](https://publish.obsidian.md/hub/02+-+Community+Expansions/02.01+Plugins+by+Category/Plugins+for+TTRPG); [história (Taskade)](https://www.taskade.com/blog/obsidian-history).
- Brasil: [Eu Escritor](https://www.bluestacks.com/pt-br/apps/tools/i-writer-writing-books-on-pc.html); [Ordo Realitas](https://top.gg/bot/1042204545012473926); [C.R.I.S.](https://discord.com/servers/c-r-i-s-ordem-paranormal-1024034430169395292).
- [Capterra: cansaço de assinaturas](https://www.capterra.com/resources/subscription-fatigue/). [Câmbio, 11/12/2026](https://brasil61.com/n/preco-do-dolar-fecha-em-alta-de-0-11-a-r-5-74-bras2617608).

### Brasil

- CETIC.BR. TIC Domicílios 2024. [Principais resultados](https://cetic.br/media/analises/tic_domicilios_2024_principais_resultados.pdf); [Teletime](https://teletime.com.br/31/10/2024/tic-domicilios-em-20-anos-brasil-da-grande-salto-na-universalizacao-da-internet/).
- IBGE. 88,9% da população de 10 anos ou mais tinha celular em 2024. [Agência IBGE](https://agenciadenoticias.ibge.gov.br/agencia-noticias/2012-agencia-noticias/noticias/44032-no-brasil-88-9-da-populacao-de-10-anos-ou-mais-tinha-celular-em-2024).
- INSTITUTO PRÓ-LIVRO. Retratos da Leitura no Brasil, 6ª ed., 2024. [PDF](https://www.prolivro.org.br/wp-content/uploads/2025/06/Retratos-da-Leitura_COMPLETO_com2-3capa-1.pdf); [Rádio Senado](https://www12.senado.leg.br/radio/1/noticia/2024/11/29/pesquisa-aponta-que-mais-da-metade-dos-brasileiros-nao-le-livros).
- [Spirit Fanfics: informações para pesquisadores](https://www.spiritfanfiction.com/informacoes/informacoes-para-estudantes-e-pesquisadores). [NEPF/UFRJ](https://www.goodreads.com/author_blog_posts/25517196-nepf-promotes-a-bridge-between-fanfiction-academic-studies-and-fandom-in).
- [PublishNews: medir a autopublicação (2024)](https://www.publishnews.com.br/materias/2024/04/10/tese-busca-explicar-os-desafios-de-mensurar-a-autopublicacao-no-brasil).
- [SBGames: jogos no Catarse](https://sol.sbc.org.br/index.php/sbgames_estendido/article/download/32114/31916).

### Apps vizinhos

- [Webtoon: resultados de 2025](https://ir.webtoon.com/news-releases/news-release-details/webtoon-entertainment-inc-reports-fourth-quarter-and-full-year-0). [Diário do Nordeste: Wattpad](https://diariodonordeste.verdesmares.com.br/verso/wattpad-plataforma-incentiva-a-leitura-e-colabora-para-sonho-de-leitores-que-querem-ser-escritores-1.3540870).
- [Publishers Weekly: NaNoWriMo fecha](https://publishersweekly.com/pw/print/20250407/97466-nanowrimo-nonprofit-shutters.html); [Euronews](https://www.euronews.com/2025/04/03/nanowrimo-closes-how-scandals-rocked-a-novel-writing-community); [Kirkus](https://www.kirkusreviews.com/writers-center/writing/reviving-nanowrimo/); [estatísticas de 2013](https://www.goodreads.com/author_blog_posts/5408566-nanowrimo-2013-by-the-numbers?tab=author).
- [Engadget: Kindle Vella fecha](https://www.engadget.com/apps/amazon-is-shutting-down-its-kindle-vella-serialized-story-platform-in-february-2025-120030125.html); [GeekWire](https://www.geekwire.com/2024/amazon-to-shut-down-kindle-vella-serial-book-platform-saying-it-hasnt-caught-on-as-wed-hoped/).
- [The Decoder: Character.AI](https://the-decoder.com/character-ai-keeps-young-people-glued-to-their-smartphones-for-an-average-of-80-minutes-a-day/); [arXiv (2026)](https://arxiv.org/html/2604.15340v1).
- [Sensor Tower: histórias interativas, EUA, 1º tri 2025](https://sensortower.com/blog/2025-q1-unified-top-5-interactive%20story%20games-units-us-6019ed6a241bc16eb869f511).
- [Appcues: crescimento do Canva](https://www.appcues.com/blog/canva-growth-process).
- [Finch (FoxData)](https://foxdata.com/en/blogs/finch-as-app-store-editors-choice-a-self-care-companion/); [Slate (2026)](https://slate.com/technology/2026/09/finch-app-self-care-wellness-review.html).
- [Dazed: por que larguei os apps de registro](https://www.dazeddigital.com/life-culture/article/68461/1/why-i-quit-hobby-tracking-apps-letterboxd-goodreads-strava).
- [Obsidian: do Notion ao Obsidian](https://daverupert.com/2025/05/notion-to-obsidian/).
- [Body doubling e facilitação social (BPS)](https://www.bps.org.uk/news/side-side-success-lo-fi-body-doubling-technique).
