import { color, sword } from './art.mjs'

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
let loading
export function releaseForest() {
  loading = undefined
}
export function forestArt() {
  if (!loading)
    loading = Promise.all(
      ['actors', 'forest', 'gear'].map(async (name) => {
        const image = new Image()
        image.src = new URL('../assets/' + name + '.webp', import.meta.url)
        await image.decode()
        return image
      }),
    )
  return loading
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
  view.c.drawImage(view.materials, r[0], r[1], r[2], r[3], x, y, w, h)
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
  const win = !i && view.dead === 1 ? Math.min(1, view.age * 3) : 0
  const stride =
    win || view.dead >= 0
      ? 0
      : Math.max(thrust, Math.max(0, 1 - view.age * 2.5) * (view.intro ? 0 : 1))
  const step = Math.sin(time * (thrust ? 25 : 14)) * stride
  const breath = Math.sin(time * 3.7 + i) * 1.6
  const lift = breath - Math.abs(step) * 4 - win * 4
  const scale = boss ? 1.22 : i ? 0.86 : 1.04
  c.scale(scale, scale)
  // Articulated legs and greaves
  for (const side of [-1, 1]) {
    c.save()
    c.translate(side * 10, -29)
    c.rotate(-side * (0.32 + step * 0.65))
    c.fillStyle = i ? '#614031' : '#25203d'
    c.fillRect(-7, 0, 14, 18)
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
    c.rotate(0.22 + breath * 0.04 + thrust * 0.29)
    part(c, atlas, 2, -61, 0, 64, 50)
    c.restore()
  }
  // Back arm and body
  plate(c, i ? '#8caa38' : '#353253', 23, -38, 9, 14)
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
  // Front shoulder, elbow and rotating weapon share a hand pivot.
  const handX = 13 + win * 17 + thrust * 22 - prep * 12,
    handY = -33 - prep * 25 - win * 26 - thrust * 6
  path('#21152d', i ? 21 : 15, -14, -51, -10, -34, handX, handY)
  path(i ? '#93b842' : '#484678', i ? 16 : 10, -14, -51, -10, -34, handX, handY)
  c.save()
  c.translate(handX, handY)
  const angle =
    1.05 -
    win * 0.55 -
    prep * 1.46 +
    thrust * 0.86 +
    (spin ? phase * Math.PI * 2 : 0)
  c.rotate(angle)
  if (i) part(c, atlas, 5, -21, -75, 42, 89)
  else {
    if (skill?.id === 'blade') c.scale(1 + thrust, 1 + thrust)
    if (thrust > 0.25 || spin) {
      c.strokeStyle = skill?.color || '#ffae27'
      c.lineWidth = 7
      c.beginPath()
      c.arc(0, 0, 66, -3.35, -1.52)
      c.stroke()
      c.strokeStyle = '#fff9cd'
      c.lineWidth = 3
      c.stroke()
    }
    if (view.weapon) sword(path, view.weapon)
    else {
      c.rotate(-Math.PI / 4)
      layer(view, 5, -14, -55, 67, 68)
    }
  }
  c.restore()
  if (i) layer(view, 3, handX - 23, handY - 13, 36, 27)
  else part(c, atlas, 8, handX - 16, handY - 8, 24, 18)
}
