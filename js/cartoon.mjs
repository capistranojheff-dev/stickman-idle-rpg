import { contact, chargeArm, victoryArm } from './motion.mjs'
import { color, sword, finish } from './art.mjs'

// Source rectangles in the illustrator's 1254-unit grid. One decoded texture.
const cells = [
  [12, 5, 405, 393],
  [444, 15, 365, 392],
  [826, 48, 424, 344],
  [6, 415, 400, 420],
  [433, 440, 392, 389],
  [937, 416, 225, 417],
  [6, 878, 411, 330],
  [485, 850, 293, 395],
  [873, 910, 366, 254],
].map((row) => row.map((v) => (v * 630) / 1254))
// The two shared sheets and regular opponents are reused across chapters.
let shared, active, upcoming
async function decode(name) {
  const image = new Image()
  const url = new URL('../assets/' + name + '.webp', import.meta.url)
  url.search = new URL(import.meta.url).search
  image.src = url
  await image.decode()
  return image
}
export function sharedArt() {
  return (shared ??= Promise.all(
    ['actors', 'gear', 'unit-wraith', 'unit-sentinel'].map(decode),
  ))
}
export function releaseArt() {
  shared = active = upcoming = undefined
}
function sceneArt(scene) {
  return {
    scene,
    promise: Promise.all([
      sharedArt(),
      decode(scene),
      scene === 'forest' ? null : decode('unit-' + scene),
    ]),
  }
}
export function preloadChapter(scene) {
  if (upcoming?.scene === scene || active?.scene === scene) return
  const request = (upcoming = sceneArt(scene))
  request.promise.catch(() => {
    if (upcoming === request) upcoming = undefined
  })
}
export function chapterArt(scene) {
  if (active?.scene !== scene) {
    active = upcoming?.scene === scene ? upcoming : sceneArt(scene)
    upcoming = undefined
  }
  return active.promise
}
// Paint the light shafts and sunlit leaves once, when the canvas is resized.
export function paintScene(c, background, scene, w, h) {
  c.resetTransform()
  c.drawImage(background, 0, 0, w, h)
  if (scene !== 'forest') return
  c.save()
  c.scale(w / 400, h / 440)
  c.fillStyle = '#fff9ac32'
  for (const x of [215, 244, 294]) {
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x + 20, 0)
    c.lineTo(x - 144, 350)
    c.lineTo(x - 205, 350)
    c.fill()
  }
  for (let i = 0; i < 38; i++) {
    c.fillStyle = i % 2 ? '#ffd654cf' : '#f5ff92c9'
    c.beginPath()
    c.ellipse((i * 173) % 400, 110 + ((i * 89) % 287), 3.8, 1.3, i, 0, 7)
    c.fill()
  }
  c.restore()
}
function part(c, img, n, x, y, w, h) {
  const r = cells[n]
  c.drawImage(img, r[0], r[1], r[2], r[3], x, y, w, h)
}
const equipment = [
  [25, 0, 372, 397],
  [421, 8, 409, 399],
  [910, 0, 309, 396],
  [0, 450, 410, 320],
  [445, 420, 376, 380],
  [840, 418, 412, 390],
].map((row) => row.map((v) => (v * 480) / 1254))
function layer(view, n, x, y, w, h) {
  const r = equipment[n]
  const item =
    n === 5 ? view.weapon : view.gear[['Helmet', 'Armor', 'Boots'][n]]
  if (!item) return view.c.drawImage(view.materials, ...r, x, y, w, h)
  const key = n + item.rarity
  let tile = view.tiles.get(key)
  if (!tile) {
    tile = document.createElement('canvas')
    tile.width = Math.ceil(r[2])
    tile.height = Math.ceil(r[3])
    const ctx = tile.getContext('2d')
    ctx.filter = finish(item)
    ctx.drawImage(view.materials, ...r, 0, 0, tile.width, tile.height)
    view.tiles.set(key, tile)
  }
  view.c.drawImage(tile, x, y, w, h)
}
function plate(c, tint, x, y, w, h) {
  c.fillStyle = tint
  c.strokeStyle = '#21162c'
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(x - w, y - h)
  c.lineTo(x + w, y - h)
  c.lineTo(x + w * 0.8, y + h * 0.4)
  c.lineTo(x, y + h)
  c.lineTo(x - w * 0.8, y + h * 0.4)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = '#ffffff8a'
  c.fillRect(x - w * 0.7, y - h + 1, w * 1.4, 2)
}
export function puppet(view, i, boss, time, phase, thrust, prep, skill, path) {
  const { c, atlas, gear } = view
  const spin = skill?.id === 'spin'
  const win = i ? 0 : view.victory
  const stride = Math.max(thrust, view.stride)
  const step = Math.sin(time * (thrust ? 24 : 15) + i * 1.6) * stride
  const breath = Math.sin(time * 3.7 + i) * 1.6
  const bend = win * (3 + 0.8 * Math.sin(time * 7))
  const lift = breath - Math.abs(step) * 4 + bend
  const scale = boss ? 1.07 : i ? 0.86 : 1.04
  c.scale(scale, scale)
  // Articulated legs and greaves
  for (const side of [-1, 1]) {
    c.save()
    c.translate(side * 10, -29 + bend)
    c.rotate(-side * (0.32 + step * 0.65 + bend * 0.13))
    c.fillStyle = i ? '#614031' : '#25203d'
    c.fillRect(-7, 0, 14, 18)
    if (win) {
      c.translate(0, 14)
      c.rotate(side * bend * 0.24)
      c.translate(0, -14)
    }
    if (i) layer(view, 4, -13, 5, 28, 26)
    else if (gear.Boots) layer(view, 2, -10, 4, 22, 26)
    else part(c, atlas, 7, -9, 7, 21, 23)
    c.restore()
  }
  c.translate(0, lift)
  c.rotate(thrust * 0.22 - view.hit[i] * 0.35)
  if (!i) {
    c.save()
    c.translate(-8, -56)
    c.rotate(
      0.22 +
        breath * 0.04 +
        thrust * 0.29 +
        win * (0.36 + 0.14 * Math.sin(time * 9)),
    )
    part(c, atlas, 2, -61, 0, 64, 50)
    c.restore()
  }
  // Back arm and body
  if (win < 1) {
    if (win) c.save()
    c.globalAlpha *= 1 - win
    plate(c, i ? '#8caa38' : '#353253', 23, -38, 9, 14)
    if (win) c.restore()
  }
  if (win) {
    c.save()
    c.globalAlpha *= win
    c.translate(16, -50)
    c.rotate((1 - win) * 0.9)
    path('#21152d', 14, 0, 0, 13, 14, 23, 1)
    path('#484678', 9, 0, 0, 13, 14, 23, 1)
    c.translate(24, 0)
    c.rotate(-0.6)
    part(c, atlas, 8, -12, -10, 24, 19)
    c.restore()
  }
  part(
    c,
    atlas,
    i ? 4 : 1,
    i ? -40 : -25,
    i ? -77 : -66,
    i ? 76 : 48,
    i ? 59 : 46,
  )
  if (!i && gear.Armor) {
    layer(view, 1, -27, -66, 52, 48)
    plate(c, color(gear.Armor), 4, -48, 4, 5)
  }
  c.save()
  c.translate(4, -60)
  c.rotate(prep * -0.12 + breath * 0.018)
  if (i) part(c, atlas, boss ? 3 : 6, -37, boss ? -65 : -51, 78, boss ? 76 : 61)
  else {
    part(c, atlas, 0, -38, -65, 75, 72)
    if (win) {
      c.save()
      c.globalAlpha *= win
      c.translate(13, -4.8)
      c.beginPath()
      c.moveTo(-6, -1)
      c.quadraticCurveTo(0, 0.7, 6, -1)
      c.bezierCurveTo(4, 7, -4, 7, -6, -1)
      c.fillStyle = '#501629'
      c.fill()
      c.clip()
      c.fillStyle = '#fffbea'
      c.fillRect(-5, -1, 10, 2)
      c.fillStyle = '#ff8583'
      c.beginPath()
      c.ellipse(0, 4.5, 4, 2, 0, 0, 7)
      c.fill()
      c.restore()
    }
    if (gear.Helmet) {
      c.save()
      c.beginPath()
      c.moveTo(-44, -89)
      c.lineTo(45, -89)
      c.lineTo(45, -33)
      c.lineTo(11, -33)
      c.lineTo(-9, -20)
      c.lineTo(-13, -4)
      c.lineTo(-42, -4)
      c.clip()
      layer(view, 0, -44, -82, 84, 85)
      c.restore()
      plate(c, color(gear.Helmet), 11, -41, 4, 6)
    }
  }
  const m = c.getTransform()
  const bar = view.bars[i]
  bar.cartoon = true
  bar.x = ((m.e - 25 * m.c) * 400) / c.canvas.width
  bar.y =
    ((m.f - 25 * m.d) * 440) / c.canvas.height -
    (boss ? 24 : i ? 12 : gear.Helmet ? 44 : 26)
  c.restore()
  // Rotate the king's two rigid arm segments around the shoulder and elbow.
  const upper = 1.45 + prep * 1.03 - thrust * 0.74
  const lower = -0.08 - prep * 1.45 - thrust * 0.48
  const blade = skill?.id === 'blade'
  const armLift = blade ? view.lift : 0
  const arm = blade ? chargeArm(armLift) : win ? victoryArm(win) : null
  const shoulder = arm?.[0] ?? -14
  const shoulderY = arm?.[1] ?? -51
  const elbowX = i ? shoulder + 21 * Math.cos(upper) : arm?.[2] ?? -10
  const elbowY = i ? shoulderY + 21 * Math.sin(upper) : arm?.[3] ?? -34
  const handX = i ? elbowX + 26 * Math.cos(lower) : arm?.[4] ?? 13 + thrust * 22 - prep * 12
  const handY = i ? elbowY + 26 * Math.sin(lower) : arm?.[5] ?? -33 - prep * 25 - thrust * 6
  path(
    '#21152d',
    i ? 21 : 15,
    shoulder,
    shoulderY,
    elbowX,
    elbowY,
    handX,
    handY,
  )
  path(
    i ? '#627c30' : '#484678',
    i ? 16 : 10,
    shoulder,
    shoulderY,
    elbowX,
    elbowY,
    handX,
    handY,
  )
  if (i) {
    path('#bcdb53', 6, shoulder, shoulderY - 3, elbowX, elbowY - 4, handX, handY - 4)
    plate(c, '#644239', elbowX, elbowY, 11, 10)
    plate(c, '#edaf51', elbowX, elbowY - 3, 8, 4)
    plate(c, '#453854', shoulder, shoulderY, 14, 10)
    plate(c, '#9a839b', shoulder, shoulderY - 4, 11, 4)
  }
  c.save()
  c.translate(handX, handY)
  // Sweep out below the face and finish diagonally above the hair.
  const angle = blade
    ? 1.05 - armLift * 0.91 + thrust * 0.66
    : 1.05 +
      win * (Math.PI * 2 + 0.77 - 1.05) -
      view.guard * 0.34 -
      prep * 1.46 +
      thrust * 0.86 +
      (spin ? Math.min(1, phase / contact) * Math.PI * 2 : 0)
  c.rotate(angle)
  if (i) part(c, atlas, 5, -21, -75, 42, 89)
  else {
    if (blade) {
      c.scale(1 + thrust, 1 + thrust)
      c.save()
      c.globalAlpha = armLift * 0.65
      c.fillStyle = '#ffca48'
      c.beginPath()
      c.ellipse(0, -39, 10 + 3 * Math.sin(time * 18), 46, 0, 0, 7)
      c.fill()
      c.restore()
    }
    if (thrust > 0.25 || spin) {
      c.strokeStyle = view.weapon
        ? color(view.weapon)
        : skill?.color || '#ffae27'
      c.lineWidth = 7
      c.beginPath()
      c.arc(0, 0, 66, spin ? -6.9 : -3.35, -1.52)
      c.stroke()
      c.strokeStyle = '#fff9cd'
      c.lineWidth = 3
      c.stroke()
      if (!view.reduced) {
        c.beginPath()
        c.arc(0, 0, 56, spin ? -5 : -2.9, -1.54)
        c.lineWidth = 1.5
        c.stroke()
      }
    }
    c.rotate(-Math.PI / 4)
    if (!view.weapon) c.scale(0.87, 0.87)
    layer(view, 5, -14, -55, 67, 68)
  }
  c.restore()
  if (i) layer(view, 3, handX - 23, handY - 13, 36, 27)
  else if (win) {
    c.save()
    c.translate(handX, handY)
    c.rotate(win * 1.1)
    part(c, atlas, 8, -16 + 4 * win, -8, 24, 18)
    c.restore()
  } else part(c, atlas, 8, handX - 16, handY - 8, 24, 18)
}

