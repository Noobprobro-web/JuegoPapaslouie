import Phaser from 'phaser'
import { REQUIRED_CUTS } from '../../domain/station'
import type { SessionState } from '../../domain/types'
import { canvasArt, characterArt, HEIGHT, ingredientArt, productArt, roomArt, WIDTH } from './art'
import type { Product } from './art'

const products: readonly Product[] = ['pastelito', 'empanada', 'arepa', 'cafe', 'jugo']
const productKey = (product: Product) => 'product:' + product
const ingredientKey = (food: string, cuts: number) => 'ingredient:' + food + ':' + cuts
const counterSpot = 89

interface Customer {
  sprite: Phaser.GameObjects.Image
  ticket: Phaser.GameObjects.Container
  index: number
  targetX: number
  targetY: number
  leaving: boolean
}

interface Transfer {
  object: Phaser.GameObjects.Container
  from: readonly [number, number]
  to: readonly [number, number]
  duration: number
  elapsed: number
}

class Cafeteria extends Phaser.Scene {
  #state?: SessionState
  #session?: string
  #ready = false
  #customers = new Map<string, Customer>()
  #cook?: Phaser.GameObjects.Image
  #food?: Phaser.GameObjects.Image
  #drink?: Phaser.GameObjects.Image
  #staff?: Phaser.GameObjects.Image
  #steam?: Phaser.GameObjects.Image[]
  #progress?: Phaser.GameObjects.Graphics
  #effects?: Phaser.GameObjects.Graphics
  #ingredient?: Phaser.GameObjects.Image
  #knife?: Phaser.GameObjects.Image
  #chopEffect = 0
  #pourEffect?: { x: number; color: number; remaining: number }
  #bell?: Phaser.GameObjects.Image
  #served?: Phaser.GameObjects.Image
  #lastDelivered = 0
  #celebration = 0
  #motion = 0
  #transfers: Transfer[] = []
  #staticMotion: () => boolean
  #container: HTMLElement

  constructor(container: HTMLElement, staticMotion: () => boolean) {
    super('cafeteria')
    this.#container = container
    this.#staticMotion = staticMotion
  }

