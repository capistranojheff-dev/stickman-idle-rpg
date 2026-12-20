import {
  chapterArt,
  puppet,
  releaseArt,
  paintScene,
  opponentSprite,
} from './cartoon.mjs'
import { cinematic } from './cinematics.mjs'
import { sword } from './art.mjs'
import { equipped } from './equipment.mjs'
import { definition } from './loot.mjs'
import { healthBar, drawHealth } from './health.mjs'
import { chapterAt } from './data.mjs'
import { landscape } from './landscape.mjs'
export class Renderer {
  constructor(canvas) {
    this.tiles = new Map()
    this.canvas = canvas
    this.c = canvas.getContext('2d', { alpha: false })
    this.reset()
  }
  setWeapon(bag) {
    this.gear = {}
    for (const slot of ['Helmet', 'Armor', 'Boots']) {
      const worn = equipped(bag, slot)
      if (worn) this.gear[slot] = definition(worn.type)
    }
    const item = equipped(bag, 'Weapon')
    this.weapon = item ? definition(item.type) : null
  }
  resize(battle) {
    const scale = Math.min(
      devicePixelRatio,
      battle.player.reduced ? 1.15 : 1.75,
    )
    const w = (this.canvas.width = Math.max(
      1,
      Math.round(this.canvas.clientWidth * scale),
    ))
    const h = (this.canvas.height = Math.max(
      1,
      Math.round(this.canvas.clientHeight * scale),
    ))
    this.chapter = chapterAt(battle.player.stage)
    const cartoon = !battle.player.classic
    if (!cartoon) {
      releaseArt()
      this.tiles.clear()
    }
    document.body.classList.toggle('cartoon', cartoon)
    this.sprites = null
    this.atlas = null
    this.materials = null
    for (const bar of this.bars) bar.cartoon = false
    this.bg = landscape(w, h, this.chapter)
    const surface = this.bg
    if (cartoon)
      chapterArt(this.chapter.scene)
        .then(([[atlas, materials, Wraith, Sentinel], background, boss]) => {
          if (this.bg !== surface) return
          this.sprites = { Wraith, Sentinel, boss }
          this.atlas = atlas
          this.materials = materials
          const ctx = surface.getContext('2d')
          paintScene(ctx, background, this.chapter.scene, w, h)
          this.draw(battle, 0, 0)
        })
        .catch(() => {
          if (this.bg === surface) {
            releaseArt()
            document.body.classList.remove('cartoon')
          }
        })
    this.draw(battle, 0, 0)
  }
  reset() {
    this.impact = 0
    this.skill = null
    this.bars = [healthBar(), healthBar()]
    this.swing = [0, 0]
    this.hit = [0, 0]
    this.dead = -1
    this.age = 0
    this.effects = []
  }
  event(type, { i, damage, skill, critical, burn }) {
    if (type === 'round') return this.reset()
    if (type === 'death') {
      this.dead = i
      this.age = 0
      return
    }
    if (type === 'cast') {
      this.skill = skill
      this.swing[0] = skill.duration
      return
    }
    if (i && !burn) this.impact = 1
    if (!i && !skill) this.skill = null
    if (!skill && !burn) this.swing[i] = i ? 0.32 : 0.22
    this.hit[1 - i] = 0.28
    const x = this.bars[1 - i].x || (i ? 115 : 285)
    this.effects.push({
      x,
      y: 266,
      t: 0,
      damage: critical ? damage + '!' : damage,
      color: critical ? '#ffce39' : i ? '#ff907c' : (skill?.color ?? '#fff6bb'),
    })
    if (this.reduced) return
    for (let j = 0; j < 6; j++)
      this.effects.push({
        x,
        y: 299,
        t: 0,
        dx: Math.random() * 190 - 95,
        dy: -Math.random() * 160,
      })
    if (this.effects.length > 28)
      this.effects.splice(0, this.effects.length - 28)
  }
  draw(battle, time, dt) {
    const { units, intro, warning } = battle
    if (this.chapter !== chapterAt(battle.player.stage))
      return this.resize(battle)
    this.opponent = units[1].name
    this.pattern = battle.pattern
    this.reduced = battle.player.reduced
    this.impact = Math.max(0, this.impact - dt / 0.38)
    this.intro = intro
    this.warning = warning
    const c = this.c
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(this.bg, 0, 0)
    c.scale(this.canvas.width / 400, this.canvas.height / 440)
    this.age += dt
    for (let i = 0; i < 2; i++) {
      this.swing[i] = Math.max(0, this.swing[i] - dt)
      this.hit[i] = Math.max(0, this.hit[i] - dt)
      if (i && battle.player.chest && (this.dead !== 1 || this.age > 0.64))
        continue
      this.fighter(i, time, units[i].boss, units[i].cooldown)
    }
    for (let j = this.effects.length - 1; j >= 0; j--) {
      const e = this.effects[j]
      e.t += dt
      if (e.t > (e.damage ? 0.76 : 0.38)) {
        this.effects.splice(j, 1)
        continue
      }
      if (e.damage) {
        c.globalAlpha = Math.min(1, (0.76 - e.t) * 5)
        c.font = '900 21px system-ui'
        c.textAlign = 'center'
        c.strokeStyle = '#341931'
        c.lineWidth = 4
        c.fillStyle = e.color
        const y = e.y + 23 - e.t * 48
        c.strokeText('-' + e.damage, e.x, y)
        c.fillText('-' + e.damage, e.x, y)
        c.globalAlpha = 1
      } else {
        c.fillStyle = '#ffe279'
        c.fillRect(e.x + e.t * e.dx, e.y + e.t * e.dy + 290 * e.t * e.t, 4, 3)
      }
    }
    if (!battle.player.chest) drawHealth(c, this.bars, units, dt)
  }
  fighter(i, time, boss, cooldown = Infinity) {
    const c = this.c,
      ink = i ? '#22142e' : '#0a0a15',
      accent = i ? this.chapter.accent : '#ff4030'
    const skill = !i && this.swing[i] > 0 ? this.skill : null
    const wind = boss ? this.pattern.wind : i ? 0.24 : 0.16
    const recovery = i ? 0.32 : 0.22
    const phase = skill
      ? 1 - this.swing[i] / skill.duration
      : this.swing[i]
        ? 1 - (0.6 * this.swing[i]) / recovery
        : 0.4 * Math.max(0, 1 - cooldown / wind)
    const prep = phase < 0.4 ? Math.sin((Math.PI * phase) / 0.4) : 0
    const dash = skill?.id === 'dash',
      spin = skill?.id === 'spin',
      blade = skill?.id === 'blade'
    const thrust =
      phase < 0.4
        ? Math.pow(phase / 0.4, 3)
        : Math.cos(((phase - 0.4) * Math.PI) / 0.6) * 0.5 + 0.5
    const fall =
      i === this.dead ? Math.min(1, Math.max(0, this.age - 0.12) * 2) : 0
    const bob = Math.sin(time * 4 + i * 2) * 2
    const reach = dash
      ? 165
      : spin
        ? 118
        : blade
          ? 62
          : boss
            ? this.pattern.reach
            : 87
    const walk =
      this.atlas && this.dead < 0 && !this.intro
        ? Math.max(0, 1 - this.age * 2.5) * 22
        : 0
    const x =
      (i ? 296 + walk : 104 - walk) +
      (i ? -1 : 1) * (thrust * reach - prep * 8 - this.hit[i] * 53)
    c.save()
    if (this.atlas && !this.reduced && skill) {
      c.save()
      c.globalAlpha = thrust
      c.strokeStyle = skill.color
      c.lineWidth = 4
      c.beginPath()
      if (spin) c.ellipse(x, 304, 86, 30, -0.28, phase * 6, phase * 6 + 5)
      if (blade) {
        c.moveTo(219, 367)
        c.lineTo(351, 195)
      }
      if (dash) {
        c.moveTo(71, 324)
        c.quadraticCurveTo(160, 287, x, 309)
      }
      c.stroke()
      c.restore()
    }
    if (dash) {
      for (let n = 0; n < 5; n++) {
        c.fillStyle = n % 2 ? '#9b5cff99' : '#eed6ffcc'
        c.fillRect(84 + n * 8, 286 + n * 12, Math.max(0, x - 84 - n * 8), 3)
      }
    }
    if (blade) {
      c.strokeStyle = '#ffed94'
      c.globalAlpha = 1 - phase
      c.lineWidth = 5
      c.beginPath()
      c.arc(289, 303, phase * 95, 0, Math.PI * 2)
      c.stroke()
      c.fillStyle = '#ffecaa'
      c.fillRect(282, 242, 14 * thrust, 110)
      c.globalAlpha = 1
    }
    c.translate(x, 353)
    const aspect = (this.canvas.height * 400) / (this.canvas.width * 440)
    c.scale((i ? -1 : 1) * aspect, 1)
    c.fillStyle = '#2a1735aa'
    c.beginPath()
    c.ellipse(0, 1, 34, 5, 0, 0, 7)
    c.fill()
    c.globalAlpha = 1 - fall * 0.87
    c.rotate(-fall * 1.48 - this.hit[i] * (this.atlas ? 0.93 : 0.66))
    if (boss) {
      cinematic(
        c,
        this.chapter.scene,
        this.pattern,
        this.intro,
        fall,
        this.impact,
        this.warning,
        this.reduced,
      )
      c.scale(1.22, 1.22)
      if (this.warning) {
        c.strokeStyle = '#ffcf5c'
        c.lineWidth = 3
        c.beginPath()
        c.arc(5, -51, 49 + 5 * Math.sin(time * 20), 0, 7)
        c.stroke()
      }
    }
    function path(color, width, ...coords) {
      c.beginPath()
      for (let k = 0; k < coords.length; k += 2)
        c.lineTo(coords[k], coords[k + 1])
      if (width) {
        c.strokeStyle = color
        c.lineWidth = width
        c.lineCap = 'round'
        c.lineJoin = 'round'
        c.stroke()
      } else {
        c.fillStyle = color
        c.fill()
      }
    }
    if (this.atlas) {
      const sprite = i && this.sprites[boss ? 'boss' : this.opponent]
      if (sprite)
        opponentSprite(this, sprite, boss, time, phase, thrust, prep, path)
      else puppet(this, i, boss, time, phase, thrust, prep, skill, path)
      if (!this.reduced && this.hit[i] > 0.12) {
        c.fillStyle = '#fff5b4'
        c.globalAlpha = (this.hit[i] - 0.12) * 5
        path(
          '#fff6c4',
          0,
          19,
          -78,
          23,
          -61,
          38,
          -58,
          23,
          -54,
          19,
          -35,
          15,
          -54,
          1,
          -58,
          15,
          -61,
        )
      }
      c.restore()
      return
    }
    const body = this.hit[i] > 0.1 && this.hit[i] < 0.22 ? '#ffded7' : ink
    path(body, 9, -24, -3, -10, -19, 0, -33 + bob, 16, -22, 23, -3)
    c.translate(thrust * 8, bob)
    path(body, 10, -thrust * 8, -33, 4, -61)
    path(body, 8, 3, -55, -18, -47, -26, -32)
    if (i) {
      path(
        this.chapter.cloak,
        0,
        4,
        -61,
        -21,
        -54,
        -39,
        -25,
        -21,
        -33,
        -17,
        -22,
        -1,
        -38,
      )
      for (const d of [-1, 1])
        path(
          ink,
          0,
          6 + d * 6,
          -82,
          6 + d * 23,
          -100,
          6 + d * 19,
          -81,
          6 + d * 10,
          -69,
        )
      if (boss && this.chapter.scene === 'forest') {
        for (const d of [-1, 1]) {
          path('#cb9852', 4, 6 + d * 9, -85, 6 + d * 26, -98, 6 + d * 24, -112)
          path('#cb9852', 3, 6 + d * 25, -97, 6 + d * 37, -106)
          path(accent, 0, 6 + d * 23, -105, 6 + d * 12, -111, 6 + d * 21, -99)
        }
      } else if (boss && this.chapter.scene === 'ice') {
        for (let x = -12; x < 29; x += 10)
          path(accent, 0, x - 6, -85, x, -112 + Math.abs(x - 8), x + 6, -85)
      } else if (boss && this.chapter.scene === 'fire') {
        for (const d of [-1, 1])
          path(
            accent,
            0,
            6 + d * 9,
            -77,
            6 + d * 32,
            -91,
            6 + d * 35,
            -109,
            6 + d * 23,
            -97,
            6 + d * 17,
            -104,
          )
      } else if (boss && this.chapter.scene === 'void') {
        c.strokeStyle = accent
        c.lineWidth = 3
        c.beginPath()
        c.ellipse(6, -103, 23, 6, 0, 0, 7)
        c.stroke()
        for (const d of [-1, 1])
          path(accent, 0, 6 + d * 21, -54, 6 + d * 42, -78, 6 + d * 31, -42)
      } else if (boss)
        path(
          '#ffc357',
          0,
          -10,
          -88,
          -14,
          -106,
          0,
          -96,
          7,
          -111,
          14,
          -96,
          25,
          -105,
          20,
          -88,
        )
    } else {
      path(
        '#c32239',
        0,
        4,
        -59,
        -24,
        -61,
        -53,
        -49 + bob,
        -38,
        -48,
        -45,
        -39,
        -19,
        -52,
      )
      path(
        accent,
        0,
        4,
        -61,
        -26,
        -71 + bob,
        -49,
        -67,
        -64,
        -77 - bob,
        -55,
        -59,
        -26,
        -61,
        4,
        -52,
      )
    }
    c.fillStyle = body
    c.beginPath()
    const matrix = c.getTransform()
    this.bars[i].x =
      ((matrix.a * 6 - matrix.c * 76 + matrix.e) * 400) / c.canvas.width
    this.bars[i].y =
      ((matrix.b * 6 - matrix.d * 76 + matrix.f) * 440) / c.canvas.height
    c.arc(6, -76, 18, 0, 7)
    c.fill()
    path(i ? accent : '#fffde5', 0, 3, -78, 15, -74, 10, -71)
    path(i ? accent : '#fffde5', 0, 22, -78, 17, -74, 20, -71)
    path(accent, 6, -6, -60, 12, -57)
    path(body, 8, 4, -53, 17, -38, 30, -44)
    c.translate(30, -44)
    if (spin) {
      c.rotate(phase * 4 * Math.PI)
      c.strokeStyle = '#80efffe0'
      c.lineWidth = 6
      c.beginPath()
      c.arc(0, 0, 77, -3.2, -0.25)
      c.stroke()
    }
    if (blade) c.scale(1 + thrust * 1.5, 1 + thrust * 1.5)
    if (thrust > 0.36) {
      c.fillStyle = i ? accent + 'a8' : skill ? skill.color + 'aa' : '#fff5aea8'
      c.beginPath()
      c.arc(0, 0, 84, -1.55, 0.74)
      c.quadraticCurveTo(88, -16, 0, -84)
      c.fill()
    }
    // Follow-through slashes share the same damage event.
    if (boss && this.pattern.combo && phase > 0.4) {
      const t = (phase - 0.4) / 0.6
      c.rotate(
        1.15 *
          Math.sin(t * Math.PI * (this.pattern.combo - 1) * 2) *
          Math.sin(t * Math.PI),
      )
    }
    if (boss && this.pattern.smash) c.rotate(-prep * 0.8 + thrust * 0.6)
    c.rotate(0.57 - prep * 0.55 + thrust * 1.55 - Math.sin(phase * 6.28) * 0.56)
    if (!i && this.weapon) {
      sword(path, this.weapon)
      c.restore()
      return
    }
    path('#361e30', 6, 0, 9, 0, -16)
    path(ink, 0, -7, -10, -5, -60, 0, -75, 6, -60, 7, -10)
    path(i ? accent : '#fffdec', 0, -5, -11, -4, -59, 0, -71, 4, -59, 5, -11)
    path(
      i ? this.chapter.cloak : (skill?.color ?? '#8db5d8'),
      0,
      0,
      -11,
      0,
      -69,
      4,
      -59,
      5,
      -11,
    )
    path(i ? accent : '#ffbc39', 5, -10, -11, 10, -11)
    c.restore()
  }
}
