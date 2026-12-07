import { describe, expect, it } from 'vitest'
import { assertOfficialConfig, officialConfig, validateConfig } from '../../src/domain/config'
import { applyCommand } from '../../src/domain/commands'
import { deliveryCheck, deliveryReadiness } from '../../src/domain/selectors'
import { createIdleState } from '../../src/domain/session'
import { advanceTo, nextEventAt, startSession } from '../../src/domain/timeline'
import { ActiveClock } from '../../src/app/clock'
import type { Command, FoodId, SessionState, TurnEvent } from '../../src/domain/types'

const start = () => startSession(officialConfig, 'test')
const send = (state: SessionState, command: Command) => applyCommand(state, command)
const take = (state: SessionState, id: string) =>
  send(state, { kind: 'take', sessionId: state.sessionId, expectedHeadId: id }).state
const o1 = { sessionId: 'test', expectedActiveId: 'O1' }
const catalog = { pastelito: 6000, empanada: 4000, arepa: 5000 }

function fixture(rows: readonly (readonly [string, number, number])[]) {
  const result = validateConfig({
    profileId: 'fixture',
    orders: rows.map(([id, arrivalAtMs, deadlineAtMs]) => ({
      id, customerBadge: id, arrivalAtMs, deadlineAtMs, food: 'empanada', drink: 'cafe',
    })),
    cookDurationsMs: catalog,
    bellAtMs: null,
    winThreshold: rows.length,
  })
  if (!result.ok) throw new Error(JSON.stringify(result.issues))
  return result.config
}

function cookFood(state: SessionState, food: FoodId) {
  if (!state.activeOrderId) throw new Error('Se necesita una comanda activa.')
  const origin = { sessionId: state.sessionId, expectedActiveId: state.activeOrderId }
  const chosen = send(state, { ...origin, kind: 'selectIngredient', food })
  const expectedPrepId = chosen.state.prep?.id
  if (expectedPrepId === undefined) throw new Error('No se seleccionó el ingrediente.')
  const cut = { ...origin, kind: 'chopIngredient', expectedPrepId } as const
  const first = send(chosen.state, cut)
  const second = send(first.state, cut)
  const cooked = send(second.state, { ...origin, kind: 'cook', food, expectedPrepId })
  return { ...cooked, events: [...chosen.events, ...first.events, ...second.events, ...cooked.events] }
}

function preparedO1() {
  let state = take(start().state, 'O1')
  state = cookFood(state, 'pastelito').state
  state = send(state, { ...o1, kind: 'serve', drink: 'cafe' }).state
  state = advanceTo(state, 6000).state
  return send(state, { ...o1, kind: 'collect' }).state
}

