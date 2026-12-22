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
import { initiative, takeTurn, selectSkill, enemyMove } from './turns.mjs'
import { begin, apply } from './status.mjs'
import { skills } from './skills.mjs'
import { lastStage, chapterAt } from './data.mjs'
import { stats, opponent, advance, buy, rebirth } from './progression.mjs'
const fighter = (attributes) => ({
  ...attributes,
  life: attributes.hp,
  effects: {},
  guard: 0,
  cooldown: attributes.interval,
})
export class Battle {
  constructor(player, emit = () => {}, random = Math.random) {
    this.random = random
    this.log = []
    if (!player.turnBased) {
      for (const s of skills)
        player.cooldowns[s.id] = Math.ceil(
          (player.cooldowns[s.id] * s.turns) / s.cooldown,
        )
      player.turnBased = true
    }
    this.player = player
    this.emit = emit
    this.reset()
  }
  snapshot() {
    if (this.player.chest || this.player.result) return
    const {
      order,
      action,
      statusTurn,
      busy,
      delay,
      warning,
      attacks,
      projectile,
      enraged,
      summary,
      units,
      dodge,
      arrival,
      walking,
      intro,
    } = this
    return {
      stage: this.player.stage,
      order,
      action,
      statusTurn,
      busy,
      delay,
      warning,
      attacks,
      projectile,
      enraged,
      summary,
      dodge,
      arrival,
      walking,
      intro,
      casting: this.casting?.id,
      queued: this.queued?.id,
      units: units.map(
        ({ hp, life, cooldown, healthFraction, effects, guard }) => ({
          hp,
          life,
          cooldown,
          healthFraction,
          effects,
          guard,
        }),
      ),
    }
  }
  restore(s) {
    if (
      !s ||
      this.player.result ||
      this.player.chest ||
      this.player.stage !== s.stage
    )
      return
    for (const key of [
      'order',
      'action',
      'statusTurn',
      'busy',
      'delay',
      'warning',
      'attacks',
      'projectile',
      'enraged',
      'summary',
      'dodge',
      'arrival',
      'walking',
    ])
      this[key] = s[key]
    // Discard banked extra turns in old snapshots without replaying a hit.
    if (this.order.last != null) this.order.next = 1 - this.order.last
    delete this.order.credit
    delete this.order.streak
    // Replay the gated conversation if interrupted, never an already landed strike.
    this.intro = s.intro ? introDuration : 0
    // Gear transactions commit before their UI refresh. Reconcile the saved HP
    // denominator with today's gear before resuming an interrupted transaction.
    this.units.forEach((u, i) => Object.assign(u, s.units[i]))
    this.refreshGear()
    if (this.enraged) this.units[1].interval /= 1.15
    for (const key of ['casting', 'queued'])
      this[key] = skills.find((skill) => skill.id === s[key]) ?? null
  }
  reset(walking = false) {
    redirectFarm(this.player)
    this.projectile = null
    this.enraged = false
    this.summary = { seconds: 0, dealt: 0, taken: 0 }
    this.pattern = bossPattern(this.player.stage)

    this.units = [
      fighter({ ...stats(this.player), name: this.player.name || 'Hero' }),
      fighter(opponent(this.player.stage, this.player.lifetime.rebirths)),
    ]
    this.statusTurn = null
    this.order = initiative(this.units, this.random())
    this.action = null
    this.dodge = false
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
    // Preserve the remaining HP fraction without changing the action clock.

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
  note(text) {
    this.log.unshift(text)
    if (this.log.length > 18) this.log.pop()
  }
  cast(id) {
    const skill = skills.find((s) => s.id === id)
    if (
      !skill ||
      !this.active ||
      this.player.auto ||
      this.queued ||
      !this.ready(skill)
    )
      return false
    this.queued = skill
    this.emit('queue', {})
    return true
  }
  hit(i, damage, special, skill, burn = false) {
    if (!this.active) return
    const target = this.units[1 - i]
    const hero = this.units[0]
    const critical =
      !burn && i === 0 && hero.crit > 0 && this.random() * 100 < hero.crit
    if (critical) damage = Math.round((damage * hero.mult) / 100)
    if (target.effects.shield) damage *= 0.7
    target.healthFraction = null
    damage = Math.round(damage * 10) / 10
    this.note(
      (critical ? 'Critical · ' : '') +
        (burn ? 'Status' : i ? this.units[1].name : 'Hero') +
        ' −' +
        Math.round(damage),
    )
    this.summary.actions = this.order.count
    this.summary[i ? 'taken' : 'dealt'] += Math.min(damage, target.life)
    target.life = Math.max(0, Math.round((target.life - damage) * 10) / 10)
    if (
      target.boss &&
      target.life > 0 &&
      !this.enraged &&
      target.life <= target.hp * 0.3
    ) {
      this.enraged = true
      this.note('Enraged!')
      // Speed up subsequent cycles, never shorten a warning already in progress.
      target.interval /= 1.15
    }
    if (!target.life) {
      this.action = null
      this.casting = null
      this.busy = 0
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
    if (this.statusTurn) {
      this.statusTurn.wait -= dt
      if (this.statusTurn.wait > 0) return
      const { i, skip, silence, slowed } = this.statusTurn
      this.statusTurn = null
      this.startAction(i, skip, silence, slowed)
      return
    }
    if (!this.action) this.beginTurn()
    const a = this.action
    if (!a) return
    const actor = this.units[a.i]
    a.elapsed += dt
    this.busy = Math.max(0, a.duration - a.elapsed)
    actor.cooldown = Math.max(0, a.contact - a.elapsed)
    if (!a.done) {
      if (a.shot && !a.launched && actor.cooldown <= flightTime) {
        this.projectile = { kind: a.shot }
        a.launched = true
        this.emit('projectile', this.projectile)
      }
      if (actor.cooldown < 1e-8) {
        this.impact(a)
        if (!this.action) return
      }
    }
    if (this.busy < 1e-8) {
      this.action = this.casting = null
      actor.cooldown = actor.interval
      this.emit('status', {})
    }
  }
  beginTurn() {
    const i = takeTurn(this.order),
      unit = this.units[i]
    const slowed = !!unit.effects.slow
    const { skip, silence, damage } = begin(unit)
    if (damage) {
      this.hit(1 - i, damage, false, null, true)
      if (this.active) this.statusTurn = { i, skip, silence, slowed, wait: 0.28 }
      return
    }
    this.startAction(i, skip, silence, slowed)
  }
  startAction(i, skip, silence, slowed) {
    const unit = this.units[i]
    const move = enemyMove(
      this.units[1],
      this.pattern,
      chapterAt(this.player.stage).scene,
      this.attacks,
    )
    const skill = !i && !skip && !silence ? selectSkill(this) : null
    if (!i) {
      for (const s of skills)
        if (this.player.cooldowns[s.id]) this.player.cooldowns[s.id]--
      if (skill) {
        this.queued = null
        this.player.cooldowns[skill.id] = skill.turns
        this.casting = skill
      }
    }
    const special = !!(i && move.special && !skip && !silence)
    const shot = i && !skip ? move.shot : null
    const wind = i ? (unit.boss ? this.pattern.wind : 0.24) : 0.16
    const landing = skill
      ? (skill.impact ?? skill.duration * contact)
      : Math.max(special ? 0.92 : 0.56, wind + (shot ? flightTime : 0)) *
        (slowed ? 1.25 : i && this.enraged ? 0.9 : 1)
    const name = skip || skill?.name || (i && !silence ? move.name : 'Strike')
    // Contact, hit hold, return, guard recovery, then a quiet handoff.
    const home = landing + 0.16 + recovery[i] + 0.12
    this.action = {
      home,
      i,
      elapsed: 0,
      contact: landing,
      duration: skip
        ? 0.86
        : Math.max(skill?.duration || 0, home + 0.1) + 0.32,
      special,
      shot,
      name,
      effect: special ? move.effect : null,
      done: !!skip,
      skip,
    }
    this.busy = this.action.duration
    unit.cooldown = skip ? unit.interval : landing
    this.warning = special
    this.note((i ? unit.name : 'Hero') + ' · ' + name)
    this.emit('turn', {})
    if (skill) this.emit('cast', { skill })
    if (shot === 'orb') this.emit('projectile', { kind: 'chant' })
  }
  impact(a) {
    const { i, special, effect } = a,
      actor = this.units[i],
      target = this.units[1 - i]
    a.done = true
    this.warning = false
    this.projectile = null
    if (i) this.attacks++
    if (i && this.dodge) {
      this.dodge = false
      this.note('Dodge · ' + a.name)
      this.emit('evade', { i, special })
      return
    }
    if (i && this.random() < 0.025) {
      this.note('Miss · ' + a.name)
      this.emit('evade', { i, special })
      return
    }
    const defense = target.defense * (target.effects.break ? 0.75 : 1)
    let damage = i
      ? Math.max(
          1,
          Math.round(
            actor.attack * (special ? (actor.boss ? 1.45 : 1.15) : 1),
          ) - defense,
        )
      : actor.attack * (this.casting?.power || 1)
    if (actor.boss)
      damage = Math.min(
        Math.floor(target.hp * 0.55),
        damage * (this.enraged ? 1.12 : 1),
      )
    if (this.casting?.invulnerable) this.dodge = true
    if (effect && this.random() < 0.55) {
      const duration = ['stun', 'freeze', 'silence'].includes(effect) ? 1 : 2
      const outcome = apply(
        target,
        effect,
        duration,
        Math.max(1, Math.round(damage * 0.1)),
        this.random(),
      )
      this.note(outcome)
      if (['Immune', 'Resisted'].includes(outcome)) a.feedback = outcome
    }
    if (special && actor.boss && this.pattern.slow)
      apply(target, 'slow', 2, 0, this.random())
    if (this.casting?.id === 'spin' && this.random() < 0.25)
      this.note(apply(target, 'break', 2, 0, this.random()))
    if (this.casting?.id === 'blade') apply(actor, 'shield', 1)
    if (special && actor.name === 'Wraith')
      apply(actor, 'regen', 2, Math.ceil(actor.hp * 0.02))
    this.hit(i, damage, special, this.casting)
  }
}
