import { tiers } from './loot.mjs'
import { victoryEnd } from './motion.mjs'
export const dropStart = victoryEnd
export const ground = dropStart + 0.52
export const landing = dropStart + 0.93
export const reveal = 1.18
export function drawChest(c, x, age, opening, rank, reduced = false) {
  if (age < dropStart) return
  const fall = Math.min(1, (age - dropStart) / (ground - dropStart))
  const bounce = age - ground
  const y =
    353 -
    157 * (1 - fall * fall) -
    (bounce > 0 && bounce < 0.4
      ? 22 * Math.abs(Math.sin(bounce * 15.7)) * (1 - bounce / 0.4)
      : 0)
  const tint = opening > 0 ? tiers[rank].color : '#ffd457'
  c.save()
  c.translate(x, y)
  const pulse = Math.sin(age * 4)
  const glow = c.createRadialGradient(0, -30, 12, 0, -30, 90 + pulse * 7)
  glow.addColorStop(0, tint + 'bb')
  glow.addColorStop(1, tint + '00')
  c.fillStyle = glow
  c.fillRect(-102, -135, 204, 210)
  c.fillStyle = '#20173188'
  c.beginPath()
  c.ellipse(0, 0, 61, 7, 0, 0, Math.PI * 2)
  c.fill()
  const rect = (color, x, y, w, h) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const gold = '#ffbf42',
    dark = '#301628'
  if (opening > 0) {
    const t = Math.min(1, opening / reveal)
    c.save()
    c.translate(0, -40)
    const rays = reduced ? 4 : 6 + rank * 4
    c.rotate(t * (rank + 1))
    for (let i = 0; i < rays; i++) {
      c.rotate((Math.PI * 2) / rays)
      c.fillStyle = i % 2 ? tint + '88' : '#fff4c4a0'
      const radius = (79 + rank * 22) * Math.sin(t * 2.7) * (i % 2 ? 1 : 0.76)
      c.beginPath()
      c.moveTo(-7, 0)
      c.lineTo(0, radius)
      c.lineTo(7, 0)
      c.fill()
      rect(tint, -3, radius, 6, 6)
    }
    if (rank > 1) {
      c.strokeStyle = tint
      c.lineWidth = 3
      for (let i = 0; i < rank - 1; i++) {
        c.beginPath()
        c.arc(0, 0, 140 * ((t + i * 0.5) % 1), 0, Math.PI * 2)
        c.stroke()
      }
    }
    c.restore()
  }
  // The lid rotates away from the player about its back hinge.
  c.save()
  c.translate(0, -39)
  c.scale(1, Math.cos(Math.min(1, opening / 0.42) * 2.45))
  for (const [color, inset] of [
    [dark, 0],
    [gold, 4],
    ['#a53929', 8],
  ]) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(-51 + inset, 0)
    c.lineTo(-51 + inset, -19)
    c.quadraticCurveTo(-47, -38 + inset, 0, -38 + inset)
    c.quadraticCurveTo(47, -38 + inset, 51 - inset, -19)
    c.lineTo(51 - inset, 0)
    c.fill()
  }
  rect('#e37632', -40, -20, 80, 7)
  for (const side of [-1, 1]) rect(gold, side * 31 - 4, -30, 8, 29)
  c.restore()
  rect(dark, -51, -44, 102, 45)
  rect(gold, -47, -40, 94, 36)
  rect('#8a3324', -43, -35, 86, 26)
  rect('#c45127', -43, -33, 86, 10)
  for (const side of [-1, 1]) {
    rect(gold, side * 31 - 4, -35, 8, 28)
    rect('#fff6b0', side * 31 - 4, -34, 3, 25)
  }
  rect('#fff2a2', -47, -40, 94, 4)
  rect(dark, -12, -42, 24, 22)
  rect(gold, -9, -40, 18, 17)
  rect('#fff8b0', -6, -37, 12, 3)
  rect(dark, -3, -35, 6, 8)
  if (opening > 0) {
    c.globalAlpha = Math.min(1, opening * 4)
    rect(tint, -48, -48, 96, 11)
    rect('#fffcec', -44, -45, 88, 5)
    const beam = c.createLinearGradient(0, -175, 0, -40)
    beam.addColorStop(0, tint + '00')
    beam.addColorStop(1, tint + 'dd')
    c.fillStyle = beam
    c.fillRect(-41, -175, 82, 132)
  } else if (age >= landing) {
    c.textAlign = 'center'
    c.font = 'bold 19px system-ui'
    c.lineWidth = 4
    c.strokeStyle = dark
    c.fillStyle = '#ffe685'
    c.strokeText('Tap to Open', 0, -100 + pulse * 4)
    c.fillText('Tap to Open', 0, -100 + pulse * 4)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.8 + age * 0.6
      c.fillText('✦', Math.sin(a) * 64, -35 + Math.cos(a) * 40)
    }
  }
  c.restore()
}
