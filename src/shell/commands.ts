import { BookOpen, Compass, MoonStar, Download, FilePlus2, History, Keyboard, Library, Lightbulb, Moon, Replace, UserPlus, Users, type LucideIcon } from 'lucide-react'
import { fold } from '../logic/text'
import { addScene, draftEntity, insert, manuscriptOrder } from '../model/universe'
import type { Workspace } from '../state/workspace'
import { ALL_ITEMS } from './nav'
import { openBookReplace } from '../views/write/replaceEvents'
import { openDayClose } from '../views/dayCloseEvents'
import { MESA_PARTS, MESA_TABS, openMesaTab, type RpgTab } from '../views/rpg/mesaParts'
import { SETTINGS_CATEGORIES } from '../views/settingsCategories'

/** Uma ação do Ctrl+K: ir para uma área, criar algo, abrir uma ferramenta. */
export interface Command {
  id: string
  title: string
  /** Outras palavras que acham esta ação. */
  words: string
  icon: LucideIcon
  run: (ws: Workspace) => void
}

/** O Início do Mundo só existe no celular (no computador, as partes do Mundo já estão no menu do lado). */
const onPhone = () => typeof matchMedia === 'function' && matchMedia('(max-width: 760px)').matches

export function commands(ws: Workspace): Command[] {
  const out: Command[] = [
    ...ALL_ITEMS.filter((item) => item.view !== ws.nav.view && (item.view !== 'mundo' || onPhone())).map((item) => ({
      id: `ir-${item.view}`,
      title: `Ir para ${item.label}`,
      words: `abrir área menu ${item.words ?? ''}`,
      icon: item.icon,
      run: (w: Workspace) => w.go(item.view),
    })),
  ]
  out.unshift({
    id: 'fechar-o-dia',
    title: 'Fechar o dia',
    words: 'terminar encerrar resumo estante frase bilhete amanhã por hoje',
    icon: MoonStar,
    run: () => openDayClose(),
  })
  if (!ws.readOnly) {
    out.unshift(
      {
        id: 'nova-cena',
        title: 'Nova cena',
        words: 'criar escrever capítulo',
        icon: FilePlus2,
        run: (w) => {
          let id = ''
          w.update((u) => {
            const last = manuscriptOrder(u).at(-1)
            const [next, s] = addScene(u, last?.storyId ?? null)
            id = s.id
            return next
          })
          w.go('escrever', id)
        },
      },
      {
        id: 'nova-ficha',
        title: 'Nova ficha',
        words: 'criar personagem lugar facção',
        icon: UserPlus,
        run: (w) => {
          let id = ''
          w.update((u) => {
            const [next, e] = insert(u, 'entities', draftEntity('personagem', 'Nova ficha'))
            id = e.id
            return next
          })
          w.go('fichas', id)
        },
      },
      { id: 'ideia', title: 'Anotar uma ideia', words: 'inbox captura nota rápida', icon: Lightbulb, run: (w) => w.openCapture() },
      { id: 'trocar', title: 'Procurar e trocar no livro', words: 'substituir buscar trocar nome palavra texto cenas renomear', icon: Replace, run: () => openBookReplace() },
    )
  }
  out.push(
    { id: 'leitor', title: ws.source.kind === 'proprio' || ws.source.kind === 'editar' ? 'Prévia do leitor' : 'Ler como livro', words: 'modo leitor livro caderno spoiler ler', icon: BookOpen, run: (w) => w.openReader() },
    ...(ws.readOnly ? [] : [{ id: 'livro', title: 'Diagramar o livro (PDF)', words: 'imprimir pdf capa fonte formatação exportar livro publicar diagramação', icon: BookOpen, run: (w: Workspace) => w.openBookDesigner() }]),
    { id: 'tema', title: ws.prefs.theme === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro', words: 'tema claro escuro aparência cor noite', icon: Moon, run: (w) => w.setPref('theme', w.prefs.theme === 'escuro' ? 'claro' : 'escuro') },
    { id: 'o-que-mudou', title: 'Ver o que mudou', words: 'histórico mudanças quem mudou alterações diferenças comparar aparelho', icon: History, run: (w) => w.showChanges() },
    { id: 'lixeira', title: 'Abrir a lixeira e o histórico', words: 'lixeira apagado recuperar histórico mudanças voltar', icon: History, run: (w) => w.go('config', 'historico') },
    { id: 'atalhos', title: 'Ver os atalhos de teclado', words: 'atalhos teclas teclado tecla', icon: Keyboard, run: () => window.dispatchEvent(new Event('papirus:atalhos')) },
    { id: 'tour', title: 'Fazer o tour', words: 'ajuda tutorial guia', icon: Compass, run: (w) => w.startTour() },
    { id: 'universos', title: 'Trocar de universo', words: 'biblioteca sair voltar universos', icon: Library, run: (w) => w.closeUniverse() },
  )
  if (ws.source.kind === 'proprio') {
    out.push(
      { id: 'compartilhar', title: 'Compartilhar este universo', words: 'convidar link leitura pessoas editar', icon: Users, run: (w) => w.openShare() },
      { id: 'backup', title: 'Baixar backup', words: 'exportar json salvar cópia', icon: Download, run: (w) => w.downloadBackup() },
    )
  }
  // As abas da Mesa e as categorias dos Ajustes também (plano 08, fase 4): "tabelas" leva direto a Dados e tabelas.
  // No fim da lista, para não passar na frente de uma ação ("tema escuro" troca o tema, não abre a Aparência).
  out.push(
    ...(ws.hiddenViews.includes('rpg')
      ? []
      : MESA_PARTS.flatMap(([, part, icon, tabs]) =>
          tabs.map((t: RpgTab) => ({
            id: `ir-mesa-${t}`,
            title: tabs.length > 1 ? `Mesa › ${part} › ${MESA_TABS[t].label}` : `Mesa › ${MESA_TABS[t].label}`,
            words: `abrir mesa rpg ${MESA_TABS[t].words}`,
            icon,
            run: (w: Workspace) => {
              openMesaTab(t)
              w.go('rpg')
            },
          })),
        )),
    ...SETTINGS_CATEGORIES.map((c) => ({
      id: `ir-ajustes-${c.id}`,
      title: `Ajustes › ${c.label}`,
      words: `abrir ajustes configurações ${c.words}`,
      icon: c.icon,
      run: (w: Workspace) => w.go('config', c.id),
    })),
  )
  return out
}

/** Ações que combinam com o que foi digitado (todas as palavras, sem acento). */
export function matchCommands(list: Command[], query: string): Command[] {
  const words = fold(query.trim()).split(/\s+/).filter(Boolean)
  if (!words.length) return list.filter((c) => !c.id.startsWith('ir-')).slice(0, 6)
  return list.filter((c) => {
    const hay = fold(`${c.title} ${c.words}`)
    return words.every((w) => hay.includes(w))
  })
}
