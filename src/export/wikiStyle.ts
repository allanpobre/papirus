import type { WikiSettings } from '../model/schema'
import { coverSeed } from '../ui/coverLook'

/*
 * A aparência do site da wiki: as cores de cada estilo e o CSS. O conteúdo é montado em `wiki.ts`, o comportamento em
 * `wikiScript.ts`. Tudo vai dentro do mesmo arquivo, que abre sem internet.
 */
export type WikiStyle = NonNullable<WikiSettings['style']>
export type WikiFont = NonNullable<WikiSettings['font']>

/** As cores dos tipos (as tintas antigas do app, no claro): fundo da inicial de quem não tem retrato. */
const KIND_TONES: Record<string, string> = {
  personagem: '#8f5a14',
  lugar: '#2c6475',
  reino: '#5b4d8c',
  faccao: '#9a3533',
  cultura: '#9a521c',
  religiao: '#6d4383',
  magia: '#8a3a66',
  artefato: '#7a6110',
  especie: '#4d6a28',
  conceito: '#5e5650',
  documento: '#7a4f2f',
}
const FACE_TONES = ['#8e3b46', '#2f6f8f', '#6a4c93', '#3d7a4a', '#a0522d', '#5b6b2f']

/** A cor da inicial: uma para cada pessoa, a do tipo para o resto (como no app). */
export function toneOf(id: string, kind: string): string {
  if (kind !== 'personagem') return KIND_TONES[kind] ?? '#5e5650'
  return FACE_TONES[coverSeed(id) % FACE_TONES.length]!
}

const SANS = "'Wiki Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif"
/** A letra do texto e a dos títulos. As famílias "Wiki …" vão embutidas no arquivo (`views/wikiFonts.ts`). */
function letters(font: WikiFont, style: WikiStyle): { text: string; title: string } {
  if (font === 'sem-serifa') return { text: SANS, title: SANS }
  const title = style === 'pergaminho' ? "'Wiki Pergaminho','Trajan Pro',Georgia,serif" : style === 'moderno' ? SANS : "'Wiki Titulo',Georgia,'Iowan Old Style',serif"
  return { text: font === 'livro' ? "'Wiki Livro','Palatino Linotype',Palatino,Georgia,serif" : "'Wiki Texto',Georgia,'Iowan Old Style',serif", title }
}

/** Variáveis de cor e enfeites de cada estilo. Clássico e Moderno seguem o claro/escuro do aparelho. */
function look(style: WikiStyle): { vars: string; dark: string; extra: string } {
  const accentLight = '--accent:color-mix(in srgb,var(--tone) 85%,#000);--soft:color-mix(in srgb,var(--tone) 8%,var(--paper));--ink-soft:color-mix(in srgb,var(--ink) 80%,var(--paper))'
  const accentDark = '--accent:color-mix(in srgb,var(--tone) 45%,#fff);--soft:color-mix(in srgb,var(--tone) 16%,var(--paper));--ink-soft:color-mix(in srgb,var(--ink) 85%,var(--paper))'
  const night = '--hero:color-mix(in srgb,var(--tone) 42%,#0d1118);--hero-2:#0d1118'
  switch (style) {
    case 'moderno':
      return {
        vars: `--bg:#f3f5f7;--paper:#fff;--ink:#1b1f24;--muted:#5c6570;--line:#e1e5ea;--radius:16px;--shadow:0 1px 2px rgb(0 0 0/.04);--hero:var(--tone);--hero-2:color-mix(in srgb,var(--tone) 45%,#000);${accentLight}`,
        dark: `--bg:#111417;--paper:#191d21;--ink:#e6e9ec;--muted:#98a1aa;--line:#2a3036;${accentDark}`,
        extra: '.estilo-moderno :is(.hero h1,.entry h2,.titulo,.group){font-weight:700;letter-spacing:-.025em}.estilo-moderno :is(.thumb,.bar .home,main strong){font-weight:650}.estilo-moderno .group span{font-weight:400}',
      }
    case 'pergaminho':
      return {
        vars: `--bg:#e3d3ad;--paper:#f3e7c9;--ink:#3a2817;--muted:#6f5535;--line:#c9b285;--radius:5px;--shadow:0 10px 30px -18px rgb(60 40 10/.5);--hero:#5a3d20;--hero-2:#2a1b0d;--accent:color-mix(in srgb,var(--tone) 60%,#3a2817);--soft:color-mix(in srgb,#c9b285 30%,var(--paper));--ink-soft:#4e3820`,
        dark: '',
        extra:
          '.estilo-pergaminho{background-image:radial-gradient(circle at 20% 10%,rgb(255 255 255/.25),transparent 40%),radial-gradient(circle at 80% 90%,rgb(120 80 30/.18),transparent 45%)}.estilo-pergaminho .entry{border:3px double var(--line)}.estilo-pergaminho .hero-bg{filter:sepia(.7)}.estilo-pergaminho .hero h1::after{content:"✦ ❦ ✦";display:block;margin-top:12px;font-size:1.1rem;opacity:.7}.estilo-pergaminho :is(.card,.quem,.assunto){background:color-mix(in srgb,var(--paper) 80%,transparent)}',
      }
    case 'noturno':
      return {
        vars: `--bg:#0d1013;--paper:#151a1f;--ink:#e4e7ea;--muted:#97a0a9;--line:#262c33;--radius:14px;--shadow:none;--hero:color-mix(in srgb,var(--tone) 50%,#0d1013);--hero-2:#0d1013;${accentDark}`,
        dark: '',
        extra: '',
      }
    default:
      return {
        vars: `--bg:#f4efe6;--paper:#fffdf8;--ink:#2a2520;--muted:#6f675b;--line:#e2d9c8;--radius:10px;--shadow:0 1px 0 rgb(0 0 0/.03),0 14px 34px -26px rgb(60 40 20/.45);${night};${accentLight}`,
        dark: `--bg:#15130f;--paper:#1e1b16;--ink:#ece6da;--muted:#a89f90;--line:#38332a;${accentDark}`,
        extra: '',
      }
  }
}

