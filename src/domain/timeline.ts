import { FifoQueue } from './queue'
import { activeOrder, clearActive, createIdleState, eventAt, finishIfResolved, resolveOrder } from './session'
import type { OrderConfig, OrderOutcome, SessionState, Transition, TurnConfig, TurnEvent } from './types'

export function startSession(config: TurnConfig, sessionId: string): Transition {
  const state: SessionState = { ...createIdleState(config), phase: 'running', sessionId }
  const started = advanceTo(state, 0)
  return { state: started.state, events: [eventAt(state, { kind: 'started' }), ...started.events] }
}

export function nextEventAt(state: SessionState): number | null {
  if (state.phase !== 'running') return null
  const { config, arrivalCursor, bellRung, station } = state
  let at = Math.min(
    config.orders[arrivalCursor]?.arrivalAtMs ?? Infinity,
    activeOrder(state)?.deadlineAtMs ?? Infinity,
    bellRung ? Infinity : config.bellAtMs ?? Infinity,
    station.heater.kind === 'cooking' ? station.heater.endsAtMs : Infinity,
  )
  for (const order of state.queue) at = Math.min(at, order.deadlineAtMs)
  return Number.isFinite(at) ? at : null
}

function processTimestamp(state: SessionState, events: TurnEvent[]): SessionState {
  const { elapsedMs: at, config } = state
  const queue = new FifoQueue(state.queue)
  const abandoned: OrderOutcome[] = []
  const expire = (order: OrderConfig, from: 'queue' | 'active') => {
    abandoned.push(resolveOrder(state, order, { status: 'abandoned', from }))
    events.push(eventAt(state, { kind: 'abandoned', orderId: order.id, from }))
  }

  const active = activeOrder(state)
  if (active?.deadlineAtMs === at) {
    // FIFO admits only an earlier declaration than any still waiting.
    expire(active, 'active')
    state = clearActive(state)
  }
  const queued = queue.size
  for (let i = 0; i < queued; i++) {
    const order = queue.dequeue()
    if (!order) throw new Error('La rotación FIFO perdió un pedido.')
    if (order.deadlineAtMs === at) expire(order, 'queue')
    else queue.enqueue(order)
  }

  let cursor = state.arrivalCursor
  let arriving = config.orders[cursor]
  while (arriving?.arrivalAtMs === at) {
    queue.enqueue(arriving)
    events.push(eventAt(state, { kind: 'arrived', orderId: arriving.id }))
    arriving = config.orders[++cursor]
  }

  const { station, activeOrderId } = state
  const { heater } = station
  if (activeOrderId !== null && heater.kind === 'cooking' && heater.endsAtMs === at) {
    state = { ...state, station: { ...station, heater: { kind: 'ready', work: heater.work } } }
    events.push(eventAt(state, { kind: 'cookReady', orderId: activeOrderId, food: heater.work.product }))
  }

  if (!state.bellRung && config.bellAtMs === at) {
    state = { ...state, bellRung: true }
    events.push(eventAt(state, { kind: 'bell' }))
  }

  return finishIfResolved({
    ...state,
    queue: queue.toArray(),
    arrivalCursor: cursor,
    outcomes: abandoned.length ? [...state.outcomes, ...abandoned] : state.outcomes,
  }, events)
}

export function advanceTo(state: SessionState, targetMs: number): Transition {
  const events: TurnEvent[] = []
  const target = Math.floor(targetMs)
  if (state.phase !== 'running' || !Number.isSafeInteger(target) || target < state.elapsedMs) {
    return { state, events }
  }

  for (let at = nextEventAt(state); at !== null && at <= target; at = nextEventAt(state)) {
    state = processTimestamp({ ...state, elapsedMs: at }, events)
  }
  if (state.phase === 'running' && state.elapsedMs !== target) state = { ...state, elapsedMs: target }

  return { state, events }
}
