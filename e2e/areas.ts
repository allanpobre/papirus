import { expect, type Page } from '@playwright/test'

export type Part = 'Fichas' | 'Ligações' | 'Linha do tempo' | 'Mapas' | 'Visão' | 'Cenas' | 'Pontas soltas' | 'Quem sabe o quê'

/**
 * Abre uma parte do Mundo ou da História: a entrada do menu (a barra de baixo no celular, o menu lateral no
 * computador) e depois a parte no alto da tela. O Mundo abre no Atlas, no celular, se há mapas: por isso a parte
 * é sempre escolhida pelo nome.
 */
export async function openPart(page: Page, part: Part) {
  const area = part === 'Visão' || part === 'Cenas' || part === 'Pontas soltas' || part === 'Quem sabe o quê' ? 'História' : 'Mundo'
  await irPara(page, new RegExp(`^${area}`))
  const botao = page.locator('[data-tour="partes"]').getByRole('button', { name: part })
  // A Linha do tempo mora no Mundo (plano 08, D3); na campanha, ela é uma parte da História.
  if (part === 'Linha do tempo' && !(await botao.count())) await irPara(page, /^História/)
  await botao.click()
}

/**
 * O universo pode abrir (ou recarregar) já no Escrever. A tela chega um instante depois do menu e, no celular, a Página
 * esconde a barra: decidir antes disso é clicar num botão que está para sumir. Aqui se espera a tela chegar
 * (com cenas ou vazia).
 */
async function escreverPronto(page: Page) {
  if (await page.locator(".shell[data-view='escrever']").count()) await page.locator('.view.write, .write-empty, .organize').first().waitFor()
}

/** O primeiro botão da barra do celular: a seção aberta (Escrita, Mundo, Mesa ou Organizar). Abre as seções e o menu. */
export const botaoSecao = (page: Page) => page.getByRole('navigation', { name: 'Áreas' }).getByRole('button', { name: /: seções e menu$/ })

/** No celular: abre o Menu inteiro (todas as áreas e as ferramentas), pelo botão da seção e "Mais". */
export async function abrirMenu(page: Page) {
  await botaoSecao(page).click()
  await page.locator('#menu-mais').getByRole('button', { name: 'Mais', exact: true }).click()
}

/**
 * No celular, a Página é só o texto (plano 11): o alto do app e a barra de áreas saem, e o Menu mora na barra de baixo.
 * Para usar o resto do app, volta ao Início pelo Menu. Não faz nada fora dela.
 */
export async function sairDaPaginaLimpa(page: Page) {
  await escreverPronto(page)
  if (!(await page.locator('.view.write.is-clean').isVisible())) return
  await botaoSecao(page).click()
  await page.locator('#menu-mais').getByRole('button', { name: 'Início', exact: true }).click()
  await page.locator('.view.write').waitFor({ state: 'detached' })
}

/** Abre as Ferramentas da cena: no celular, o "⋯" do alto da Página. */
export async function ferramentasDaCena(page: Page) {
  await page.getByRole('button', { name: 'Ferramentas da cena' }).click()
  const folha = page.getByRole('dialog', { name: 'Ferramentas da cena' })
  await folha.waitFor()
  return folha
}

/** As Cenas da História (a antiga Estrutura): a entrada "História" do menu e a parte "Cenas". */
export async function abrirCenas(page: Page) {
  await irPara(page, /^História/)
  await page.getByRole('navigation', { name: 'Partes da história' }).getByRole('button', { name: 'Cenas' }).click()
  await page.locator('.organize-view').waitFor()
}

/** Nas Cenas: o jeito de ver, na caixa "Ver por". */
export const verPor = (page: Page, jeito: 'Ordem' | 'Mural' | 'Lugar' | 'Pessoa' | 'Presença' | 'Ritmo') => page.getByRole('combobox', { name: 'Ver por' }).selectOption({ label: jeito })

/** Os momentos da escrita (Página, Revisão): à vista ou, na Página do celular, nas Ferramentas da cena. */
export async function momento(page: Page, nome: 'Página' | 'Revisão') {
  await page.locator('.view.write, .organize').first().waitFor()
  const limpa = await page.locator('.view.write.is-clean').isVisible()
  if (limpa && nome === 'Página') return
  const onde = limpa ? await ferramentasDaCena(page) : page
  await onde.getByRole('navigation', { name: 'Momento da escrita' }).getByRole('button', { name: nome }).click()
}

