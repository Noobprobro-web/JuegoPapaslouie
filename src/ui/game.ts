import { ActiveClock } from '../app/clock'
import { TurnController } from '../app/controller'
import type { Intent, Publication, TurnSnapshot } from '../app/controller'
import { deliveryCheck, deliveryReadiness } from '../domain/selectors'
import { activeOrder } from '../domain/session'
import { REQUIRED_CUTS } from '../domain/station'
import type { DrinkId, FoodId, OrderConfig, SessionState, TurnConfig } from '../domain/types'
import { bindIntents, commandIntent } from './bindings'
import { gameMarkup } from './markup'
import { bindPreparationGestures } from './gestures'
import { practiceHint } from './practice'
import { characterArt, HEIGHT, ingredientArt, productArt, roomArt, WIDTH } from './scene/art'
import type { Product } from './scene/art'
import { createCamera } from './scene/camera'
import type { Zone } from './scene/camera'
import type { CafeteriaStage } from './scene/cafeteria'
import { createSoundControls } from './sound'
import './styles.css'

const labels: Readonly<Record<FoodId | DrinkId, string>> = {
  pastelito: 'Pastelito', empanada: 'Empanada', arepa: 'Arepa', cafe: 'Café', jugo: 'Jugo',
}
const articles: Readonly<Record<FoodId | DrinkId, string>> = {
  pastelito: 'el', empanada: 'la', arepa: 'la', cafe: 'el', jugo: 'el',
}
function correction(issue: { expected: Product; actual: Product } | null | undefined): string {
  if (!issue) return ''
  return 'Pide ' + labels[issue.expected].toLowerCase() + '. Retira ' +
    articles[issue.actual] + ' ' + labels[issue.actual].toLowerCase() + '.'
}
const pair = (order: OrderConfig) => labels[order.food] + ' + ' + labels[order.drink].toLowerCase()
const remaining = (deadline: number, elapsed: number) => Math.max(0, Math.ceil((deadline - elapsed) / 1000))
const urgency = (seconds: number) => seconds <= 5 ? 'Urgente' : seconds <= 10 ? 'Poco tiempo' : ''

