// Nomes parecidos ("Waterbloom" e "Waterloom"): erro de digitação, plural esquecido, acento trocado. Só avisa: quem decide é a pessoa.

const clean = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** Distância de edição (inserir, tirar, trocar ou virar duas letras de lugar), parando cedo quando passa de `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  let previousMin = 0
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, rows[i - 2][j - 2] + 1)
      row.push(best)
    }
    rows.push(row)
    // Só desiste quando as duas últimas linhas passam do limite (a troca de duas letras olha duas linhas para trás).
    const min = Math.min(...row)
    if (min > max && previousMin > max) return max + 1
    previousMin = min
  }
  return rows[a.length][b.length]
}

const digits = (s: string) => s.replace(/\D+/g, ' ').trim()

/**
 * Dois nomes diferentes que parecem o mesmo? Só vale para nomes de 5 letras ou mais (em nomes curtos, uma letra
 * muda tudo: "Mira" e "Lira"), com uma letra de diferença (duas, de 10 letras para cima). Iguais (sem acento nem
 * maiúscula) não contam, e números diferentes ("Ato 1" e "Ato 2") separam.
 */
export function similarNames(a: string, b: string): boolean {
  const x = clean(a)
  const y = clean(b)
  if (!x || !y || x === y) return false
  const shortest = Math.min(x.length, y.length)
  if (shortest < 5) return false
  if (digits(x) !== digits(y)) return false
  return distance(x, y, shortest >= 10 ? 2 : 1) <= (shortest >= 10 ? 2 : 1)
}

/** O primeiro nome da lista que parece com `name`, se houver. */
export function similarTo(name: string, others: Iterable<string>): string | undefined {
  for (const o of others) if (similarNames(name, o)) return o
  return undefined
}