/** As áreas de cada modo: para chegar a uma área que não está no menu do modo aberto. */
const MODO_DA_AREA: Record<string, string> = {
  Início: 'Escrita',
  Escrever: 'Escrita',
  História: 'Escrita',
  Publicar: 'Escrita',
  Fichas: 'Mundo',
  Ligações: 'Mundo',
  Mapas: 'Mundo',
  'Linha do tempo': 'Mundo',
}

/**
 * Vai para uma área pelo menu (a barra de baixo no celular, o menu do lado no computador). Com os modos
 * (Escrita, Mundo, Mesa), "Mundo" e "Mesa" são modos, e uma área de outro modo (Publicar, estando no Mundo)
 * troca de modo antes.
 */
export async function irPara(page: Page, nome: string | RegExp, { exact = false }: { exact?: boolean } = {}) {
  const areas = page.getByRole('navigation', { name: 'Áreas' })
  await areas.first().waitFor()
  await escreverPronto(page)
  const mesma = typeof nome === 'string' ? nome === 'Escrever' : nome.test('Escrever')
  if (!mesma) await sairDaPaginaLimpa(page)
  else if (await page.locator('.view.write.is-clean').isVisible()) return
  // "Início" sozinho é o da Escrita: o do Mundo se chama "Mundo: início".
  const opcao = typeof nome === 'string' ? { name: nome, exact: exact || nome === 'Início' } : { name: nome }
  // No celular, os modos moram no primeiro botão da barra; no computador, à vista.
  const chip = botaoSecao(page)
  const naFolha = async () => !(await page.getByRole('navigation', { name: 'Modos' }).count()) && (await chip.isVisible())
  const modos = page.getByRole('navigation', { name: 'Modos' })
  const ehModo = ['Escrita', 'Mundo', 'Mesa', 'Organizar'].some((m) => (typeof nome === 'string' ? m === nome : nome.test(m)))
  if (ehModo && (await naFolha())) {
    await chip.click()
    const naLista = page.locator('#menu-mais').getByRole('navigation', { name: 'Modos' }).getByRole('button', opcao)
    if (await naLista.count()) return naLista.first().click()
    await page.keyboard.press('Escape')
  }
  const modo = modos.getByRole('button', opcao)
  if (await modo.count()) return modo.first().click()
  const area = areas.getByRole('button', opcao).first()
  const folha = await naFolha()
  if (!(await area.isVisible()) && (folha || (await modos.count()))) {
    const rotulo = typeof nome === 'string' ? nome : Object.keys(MODO_DA_AREA).find((k) => nome.test(k))
    let outro = rotulo ? MODO_DA_AREA[rotulo] : undefined
    if (folha) await chip.click()
    const lista = folha ? page.locator('#menu-mais').getByRole('navigation', { name: 'Modos' }) : modos
    // Numa campanha não há Escrita: a História mora no Mundo.
    if (outro === 'Escrita' && !(await lista.getByRole('button', { name: 'Escrita', exact: true }).count())) outro = 'Mundo'
    if (outro) await lista.getByRole('button', { name: outro, exact: true }).click()
    else if (folha) await page.keyboard.press('Escape')
  }
  if (mesma) {
    // Escolher a Escrita pode já abrir a Página, que no celular não tem a barra de áreas.
    const limpa = page.locator('.view.write.is-clean')
    await area.or(limpa).first().waitFor()
    if (await limpa.isVisible()) return
  }
  await area.click()
}

/**
 * Escolhe o livro: no computador, pela faixa do alto ("Trocar livro"); no celular, pelo botão do universo no
 * alto (plano 11, fase 2: a faixa do livro mora na folha do universo).
 */
export async function escolherLivro(page: Page, nome: RegExp) {
  const faixa = page.getByRole('region', { name: 'Livro atual' })
  if (await faixa.isVisible()) {
    await faixa.getByRole('button', { name: 'Trocar livro' }).click()
    await page.getByRole('dialog', { name: 'Trocar de livro' }).getByRole('radio', { name: nome }).first().click()
    return
  }
  await abrirUniverso(page)
  await page.getByRole('dialog').getByRole('radio', { name: nome }).first().click()
}

