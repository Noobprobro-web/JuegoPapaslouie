import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const initialTime = new Date('2026-11-28T12:00:00Z')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function start(page: Page, path = '/') {
  await page.clock.install({ time: initialTime })
  await page.clock.pauseAt(new Date(initialTime.getTime() + 1000))
  await page.goto(path)
  await button(page, 'Empezar turno').click()
}

async function cook(page: Page, food: string) {
  const trigger = (name: string) => button(page, name).click()
  await trigger('Elegir ' + food)
  await trigger('Picar ingredientes')
  await trigger('Picar ingredientes')
  await trigger('Echar a la plancha')
}

async function prepare(page: Page, food: string, drink: string, duration: number) {
  await button(page, 'Tomar pedido').click()
  await cook(page, food)
  await button(page, 'Servir ' + drink).click()
  await page.clock.fastForward(duration)
  await button(page, 'Recoger comida').click()
}

test('fixture: corrección, dos entregas, foco y repetición', async ({ page }) => {
  await start(page, '/tests/e2e/fixture.html')
  await expect(button(page, 'Tomar pedido')).toBeFocused()
  await button(page, 'Tomar pedido').press('Enter')
  await expect(page.getByRole('heading', { name: 'Cocina' })).toBeFocused()
  await expect(page.locator('#counter-zone')).toHaveAttribute('inert', '')
  await expect(button(page, 'Echar a la plancha')).toBeDisabled()
  await cook(page, 'empanada')
  await button(page, 'Servir jugo').click()
  await page.clock.fastForward(4000)
  await button(page, 'Recoger comida').click()
  await button(page, 'Entregar').press('Enter')
  await expect(page.locator('#drink-error')).toHaveText('Pide café. Retira el jugo.')
  await button(page, 'Descartar bebida').click()
  await expect(button(page, 'Entregar')).toBeDisabled()
  await expect(page.locator('#delivery-hint')).toHaveText('Falta la bebida.')
  await button(page, 'Cocina').click()
  await button(page, 'Servir café').click()
  await expect(page.locator('#drink-error')).toBeEmpty()
  await button(page, 'Entregar').click()
  await expect(page.locator('#head-id')).toHaveText('S2')
  await expect(page.locator('#served-list')).toHaveText('S1')
  await prepare(page, 'empanada', 'jugo', 4000)
  await button(page, 'Entregar').click()
  await expect(page.getByRole('heading', { name: 'Victoria' })).toBeFocused()
  await expect(page.locator('#totals')).toHaveText('2 entregados · 0 abandonados')
  await expect(page.locator('#announcement')).not.toContainText('Recreo')
  await button(page, 'Volver a jugar').click()
  await expect(button(page, 'Tomar pedido')).toBeFocused()
  await expect(page.locator('#head-id')).toHaveText('S1')
})

test('oficial: seis pedidos y timbre sin mover las acciones', async ({ page }) => {
  await start(page)
  const stage = page.locator('#camera')
  const stageBox = await stage.boundingBox()
  await page.clock.fastForward(26000)
  await expect(page.locator('#bell')).toBeVisible()
  await expect(page.locator('#queue-list')).toContainText('O3')
  expect(await stage.boundingBox()).toEqual(stageBox)
  await page.clock.fastForward(4000)
  await expect(page.locator('#bell')).toBeHidden()
  expect(await stage.boundingBox()).toEqual(stageBox)
  await page.clock.fastForward(38000)
  await expect(page.locator('#totals')).toHaveText('0 entregados · 6 abandonados')
  await expect(page.locator('#announcement')).toHaveText('Turno por mejorar. 0 entregados · 6 abandonados')
  await button(page, 'Volver a jugar').click()

  const orders = [
    [0, 'pastelito', 'café', 6000], [9000, 'empanada', 'jugo', 4000],
    [7000, 'arepa', 'café', 5000], [1000, 'pastelito', 'jugo', 6000],
    [0, 'empanada', 'café', 4000], [2000, 'arepa', 'jugo', 5000],
  ] as const
  for (const [gap, food, drink, duration] of orders) {
    if (gap) await page.clock.fastForward(gap)
    await prepare(page, food, drink, duration)
    await button(page, 'Entregar').click()
  }
  await expect(page.getByRole('heading', { name: 'Victoria' })).toBeVisible()
  await expect(page.locator('#totals')).toHaveText('6 entregados · 0 abandonados')
})

