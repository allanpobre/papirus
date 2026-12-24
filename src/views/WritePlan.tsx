import { CalendarPlus, Feather } from 'lucide-react'
import { useId, useState } from 'react'
import { downloadText } from '../export/download'
import { DAY_NAMES } from '../logic/care'
import { todayKey, wordsToday } from '../logic/stats'
import { CUE_MAX, cleanPlan, EVERY_DAY, PLAN_CUES, PLAN_MINUTES, planDays, planGoogleUrl, planIcs, planIsDue, planText, type WritePlan } from '../logic/writePlan'
import { universeKind } from '../model/kind'
import { isSample } from '../model/sample'
import { wordsHistory } from '../social/dailyWords'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Modal } from '../ui/Modal'
import { DayCard } from './DayCard'

const OFFER_KEY = 'combinado-convite'
const TODAY_KEY = 'combinado-hoje-nao'

const appUrl = () => `${location.origin}${location.pathname}`

/** Põe o combinado na agenda do aparelho: é ela que toca na hora, mesmo com o Papirus fechado. */
function CalendarButtons({ plan }: { plan: WritePlan & { time: string } }) {
  return (
    <div className="plan-calendar">
      <p>
        <strong>Falta um passo:</strong> quem avisa às {plan.time} é a agenda do seu celular, mesmo com o Papirus fechado. Ponha o lembrete nela.
      </p>
      <div className="plan-calendar-actions">
        <button type="button" className="btn btn-primary" onClick={() => downloadText('escrever-no-papirus.ics', planIcs(plan, appUrl()), 'text/calendar')}>
          <CalendarPlus size={16} aria-hidden="true" /> Pôr na agenda
        </button>
        <a className="btn" href={planGoogleUrl(plan, appUrl())} target="_blank" rel="noopener noreferrer">
          Google Agenda
        </a>
      </div>
      <p className="muted small">“Pôr na agenda” baixa um arquivo: abra-o e confirme. Na Google Agenda, toque em Salvar; o aviso toca com a antecedência que você usa lá. Mudou ou tirou o combinado aqui? Apague o antigo na agenda também.</p>
    </div>
  )
}

/** "Quando você quer escrever?": o momento, os dias, o tempo e, se quiser, a hora do aviso. */
export function WritePlanDialog({ onClose }: { onClose: () => void }) {
  const { prefs, setPref, toast } = useWorkspace()
  const saved = prefs.combinado
  const [cue, setCue] = useState(saved?.cue ?? '')
  const [minutes, setMinutes] = useState(saved?.minutes ?? 10)
  const [days, setDays] = useState(saved?.days ?? EVERY_DAY)
  const [time, setTime] = useState(saved?.time ?? '')
  const [step, setStep] = useState<(WritePlan & { time: string }) | null>(null)
  const id = useId()
  const plan = cleanPlan({ cue, minutes, days, time })

  const save = () => {
    if (!plan) return
    setPref('combinado', plan)
    remember(OFFER_KEY, 'visto')
    if (plan.time) setStep({ ...plan, time: plan.time })
    else {
      toast(`Combinado: ${planText(plan)}, ${planDays(plan.days)}`)
      onClose()
    }
  }

  if (step) {
    return (
      <Modal
        title="Combinado"
        size="sm"
        onClose={onClose}
        footer={
          <button type="button" className="btn" onClick={onClose}>
            Pronto
          </button>
        }
      >
        <p className="plan-preview" role="status">
          {planText(step)}, {planDays(step.days)}.
        </p>
        <CalendarButtons plan={step} />
      </Modal>
    )
  }

  return (
    <Modal
      title="Quando você quer escrever?"
      size="sm"
      onClose={onClose}
      footer={
        <>
          {saved && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setPref('combinado', undefined)
                toast(saved.time ? 'Combinado tirado. Se você pôs o lembrete na agenda, apague-o lá também.' : 'Combinado tirado')
                onClose()
              }}
            >
              Tirar
            </button>
          )}
          <button type="button" className="btn btn-primary" disabled={!plan} onClick={save}>
            Combinar
          </button>
        </>
      }
    >
      <div className="plan-form">
        <p className="muted">Ligar a escrita a algo que você já faz todo dia ajuda mais do que só querer escrever.</p>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-cue`}>
            O momento
          </label>
          <input id={`${id}-cue`} className="input" value={cue} maxLength={CUE_MAX} placeholder="Depois do café" autoComplete="off" onChange={(e) => setCue(e.target.value)} />
          <div className="plan-chips" role="group" aria-label="Ideias de momento">
            {PLAN_CUES.map((c) => (
              <button key={c} type="button" className="chip" aria-pressed={cue === c} onClick={() => setCue(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="field" role="group" aria-labelledby={`${id}-min`}>
          <span id={`${id}-min`} className="field-label">
            Quantos minutos
          </span>
          <div className="plan-chips">
            {PLAN_MINUTES.map((m) => (
              <button key={m} type="button" className="chip" aria-pressed={minutes === m} aria-label={`${m} minutos`} onClick={() => setMinutes(m)}>
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="field" role="group" aria-labelledby={`${id}-days`}>
          <span id={`${id}-days`} className="field-label">
            Em que dias
          </span>
          <div className="plan-days">
            {DAY_NAMES.map((d, i) => (
              <button key={d} type="button" className="chip" aria-pressed={days.includes(i)} aria-label={d} onClick={() => setDays((list) => (list.includes(i) ? list.filter((x) => x !== i) : [...list, i]))}>
                {d.charAt(0).toUpperCase()}
              </button>
            ))}
          </div>
          {days.length === 0 && <span className="field-hint">Escolha pelo menos um dia.</span>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-time`}>
            Hora do aviso (se quiser)
          </label>
          <input id={`${id}-time`} className="input plan-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <span className="field-hint">Com uma hora, a agenda do celular avisa. Sem ela, só o Início lembra.</span>
        </div>
        {plan && (
          <p className="plan-preview" role="status">
            {planText(plan)}, {planDays(plan.days)}
            {plan.time ? `, com aviso às ${plan.time}` : ''}.
          </p>
        )}
      </div>
    </Modal>
  )
}

