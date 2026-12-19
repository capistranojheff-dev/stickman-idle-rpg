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
    if (this.delay > 0) {
      this.delay -= dt
      if (this.delay <= 0) {
        const won = this.units[1].life === 0
        const level = this.player.level
        const reward = advance(this.player, won)
        this.reset()
        this.emit('round', { reward, levelUp: this.player.level > level })
      }
      return
    }
    for (let i = 0; i < 2; i++) {
      const a = this.units[i],
        b = this.units[1 - i]
      a.cooldown -= dt
      if (a.cooldown > 0) continue
      a.cooldown += a.interval
      const damage = Math.max(1, a.attack - b.defense)
      b.life = Math.max(0, b.life - damage)
      this.emit('strike', { i, damage })
      if (!b.life) {
        this.delay = 1.05
        this.emit('death', { i: 1 - i })
        break
      }
    }
  }
}