describe('calendario y FIFO', () => {
  it('EC-19: informa campos inválidos antes de crear la sesión', () => {
    const invalid = validateConfig({
      ...officialConfig,
      orders: [
        { ...officialConfig.orders[1], deadlineAtMs: Number.MAX_SAFE_INTEGER },
        { ...officialConfig.orders[0], id: 'O2', food: 'pan' },
      ],
      cookDurationsMs: { ...catalog, empanada: 0 },
      bellAtMs: -1,
      winThreshold: 3,
    })
    expect(invalid.ok).toBe(false)
    if (!invalid.ok) {
      expect(invalid.issues.map(issue => issue.field)).toEqual([
        'cookDurationsMs.empanada', 'orders[0].deadlineAtMs', 'orders[1].id',
        'orders[1].food', 'orders[1].arrivalAtMs', 'bellAtMs', 'winThreshold',
      ])
    }
  })

  it('EC-01 y EC-19: comprueba toda la tabla oficial y rechaza una mutación válida', () => {
    expect(officialConfig.orders.map(o => [o.id, o.arrivalAtMs, o.deadlineAtMs, o.food, o.drink])).toEqual([
      ['O1', 0, 24000, 'pastelito', 'cafe'], ['O2', 15000, 39000, 'empanada', 'jugo'],
      ['O3', 26000, 50000, 'arepa', 'cafe'], ['O4', 32000, 56000, 'pastelito', 'jugo'],
      ['O5', 38000, 62000, 'empanada', 'cafe'], ['O6', 44000, 68000, 'arepa', 'jugo'],
    ])
    expect(officialConfig.cookDurationsMs).toEqual(catalog)
    expect(officialConfig.bellAtMs).toBe(26000)
    expect(officialConfig.winThreshold).toBe(5)
    const changed = validateConfig({
      ...officialConfig,
      orders: officialConfig.orders.map(o => o.id === 'O4' ? { ...o, food: 'arepa' } : o),
    })
    expect(changed.ok).toBe(true)
    if (changed.ok) expect(assertOfficialConfig(changed.config).ok).toBe(false)

    const idle = createIdleState(officialConfig)
    expect(nextEventAt(idle)).toBeNull()
    expect(advanceTo(idle, 1000)).toEqual({ state: idle, events: [] })
    expect(start().events.map(e => [e.kind, e.atMs])).toEqual([['started', 0], ['arrived', 0]])
    expect(advanceTo(start().state, 0).events).toEqual([])
  })

  it('EC-08 y EC-26: conserva el orden empatado y el equipo al vencer alguien en cola', () => {
    const config = fixture([['A', 0, 24000], ['B', 1000, 20000], ['C', 1000, 10000], ['D', 1000, 20000]])
    let state = take(startSession(config, 'test').state, 'A')
    state = send(state, { kind: 'serve', sessionId: 'test', expectedActiveId: 'A', drink: 'cafe' }).state
    const arrived = advanceTo(state, 1000)
    expect(arrived.state.queue.map(order => order.id)).toEqual(['B', 'C', 'D'])
    expect(arrived.events).toMatchObject([
      { kind: 'arrived', orderId: 'B' }, { kind: 'arrived', orderId: 'C' }, { kind: 'arrived', orderId: 'D' },
    ])
    state = arrived.state
    const expired = advanceTo(state, 10000)
    expect(expired.state.queue.map(order => order.id)).toEqual(['B', 'D'])
    expect(expired.state.activeOrderId).toBe('A')
    expect(expired.state.station).toEqual(state.station)
    expect(expired.events).toMatchObject([{ kind: 'abandoned', orderId: 'C', from: 'queue' }])
    expect(advanceTo(expired.state, 20000).events).toMatchObject([
      { kind: 'abandoned', orderId: 'B' }, { kind: 'abandoned', orderId: 'D' },
    ])
  })

  it('EC-08: resuelve titular y cola por índice antes de una llegada empatada', () => {
    const config = fixture([['A', 0, 6000], ['B', 0, 6000], ['C', 6000, 12000]])
    const active = take(startSession(config, 'test').state, 'A')
    const cooking = cookFood(active, 'pastelito').state
    const transition = advanceTo(cooking, 6000)
    expect(transition.events).toMatchObject([
      { kind: 'abandoned', orderId: 'A', from: 'active' },
      { kind: 'abandoned', orderId: 'B', from: 'queue' },
      { kind: 'arrived', orderId: 'C' },
    ])
    expect(transition.state.queue.map(order => order.id)).toEqual(['C'])
    expect(transition.state.station.heater.kind).toBe('empty')
  })

  it('EC-09 y EC-10: cancela trabajo tras vencer, registra el timbre y preserva la traza', () => {
    const before = advanceTo(take(start().state, 'O1'), 20000).state
    const cooking = cookFood(before, 'pastelito').state
    expect(advanceTo(cooking, 26000).events).toMatchObject([
      { kind: 'abandoned', orderId: 'O1', atMs: 24000 },
      { kind: 'arrived', orderId: 'O3', atMs: 26000 },
      { kind: 'bell', atMs: 26000 },
    ])

    const initial = start().state
    const direct = advanceTo(initial, 68000)
    const marks = [0, 15000, 24000, 26000, 32000, 38000, 39000, 44000, 50000, 56000, 62000]
    for (let pattern = 0; pattern < 2 ** marks.length; pattern++) {
      let state = initial
      const events: TurnEvent[] = []
      const cuts = marks.filter((_, i) => (pattern & (1 << i)) !== 0)
      for (const mark of [...cuts, 68000]) {
        const transition = advanceTo(state, mark)
        state = transition.state
        events.push(...transition.events)
      }
      expect(state).toEqual(direct.state)
      expect(events).toEqual(direct.events)
    }
    expect(direct.state.result).toMatchObject({ delivered: 0, abandoned: 6, won: false, atMs: 68000 })
  })
})