/** No celular: abre a folha do universo (o botão com a capa, no alto). */
export async function abrirUniverso(page: Page) {
  await sairDaPaginaLimpa(page)
  await page.locator('.universe-chip').click()
  await page.getByRole('dialog').waitFor()
}

/** Sai do universo para Seus universos: no celular, pela folha do universo; no computador, pelo botão à vista. */
export async function sairDoUniverso(page: Page) {
  const direto = page.getByRole('button', { name: /^Sair (deste universo|do exemplo)$/ })
  if (!(await direto.first().isVisible())) await abrirUniverso(page)
  await page.getByRole('button', { name: /^Sair (deste universo|do exemplo)$/ }).first().click()
}

/** A ficha de personagem que acabou de nascer abre no criador (cartas): "Pronto" leva à página; depois, Editar abre o formulário. */
export async function fecharCriador(page: Page) {
  const criador = page.getByRole('article', { name: /^Criar / })
  await criador.waitFor({ timeout: 4000 }).catch(() => undefined)
  if (await criador.count()) await criador.getByRole('button', { name: 'Pronto' }).click()
  await fichaModo(page, 'Editar')
}

/** A ficha do personagem tem abas (Visão, Ligações, Poderes, Trajetória, Referências): abre a aba, se ela existe. */
export async function abaFicha(page: Page, nome: string) {
  const aba = page.getByRole('navigation', { name: 'Partes da ficha' }).getByRole('button', { name: nome, exact: true })
  if (await aba.count()) await aba.click()
}

/** Fichas: abre os "Filtros" (tipo, papel, ordem e vista ficam atrás do botão). Não faz nada se já estão abertos. */
export async function abrirFiltros(page: Page) {
  const botao = page.getByRole('button', { name: /^Filtros/ })
  if ((await botao.getAttribute('aria-expanded')) !== 'true') await botao.click()
}

/** Ligações no grafo completo: a parte abre no mural da ficha, e o grafo é um toque adiante. */
export async function openGraph(page: Page) {
  await openPart(page, 'Ligações')
  await page.getByRole('button', { name: 'Grafo completo' }).click()
}

/**
 * A ficha não tem mais Ler/Editar: é uma página só. "Editar" abre o formulário inteiro pelo menu "⋯"
 * ("Editar tudo de uma vez"); "Ler" volta para a página ("Ver a página"). Os dois não fazem nada se já estão lá.
 */
export async function fichaModo(page: Page, nome: 'Ler' | 'Editar' | 'Jogo') {
  await expect(page.locator('article.entity, article.entity-game').first()).toBeVisible()
  const voltar = page.getByRole('button', { name: 'Ver a página' })
  const naPagina = (await page.getByRole('article', { name: /^Ler a ficha/ }).count()) > 0
  if (nome === 'Ler') {
    if (!naPagina && (await voltar.count())) await voltar.click()
    return
  }
  if (!naPagina) {
    if (nome === 'Editar' && (await page.locator('.entity-head').count())) return
    await voltar.click()
  }
  await page.getByRole('button', { name: 'Mais da ficha' }).click()
  await page.getByRole('button', { name: nome === 'Editar' ? 'Editar tudo de uma vez' : 'Ficha de jogo' }).click()
}

/** Abre a janela do "+" das Fichas (Nova ficha): o botão redondo no celular, "Mais jeitos de criar" no computador. */
export async function abrirCriar(page: Page) {
  const redondo = page.getByRole('button', { name: 'Nova ficha', exact: true })
  if (await redondo.isVisible()) await redondo.click()
  else await page.getByRole('button', { name: 'Mais jeitos de criar' }).click()
  const janela = page.getByRole('dialog', { name: 'Nova ficha' })
  await janela.waitFor()
  return janela
}

/** Na ficha, a régua da história ("Ponto da história") mora atrás do olho do alto: abre se estiver fechada. */
export async function abrirRegua(page: Page) {
  const olho = page.getByRole('button', { name: 'Até onde e como o leitor' }).first()
  await olho.waitFor()
  if ((await olho.getAttribute('aria-expanded')) === 'false') await olho.click()
}

