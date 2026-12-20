import { definition, roll } from './loot.mjs'
import { addItem } from './equipment.mjs'

export function awardChest(p, random = Math.random) {
  if (p.chest) return false
  const type = roll(p.stage, random)
  if (!validChest({ type, opened: false })) return false
  p.chest = { type, opened: false }
  return true
}
export function validChest(chest) {
  return Boolean(
    chest && typeof chest.opened === 'boolean' && definition(chest.type)?.stage,
  )
}
// Commit the item and removal of its chest in one save, never in two writes.
export function openChest(p, commit) {
  if (!p.chest || p.chest.opened) return false
  p.chest.opened = true
  if (commit()) return true
  p.chest.opened = false
  return false
}
export function claimChest(p, commit) {
  if (!p.chest?.opened) return false
  const { bag, chest } = p
  const next = { ...bag, cells: bag.cells.slice() }
  if (!addItem(next, chest.type)) return false
  p.bag = next
  delete p.chest
  if (commit()) return true
  Object.assign(p, { bag, chest })
  return false
}