describe('estación y vencimientos', () => {
  it('requiere dos cortes y conserva la duración original después de echar el ingrediente', () => {
    const active = take(start().state, 'O1')
    const chosen = send(active, { ...o1, kind: 'selectIngredient', food: 'pastelito' }).state
    const expectedPrepId = chosen.prep!.id
    const drop = { ...o1, kind: 'cook', food: 'pastelito', expectedPrepId } as const
    const cut = { ...o1, kind: 'chopIngredient', expectedPrepId } as const
    expect(send(chosen, drop).rejection).toBe('PREP_INCOMPLETE')
    const first = send(chosen, cut).state
    expect(first.prep?.cuts).toBe(1)
    expect(send(first, drop).rejection).toBe('PREP_INCOMPLETE')
    const second = send(advanceTo(first, 2750).state, cut).state
    expect(send(second, cut).rejection).toBe('PREP_READY')
    expect(send(second, drop).state).toMatchObject({
      prep: null, station: { heater: { kind: 'cooking', endsAtMs: 8750 } },
    })
  })

  it('descarta cortes capturados para otro ingrediente y limpia la tabla al vencer', () => {
    const active = take(start().state, 'O1')
    const first = send(active, { ...o1, kind: 'selectIngredient', food: 'pastelito' }).state
    const next = send(first, { ...o1, kind: 'selectIngredient', food: 'empanada' }).state
    const cut = { ...o1, kind: 'chopIngredient', expectedPrepId: first.prep!.id } as const
    expect(send(next, cut)).toMatchObject({ state: next, rejection: 'STALE_PREP' })
    const expired = advanceTo(next, 24000).state
    expect(expired.prep).toBeNull()
    expect(send(expired, cut).rejection).toBe('STALE_ACTIVE')
  })

  it('EC-04 y EC-08: respeta las fronteras de recogida y entrega', () => {
    const cooking = cookFood(take(start().state, 'O1'), 'pastelito').state
    expect(send(advanceTo(cooking, 5999).state, { ...o1, kind: 'collect' }).rejection).toBe('HEATER_COOKING')
    expect(send(advanceTo(cooking, 6000).state, { ...o1, kind: 'collect' }).events).toMatchObject([{ kind: 'collected' }])
    const ready = preparedO1()
    const delivered = send(advanceTo(ready, 23999).state, { ...o1, kind: 'deliver' })
    expect(delivered.events).toMatchObject([{ kind: 'delivered', atMs: 23999 }])
    expect(delivered.state.queue[0]?.id).toBe('O2')
    expect(delivered.state.activeOrderId).toBeNull()
    expect(send(delivered.state, { ...o1, kind: 'deliver' }).events).toEqual([])
    const expired = advanceTo(ready, 24000)
    expect(send(expired.state, { ...o1, kind: 'deliver' }).rejection).toBe('STALE_ACTIVE')
    expect(expired.state.station).toEqual({ heater: { kind: 'empty' }, trayFood: null, trayDrink: null })
    const tie = cookFood(advanceTo(take(start().state, 'O1'), 18000).state, 'pastelito').state
    expect(advanceTo(tie, 24000).events).toMatchObject([{ kind: 'abandoned', atMs: 24000 }])
  })

  it('EC-09: en la trayectoria ideal O5 llega antes de terminar O4', () => {
    const run = playOfficial(new Set())
    expect(run.events.filter(e => e.atMs === 38000)).toMatchObject([
      { kind: 'arrived', orderId: 'O5' },
      { kind: 'cookReady', orderId: 'O4' },
      { kind: 'collected', orderId: 'O4' },
      { kind: 'delivered', orderId: 'O4' },
      { kind: 'taken', orderId: 'O5' },
      { kind: 'ingredientSelected', orderId: 'O5' },
      { kind: 'ingredientChopped', orderId: 'O5', cuts: 1 },
      { kind: 'ingredientChopped', orderId: 'O5', cuts: 2 },
      { kind: 'cookStarted', orderId: 'O5' },
      { kind: 'served', orderId: 'O5' },
    ])
  })

  it('EC-05/06/21/23: corrige la pareja y cancela trabajo adicional al entregar', () => {
    let state = take(start().state, 'O1')
    const dispatch = (command: Command) => {
      const transition = send(state, command)
      state = transition.state
      return transition
    }
    expect(dispatch({ ...o1, kind: 'discard', slot: 'heater' }).rejection).toBe('SLOT_EMPTY')
    expect(dispatch({ ...o1, kind: 'deliver' }).rejection).toBe('INCOMPLETE_TRAY')
    state = cookFood(state, 'arepa').state
    expect(dispatch({ ...o1, kind: 'selectIngredient', food: 'pastelito' }).rejection).toBe('HEATER_BUSY')
    dispatch({ ...o1, kind: 'serve', drink: 'jugo' })
    expect(dispatch({ ...o1, kind: 'serve', drink: 'cafe' }).rejection).toBe('SLOT_FULL')
    state = advanceTo(state, 5000).state
    dispatch({ ...o1, kind: 'collect' })
    const before = state
    expect(dispatch({ ...o1, kind: 'deliver' }).rejection).toBe('WRONG_PAIR')
    expect(state.station).toBe(before.station)
    expect(deliveryCheck(state)).toEqual({
      food: { actual: 'arepa', expected: 'pastelito' }, drink: { actual: 'jugo', expected: 'cafe' },
    })
    dispatch({ ...o1, kind: 'discard', slot: 'drink' })
    expect(deliveryReadiness(state)).toEqual({ available: false, needsFood: false, needsDrink: true })
    expect(deliveryCheck(state)?.drink).toBeNull()
    dispatch({ ...o1, kind: 'serve', drink: 'cafe' })
    expect(deliveryCheck(state)?.food?.actual).toBe('arepa')
    dispatch({ ...o1, kind: 'discard', slot: 'food' })
    expect(deliveryReadiness(state).needsFood).toBe(true)
    state = cookFood(state, 'pastelito').state
    state = advanceTo(state, 11000).state
    dispatch({ ...o1, kind: 'collect' })
    expect(deliveryCheck(state)).toBeNull()
    expect(deliveryReadiness(state).available).toBe(true)
    state = cookFood(state, 'arepa').state
    expect(dispatch({ ...o1, kind: 'deliver' }).events).toMatchObject([{ kind: 'delivered' }])
    expect(state.station).toEqual({ heater: { kind: 'empty' }, trayFood: null, trayDrink: null })
    expect(advanceTo(state, 16000).events).toMatchObject([{ kind: 'arrived', orderId: 'O2' }])
  })

  it('EC-12 y EC-22: revalida sesión, titular, ranuras y fase antes de actuar', () => {
    const ready = preparedO1()
    const food = ready.station.trayFood?.id
    const drink = ready.station.trayDrink?.id
    if (food === undefined || drink === undefined) throw new Error('Bandeja de prueba incompleta.')
    const discarded = send(ready, { ...o1, kind: 'discard', slot: 'drink' }).state
    const replaced = send(discarded, { ...o1, kind: 'serve', drink: 'cafe' }).state
    for (const state of [discarded, replaced]) {
      const deliver = send(state, { ...o1, kind: 'deliver', expectedSlots: { food, drink } })
      expect(deliver).toEqual({ state, events: [], rejection: 'STALE_SLOT' })
    }
    expect(send(replaced, { ...o1, kind: 'discard', slot: 'drink', expectedOccupationId: drink }).rejection).toBe('STALE_SLOT')
    expect(send(ready, { ...o1, kind: 'deliver', sessionId: 'old' }).rejection).toBe('STALE_SESSION')
    const afterDeadline = advanceTo(start().state, 24000).state
    expect(send(afterDeadline, { kind: 'take', sessionId: 'test', expectedHeadId: 'O1' }).rejection).toBe('STALE_HEAD')
    expect(take(afterDeadline, 'O2').activeOrderId).toBe('O2')
    const paused = { ...ready, phase: 'paused' } as const
    expect(send(paused, { ...o1, kind: 'deliver' })).toEqual({ state: paused, events: [], rejection: 'WRONG_PHASE' })
    expect(advanceTo(paused, 68000)).toEqual({ state: paused, events: [] })
  })
})

