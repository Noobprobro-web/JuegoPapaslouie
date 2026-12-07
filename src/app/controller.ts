import { ActiveClock } from './clock'
import { applyCommand } from '../domain/commands'
import { createIdleState } from '../domain/session'
import { advanceTo, startSession } from '../domain/timeline'
import type { Command, Rejection, SessionState, TurnConfig, TurnEvent } from '../domain/types'

export type PauseReason = 'manual' | 'hidden'
type Control = 'start' | 'practice' | 'official' | 'again' | 'pause' | 'resume' | 'confirm' | 'cancel' | 'restart'
export type Intent = Readonly<{ surface: number; action: Control | Command }>

export interface TurnSnapshot {
  readonly state: SessionState
  readonly surface: number
  readonly pauseReason: PauseReason | null
  readonly confirming: boolean
  readonly failedStart: boolean
}

export interface Publication {
  readonly events: readonly TurnEvent[]
  readonly rejection?: Rejection
  readonly control?: Control
}

interface TurnRuntime {
  readonly clock: ActiveClock
  visible(): boolean
  schedule(callback: () => void): () => void
  observeVisibility(callback: () => void): () => void
  publish(snapshot: TurnSnapshot, change: Publication): void
}

export class TurnController {
  #runtime: TurnRuntime
  #snapshot: TurnSnapshot
  #session = 0
  #pending: { cancel?: () => void } | null = null
  #unobserve: () => void
  #disposed = false
  #official: TurnConfig
  #practice?: TurnConfig

  constructor(config: TurnConfig, runtime: TurnRuntime, practice?: TurnConfig) {
    this.#runtime = runtime
    this.#official = config
    this.#practice = practice
    this.#snapshot = {
      state: createIdleState(config), surface: 0, pauseReason: null, confirming: false, failedStart: false,
    }
    this.#unobserve = runtime.observeVisibility(() => {
      if (!runtime.visible()) this.#pause('hidden')
    })
  }

  get snapshot(): TurnSnapshot {
    return this.#snapshot
  }

  #publish(state: SessionState, change: Publication, overrides: Partial<TurnSnapshot> = {}): void {
    const { state: before, surface } = this.#snapshot
    const confirming = overrides.confirming ?? this.#snapshot.confirming
    const changedSurface = before.phase !== state.phase || before.sessionId !== state.sessionId ||
      confirming !== this.#snapshot.confirming
    this.#snapshot = { ...this.#snapshot, ...overrides, state, surface: surface + Number(changedSurface) }
    this.#runtime.publish(this.#snapshot, change)
    this.#schedule()
  }

  #schedule(): void {
    if (this.#disposed || this.#snapshot.state.phase !== 'running') {
      const pending = this.#pending
      this.#pending = null
      pending?.cancel?.()
      return
    }
    if (this.#pending) return
    const token: { cancel?: () => void } = {}
    this.#pending = token
    token.cancel = this.#runtime.schedule(() => {
      if (this.#pending !== token) return
      this.#pending = null
      const state = this.#snapshot.state
      const next = advanceTo(state, this.#runtime.clock.sample().targetMs ?? state.elapsedMs)
      this.#publish(next.state, { events: next.events })
    })
  }

  #start(control: Control, config = this.#snapshot.state.config): void {
    if (!this.#runtime.visible()) return
    const { state } = this.#snapshot
    if (this.#runtime.clock.start().targetMs === null) {
      this.#publish(state, { events: [], control }, { failedStart: true })
      return
    }
    const started = startSession(config, String(++this.#session))
    this.#publish(started.state, { events: started.events, control }, {
      pauseReason: null, confirming: false, failedStart: false,
    })
  }

  #pause(reason: PauseReason): void {
    const { state } = this.#snapshot
    if (this.#disposed || state.phase !== 'running') return
    const next = advanceTo(state, this.#runtime.clock.pause().targetMs ?? state.elapsedMs)
    if (next.state.phase === 'finished') {
      this.#publish(next.state, { events: next.events })
      return
    }
    this.#publish({ ...next.state, phase: 'paused' }, { events: next.events, control: 'pause' }, {
      pauseReason: reason, confirming: false,
    })
  }

  dispatch(intent: Intent): void {
    const { state, surface, confirming } = this.#snapshot
    if (this.#disposed || intent.surface !== surface) return
    const { action } = intent
    if (typeof action !== 'string') {
      if (state.phase !== 'running' || action.sessionId !== state.sessionId) return
      if (!this.#runtime.visible()) {
        this.#pause('hidden')
        return
      }
      const next = advanceTo(state, this.#runtime.clock.sample().targetMs ?? state.elapsedMs)
      if (next.state.phase === 'finished') {
        this.#publish(next.state, { events: next.events })
        return
      }
      const applied = applyCommand(next.state, action)
      this.#publish(applied.state, { events: [...next.events, ...applied.events], rejection: applied.rejection })
      return
    }

    switch (action) {
      case 'start':
        if (state.phase === 'idle') this.#start(action)
        break
      case 'practice':
        if (state.phase === 'idle' && this.#practice) this.#start(action, this.#practice)
        break
      case 'official':
        if (state.phase === 'finished' && state.config === this.#practice) this.#start(action, this.#official)
        break
      case 'again':
        if (state.phase === 'finished') this.#start(action)
        break
      case 'pause':
        this.#pause('manual')
        break
      case 'resume':
        if (state.phase === 'paused' && !confirming && this.#runtime.visible()) {
          if (this.#runtime.clock.resume().targetMs === null) return
          this.#publish({ ...state, phase: 'running' }, { events: [], control: action }, { pauseReason: null })
        }
        break
      case 'confirm':
      case 'cancel':
        if (state.phase === 'paused' && confirming === (action === 'cancel')) {
          this.#publish(state, { events: [], control: action }, { confirming: !confirming })
        }
        break
      case 'restart':
        if (state.phase === 'paused' && confirming) this.#start(action)
        break
    }
  }

  dispose(): void {
    if (this.#disposed) return
    this.#disposed = true
    this.#schedule()
    this.#unobserve()
  }
}