test('pausa, cancelar, reanudar y reiniciar mantienen el contrato', async ({ page }) => {
  await start(page)
  await button(page, 'Tomar pedido').click()
  await cook(page, 'pastelito')
  await page.clock.fastForward(2000)
  await button(page, 'Pausa').click()
  await expect(button(page, 'Reanudar')).toBeFocused()
  const frozen = await page.locator('#active-time').textContent()
  await page.clock.fastForward(10000)
  await expect(page.locator('#active-time')).toHaveText(frozen ?? '')
  await button(page, 'Reiniciar turno').click()
  await expect(button(page, 'Cancelar')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(button(page, 'Reiniciar turno')).toBeFocused()
  await button(page, 'Reanudar').click()
  await page.clock.fastForward(4000)
  await expect(button(page, 'Recoger comida')).toBeEnabled()
  await button(page, 'Pausa').click()
  await button(page, 'Reiniciar turno').click()
  await button(page, 'Reiniciar').click()
  await expect(page.locator('#head-time')).toHaveText('24 s restantes')
  await expect(button(page, 'Tomar pedido')).toBeFocused()
})

for (const modality of ['puntero', 'espacio']) {
  for (const renderBeforeRelease of [false, true]) {
    test('gesto partido por ' + modality + (renderBeforeRelease ? ' con repintado' : ' sin repintado'), async ({ page }) => {
      await start(page)
      await page.clock.fastForward(23999)
      const take = button(page, 'Tomar pedido')
      await expect(page.locator('#head-id')).toHaveText('O1')
      if (modality === 'puntero') {
        await take.hover()
        await page.mouse.down()
      } else {
        await take.focus()
        await page.keyboard.down('Space')
      }
      await page.clock.fastForward(renderBeforeRelease ? 20 : 2)
      await expect(page.locator('#head-id')).toHaveText(renderBeforeRelease ? 'O2' : 'O1')
      if (renderBeforeRelease && modality === 'puntero') await take.hover()
      if (modality === 'puntero') await page.mouse.up()
      else await page.keyboard.up('Space')
      await expect(page.locator('#head-id')).toHaveText('O2')
      await expect(page.locator('#active-id')).toBeEmpty()
      await take.click()
      await expect(page.locator('#active-id')).toHaveText('O2')
    })
  }
}

test.describe('pantalla táctil', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 640 } })

  test('la cámara sigue el pedido por toque y el reloj continúa al cambiar de zona', async ({ page }) => {
    await page.clock.install({ time: initialTime })
    await page.clock.pauseAt(new Date(initialTime.getTime() + 1000))
    await page.goto('/')
    await button(page, 'Empezar turno').tap()
    const camera = page.locator('#camera')
    await expect(camera).toHaveAttribute('data-zone', 'counter')
    const counterHeight = (await camera.boundingBox())!.height
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await expect(page.locator('#kitchen-zone')).toHaveAttribute('inert', '')
    await button(page, 'Tomar pedido').tap()
    await expect(camera).toHaveAttribute('data-zone', 'kitchen')
    expect((await camera.boundingBox())!.height).toBeLessThan(counterHeight)
    await expect(page.locator('#quick-ticket')).toContainText('Pastelito + café')
    await button(page, 'Elegir pastelito').tap({ trial: true })
    const source = (await button(page, 'Elegir pastelito').boundingBox())!
    const target = (await page.locator('#cutting-board').boundingBox())!
    const startPoint = { x: source.x + source.width / 2, y: source.y + source.height / 2 }
    const endPoint = { x: target.x + target.width / 2, y: target.y + target.height / 2 }
    const devtools = await page.context().newCDPSession(page)
    await devtools.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [startPoint] })
    for (let i = 1; i <= 8; i++) {
      const fraction = i / 8
      await devtools.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{
          x: startPoint.x + (endPoint.x - startPoint.x) * fraction,
          y: startPoint.y + (endPoint.y - startPoint.y) * fraction,
        }],
      })
    }
    await devtools.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await devtools.detach()
    await expect(page.locator('#prep-state')).toContainText('0/2 cortes')
    await button(page, 'Picar ingredientes').tap()
    await expect(page.locator('#prep-state')).toContainText('1/2 cortes')
    await button(page, 'Picar ingredientes').tap()
    await expect(page.locator('#prep-state')).toContainText('Listo para la plancha')
    await button(page, 'Echar a la plancha').tap()
    await button(page, 'Bandeja').tap()
    await expect(camera).toHaveAttribute('data-zone', 'tray')
    await page.clock.fastForward(6000)
    await button(page, 'Cocina').tap()
    await expect(page.locator('#quick-ticket')).toContainText('18 s')
    await button(page, 'Servir jugo').tap()
    await button(page, 'Recoger comida').tap()
    await expect(camera).toHaveAttribute('data-zone', 'tray')
    await button(page, 'Entregar').tap()
    await expect(page.locator('.drink-slot')).toHaveAttribute('data-error', '')
    await expect(page.locator('#drink-error')).toContainText('Pide café')
    await button(page, 'Descartar bebida').tap()
    await button(page, 'Cocina').tap()
    await button(page, 'Servir café').tap()
    await expect(camera).toHaveAttribute('data-zone', 'tray')
    await button(page, 'Entregar').tap()
    await expect(camera).toHaveAttribute('data-zone', 'counter')
    await expect(page.locator('#score')).toHaveText('1 de 6 entregados')
  })
})

