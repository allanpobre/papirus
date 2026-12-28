import { RATE, renderAmbience, type Sound } from '../rpg/ambience'

/*
 * Quem toca o som de ambiente: um por vez, repetindo sem emenda, e a troca cruza um com o outro. O som é feito na hora
 * num canto do navegador (worker) e os últimos ficam guardados, para voltar a uma cena sem esperar.
 */
const FADE = 1.6
const KEEP = 3

let ctx: AudioContext | null = null
let master: GainNode | null = null
let level = 0.5
let now: { sound: Sound; gain: GainNode; source: AudioBufferSourceNode } | null = null
let wanted: Sound | null = null
let rest: ReturnType<typeof setTimeout> | undefined
const ready = new Map<Sound, AudioBuffer>()
/** Os que estão sendo feitos: pedir de novo espera o mesmo, em vez de fazer duas vezes. */
const making = new Map<Sound, ReturnType<typeof make>>()

const curve = (v: number) => v * v

function audio(): AudioContext | null {
  if (ctx) return ctx
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  ctx = new Ctor()
  master = ctx.createGain()
  master.gain.value = curve(level)
  master.connect(ctx.destination)
  return ctx
}

function make(sound: Sound): Promise<[Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>]> {
  return new Promise((done) => {
    // Navegador que não abre o worker: faz aqui mesmo, com uma pequena parada.
    const here = () => done(renderAmbience(sound))
    try {
      const w = new Worker(new URL('./ambience.worker.ts', import.meta.url), { type: 'module' })
      w.onmessage = (e: MessageEvent<{ left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer> }>) => {
        done([e.data.left, e.data.right])
        w.terminate()
      }
      w.onerror = () => {
        w.terminate()
        here()
      }
      w.postMessage(sound)
    } catch {
      here()
    }
  })
}

async function bufferOf(c: AudioContext, sound: Sound): Promise<AudioBuffer> {
  let buffer = ready.get(sound)
  if (!buffer) {
    let work = making.get(sound)
    if (!work) {
      work = make(sound)
      making.set(sound, work)
      void work.finally(() => making.delete(sound))
    }
    const sides = await work
    buffer = c.createBuffer(2, sides[0].length, RATE)
    sides.forEach((s, i) => buffer!.copyToChannel(s, i))
  }
  // O usado por último vai para o fim da fila; o mais antigo sai.
  ready.delete(sound)
  ready.set(sound, buffer)
  for (const old of ready.keys()) if (ready.size > KEEP) ready.delete(old)
  return buffer
}

/** Os navegadores só tocam depois de um toque ou tecla na página: chame dentro de um. */
export function wakeAmbience() {
  // No iPhone, uma ligação ou a tela bloqueada deixam o áudio "interrompido", e não "suspenso": os dois precisam acordar.
  if (wanted && ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => undefined)
}

/** No iPhone, a chave de silencioso cala o som das páginas; como tocador, ele sai. Os outros navegadores não têm isto. */
function asPlayer(on: boolean) {
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (session) session.type = on ? 'playback' : 'auto'
}

function fadeOut(c: AudioContext) {
  if (!now) return
  const { gain, source } = now
  now = null
  gain.gain.cancelScheduledValues(c.currentTime)
  gain.gain.setValueAtTime(gain.gain.value, c.currentTime)
  gain.gain.linearRampToValueAtTime(0, c.currentTime + FADE)
  source.stop(c.currentTime + FADE + 0.05)
}

/** Toca este som (ou silêncio), no lugar do que tocava. */
export async function playAmbience(sound: Sound | null): Promise<void> {
  wanted = sound
  clearTimeout(rest)
  if (!sound) {
    if (!ctx) return
    fadeOut(ctx)
    // Em silêncio, o áudio dorme: não gasta bateria.
    rest = setTimeout(() => {
      void ctx?.suspend().catch(() => undefined)
      asPlayer(false)
    }, (FADE + 0.2) * 1000)
    return
  }
  const c = audio()
  if (!c || !master) return
  asPlayer(true)
  wakeAmbience()
  if (now?.sound === sound) return
  const buffer = await bufferOf(c, sound)
  // Enquanto o som era feito, a cena mudou de novo.
  if (wanted !== sound || (now as { sound: Sound } | null)?.sound === sound) return
  fadeOut(c)
  const gain = c.createGain()
  gain.gain.setValueAtTime(0, c.currentTime)
  gain.gain.linearRampToValueAtTime(1, c.currentTime + FADE)
  gain.connect(master)
  const source = c.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.connect(gain)
  source.start()
  now = { sound, gain, source }
}

/** O volume, de 0 a 1. */
export function ambienceVolume(v: number) {
  level = v
  if (ctx && master) master.gain.setTargetAtTime(curve(v), ctx.currentTime, 0.05)
}
