import type { TurnEvent } from '../domain/types'

type Cue = { pitch: number; duration: number; delay?: number; wave?: OscillatorType }
const cues = {
  ingredientChopped: [{ pitch: 195, duration: .045, wave: 'triangle' }],
  cookReady: [{ pitch: 588, duration: .16 }, { pitch: 784, delay: .085, duration: .18 }],
  bell: [{ pitch: 698, duration: .18 }, { pitch: 880, delay: .12, duration: .21 }],
  delivered: [{ pitch: 523, duration: .16 }, { pitch: 659, delay: .09, duration: .16 }, { pitch: 784, delay: .18, duration: .24 }],
} satisfies Partial<Record<TurnEvent['kind'], readonly Cue[]>>
type Audible = keyof typeof cues

export function createSoundControls(root: HTMLElement) {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-sound]')]
  const active = new Set<OscillatorNode>()
  let audio: AudioContext | undefined
  let enabled = false
  let request = 0

  function sync() {
    for (const button of buttons) button.setAttribute('aria-pressed', String(enabled))
  }

  function stop() {
    for (const tone of active) tone.stop()
    active.clear()
  }

  async function toggle() {
    const token = ++request
    if (enabled) {
      enabled = false
      stop()
      sync()
      return
    }
    try {
      audio ??= new AudioContext()
      await audio.resume()
      if (token === request) {
        enabled = audio.state === 'running'
        sync()
      }
    } catch {
      if (token === request) {
        enabled = false
        sync()
      }
    }
  }

  for (const button of buttons) button.addEventListener('click', toggle)
  sync()

  return {
    play(events: readonly TurnEvent[]) {
      if (!enabled || !audio || audio.state !== 'running') return
      const cue = [...events].reverse().find(event => Object.hasOwn(cues, event.kind))
      if (!cue) return
      for (const { pitch, duration, delay = 0, wave = 'sine' } of cues[cue.kind as Audible] as readonly Cue[]) {
        const expiresAt = audio.currentTime + delay
        const tone = audio.createOscillator()
        const gain = audio.createGain()
        tone.type = wave
        tone.frequency.setValueAtTime(pitch, expiresAt)
        gain.gain.setValueAtTime(.001, expiresAt)
        gain.gain.exponentialRampToValueAtTime(.11, expiresAt + .008)
        gain.gain.exponentialRampToValueAtTime(.001, expiresAt + duration)
        tone.connect(gain).connect(audio.destination)
        tone.addEventListener('ended', () => {
          active.delete(tone)
          tone.disconnect()
          gain.disconnect()
        }, { once: true })
        active.add(tone)
        tone.start(expiresAt)
        tone.stop(expiresAt + duration)
      }
    },
    stop,
    dispose() {
      request++
      stop()
      for (const button of buttons) button.removeEventListener('click', toggle)
      if (audio) void audio.close().catch(() => {})
    },
  }
}
