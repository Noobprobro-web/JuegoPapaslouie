import type { DrinkId, FoodId } from '../../domain/types'

export const WIDTH = 900
export const HEIGHT = 664
export type Product = FoodId | DrinkId

type Context = CanvasRenderingContext2D
type Point = readonly [number, number]
const ink = '#2d2c24'

function rounded(ctx: Context, x: number, y: number, w: number, h: number, radius: number, fill: string, stroke?: string) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}

function ellipse(ctx: Context, x: number, y: number, rx: number, ry: number, fill: string, stroke?: string) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}

function polygon(ctx: Context, points: readonly Point[], fill: string, stroke?: string) {
  ctx.beginPath()
  points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}

function line(ctx: Context, points: readonly Point[], color: string, width = 2) {
  ctx.beginPath()
  points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke()
}

export function canvasArt(width: number, height: number, paint: (ctx: Context) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D no está disponible.')
  paint(context)
  return canvas
}

export function productArt(product: Product): HTMLCanvasElement {
  return canvasArt(84, 76, ctx => {
    ctx.lineWidth = 2.6
    ellipse(ctx, 42, 63, 31, 6, '#352c2829')
    if (product === 'cafe') {
      ellipse(ctx, 42, 56, 30, 11, '#b5c0ad', ink)
      ellipse(ctx, 59, 34, 11, 11, '#f2d49b', ink)
      ellipse(ctx, 60, 34, 5, 5, '#777e61')
      rounded(ctx, 24, 23, 34, 31, 10, '#f4e3b6', ink)
      ellipse(ctx, 41, 23, 17, 7, '#79442d', ink)
      ellipse(ctx, 41, 23, 9, 4, '#cb9367')
      ctx.fillStyle = '#c9684f'
      ctx.fillRect(30, 35, 22, 5)
    } else if (product === 'jugo') {
      polygon(ctx, [[27, 19], [58, 19], [54, 59], [32, 59]], '#ffe4a0', ink)
      polygon(ctx, [[30, 30], [55, 30], [52, 56], [34, 56]], '#f1a844')
      ellipse(ctx, 42, 20, 15, 4, '#ffc268', ink)
      line(ctx, [[47, 24], [51, 9], [59, 7]], '#aa5139', 3.2)
      ellipse(ctx, 39, 37, 2.5, 3, '#ffe7b2')
      ellipse(ctx, 45, 45, 2.5, 2, '#ffe7b2')
    } else {
      ellipse(ctx, 42, 58, 36, 12, '#d7e0d1', ink)
      ellipse(ctx, 42, 56, 29, 7, '#aebbab')
      if (product === 'pastelito') {
        polygon(ctx, [[17, 47], [23, 23], [58, 23], [68, 42], [57, 57], [24, 55]], '#dd893c', '#673d28')
        polygon(ctx, [[21, 43], [28, 22], [59, 24], [65, 41], [54, 50], [28, 49]], '#efb059')
        line(ctx, [[26, 42], [35, 40], [42, 42], [50, 40], [57, 42]], '#b36737', 2)
        line(ctx, [[31, 30], [51, 29]], '#ffda85', 3)
      } else if (product === 'empanada') {
        ctx.beginPath()
        ctx.moveTo(15, 50)
        ctx.bezierCurveTo(19, 12, 65, 14, 70, 50)
        ctx.quadraticCurveTo(44, 61, 15, 50)
        ctx.fillStyle = '#f2ae4c'
        ctx.fill()
        ctx.strokeStyle = '#814828'
        ctx.stroke()
        line(ctx, [[22, 48], [31, 51], [42, 53], [54, 51], [63, 48]], '#a26037', 3)
        line(ctx, [[27, 33], [35, 29], [47, 28]], '#ffda85', 3)
      } else {
        ellipse(ctx, 42, 47, 28, 10, '#b97b41', '#754b30')
        ellipse(ctx, 42, 41, 28, 11, '#f0cb70', '#754b30')
        for (const [x, y] of [[24, 41], [34, 46], [40, 38], [52, 43], [58, 39]] as const) {
          ellipse(ctx, x, y, 3, 1.5, '#b38345')
        }
      }
    }
  })
}

export function ingredientArt(food: FoodId, cuts: number): HTMLCanvasElement {
  return canvasArt(84, 66, ctx => {
    ctx.lineWidth = 2.2
    const filling = food === 'arepa' ? '#dfb25b' : food === 'empanada' ? '#8a6b4b' : '#c97851'
    ellipse(ctx, 42, 53, 31, 6, '#352c2828')
    if (food === 'arepa') ellipse(ctx, 32, 39, 23, 13, '#eee0a7', '#7e6846')
    else rounded(ctx, 11, 25, 43, 27, 6, '#eed9a6', '#7e6846')
    for (let i = 0; i <= cuts; i++) {
      const x = 43 + i * 8
      const y = 31 + i * 5
      polygon(ctx, [[x, y], [x + 11, y - 5], [x + 21 - cuts * 2, y + 3], [x + 13, y + 12], [x, y + 7]], filling, '#75543a')
      line(ctx, [[x + 5, y], [x + 10, y + 3]], '#efca91', 1.5)
    }
  })
}

