import {
  chargeArm,
  flightTime,
  ease,
  limitReach,
  contact,
  approachTime,
  defeatTime,
  raisedAt,
  victoryEnd,
  victoryArm,
  travelTime,
  recovery,
  attackPhase,
  lunge,
} from './motion.mjs'
import {
  chapterArt,
  puppet,
  releaseArt,
  paintScene,
  opponentSprite,
} from './cartoon.mjs'
import { cinematic, bossMotion } from './cinematics.mjs'
import { color, sword } from './art.mjs'
import { equipped } from './equipment.mjs'
import { definition } from './loot.mjs'
import { healthBar, drawHealth } from './health.mjs'
import { chapterAt } from './data.mjs'
import { landscape } from './landscape.mjs'
export class Renderer {
  constructor(canvas) {
    this.tiles = new Map()
    this.canvas = canvas
    this.c = canvas.getContext('2d', { alpha: canvas.id === 'titleHero' })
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
  // Keep the displayed canvas intact until every replacement layer has decoded.
  resize(battle) {
    const chapter = chapterAt(battle.player.stage)
    const cartoon = !battle.player.classic
    const request = (this.request = {})
    this.retryAt = 0
    if (cartoon && !this.atlas) this.canvas.style.visibility = 'hidden'
    document.body.classList.toggle('cartoon', cartoon)
    if (!cartoon) {
      releaseArt()
      this.tiles.clear()
      this.install(battle, chapter, null)
      return
    }
    this.loading = true
    chapterArt(chapter.scene).then(
      (art) => {
        if (this.request === request) this.install(battle, chapter, art)
      },
      () => {
        if (this.request !== request) return
        releaseArt()
        this.retryAt = performance.now() + 2000
      },
    )
  }
  ready(battle, now) {
    if (this.loading) {
      if (this.retryAt && now >= this.retryAt) this.resize(battle)
      return false
    }
    if (this.chapter === chapterAt(battle.player.stage)) return true
    this.resize(battle)
    return false
  }
  install(battle, chapter, art) {
    const scale = Math.min(
      devicePixelRatio,
      battle.player.reduced
        ? 1
        : battle.player.graphics === 'High'
          ? 1.75
          : 1.5,
    )
    const w = (this.canvas.width = Math.max(
      1,
      Math.round(this.canvas.clientWidth * scale),
    ))
    const h = (this.canvas.height = Math.max(
      1,
      Math.round(this.canvas.clientHeight * scale),
    ))
    this.chapter = chapter
    this.canvas.style.visibility = ''
    this.loading = false
    this.sprites = this.atlas = this.materials = null
    for (const bar of this.bars) bar.cartoon = false
    if (art) {
      const [[atlas, materials, Wraith, Sentinel], background, boss] = art
      this.sprites = { Wraith, Sentinel, boss }
      this.atlas = atlas
      this.materials = materials
      this.bg = document.createElement('canvas')
      this.bg.width = w
      this.bg.height = h
      paintScene(this.bg.getContext('2d'), background, chapter.scene, w, h)
    } else this.bg = landscape(w, h, chapter)
    this.draw(battle, 0, 0)
  }
  reset() {
    this.heavyHit = false
    this.shake = 0
    this.contacts = 0
    this.pan = 0
    this.guard = 0
    this.stride = 0
    this.travel = 0
    this.approach = 0
    this.victory = 0
    this.impact = 0
    this.skill = null
    this.bars = [healthBar(), healthBar()]
    this.phase = [0, 0]
    this.distance = [0, 0]
    this.swing = [0, 0]
    this.hit = [0, 0]
    this.dead = -1
    this.age = 0
    this.effects = []
  }
  event(type, { i, damage, skill, critical, burn, special }) {
    if (type === 'round') return this.reset()
    if (type === 'death') {
      this.dead = i
      if (!i) {
        this.skill = null
        this.swing[0] = 0
      }
      this.age = 0
      return
    }
    if (type === 'cast') {
      this.skill = skill
      this.swing[0] = skill.duration
      return
    }
    if (type === 'evade') {
      // A miss still finishes the attack, without shaking or flinching.
      this.specialImpact = special
      this.swing[i] = recovery[i]
      this.contacts |= 1 << i
      return
    }
    if (type !== 'strike') return
    if (skill?.id === 'blade') this.shake = 0.18
    if (i && !burn) {
      this.impact = 1
      this.specialImpact = special
      if (special) this.shake = 0.12
    }
    if (!i && !skill) this.skill = null
    // Start recovery on the exact frame combat reports contact.
    if (!burn)
      this.swing[i] = skill
        ? skill.duration - (skill.impact ?? skill.duration * contact)
        : recovery[i]
    if (!burn) this.contacts |= 1 << i
    if (!i) this.heavyHit = critical
    this.hit[1 - i] = 0.28
    const targetX = i ? 100 : 300
    const x = Math.max(45, Math.min(355, targetX + (i ? 42 : -36)))
    this.effects.push({
      x,
      y: 343,
      t: 0,
      critical,
      damage: critical ? Math.round(damage) + '!' : String(Math.round(damage)),
      color: critical ? '#ffce39' : i ? '#ff907c' : (skill?.color ?? '#fff6bb'),
    })
    if (this.reduced) {
      if (this.effects.length > 28) this.effects.shift()
      return
    }
    for (let j = 0; j < (critical ? 9 : 6); j++)
      this.effects.push({
        x: targetX,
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
    if (this.loading || (!battle.player.classic && !this.atlas)) return
    this.enraged = battle.enraged && battle.active
    this.shot =
      units[1].shot ||
      (units[1].boss &&
        (this.swing[1] ? !this.specialImpact : battle.attacks % 3 !== 2) &&
        battle.pattern.shot)
    this.opponent = units[1].name
    this.pattern = battle.pattern
    this.reduced = battle.player.reduced
    this.impact = Math.max(0, this.impact - dt / 0.38)
    this.intro = intro
    this.warning = warning
    const c = this.c
    c.setTransform(1, 0, 0, 1, 0, 0)
    this.age += dt
    this.boss = units[1].boss
    this.walking = battle.walking
    this.approach = battle.arrival
    this.guard = ease((battle.arrival - approachTime) / 0.24)
    this.victory =
      this.dead === 1 && this.boss
        ? ease((this.age - defeatTime) / (raisedAt - defeatTime)) *
          (1 - ease((this.age - victoryEnd) / 0.32))
        : 0
    this.travel =
      this.dead === 1 && !this.boss
        ? ease((this.age - 0.34) / (travelTime - 0.34))
        : 0
    // Pan the cached landscape while walking; ease the camera back on arrival.
    this.pan =
      this.travel || (this.walking ? ease(this.approach / approachTime) : 0)
    const pan = this.pan
    if (pan && !this.reduced) {
      const shift = Math.round(this.bg.width * 0.043 * pan)
      c.drawImage(this.bg, -shift, 0, this.bg.width + shift, this.bg.height)
    } else c.drawImage(this.bg, 0, 0)
    c.scale(this.canvas.width / 400, this.canvas.height / 440)

    this.shake = Math.max(0, this.shake - dt)
    if (this.shake && !this.reduced && battle.player.shake !== false)
      c.translate(
        18 * this.shake * Math.sin(time * 95),
        21 * this.shake * Math.cos(time * 77),
      )
    const aspect = (this.canvas.height * 400) / (this.canvas.width * 440)
    for (let i = 0; i < 2; i++) {
      if (!(this.contacts & (1 << i))) {
        this.swing[i] =
          !i && battle.casting && !battle.delay
            ? Math.max(0, battle.casting.duration - battle.action.elapsed)
            : Math.max(0, this.swing[i] - dt)
      }
      this.hit[i] = Math.max(0, this.hit[i] - dt)
      const skill = !i && this.swing[i] > 0 ? this.skill : null
      const wind = units[i].boss ? this.pattern.wind : i ? 0.24 : 0.16
      this.phase[i] = attackPhase(
        skill,
        this.swing[i],
        this.dead >= 0 || battle.action?.i !== i || battle.action.done
          ? Infinity
          : units[i].cooldown - (i && this.shot ? flightTime : 0),
        wind,
        i,
      )
      if (i && battle.projectile)
        this.phase[i] = 1 - ((1 - contact) * units[i].cooldown) / flightTime
      const reach =
        skill?.id === 'dash'
          ? 165
          : skill?.id === 'spin'
            ? 118
            : skill?.id === 'blade'
              ? 62
              : units[i].boss
                ? this.pattern.reach
                : i
                  ? 111
                  : 94
      this.distance[i] =
        lunge(this.phase[i]) * (reach + Math.max(0, 0.84 - aspect) * 95)
    }
    if (this.boss && this.chapter.scene === 'void')
      this.distance[1] *= ease((this.phase[1] - 0.22) / 0.06)
    if (this.shot) {
      this.distance[1] = 0
      this.distance[0] += lunge(this.phase[0]) * 23
    }
    limitReach(this.distance, aspect, this.boss)
    for (let i = 0; i < 2; i++) {
      if (
        i &&
        battle.player.chest &&
        (this.dead !== 1 || this.age > defeatTime)
      )
        continue
      this.fighter(i, time, units[i].boss)
    }
    if (this.shot && battle.active) this.missile(battle)
    const call = this.skill
    if (call && this.swing[0] > 0 && this.dead < 0) {
      c.save()
      c.textAlign = 'center'
      c.font = call.impact ? '1000 25px system-ui' : '900 21px system-ui'
      c.strokeStyle = '#120f29'
      c.lineWidth = 6
      c.fillStyle = call.color
      const title = call.name.toUpperCase()
      c.strokeText(title, 200, 409)
      c.fillText(title, 200, 409)
      c.restore()
    }
    this.contacts = 0
    for (let j = this.effects.length - 1; j >= 0; j--) {
      const e = this.effects[j]
      e.t += dt
      if (e.t > (e.damage ? 0.76 : 0.38)) {
        this.effects.splice(j, 1)
        continue
      }
      if (e.damage) {
        c.globalAlpha = Math.min(1, (0.76 - e.t) * 5)
        c.font = e.critical ? '1000 34px system-ui' : '900 21px system-ui'
        c.textAlign = 'center'
        c.strokeStyle = e.critical ? '#703007' : '#341931'
        c.lineWidth = 4
        c.fillStyle = e.color
        const y =
          e.y +
          23 -
          e.t * 48 -
          (e.critical ? 14 * Math.sin(Math.min(1, e.t / 0.46) * Math.PI) : 0)
        c.strokeText('-' + e.damage, e.x, y)
        c.fillText('-' + e.damage, e.x, y)
        c.globalAlpha = 1
      } else {
        c.fillStyle = '#ffe279'
        c.fillRect(e.x + e.t * e.dx, e.y + e.t * e.dy + 290 * e.t * e.t, 4, 3)
      }
    }
    this.bars[1].fallen = this.dead === 1 && this.age > 0.48
    if (!battle.player.chest) drawHealth(c, this.bars, units, dt)
  }
  missile(battle) {
    const c = this.c,
      mage = this.shot !== 'bolt'
    const remaining = battle.units[1].cooldown
    if (!battle.projectile && !(mage && battle.units[1].chanting)) return
    const t = Math.max(0, 1 - remaining / flightTime)
    const x = 267 + (this.bars[0].x - 267) * t
    c.save()
    c.translate(x, 300 - 20 * Math.sin(t * Math.PI))
    c.fillStyle = this.boss ? this.pattern.color : mage ? '#b868ff' : '#ff9c3a'
    if (this.boss) {
      c.beginPath()
      c.moveTo(-16, 0)
      c.lineTo(5, -9)
      c.lineTo(42, 0)
      c.lineTo(5, 9)
      c.fill()
    }
    if (mage) {
      const r = 5 + 7 * Math.min(1, (flightTime + 0.35 - remaining) / 0.35)
      c.beginPath()
      c.arc(0, 0, r, 0, 7)
      c.fill()
      c.fillStyle = '#fff2ff'
      c.beginPath()
      c.arc(0, 0, r * 0.55, 0, 7)
      c.fill()
    } else {
      c.fillRect(0, -3, 30, 6)
      c.fillStyle = '#fff2c1'
      c.beginPath()
      c.moveTo(-9, 0)
      c.lineTo(7, -7)
      c.lineTo(7, 7)
      c.fill()
    }
    if (!this.reduced && t) c.fillRect(8, -1, 36, 2)
    c.restore()
  }
  fighter(i, time, boss) {
    const c = this.c,
      ink = i ? '#22142e' : '#0a0a15',
      accent = i ? this.chapter.accent : '#ff4030'
    const skill = !i && this.swing[i] > 0 ? this.skill : null
    const phase = this.phase[i]
    const prep = phase < contact ? Math.sin((Math.PI * phase) / contact) : 0
    const dash = skill?.id === 'dash',
      spin = skill?.id === 'spin',
      blade = skill?.id === 'blade'
    const thrust = lunge(phase)
    const fall = i === this.dead ? ease((this.age - 0.08) / 0.54) : 0
    const bob = Math.sin(time * 4 + i * 2) * 2
    const remaining = this.boss ? Math.max(0, this.intro - 0.55) : this.approach
    const approach = ease(remaining / (this.boss ? 1.25 : approachTime))
    const distance = i ? (this.boss || this.shot ? 0 : 42) : this.shot ? 51 : 38
    const walking = !i && this.travel ? Math.sin(Math.PI * this.travel) : 0
    const advance = !i ? this.travel * 17 : 0
    this.stride = Math.max(
      walking,
      distance ? 4 * approach * (1 - approach) : 0,
    )
    const recoil =
      (blade ? 0.35 : 1) * Math.sin(Math.PI * ease(this.hit[i] / 0.28))
    const x =
      (i ? 296 : 104) +
      (i ? -1 : 1) *
        (this.distance[i] -
          prep * (blade ? -16 : 8) -
          recoil * (i && this.heavyHit && !this.reduced ? 21 : 15) -
          approach * distance +
          advance)
    c.save()
    if (blade) {
      this.lift = ease(phase / 0.13) * (1 - ease((phase - 0.13) / 0.27))
      if (!this.reduced && this.lift) {
        c.fillStyle = '#ffdf67'
        for (let j = 0; j < 9; j++) {
          const u = (time * 1.3 + j / 9) % 1
          c.fillRect(
            x + Math.cos(j * 4.2) * 52 * (1 - u) - 32 * u,
            341 - 145 * u,
            4,
            5,
          )
        }
      }
    }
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
        c.fillStyle = n % 2 ? '#219bffbb' : '#aff5ffcc'
        c.fillRect(84 + n * 8, 286 + n * 12, Math.max(0, x - 84 - n * 8), 3)
      }
    }
    if (blade && !this.reduced && phase >= contact) {
      c.save()
      c.translate(290, 295)
      c.globalAlpha = thrust
      c.fillStyle = '#fff7b1'
      for (let j = 0; j < 8; j++) {
        c.rotate(Math.PI / 4)
        c.fillRect(9 + 44 * (1 - thrust), -1.5, thrust * 23, 3)
      }
      c.restore()
    }
    if (blade && phase >= contact) {
      c.strokeStyle = '#ffed94'
      c.globalAlpha = thrust
      c.lineWidth = 5
      c.beginPath()
      c.ellipse(
        289,
        341,
        (phase - contact) * 218,
        (phase - contact) * 62,
        0,
        0,
        7,
      )
      c.stroke()
      c.fillStyle = '#ffecaa'
      c.fillRect(282, 242, 14 * thrust, 110)
      c.globalAlpha = 1
    }
    c.translate(x, 353 + (boss ? bossMotion(this, x, phase, prep, time) : 0))
    const aspect = (this.canvas.height * 400) / (this.canvas.width * 440)
    c.scale((i ? -1 : 1) * aspect, 1)
    c.fillStyle = '#2a1735aa'
    c.beginPath()
    c.ellipse(0, 1, 34, 5, 0, 0, 7)
    c.fill()
    const dissolve = i && this.shot === 'orb'
    if (fall && dissolve) {
      c.save()
      c.globalAlpha = 1 - fall
      for (let n = 0; n < (this.reduced ? 4 : 14); n++) {
        c.fillStyle = n % 2 ? '#b686ff' : '#fff5ff'
        c.fillRect(Math.sin(n * 8) * (20 + fall * 43), -n * 6 - fall * 65, 5, 5)
      }
      c.restore()
    }
    c.globalAlpha = 1 - fall * (boss ? 0.87 : 1)
    if (fall && (!i || boss)) c.scale(1, 1 - fall * 0.43)
    c.rotate(-fall * (dissolve ? 0 : boss || !i ? 0.62 : 1.48) - recoil * 0.23)
    if (boss) {
      cinematic(
        c,
        this.chapter.scene,
        this.pattern,
        this.intro,
        fall,
        this.shot ? 0 : this.impact,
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
    const win = i ? 0 : this.victory
    if (win || blade) {
      const arm = blade ? chargeArm(this.lift, true) : victoryArm(win, true)
      path(body, 8, ...arm)
      c.translate(arm[4], arm[5])
      c.rotate(-win * 0.57)
    } else {
      path(body, 8, 4, -53, 17, -38, 30, -44)
      c.translate(30, -44)
    }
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
      c.fillStyle = i
        ? accent + 'a8'
        : this.weapon
          ? color(this.weapon) + 'bb'
          : skill
            ? skill.color + 'aa'
            : '#fff5aea8'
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
    c.rotate(
      blade
        ? 0.57 - this.lift * 0.75 + thrust * 1.4
        : 0.57 - prep * 0.55 + thrust * 1.55 - Math.sin(phase * 6.28) * 0.56,
    )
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
