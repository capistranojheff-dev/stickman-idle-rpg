import { lastStage } from './data.mjs'
import { stats, opponent, advance, buy } from './progression.mjs'
const fighter = (attributes) => ({
  ...attributes,
  life: attributes.hp,
  cooldown: attributes.interval,
})
export class Battle {
  constructor(player, emit = () => {}) {
    this.player = player
    this.emit = emit
    this.reset()
  }
  reset() {
    this.units = [
      fighter(stats(this.player)),
      fighter(opponent(this.player.stage)),
    ]
    this.delay = 0
    this.warning = false
    this.attacks = 0
    const result = this.player.result
    this.intro = this.units[1].boss && !result ? 1.3 : 0
    if (result) this.units[result.kind === 'clear' ? 1 : 0].life = 0
  }
  choose(action) {
    const p = this.player
    switch (action) {
      case 'retry':
        if (p.result?.kind !== 'defeat') return false
        break
      case 'farm':
        if (!p.result) return false
        if (p.result.kind === 'defeat') {
          if (p.stage === 1) return false
          p.stage--
        }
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
  upgrade(key) {
    if (!buy(this.player, key)) return false
    const unit = this.units[0],
      next = stats(this.player)
    if (unit.life) unit.life += next.hp - unit.hp
    Object.assign(unit, next)
    return true
  }
  tick(dt) {
    if (this.player.result) return
    if (this.intro > 0) {
      this.intro = Math.max(0, this.intro - dt)
      if (!this.intro) this.emit('status', {})
      return
    }
    if (this.delay > 0) {
      this.delay -= dt
      if (this.delay <= 0) {
        const won = this.units[1].life === 0
        const level = this.player.level
        const reward = advance(this.player, won)
        if (!this.player.result) this.reset()
        this.emit('round', { reward, levelUp: this.player.level > level })
      }
      return
    }
    for (let i = 0; i < 2; i++) {
      const a = this.units[i],
        b = this.units[1 - i]
      a.cooldown -= dt
      const special = a.boss && this.attacks % 3 === 2
      if (special && a.cooldown <= 0.95 && !this.warning) {
        this.warning = true
        this.emit('status', {})
      }
      if (a.cooldown > 0) continue
      a.cooldown += a.interval
      if (a.boss) {
        this.attacks++
        this.warning = false
      }
      const damage = Math.max(
        1,
        Math.round(a.attack * (special ? 1.45 : 1)) - b.defense,
      )
      b.life = Math.max(0, b.life - damage)
      if (!b.life) this.warning = false
      this.emit('strike', { i, damage, special })
      if (!b.life) {
        this.delay = 1.05
        this.emit('death', { i: 1 - i })
        break
      }
    }
  }
}