function playOfficial(skipped: ReadonlySet<string>, split = false) {
  const initial = start()
  let state = initial.state
  const events = [...initial.events]
  const update = (transition: { state: SessionState; events: readonly TurnEvent[] }) => {
    state = transition.state
    events.push(...transition.events)
    const categories = [
      ...officialConfig.orders.slice(state.arrivalCursor).map(order => order.id),
      ...state.queue.map(order => order.id),
      ...(state.activeOrderId ? [state.activeOrderId] : []),
      ...state.outcomes.map(outcome => outcome.orderId),
    ]
    expect(categories.sort()).toEqual(officialConfig.orders.map(order => order.id))
  }
  const advance = (target: number) => {
    if (split && target > state.elapsedMs) {
      update(advanceTo(state, Math.floor((state.elapsedMs + target) / 2)))
    }
    update(advanceTo(state, target))
  }
  for (const order of officialConfig.orders) {
    advance(Math.max(state.elapsedMs, order.arrivalAtMs))
    if (skipped.has(order.id)) {
      advance(order.deadlineAtMs)
      continue
    }
    const origin = { sessionId: state.sessionId, expectedActiveId: order.id }
    update(send(state, { kind: 'take', sessionId: state.sessionId, expectedHeadId: order.id }))
    update(cookFood(state, order.food))
    update(send(state, { ...origin, kind: 'serve', drink: order.drink }))
    advance(state.elapsedMs + catalog[order.food])
    update(send(state, { ...origin, kind: 'collect' }))
    update(send(state, { ...origin, kind: 'deliver' }))
  }
  return { state, events }
}

