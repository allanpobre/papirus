import { renderAmbience, type Sound } from '../rpg/ambience'

// A conta de cada som leva de meio segundo a alguns segundos num celular simples: aqui ela não trava a sessão.
onmessage = (e: MessageEvent<Sound>) => {
  const [left, right] = renderAmbience(e.data)
  ;(postMessage as (m: unknown, transfer: Transferable[]) => void)({ sound: e.data, left, right }, [left.buffer, right.buffer])
}
