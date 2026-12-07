export type FoodId = 'pastelito' | 'empanada' | 'arepa'
export type DrinkId = 'cafe' | 'jugo'

export interface OrderConfig {
  readonly id: string
  readonly configIndex: number
  readonly customerBadge: string
  readonly food: FoodId
  readonly drink: DrinkId
  readonly arrivalAtMs: number
  readonly deadlineAtMs: number
}

export interface TurnConfig {
  readonly profileId: string
  readonly orders: readonly OrderConfig[]
  readonly cookDurationsMs: Readonly<Record<FoodId, number>>
  readonly bellAtMs: number | null
  readonly winThreshold: number
}

export interface Occupation<Product> {
  readonly product: Product
  readonly id: number
}

export interface IngredientPrep extends Occupation<FoodId> {
  readonly cuts: number
}

export type Heater =
  | { readonly kind: 'empty' }
  | { readonly kind: 'cooking'; readonly work: Occupation<FoodId>; readonly endsAtMs: number }
  | { readonly kind: 'ready'; readonly work: Occupation<FoodId> }

export interface Station {
  readonly heater: Heater
  readonly trayFood: Occupation<FoodId> | null
  readonly trayDrink: Occupation<DrinkId> | null
}

type Resolution = { orderId: string; configIndex: number; atMs: number }
export type OrderOutcome = Readonly<Resolution & (
  | { status: 'delivered' }
  | { status: 'abandoned'; from: 'queue' | 'active' }
)>

export interface TurnResult {
  readonly won: boolean
  readonly delivered: number
  readonly abandoned: number
  readonly outcomes: readonly OrderOutcome[]
  readonly atMs: number
}

export interface SessionState {
  readonly config: TurnConfig
  readonly sessionId: string
  readonly phase: 'idle' | 'running' | 'paused' | 'finished'
  readonly elapsedMs: number
  readonly arrivalCursor: number
  readonly queue: readonly OrderConfig[]
  readonly activeOrderId: string | null
  readonly station: Station
  readonly prep: IngredientPrep | null
  readonly outcomes: readonly OrderOutcome[]
  readonly bellRung: boolean
  readonly deliveryCheckOrderId: string | null
  readonly nextOccupationId: number
  readonly result: TurnResult | null
}

interface EventPayloads {
  started: object
  arrived: { orderId: string }
  taken: { orderId: string }
  abandoned: { orderId: string; from: 'queue' | 'active' }
  ingredientSelected: { orderId: string; food: FoodId }
  ingredientChopped: { orderId: string; food: FoodId; cuts: number }
  cookStarted: { orderId: string; food: FoodId; endsAtMs: number }
  cookReady: { orderId: string; food: FoodId }
  served: { orderId: string; drink: DrinkId }
  collected: { orderId: string; food: FoodId }
  discarded: { orderId: string; slot: StationSlot }
  delivered: { orderId: string }
  bell: object
  finished: { result: TurnResult }
}
export type EventDetails = {
  [Kind in keyof EventPayloads]: { kind: Kind } & EventPayloads[Kind]
}[keyof EventPayloads]
export type TurnEvent = Readonly<EventDetails & { sessionId: string; atMs: number }>

export interface Transition {
  readonly state: SessionState
  readonly events: readonly TurnEvent[]
}

export type StationSlot = 'heater' | 'food' | 'drink'
type CommandOrigin = { sessionId: string }
type ActiveOrigin = CommandOrigin & { expectedActiveId: string }
export type Command =
  | (CommandOrigin & { kind: 'take'; expectedHeadId: string })
  | (ActiveOrigin & (
    | { kind: 'selectIngredient'; food: FoodId }
    | { kind: 'chopIngredient'; expectedPrepId: number }
    | { kind: 'cook'; food: FoodId; expectedPrepId: number }
    | { kind: 'serve'; drink: DrinkId }
    | { kind: 'collect'; expectedSlots?: { heater: number; food: null } }
    | { kind: 'discard'; slot: StationSlot; expectedOccupationId?: number }
    | { kind: 'deliver'; expectedSlots?: { food: number | null; drink: number | null } }
  ))

export type Rejection =
  | 'STALE_SESSION' | 'WRONG_PHASE' | 'STALE_HEAD' | 'STALE_ACTIVE' | 'STALE_SLOT'
  | 'ACTIVE_ORDER' | 'HEATER_BUSY' | 'HEATER_COOKING' | 'SLOT_EMPTY' | 'SLOT_FULL'
  | 'INCOMPLETE_TRAY' | 'WRONG_PAIR'
  | 'STALE_PREP' | 'PREP_INCOMPLETE' | 'PREP_READY'

export interface CommandTransition extends Transition {
  readonly rejection?: Rejection
}