/**
 * No Início: em dia de combinado, antes de escrever, o convite para começar; para quem já escreveu alguma coisa e ainda
 * não combinou nada, a oferta, uma vez só. Dia perdido não aparece em lugar nenhum.
 */
export function WritePlanCard({ onSprint, onChange }: { onSprint: (minutes: number) => void; /** Abre a janela, que mora fora do cartão (ela continua quando ele muda). */ onChange: () => void }) {
  const { universe, prefs, readOnly, hiddenViews } = useWorkspace()
  const [offered, setOffered] = useState(() => recall(OFFER_KEY) !== null)
  const [notToday, setNotToday] = useState(() => recall(TODAY_KEY) === todayKey())
  const plan = prefs.combinado
  if (readOnly || isSample(universe) || hiddenViews.includes('escrever')) return null

  // O combinado é da pessoa, não do universo: escrever em outro também vale.
  const due = !notToday && planIsDue(plan, Math.max(wordsToday(universe), wordsHistory()[todayKey()] ?? 0)) ? plan : null
  const writer = prefs.perfil !== 'mundo' && universeKind(universe) !== 'campanha' && universe.scenes.some((s) => s.text.trim())
  const offer = !plan && !offered && writer
  return (
    <>
      {due && (
        <DayCard title="Combinado de hoje" hint={`${planText(due)}.`} className="arrival-season arrival-plan">
          <h3 className="arrival-h">Combinado de hoje</h3>
          <p>{planText(due)}.</p>
          <button type="button" className="btn btn-primary" onClick={() => onSprint(due.minutes)}>
            <Feather size={16} aria-hidden="true" /> Começar agora
          </button>
          <div className="plan-links">
            <button
              type="button"
              className="arrival-look"
              onClick={() => {
                remember(TODAY_KEY, todayKey())
                setNotToday(true)
              }}
            >
              Hoje não
            </button>
            <button type="button" className="arrival-look" onClick={onChange}>
              Mudar
            </button>
          </div>
        </DayCard>
      )}
      {offer && (
        <DayCard title="Quando você quer escrever?" hint="Escolha um momento do dia, se quiser." className="arrival-season arrival-plan">
          <h3 className="arrival-h">Quando você quer escrever?</h3>
          <p>“Depois do café, escrever 10 minutos.” Escolha o seu momento e, se quiser, um aviso na hora.</p>
          <button type="button" className="btn btn-primary" onClick={onChange}>
            Escolher o momento
          </button>
          <button
            type="button"
            className="arrival-look"
            onClick={() => {
              remember(OFFER_KEY, 'visto')
              setOffered(true)
            }}
          >
            Não, obrigado
          </button>
        </DayCard>
      )}
    </>
  )
}

/** Em Ajustes e dados, Escrita: ver, mudar ou tirar o combinado. */
export function WritePlanSettings() {
  const { prefs } = useWorkspace()
  const [open, setOpen] = useState(false)
  const plan = prefs.combinado
  return (
    <section className="settings-card">
      <h2 className="section-title">Quando você quer escrever</h2>
      <p>{plan ? `${planText(plan)}, ${planDays(plan.days)}${plan.time ? `, com aviso às ${plan.time}` : ''}.` : 'Combine um momento do dia com você, como “Depois do café, escrever 10 minutos”. O Início lembra e, se quiser, a agenda do celular avisa na hora.'}</p>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        {plan ? 'Mudar ou tirar' : 'Escolher o momento'}
      </button>
      {open && <WritePlanDialog onClose={() => setOpen(false)} />}
    </section>
  )
}