// Opponents inherit the same local pose, cinematic transform and impact clock.
export function opponentSprite(
  view,
  image,
  boss,
  time,
  phase,
  thrust,
  prep,
  path,
) {
  const { c, pattern, chapter } = view
  const ghost = view.opponent === 'Wraith'
  const size = boss ? 142 : ghost ? 104 : 111
  const breath = Math.sin(time * (ghost ? 3 : 4)) * (ghost ? 6 : 1.8)
  const step = view.stride * Math.sin(time * 16 + 1)
  c.translate(0, breath - (ghost ? 10 : 0) - Math.abs(step) * 5)
  c.rotate(step * 0.06)
  c.rotate(thrust * 0.16 - prep * 0.13)
  c.drawImage(image, -size * 0.51, -size, size, size)
  const m = c.getTransform(),
    bar = view.bars[1]
  bar.cartoon = true
  bar.x = ((m.e - m.c * size * 0.65) * 400) / c.canvas.width
  bar.y = ((m.f - m.d * size * 0.65) * 440) / c.canvas.height - (boss ? 36 : 14)
  if (boss && pattern.combo) {
    c.save()
    // Anchor the hilt to the forward fist embedded in each painted sprite.
    const emperor = chapter.scene === 'void'
    const gripX = size * (emperor ? 0.39 : 0.38)
    const gripY = -size * (emperor ? 0.27 : 0.31)
    c.translate(gripX, gripY)
    const combo = Math.max(0, (phase - 0.4) / 0.6)
    c.rotate(
      0.45 -
        prep * 0.55 +
        thrust * 1.07 +
        Math.sin(combo * Math.PI * 2 * (pattern.combo - 1)) * 0.8,
    )
    sword(path, { rarity: emperor ? 'Legendary' : 'Epic' })
    c.restore()
    // Restore the painted knuckles over the grip using the same transform.
    c.save()
    c.beginPath()
    c.ellipse(gripX, gripY, 9, 7, 0, 0, 2 * Math.PI)
    c.clip()
    c.drawImage(image, -size * 0.51, -size, size, size)
    c.restore()
  }
  if (ghost || (!view.shot && thrust > 0.25)) {
    c.strokeStyle = ghost ? '#dfa6ff' : chapter.accent
    c.lineWidth = 3
    c.beginPath()
    if (ghost) c.arc(size * 0.43, -size * 0.35, 6 + thrust * 12, 0, Math.PI * 2)
    else c.arc(size * 0.15, -size * 0.46, size * 0.53, -1.24, 0.78)
    c.stroke()
  }
}
