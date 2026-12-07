import type { Intent } from '../app/controller'

type GestureKind = 'ingredient' | 'slice' | 'griddle' | 'plate'
type Point = { x: number; y: number }

function inside(point: Point, rect: DOMRect): boolean {
  return point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom
}

function crosses(previous: Point, next: Point, mark: DOMRect): boolean {
  const x = mark.left + mark.width / 2
  if ((previous.x < x) === (next.x < x) || previous.x === next.x) return false
  const at = (x - previous.x) / (next.x - previous.x)
  const y = previous.y + (next.y - previous.y) * at
  return y >= mark.top && y <= mark.bottom
}

interface Gesture<UIIntent> {
  id: number
  source: HTMLButtonElement
  intent: UIIntent
  kind: GestureKind
  start: Point
  previous: Point
  moved: boolean
  crossed: boolean
  mark: HTMLElement | null
}

export function bindPreparationGestures<UIIntent extends Intent>(
  root: HTMLElement,
  board: HTMLElement,
  capture: (button: HTMLButtonElement) => UIIntent | undefined,
  dispatch: (intent: UIIntent) => void,
  cancelClick: (pointerId: number) => void,
  artwork: (button: HTMLButtonElement) => string | undefined,
) {
  const doc = root.ownerDocument
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const ghost = doc.createElement('div')
  ghost.className = 'gesture-ghost'
  ghost.hidden = true
  ghost.setAttribute('aria-hidden', 'true')
  root.append(ghost)
  const image = doc.createElement('img')
  image.alt = ''
  image.draggable = false
  ghost.append(image)

  let active: Gesture<UIIntent> | undefined
  let hovered: HTMLElement | null = null
  const pointOf = (event: PointerEvent): Point => ({ x: event.clientX, y: event.clientY })
  const visible = (node: HTMLElement) => !node.closest('[hidden],[inert]')

  function destination(kind: GestureKind, point: Point): HTMLElement | null {
    const token = kind === 'slice' ? 'ingredient' : kind
    return [...root.querySelectorAll<HTMLElement>('[data-drop="' + token + '"]')]
      .find(node => visible(node) && inside(point, node.getBoundingClientRect())) ?? null
  }

  function highlight(target: HTMLElement | null): void {
    if (hovered === target) return
    hovered?.removeAttribute('data-hover-drop')
    hovered = target
    hovered?.setAttribute('data-hover-drop', '')
  }

  function reset(): void {
    const gesture = active
    active = undefined
    highlight(null)
    if (!gesture?.moved) return
    if (gesture.source.hasPointerCapture(gesture.id)) gesture.source.releasePointerCapture(gesture.id)
    ghost.hidden = true
    root.removeAttribute('data-gesture-active')
    gesture.mark?.removeAttribute('data-crossed')
  }

  root.addEventListener('pointerdown', event => {
    if (active || event.button !== 0 || !event.isPrimary || !(event.target instanceof Element)) return
    const source = event.target.closest<HTMLButtonElement>('button[data-gesture]')
    if (!source) return
    const intent = capture(source)
    if (!intent) return
    const kind = source.dataset.gesture as GestureKind
    const point = pointOf(event)
    const mark = kind === 'slice' ? board.querySelector<HTMLElement>('[data-mark="' + board.dataset.cuts + '"]') : null
    active = { id: event.pointerId, source, intent, kind, start: point, previous: point, mark, moved: false, crossed: false }
  }, options)

  doc.addEventListener('pointermove', event => {
    const gesture = active
    if (!gesture || gesture.id !== event.pointerId) return
    const point = pointOf(event)
    if (!gesture.moved) {
      if (Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y) < 7) return
      gesture.moved = true
      cancelClick(gesture.id)
      gesture.source.setPointerCapture(gesture.id)
      root.dataset.gestureActive = gesture.kind
      ghost.dataset.kind = gesture.kind
      const source = artwork(gesture.source)
      image.hidden = !source
      if (source) image.src = source
      ghost.hidden = false
    }
    if (gesture.mark && !gesture.crossed && crosses(gesture.previous, point, gesture.mark.getBoundingClientRect())) {
      gesture.crossed = true
      gesture.mark.setAttribute('data-crossed', '')
    }
    gesture.previous = point
    ghost.style.left = point.x + 'px'
    ghost.style.top = point.y + 'px'
    highlight(destination(gesture.kind, point))
    if (event.cancelable) event.preventDefault()
  }, { ...options, passive: false })

  doc.addEventListener('pointerup', event => {
    const gesture = active
    if (!gesture || gesture.id !== event.pointerId) return
    const point = pointOf(event)
    const crossedAtRelease = gesture.mark && crosses(gesture.previous, point, gesture.mark.getBoundingClientRect())
    const validDrop = gesture.moved && destination(gesture.kind, point) &&
      (gesture.kind !== 'slice' || gesture.crossed || crossedAtRelease)
    // La activación táctil inmediata evita que el navegador agrupe dos cortes rápidos en un solo clic.
    const validTap = event.pointerType === 'touch' && !gesture.moved && inside(point, gesture.source.getBoundingClientRect())
    if (event.pointerType === 'touch') cancelClick(gesture.id)
    reset()
    if (validDrop || validTap) dispatch(gesture.intent)
  }, options)

  const onPointerCancelled = (event: PointerEvent) => {
    if (active?.id === event.pointerId) {
      cancelClick(event.pointerId)
      reset()
    }
  }
  doc.addEventListener('pointercancel', onPointerCancelled, options)
  root.addEventListener('lostpointercapture', onPointerCancelled, options)
  doc.defaultView?.addEventListener('blur', () => {
    if (active) cancelClick(active.id)
    reset()
  }, options)
  return {
    cancel() {
      if (active) cancelClick(active.id)
      reset()
    },
    dispose() {
      reset()
      listeners.abort()
      ghost.remove()
    },
  }
}
