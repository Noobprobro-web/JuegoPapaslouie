import { activeOrder } from './session'
import type { SessionState } from './types'

export function deliveryReadiness(state: SessionState) {
  const needsFood = state.station.trayFood === null
  const needsDrink = state.station.trayDrink === null
  return {
    available: state.phase === 'running' && state.activeOrderId !== null && !needsFood && !needsDrink,
    needsFood,
    needsDrink,
  }
}

export function deliveryCheck(state: SessionState) {
  const order = activeOrder(state)
  if (!order || order.id !== state.deliveryCheckOrderId) return null
  const food = state.station.trayFood?.product
  const drink = state.station.trayDrink?.product
  return {
    food: food && food !== order.food ? { actual: food, expected: order.food } : null,
    drink: drink && drink !== order.drink ? { actual: drink, expected: order.drink } : null,
  }
}
