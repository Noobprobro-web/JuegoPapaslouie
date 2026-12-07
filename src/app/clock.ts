type ReadingIssue = 'invalid' | 'backward' | null

interface ClockSample {
  readonly targetMs: number | null
  readonly issue: ReadingIssue
}

export class ActiveClock {
  #read: () => number
  #anchorMs: number | null = null
  #accumulatedMs = 0
  #lastValidReadingMs: number | null = null

  constructor(read: () => number) {
    this.#read = read
  }

  #readTime(): { now: number | null; issue: ReadingIssue } {
    const now = this.#read()
    if (!Number.isFinite(now)) return { now: this.#lastValidReadingMs, issue: 'invalid' }
    if (this.#lastValidReadingMs !== null && now < this.#lastValidReadingMs) {
      return { now: this.#lastValidReadingMs, issue: 'backward' }
    }
    this.#lastValidReadingMs = now
    return { now, issue: null }
  }

  start(): ClockSample {
    const { now, issue } = this.#readTime()
    if (now === null) return { targetMs: null, issue }
    this.#accumulatedMs = 0
    this.#anchorMs = now
    return { targetMs: 0, issue }
  }

  sample(): ClockSample {
    if (this.#anchorMs === null) return { targetMs: Math.floor(this.#accumulatedMs), issue: null }
    const { now, issue } = this.#readTime()
    const activeMs = this.#accumulatedMs + ((now ?? this.#anchorMs) - this.#anchorMs)
    return { targetMs: Math.floor(activeMs), issue }
  }

  pause(): ClockSample {
    if (this.#anchorMs === null) return this.sample()
    const { now, issue } = this.#readTime()
    this.#accumulatedMs += (now ?? this.#anchorMs) - this.#anchorMs
    this.#anchorMs = null
    return { targetMs: Math.floor(this.#accumulatedMs), issue }
  }

  resume(): ClockSample {
    if (this.#anchorMs !== null) return this.sample()
    const { now, issue } = this.#readTime()
    this.#anchorMs = now
    return { targetMs: now === null ? null : Math.floor(this.#accumulatedMs), issue }
  }
}