export function wikiCss({ tone, font, style }: { tone: string; font: WikiFont; style: WikiStyle }): string {
  const l = look(style)
  const f = letters(font, style)
  return `:root{color-scheme:${style === 'noturno' ? 'dark' : l.dark ? 'light dark' : 'light'};--tone:${tone};--font:${f.text};--titulo:${f.title};--sans:${SANS};${l.vars}}
${l.dark ? `@media (prefers-color-scheme:dark){:root{${l.dark}}}` : ''}
${BASE}
${font === 'livro' ? '.entry .texto p{text-align:justify;hyphens:auto}.entry .texto p+p{text-indent:1.4em;margin-top:-.6em}' : ''}
${l.extra}`
}

const BASE = `*{box-sizing:border-box}html{scroll-padding-top:76px;-webkit-text-size-adjust:100%}
body{margin:0;background-color:var(--bg);color:var(--ink);font:17px/1.65 var(--font);overflow-wrap:break-word}
a{color:var(--accent);text-decoration-thickness:1px;text-underline-offset:3px;text-decoration-color:color-mix(in srgb,currentColor 40%,transparent)}a:hover{text-decoration-color:currentColor}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}h1:focus,h2:focus{outline:none}
button{font:600 14px var(--sans);cursor:pointer}
.bar{position:sticky;top:0;z-index:20;display:flex;gap:10px;align-items:center;padding:10px 20px;background:var(--paper);border-bottom:1px solid var(--line);font-family:var(--sans)}
.bar .home{color:var(--ink);text-decoration:none;font:400 1.15rem/1.2 var(--titulo);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0}
.bar .home-short{display:none}
.bar input{flex:0 1 320px;min-width:0;min-height:40px;padding:8px 16px;border:1px solid var(--line);border-radius:999px;background:var(--bg);color:var(--ink);font:15px var(--sans)}
.bar button{min-height:40px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--ink);white-space:nowrap}.bar #menu{display:none}
.bar button:hover{border-color:var(--accent);color:var(--accent)}
.wrap{display:grid;grid-template-columns:220px minmax(0,1fr);gap:36px;max-width:1240px;margin:0 auto;padding:24px 20px 56px}
nav#indice{position:sticky;top:84px;align-self:start;max-height:calc(100vh - 100px);overflow:auto;font:14px/1.4 var(--sans)}
nav#indice ul{list-style:none;margin:0;padding:0}nav#indice a{display:block;padding:7px 10px;border-radius:8px;text-decoration:none;color:var(--ink)}
nav#indice a:hover{color:var(--accent)}nav#indice a[aria-current]{background:var(--soft);color:var(--accent);font-weight:600}
nav#indice details{border-top:1px solid var(--line)}nav#indice summary{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 10px;cursor:pointer;font-weight:600;list-style:none}nav#indice summary::-webkit-details-marker{display:none}
nav#indice summary span{color:var(--muted);font-weight:400;font-size:12px}nav#indice details[open]{padding-bottom:8px}nav#indice details a{padding:5px 10px 5px 18px}nav#indice ul+details{margin-top:8px}
main{min-width:0}
.kicker,.kind,h3,.rotulo{font-family:var(--sans)}
.titulo{margin:0;font:400 1.55rem/1.2 var(--titulo)}
.linha-titulo{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:38px 0 14px}.linha-titulo a{font:600 14px var(--sans);white-space:nowrap}
.thumb{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--k,var(--tone)) 50% 22%/cover no-repeat;color:#fff;font:400 20px/1 var(--titulo);overflow:hidden;box-shadow:0 0 0 1px var(--line)}
.hero{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:10px;min-height:min(440px,62vh);padding:48px 44px 40px;color:#fff;background:radial-gradient(120% 130% at 85% 0%,var(--hero),var(--hero-2) 75%);border-radius:calc(var(--radius) * 1.3)}
.hero-bg{position:absolute;inset:0;z-index:-2;background:center/cover no-repeat}.hero.com-fundo::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,color-mix(in srgb,var(--hero-2) 38%,transparent),color-mix(in srgb,var(--hero-2) 82%,transparent) 48%,var(--hero-2))}
.hero.com-capa{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:32px}.hero-texto{display:flex;flex-direction:column;gap:10px;min-width:0}
.hero-cover{width:210px;max-height:320px;object-fit:cover;border-radius:4px 8px 8px 4px;box-shadow:0 24px 44px -18px rgb(0 0 0/.8)}
.kicker{margin:0;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:rgb(255 255 255/.86)}
.hero h1{margin:0;font:400 clamp(2.3rem,6vw,4rem)/1.04 var(--titulo);letter-spacing:-.015em;text-wrap:balance}
.hero p{margin:0;max-width:62ch}.hero .intro{color:rgb(255 255 255/.92)}.hero .intro a{color:#fff}.hero .por{font:15px var(--sans);color:rgb(255 255 255/.86)}
.acoes{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}.acoes a,.acoes button{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;font:600 15px var(--sans);text-decoration:none}
.acoes a{background:#fff;color:#16181d}.acoes button{border:1px solid rgb(255 255 255/.55);background:rgb(0 0 0/.2);color:#fff}.acoes :focus-visible{outline-color:#fff}
.gente{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.rosto{position:relative;display:flex;align-items:flex-end;aspect-ratio:3/4;border-radius:var(--radius);overflow:hidden;color:#fff;text-decoration:none;isolation:isolate}
.rosto .thumb{position:absolute;inset:0;z-index:-2;width:100%;height:100%;border-radius:0;font-size:5rem;transition:transform .35s}.rosto:hover .thumb{transform:scale(1.04)}
.gente.sem-fotos .rosto{aspect-ratio:6/5}.gente.sem-fotos .thumb{padding-bottom:28%;font-size:3.4rem}.rosto::after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,transparent 30%,rgb(8 10 14/.78) 66%,rgb(8 10 14/.94))}
.rosto>span:last-child{padding:12px}.rosto strong{display:block;font:400 1.15rem/1.2 var(--titulo)}.rosto small{display:block;margin-top:2px;font:13px/1.35 var(--sans);color:rgb(255 255 255/.9)}
.duas{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px}.duas>.linha-titulo{margin-top:38px}
.painel{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);overflow:hidden;color:var(--ink);text-decoration:none;margin-top:38px}
.painel-mapa{flex:1;min-height:210px;background:var(--soft) center/cover no-repeat}.painel-rodape{padding:14px 18px;font-family:var(--sans);font-size:14px;color:var(--muted)}.painel-rodape strong{display:block;font:400 1.25rem/1.3 var(--titulo);color:var(--ink)}
a.painel:hover{border-color:var(--accent)}.painel .marcos{list-style:none;margin:0;padding:4px 18px 16px}.painel .marcos li{display:grid;grid-template-columns:92px 1fr;gap:10px;padding:9px 0;border-top:1px solid var(--line);line-height:1.4}.painel .marcos li:first-child{border-top:0}
.painel-topo{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:14px 18px 6px}.painel-topo strong{font:400 1.25rem/1.3 var(--titulo)}.painel-topo a{font:600 14px var(--sans);white-space:nowrap}
.assuntos{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.assunto{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:76px;padding:12px 16px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);color:var(--ink);text-decoration:none}
.assunto:hover,.card:hover,a.quem:hover{border-color:var(--accent)}.assunto strong{display:block;font:400 1.1rem/1.25 var(--titulo)}.assunto small{font:13px var(--sans);color:var(--muted)}
.caras{display:flex;flex:none}.caras .thumb{width:34px;height:34px;font-size:14px;border:2px solid var(--paper)}.caras .thumb+.thumb{margin-left:-12px}
.group{margin:0 0 18px;font:400 clamp(1.9rem,4vw,2.5rem)/1.1 var(--titulo)}.group span{font:400 15px var(--sans);color:var(--muted);margin-left:8px;letter-spacing:0}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.card{display:flex;gap:14px;align-items:center;padding:14px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);text-decoration:none;color:var(--ink)}
.card .thumb{width:60px;height:60px;font-size:24px}.card strong{display:block;font:400 1.12rem/1.25 var(--titulo)}.card small{display:block;color:var(--muted);font:13.5px/1.4 var(--sans);margin-top:3px}.card small b{color:var(--accent);font-weight:600}
.migalhas{display:flex;flex-wrap:wrap;gap:4px 8px;margin:0 0 12px;font:14px var(--sans);color:var(--muted)}.migalhas a{color:var(--muted)}
.entry{background:var(--paper);border:1px solid var(--line);border-radius:calc(var(--radius) * 1.3);padding:32px 40px;margin-bottom:20px;box-shadow:var(--shadow)}
.topo{display:flex;flex-direction:row-reverse;gap:32px;align-items:flex-start;justify-content:space-between}.topo-texto{min-width:0;flex:1}
.entry h2{margin:0;font:400 clamp(2rem,4.6vw,3rem)/1.06 var(--titulo);letter-spacing:-.01em;text-wrap:balance}
.kind{margin:0 0 8px;color:var(--accent);font-size:13px;font-weight:600}
.aliases{color:var(--muted);font:15px/1.5 var(--sans);margin:.5rem 0 0}.summary{margin:16px 0 0;font-size:1.25rem;line-height:1.5;color:var(--ink-soft)}
.portrait{flex:none;display:block;width:230px;aspect-ratio:4/5;object-fit:cover;object-position:50% 22%;border-radius:var(--radius);background:var(--soft)}
.paisagem{flex-direction:column;gap:22px}.paisagem .portrait{width:100%;aspect-ratio:auto;height:min(340px,46vh);object-position:center}.paisagem .topo-texto{width:100%}
.corpo{display:flow-root;margin-top:22px}
.infobox{float:right;width:290px;margin:4px 0 18px 30px;border:1px solid var(--line);border-radius:var(--radius);background:var(--soft);overflow:hidden;font-family:var(--sans);font-size:15px;line-height:1.45}
.infobox dl{margin:0;padding:4px 16px}.infobox dl>div{padding:10px 0;border-top:1px solid color-mix(in srgb,var(--accent) 16%,transparent)}.infobox dl>div:first-child{border-top:0}
dt{color:var(--muted);font-size:13px}dd{margin:0}.meta{color:var(--muted);font:14px/1.5 var(--sans);margin:0;padding:10px 16px}.infobox dl+.meta{border-top:1px solid color-mix(in srgb,var(--accent) 16%,transparent)}
.mini{position:relative;display:block;width:100%;background-repeat:no-repeat}.mini::after{content:'';position:absolute;left:var(--x);top:var(--y);width:16px;height:16px;transform:translate(-50%,-50%);border-radius:50%;background:var(--tone);border:3px solid #fff;box-shadow:0 1px 5px rgb(0 0 0/.6)}
.texto p{margin:0 0 1em;max-width:68ch}
h3{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:650;color:var(--ink);margin:30px 0 12px;clear:none}
ul{margin:0;padding-left:1.2rem}li{margin:.3rem 0}.when{color:var(--muted);font:14px var(--sans);margin-right:6px}
.quens{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:10px}
.quem{display:flex;gap:12px;align-items:center;min-height:68px;padding:10px 12px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);color:var(--ink);text-decoration:none;line-height:1.35}
.quem .thumb{width:46px;height:46px;font-size:18px}.quem strong{display:block;font:400 1.05rem/1.25 var(--titulo)}.quem small{display:block;font:13.5px/1.35 var(--sans);color:var(--muted)}
.frases{margin-top:12px}.sabe{list-style:none;padding:0}.sabe li{padding:9px 0 9px 16px;margin:0;border-left:3px solid var(--line)}.sabe li+li{margin-top:6px}
.doc-text{margin:6px 0;padding:6px 0 6px 22px;border-left:3px solid var(--accent);font-style:italic;font-size:1.1rem}.doc-text p{margin:0 0 .9em}
.timeline{list-style:none;padding:0;margin:20px 0 0}.timeline li{position:relative;display:grid;grid-template-columns:120px minmax(0,1fr);gap:0 34px;padding:0 0 24px;margin:0}
.timeline li::before{content:'';position:absolute;left:133px;top:7px;bottom:-7px;width:2px;background:var(--line)}.timeline li:last-child::before{display:none}
.timeline li::after{content:'';position:absolute;left:128px;top:7px;width:12px;height:12px;border-radius:50%;background:var(--paper);border:3px solid var(--accent)}
.timeline .when{grid-row:1/4;margin:0;text-align:right;color:var(--ink);font-weight:600;line-height:1.7}.timeline li>div{min-width:0}.timeline strong{font:400 1.15rem/1.35 var(--titulo)}.timeline p{margin:4px 0 0}.because{color:var(--muted);font:14px var(--sans)}.timeline .caras{margin-top:8px}
.curta li{grid-template-columns:auto 1fr}
.pager{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:34px;padding-top:12px;border-top:1px solid var(--line);font:14px var(--sans)}.pager a{text-decoration:none;padding:10px 0}
.citam{display:flex;flex-wrap:wrap;gap:8px}.citam a{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:3px 14px 3px 4px;border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none;font:14px var(--sans)}.citam a:hover{border-color:var(--accent)}.citam .thumb{width:32px;height:32px;font-size:14px}
.power-levels{padding-left:0;list-style:none}.power-levels>li{margin:0 0 12px}.dict{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;margin:0}.dict dt{font:italic 600 1rem var(--font);color:var(--ink)}
.mapa-topo{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:22px 0 10px}.mapa-topo strong{font:400 1.3rem/1.2 var(--titulo)}.mapa-topo button{min-height:40px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--ink)}
.map{margin:0}.mapa-rolagem{overflow:auto;border-radius:var(--radius);border:1px solid var(--line);max-height:82vh}.map-box{position:relative;overflow:hidden}.map-box>img{display:block;width:100%;height:auto}
.map.grande .map-box{width:200%}
.regions,.roads{position:absolute;inset:0;width:100%;height:100%}.regions polygon{fill:color-mix(in srgb,var(--r) 30%,transparent);stroke:var(--r);stroke-width:2;vector-effect:non-scaling-stroke}
.roads line{stroke:#a8432a;stroke-width:3;stroke-linecap:round;opacity:.85}.roads .road-trilha{stroke-dasharray:2 6}.roads .road-rio{stroke:#2f6fa8}.roads .road-mar{stroke:#1f5d8c;stroke-dasharray:10 7}
.road-days{position:absolute;transform:translate(-50%,-50%);padding:1px 7px;border-radius:999px;background:#a8432a;color:#fff;font:700 12px var(--sans);white-space:nowrap}
.region{position:absolute;transform:translate(-50%,-50%);padding:2px 9px;border-radius:999px;background:rgb(10 12 16/.7);color:#fff;font:600 13px var(--sans);text-decoration:none;white-space:nowrap}
.pin{position:absolute;z-index:1;display:grid;place-items:center;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:var(--tone);border:2px solid #fff;box-shadow:0 1px 4px rgb(0 0 0/.5);color:#fff;font:700 13px/1 var(--sans);text-decoration:none}
.pin span{position:absolute;left:50%;bottom:calc(100% + 5px);transform:translateX(calc(-50% + var(--dx,0px)));padding:3px 8px;border-radius:6px;background:rgb(10 12 16/.82);font:600 13px/1.3 var(--sans);white-space:nowrap}
.mudo{visibility:hidden}.pin:hover,.pin:focus-visible{z-index:3}.pin:hover .mudo,.pin:focus-visible .mudo{visibility:visible}
.legenda{columns:3 200px;column-gap:24px;list-style:none;margin:14px 0 0;padding:0}.legenda li{margin:0;break-inside:avoid}.legenda a{display:flex;gap:10px;align-items:center;min-height:40px;text-decoration:none;color:var(--ink);font:15px var(--sans)}.legenda a:hover{color:var(--accent)}
.legenda i{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--tone);color:#fff;font:700 13px var(--sans)}.legenda .rota{display:flex;gap:10px;align-items:center;min-height:40px;font:15px var(--sans);color:var(--muted)}.legenda .rota i{height:0;border-radius:0;background:none;border-top:2px dashed #b5432e}.legenda i.cor{border-radius:6px;background:color-mix(in srgb,var(--r) 45%,var(--paper));border:2px solid var(--r)}
.results{list-style:none;padding:0;margin:0;display:grid;gap:10px}.results li{margin:0}.results mark{background:color-mix(in srgb,var(--accent) 24%,transparent);color:inherit;border-radius:3px}.empty{color:var(--muted)}
.espiada{position:fixed;z-index:30;display:flex;gap:12px;width:320px;padding:12px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);box-shadow:0 18px 44px -14px rgb(0 0 0/.45);pointer-events:none}
.espiada .thumb{width:64px;height:78px;border-radius:8px;font-size:26px}.espiada strong{display:block;font:400 1.08rem/1.25 var(--titulo)}.espiada small{display:block;color:var(--muted);font:13px/1.4 var(--sans);margin-top:2px}
.js .page:not(.on){display:none}.hidden{display:none!important}
footer{max-width:1240px;margin:0 auto;padding:0 20px 36px;color:var(--muted);font:14px var(--sans);text-align:center}
@media (max-width:760px){
.wrap{grid-template-columns:minmax(0,1fr);padding:0 14px 40px;gap:0}main{padding-top:14px}
.bar{padding:8px 12px;gap:8px}.bar #menu{display:block;min-height:44px}.bar #acaso{display:none}.bar input{flex:1 1 0;min-height:44px;font-size:16px}
.bar .home{flex:0 0 auto;display:flex;align-items:center;min-height:44px;padding:0 2px}.bar .home-name{display:none}.bar .home-short{display:inline;font:600 15px var(--sans)}
.js nav#indice{display:none;position:static;max-height:none;margin-top:14px;background:var(--paper);border:1px solid var(--line);border-radius:var(--radius);padding:8px}.js nav#indice.aberto{display:block}
nav#indice a,nav#indice details a{padding:12px 12px}nav#indice summary{min-height:46px}
.hero{min-height:0;margin:-14px -14px 0;padding:92px 18px 26px;border-radius:0}.hero.com-capa{display:flex;flex-direction:column;align-items:flex-start;padding-top:28px;gap:18px}.hero-cover{width:132px}
.linha-titulo,.painel{margin-top:28px}.painel+.painel{margin-top:0}
.gente{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -14px;padding:0 14px 6px;scrollbar-width:none}.gente::-webkit-scrollbar{display:none}.gente .rosto{flex:0 0 40%;scroll-snap-align:start;scroll-margin-left:14px}
.duas{grid-template-columns:minmax(0,1fr);gap:14px}.assuntos{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.assunto{flex-direction:column-reverse;align-items:flex-start;justify-content:flex-end;padding:14px}
.cards{grid-template-columns:minmax(0,1fr)}
.entry{margin:0 0 14px;padding:20px 18px}.topo:not(.paisagem){display:flow-root}.topo:not(.paisagem) .portrait{float:left;width:112px;aspect-ratio:3/4;margin:0 16px 10px 0}.topo.paisagem .portrait{width:calc(100% + 36px);margin:-20px -18px 0;height:230px;border-radius:calc(var(--radius) * 1.3) calc(var(--radius) * 1.3) 0 0}
.summary{clear:left;font-size:1.15rem;margin-top:12px}.corpo{display:flex;flex-direction:column;margin-top:18px}.corpo>.texto,.corpo>.doc-text{order:-1}.infobox{float:none;width:auto;margin:0}
.quens{grid-template-columns:minmax(0,1fr);gap:8px}
.timeline li{grid-template-columns:minmax(0,1fr);padding:0 0 22px 24px}.timeline .when{grid-row:auto;text-align:left}.timeline li::before{left:5px}.timeline li::after{left:0}
.map.grande .map-box{width:260%}.legenda a{min-height:44px}.region{font-size:12px;padding:1px 7px}.pager a{display:inline-flex;align-items:center;min-height:44px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media print{.bar,nav#indice,.pager,.acoes{display:none!important}.page{display:block!important}.wrap{display:block}.entry{break-inside:avoid;box-shadow:none}.hero,.hero::before,.hero::after{background:none!important}.hero,.hero *{color:#000!important;text-shadow:none!important}.thumb,.rosto,.rosto::after,.map-box *,.legenda i{print-color-adjust:exact;-webkit-print-color-adjust:exact}}`