export function mountGame(root: HTMLElement, config: TurnConfig, practice?: TurnConfig): () => void {
  root.innerHTML = gameMarkup
  const elements = new Map([...root.querySelectorAll<HTMLElement>('[id]')].map(node => [node.id, node]))
  const nodes = root.querySelectorAll<HTMLButtonElement>('button[data-command]')
  const dialog = elements.get('pause-dialog') as HTMLDialogElement
  const button = (selector: string) => root.querySelector<HTMLButtonElement>(selector)
  const action = (kind: string) => button(kind === 'cook' ? '[data-drop="griddle"]' : '[data-command="' + kind + '"]')
  const control = (kind: string) => button('[data-control="' + kind + '"]')
  const element = (id: string) => {
    const node = elements.get(id)
    if (!node) throw new Error('Falta el elemento ' + id)
    return node
  }
  const text = (id: string, value: string) => {
    const node = element(id)
    if (node.textContent !== value) node.textContent = value
  }
  const hidden = (id: string, value: boolean) => { element(id).hidden = value }
  const list = (id: string, lines: string[]) => {
    const node = element(id)
    if (node.children.length === lines.length && [...node.children].every((child, i) => child.textContent === lines[i])) return
    node.replaceChildren(...lines.map(line => {
      const item = root.ownerDocument.createElement('li')
      item.textContent = line
      return item
    }))
  }

  let previous: TurnSnapshot | undefined
  let beforePause: HTMLElement | null = null
  let stage: CafeteriaStage | undefined
  let disposed = false
  const world = element('world')
  const sound = createSoundControls(root)
  world.style.backgroundImage = 'url(' + roomArt().toDataURL() + ')'
  const plane = element('plane')
  plane.style.setProperty('--world-width', WIDTH + 'px')
  plane.style.setProperty('--world-height', HEIGHT + 'px')
  const navigation = element('scene-nav')
  const board = element('cutting-board')
  const camera = createCamera(element('camera'), plane, navigation)
  let guideTarget: HTMLElement | null = null
  let cancelGesture = () => {}

  function renderGuide(state: SessionState): void {
    const showing = Boolean(practice && state.config === practice && state.phase === 'running')
    hidden('practice-guide', !showing)
    const hint = showing ? practiceHint(state) : null
    const target = hint ? root.querySelector<HTMLElement>(
      hint.zone === camera.zone ? hint.target : '[data-zone="' + hint.zone + '"]',
    ) : null
    if (guideTarget !== target) {
      guideTarget?.removeAttribute('data-guide')
      target?.setAttribute('data-guide', '')
      guideTarget = target
    }
    if (hint) {
      const names = { counter: 'Mostrador', kitchen: 'Cocina', tray: 'Bandeja' }
      text('practice-guide', hint.zone === camera.zone ? hint.instruction : 'Ve a ' + names[hint.zone] + '.')
    }
  }
  const onNavigate = (event: Event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-zone]') : null
    const zone = target?.dataset.zone as Zone | undefined
    if (zone && zone !== camera.zone) {
      cancelGesture()
      camera.select(zone)
      renderGuide(controller.snapshot.state)
    }
  }
  navigation.addEventListener('click', onNavigate)

  const ingredientButtons = root.querySelectorAll<HTMLButtonElement>('button[data-command="selectIngredient"]')
  for (const tile of ingredientButtons) {
    const picture = root.ownerDocument.createElement('img')
    picture.alt = ''
    picture.src = ingredientArt(tile.dataset.product as FoodId, 0).toDataURL()
    picture.className = 'product-icon'
    tile.prepend(picture)
  }
  const servedList = element('served-list')
  const portraits = new Map<number, string>()
  function addServedCustomer(orderId: string, configIndex: number): void {
    const order = config.orders[configIndex]
    let portrait = portraits.get(configIndex)
    if (!portrait) {
      portrait = characterArt(configIndex).toDataURL()
      portraits.set(configIndex, portrait)
    }
    const item = servedList.ownerDocument.createElement('li')
    const image = servedList.ownerDocument.createElement('img')
    image.src = portrait
    image.alt = ''
    item.append(image, order?.customerBadge ?? orderId)
    servedList.append(item)
  }
  function render(snapshot: TurnSnapshot, change: Publication): void {
    const { state, confirming, pauseReason, failedStart } = snapshot
    const { phase, queue, station, prep, elapsedMs, result } = state
    const prior = previous
    const focused = root.ownerDocument.activeElement
    const focusBefore = focused instanceof HTMLElement && root.contains(focused) ? focused : null
    const order = activeOrder(state)
    const head = !order ? queue[0] : undefined
    const paused = phase === 'paused'
    const running = phase === 'running' || paused
    const practicing = Boolean(practice && state.config === practice)
    if (prior && (prior.state.phase !== phase || prior.state.activeOrderId !== state.activeOrderId)) cancelGesture()
    stage?.present(state)
    const events = change.events
    if (paused) sound.stop()
    else if (events.length) sound.play(events)
    const recent = events.at(-1)
    const readiness = deliveryReadiness(state)
    const firstTurnFrame = phase === 'running' && prior?.state.sessionId !== state.sessionId
    hidden('game', !running)
    let destination: Zone | undefined
    if (firstTurnFrame || recent?.kind === 'delivered' || (!order && prior?.state.activeOrderId)) {
      destination = 'counter'
    } else if (recent?.kind === 'taken') {
      destination = 'kitchen'
    } else if ((recent?.kind === 'collected' || recent?.kind === 'served') && readiness.available) {
      destination = 'tray'
    }
    if (destination) camera.select(destination)
    camera.show(running)

    hidden('intro', phase !== 'idle')
    hidden('turn-tools', !running)
    hidden('scene-toolbar', !running)
    hidden('result', phase !== 'finished')
    hidden('clock-error', !failedStart)
    hidden('restart-error', !failedStart)
    hidden('bell', !(state.bellRung && config.bellAtMs !== null && elapsedMs < config.bellAtMs + 4000))
    const delivered = state.outcomes.filter(outcome => outcome.status === 'delivered')
    text('score', practicing ? 'Práctica' : delivered.length + ' de ' + config.orders.length + ' entregados')
    hidden('served-empty', delivered.length > 0)
    if (delivered.length !== servedList.children.length || prior?.state.sessionId !== state.sessionId) {
      servedList.replaceChildren()
      for (const { orderId, configIndex } of delivered) addServedCustomer(orderId, configIndex)
    }

    hidden('next', !head)
    hidden('queue-empty', queue.length > 0)
    text('head-id', head?.customerBadge ?? '')
    text('head-pair', head ? pair(head) : '')
    text('head-time', head && !practicing ? remaining(head.deadlineAtMs, elapsedMs) + ' s restantes' : '')
    list('queue-list', queue.slice(head ? 1 : 0).map(waiting =>
      waiting.customerBadge + ' · ' + remaining(waiting.deadlineAtMs, elapsedMs) + ' s'))
    const seconds = order ? remaining(order.deadlineAtMs, elapsedMs) : 0
    const level = order ? urgency(seconds) : ''
    text('active-id', order?.customerBadge ?? '')
    text('active-pair', order ? pair(order) : '')
    text('active-time', order && !practicing ? [seconds + ' s restantes', level].filter(Boolean).join(' · ') : '')
    element('active-time').classList.toggle('urgent', Boolean(level))
    text('active-empty', order ? '' : head ? 'Toma un pedido para preparar.' : 'La estación está disponible.')
    hidden('active-empty', Boolean(order))
    text('quick-ticket', order ? pair(order) + (practicing ? '' : ' · ' + seconds + ' s') : '')
    hidden('quick-ticket', !order)

    const { heater, trayFood, trayDrink } = station
    const prepared = prep?.cuts === REQUIRED_CUTS
    board.dataset.cuts = String(prep?.cuts ?? 0)
    board.toggleAttribute('data-has-prep', Boolean(prep && !prepared))
    const chop = action('chopIngredient')
    if (chop) chop.hidden = prepared
    const carry = root.querySelector<HTMLElement>('.carry-prep')
    if (carry) carry.hidden = !prepared
    hidden('plate-dock', heater.kind !== 'ready' || Boolean(trayFood))
    text('prep-state', prep ? labels[prep.product] + ' · ' +
      (prep.cuts === REQUIRED_CUTS ? 'Listo para la plancha' : prep.cuts + '/' + REQUIRED_CUTS + ' cortes')
      : 'Elige ingredientes.')
    for (const tile of ingredientButtons) {
      const pressed = String(tile.dataset.product === prep?.product)
      if (tile.getAttribute('aria-pressed') !== pressed) tile.setAttribute('aria-pressed', pressed)
    }
    text('heater', heater.kind === 'empty' ? 'Vacío' : heater.kind === 'ready' ? labels[heater.work.product] + ' listo para recoger' :
      'Cocinando ' + labels[heater.work.product].toLowerCase() + ' · ' + remaining(heater.endsAtMs, elapsedMs) + ' s')
    text('drink-hint', trayDrink ? 'Bebida servida.' : 'Sirve durante la cocción.')
    text('tray-food', trayFood ? labels[trayFood.product] : 'Vacía')
    text('tray-drink', trayDrink ? labels[trayDrink.product] : 'Vacía')
    const check = deliveryCheck(state)
    element('food-error').parentElement?.toggleAttribute('data-error', Boolean(check?.food))
    element('drink-error').parentElement?.toggleAttribute('data-error', Boolean(check?.drink))
    text('food-error', correction(check?.food))
    text('drink-error', correction(check?.drink))
    text('delivery-hint', !order ? 'Toma un pedido antes de preparar la bandeja.' :
      readiness.needsFood && readiness.needsDrink ? 'Faltan comida y bebida.' :
      readiness.needsFood ? 'Falta la comida.' : readiness.needsDrink ? 'Falta la bebida.' :
      check?.food || check?.drink ? 'Corrige los productos indicados.' : 'Bandeja completa.')
    for (const node of nodes) {
      const disabled = !commandIntent(node, snapshot)
      if (node.disabled !== disabled) node.disabled = disabled
    }

    if (result) {
      text('result-title', practicing ? result.won ? 'Práctica completa' : 'Practica otra vez' :
        result.won ? 'Victoria' : 'Turno por mejorar')
      text('totals', result.delivered + ' entregados · ' + result.abandoned + ' abandonados')
      list('outcomes', result.outcomes.map(outcome => outcome.orderId + ' · ' +
        (outcome.status === 'delivered' ? 'Entregado' : 'Abandonado')))
      const again = control('again')
      if (again) again.textContent = practicing ? 'Volver a practicar' : 'Volver a jugar'
      const official = control('official')
      if (official) official.hidden = !practicing
    }
    renderGuide(state)

    if (paused && prior?.state.phase !== 'paused') beforePause = focusBefore
    hidden('pause-panel', confirming)
    hidden('confirm-panel', !confirming)
    dialog.setAttribute('aria-labelledby', confirming ? 'confirm-title' : 'pause-title')
    text('pause-reason', pauseReason === 'hidden' ? 'Volviste a la pestaña. Reanuda cuando estés listo.' :
      'El reloj y la preparación están detenidos.')
    if (paused && !dialog.open) dialog.showModal()
    if (!paused && dialog.open) dialog.close()

    const previousOrder = prior ? activeOrder(prior.state) : undefined
    const previousLevel = previousOrder && prior ? urgency(remaining(previousOrder.deadlineAtMs, prior.state.elapsedMs)) : ''
    if (result && prior?.state.phase !== 'finished') {
      text('announcement', element('result-title').textContent + '. ' + element('totals').textContent)
    } else if (order?.id !== previousOrder?.id || events.length || change.rejection === 'WRONG_PAIR' || level !== previousLevel) {
      const notices = events.flatMap(event => {
        if (event.kind === 'bell') return ['Recreo.']
        if (event.kind === 'abandoned') return [event.orderId + ' venció.']
        if (event.kind === 'delivered') return [event.orderId + ' entregado.']
        if (event.kind === 'ingredientChopped') {
          return [event.cuts === REQUIRED_CUTS ? 'Listo para la plancha.' : event.cuts + ' de ' + REQUIRED_CUTS + ' cortes.']
        }
        if (event.kind === 'cookReady' && event.orderId === order?.id && heater.kind === 'ready') return ['Comida lista.']
        if (event.kind === 'arrived' && queue.some(waiting => waiting.id === event.orderId)) return ['Llegó ' + event.orderId + '.']
        return []
      })
      if (change.rejection === 'WRONG_PAIR') notices.push('La pareja no coincide. Revisa la bandeja.')
      if (order && level && (order.id !== previousOrder?.id || level !== previousLevel)) notices.push(level + ' para ' + order.id + '.')
      if (notices.length || order?.id !== previousOrder?.id) text('announcement', notices.join(' '))
    }

    const eligible = (node: HTMLElement | null) => node && !node.closest('[hidden],[inert]') &&
      (!(node instanceof HTMLButtonElement) || !node.disabled)
    const nextFocus = () => head ? action('take') : element('queue-title')
    if (phase === 'finished' && prior?.state.phase !== phase) element('result-title').focus()
    else if (paused && prior?.state.phase !== phase) control('resume')?.focus()
    else if (change.control === 'confirm') control('cancel')?.focus()
    else if (change.control === 'cancel') control('confirm')?.focus()
    else if (phase === 'running' && change.control === 'resume') {
      const target = eligible(beforePause) ? beforePause : order ? element('active-title') : nextFocus()
      target?.focus()
    } else if (firstTurnFrame) nextFocus()?.focus()
    else if (phase === 'running' && destination) {
      if (destination === 'counter') nextFocus()?.focus()
      else if (destination === 'kitchen') element('station-title').focus()
      else action('deliver')?.focus()
    }
    else if (phase === 'running' && recent?.kind === 'ingredientSelected') action('chopIngredient')?.focus()
    else if (phase === 'running' && recent?.kind === 'ingredientChopped' && prep?.cuts === REQUIRED_CUTS) action('cook')?.focus()
    else if (phase === 'running' && focusBefore && !eligible(focusBefore)) {
      let target: HTMLElement | null = order ? element('active-title') : nextFocus()
      if (recent?.kind === 'cookStarted') target = readiness.available ? action('deliver') :
        trayDrink ? element('heater') : element('drink-actions')
      if (recent?.kind === 'served') target = readiness.available ? action('deliver') :
        heater.kind === 'ready' ? action('collect') : heater.kind === 'cooking' ? element('heater') : element('station-title')
      if (recent?.kind === 'collected') target = readiness.available ? action('deliver') : element('drink-actions')
      if (recent?.kind === 'discarded') target = element(recent.slot === 'heater' ? 'heater' : recent.slot + '-slot')
      target?.focus()
    }
    previous = snapshot
  }

  const doc = root.ownerDocument
  const win = doc.defaultView ?? window
  const controller = new TurnController(config, {
    clock: new ActiveClock(() => win.performance.now()),
    visible: () => !doc.hidden,
    schedule(callback) {
      const id = win.requestAnimationFrame(callback)
      return () => win.cancelAnimationFrame(id)
    },
    observeVisibility(callback) {
      doc.addEventListener('visibilitychange', callback)
      return () => doc.removeEventListener('visibilitychange', callback)
    },
    publish: render,
  }, practice)
  function capture(node: HTMLButtonElement): (Intent & { cameraRevision: number }) | undefined {
    if (node.disabled || node.closest('[hidden],[inert]')) return
    const { snapshot } = controller
    const intent = node.dataset.command ? commandIntent(node, snapshot) :
      { surface: snapshot.surface, action: node.dataset.control as Extract<Intent['action'], string> }
    if (intent) return { ...intent, cameraRevision: camera.revision }
  }
  const dispatch = (intent: Intent & { cameraRevision: number }) => {
    if (intent.cameraRevision === camera.revision) controller.dispatch(intent)
  }
  const intents = bindIntents(root, capture, dispatch)
  const productImages = new Map<string, string>()
  const gestures = bindPreparationGestures(root, board, capture, dispatch, intents.cancelPointer, source => {
    const { prep, station } = controller.snapshot.state
    const { gesture, product } = source.dataset
    if (gesture === 'slice') return
    if (gesture === 'ingredient') return source.querySelector('img')?.src
    const food = gesture === 'griddle' ? prep?.product : station.heater.kind === 'ready' ? station.heater.work.product : undefined
    if (!food) return
    const key = gesture + ':' + (product ?? food)
    let image = productImages.get(key)
    if (!image) {
      image = (gesture === 'griddle' ? ingredientArt(food, REQUIRED_CUTS) : productArt(food)).toDataURL()
      productImages.set(key, image)
    }
    return image
  })
  cancelGesture = gestures.cancel
  const onCancel = (event: Event) => {
    event.preventDefault()
    if (controller.snapshot.confirming) controller.dispatch({ surface: controller.snapshot.surface, action: 'cancel' })
  }
  dialog.addEventListener('cancel', onCancel)

  const numberWord = (number: number) => ({ 2: 'dos', 5: 'cinco', 6: 'seis' })[number as 2 | 5 | 6] ?? number
  text('objective', 'Atiende al menos ' + numberWord(config.winThreshold) + ' de ' + numberWord(config.orders.length) + ' pedidos.')
  const practiceButton = control('practice')
  if (practiceButton) practiceButton.hidden = !practice
  render(controller.snapshot, { events: [] })
  camera.sync()
  void import('./scene/cafeteria').then(({ createCafeteria }) => {
    if (disposed) return
    stage = createCafeteria(world)
    stage.present(controller.snapshot.state)
  }).catch(() => {
    // El fondo ilustrado y los controles siguen disponibles si no carga la escena.
    if (!disposed) world.dataset.sceneReady = 'false'
  })
  return () => {
    disposed = true
    stage?.dispose()
    controller.dispose()
    sound.dispose()
    camera.dispose()
    navigation.removeEventListener('click', onNavigate)
    gestures.dispose()
    intents.dispose()
    dialog.removeEventListener('cancel', onCancel)
    root.replaceChildren()
  }
}
