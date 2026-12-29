import {
  ArrowRight,
  Bell,
  BookOpen,
  BookOpenCheck,
  Feather,
  Flame,
  FolderInput,
  Globe,
  History,
  Layers,
  Sprout,
  GraduationCap,
  Headphones,
  ImageIcon,
  Palette,
  Printer,
  Target,
  Trophy,
  Users,
  BookMarked,
  CalendarRange,
  Dices,
  EyeOff,
  ExternalLink,
  Lock,
  MapIcon,
  MessageSquareText,
  NotebookPen,
  Smartphone,
  Moon,
  Network,
  Radio,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Sun,
  Swords,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { BrandMark } from '../shell/Brand'
import { OZ_MAP } from '../model/sampleOzMap'
import { ITAGUAI_MAP, OSTRIA_MAP } from '../model/sampleMap'
import { FriendsPhone, MesaDemo, ScreensShowcase, StepScreen } from './Demos'
import { BookDemo, QuadrosDemo, WikiDemo } from './WorldDemos'
import { rollIdea, type IdeaMode } from '../oficina/ideas'
import { MESA_THEMES } from '../rpg/themes'
import { accentAttr, cleanAccent } from '../state/prefs'

const APP = 'app/'

type Theme = 'light' | 'dark'
// (Sem `matchMedia`: a página está sendo escrita em HTML na hora de publicar; ver vite.apresentacao.ts.)
const systemTheme = (): Theme => (typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

/** Página de apresentação do Papirus. O app fica em /app/. */
export function Landing() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}').theme
      return saved === 'escuro' ? 'dark' : saved === 'claro' ? 'light' : systemTheme()
    } catch {
      return systemTheme()
    }
  })
  // Quem já usa vê "Continuar" em vez de "Começar".
  const [hasWork] = useState(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}') as { onboarded?: boolean }
      return Boolean(localStorage.getItem('papirus:ultimo-universo') || prefs.onboarded)
    } catch {
      return false
    }
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // As mesmas cores (o tema) escolhidas no app.
  useEffect(() => {
    try {
      const accent = accentAttr(cleanAccent(JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}').accent))
      if (accent) document.documentElement.setAttribute('data-accent', accent)
      else document.documentElement.removeAttribute('data-accent')
    } catch {
      // Sem armazenamento: fica a cor padrão.
    }
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      const prefs = JSON.parse(localStorage.getItem('papirus:prefs') ?? '{}')
      localStorage.setItem('papirus:prefs', JSON.stringify({ ...prefs, theme: next === 'dark' ? 'escuro' : 'claro' }))
    } catch {
      // Sem armazenamento: o tema vale só nesta visita.
    }
  }

  const primary = hasWork ? 'Continuar no Papirus' : 'Começar a escrever'

  return (
    <div className="lp">
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <header className="lp-nav lp-noite">
        <a className="lp-brand" href="./" aria-label="Papirus, início">
          <BrandMark size={28} />
          <span>Papirus</span>
        </a>
        <nav className="lp-links" aria-label="Seções">
          {PARTS.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>
        <div className="lp-nav-actions">
          <button type="button" className="btn-icon" aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {/* Quem já tem conta entra direto (abre o app já na janela de entrar). */}
          <a className="btn btn-ghost btn-sm lp-signin" href={`${APP}?entrar`}>
            Entrar
          </a>
          <a className="btn btn-primary btn-sm" href={APP}>
            Abrir o Papirus
          </a>
        </div>
      </header>

      <main id="conteudo">
        <div className="lp-noite lp-abertura">
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <p className="lp-eyebrow">Escrita, mesa de RPG e oficina, num app só</p>
            <h1>
              Seu mundo, <RotatingWord /> no mesmo caderno.
            </h1>
            <p className="lp-lede">
              Escreva como sempre. O Papirus percebe os nomes, guarda fichas, datas, segredos e mentiras. Na mesa, organiza as fichas e mostra aos jogadores só o que você revelar. E na Oficina, ensina um pouco por dia. Nada é obrigatório.
            </p>
            <div className="lp-ctas">
              {/* "Começar a escrever" já responde a pergunta da primeira tela; "Continuar" entra como sempre. */}
              <a className="btn btn-primary btn-lg" href={hasWork ? APP : `${APP}?escrever`}>
                {primary} <ArrowRight size={18} />
              </a>
              {/* Quem chega para mestrar não precisa passar pela escrita: abre já na aba Mesa. */}
              {!hasWork && (
                <a className="btn btn-lg" href={`${APP}?mestrar`}>
                  <Dices size={18} /> Começar a mestrar
                </a>
              )}
              <a className="btn btn-ghost btn-lg" href={`${APP}?exemplo`}>
                <Sparkles size={18} /> Abrir o exemplo: O Mágico de Oz
              </a>
              <a className="btn btn-ghost lp-just-read" href={`${APP}?exemplo&ler`}>
                <BookOpen size={17} aria-hidden="true" /> Ou só ler o livro
              </a>
            </div>
            <ul className="lp-proof">
              <li>
                <ShieldCheck size={15} aria-hidden="true" /> Grátis e sem cadastro
              </li>
              <li>
                <WifiOff size={15} aria-hidden="true" /> Funciona sem internet
              </li>
              <li>
                <Lock size={15} aria-hidden="true" /> Sem conta, tudo fica no aparelho
              </li>
            </ul>
            {/* No celular as seções do alto não cabem: o atalho mora aqui. */}
            <nav className="lp-jump" aria-label="Ir direto para">
              {PARTS.map(([id, label]) => (
                <a key={id} href={`#${id}`}>
                  {label}
                </a>
              ))}
            </nav>
          </div>
          <div className="lp-hero-art">
            {/* O mapa da Terra de Oz (o do exemplo, desenhado no próprio Papirus) atrás da página que se escreve. */}
            <img className="lp-hero-map" src={OZ_MAP} alt="" aria-hidden="true" />
            <Manuscript />
          </div>
        </section>
        </div>

        <section className="lp-section lp-worlds" id="mundos" aria-labelledby="mundos-titulo">
          <p className="lp-eyebrow">Mundos para abrir agora</p>
          <h2 id="mundos-titulo">
            Não precisa imaginar como fica. <em>Abra um.</em>
          </h2>
          <p className="lp-lede">Três mundos prontos, de verdade, com fichas, mapa, linha do tempo e segredos. Abrem num toque, sem conta. Mexa à vontade: nada aqui é seu, e nada se perde do seu.</p>
          <ul className="lp-world-cards">
            {SAMPLES.map((w) => (
              <li key={w.id} className="lp-world-card">
                <a className="lp-world-card-art" href={w.href} aria-label={`Abrir ${w.name}`}>
                  <img src={w.map} alt="" aria-hidden="true" />
                  <span className="lp-world-card-genre">{w.genre}</span>
                </a>
                <div className="lp-world-card-body">
                  <h3>{w.name}</h3>
                  <p className="lp-world-card-by">{w.by}</p>
                  <p>{w.text}</p>
                  <div className="lp-world-card-actions">
                    <a className="btn btn-primary btn-sm" href={w.href}>
                      Abrir o mundo <ArrowRight size={15} aria-hidden="true" />
                    </a>
                    {w.read && (
                      <a className="btn btn-ghost btn-sm" href={w.read}>
                        <BookOpen size={15} aria-hidden="true" /> Só ler
                      </a>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="lp-zone lp-zone-escrita">
        <section className="lp-section" id="escrever" aria-labelledby="escrever-titulo">
          <p className="lp-eyebrow">
            <span className="lp-num">01</span> <Feather size={14} aria-hidden="true" /> Escrita · para quem escreve
          </p>
          <h2 id="escrever-titulo">Planeje, escreva e revise. Um de cada vez.</h2>
          <ol className="lp-steps">
            <li>
              <span className="lp-step-n">1</span>
              <h3>História: o livro visto de cima</h3>
              <p>Cada cena do tamanho que tem no livro, na cor de como termina: melhor ou pior para quem a vive. Escolha um modelo (três atos, Save the Cat, Jornada do herói) e veja as pontas soltas como linhas: onde começam, onde aparecem, onde se amarram.</p>
              <StepScreen n={1} />
            </li>
            <li>
              <span className="lp-step-n">2</span>
              <h3>Página: só você e o texto</h3>
              <p>Só o texto e, no alto, o que a cena precisa fazer. Nada de sublinhados ou perguntas puxando o olho: elas esperam a revisão. Um trecho selecionado ainda vira ficha, fato ou comentário.</p>
              <StepScreen n={2} />
            </li>
            <li>
              <span className="lp-step-n">3</span>
              <h3>Revisão: hora de olhar de perto</h3>
              <p>A margem volta: quem aparece, o que a cena planta ou paga e as perguntas quando algo não fecha, como alguém em dois lugares no mesmo dia. O Papirus não julga o texto; ele conta o que você marcou.</p>
              <StepScreen n={3} />
            </li>
          </ol>
        </section>
        </div>

        <div className="lp-zone lp-zone-mundo">
        <section className="lp-section lp-world" id="mundo" aria-labelledby="mundo-titulo">
          <div className="lp-world-copy">
            <p className="lp-eyebrow">
              <span className="lp-num">02</span> <Globe size={14} aria-hidden="true" /> Mundo · para quem constrói
            </p>
            <h2 id="mundo-titulo">O mundo cresce junto com a história.</h2>
            <p className="lp-lede">Cada universo tem o seu mundo: fichas, ligações, linha do tempo e mapas. Comece no Simples e abra o Completo quando quiser; nada se perde. Para ver tudo pronto, abra o exemplo: “O Mágico de Oz” inteiro, com os quatro países no mapa.</p>
            {/* Quatro à vista; o resto num “ver mais” (antes era uma parede de dez itens). */}
            <ul className="lp-checks">
              {WORLD.slice(0, 4).map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <Icon size={18} aria-hidden="true" />
                  <span>
                    <strong>{title}:</strong> {text}
                  </span>
                </li>
              ))}
            </ul>
            {WORLD.length > 4 && (
              <details className="lp-more">
                <summary>Mais {WORLD.length - 4} coisas do Mundo</summary>
                <ul className="lp-checks">
                  {WORLD.slice(4).map(({ icon: Icon, title, text }) => (
                    <li key={title}>
                      <Icon size={18} aria-hidden="true" />
                      <span>
                        <strong>{title}:</strong> {text}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
          <WikiDemo />
        </section>
        <QuadrosDemo />
        </div>

        <div className="lp-zone lp-zone-livro">
        <section className="lp-section lp-world lp-world-livro" id="livro" aria-labelledby="livro-titulo">
          <BookDemo />
          <div className="lp-world-copy">
            <p className="lp-eyebrow">
              <span className="lp-num">03</span> <Printer size={14} aria-hidden="true" /> Livro · para quem publica
            </p>
            <h2 id="livro-titulo">Do manuscrito ao livro na mão.</h2>
            <p className="lp-lede">O livro aparece em 3D, com a sua capa e a lombada do tamanho certo. Folheie as páginas como vão sair, duas lado a lado, antes de baixar.</p>
            <ul className="lp-checks">
              {BOOK.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <Icon size={18} aria-hidden="true" />
                  <span>
                    <strong>{title}:</strong> {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
        </div>

        <section className="lp-band lp-mesa" id="mestrar" aria-labelledby="mestrar-titulo">
          <div className="lp-band-inner">
            <div className="lp-band-copy">
              <p className="lp-eyebrow">
                <span className="lp-num">04</span> <Dices size={14} aria-hidden="true" /> Mesa de RPG · para quem mestra
              </p>
              <h2 id="mestrar-titulo">O mesmo mundo, agora na mesa.</h2>
              <p className="lp-lede">
                O RPG de verdade acontece na mesa, com dados de verdade. O Papirus é o ajudante: o mestre ganha um escudo, com o roteiro da sessão e o palco do que está acontecendo; cada jogador ganha o cartão do personagem no celular.
              </p>
              {/* Quatro à vista; o resto num “ver mais” (era uma parede de sete itens). */}
              <ul className="lp-checks">
                <li>
                  <Dices size={18} aria-hidden="true" /> Role os seus dados e diga o que saiu: o app soma o bônus, vê o crítico e calcula o dano. Esqueceu os dados? Ele rola.
                </li>
                <li>
                  <NotebookPen size={18} aria-hidden="true" /> O escudo do mestre: início forte, cenas para riscar e segredos para revelar num toque; a cena atual e os relógios aparecem no celular de todos
                </li>
                <li>
                  <Swords size={18} aria-hidden="true" /> Combate com fila de turnos e três jeitos de iniciativa: clássica, por lados ou pipoca (quem agiu escolhe o próximo, pelo celular). O app diz se o ataque acerta pela Defesa e tira o dano da vida
                </li>
                <li>
                  <Smartphone size={18} aria-hidden="true" /> O cartão do jogador: vida, defesa e ataques a um toque. Na vez dele, os ataques aparecem à mão, e no Android o celular também vibra
                </li>
              </ul>
              <details className="lp-more">
                <summary>Mais 6 coisas da Mesa</summary>
                <ul className="lp-checks">
                <li>
                  <Palette size={18} aria-hidden="true" /> Cada mesa com o clima do gênero, escolhido pelo mestre; cada jogador escolhe claro ou escuro
                </li>
                <li>
                  <Radio size={18} aria-hidden="true" /> Mesa ao vivo: cada jogador rola pela própria ficha no celular, e a mesa toda vê. Revelações, mapa e a vez no combate chegam na hora
                </li>
                <li>
                  <Smartphone size={18} aria-hidden="true" /> Convite por link ou QR code: ninguém precisa de conta, nem o mestre
                </li>
                <li>
                  <MapIcon size={18} aria-hidden="true" /> Um tabuleiro em grade para a luta, com o chão da cena e uma peça para cada um
                </li>
                <li>
                  <ImageIcon size={18} aria-hidden="true" /> A cena numa TV ou tela grande, só com o que os jogadores podem saber, e som de ambiente
                </li>
                <li>
                  <EyeOff size={18} aria-hidden="true" /> Segredos ficam com você; uma mentira aparece só como “segundo fulano”
                </li>
                </ul>
              </details>
              <p className="lp-systems">d20 com modificador · d20 direto · vários d20 · porcentagem (d100) · parada de dados · ou as suas regras</p>
              <ul className="lp-themes" aria-label="Temas da mesa">
                {MESA_THEMES.map((t) => (
                  <li key={t.id} style={{ '--t-bg': t.dark[0], '--t-card': t.dark[1], '--t-accent': t.dark[2] } as React.CSSProperties}>
                    <span className="lp-theme-dot" aria-hidden="true" />
                    <span>
                      <strong>{t.name}</strong> {t.genre}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="lp-band-demo">
            <MesaDemo />
          </div>
        </section>

        <section className="lp-oficina-band" id="oficina" aria-labelledby="oficina-titulo">
          <div className="lp-section lp-oficina">
          <div className="lp-oficina-copy">
            <p className="lp-eyebrow">
              <span className="lp-num">05</span> <GraduationCap size={14} aria-hidden="true" /> Oficina · para aprender
            </p>
            <h2 id="oficina-titulo">Aprenda escrevendo. Um pouco por dia.</h2>
            <p className="lp-lede">Cada guia vira uma trilha curta: ler uma técnica em um minuto, escrever dez com o relógio e olhar o que escreveu, com contas e perguntas. Tem imitação de Machado de Assis e de O Mágico de Oz, um caderno com tudo o que você treinou e trilhas para quem mestra.</p>
            <ul className="lp-shelf" aria-label="Guias da Oficina">
              {SHELF.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
          <IdeaDemo />
          </div>
        </section>

        <div className="lp-zone lp-zone-telas">
        <section className="lp-section lp-inside" id="telas" aria-labelledby="telas-titulo">
          <p className="lp-eyebrow">Por dentro</p>
          <h2 id="telas-titulo">Veja como é usar, setor por setor.</h2>
          <p className="lp-lede">A Escrita, a Mesa e a Oficina por dentro. Escolha uma.</p>
          <ScreensShowcase />
        </section>
        </div>

        <div className="lp-zone lp-zone-amigos">
        <section className="lp-section" id="juntos" aria-labelledby="juntos-titulo">
          <p className="lp-eyebrow">
            <Users size={14} aria-hidden="true" /> Com os amigos
          </p>
          <h2 id="juntos-titulo">Escrever é sozinho. Ler pode ser junto.</h2>
          <p className="lp-lede">Com uma conta (opcional), você ganha um perfil, adiciona amigos e decide, livro por livro, quem vê e se dá para ler ali mesmo. Mostrar livros no perfil é para quem tem 16 anos ou mais.</p>
          <div className="lp-together-wrap">
            <div>
              <FeatureCards items={TOGETHER.slice(0, 4)} className="lp-together" />
              <details className="lp-more">
                <summary>Mais {TOGETHER.length - 4} coisas com os amigos</summary>
                <FeatureCards items={TOGETHER.slice(4)} className="lp-together" />
              </details>
            </div>
            <FriendsPhone />
          </div>
        </section>
        </div>

        <div className="lp-zone lp-zone-tudo">
        <section className="lp-section" aria-labelledby="tudo-titulo">
          <h2 id="tudo-titulo">Tudo o que um mundo precisa</h2>
          {/* Quatro à vista; o resto num “ver mais” (no celular eram quatorze cartões, três telas e meia). */}
          <FeatureCards items={FEATURES.slice(0, 4)} />
          <details className="lp-more">
            <summary>Mais {FEATURES.length - 4} coisas que ele faz</summary>
            <FeatureCards items={FEATURES.slice(4)} />
          </details>
        </section>
        </div>

        <div className="lp-zone lp-zone-principios">
        <section className="lp-section lp-principles" id="principios" aria-labelledby="principios-titulo">
          <p className="lp-eyebrow">Princípios</p>
          <h2 id="principios-titulo">O mundo é seu. O Papirus só ajuda.</h2>
          <div className="lp-principle-list">
            <blockquote>
              <p>Nada é obrigatório.</p>
              <span>Escreva sem criar uma ficha sequer. Esconda do menu o que você não usa. O destaque dos nomes, a margem e as perguntas podem ser desligados.</span>
            </blockquote>
            <blockquote>
              <p>Nada vira canon sem você.</p>
              <span>O Papirus sugere e pergunta. Contradições podem ser propositais: mistério, magia ou mentira de personagem.</span>
            </blockquote>
            <blockquote>
              <p>Seu texto fica guardado enquanto você escreve.</p>
              <span>Sem conta, ele mora só neste aparelho: baixe uma cópia de vez em quando (no iPhone, o Safari pode apagar o que passa 7 dias sem abrir). Com conta, o Papirus junta o que você fez em dois aparelhos e pergunta quando o mesmo trecho mudou nos dois.</span>
            </blockquote>
            <blockquote>
              <p>Seus dados são seus.</p>
              <span>Sem conta, tudo fica no seu navegador. Baixe o backup ou, no Chrome e no Edge do computador, salve numa pasta. Só vai para o servidor o que você põe na conta, manda por link ou mostra na mesa ao vivo.</span>
            </blockquote>
          </div>
        </section>
        </div>

        <div className="lp-zone lp-zone-final lp-noite">
        <section className="lp-final" aria-labelledby="final-titulo">
          <img className="lp-final-map" src={OZ_MAP} alt="" aria-hidden="true" loading="lazy" />
          <h2 id="final-titulo">Abra o caderno.</h2>
          <p>Dê um nome ao seu mundo e comece a escrever.</p>
          <div className="lp-ctas">
            <a className="btn btn-primary btn-lg" href={APP}>
              {primary} <ArrowRight size={18} />
            </a>
            <a className="btn btn-ghost btn-lg" href={`${APP}?exemplo`}>
              <Sparkles size={18} /> Ver o exemplo
            </a>
          </div>
        </section>
        </div>
      </main>

      <footer className="lp-footer">
        <span className="lp-brand">
          <BrandMark size={20} /> Papirus
        </span>
        <span className="muted small">Feito para escritores e mestres. Versão {__APP_VERSION__}.</span>
        <a className="lp-footer-link" href="privacidade/">
          <ShieldCheck size={16} aria-hidden="true" /> Privacidade e combinados
        </a>
        <a className="lp-footer-link" href="https://github.com/allanpobre/papirus" target="_blank" rel="noreferrer">
          <ExternalLink size={16} aria-hidden="true" /> Código no GitHub
        </a>
      </footer>
    </div>
  )
}

/** As partes da página, para pular direto. */
const PARTS = [
  ['escrever', 'Escrita'],
  ['mundo', 'Mundo'],
  ['livro', 'Livro'],
  ['mestrar', 'Mesa de RPG'],
  ['oficina', 'Oficina'],
  ['juntos', 'Amigos'],
] as const

function FeatureCards({ items, className = '' }: { items: { icon: LucideIcon; title: string; text: string }[]; className?: string }) {
  return (
    <div className={`lp-features ${className}`.trim()}>
      {items.map(({ icon: Icon, title, text }) => (
        <article key={title} className="lp-feature">
          <Icon size={20} aria-hidden="true" />
          <h3>{title}</h3>
          <p>{text}</p>
        </article>
      ))}
    </div>
  )
}

/** As quatro primeiras ficam à vista: o que as outras partes da página não mostram. */
const FEATURES = [
  { icon: BookMarked, title: 'Fichas', text: 'Personagens, lugares, facções e o que mais você inventar, com o papel de cada um na história (protagonista, antagonista…). A ficha é uma página que você edita ali mesmo, e a vazia traz perguntas para começar.' },
  { icon: EyeOff, title: 'Segredos e spoilers', text: 'Trechos secretos nas fichas, fatos falsos com quem os contou e partes que o leitor só vê depois de certa cena.' },
  { icon: BookOpenCheck, title: 'Vários livros num universo', text: 'Uma série inteira no mesmo mundo: escolha em qual livro você está (ou junte alguns) e as telas mostram só ele.' },
  { icon: WifiOff, title: 'Instala e funciona offline', text: 'Vira app no celular e no computador e abre sem internet. Backup em arquivo, numa pasta ou na conta.' },
  { icon: History, title: 'A ficha acompanha a história', text: 'Escolha até onde na história e veja o personagem como está ali: a idade, o nome, o que mudou. “Ver como o leitor” esconde o que ele ainda não descobriu.' },
  { icon: Network, title: 'Ligações', text: 'Quem é filho, rival ou criador de quem, num grafo que você navega cena a cena, sem um nome encostar no outro. Uma ligação pode ter vários nomes.' },
  { icon: CalendarRange, title: 'Linha do tempo', text: 'Eras, eventos e cenas datadas, com um calendário próprio (“12 de Neblina de 359 DC”) e a idade de cada um em cada evento.' },
  { icon: MapIcon, title: 'Mapas', text: 'Suba a imagem do seu mapa e marque os lugares. Revele ao grupo só os marcadores que ele conhece.' },
  { icon: ImageIcon, title: 'Imagens', text: 'Capa do universo, retratos, mapas e imagens nas cenas, encolhidas sozinhas para não pesar.' },
  { icon: Headphones, title: 'Ler e ouvir', text: 'Leia como livro, com um caderno que não dá spoiler, ouça em voz alta ou veja como novela visual, com o rosto de quem fala.' },
  { icon: Printer, title: 'Livro pronto', text: 'Do manuscrito ao livro: revisar, o que os leitores disseram, diagramar e baixar em EPUB ou Word, ou salvar em PDF pela impressão, com a lombada e o molde da capa para a gráfica.' },
  { icon: Target, title: 'Começar sem travar', text: 'O Início abre na cena em que você parou, com a última frase e o bilhete que você deixou para amanhã. Meta do dia (ou a do prazo), a semana e o calendário de escrita.' },
  { icon: MessageSquareText, title: 'Comentários e versões', text: 'Notas presas ao texto e versões de cada cena para comparar e voltar atrás.' },
  { icon: ScrollText, title: 'Perguntar ao mundo (opcional)', text: 'Pergunte à sua lore com IA, usando a sua chave. Ele só lê o que você manda e nunca muda nada.' },
]


const WORLD = [
  { icon: Sprout, title: 'Semente do mundo', text: 'cinco perguntas viram as primeiras fichas.' },
  { icon: History, title: 'Máquina do tempo', text: 'escolha um ano e veja quem mandava, quem vivia e o mapa daquela época.' },
  { icon: MapIcon, title: 'Mapa político', text: 'as regiões pintadas por quem manda nelas.' },
  { icon: ScrollText, title: 'Lendas e documentos', text: 'cartas, profecias e crônicas, ligadas às fichas e às datas.' },
  { icon: Layers, title: 'Efeito dominó', text: '“E se sumir?” mostra o que cai junto quando uma ficha some do mundo.' },
  { icon: Dices, title: 'No jogo', text: 'espécie e cultura dão os bônus na ficha de jogo da mesa.' },
  { icon: FolderInput, title: 'Trazer de outros apps', text: 'Obsidian, Kanka e World Anvil (em teste). Você confere tudo antes de entrar.' },
  { icon: Sparkles, title: 'Universos alternativos', text: 'quem você autorizar cria um AU do seu mundo, sem os segredos; você escolhe o que dele vira canon.' },
  { icon: Globe, title: 'Wiki do mundo', text: 'um site para leitores ou jogadores, em quatro estilos, sem segredos e, se quiser, sem spoiler. Também por link: quem recebe lê no navegador, sem conta.' },
] as const

const BOOK = [
  { icon: BookOpenCheck, title: 'Revisar por onde começar', text: 'o Papirus arruma travessões, aspas e espaços; o resto vem cena a cena.' },
  { icon: MessageSquareText, title: 'O que os leitores disseram', text: 'comentários e reações, capítulo a capítulo.' },
  { icon: Palette, title: 'Diagramar', text: 'letra, tamanho da página e capa, vendo as páginas de verdade.' },
  { icon: Printer, title: 'Baixar', text: 'EPUB, Word e texto num toque, PDF pela janela de impressão e o molde da capa com lombada para a gráfica.' },
] as const

const SHELF = ['Fundamentos', 'Fantasia', 'Ficção científica', 'Mistério', 'Romance', 'Terror', 'Drama e realismo', 'Personagem', 'Estrutura', 'Diálogo', 'Ritmo e tensão', 'Revisão', 'Mestrar', 'Aventuras e vilões', 'Herói e quem o guia', 'Quem complica', 'Formatos de enredo', 'Motivação e falha']

const TOGETHER = [
  { icon: BookOpenCheck, title: 'Estante', text: 'Publique um livro para os amigos (ou para todo mundo) e eles leem direto no navegador.' },
  { icon: Bell, title: 'Novidades', text: 'Quem pôs livro novo na estante, quem bateu a meta, quem pediu amizade.' },
  { icon: Users, title: 'Leitores beta', text: 'Mande um link de leitura e receba comentários presos ao trecho, sem a pessoa criar conta. Na Estante, quem tem conta reage a cada capítulo.' },
  { icon: Trophy, title: 'Desafios', text: 'Uma proposta por dia e desafios entre amigos. Medalhas para quem gosta.' },
  { icon: Flame, title: 'Sequência', text: 'Dias seguidos escrevendo, contados só se você quiser contar.' },
  { icon: Trophy, title: 'Placar dos treinos', text: 'Entre amigos ou de todo mundo, na semana ou no mês. Só números: o texto nunca aparece.' },
]

/** O gerador de ideias da Oficina, para experimentar aqui mesmo. */
function IdeaDemo() {
  const [mode, setMode] = useState<IdeaMode>('escrita')
  const [idea, setIdea] = useState(() => rollIdea('escrita'))
  const [n, setN] = useState(0)
  const roll = (m: IdeaMode = mode) => {
    setIdea(rollIdea(m))
    setN((x) => x + 1)
  }
  return (
    <figure className="lp-idea" aria-label="Gerador de ideias da Oficina">
      <div className="lp-idea-top">
        <span>
          <Sparkles size={16} aria-hidden="true" /> Gerador de ideias
        </span>
        <span className="lp-idea-modes" role="radiogroup" aria-label="Ideia para">
          {(
            [
              ['escrita', 'Escrever'],
              ['mesa', 'Mesa'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => {
                setMode(m)
                roll(m)
              }}
            >
              {label}
            </button>
          ))}
        </span>
      </div>
      <dl key={n} aria-live="polite">
        {idea.parts.map((p, i) => (
          <div key={p.label} style={{ '--i': i } as React.CSSProperties}>
            <dt>{p.label}</dt>
            <dd>{p.text}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="btn btn-primary" onClick={() => roll()}>
        <Dices size={16} key={n} className={n ? 'lp-dice' : undefined} /> Sortear outra
      </button>
    </figure>
  )
}

type Seg = { t: string; kind?: 'name' | 'fact' }

/** O texto da cena de exemplo, em pedaços: nomes que o Papirus reconhece e o trecho que vira fato. */
const SCENE: Seg[][] = [
  [{ t: 'Era noite em ' }, { t: 'Ostria', kind: 'name' }, { t: ' quando o homem pálido desceu do navio. ' }, { t: 'Kael', kind: 'name' }, { t: ' o viu primeiro, da sombra das redes.' }],
  [{ t: 'Mais tarde, na taverna, ' }, { t: 'Mira', kind: 'name' }, { t: ' jurou que ele tinha ' }, { t: 'olhos cinzentos', kind: 'fact' }, { t: '.' }],
]
const TOTAL = SCENE.flat().reduce((n, s) => n + s.t.length, 0)
/** Onde cada pedaço começa no texto todo. */
const STARTS: number[][] = (() => {
  let at = 0
  return SCENE.map((para) =>
    para.map((seg) => {
      const start = at
      at += seg.t.length
      return start
    }),
  )
})()
/** Os três exemplos, prontos para abrir (a vitrine: o World Anvil mostra imagens; aqui, o mundo abre de verdade). */
const SAMPLES: { id: string; name: string; by: string; genre: string; text: string; href: string; read?: string; map: string }[] = [
  { id: 'oz', name: 'Terra de Oz', by: '“O Mágico de Oz”, de L. Frank Baum (1900)', genre: 'Fantasia clássica', text: 'O livro inteiro, os quatro países no mapa, povos, segredos e uma Mesa pronta para jogar.', href: `${APP}?exemplo`, read: `${APP}?exemplo&ler`, map: OZ_MAP },
  { id: 'alienista', name: 'O Alienista', by: 'Machado de Assis (1882)', genre: 'Clássico brasileiro', text: 'Itaguaí, a Casa Verde e quem é louco, ficha por ficha, com alguns segredos e quem já sabe deles.', href: `${APP}?exemplo=alienista`, map: ITAGUAI_MAP },
  { id: 'ostria', name: 'As Cinzas de Ostria', by: 'Um mundo de fantasia feito no Papirus', genre: 'Fantasia de intriga', text: 'Um reino em ruínas, um estranho pálido e uma herdeira: segredos, mapa político e ligações que mudam com o tempo.', href: `${APP}?exemplo=ostria`, map: OSTRIA_MAP },
]

/** A palavra que troca no título (escrito, jogado, mapeado, lido); parada para quem pede menos movimento. */
const ROTATING = ['escrito', 'jogado', 'mapeado', 'lido']
function RotatingWord() {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (calm()) return
    const t = setInterval(() => setI((n) => (n + 1) % ROTATING.length), 2200)
    return () => clearInterval(t)
  }, [])
  return (
    <>
      <span className="sr-only">escrito, jogado, mapeado e lido</span>
      <em className="lp-rotating" aria-hidden="true">
        {ROTATING.map((w, n) => (
          <span key={w} className={n === i ? 'is-on' : ''}>
            {w}
          </span>
        ))}
      </em>
    </>
  )
}

const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A página de manuscrito se escreve sozinha: os nomes conhecidos ganham o sublinhado
 * quando terminam de ser digitados, o trecho vira fato e as fichas chegam na margem.
 * O texto inteiro já está na página desde o início (só transparente), então nada pula.
 */
function Manuscript() {
  const [typed, setTyped] = useState(() => (calm() ? TOTAL : 0))
  const [phase, setPhase] = useState<'escrevendo' | 'fato' | 'fichas'>(() => (calm() ? 'fichas' : 'escrevendo'))

  useEffect(() => {
    if (typed >= TOTAL) return
    const t = setTimeout(() => setTyped((n) => Math.min(TOTAL, n + 1)), typed === 0 ? 700 : 26)
    return () => clearTimeout(t)
  }, [typed])

  useEffect(() => {
    if (typed < TOTAL || phase === 'fichas') return
    const t = setTimeout(() => setPhase((p) => (p === 'escrevendo' ? 'fato' : 'fichas')), phase === 'escrevendo' ? 450 : 650)
    return () => clearTimeout(t)
  }, [typed, phase])

  const render = (seg: Seg, start: number, key: number) => {
    const shown = Math.max(0, Math.min(seg.t.length, typed - start))
    const done = shown === seg.t.length
    // O cursor fica no pedaço que está sendo digitado.
    const caret = typed < TOTAL && typed >= start && typed < start + seg.t.length
    const inner = (
      <>
        {seg.t.slice(0, shown)}
        {caret && <span className="lp-caret" aria-hidden="true" />}
        <span className="lp-ghost">{seg.t.slice(shown)}</span>
      </>
    )
    if (seg.kind === 'name') return <span key={key} className={`lp-name${done ? ' is-on' : ''}`}>{inner}</span>
    if (seg.kind === 'fact') return <mark key={key} className={`lp-fact${phase !== 'escrevendo' ? ' is-on' : ''}`}>{inner}</mark>
    return <span key={key}>{inner}</span>
  }

  return (
    <figure className={`lp-page lp-${phase}`} aria-label="Exemplo: uma cena com nomes reconhecidos, um fato guardado e o que o grupo da mesa sabe">
      <div className="lp-sheet">
        <p className="lp-scene">A chegada · 12 de Neblina de 359 DC</p>
        {SCENE.map((para, i) => (
          <p key={i}>{para.map((seg, j) => render(seg, STARTS[i][j], j))}</p>
        ))}
      </div>
      <aside className="lp-cards" aria-hidden="true">
        <p className="lp-card">
          <strong>Kael</strong>
          <span>Personagem · aparece em 3 cenas</span>
        </p>
        <p className="lp-card lp-card-fact">
          <strong>Fato guardado</strong>
          <span>Vaelor tem olhos cinzentos, segundo Mira</span>
        </p>
      </aside>
    </figure>
  )
}
