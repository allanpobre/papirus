import { describe, expect, it } from 'vitest'
import { autoSound, renderAmbience, SOUND_LABEL, SOUNDS } from './ambience'

const scene = (title: string, mood = '', scenery: Parameters<typeof autoSound>[0]['scenery'] = 'campo') => ({ title, mood, scenery })

describe('o som que combina com a cena', () => {
  it('sai do cenário, e o que se diz da cena vale mais', () => {
    expect(autoSound(scene('Os campos de trigo'), false)).toBe('passaros')
    expect(autoSound(scene('O navio', '', 'mar'), false)).toBe('mar')
    expect(autoSound(scene('Os campos de trigo', 'Chove sem parar.'), false)).toBe('chuva')
    expect(autoSound(scene('Tempestade no porto', '', 'mar'), false)).toBe('tempestade')
    expect(autoSound(scene('O acampamento', '', 'floresta'), false)).toBe('fogueira')
    // "Risos" não é "rio".
    expect(autoSound(scene('Risos na taverna', '', 'salao'), false)).toBe('vozes')
  })
  it('expressões comuns não enganam', () => {
    for (const t of ['Raios de sol na clareira', 'O sol nascente', 'A fenda temporal']) expect(autoSound(scene(t), false)).toBe('passaros')
    for (const t of ['Raios sobre a torre', 'Um temporal', 'Temporal na serra']) expect(autoSound(scene(t), false)).toBe('tempestade')
  })
  it('na luta, tambores', () => expect(autoSound(scene('Os campos', 'Chuva'), true)).toBe('tambores'))
})

describe('o som de cada ambiente', () => {
  const [seconds, rate] = [8, 11_025]
  it.each(SOUNDS)('%s: audível, sem estourar e sem estalo na emenda', (id) => {
    expect(SOUND_LABEL[id]).toBeTruthy()
    for (const side of renderAmbience(id, seconds, rate)) {
      expect(side).toHaveLength(seconds * rate)
      let [sum, peak, jump] = [0, 0, 0]
      side.forEach((v, i) => {
        sum += v * v
        peak = Math.max(peak, Math.abs(v))
        if (i) jump = Math.max(jump, Math.abs(v - side[i - 1]))
      })
      const rms = Math.sqrt(sum / side.length)
      expect(rms).toBeGreaterThan(0.02)
      expect(rms).toBeLessThan(0.2)
      expect(peak).toBeLessThanOrEqual(0.951)
      // Do fim para o começo da volta não salta mais do que já salta no meio.
      expect(Math.abs(side[0] - side[side.length - 1])).toBeLessThanOrEqual(jump)
    }
  })
  it('é sempre o mesmo', () => expect(renderAmbience('chuva', 1, 8000)[0]).toEqual(renderAmbience('chuva', 1, 8000)[0]))
})
