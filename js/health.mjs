// Positions use the same 400 x 440 scene coordinates as the fighters.
export function healthBar() {
  return {
    image: document.createElement('canvas'),
    x: 0,
    y: 0,
    ratio: 1,
    trail: 1,
    hold: 0,
    target: 1,
  }
}
const clamp = (x, low, high) => Math.max(low, Math.min(high, x))
function amount(n) {
  return n < 100000 ? String(n) : n.toExponential(1)
}
export function drawHealth(c, bars, units, dt) {
  const aspect = (c.canvas.height * 400) / (440 * c.canvas.width)
  const stretch = clamp(0.83 / aspect, 1, 1.58)
  const font = clamp(14 / (aspect * stretch), 14, 18)

  for (let i = 1; i >= 0; i--) {
    const bar = bars[i],
      unit = units[i]
    if (bar.fallen) continue
    const width = unit.boss ? 156 : 121,
      height = unit.boss ? 26 : 22
    const ratio = unit.life / unit.hp
    if (ratio < bar.target) {
      bar.hold = 0.23
      bar.speed = (bar.ratio - ratio) / 0.14
      bar.trailSpeed = (bar.trail - ratio) / 0.25
    }
    bar.target = ratio
    bar.ratio =
      ratio >= bar.ratio ? ratio : Math.max(ratio, bar.ratio - dt * bar.speed)
    bar.hold = Math.max(0, bar.hold - dt)
    if (!bar.hold && bar.trail > bar.ratio)
      bar.trail = Math.max(bar.ratio, bar.trail - dt * bar.trailSpeed)
    bar.trail = Math.max(bar.trail, bar.ratio)
    const x = clamp(bar.x, width / 2 + 4, 396 - width / 2)
    let y = clamp(
      bar.y - (unit.boss ? 65 : 55) - (stretch - 1) * height,
      bar.cartoon ? (unit.boss ? 126 : 137) : 160,
      335,
    )
    // Separate labels vertically when fighters cross.
    if (
      !i &&
      !bars[1].fallen &&
      Math.abs(x - bars[1].center) < (width + bars[1].width) / 2 + 4 &&
      Math.abs(y - bars[1].row) < 52 * stretch
    )
      y =
        bar.cartoon && bars[1].row - 53 * stretch < 125
          ? bars[1].row + 53 * stretch
          : bars[1].row - 53 * stretch
    bar.center = x
    bar.row = y
    bar.width = width
    if (
      bar.font !== font ||
      bar.life !== unit.life ||
      bar.hp !== unit.hp ||
      bar.fill !== bar.ratio ||
      bar.damage !== bar.trail
    ) {
      bar.font = font
      bar.life = unit.life
      bar.hp = unit.hp
      bar.fill = bar.ratio
      bar.damage = bar.trail
      paint(bar, unit, i, width, height, font)
    }
    c.drawImage(
      bar.image,
      x - width / 2 - 2,
      y - 32 * stretch,
      width + 4,
      (height + 34) * stretch,
    )
  }
}
function paint(bar, unit, i, width, height, font) {
  const image = bar.image
  if (image.width !== (width + 4) * 2) {
    image.width = (width + 4) * 2
    image.height = (height + 34) * 2
  }
  const c = image.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, width + 4, height + 34)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const left = 2,
    x = left + width / 2,
    y = 32
  c.font = '800 ' + font + 'px system-ui'
  c.lineJoin = 'round'
  c.lineWidth = 4
  c.strokeStyle = '#1d1935'
  const name = unit.name || 'Hero'
  c.strokeText(name, x, y - font * 0.66, width)
  c.fillStyle = unit.boss ? '#ffe3a0' : 'white'
  c.fillText(name, x, y - font * 0.66, width)
  c.fillStyle = unit.boss ? '#ffda75' : '#17152a'
  c.beginPath()
  if (c.roundRect) c.roundRect(left, y, width, height, 9)
  else c.rect(left, y, width, height)
  c.fill()
  c.save()
  c.beginPath()
  if (c.roundRect) c.roundRect(left + 2, y + 2, width - 4, height - 4, 7)
  else c.rect(left + 2, y + 2, width - 4, height - 4)
  c.clip()
  c.fillStyle = '#39243d'
  c.fillRect(left, y, width, height)
  c.fillStyle = '#ffdc90'
  c.fillRect(left + 2, y, (width - 4) * bar.trail, height)
  c.fillStyle = i ? '#ed4756' : '#20b67d'
  c.fillRect(left + 2, y, (width - 4) * bar.ratio, height)
  c.fillStyle = '#ffffff36'
  c.fillRect(left, y, width, 7)
  c.restore()
  c.font = 'bold ' + (font - 2) + 'px system-ui'
  c.fillStyle = 'white'
  const value =
    amount(Math.round(unit.life)) + ' / ' + amount(Math.round(unit.hp))
  c.lineWidth = 2
  c.strokeStyle = '#15143294'
  c.strokeText(value, x, y + height / 2, width - 10)
  c.fillText(value, x, y + height / 2, width - 10)
}
