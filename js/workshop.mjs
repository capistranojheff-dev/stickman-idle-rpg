import { gearStats } from './blacksmith.mjs'

export const recipes = { stone: 10, charm: 25, scroll: 50 }
const yields = {
  Common: 5,
  Normal: 5,
  Uncommon: 8,
  Rare: 12,
  Epic: 20,
  Legendary: 40,
  Mythic: 80,
  Mythical: 80,
}
export const available = (item) => !!item && !item.locked && !item.worn
export const valuable = (item) =>
  !!item.enhancement ||
  ['Legendary', 'Mythic', 'Mythical'].includes(gearStats(item).rarity)
export function autoPick(item, group) {
  if (!available(item) || valuable(item)) return false
  const rarity = gearStats(item).rarity
  return group === 'Normal'
    ? ['Normal', 'Common'].includes(rarity)
    : group === 'Epic' && rarity === 'Epic'
}
export function dustValue(item) {
  return Math.ceil(
    (yields[gearStats(item).rarity] * (10 + (item.enhancement ?? 0))) / 10,
  )
}
// Keep the exact item references in an offer. Any change invalidates the review.
export function review(p, items, mode) {
  if (
    !['sell', 'dismantle'].includes(mode) ||
    !items.length ||
    new Set(items).size !== items.length
  )
    return null
  if (!items.every((i) => available(i) && p.bag.cells.includes(i))) return null
  const total = items.reduce(
    (sum, i) => sum + (mode === 'sell' ? gearStats(i).price : dustValue(i)),
    0,
  )
  return { items: [...items], mode, total, valuable: items.filter(valuable) }
}
function commit(p, changes, persist) {
  const before = { bag: p.bag, materials: p.materials, gold: p.gold }
  Object.assign(p, changes)
  let saved = false
  try {
    saved = persist()
    return saved
  } finally {
    if (!saved) Object.assign(p, before)
  }
}
export function exchange(p, offer, persist, confirmed = false) {
  const checked = review(p, offer.items, offer.mode)
  if (
    !checked ||
    checked.total !== offer.total ||
    (checked.valuable.length && !confirmed)
  )
    return false
  const cells = p.bag.cells.map((i) => (checked.items.includes(i) ? null : i))
  const changes = { bag: { ...p.bag, cells } }
  if (offer.mode === 'sell') {
    changes.gold = p.gold + checked.total
    if (!Number.isSafeInteger(changes.gold)) return false
  } else {
    const dust = p.materials.dust + checked.total
    if (!Number.isSafeInteger(dust)) return false
    changes.materials = { ...p.materials, dust }
  }
  return commit(p, changes, persist)
}
export function craftOffer(m, key, count) {
  if (!Object.hasOwn(recipes, key) || !Number.isSafeInteger(count) || count < 1)
    return null
  const cost = recipes[key] * count
  if (cost > m.dust || !Number.isSafeInteger(m[key] + count)) return null
  return { balance: m, key, count, cost }
}
export function craft(p, offer, persist) {
  if (!offer || offer.balance !== p.materials) return false
  const { key, count } = offer
  const checked = craftOffer(p.materials, key, count)
  if (!checked || checked.cost !== offer.cost) return false
  const materials = {
    ...p.materials,
    dust: p.materials.dust - checked.cost,
    [key]: p.materials[key] + count,
  }
  return commit(p, { materials }, persist)
}
