import { clearStation } from './station'
import type { EventDetails, OrderConfig, OrderOutcome, SessionState, TurnConfig, TurnEvent } from './types'

export function createIdleState(config: TurnConfig): SessionState {
  return {
    config,
    sessionId: '',
    phase: 'idle',
    elapsedMs: 0,
    arrivalCursor: 0,
    queue: [],
    activeOrderId: null,
    station: clearStation(),
    prep: null,
    outcomes: [],
    bellRung: false,
    deliveryCheckOrderId: null,
    nextOccupationId: 1,
    result: null,
  }
}

export function activeOrder(state: SessionState): OrderConfig | undefined {
  return state.config.orders.find(order => order.id === state.activeOrderId)
}

export function eventAt(state: SessionState, details: EventDetails): TurnEvent {
  return { ...details, sessionId: state.sessionId, atMs: state.elapsedMs }
}

export function clearActive(state: SessionState): SessionState {
  return { ...state, activeOrderId: null, station: clearStation(), prep: null, deliveryCheckOrderId: null }
}

export function resolveOrder(
  state: SessionState,
  order: OrderConfig,
  outcome: { status: 'delivered' } | { status: 'abandoned'; from: 'queue' | 'active' },
): OrderOutcome {
  return { ...outcome, orderId: order.id, configIndex: order.configIndex, atMs: state.elapsedMs }
}

export function finishIfResolved(state: SessionState, events: TurnEvent[]): SessionState {
  if (state.phase !== 'running' || state.outcomes.length !== state.config.orders.length) return state
  const delivered = state.outcomes.filter(outcome => outcome.status === 'delivered').length
  const result = {
    won: delivered >= state.config.winThreshold,
    delivered,
    abandoned: state.outcomes.length - delivered,
    outcomes: [...state.outcomes].sort((a, b) => a.configIndex - b.configIndex),
    atMs: state.elapsedMs,
  }
  events.push(eventAt(state, { kind: 'finished', result }))
  return { ...state, phase: 'finished', result }
}
