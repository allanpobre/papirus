import type { Universe } from '../model/schema'

/*
 * A trava "Este universo nunca usa IA" (`settings.noAi`). Ela não pode sumir calada: quem volta a uma versão antiga,
 * traz um backup ou junta o trabalho de outra pessoa continua com ela. Só sai quando alguém a desliga (`false`).
 */

/** `next` ocupa o lugar de `from` (versão, backup, novidades do original): leva junto a trava, se ela estava ligada. */
export function keepNoAi(next: Universe, from: Universe): Universe {
  return from.settings.noAi && !next.settings.noAi ? { ...next, settings: { ...next.settings, noAi: true } } : next
}

/**
 * A trava na junção de dois lados. Sem valor num lado só não é "desligou": é um lado que ainda não sabia dela
 * (ou um aparelho com o app antigo, que perde o campo). Se os dois disseram coisas diferentes, vale quem mudou.
 */
export function mergedNoAi(base: boolean | undefined, mine: boolean | undefined, theirs: boolean | undefined): boolean | undefined {
  if (mine === undefined || theirs === undefined) return mine ?? theirs
  // Base sem valor é o mesmo que desligada: marcar e desmarcar de um lado não vence quem travou do outro.
  return mine === (base ?? false) ? theirs : mine
}