  create(): void {
    this.textures.addCanvas('room', roomArt())
    this.textures.addCanvas('staff', characterArt(-1))
    for (const product of products) this.textures.addCanvas(productKey(product), productArt(product))
    for (const food of ['pastelito', 'empanada', 'arepa'] as const) {
      for (let cuts = 0; cuts <= REQUIRED_CUTS; cuts++) {
        this.textures.addCanvas(ingredientKey(food, cuts), ingredientArt(food, cuts))
      }
    }
    this.textures.addCanvas('knife', canvasArt(62, 24, context => {
      context.fillStyle = '#e3e2d0'
      context.beginPath()
      context.moveTo(1, 16)
      context.lineTo(14, 3)
      context.lineTo(44, 3)
      context.lineTo(44, 16)
      context.closePath()
      context.fill()
      context.fillStyle = '#42342c'
      context.fillRect(43, 5, 18, 12)
      context.fillStyle = '#ba9b6c'
      context.fillRect(50, 8, 3, 3)
    }))
    this.textures.addCanvas('steam', canvasArt(25, 28, context => {
      context.beginPath()
      context.moveTo(8, 25)
      context.bezierCurveTo(24, 15, 2, 14, 16, 3)
      context.lineWidth = 3
      context.lineCap = 'round'
      context.strokeStyle = '#fff5d7'
      context.stroke()
    }))
    this.textures.addCanvas('star', canvasArt(30, 30, context => {
      context.beginPath()
      context.moveTo(15, 0)
      context.quadraticCurveTo(18, 12, 30, 15)
      context.quadraticCurveTo(18, 18, 15, 30)
      context.quadraticCurveTo(12, 18, 0, 15)
      context.quadraticCurveTo(12, 12, 15, 0)
      context.fillStyle = '#ffe3a1'
      context.fill()
    }))
    this.add.image(0, 0, 'room').setOrigin(0)
    this.#staff = this.add.image(205, 242, 'staff').setOrigin(.5, 1).setScale(.88).setCrop(0, 0, 102, 117)
    this.#ingredient = this.add.image(378, 368, ingredientKey('pastelito', 0)).setScale(.74).setVisible(false)
    this.#knife = this.add.image(428, 364, 'knife').setScale(.63).setAngle(-12)
    this.#cook = this.add.image(390, 462, productKey('pastelito')).setScale(.72).setVisible(false)
    this.#food = this.add.image(685, 500, productKey('pastelito')).setScale(.68).setVisible(false)
    this.#drink = this.add.image(808, 500, productKey('cafe')).setScale(.68).setVisible(false)
    this.#progress = this.add.graphics()
    this.#effects = this.add.graphics().setDepth(4)
    this.#steam = [this.add.image(378, 445, 'steam'), this.add.image(403, 443, 'steam')]
    this.#bell = this.add.image(628, 63, 'star').setVisible(false)
    this.#served = this.add.image(225, 228, 'star').setVisible(false)
    this.#ready = true
    this.#container.dataset.sceneReady = 'true'
    if (this.#state) this.present(this.#state)
  }

  #addCustomer(id: string, index: number, badge: string, x: number, y: number): Customer {
    const key = 'customer:' + index
    if (!this.textures.exists(key)) this.textures.addCanvas(key, characterArt(index))
    const still = this.#staticMotion()
    const entrance = x === counterSpot ? 125 : 333
    const sprite = this.add.image(still ? x : entrance, y, key).setOrigin(.5, 1)
    const label = this.add.text(0, 1, badge, {
      color: '#fff3d7', font: 'bold 15px system-ui',
    }).setOrigin(.5)
    const plate = this.add.rectangle(0, 0, label.width + 17, 23, 0x394d41).setStrokeStyle(1.5, 0xe0b678)
    const ticket = this.add.container(sprite.x, y - 149, [plate, label])
    const customer = { sprite, ticket, targetX: x, targetY: y, index, leaving: false }
    this.#customers.set(id, customer)
    return customer
  }

