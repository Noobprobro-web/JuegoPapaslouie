import type { Intent, TurnSnapshot } from '../app/controller'
import { deliveryReadiness } from '../domain/selectors'
import { occupationId, REQUIRED_CUTS } from '../domain/station'
import type { DrinkId, FoodId, StationSlot } from '../domain/types'

export function commandIntent(button: HTMLButtonElement, { state, surface }: TurnSnapshot): Intent | undefined {
  if (state.phase !== 'running') return
  const { station, sessionId, activeOrderId, queue, prep } = state
  const kind = button.dataset.command
  if (kind === 'take') {
    const head = queue[0]
    if (!activeOrderId && head) return { surface, action: { kind, sessionId, expectedHeadId: head.id } }
    return
  }
  if (!activeOrderId) return
  const origin = { sessionId, expectedActiveId: activeOrderId }
  switch (kind) {
    case 'selectIngredient':
      if (station.heater.kind === 'empty') return { surface, action: { ...origin, kind, food: button.dataset.product as FoodId } }
      break
    case 'chopIngredient':
      if (prep && prep.cuts < REQUIRED_CUTS) return { surface, action: { ...origin, kind, expectedPrepId: prep.id } }
      break
    case 'cook':
      if (station.heater.kind === 'empty' && prep && prep.cuts === REQUIRED_CUTS) {
        return { surface, action: { ...origin, kind, food: prep.product, expectedPrepId: prep.id } }
      }
      break
    case 'serve':
      if (station.trayDrink === null) return { surface, action: { ...origin, kind, drink: button.dataset.product as DrinkId } }
      break
    case 'collect':
      if (station.heater.kind === 'ready' && station.trayFood === null) {
        return { surface, action: { ...origin, kind, expectedSlots: { heater: station.heater.work.id, food: null } } }
      }
      break
    case 'discard': {
      const slot = button.dataset.slot as StationSlot
      const id = occupationId(station, slot)
      if (id !== null) return { surface, action: { ...origin, kind, slot, expectedOccupationId: id } }
      break
    }
    case 'deliver':
      if (deliveryReadiness(state).available) {
        return {
          surface, action: {
            ...origin, kind, expectedSlots: { food: station.trayFood?.id ?? null, drink: station.trayDrink?.id ?? null },
          },
        }
      }
      break
  }
}

export function bindIntents<UIIntent extends Intent>(root: HTMLElement, capture: (button: HTMLButtonElement) => UIIntent | undefined,
  dispatch: (intent: UIIntent) => void) {
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  type Captured = { button: HTMLButtonElement; intent?: UIIntent }
  const pointers = new Map<number, Captured>()
  let space: Captured | undefined

  function buttonFrom(event: Event): HTMLButtonElement | null {
    return event.target instanceof Element ? event.target.closest('button[data-control],button[data-command]') : null
  }

  root.addEventListener('pointerdown', event => {
    const button = buttonFrom(event)
    pointers.delete(event.pointerId)
    if (button && event.button === 0) pointers.set(event.pointerId, { button, intent: capture(button) })
  }, options)
  root.ownerDocument.addEventListener('pointercancel', event => { pointers.delete(event.pointerId) }, options)
  root.ownerDocument.addEventListener('click', event => {
    const button = buttonFrom(event)
    let intent: UIIntent | undefined
    if (event.detail > 0 || (event instanceof PointerEvent && event.pointerType !== '')) {
      const pointerId = event instanceof PointerEvent ? event.pointerId : 1
      const retained = pointers.get(pointerId)
      pointers.delete(pointerId)
      if (retained && retained.button === button) intent = retained.intent
    } else if (button && space) {
      const retained = space
      space = undefined
      if (retained.button === button) intent = retained.intent
    } else if (button && root.contains(button)) {
      intent = capture(button)
    }
    if (intent) dispatch(intent)
  }, options)

  root.addEventListener('keydown', event => {
    const button = buttonFrom(event)
    if (event.key === ' ' && !event.repeat && button) space = { button, intent: capture(button) }
    if (event.key === 'Enter') space = undefined
  }, options)
  root.ownerDocument.addEventListener('keyup', event => {
    if (event.key !== ' ') return
    const retained = space
    setTimeout(() => {
      if (space === retained) space = undefined
    }, 0)
  }, options)
  return {
    cancelPointer(pointerId: number) { pointers.delete(pointerId) },
    dispose() { listeners.abort() },
  }
}