const students = [
  { skin: '#b87958', hair: '#302720', shirt: '#c65e47', accent: '#fad783', cut: 0 },
  { skin: '#e7aa78', hair: '#493226', shirt: '#426c69', accent: '#eee4bc', cut: 1 },
  { skin: '#8a533d', hair: '#282329', shirt: '#d4a34e', accent: '#5c6449', cut: 2 },
  { skin: '#d9956c', hair: '#672e26', shirt: '#697cb2', accent: '#f4c885', cut: 0 },
  { skin: '#f0ba87', hair: '#383333', shirt: '#88698c', accent: '#e0d3ad', cut: 2 },
  { skin: '#a8684a', hair: '#382921', shirt: '#557b55', accent: '#e5b56f', cut: 1 },
] as const
const worker = { skin: '#d89566', hair: '#3b2724', shirt: '#c6684c', accent: '#f5ddb0', cut: 3 }

export function characterArt(index: number): HTMLCanvasElement {
  const person = index < 0 ? worker : students[index % students.length] ?? students[0]
  const { skin, hair, shirt, accent, cut } = person
  return canvasArt(102, 144, ctx => {
    ctx.lineWidth = 2.4
    ellipse(ctx, 51, 137, 39, 6, '#29291f37')
    rounded(ctx, 30, 110, 42, 21, 7, '#4c5a51', ink)
    rounded(ctx, 24, 126, 25, 10, 5, '#343836', ink)
    rounded(ctx, 54, 126, 25, 10, 5, '#343836', ink)
    rounded(ctx, 19, 75, 64, 46, 16, shirt, ink)
    rounded(ctx, 15, 84, 14, 29, 6, skin, ink)
    rounded(ctx, 73, 84, 14, 29, 6, skin, ink)
    polygon(ctx, [[25, 84], [34, 78], [39, 96], [34, 115], [27, 115]], accent)
    polygon(ctx, [[77, 84], [68, 78], [63, 96], [68, 115], [75, 115]], accent)
    if (cut === 3) rounded(ctx, 35, 88, 32, 32, 5, '#f5ddb0', ink)
    ellipse(ctx, 51, 45, 35, 35, hair, ink)
    if (cut === 2) {
      for (const [x, y] of [[24, 22], [36, 15], [50, 12], [66, 17], [76, 25]] as const) {
        ellipse(ctx, x, y, 11, 10, hair)
      }
    }
    ellipse(ctx, 19, 54, 8, 10, skin, ink)
    ellipse(ctx, 82, 54, 8, 10, skin, ink)
    rounded(ctx, 23, 26, 56, 54, 24, skin, ink)
    if (cut === 1) {
      rounded(ctx, 20, 17, 61, 24, 9, accent, ink)
      rounded(ctx, 41, 32, 48, 8, 3, accent, ink)
    } else {
      polygon(ctx, [[21, 41], [23, 22], [39, 17], [62, 19], [78, 27], [77, 45], [62, 30], [48, 37], [34, 32]], hair)
      if (cut === 3) rounded(ctx, 23, 23, 55, 10, 4, '#f5ddb0', ink)
    }
    ellipse(ctx, 40, 52, 3, 4, ink)
    ellipse(ctx, 62, 52, 3, 4, ink)
    ellipse(ctx, 33, 62, 5, 2, '#cd6a5a83')
    ellipse(ctx, 69, 62, 5, 2, '#cd6a5a83')
    line(ctx, [[46, 65], [51, 68], [56, 65]], '#633b32', 2)
  })
}

function windowArt(ctx: Context) {
  ctx.lineWidth = 5
  rounded(ctx, 34, 34, 288, 150, 13, '#e1aa69', '#453b32')
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(47, 45, 262, 127, 7)
  ctx.clip()
  const sky = ctx.createLinearGradient(0, 45, 0, 175)
  sky.addColorStop(0, '#bbd4ca')
  sky.addColorStop(1, '#f7de9f')
  ctx.fillStyle = sky
  ctx.fillRect(47, 45, 262, 127)
  ellipse(ctx, 252, 80, 23, 23, '#fbe5ac')
  polygon(ctx, [[35, 151], [102, 81], [136, 112], [185, 67], [255, 132], [330, 108], [330, 184], [35, 184]], '#8da498')
  polygon(ctx, [[32, 167], [92, 117], [142, 140], [204, 98], [237, 125], [288, 115], [325, 132], [325, 185], [32, 185]], '#65897a')
  polygon(ctx, [[32, 172], [121, 142], [178, 158], [238, 137], [325, 164], [325, 185], [32, 185]], '#49786a')
  rounded(ctx, 96, 137, 53, 30, 2, '#dccbab')
  polygon(ctx, [[91, 139], [123, 120], [154, 139]], '#914d3b')
  rounded(ctx, 117, 149, 10, 18, 3, '#596f65')
  ctx.restore()
  line(ctx, [[178, 45], [178, 172]], '#e1aa69', 8)
  line(ctx, [[46, 115], [310, 115]], '#e1aa69', 8)
  rounded(ctx, 24, 173, 306, 16, 4, '#cf8e5b', '#453b32')
}

