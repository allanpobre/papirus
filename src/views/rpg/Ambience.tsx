import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { autoSound, SOUND_LABEL, SOUNDS, type Sound } from '../../rpg/ambience'
import { recall, remember } from '../../state/prefs'
import { ambienceVolume, playAmbience, wakeAmbience } from '../../ui/ambiencePlayer'

/** O que a pessoa escolheu: nada, o som que combina com cada cena, ou um só. */
type Choice = 'nenhum' | 'cena' | Sound

const asChoice = (v: string | null): Choice => (v === 'cena' || SOUNDS.some((s) => s === v) ? (v as Choice) : 'nenhum')
const asVolume = (v: string | null) => {
  const n = Number(v)
  return v !== null && n >= 0 && n <= 1 ? n : 0.5
}

export interface Ambience {
  choice: Choice
  /** O que combina com a cena de agora (ou a luta). */
  auto: Sound
  playing: Sound | null
  volume: number
  pick: (c: Choice) => void
  setVolume: (v: number) => void
}

/** O som de ambiente enquanto a sessão está na tela. Começa desligado; a escolha e o volume ficam neste aparelho. */
export function useAmbience(scene: Parameters<typeof autoSound>[0], fighting: boolean): Ambience {
  const [choice, setChoice] = useState<Choice>(() => asChoice(recall('sessao-som')))
  const [volume, setLevel] = useState(() => asVolume(recall('sessao-som-volume')))
  const auto = autoSound(scene, fighting)
  const playing = choice === 'nenhum' ? null : choice === 'cena' ? auto : choice

  useEffect(() => ambienceVolume(volume), [volume])
  useEffect(() => void playAmbience(playing), [playing])
  // Saiu da sessão: silêncio.
  useEffect(() => () => void playAmbience(null), [])
  // Voltou à sessão com o som ligado: o navegador só deixa tocar depois do primeiro toque.
  useEffect(() => {
    if (!playing) return
    const signs = ['pointerup', 'keydown'] as const
    for (const s of signs) addEventListener(s, wakeAmbience)
    return () => {
      for (const s of signs) removeEventListener(s, wakeAmbience)
    }
  }, [playing])

  return {
    choice,
    auto,
    playing,
    volume,
    pick: (c) => {
      setChoice(c)
      remember('sessao-som', c === 'nenhum' ? null : c)
      // Já dentro do toque, para o navegador deixar.
      const next = c === 'nenhum' ? null : c === 'cena' ? auto : c
      void playAmbience(next)
    },
    setVolume: (v) => {
      setLevel(v)
      remember('sessao-som-volume', String(v))
    },
  }
}

/** Escolher o som: desligado, o que combina com a cena, ou um da lista. */
export function AmbiencePanel({ som }: { som: Ambience }) {
  const { choice, auto, playing, volume } = som
  return (
    <div className="som">
      <div className="som-jeitos" role="group" aria-label="Som de ambiente">
        <button type="button" className="som-bt" aria-pressed={choice === 'nenhum'} onClick={() => som.pick('nenhum')}>
          <VolumeX size={18} aria-hidden="true" /> Desligado
        </button>
        <button type="button" className="som-bt" aria-pressed={choice === 'cena'} onClick={() => som.pick('cena')}>
          <Volume2 size={18} aria-hidden="true" />
          <span>
            Acompanhar a cena
            <small>agora: {SOUND_LABEL[auto]}</small>
          </span>
        </button>
      </div>
      <label className="som-volume">
        <span>Volume</span>
        <input type="range" min={0} max={1} step={0.05} value={volume} disabled={!playing} aria-valuetext={`${Math.round(volume * 100)}%`} onChange={(e) => som.setVolume(Number(e.target.value))} />
      </label>
      <h3 className="section-label">Ou um só, até você trocar</h3>
      <ul className="som-lista plain-list" aria-label="Sons">
        {SOUNDS.map((s) => (
          <li key={s}>
            <button type="button" className="som-bt" aria-pressed={choice === s} onClick={() => som.pick(s)}>
              {SOUND_LABEL[s]}
            </button>
          </li>
        ))}
      </ul>
      <p className="muted small">Toca neste aparelho, e não no celular dos jogadores. Para a mesa ouvir, ligue uma caixa de som, ou a TV pelo cabo. Não ouviu nada? Veja o volume e o modo silencioso do aparelho.</p>
    </div>
  )
}