  #removeCustomer(id: string, customer: Customer): void {
    customer.sprite.destroy()
    customer.ticket.destroy()
    this.#customers.delete(id)
  }

  present(state: SessionState): void {
    const previousState = this.#state
    this.#state = state
    if (!this.#ready) return
    const newSession = state.sessionId !== this.#session
    if (newSession) {
      for (const [id, customer] of this.#customers) this.#removeCustomer(id, customer)
      for (const transfer of this.#transfers) transfer.object.destroy()
      this.#transfers = []
      this.#session = state.sessionId
      this.#lastDelivered = 0
      this.#celebration = 0
      this.#chopEffect = 0
      this.#pourEffect = undefined
    }

    if (!newSession && state.prep?.id === previousState?.prep?.id && state.prep && previousState?.prep &&
        state.prep.cuts > previousState.prep.cuts) this.#chopEffect = 240
    if (!newSession && previousState?.prep && !state.prep && state.station.heater.kind === 'cooking') {
      this.#flyTexture(ingredientKey(previousState.prep.product, previousState.prep.cuts), [378, 368], [390, 462])
    }
    if (!newSession && previousState?.station !== state.station) {
      const { trayFood, trayDrink } = state.station
      if (trayFood && !previousState?.station.trayFood) {
        this.#flyProduct(trayFood.product, [390, 462], [685, 500])
      }
      if (trayDrink && !previousState?.station.trayDrink) {
        const coffee = trayDrink.product === 'cafe'
        const x = coffee ? 501 : 558
        this.#pourEffect = { x, color: coffee ? 0xc3895d : 0xffc274, remaining: 390 }
        this.#flyProduct(trayDrink.product, [x, 466], [808, 500])
      }
    }
    if (!newSession && previousState?.queue === state.queue && previousState.activeOrderId === state.activeOrderId &&
        previousState.outcomes === state.outcomes) return
    const active = state.config.orders.find(order => order.id === state.activeOrderId)
    const current = active ? [active, ...state.queue] : state.queue
    const visible = new Set<string>()
    current.forEach((order, position) => {
      const atCounter = position === 0
      const x = atCounter ? counterSpot : 151 + (position - 1) * 32
      const y = atCounter ? 380 : 355
      visible.add(order.id)
      const customer = this.#customers.get(order.id) ?? this.#addCustomer(order.id, order.configIndex, order.customerBadge, x, y)
      customer.leaving = false
      customer.targetX = x
      customer.targetY = y
      customer.sprite.setScale(atCounter ? .83 : .42)
      customer.ticket.setScale(atCounter ? .8 : .58)
      customer.ticket.setVisible(true)
    })
    for (const [id, customer] of this.#customers) {
      if (visible.has(id) || customer.leaving) continue
      customer.leaving = true
      customer.targetX = -62
      customer.ticket.setVisible(false)
    }

    const delivered = state.outcomes.filter(outcome => outcome.status === 'delivered').length
    if (delivered > this.#lastDelivered) {
      this.#celebration = 1
      const food = previousState?.station.trayFood?.product
      const drink = previousState?.station.trayDrink?.product
      if (food && drink && !this.#staticMotion()) {
        const tray = this.add.ellipse(0, 6, 112, 24, 0x45443c).setStrokeStyle(2, 0xf1d398)
        const plate = this.add.image(-23, -5, productKey(food)).setScale(.68)
        const cup = this.add.image(26, -9, productKey(drink)).setScale(.66)
        const served = this.add.container(747, 480, [tray, plate, cup]).setDepth(5)
        this.#transfers.push({ object: served, from: [747, 480], to: [counterSpot, 265], duration: 650, elapsed: 0 })
      }
    }
    this.#lastDelivered = delivered
  }

  update(_time: number, delta: number): void {
    const state = this.#state
    if (!state) return
    const still = this.#staticMotion()
    const frozen = state.phase === 'paused'
    const speed = frozen ? 0 : Math.min(50, delta)
    this.#motion += speed
    const move = still ? 1 : 1 - Math.exp(-speed / 90)
    for (const [id, customer] of this.#customers) {
      const { sprite, ticket, targetX, targetY } = customer
      const travelling = Math.abs(sprite.x - targetX) > 2
      sprite.x += (targetX - sprite.x) * move
      sprite.y += (targetY - sprite.y) * move
      sprite.setRotation(still || frozen || !travelling ? 0 : Math.sin(this.#motion / 48 + customer.index) * .045)
      ticket.setPosition(sprite.x, sprite.y - 149 * sprite.scaleY)
      if (customer.leaving && Math.abs(sprite.x - targetX) < 2) this.#removeCustomer(id, customer)
    }

    this.#staff?.setY(242 + (still ? 0 : Math.sin(this.#motion / 470) * 2))
    this.#ingredient?.setVisible(Boolean(state.prep))
    if (state.prep && this.#ingredient) {
      const texture = ingredientKey(state.prep.product, state.prep.cuts)
      if (this.#ingredient.texture.key !== texture) this.#ingredient.setTexture(texture)
    }
    this.#chopEffect = Math.max(0, this.#chopEffect - speed)
    const stroke = still ? 0 : Math.sin(this.#chopEffect / 240 * Math.PI)
    this.#knife?.setPosition(428 - 24 * stroke, 364 + 10 * stroke).setAngle(-12 - 45 * stroke)
    this.#effects?.clear()
    if (stroke > 0) {
      this.#effects?.fillStyle(0xffe6a0, stroke)
      for (let i = 0; i < 4; i++) {
        this.#effects?.fillCircle(382 + (i - 1.5) * (6 + stroke * 11), 365 - stroke * (6 + i * 5), 1.5 + stroke)
      }
    }
    if (this.#pourEffect) {
      this.#pourEffect.remaining -= speed
      const { x, color, remaining } = this.#pourEffect
      if (remaining <= 0) this.#pourEffect = undefined
      else if (!still) {
        const flow = Math.sin((390 - remaining) / 390 * Math.PI)
        this.#effects?.fillStyle(color, Math.max(.1, flow)).fillRoundedRect(x - 2, 453, 4, 18 * flow, 2)
        this.#effects?.fillCircle(x + 5 * flow, 472, 2.4 * flow)
      }
    }
    const { heater, trayFood, trayDrink } = state.station
    this.#showProduct(this.#cook, heater.kind === 'empty' ? undefined : heater.work.product)
    this.#showProduct(this.#food, trayFood?.product)
    this.#showProduct(this.#drink, trayDrink?.product)
    for (const [index, image] of (this.#steam ?? []).entries()) {
      image.setVisible(heater.kind === 'cooking')
      const rise = still ? .45 : ((this.#motion / 900 + index * .43) % 1)
      image.setY(446 - 28 * rise).setAlpha((1 - rise) * .9)
    }
    this.#progress?.clear()
    if (heater.kind !== 'empty') {
      const fraction = heater.kind === 'ready' ? 1 : 1 -
        (heater.endsAtMs - state.elapsedMs) / state.config.cookDurationsMs[heater.work.product]
      this.#progress?.fillStyle(0x35433a).fillRoundedRect(330, 487, 110, 9, 4)
      this.#progress?.fillStyle(heater.kind === 'ready' ? 0xaac894 : 0xedbe73)
        .fillRoundedRect(332, 489, 106 * Math.max(0, Math.min(1, fraction)), 5, 2)
    }
    const bell = state.bellRung && state.config.bellAtMs !== null && state.elapsedMs < state.config.bellAtMs + 4000
    this.#bell?.setVisible(bell).setScale(still ? .85 : .85 + Math.sin(this.#motion / 155) * .16)
    this.#celebration = Math.max(0, this.#celebration - speed / 670)
    this.#served?.setVisible(this.#celebration > 0 && !still)
      .setY(228 - (1 - this.#celebration) * 33).setAlpha(this.#celebration)
    this.#transfers = this.#transfers.filter(transfer => {
      transfer.elapsed += speed
      const progress = still ? 1 : Math.min(1, transfer.elapsed / transfer.duration)
      const eased = progress * progress * (3 - 2 * progress)
      const x = Phaser.Math.Linear(transfer.from[0], transfer.to[0], eased)
      const y = Phaser.Math.Linear(transfer.from[1], transfer.to[1], eased) - Math.sin(Math.PI * progress) * 24
      transfer.object.setPosition(x, y).setAlpha(progress < .82 ? 1 : (1 - progress) / .18)
      if (progress < 1) return true
      transfer.object.destroy()
      return false
    })
  }

  #flyProduct(product: Product, from: Transfer['from'], to: Transfer['to']): void {
    this.#flyTexture(productKey(product), from, to)
  }

  #flyTexture(texture: string, from: Transfer['from'], to: Transfer['to']): void {
    if (this.#staticMotion()) return
    const picture = this.add.image(0, 0, texture).setScale(.75)
    const object = this.add.container(from[0], from[1], [picture]).setDepth(5)
    this.#transfers.push({ object, from, to, duration: 310, elapsed: 0 })
  }

  #showProduct(image: Phaser.GameObjects.Image | undefined, product: Product | undefined): void {
    if (!image) return
    image.setVisible(Boolean(product))
    if (product && image.texture.key !== productKey(product)) image.setTexture(productKey(product))
  }
}

export interface CafeteriaStage {
  present(state: SessionState): void
  dispose(): void
}

export function createCafeteria(container: HTMLElement): CafeteriaStage {
  const preference = container.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)')
  const scene = new Cafeteria(container, () => Boolean(preference?.matches))
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: container,
    width: WIDTH,
    height: HEIGHT,
    transparent: true,
    scene,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    render: { antialias: true, roundPixels: true },
  })
  return {
    present(state) { scene.present(state) },
    dispose() { game.destroy(true) },
  }
}
