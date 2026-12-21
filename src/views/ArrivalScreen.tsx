import '@fontsource/caveat/latin-600.css'
import { Feather, Globe2, Dices } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { lastFicha } from '../logic/atlas'
import { arrivalChoices, greetingOf, lightOf, tailOf, type ChoiceId } from '../logic/arrival'
import { lastSceneOf } from '../logic/lastScene'
import { worldFaceImage } from '../logic/worldFace'
import { nextNoteOf } from '../logic/homeToday'
import { Picture } from '../images/Picture'
import { universeKind } from '../model/kind'
import { bookScenes, byId, sceneTitle } from '../model/universe'
import { recall, remember } from '../state/prefs'
import { useWorkspace } from '../state/workspace'
import { Rosto } from '../ui/Rosto'
import { CareCard } from './CareCard'
import { MesaCard } from './MesaCard'
import { DailyQuestionCard } from './DailyQuestionCard'
import { FreshStartCard, YearReviewCard } from './SeasonCards'
import { WeekLetterCard } from './WeekLetterCard'
import { useBackLayer } from '../ui/useBackLayer'
import { useMediaQuery } from '../ui/useMediaQuery'

const ICON: Record<ChoiceId, typeof Feather> = { escrever: Feather, mundo: Globe2, mesa: Dices }

/** As Boas-vindas (a Chegada do plano 11): "Bom te ver", o bilhete, onde parou, quem estava na cena e o "Hoje é dia de…". */
export function ArrivalScreen({ onClose, lastSeen = null }: { onClose: () => void; lastSeen?: string | null }) {
  const { universe, prefs, setPref, go, bookId } = useWorkspace()
  useBackLayer(onClose)
  const phone = useMediaQuery('(max-width: 520px)')
  const now = new Date()
  const light = lightOf(now)
  // O convite único (D2): na primeira vez que as boas-vindas aparecem neste aparelho, a pessoa escolhe ficar ou desligar.
  const [invite] = useState(() => recall('boas-vindas:convite') === null)
  useEffect(() => {
    if (invite) remember('boas-vindas:convite', '1')
  }, [invite])

  const scenes = bookScenes(universe, bookId)
  const last = lastSceneOf(scenes, recall(bookId ? `cena:${universe.id}:${bookId}` : `cena:${universe.id}`))
  const place = last?.placeId ? byId(universe, 'entities', last.placeId) : undefined
  const faces = [...new Set([last?.povId, ...(last?.presentIds ?? [])].filter((x): x is string => !!x))]
    .map((id) => universe.entities.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => !!e && e.canon !== 'secreto')
    .slice(0, 4)
  const note = nextNoteOf(universe)
  // O fundo (como no Início): o lugar da cena, a capa ou o rosto do mundo.
  const worldImage = useMemo(() => worldFaceImage(universe), [universe])
  const bg = (place?.canon !== 'secreto' ? place?.image : null) ?? universe.settings.cover ?? worldImage
  const sceneNo = last ? scenes.findIndex((s) => s.id === last.id) + 1 : 0
  const excerpt = last?.text.trim() ? tailOf(last.text, phone ? 150 : 260) : ''
  // Sem cena com texto (quem cria mundos): onde se parou é a ficha mexida por último.
  const stopped = useMemo(() => (excerpt ? null : lastFicha(universe)), [excerpt, universe])
  const stoppedEntity = stopped ? universe.entities.find((e) => e.id === stopped.id) : undefined
  const choices = arrivalChoices({
    hasText: universe.scenes.some((s) => s.text.trim()),
    hasGroups: universe.groups.length > 0,
    campaign: universeKind(universe) === 'campanha',
    perfil: prefs.perfil,
    sceneTitle: last ? sceneTitle(last) : null,
    entityName: stopped?.name ?? null,
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const choose = (id: ChoiceId) => {
    onClose()
    if (id === 'escrever') go('escrever', last?.id ?? null)
    else if (id === 'mundo') go('fichas', stopped?.id ?? null)
    else go('rpg')
  }

  return (
    <div className="arrival" data-light={light} role="dialog" aria-modal="true" aria-label="Boas-vindas">
      {bg && (
        <div className="arrival-bg" aria-hidden="true">
          <Picture value={bg} alt="" />
        </div>
      )}
      <div className="arrival-card">
        <div className="arrival-top">
          <p className="arrival-universe">{universe.name}</p>
          <p className="arrival-hello">{greetingOf(now)}</p>
        </div>
        <h2 className="arrival-title">Bom te ver de volta.</h2>

        {excerpt && last && (
          <section className="arrival-where" aria-label="Onde você parou">
            <div className="arrival-where-head">
              <span className="arrival-eyebrow">Onde você parou{sceneNo > 0 ? ` · cena ${sceneNo}` : ''}</span>
              {faces.length > 0 && (
                <span className="arrival-faces" role="img" aria-label={`Estavam na cena: ${faces.map((e) => e.name || 'Sem nome').join(', ')}`}>
                  {faces.map((e) => (
                    <Rosto key={e.id} ficha={e} size="p" />
                  ))}
                </span>
              )}
            </div>
            <p className="arrival-where-title">{sceneTitle(last)}</p>
            <p className="arrival-excerpt">{excerpt}</p>
          </section>
        )}
        {stopped && stoppedEntity && (
          <section className="arrival-where" aria-label="Onde você parou">
            <span className="arrival-eyebrow">Onde você parou</span>
            <p className="arrival-stopped">
              <Rosto ficha={stoppedEntity} size="m" /> <span>Você parou na ficha de <strong>{stopped.name}</strong>.</span>
            </p>
          </section>
        )}

        {note && (
          <p className="arrival-note">
            <span className="arrival-note-label">Seu bilhete para hoje</span>
            {note.text}
          </p>
        )}

        <h3 className="arrival-h">Hoje é dia de…</h3>
        <div className="arrival-choices" data-count={choices.length}>
          {choices.map((c, i) => {
            const Icon = ICON[c.id]
            return (
              <button key={c.id} type="button" className="arrival-choice" autoFocus={i === 0} onClick={() => choose(c.id)}>
                <Icon size={20} aria-hidden="true" />
                <span className="arrival-choice-label">{c.label}</span>
                <span className="arrival-choice-hint">{c.hint}</span>
              </button>
            )
          })}
        </div>
        <div className="arrival-more">
          <MesaCard onLeave={onClose} />
          <FreshStartCard lastSeen={lastSeen} />
          <YearReviewCard />
          <WeekLetterCard />
          <DailyQuestionCard />
          <CareCard onLeave={onClose} />
        </div>
        <button type="button" className="arrival-look" onClick={onClose}>
          Só quero olhar
        </button>
        {invite && (
          <p className="arrival-invite" role="note">
            Esta tela aparece na primeira abertura do dia. Dá para mudar quando quiser, em Ajustes.
            <button
              type="button"
              className="arrival-look"
              onClick={() => {
                setPref('chegada', false)
                onClose()
              }}
            >
              Não mostrar mais
            </button>
          </p>
        )}
      </div>
    </div>
  )
}