export function roomArt(): HTMLCanvasElement {
  return canvasArt(WIDTH, HEIGHT, ctx => {
    const wall = ctx.createLinearGradient(0, 0, 0, 250)
    wall.addColorStop(0, '#f0d8a8')
    wall.addColorStop(1, '#e3b180')
    ctx.fillStyle = wall
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.fillStyle = '#aab7a0'
    ctx.fillRect(0, 191, WIDTH, 68)
    for (let x = 0; x < WIDTH; x += 46) line(ctx, [[x, 192], [x, 258]], '#859a87', 1)
    for (const y of [191, 224, 258]) line(ctx, [[0, y], [WIDTH, y]], '#81937f', 2)
    ctx.fillStyle = '#ab765b'
    ctx.fillRect(0, 258, WIDTH, HEIGHT - 258)
    for (let i = -5; i < 20; i++) line(ctx, [[i * 61, 257], [i * 92 - 85, 390]], '#a06c53', 2)
    for (const y of [280, 315, 362]) line(ctx, [[0, y], [WIDTH, y]], '#9b674f', 2)
    windowArt(ctx)
    ctx.save()
    const light = ctx.createRadialGradient(179, 170, 8, 199, 229, 280)
    light.addColorStop(0, '#fff1bb68')
    light.addColorStop(1, '#fff1bb00')
    ctx.fillStyle = light
    ctx.fillRect(0, 190, WIDTH, 200)
    ctx.restore()
    ctx.lineWidth = 4
    rounded(ctx, 377, 42, 234, 83, 12, '#405b4d', '#4c382e')
    rounded(ctx, 384, 49, 220, 69, 6, '#526e58', '#d7b27a')
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff0cb'
    ctx.font = '800 27px system-ui'
    ctx.fillText('ENTRE CLASES', 494, 83)
    ctx.font = '650 14px system-ui'
    ctx.fillText('CAFETERÍA', 494, 105)
    rounded(ctx, 734, 24, 136, 214, 12, '#b67a51', '#4e3a31')
    rounded(ctx, 745, 36, 114, 160, 7, '#6d9181', '#4e3a31')
    polygon(ctx, [[753, 44], [850, 44], [753, 154]], '#a5c0a5')
    rounded(ctx, 757, 53, 91, 13, 4, '#b7c7aa')
    rounded(ctx, 749, 198, 110, 37, 4, '#cc915f', '#4e3a31')
    ellipse(ctx, 842, 182, 5, 7, '#e3bf79', '#4e3a31')
    rounded(ctx, 340, 201, 374, 22, 6, '#af7550', '#624638')
    rounded(ctx, 429, 167, 128, 38, 8, '#6b7864', '#3c4439')
    rounded(ctx, 442, 157, 104, 23, 6, '#a6a58b', '#3c4439')
    for (const x of [449, 465, 481, 497, 513, 529]) line(ctx, [[x, 161], [x - 2, 173]], '#747970', 2)
    ellipse(ctx, 538, 191, 4, 4, '#efb95b')
    rounded(ctx, 600, 132, 91, 72, 12, '#a5523e', '#594035')
    rounded(ctx, 612, 143, 64, 38, 5, '#584e46')
    rounded(ctx, 615, 147, 57, 7, 3, '#b8bd9e')
    rounded(ctx, 631, 167, 24, 23, 5, '#efe2bd', '#534339')
    rounded(ctx, 597, 196, 99, 10, 4, '#6a4a3d')
    for (const x of [355, 381, 407]) {
      rounded(ctx, x, 163, 17, 34, 4, '#c58a5b', '#6a4a3d')
      rounded(ctx, x - 1, 162, 19, 6, 2, '#ece1b5')
    }
    ctx.lineWidth = 4
    rounded(ctx, 25, 230, 640, 106, 8, '#b67850', '#584136')
    rounded(ctx, 33, 247, 624, 82, 6, '#c58b5d')
    for (const x of [46, 146, 246, 346, 446, 546]) {
      rounded(ctx, x, 257, 92, 58, 5, '#cd9768', '#ab724e')
    }
    rounded(ctx, 18, 216, 656, 31, 8, '#ebba82', '#584136')
    line(ctx, [[31, 225], [658, 225]], '#f4d2a0', 3)
    ellipse(ctx, 133, 225, 19, 3, '#b7865f')
    rounded(ctx, 120, 209, 26, 14, 6, '#a4674b', '#71523c')
    for (const [x, y, angle] of [[124, 204, -4], [132, 198, 1], [139, 205, 7]] as const) {
      line(ctx, [[132, 213], [x, y], [x + angle, y - 9]], '#4d785f', 3)
      ellipse(ctx, x + angle, y - 8, 4, 5, '#91a673')
    }
    rounded(ctx, 259, 261, 135, 47, 7, '#d8a775', '#9b6647')
    rounded(ctx, 271, 266, 111, 37, 4, '#e6bc87', '#9b6647')
    ctx.fillStyle = '#674b39'
    ctx.font = '750 14px system-ui'
    ctx.fillText('MOSTRADOR', 326, 290)
    stationsArt(ctx)
  })
}

