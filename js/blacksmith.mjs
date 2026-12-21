import { definition } from './loot.mjs'
import { spendGold } from './currency.mjs'

// Target level indexes the original success, failure and destruction weights.
const rates = [
  null,
  [100, 0, 0],
  [100, 0, 0],
  [100, 0, 0],
  [90, 10, 0],
  [80, 20, 0],
  [70, 30, 0],
  [60, 35, 5],
  [45, 45, 10],
  [30, 55, 15],
  [20, 60, 20],
]
export const maxLevel = rates.length - 1
export function gearStats(item, level = item.enhancement ?? 0) {
  const base = definition(item.type)
  if (!level) return base
  return {
    ...base,
    name: base.name + ' +' + level,
    value: (base.value * (10 + level)) / 10,
  }
}
export function quote(item, { scroll = false, charm = false } = {}) {
  const target = (item.enhancement ?? 0) + 1
  if (!rates[target]) return null
  const [base, failed, risk] = rates[target]
  const boost = charm ? Math.min(10, 100 - base) : 0
  const destroyed = scroll ? 0 : Math.max(0, risk - Math.max(0, boost - failed))
  const success = base + boost
  return {
    target,
    cost: 10 * target ** 2,
    success,
    failed: 100 - success - destroyed,
    destroyed,
    stone: Math.max(0, target - 6),
    scroll: Number(scroll && risk > 0),
    charm: Number(boost > 0),
  }
}
export function affordable(player, offer) {
  return (
    !!offer &&
    player.gold >= offer.cost &&
    ['stone', 'scroll', 'charm'].every((k) => player.materials[k] >= offer[k])
  )
}
// Replace the offered instance even on failure. A replay cannot spend it twice.
export function enhance(
  player,
  item,
  persist,
  random = Math.random,
  options = {},
) {
  const { bag, gold, materials } = player
  const index = bag.cells.indexOf(item)
  if (!item || index < 0) return null
  const q = quote(item, options)
  if (!affordable(player, q) || (q.destroyed && options.confirmed !== true))
    return null
  const roll = random()
  const success = roll < q.success / 100
  const destroyed = roll >= (100 - q.destroyed) / 100
  const result = destroyed
    ? { destroyed: true, id: item.id }
    : {
        ...item,
        enhancement: success ? q.target : q.target - 1,
        lastSuccess: success,
      }
  spendGold(player, q.cost)
  player.materials = {
    ...materials,
    stone: materials.stone - q.stone,
    scroll: materials.scroll - q.scroll,
    charm: materials.charm - q.charm,
  }
  bag.cells[index] = destroyed ? null : result
  let saved = false
  try {
    saved = persist()
  } finally {
    if (!saved) {
      Object.assign(player, { gold, materials })
      bag.cells[index] = item
    }
  }
  return saved ? result : null
}
