import { activeOrder } from '../domain/session'
import { REQUIRED_CUTS } from '../domain/station'
import type { SessionState } from '../domain/types'
import type { Zone } from './scene/camera'

interface Hint {
  readonly zone: Zone
  readonly target: string
  readonly instruction: string
}

export function practiceHint(state: SessionState): Hint {
  const order = activeOrder(state)
  if (!order) return {
    zone: 'counter', target: '[data-command="take"]', instruction: 'Toca al cliente para tomar su comanda.',
  }

  const { station, prep } = state
  const { heater, trayFood, trayDrink } = station
  if (trayFood && trayFood.product !== order.food) return {
    zone: 'tray', target: '[data-slot="food"]', instruction: 'Retira la comida equivocada de la bandeja.',
  }
  if (trayDrink && trayDrink.product !== order.drink) return {
    zone: 'tray', target: '[data-slot="drink"]', instruction: 'Retira la bebida equivocada de la bandeja.',
  }
  if (trayFood && trayDrink) return {
    zone: 'tray', target: '[data-command="deliver"]', instruction: 'Entrega la pareja al cliente.',
  }
  if (heater.kind !== 'empty' && heater.work.product !== order.food) return {
    zone: 'kitchen', target: '[data-slot="heater"]', instruction: 'Retira la comida equivocada de la plancha.',
  }
  if (heater.kind === 'ready') return {
    zone: 'kitchen', target: '[data-command="collect"]', instruction: 'Arrastra la comida lista a la bandeja o pulsa Recoger.',
  }
  if (!trayDrink && (heater.kind === 'cooking' || trayFood)) return {
    zone: 'kitchen', target: '[data-product="' + order.drink + '"]', instruction: 'Toca la máquina de la bebida que pide la comanda.',
  }
  if (heater.kind === 'cooking') return {
    zone: 'kitchen', target: '#heater', instruction: 'Espera a que la barra de la plancha se llene.',
  }
  if (prep?.product !== order.food) return {
    zone: 'kitchen', target: '[data-product="' + order.food + '"]', instruction: 'Lleva el ingrediente a la tabla o selecciónalo.',
  }
  if (prep.cuts < REQUIRED_CUTS) return {
    zone: 'kitchen', target: '#cutting-board', instruction: 'Desliza por la marca o pulsa Picar ingredientes.',
  }
  return { zone: 'kitchen', target: '[data-drop="griddle"]', instruction: 'Lleva la preparación a la plancha o pulsa para echarla.' }
}
