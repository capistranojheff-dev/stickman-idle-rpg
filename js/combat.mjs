import {
  redirectFarm,
  farmStage,
  bossPattern,
  introDuration,
} from './bosses.mjs'
import {
  flightTime,
  victoryEnd,
  approachTime,
  readyTime,
  travelTime,
  contact,
  recovery,
} from './motion.mjs'
import { awardChest, claimChest } from './chest.mjs'
import { skills, autoPriority } from './skills.mjs'
import { lastStage } from './data.mjs'
import { stats, opponent, advance, buy, rebirth } from './progression.mjs'
const fighter = (attributes) => ({
  ...attributes,
  life: attributes.hp,
  cooldown: attributes.interval,
})
export class Battle {
  constructor(player, emit = () => {}, random = Math.random) {
    this.random = random
    this.player = player
    this.emit = emit
    this.reset()
  }
  reset(walking = false) {
    redirectFarm(this.player)
    this.projectile = null
    this.enraged = false
    this.summary = { seconds: 0, dealt: 0, taken: 0 }
    this.pattern = bossPattern(this.player.stage)
    this.slow = this.burn = this.burnClock = 0
    this.pendingSkill = null
    this.units = [
      fighter(stats(this.player)),
      fighter(opponent(this.player.stage, this.player.lifetime.rebirths)),
    ]
    this.busy = 0
    this.casting = null
    this.queued = null
    this.delay = 0
    this.warning = false
    this.attacks = 0
    const result = this.player.result
    this.intro = this.units[1].boss && !result ? introDuration : 0
    if (this.player.chest) {
      this.units[1].life = 0
      this.intro = 0
    }
    this.walking = walking
    this.arrival =
      result || this.player.chest || this.intro ? 0 : approachTime + readyTime
    if (result) this.units[result.kind === 'clear' ? 1 : 0].life = 0
  }
  claim(commit) {
    if (!claimChest(this.player, commit)) return false
    this.reset()
    this.emit('round', {})
    return true
  }
  choose(action) {
    if (this.player.chest) return false
    const p = this.player
    switch (action) {
      case 'rebirth':
        if (!rebirth(p)) return false
        break
      case 'retry':
        if (p.result?.kind !== 'defeat') return false
        break
      case 'farm':
        if (p.result?.kind !== 'defeat' || p.stage === 1) return false
        p.stage = farmStage(p.stage)
        p.farming = true
        break
      case 'next':
        if (p.result?.kind !== 'clear' || p.stage === lastStage) return false
        p.stage++
        p.farming = false
        break
      case 'return':
        if (!p.farming) return false
        p.stage = p.highest
        p.farming = false
        break
      default:
        return false
    }
    p.result = null
    this.reset()
    this.emit('round', {})
    return true
  }
  refreshGear() {
    const unit = this.units[0],
      next = stats(this.player)
    // Retain the fraction of this attack already charged and never heal by swapping armor.
    unit.cooldown *= next.interval / unit.interval
    if (unit.hp !== next.hp) {
      unit.healthFraction ??= unit.life / unit.hp
      const precision =
        Number.isInteger(next.hp) && Number.isInteger(unit.life) ? 1 : 10
      if (unit.life)
        unit.life = Math.max(
          1 / precision,
          Math.round(unit.healthFraction * next.hp * precision) / precision,
        )
    }
    Object.assign(unit, next)
  }
  upgrade(key) {
    if (!buy(this.player, key)) return false
    const unit = this.units[0],
      next = stats(this.player)
    if (unit.hp !== next.hp) unit.healthFraction = null
    if (unit.life)
      unit.life = Math.round((unit.life + next.hp - unit.hp) * 10) / 10
    Object.assign(unit, next)
    return true
  }
  get entry() {
    if (this.intro) return 'cinematic'
    if (this.arrival > approachTime) return 'ready'
    return this.arrival > 0 ? 'approach' : null
  }
  get active() {
    return (
      !this.player.result &&
      !this.delay &&
      !this.entry &&
      this.units[0].life > 0 &&
      this.units[1].life > 0
    )
  }
  ready(skill) {
    return this.player.level >= skill.level && !this.player.cooldowns[skill.id]
  }
  cast(id) {
    const skill = skills.find((s) => s.id === id)
    if (
      !skill ||
      !this.active ||
      this.casting ||
      this.queued ||
      !this.ready(skill)
    )
      return false
    // Buffer one manual tap during the basic sword swing.
    if (this.busy) {
      this.queued = skill
      return true
    }
    this.casting = skill
    this.busy = skill.duration
    this.player.cooldowns[id] = skill.cooldown
    this.pendingSkill = skill
    this.emit('cast', { skill })
    return true
  }
  hit(i, damage, special, skill, burn = false) {
    if (!this.active) return
    if (i && this.casting?.invulnerable) {
      this.emit('status', {})
      return
    }
    if (special) {
      this.slow = this.pattern.slow ?? 0
      this.burn = this.pattern.burn ?? 0
      this.burnClock = 0.75
      this.burnDamage = Math.max(1, Math.round(damage * 0.1))
    }
    const target = this.units[1 - i]
    const hero = this.units[0]
    const critical = i === 0 && hero.crit > 0 && this.random() * 100 < hero.crit
    if (critical) damage = Math.round((damage * hero.mult) / 100)
    target.healthFraction = null
    damage = Math.round(damage * 10) / 10
    this.summary[i ? 'taken' : 'dealt'] += Math.min(damage, target.life)
    target.life = Math.max(0, Math.round((target.life - damage) * 10) / 10)
    if (
      target.boss &&
      target.life > 0 &&
      !this.enraged &&
      target.life <= target.hp * 0.3
    ) {
      this.enraged = true
      // Speed up subsequent cycles, never shorten a warning already in progress.
      target.interval /= 1.15
    }
    if (!target.life) {
      this.projectile = null
      this.warning = false
      if (target.boss && awardChest(this.player, this.random)) {
        advance(this.player, true)
        this.player.result.summary = this.summary
      }
      this.delay = target.boss ? victoryEnd : i ? 1.05 : travelTime
      this.queued = null
    }
    this.emit('strike', { i, damage, special, skill, critical, burn })
    if (!target.life) this.emit('death', { i: 1 - i })
  }
  startFightCue() {
    if (this.intro <= 0.55) return
    this.intro = 0.55
    this.emit('status', {})
  }
  tick(dt) {
    if (this.player.result || this.player.chest) return
    if (this.arrival > 0) {
      this.arrival = Math.max(0, this.arrival - dt)
      if (!this.arrival) this.emit('status', {})
      return
    }
    if (this.intro > 0) {
      const previous = this.intro
      this.intro = Math.max(0, this.intro - dt)
      if (!this.intro || (previous > 0.55 && this.intro <= 0.55))
        this.emit('status', {})
      return
    }
    if (this.delay > 0) {
      this.delay -= dt
      if (this.delay <= 0) {
        const won = this.units[1].life === 0
        const level = this.player.level
        const reward = advance(this.player, won)
        if (!this.player.result) this.reset(true)
        else this.player.result.summary = this.summary
        this.emit('round', { reward, levelUp: this.player.level > level })
      }
      return
    }
    this.summary.seconds += dt
    if (this.slow) {
      this.slow = Math.max(0, this.slow - dt)
      if (!this.slow) this.emit('status', {})
    }
    if (this.burn && (this.burnClock -= dt) <= 0) {
      this.burn--
      this.burnClock += 0.75
      this.hit(1, this.burnDamage, false, null, true)
      if (this.delay) return
    }
    const cd = this.player.cooldowns
    for (const { id } of skills)
      if (cd[id]) cd[id] = cd[id] <= dt + 1e-9 ? 0 : cd[id] - dt
    this.busy = Math.max(0, this.busy - dt)
    if (
      this.pendingSkill &&
      this.busy <=
        this.pendingSkill.duration -
          (this.pendingSkill.impact ?? this.pendingSkill.duration * contact) +
          1e-9
    ) {
      const skill = this.pendingSkill
      this.pendingSkill = null
      this.hit(0, this.units[0].attack * skill.power, false, skill)
      if (this.delay) return
    }
    if (!this.busy) {
      this.casting = null
      const next =
        this.queued ||
        (this.player.auto && autoPriority.find((s) => this.ready(s)))
      this.queued = null
      if (next) this.cast(next.id)
      if (this.delay) return
    }
    for (let i = 0; i < 2; i++) {
      const a = this.units[i],
        b = this.units[1 - i]
      a.cooldown -= !i && this.slow ? dt * 0.7 : dt
      if (!i && this.busy) {
        a.cooldown = Math.max(0.16, a.cooldown)
        continue
      }
      const special = a.boss && this.attacks % 3 === 2
      if (special && a.cooldown <= 0.95 && !this.warning) {
        this.warning = true
        this.emit('status', {})
      }
      const shot = a.shot || (a.boss && !special && this.pattern.shot)
      if (shot) {
        // The existing attack clock is the landing deadline, even across frame skips.
        if (shot === 'orb' && a.cooldown <= flightTime + 0.35 && !a.chanting) {
          a.chanting = true
          this.emit('projectile', { kind: 'chant' })
        }
        if (a.cooldown <= flightTime && !this.projectile) {
          this.projectile = { kind: shot }
          this.emit('projectile', this.projectile)
        }
        if (a.cooldown <= 0) {
          this.projectile = null
          a.chanting = false
        }
      }
      if (a.cooldown > 0) continue
      a.cooldown += a.interval
      if (a.boss) {
        this.attacks++
        this.warning = false
      }
      if (!i) this.busy = recovery[0]
      else if (this.casting?.invulnerable) {
        this.emit('evade', { i, special })
        continue
      }
      let damage = Math.max(
        1,
        Math.round(a.attack * (special ? 1.45 : 1)) - b.defense,
      )
      if (a.boss)
        damage = Math.min(
          Math.floor(b.hp * 0.6),
          damage * (this.enraged ? 1.12 : 1),
        )
      this.hit(i, damage, special)
      if (this.delay) break
    }
  }
}
