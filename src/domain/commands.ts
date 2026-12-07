import { FifoQueue } from './queue'
import { deliveryReadiness } from './selectors'
import { activeOrder, clearActive, eventAt, finishIfResolved, resolveOrder } from './session'
import { discard, occupationId, REQUIRED_CUTS, resetDeliveryCheck } from './station'
import type { Command, CommandTransition, EventDetails, Rejection, SessionState } from './types'

export function applyCommand(state: SessionState, command: Command): CommandTransition {
  const reject = (rejection: Rejection, current = state): CommandTransition =>
    ({ state: current, rejection, events: [] })
  const accept = (current: SessionState, detail: EventDetails): CommandTransition =>
    ({ state: resetDeliveryCheck(current), events: [eventAt(current, detail)] })

  if (command.sessionId !== state.sessionId) return reject('STALE_SESSION')
  if (state.phase !== 'running') return reject('WRONG_PHASE')

  if (command.kind === 'take') {
    const queue = new FifoQueue(state.queue)
    const head = queue.peek()
    if (!head || head.id !== command.expectedHeadId) return reject('STALE_HEAD')
    if (state.activeOrderId !== null) return reject('ACTIVE_ORDER')
    queue.dequeue()
    return accept({ ...state, queue: queue.toArray(), activeOrderId: head.id },
      { kind: 'taken', orderId: head.id })
  }

  const order = activeOrder(state)
  if (!order || order.id !== command.expectedActiveId) return reject('STALE_ACTIVE')
  const orderId = order.id
  const { station, prep, nextOccupationId: id, elapsedMs } = state
  const { heater, trayFood, trayDrink } = station

  switch (command.kind) {
    case 'selectIngredient':
      if (heater.kind !== 'empty') return reject('HEATER_BUSY')
      if (prep?.product === command.food) return { state, events: [] }
      return accept({
        ...state, nextOccupationId: id + 1, prep: { id, product: command.food, cuts: 0 },
      }, { kind: 'ingredientSelected', orderId, food: command.food })
    case 'chopIngredient': {
      if (!prep || prep.id !== command.expectedPrepId) return reject('STALE_PREP')
      if (prep.cuts >= REQUIRED_CUTS) return reject('PREP_READY')
      const cuts = prep.cuts + 1
      return accept({ ...state, prep: { ...prep, cuts } },
        { kind: 'ingredientChopped', orderId, food: prep.product, cuts })
    }
    case 'cook': {
      if (heater.kind !== 'empty') return reject('HEATER_BUSY')
      if (prep?.id !== command.expectedPrepId || prep.product !== command.food) return reject('STALE_PREP')
      if (prep.cuts < REQUIRED_CUTS) return reject('PREP_INCOMPLETE')
      const endsAtMs = elapsedMs + state.config.cookDurationsMs[command.food]
      return accept({
        ...state,
        prep: null,
        nextOccupationId: id + 1,
        station: { ...station, heater: { kind: 'cooking', endsAtMs, work: { id, product: command.food } } },
      }, { kind: 'cookStarted', orderId, food: command.food, endsAtMs })
    }
    case 'serve': {
      if (trayDrink) return reject('SLOT_FULL')
      return accept({
        ...state, nextOccupationId: id + 1,
        station: { ...station, trayDrink: { id, product: command.drink } },
      }, { kind: 'served', orderId, drink: command.drink })
    }
    case 'collect': {
      if (command.expectedSlots && (
        occupationId(station, 'heater') !== command.expectedSlots.heater ||
        occupationId(station, 'food') !== command.expectedSlots.food
      )) return reject('STALE_SLOT')
      if (heater.kind === 'empty') return reject('SLOT_EMPTY')
      if (heater.kind === 'cooking') return reject('HEATER_COOKING')
      if (trayFood) return reject('SLOT_FULL')
      const food = heater.work.product
      return accept({
        ...state, nextOccupationId: id + 1,
        station: { ...station, heater: { kind: 'empty' }, trayFood: { id, product: food } },
      }, { kind: 'collected', orderId, food })
    }
    case 'discard': {
      const occupied = occupationId(station, command.slot)
      if (command.expectedOccupationId !== undefined && occupied !== command.expectedOccupationId) {
        return reject('STALE_SLOT')
      }
      if (occupied === null) return reject('SLOT_EMPTY')
      return accept({ ...state, station: discard(station, command.slot) },
        { kind: 'discarded', orderId, slot: command.slot })
    }
    case 'deliver': {
      if (command.expectedSlots && (
        occupationId(station, 'food') !== command.expectedSlots.food ||
        occupationId(station, 'drink') !== command.expectedSlots.drink
      )) return reject('STALE_SLOT')
      if (!deliveryReadiness(state).available) return reject('INCOMPLETE_TRAY')
      if (trayFood?.product !== order.food || trayDrink?.product !== order.drink) {
        return reject('WRONG_PAIR', { ...state, deliveryCheckOrderId: orderId })
      }
      const resolved = clearActive({
        ...state, outcomes: [...state.outcomes, resolveOrder(state, order, { status: 'delivered' })],
      })
      const events = [eventAt(resolved, { kind: 'delivered', orderId })]
      return { state: finishIfResolved(resolved, events), events }
    }
  }
}