/** "Ler como livro" do exemplo: no computador, no aviso do alto; no celular, na folha do universo. */
export async function lerComoLivro(page: Page) {
  const direto = page.getByRole('button', { name: 'Ler como livro' })
  if (!(await direto.first().isVisible())) await abrirUniverso(page)
  await page.getByRole('button', { name: 'Ler como livro' }).first().click()
}

/**
 * Os modos (Escrita, Mundo, Mesa, Organizar): no computador, à vista; no celular, no primeiro botão
 * da barra. Abre a janela se precisar e devolve a lista. Escolher um modo fecha a janela; para só olhar,
 * feche com `fecharModos`.
 */
export async function verModos(page: Page) {
  await sairDaPaginaLimpa(page)
  const aVista = page.getByRole('navigation', { name: 'Modos' })
  const chip = botaoSecao(page)
  // Espera a tela do universo: ou os modos à vista (computador) ou o botão da seção (celular).
  await aVista.first().or(chip).first().waitFor()
  if (await aVista.first().isVisible().catch(() => false)) return aVista.first()
  if (await chip.isVisible()) {
    await chip.click()
    await page.locator('#menu-mais').waitFor()
  }
  return page.getByRole('navigation', { name: 'Modos' }).first()
}

/** Fecha a janela das seções, se ela estiver aberta (depois de olhar os modos). */
export async function fecharModos(page: Page) {
  if (await page.locator('#menu-mais').isVisible()) {
    await page.keyboard.press('Escape')
    await page.locator('#menu-mais').waitFor({ state: 'hidden' })
  }
}

/** As campanhas moram na Casa (plano 11): abre pelo cartão "Mesa de RPG". */
export async function abrirCampanhas(page: Page) {
  await page.getByRole('navigation', { name: 'Setores' }).getByRole('button', { name: 'Casa' }).click()
  await page.getByRole('button', { name: 'Ver as campanhas' }).click()
}

/** No celular, o que não cabe na primeira tela do Início (o mundo, a estante, os livros, o ritmo) abre em "Ver tudo". */
export async function verTudo(page: Page) {
  await page.getByRole('button', { name: /^Ver tudo/ }).click()
  const folha = page.getByRole('dialog', { name: 'Tudo do universo' })
  await expect(folha).toBeVisible()
  return folha
}

/** No Início do celular: vai ao Início do Mundo (pelo "Ver tudo") e abre o cartão do mundo (o que falta, trazer, JSON). */
export async function verMundo(page: Page) {
  if (!(await page.locator('.world-home').count())) {
    if (!(await page.getByRole('dialog', { name: 'Tudo do universo' }).count())) await verTudo(page)
    await page.getByRole('dialog', { name: 'Tudo do universo' }).getByRole('button', { name: /^Início do Mundo/ }).click()
  }
  await page.locator('.world-home').getByRole('button', { name: /^(O que falta no mundo|Já tem um mundo)/ }).click()
  const folha = page.getByRole('dialog', { name: 'O seu mundo' })
  await folha.waitFor()
  return folha
}

/** No celular: o Início do Mundo, onde moram os botões Rolar e Wiki. */
export async function inicioDoMundo(page: Page) {
  await irPara(page, /^Mundo/)
  if (!(await page.locator('.world-home').count())) await page.locator('.rail-phone').getByRole('button', { name: 'Mundo: início' }).click()
  await page.locator('.world-home').waitFor()
}

/** As regras do sistema (atributos, fórmulas): com a Mesa aberta, no ⋯ do alto. */
export async function abrirRegras(page: Page) {
  await page.getByRole('button', { name: 'Mais da Mesa' }).click()
  await page.getByRole('button', { name: 'Regras do sistema' }).click()
}

/** Na sessão ao vivo do computador: abre uma parte da régua da direita (Grupo, Registro, Dados, Relógios, Iniciativa). */
export async function gaveta(page: Page, nome: 'Grupo' | 'Registro' | 'Dados' | 'Relógios' | 'Iniciativa' | 'Som') {
  const botao = page.getByRole('navigation', { name: 'À mão' }).getByRole('button', { name: nome })
  if ((await botao.getAttribute('aria-expanded')) !== 'true') await botao.click()
  const aberta = page.locator('.gaveta.is-direita')
  await expect(aberta).toHaveAccessibleName(new RegExp(nome === 'Dados' ? 'Dados' : `^${nome}`))
  return aberta
}

