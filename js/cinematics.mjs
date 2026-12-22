import { introDuration } from './bosses.mjs'
const tau = Math.PI * 2
// Local coordinates are rooted at the boss's feet, facing left.
export function cinematic(c, scene, pattern, intro, fall, impact, reduced) {
  const arrival = Math.max(0, (intro - 0.75) / (introDuration - 0.75))
  const t = 1 - arrival
  const color = pattern.color
  function ring(x, y, w, h, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, tau)
    c.stroke()
  }
  function shards(x, count, height, fire) {
    for (let n = 0; n < count; n++) {
      const u = n - (count - 1) / 2
      const h = height * (0.65 + 0.35 * Math.cos(u * 2))
      c.beginPath()
      c.moveTo(x + u * 21 - 15, 0)
      c.lineTo(x + u * 21 + (fire ? 12 : -u * 8), -h)
      c.lineTo(x + u * 21 + 13, 0)
      c.fill()
      c.stroke()
    }
  }
  c.save()
  c.lineWidth = 3
  c.strokeStyle = color
  c.fillStyle = color + '77'
  if (!reduced && (arrival || fall)) {
    const power = fall || Math.sin(t * Math.PI)
    if (scene === 'forest') {
      c.globalAlpha = fall || Math.max(0, 1 - Math.abs(t - 0.76) * 4)
      ring(0, 0, 32 + power * 82, 18)
      shards(0, 6, 35 * power, false)
    } else if (scene === 'ice' || scene === 'fire') {
      shards(0, 6, 155 * power, scene === 'fire')
    } else {
      const y = scene === 'void' ? -145 : -62
      c.fillStyle = '#170c39df'
      c.beginPath()
      c.ellipse(0, y, 58 * power, scene === 'void' ? 25 : 90, 0, 0, tau)
      c.fill()
      for (let j = 0; j < 3; j++)
        ring(0, y, 65 * power, scene === 'void' ? 25 : 90, j * 0.15 + t * 0.5)
    }
  }
  if (impact > 0) {
    const a = 1 - impact
    c.globalAlpha = impact
    c.lineWidth = 5
    if (scene === 'forest') ring(110, 0, 60 + a * 130, 14 + a * 16)
    if (scene === 'ice') shards(96, reduced ? 2 : 6, 105 * impact, false)
    if (scene === 'void') {
      c.beginPath()
      c.arc(75, -65, 15 + 40 * a, 0, tau)
      c.fill()
      c.stroke()
    }
    if (scene === 'fire' || scene === 'castle' || scene === 'void') {
      const count = pattern.combo ?? 1
      for (let j = 0; j < count; j++) {
        if (a < j * 0.16) continue
        c.beginPath()
        c.ellipse(
          56,
          -65,
          85,
          22,
          (j % 2 ? 1 : -1) * 0.65 + j * 0.16,
          0,
          Math.PI,
        )
        c.stroke()
      }
    }
  }
  c.restore()
  if (reduced) return
  if (arrival) {
    if (scene === 'forest')
      c.translate(
        -68 * arrival,
        -110 * Math.sin(Math.PI * Math.min(1, t / 0.76)),
      )
    if (scene === 'castle') c.scale(Math.max(0.01, t), 1)
    if (scene === 'void') c.translate(0, -144 * arrival)
    if (scene === 'ice') c.translate(0, 35 * arrival)
    if (scene === 'fire') c.scale(1, Math.max(0.01, t))
    c.globalAlpha *= Math.min(1, t * 4)
  }
  if (fall) {
    if (scene === 'forest') c.translate(0, -38 * Math.sin(Math.PI * fall))
    if (scene === 'castle') c.scale(1 - fall, 1)
    if (scene === 'ice') c.scale(1 + fall * 0.3, 1 - fall * 0.8)
    if (scene === 'fire') c.translate(0, -80 * fall)
    if (scene === 'void') c.scale(1 - fall, 1 - fall)
  }
}

// World-space cues follow the same normalized attack clock as the weapon.
export function bossMotion(v, x, phase, prep, time) {
  const {
    c,
    pattern: { color },
    chapter: { scene },
    impact,
  } = v
  const target = v.bars[0].x || 104
  c.save()
  function ring(px, y, w, h, tint) {
    c.strokeStyle = tint
    c.lineWidth = 3
    c.beginPath()
    c.ellipse(px, y, w, h, 0, 0, 7)
    c.stroke()
  }
  if (v.enraged) {
    c.globalAlpha = 0.5 + 0.15 * Math.sin(time * 7)
    ring(x, 290, 52, 73, '#ff492d')
    if (!v.reduced) ring(x, 351, 58, 9, '#ffaf36')
    c.globalAlpha = 1
  }
  if (v.warning) ring(target, 351, 44 + 4 * Math.sin(time * 16), 7, color)
  if (scene === 'void' && phase > 0) {
    c.globalAlpha = Math.min(1, prep + impact)
    for (const px of [296, 174]) {
      c.fillStyle = '#231143ce'
      ring(px, 291, 31, 70, color)
      c.fill()
      ring(px, 291, 24, 62, '#8333be')
    }
  }
  if (scene === 'castle' && v.warning && phase > 0) {
    const u = Math.min(1, phase / 0.4)
    ring(296 + (target - 296) * u, 298, 9 + 6 * u, 14 + 34 * u, color)
  }
  if (impact && v.specialImpact) {
    c.globalAlpha = impact
    const spread = 1 - impact
    if (scene === 'ice' || scene === 'fire') {
      for (let j = -2; j <= 2; j++) {
        const px = target + j * 21
        c.fillStyle = color
        c.beginPath()
        c.moveTo(px - 10, 353)
        c.lineTo(
          px + j * 8,
          353 - (100 - 16 * Math.abs(j)) * Math.sin(spread * Math.PI),
        )
        c.lineTo(px + 10, 353)
        c.fill()
      }
    } else if (scene === 'void') {
      c.strokeStyle = color
      c.lineWidth = impact * 14
      c.beginPath()
      c.moveTo(target + 70, 214)
      c.lineTo(target - 43, 349)
      c.stroke()
    } else ring(target, 350, 18 + spread * 108, 5 + spread * 15, color)
  }
  c.restore()
  return scene === 'forest'
    ? -prep * (v.warning ? 34 : 25)
    : v.warning
      ? -prep * 15
      : 0
}