test('la escena animada muestra al cliente y el calentador cambia al cocinar', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#world')).toHaveAttribute('data-scene-ready', 'true')
  const canvas = page.locator('#world canvas')
  const sample = (x: number, y: number, width: number, height: number) => canvas.evaluate(
    (node, area) => {
      const pixels = (node as HTMLCanvasElement).getContext('2d')!
        .getImageData(area.x, area.y, area.width, area.height).data
      return pixels.reduce((hash, value) => Math.imul(hash ^ value, 16777619), 2166136261)
    },
    { x, y, width, height },
  )
  const emptyCounter = await sample(52, 276, 68, 71)
  await button(page, 'Empezar turno').click()
  await expect.poll(() => sample(52, 276, 68, 71)).not.toBe(emptyCounter)
  await button(page, 'Tomar pedido').click()
  const coldStove = await sample(331, 442, 110, 55)
  const emptyBoard = await sample(326, 350, 86, 36)
  await button(page, 'Elegir pastelito').click()
  await expect.poll(() => sample(326, 350, 86, 36)).not.toBe(emptyBoard)
  await expect(button(page, 'Picar ingredientes')).toBeFocused()
  const wholeIngredient = await sample(326, 350, 86, 36)
  await button(page, 'Picar ingredientes').press('Enter')
  await expect(page.locator('#prep-state')).toContainText('1/2 cortes')
  await expect.poll(() => sample(326, 350, 86, 36)).not.toBe(wholeIngredient)
  await expect(button(page, 'Echar a la plancha')).toBeDisabled()
  await button(page, 'Picar ingredientes').press('Enter')
  await expect(button(page, 'Echar a la plancha')).toBeFocused()
  await button(page, 'Echar a la plancha').press('Enter')
  await expect.poll(() => sample(331, 442, 110, 55)).not.toBe(coldStove)
})

async function drag(page: Page, source: string, destination: string) {
  await page.locator(source).hover()
  const from = (await page.locator(source).boundingBox())!
  const to = (await page.locator(destination).boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 })
  await page.mouse.up()
}

async function stroke(page: Page, fromFraction: number, toFraction: number) {
  const board = (await page.locator('#cutting-board').boundingBox())!
  const y = board.y + board.height * .31
  await page.mouse.move(board.x + board.width * fromFraction, y)
  await page.mouse.down()
  await page.mouse.move(board.x + board.width * toFraction, y, { steps: 7 })
  await page.mouse.up()
}

test('práctica guiada con arrastres y cortes, seguida de un turno oficial nuevo', async ({ page }) => {
  await page.clock.install({ time: initialTime })
  await page.clock.pauseAt(new Date(initialTime.getTime() + 1000))
  await page.goto('/')
  await expect(button(page, 'Sonido')).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Sonido').click()
  await expect(button(page, 'Sonido')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Practicar un pedido').click()
  const guide = page.locator('#practice-guide')
  const selection = '[data-product="pastelito"]'
  await expect(guide).toContainText('Toca al cliente')
  await button(page, 'Tomar pedido').click()
  await expect(page.locator(selection)).toHaveAttribute('data-guide', '')
  await drag(page, selection, '#prep-state')
  await expect(page.locator('#prep-state')).toHaveText('Elige ingredientes.')
  await drag(page, selection, '#cutting-board')
  await expect(page.locator('#prep-state')).toContainText('0/2 cortes')
  await stroke(page, .05, .3)
  await expect(page.locator('#prep-state')).toContainText('0/2 cortes')
  await stroke(page, .18, .56)
  await expect(page.locator('#prep-state')).toContainText('1/2 cortes')
  await stroke(page, .4, .83)
  await expect(page.locator('#prep-state')).toContainText('Listo para la plancha')
  await drag(page, '.carry-prep', '[data-drop="griddle"]')
  await expect(page.locator('#heater')).toContainText('Cocinando pastelito')
  await button(page, 'Servir café').click()
  await page.clock.fastForward(6000)
  await drag(page, '.collect-target', '#plate-dock')
  await expect(page.locator('#tray-food')).toHaveText('Pastelito')
  await expect(page.locator('#camera')).toHaveAttribute('data-zone', 'tray')
  await button(page, 'Entregar').click()
  await expect(page.getByRole('heading', { name: 'Práctica completa' })).toBeVisible()
  await button(page, 'Jugar turno oficial').click()
  await expect(page.locator('#score')).toHaveText('0 de 6 entregados')
  await expect(page.locator('#head-time')).toHaveText('24 s restantes')
  await expect(guide).toBeHidden()
})

test('un arrastre vencido se cancela sin preparar ingredientes para el siguiente cliente', async ({ page }) => {
  await start(page)
  await button(page, 'Tomar pedido').click()
  await page.clock.fastForward(23999)
  const first = button(page, 'Elegir pastelito')
  await first.hover()
  await page.mouse.down()
  const board = (await page.locator('#cutting-board').boundingBox())!
  await page.mouse.move(board.x + board.width / 2, board.y + board.height / 2, { steps: 9 })
  await expect(page.locator('.gesture-ghost')).toBeVisible()
  await page.clock.fastForward(20)
  await page.mouse.up()
  await expect(page.locator('.gesture-ghost')).toBeHidden()
  await expect(page.locator('#head-id')).toHaveText('O2')
  await button(page, 'Tomar pedido').click()
  await expect(page.locator('#prep-state')).toHaveText('Elige ingredientes.')
})