function stationsArt(ctx: Context): void {
  ctx.lineWidth = 3
  rounded(ctx, 314, 346, 149, 49, 9, '#d6aa73', '#715039')
  rounded(ctx, 321, 351, 126, 37, 6, '#e5be89', '#a57950')
  ellipse(ctx, 452, 370, 3, 6, '#875f3d')
  for (const y of [360, 376, 384]) line(ctx, [[327, y], [438, y]], '#d1a574', 1)
  rounded(ctx, -10, 388, 920, 287, 8, '#bd8a61', '#523e31')
  rounded(ctx, -8, 391, 916, 18, 2, '#e8b67c', '#6c4935')
  rounded(ctx, 11, 399, 283, 255, 13, '#d7a779', '#765237')
  rounded(ctx, 305, 399, 290, 255, 13, '#d0a076', '#765237')
  rounded(ctx, 606, 399, 282, 255, 13, '#c28b61', '#765237')
  for (const x of [21, 275, 316, 584, 618, 876]) {
    ellipse(ctx, x, 646, 3, 3, '#8e643f')
  }

  // Plancha, máquinas de bebida y charolas de trabajo.
  rounded(ctx, 316, 431, 146, 76, 10, '#596758', '#333e34')
  rounded(ctx, 325, 438, 128, 47, 7, '#85907b', '#414941')
  for (let x = 337; x < 455; x += 12) line(ctx, [[x, 442], [x - 5, 482]], '#737f6e', 2)
  rounded(ctx, 328, 487, 114, 9, 4, '#303c34')
  ellipse(ctx, 448, 493, 3, 3, '#f1bb66')
  rounded(ctx, 473, 433, 54, 72, 9, '#9e5341', '#534132')
  rounded(ctx, 480, 444, 40, 36, 4, '#5f5449', '#4a3c31')
  rounded(ctx, 490, 460, 18, 17, 3, '#eee0b6')
  rounded(ctx, 478, 485, 43, 11, 3, '#643f32')
  rounded(ctx, 533, 435, 49, 70, 9, '#789080', '#46584e')
  polygon(ctx, [[541, 446], [573, 446], [571, 478], [543, 478]], '#eebb60', '#705239')
  ellipse(ctx, 557, 450, 15, 4, '#f9d27e')
  rounded(ctx, 543, 482, 29, 14, 3, '#57765c')
  rounded(ctx, 316, 539, 146, 63, 7, '#bc8a65', '#946645')
  rounded(ctx, 474, 539, 109, 63, 7, '#bc8a65', '#946645')

  rounded(ctx, 616, 430, 262, 166, 20, '#423f38', '#473729')
  rounded(ctx, 622, 436, 250, 151, 14, '#7c816b', '#c0a67c')
  rounded(ctx, 629, 445, 112, 132, 12, '#e4d7b3', '#bca684')
  rounded(ctx, 752, 445, 112, 132, 12, '#e4d7b3', '#bca684')
  ellipse(ctx, 685, 502, 35, 19, '#c6b991')
  ellipse(ctx, 808, 502, 30, 19, '#c6b991')

  // Brillos del metal, nervaduras de la madera y marcas de uso.
  line(ctx, [[324, 442], [325, 435], [445, 435]], '#c5ccb0', 2)
  line(ctx, [[625, 453], [625, 444], [858, 444]], '#e1d3af', 2)
  for (const y of [556, 583, 634]) {
    line(ctx, [[21, y], [100, y + 2], [186, y], [283, y + 2]], '#9a6b453b', 2)
  }
  for (const [x, y] of [[327, 352], [434, 385], [568, 427], [870, 637]] as const) {
    ellipse(ctx, x, y, 2, 1.4, '#695549')
  }
}
