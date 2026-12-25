import { Users } from 'lucide-react'
import { useId, useState } from 'react'
import { ageFrom, MIN_AGE } from './age'
import { useCommunityAge, useHiddenNow } from './useCommunityAge'

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const dayFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

/** No lugar da Comunidade, enquanto a pessoa não pode entrar: a pergunta (uma vez só) ou o recado de que ainda não dá. */
export function AgeGate() {
  const { answer, again } = useCommunityAge()
  const hidden = useHiddenNow()
  if (answer !== 'nao') return <AgeQuestion />
  return (
    <section className="age-gate" aria-label="Comunidade">
      <h3 className="age-gate-title">A Comunidade é para quem tem {MIN_AGE} anos ou mais</h3>
      <p className="small">Todo o resto do Papirus continua seu: escrever, criar mundos, jogar na mesa e guardar na nuvem.</p>
      <p className="small muted">
        {hidden
          ? 'Se você já tinha perfil ou livros na estante, eles estão guardados e só você vê. Quando você puder entrar, tudo volta como estava.'
          : 'Se você já pôs algum livro na estante, ele continua lá. Para tirar, abra Publicar e escolha “Só eu”.'}
      </p>
      {again && <p className="small muted">Perguntamos de novo a partir de {dayFmt.format(again)}.</p>}
    </section>
  )
}

function AgeQuestion() {
  const { save } = useCommunityAge()
  const id = useId()
  const [day, setDay] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  /** Deu menos do que a idade mínima: confere antes de guardar, para um erro de digitação não fechar a porta. */
  const [young, setYoung] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const store = async (ok: boolean) => {
    setBusy(true)
    setError(null)
    try {
      await save(ok)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }
  const change = (set: (v: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value)
    setYoung(null)
    setError(null)
  }

  return (
    <form
      className="age-gate"
      aria-labelledby={`${id}-t`}
      onSubmit={(e) => {
        e.preventDefault()
        const age = ageFrom(Number(day), Number(month), Number(year))
        if (age === null) return setError('Confira a data: escreva o dia, o mês e o ano com quatro números, como 1990.')
        if (age >= MIN_AGE) return void store(true)
        setYoung(age)
      }}
    >
      <Users size={22} aria-hidden="true" className="age-gate-icon" />
      <h3 id={`${id}-t`} className="age-gate-title">
        Quando você nasceu?
      </h3>
      <p className="small">A Comunidade tem idade mínima. Perguntamos uma vez e guardamos só se você pode entrar ou não, nunca a data.</p>
      <div className="age-gate-date">
        <label>
          <span className="field-label">Dia</span>
          <input className="input" inputMode="numeric" autoComplete="bday-day" maxLength={2} value={day} onChange={change(setDay)} />
        </label>
        <label>
          <span className="field-label">Mês</span>
          <select className="input" autoComplete="bday-month" value={month} onChange={change(setMonth)}>
            <option value="">Escolha</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="field-label">Ano</span>
          <input className="input" inputMode="numeric" autoComplete="bday-year" maxLength={4} value={year} onChange={change(setYear)} />
        </label>
      </div>
      {error && (
        <p className="notice notice-error small" role="alert">
          {error}
        </p>
      )}
      {young === null ? (
        <button type="submit" className="btn btn-primary" disabled={busy || !day || !month || !year}>
          {busy ? 'Aguarde…' : 'Continuar'}
        </button>
      ) : (
        <div role="alert" className="age-gate-check">
          <p className="small">
            Por essa data, você tem {young} {young === 1 ? 'ano' : 'anos'}. Está certo?
          </p>
          <div className="social-row">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void store(false)}>
              Está certo
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setYoung(null)}>
              Corrigir a data
            </button>
          </div>
        </div>
      )}
    </form>
  )
}
