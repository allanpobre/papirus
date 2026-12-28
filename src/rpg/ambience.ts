import { fold } from '../logic/text'
import type { Scenery } from '../model/schema'

/*
 * O som de ambiente da sessão. Como os cenários, é feito pelo próprio app: nada para baixar, funciona sem internet e
 * ninguém precisa preparar nada. Aqui ficam os nomes, o som que combina com cada cena e a conta de cada um
 * (`renderAmbience`), que é só número: quem toca é `ui/ambiencePlayer.ts`.
 */
export const SOUNDS = ['chuva', 'tempestade', 'vento', 'mar', 'riacho', 'passaros', 'noite', 'fogueira', 'caverna', 'vozes', 'misterio', 'tambores'] as const
export type Sound = (typeof SOUNDS)[number]

export const SOUND_LABEL: Record<Sound, string> = {
  chuva: 'Chuva',
  tempestade: 'Tempestade',
  vento: 'Vento',
  mar: 'Mar',
  riacho: 'Riacho',
  passaros: 'Pássaros',
  noite: 'Noite no mato',
  fogueira: 'Fogueira',
  caverna: 'Caverna',
  vozes: 'Gente conversando',
  misterio: 'Mistério',
  tambores: 'Tambores de luta',
}

const BY_SCENERY: Record<Scenery, Sound> = {
  campo: 'passaros',
  floresta: 'noite',
  montanha: 'vento',
  desfiladeiro: 'vento',
  castelo: 'fogueira',
  cidade: 'vozes',
  salao: 'vozes',
  caverna: 'caverna',
  mar: 'mar',
  neve: 'vento',
  deserto: 'vento',
  espaco: 'misterio',
}

/** O que se diz da cena e o cenário não mostra: o tempo, o fogo, a água, o medo. "Raios de sol" e "fenda temporal" não são tempestade. */
const WORDS: [Sound, RegExp][] = [
  ['tempestade', /\b(tempestade|trovoada|trovao|trovoes|relampago|raios\b(?! (de|do|da) (sol|luz|lua)| solares))|(^|\b(o|um|do|no|ao|num|sob|forte) )temporal\b/],
  ['chuva', /\b(chuva|chuvos|chove|chovendo|garoa)/],
  ['fogueira', /\b(fogueira|acampamento|acampad|lareira|braseiro)/],
  ['riacho', /\b(riacho|corrego|cachoeira|rios?\b(?! de janeiro))/],
  ['misterio', /\b(misterio|assombr|fantasma|ritual|maldic|maldit|sussurro|sombri)/],
]

/** O som que combina com a cena; numa luta, os tambores. */
export function autoSound(scene: { title: string; mood: string; scenery: Scenery }, fighting: boolean): Sound {
  if (fighting) return 'tambores'
  const text = fold(`${scene.title} ${scene.mood}`)
  return WORDS.find(([, re]) => re.test(text))?.[0] ?? BY_SCENERY[scene.scenery]
}

/** Quanto dura cada volta (segundos): comprida o bastante para não se notar a repetição. */
export const LOOP_SECONDS = 32
/** Amostras por segundo: os sons de ambiente quase não têm agudo, e assim a conta fica leve no celular. */
export const RATE = 22_050

/** Os sons feitos de coisas soltas (um canto, uma gota) parecem mais fortes do que a média diz: ficam mais baixos. */
const FORCE: Partial<Record<Sound, number>> = { passaros: 0.04, noite: 0.04, caverna: 0.06, fogueira: 0.08, vozes: 0.09, tambores: 0.1 }

type Wave = Float32Array<ArrayBuffer>
const TAU = Math.PI * 2

/** Sorteio que dá sempre o mesmo resultado: o som é o mesmo em todo aparelho. */
function dice(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    s >>>= 0
    return s / 4294967296
  }
}

/**
 * Renderiza um som em dois canais, pronto para repetir sem emenda: o ruído contínuo cruza o fim com o começo, e o que
 * acontece perto do fim (uma gota, um trovão) termina no começo da volta.
 */
