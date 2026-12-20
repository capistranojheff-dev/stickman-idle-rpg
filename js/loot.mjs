import { slots, catalog } from './items.mjs'
import { stages, lastStage } from './data.mjs'

// Integer weights out of 1,000. Item IDs record the original stage and tier.
export const tiers = [
  { name: 'Normal', weight: 750, color: '#c3d4ea', prefix: 'Ironwood' },
  { name: 'Epic', weight: 200, color: '#cf8aff', prefix: 'Runebound' },
  { name: 'Legendary', weight: 45, color: '#ffcd57', prefix: 'Dragonheart' },
  { name: 'Mythic', weight: 5, color: '#ff557e', prefix: 'Bloodmoon' },
]
export const rates = tiers
  .map((t) => t.name + ' ' + t.weight / 10 + '%')
  .join(' · ')
const gear = {
  Weapon: ['Blade', 2, 1, 2, 32],
  Helmet: ['Helm', 1, 1, 1, 24],
  Armor: ['Mail', 14, 6, 10, 250],
  Boots: ['Treads', 5, 2, 3, 45],
  Ring: ['Signet', 3, 1, 3, 32],
  Necklace: ['Pendant', 12, 4, 8, 95],
}
export function roll(stage, random = Math.random) {
  let ticket = Math.floor(random() * 1000)
  const tier = tiers.find((t) => (ticket -= t.weight) < 0)
  const pool = Object.keys(gear)
  const slot = pool[Math.floor(random() * pool.length)]
  return [stage, tier.name, slot].join(':')
}
export function definition(type) {
  if (typeof type !== 'string') return
  if (Object.hasOwn(catalog, type)) return catalog[type]
  const [n, rarity, slot, ...rest] = type.split(':')
  const stage = Number(n),
    rank = tiers.findIndex((t) => t.name === rarity)
  if (
    rest.length ||
    n !== String(stage) ||
    !Number.isInteger(stage) ||
    stage < 1 ||
    stage > lastStage ||
    stage % stages.bossEvery ||
    rank < 0 ||
    !Object.hasOwn(gear, slot) ||
    !Object.hasOwn(slots, slot)
  )
    return
  const [title, base, step, extra, cap] = gear[slot]
  const chapter = stage / stages.bossEvery
  const value = Math.min(cap, base + (chapter - 1) * step + rank * extra)
  return {
    stage,
    slot,
    rarity,
    name: tiers[rank].prefix + ' ' + title,
    value,
    price: chapter * 3 + [3, 10, 25, 60][rank],
  }
}
