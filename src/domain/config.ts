import type { DrinkId, FoodId, OrderConfig, TurnConfig } from './types'

interface ConfigIssue {
  readonly field: string
  readonly value: string
  readonly reason: string
}
type ConfigValidation =
  | { ok: true; config: TurnConfig }
  | { ok: false; issues: readonly ConfigIssue[] }

const foods = ['pastelito', 'empanada', 'arepa'] as const
const drinks = ['cafe', 'jugo'] as const
const officialProfileId = 'official'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const isTime = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const isFood = (value: unknown): value is FoodId => foods.some(food => food === value)
const isDrink = (value: unknown): value is DrinkId => drinks.some(drink => drink === value)

function issue(field: string, value: unknown, reason: string): ConfigIssue {
  const summary = Array.isArray(value) ? '[array]' : isObject(value) ? '[object]' : String(value)
  return { field, value: summary.slice(0, 100), reason }
}

export function validateConfig(raw: unknown): ConfigValidation {
  if (!isObject(raw)) return { ok: false, issues: [issue('config', raw, 'Se esperaba un objeto.')] }

  const { profileId, orders, cookDurationsMs, bellAtMs, winThreshold } = raw
  const issues: ConfigIssue[] = []
  const durations = isObject(cookDurationsMs) ? cookDurationsMs : {}
  const { pastelito, empanada, arepa } = durations
  if (!isText(profileId)) issues.push(issue('profileId', profileId, 'Identificador requerido.'))
  for (const food of foods) {
    const duration = durations[food]
    if (!isTime(duration) || duration === 0) {
      issues.push(issue(`cookDurationsMs.${food}`, duration, 'Duración positiva en ms requerida.'))
    }
  }
  const maxDuration = isTime(pastelito) && isTime(empanada) && isTime(arepa)
    ? Math.max(pastelito, empanada, arepa)
    : 0

  const validatedOrders: OrderConfig[] = []
  const seen = new Set<string>()
  let previousArrival = 0
  let maxDeadline = 0
  if (!Array.isArray(orders) || orders.length === 0) {
    issues.push(issue('orders', orders, 'Se requiere al menos un pedido.'))
  } else {
    for (const [configIndex, order] of orders.entries()) {
      const path = `orders[${configIndex}]`
      if (!isObject(order)) {
        issues.push(issue(path, order, 'Se esperaba un pedido.'))
        continue
      }
      const { id, customerBadge, food, drink, arrivalAtMs, deadlineAtMs } = order
      const previousIssues = issues.length
      if (!isText(id) || seen.has(id)) issues.push(issue(`${path}.id`, id, 'El ID debe ser único y no vacío.'))
      if (isText(id)) seen.add(id)
      if (!isText(customerBadge)) issues.push(issue(`${path}.customerBadge`, customerBadge, 'Distintivo requerido.'))
      if (!isFood(food)) issues.push(issue(`${path}.food`, food, 'Comida desconocida.'))
      if (!isDrink(drink)) issues.push(issue(`${path}.drink`, drink, 'Bebida desconocida.'))
      if (!isTime(arrivalAtMs) || arrivalAtMs < previousArrival) {
        issues.push(issue(`${path}.arrivalAtMs`, arrivalAtMs, 'Llegada no negativa y en orden ascendente requerida.'))
      }
      if (isTime(arrivalAtMs)) previousArrival = arrivalAtMs
      if (!isTime(deadlineAtMs) || !isTime(arrivalAtMs) || deadlineAtMs <= arrivalAtMs ||
        !Number.isSafeInteger(deadlineAtMs - 1 + maxDuration)) {
        issues.push(issue(`${path}.deadlineAtMs`, deadlineAtMs, 'Vencimiento posterior y compatible con la duración de cocción requerido.'))
      }
      if (isTime(deadlineAtMs)) maxDeadline = Math.max(maxDeadline, deadlineAtMs)
      if (issues.length === previousIssues && isText(id) && isText(customerBadge) &&
        isFood(food) && isDrink(drink) && isTime(arrivalAtMs) && isTime(deadlineAtMs)) {
        validatedOrders.push({ id, configIndex, customerBadge, food, drink, arrivalAtMs, deadlineAtMs })
      }
    }
  }

  if (bellAtMs !== null && (!isTime(bellAtMs) || bellAtMs >= maxDeadline)) {
    issues.push(issue('bellAtMs', bellAtMs, 'El aviso debe quedar antes del último vencimiento.'))
  }
  if (!isTime(winThreshold) || winThreshold < 1 || !Array.isArray(orders) || winThreshold > orders.length) {
    issues.push(issue('winThreshold', winThreshold, 'Umbral entre uno y el total de pedidos requerido.'))
  }
  if (issues.length || !isText(profileId) || !isTime(pastelito) || !isTime(empanada) ||
      !isTime(arepa) || (bellAtMs !== null && !isTime(bellAtMs)) || !isTime(winThreshold)) {
    return { ok: false, issues }
  }

  return {
    ok: true,
    config: {
      profileId,
      orders: validatedOrders,
      cookDurationsMs: { pastelito, empanada, arepa },
      bellAtMs,
      winThreshold,
    },
  }
}

const officialOrders = [
  ['O1', 0, 'pastelito', 'cafe'],
  ['O2', 15000, 'empanada', 'jugo'],
  ['O3', 26000, 'arepa', 'cafe'],
  ['O4', 32000, 'pastelito', 'jugo'],
  ['O5', 38000, 'empanada', 'cafe'],
  ['O6', 44000, 'arepa', 'jugo'],
] as const
const officialDurations = { pastelito: 6000, empanada: 4000, arepa: 5000 }
const officialBell = 26000
const officialThreshold = 5

export function assertOfficialConfig(config: TurnConfig): ConfigValidation {
  const issues: ConfigIssue[] = []
  const requireValue = (field: string, actual: unknown, expected: unknown) => {
    if (actual !== expected) issues.push(issue(field, actual, `Valor oficial esperado: ${expected}.`))
  }
  requireValue('profileId', config.profileId, officialProfileId)
  requireValue('orders.length', config.orders.length, officialOrders.length)
  requireValue('bellAtMs', config.bellAtMs, officialBell)
  requireValue('winThreshold', config.winThreshold, officialThreshold)
  for (const food of foods) requireValue(`cookDurationsMs.${food}`, config.cookDurationsMs[food], officialDurations[food])
  for (const [index, [id, arrivalAtMs, food, drink]] of officialOrders.entries()) {
    const order = config.orders[index]
    const expected = { id, configIndex: index, arrivalAtMs, deadlineAtMs: arrivalAtMs + 24000, food, drink }
    for (const [key, value] of Object.entries(expected)) {
      requireValue(`orders[${index}].${key}`, order?.[key as keyof typeof expected], value)
    }
  }
  return issues.length ? { ok: false, issues } : { ok: true, config }
}

function loadOfficialConfig(): TurnConfig {
  const validated = validateConfig({
    profileId: officialProfileId,
    orders: officialOrders.map(([id, arrivalAtMs, food, drink]) => ({
      id, customerBadge: id, food, drink, arrivalAtMs, deadlineAtMs: arrivalAtMs + 24000,
    })),
    cookDurationsMs: officialDurations,
    bellAtMs: officialBell,
    winThreshold: officialThreshold,
  })
  if (!validated.ok) throw new Error(JSON.stringify(validated.issues))
  const official = assertOfficialConfig(validated.config)
  if (!official.ok) throw new Error(JSON.stringify(official.issues))
  return official.config
}

export const officialConfig = loadOfficialConfig()
