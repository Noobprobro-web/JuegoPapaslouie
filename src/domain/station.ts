import type { SessionState, Station, StationSlot } from './types'

export const REQUIRED_CUTS = 2

export function clearStation(): Station {
  return { heater: { kind: 'empty' }, trayFood: null, trayDrink: null }
}

export function occupationId(station: Station, slot: StationSlot): number | null {
  switch (slot) {
    case 'heater': return station.heater.kind === 'empty' ? null : station.heater.work.id
    case 'food': return station.trayFood?.id ?? null
    case 'drink': return station.trayDrink?.id ?? null
  }
}

export function discard(station: Station, slot: StationSlot): Station {
  switch (slot) {
    case 'heater': return { ...station, heater: { kind: 'empty' } }
    case 'food': return { ...station, trayFood: null }
    case 'drink': return { ...station, trayDrink: null }
  }
}

export function resetDeliveryCheck(state: SessionState): SessionState {
  const { deliveryCheckOrderId, station } = state
  if (deliveryCheckOrderId === null) return state
  const order = state.config.orders.find(item => item.id === deliveryCheckOrderId)
  if (order && station.trayFood?.product === order.food && station.trayDrink?.product === order.drink) {
    return { ...state, deliveryCheckOrderId: null }
  }
  return state
}
