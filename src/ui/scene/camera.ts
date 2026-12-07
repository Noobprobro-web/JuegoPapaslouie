import { HEIGHT, WIDTH } from './art'

export type Zone = 'counter' | 'kitchen' | 'tray'

const cropWidth = 306
const cropLeft: Record<Zone, number> = { counter: 0, kitchen: 297, tray: 594 }
const cropTop: Record<Zone, number> = { counter: 194, kitchen: 335, tray: 335 }

export function createCamera(view: HTMLElement, plane: HTMLElement, navigation: HTMLElement) {
  const sections = [...plane.querySelectorAll<HTMLElement>('.zone')]
  const tabs = [...navigation.querySelectorAll<HTMLButtonElement>('[data-zone]')]
  let zone: Zone = 'counter'
  let playing = false
  let revision = 0

  function sync(): void {
    const width = view.clientWidth
    if (!width) return
    const sceneWidth = playing ? cropWidth : WIDTH
    const y = playing ? cropTop[zone] : 0
    const x = playing ? cropLeft[zone] : 0
    const scale = width / sceneWidth
    view.style.setProperty('--view-height', (HEIGHT - y) * scale + 'px')
    const visibleZone = playing ? zone : 'wide'
    if (view.dataset.zone !== visibleZone) revision++
    view.dataset.zone = visibleZone
    plane.style.transform = 'matrix(' + scale + ', 0, 0, ' + scale + ', ' + (-x * scale) + ', ' + (-y * scale) + ')'
    navigation.hidden = !playing
    if (navigation.parentElement) {
      navigation.parentElement.dataset.zone = zone
    }
    for (const section of sections) section.inert = playing && section.id !== zone + '-zone'
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.zone === zone))
  }

  const observer = new ResizeObserver(sync)
  observer.observe(view)
  return {
    show(value: boolean) {
      if (playing === value) return
      playing = value
      sync()
    },
    select(next: Zone) {
      if (next === zone) return
      zone = next
      sync()
    },
    get zone() { return zone },
    get revision() { return revision },
    sync,
    dispose() { observer.disconnect() },
  }
}
