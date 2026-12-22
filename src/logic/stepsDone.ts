import type { Universe } from '../model/schema'

/** Os Primeiros passos do Início: quais já foram dados (de escrita ou de campanha). */
export function firstStepsDone(u: Universe, campaign: boolean): Record<string, boolean> {
  return campaign
    ? {
        grupo: u.sheets.some((s) => s.role === 'pj'),
        convite: u.groups.some((g) => g.share),
        sessao: u.sessions.some((s) => s.status !== 'planejada'),
      }
    : {
        cena: u.scenes.some((s) => s.text.trim()),
        ficha: u.entities.length > 0,
        bilhete: Boolean(u.settings.nextNote?.text.trim()),
      }
}