it.each([
  { skipped: ['O1', 'O2'], delivered: 4, won: false },
  { skipped: ['O1'], delivered: 5, won: true },
  { skipped: [], delivered: 6, won: true },
])('EC-13: $delivered entregas producen el resultado previsto', ({ skipped, delivered, won }) => {
  const { state, events } = playOfficial(new Set(skipped))
  expect(state.result).toMatchObject({ delivered, won, abandoned: 6 - delivered })
  expect(state.result?.outcomes.map(outcome => outcome.orderId)).toEqual(['O1', 'O2', 'O3', 'O4', 'O5', 'O6'])
  expect(events.filter(event => event.kind === 'finished')).toHaveLength(1)
  expect(advanceTo(state, 68000)).toEqual({ state, events: [] })
  expect(playOfficial(new Set(skipped), true)).toEqual({ state, events })
})

describe('reloj activo', () => {
  it('EC-11a: congela estación y paciencia aunque avance el reloj externo', () => {
    let now = 0
    const clock = new ActiveClock(() => now)
    clock.start()
    const cooking = cookFood(take(start().state, 'O1'), 'pastelito').state
    now = 5500
    const frozen = advanceTo(cooking, requireTarget(clock.pause().targetMs)).state
    now += 10_000
    expect(advanceTo(frozen, requireTarget(clock.sample().targetMs)).state).toBe(frozen)
    clock.resume()
    now += 500
    expect(advanceTo(frozen, requireTarget(clock.sample().targetMs)).events).toMatchObject([
      { kind: 'cookReady', atMs: 6000, orderId: 'O1' },
    ])
  })

  it('EC-11a: acumula fracciones y omite el intervalo pausado', () => {
    let now = 0
    const clock = new ActiveClock(() => now)
    expect(clock.start()).toEqual({ targetMs: 0, issue: null })
    now = 0.6
    expect(clock.pause().targetMs).toBe(0)
    now = 10_000
    expect(clock.sample().targetMs).toBe(0)
    clock.resume()
    now = 10_000.6
    expect(clock.sample().targetMs).toBe(1)
  })

  it('EC-11a: diagnostica lecturas inválidas y retrocesos', () => {
    let now = NaN
    const clock = new ActiveClock(() => now)
    expect(clock.start()).toEqual({ targetMs: null, issue: 'invalid' })
    now = 0
    clock.start()
    now = 23999.9
    expect(clock.sample().targetMs).toBe(23999)
    now = 1
    expect(clock.sample()).toEqual({ targetMs: 23999, issue: 'backward' })
    now = Infinity
    expect(clock.sample()).toEqual({ targetMs: 23999, issue: 'invalid' })
  })
})

function requireTarget(target: number | null): number {
  if (target === null) throw new Error('El reloj no está iniciado.')
  return target
}