export function renderAmbience(sound: Sound, seconds = LOOP_SECONDS, rate = RATE): [Wave, Wave] {
  const n = Math.round(seconds * rate)
  const sides = [new Float32Array(n), new Float32Array(n)] as [Wave, Wave]
  const rnd = dice(SOUNDS.indexOf(sound) * 7919 + 17)
  /** Um vaivém lento que fecha com a volta: `turns` vezes, de 0 a 1. */
  const sway = (i: number, turns: number, phase = 0) => 0.5 + 0.5 * Math.sin((i / n) * TAU * turns + phase)

  /** Ruído filtrado entre `low` e `high` (Hz), diferente em cada lado. `gain` pode mudar com o tempo. */
  const hiss = (low: number, high: number | ((i: number) => number), gain: number | ((i: number, side: number) => number)) => {
    const fade = Math.min(rate, Math.floor(n / 4))
    sides.forEach((out, side) => {
      const head = new Float32Array(fade)
      const hp = 1 - Math.exp((-TAU * low) / rate)
      let [a, b, base] = [0, 0, 0]
      for (let i = 0; i < n + fade; i++) {
        const k = i % n
        const lp = 1 - Math.exp((-TAU * (typeof high === 'number' ? high : high(k))) / rate)
        a += lp * (rnd() * 2 - 1 - a)
        b += lp * (a - b)
        base += hp * (b - base)
        const v = (b - base) * (typeof gain === 'number' ? gain : gain(k, side))
        if (i < fade) head[i] = v
        else if (i < n) out[i] += v
        // O fim da volta morre enquanto o começo nasce, na mesma força.
        else out[i - n] += v * Math.cos(((i - n) / fade) * (Math.PI / 2)) + head[i - n] * Math.sin(((i - n) / fade) * (Math.PI / 2))
      }
    })
  }

  /** Algo que acontece em `at` (segundos): `make` dá o valor `t` segundos depois. `pan`: 0 esquerda, 1 direita. */
  const hit = (at: number, length: number, pan: number, make: (t: number, i: number) => number) => {
    const from = Math.floor(at * rate)
    const count = Math.floor(length * rate)
    const [l, r] = [Math.cos((pan * Math.PI) / 2), Math.sin((pan * Math.PI) / 2)]
    for (let i = 0; i < count; i++) {
      const v = make(i / rate, i)
      const k = (from + i) % n
      sides[0][k] += v * l
      sides[1][k] += v * r
    }
  }
  /** Uma nota que nasce rápido e morre devagar; `to` escorrega a altura. */
  const note = (at: number, pan: number, from: number, to: number, decay: number, gain: number, attack = 0.004) => {
    let phase = 0
    hit(at, decay * 5 + attack, pan, (t) => {
      phase += (TAU * (to + (from - to) * Math.exp(-t / (decay * 0.6)))) / rate
      return Math.sin(phase) * gain * Math.min(1, t / attack) * Math.exp(-t / decay)
    })
  }
  const times = (perSecond: number, each: (at: number) => void) => {
    for (let k = 0, count = Math.round(perSecond * seconds); k < count; k++) each(((k + rnd()) / count) * seconds)
  }

  const rain = (gain: number) => {
    hiss(700, 3600, gain)
    hiss(120, 800, gain * 1.2)
    times(22, (at) => note(at, rnd(), 2200 + rnd() * 2600, 1400 + rnd() * 800, 0.006 + rnd() * 0.008, gain * (0.1 + rnd() * 0.3), 0.001))
  }
  const wind = (gain: number, turns = 3) => {
    hiss(140, (i) => 260 + 620 * sway(i, turns) * sway(i, turns * 2 + 1, 1.3), (i, side) => gain * (0.35 + 0.65 * sway(i, turns, side * 0.7)) * 1.6)
    hiss(500, (i) => 900 + 700 * sway(i, turns + 2, 2), (i, side) => gain * 0.5 * sway(i, turns, side) ** 3)
  }

  switch (sound) {
    case 'chuva':
      rain(1)
      break
    case 'tempestade': {
      rain(0.9)
      wind(0.8, 4)
      for (const [at, pan, far] of [[3.5, 0.3, 1], [14, 0.75, 0.55], [24.5, 0.45, 0.8]] as const) {
        let [a, b] = [0, 0]
        hit((at / 32) * seconds, 6, pan, (t) => {
          const lp = 1 - Math.exp((-TAU * (60 + 340 * Math.exp(-t * 1.6))) / rate)
          a += lp * (rnd() * 2 - 1 - a)
          b += lp * (a - b)
          const rumble = 0.55 + 0.45 * Math.sin(t * 7 + 2 * Math.sin(t * 2.3))
          return b * 16 * far * rumble * Math.min(1, t / 0.05) * Math.exp(-t / 1.5) * Math.max(0, 1 - t / 6)
        })
      }
      break
    }
    case 'vento':
      wind(1.2)
      break
    case 'mar': {
      // Quatro ondas por volta: sobem depressa, quebram e voltam chiando.
      const wave = (i: number, late: number) => {
        const p = (((i / n) * 4 - late) % 1 + 1) % 1
        return p < 0.3 ? (p / 0.3) ** 2 : Math.exp(-(p - 0.3) * 4.2)
      }
      hiss(60, 420, (i, side) => 1.3 * (0.3 + 0.7 * wave(i, side * 0.02)))
      hiss(500, 4200, (i, side) => 0.75 * (0.06 + 0.94 * wave(i, 0.05 + side * 0.03) ** 1.5))
      break
    }
    case 'riacho':
      hiss(350, 2400, (i, side) => 0.7 * (0.75 + 0.25 * sway(i, 9, side)))
      hiss(120, 500, 0.5)
      times(16, (at) => {
        const f = 380 + rnd() * 900
        note(at, 0.2 + rnd() * 0.6, f, f * (1.25 + rnd() * 0.5), 0.02 + rnd() * 0.035, 0.05 + rnd() * 0.09, 0.006)
      })
      break
    case 'passaros':
      wind(0.07, 2)
      // Três pássaros, cada um com o seu canto e o seu canto da tela.
      for (const [every, pan, base, notes] of [[0.28, 0.2, 3100, 4], [0.2, 0.8, 4000, 7], [0.14, 0.55, 2300, 2]] as const)
        times(every, (at) => {
          const count = notes + Math.floor(rnd() * 2)
          for (let k = 0; k < count; k++) {
            const f = base * (0.92 + rnd() * 0.22)
            note(at + k * (0.55 / notes), pan, f, f * (k % 2 ? 1.18 : 0.84), 0.028 + rnd() * 0.02, 0.05, 0.012)
          }
        })
      break
    case 'noite': {
      wind(0.09, 2)
      // Dois grilos fora de compasso e uma coruja longe.
      for (const [every, pan, f, gain] of [[0.62, 0.15, 4100, 0.035], [0.79, 0.85, 3650, 0.026]] as const) {
        const count = Math.round(seconds / every)
        for (let k = 0; k < count; k++) for (let p = 0; p < 3; p++) note((k / count) * seconds + p * 0.045, pan, f, f, 0.012, gain * (0.7 + 0.3 * Math.sin((k / count) * TAU * 3)), 0.005)
      }
      for (const at of [6, 21.5]) for (const [late, long] of [[0, 0.1], [0.42, 0.26]] as const) note((at / 32) * seconds + late, 0.68, 370, 345, long, 0.06, 0.06)
      break
    }
    case 'fogueira':
      hiss(50, 380, (i, side) => 1.1 * (0.7 + 0.3 * sway(i, 23, side)))
      hiss(700, 3200, (i) => 0.1 * sway(i, 11))
      times(11, (at) => {
        const [loud, short] = [rnd() ** 4, 0.002 + rnd() * 0.006]
        let last = 0
        hit(at, short * 6, 0.25 + rnd() * 0.5, (t) => {
          const v = rnd() * 2 - 1
          const high = v - last * 0.6
          last = v
          return high * (0.04 + 0.5 * loud) * Math.exp(-t / short)
        })
      })
      break
    case 'caverna':
      hiss(50, 220, (i) => 0.5 * (0.6 + 0.4 * sway(i, 2)))
      hiss(250, 700, (i, side) => 0.16 * sway(i, 3, side * 2))
      times(0.75, (at) => {
        const [f, pan, gain] = [850 + rnd() * 900, 0.15 + rnd() * 0.7, 0.05 + rnd() * 0.09]
        // Cada gota volta três vezes, mais fraca e do outro lado.
        for (let e = 0; e < 4; e++) note(at + e * 0.31, e % 2 ? 1 - pan : pan, f * 0.8, f, 0.045, gain * 0.45 ** e, 0.002)
      })
      break
    case 'vozes': {
      // Oito pessoas longe demais para se entender: o tom de cada voz, em sílabas, frase e pausa.
      for (let p = 0; p < 8; p++) {
        const [pitch, pan] = [p % 2 ? 175 + rnd() * 50 : 100 + rnd() * 35, 0.08 + (p / 7) * 0.84]
        for (let at = rnd() * 2; at < seconds - 0.4; ) {
          const words = 4 + Math.floor(rnd() * 9)
          for (let w = 0; w < words && at < seconds; w++) {
            const [long, f, open] = [0.09 + rnd() * 0.11, pitch * (0.9 + rnd() * 0.28), 380 + rnd() * 420]
            hit(at, long * 1.5, pan, (t) => {
              const x = t / (long * 1.5)
              let v = 0
              for (let h = 1; h <= 7; h++) v += Math.sin(TAU * f * h * t * (1 - x * 0.05)) / (1 + ((f * h - open) / 210) ** 2)
              return v * 0.045 * Math.sin(Math.PI * x) ** 1.4
            })
            at += long + 0.03 + rnd() * 0.05
          }
          at += 0.5 + rnd() * 2.6
        }
      }
      hiss(150, 650, 0.12)
      // Um copo aqui e ali.
      times(0.16, (at) => {
        const [f, pan] = [2100 + rnd() * 900, rnd()]
        note(at, pan, f, f, 0.12, 0.022, 0.001)
        note(at, pan, f * 1.51, f * 1.51, 0.07, 0.014, 0.001)
      })
      break
    }
    case 'misterio': {
      // Notas graves que quase batem: cada uma dá voltas inteiras, para fechar sem emenda.
      for (const [f, gain, turns, pan] of [[55, 0.12, 2, 0.5], [110, 0.13, 3, 0.3], [110.6, 0.12, 2, 0.7], [164.8, 0.1, 5, 0.6], [220.3, 0.08, 4, 0.2], [261.6, 0.06, 3, 0.8], [329.8, 0.035, 5, 0.35]] as const) {
        const whole = Math.round(f * seconds) / seconds
        hit(0, seconds, pan, (t, i) => (Math.sin(TAU * whole * t) + 0.25 * Math.sin(TAU * whole * 2 * t)) * gain * (0.3 + 0.7 * sway(i, turns, turns)))
      }
      hiss(250, (i) => 420 + 500 * sway(i, 2), (i, side) => 0.45 * sway(i, 3, side * 2) ** 2)
      break
    }
    case 'tambores': {
      // 75 batidas por minuto, 40 na volta: o grave no tempo, resposta no contratempo e um chocalho baixo.
      const beats = Math.round((seconds * 75) / 60)
      const step = seconds / beats
      for (let k = 0; k < beats; k++) {
        const bar = k % 4
        // O couro por cima do grave: é ele que se ouve no alto-falante pequeno do celular.
        const drum = (late: number, from: number, to: number, decay: number, gain: number, pan = 0.5) => {
          const at = (k + late) * step
          note(at, pan, from, to, decay, gain, 0.003)
          note(at, pan, from * 2.3, to * 2.9, decay * 0.45, gain * 0.5, 0.002)
          let soft = 0
          hit(at, 0.12, pan, (t) => (soft += 0.35 * (rnd() * 2 - 1 - soft)) * gain * 0.7 * Math.exp(-t / 0.02))
        }
        if (bar === 0) drum(0, 150, 46, 0.3, 0.75)
        if (bar === 2) drum(0, 140, 50, 0.24, 0.6)
        if (bar === 1) drum(0.5, 170, 72, 0.16, 0.34, 0.3)
        if (bar === 3) for (const [late, gain] of [[0, 0.3], [0.5, 0.36], [0.75, 0.42]] as const) drum(late, 190, 84, 0.13, gain, 0.7)
        if (k % 16 === 14) for (const late of [0.25, 0.5, 0.75]) drum(late, 160, 62, 0.15, 0.4, 0.4)
        for (const late of [0, 0.5]) hit((k + late) * step, 0.09, 0.6, (t) => (rnd() * 2 - 1) * 0.03 * Math.exp(-t / 0.018))
      }
      hiss(40, 130, (i) => 0.9 * (0.6 + 0.4 * sway(i, 4)))
      break
    }
  }

  // Todos na mesma força, para trocar de cena sem susto, e sem estourar nos picos.
  let [sum, peak] = [0, 0]
  for (const side of sides)
    for (const v of side) {
      sum += v * v
      if (Math.abs(v) > peak) peak = Math.abs(v)
    }
  const gain = Math.min((FORCE[sound] ?? 0.12) / Math.sqrt(sum / (2 * n) || 1), 0.95 / (peak || 1))
  for (const side of sides) for (let i = 0; i < n; i++) side[i] *= gain
  return sides
}
