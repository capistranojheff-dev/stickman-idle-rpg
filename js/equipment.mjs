import { catalog, slots, starters, capacity } from './items.mjs'
import { creditGold } from './currency.mjs'

// Equipped items keep their original bag cells. Moving gear never needs a free slot.
export function addItem(bag, type) {
  const index = bag.cells.indexOf(null)
  if (
    index < 0 ||
    !Object.hasOwn(catalog, type) ||
    bag.next >= Number.MAX_SAFE_INTEGER
  )
    return false
  bag.cells[index] = { id: bag.next++, type, worn: false }
  return true
}
export function starterBag() {
  const bag = { cells: Array(capacity).fill(null), next: 1 }
  for (const type of starters) addItem(bag, type)
  return bag
}
export function validBag(bag) {
  if (
    !Array.isArray(bag?.cells) ||
    bag.cells.length !== capacity ||
    !Number.isSafeInteger(bag.next) ||
    bag.next < 1
  )
    return false
  const ids = new Set(),
    worn = new Set()
  for (const item of bag.cells) {
    if (item === null) continue
    if (
      !item ||
      !Number.isSafeInteger(item.id) ||
      item.id < 1 ||
      item.id >= bag.next ||
      ids.has(item.id) ||
      !Object.hasOwn(catalog, item.type) ||
      typeof item.worn !== 'boolean'
    )
      return false
    ids.add(item.id)
    if (item.worn) {
      const slot = catalog[item.type].slot
      if (worn.has(slot)) return false
      worn.add(slot)
    }
  }
  return true
}
export const equipped = (bag, slot) =>
  bag.cells.find((i) => i?.worn && catalog[i.type].slot === slot)
export function bonuses(bag) {
  const result = {}
  for (const item of bag.cells) {
    if (!item?.worn) continue
    const def = catalog[item.type]
    result[slots[def.slot].key] = def.value
  }
  return result
}
export function manage(player, id, action) {
  const bag = player.bag
  const index = bag.cells.findIndex((i) => i && i.id === id)
  if (index < 0) return false
  const item = bag.cells[index],
    def = catalog[item.type]
  if (action === 'equip' && !item.worn) {
    const previous = equipped(bag, def.slot)
    if (previous) previous.worn = false
    item.worn = true
  } else if (action === 'unequip' && item.worn) item.worn = false
  else if (
    action === 'sell' &&
    !item.worn &&
    Number.isSafeInteger(player.gold + def.price)
  ) {
    creditGold(player, def.price)
    bag.cells[index] = null
  } else return false
  return true
}
