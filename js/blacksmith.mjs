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
export function quote(item) {
  const target = (item.enhancement ?? 0) + 1
  if (!rates[target]) return null
  const [success, failed, destruction] = rates[target]
  // Reserve the destruction weight until protection is available.
  return {
    target,
    cost: 10 * target ** 2,
    success,
    failed: failed + destruction,
    destroyed: 0,
  }
}

// The dialog holds the exact item instance. Replace it on either outcome so
// a second event for the same offer cannot charge the player again.
export function enhance(player, item, persist, random = Math.random) {
  const bag = player.bag
  const index = bag.cells.indexOf(item)
  if (!item || index < 0) return null
  const offer = quote(item)
  if (!offer || player.gold < offer.cost) return null
  const success = random() < offer.success / 100
  const result = {
    ...item,
    enhancement: success ? offer.target : offer.target - 1,
    lastSuccess: success,
  }
  const gold = player.gold
  spendGold(player, offer.cost)
  bag.cells[index] = result
  let saved = false
  try {
    saved = persist()
  } finally {
    if (!saved) {
      player.gold = gold
      bag.cells[index] = item
    }
  }
  return saved ? result : null
}
