import { awardMaterials } from './materials.mjs'
import { isBoss } from './bosses.mjs'
import { stages } from './data.mjs'
import { definition, roll } from './loot.mjs'
import { addItem } from './equipment.mjs'

// Only the current campaign can provide proof. Gear survives multiple cycles.
export function restoreRewards(p) {
  const cycle = p.lifetime.rebirths
  if (p.rewards?.cycle !== cycle) p.rewards = { cycle, stages: [] }
  const used = new Set(Array.isArray(p.rewards.stages) ? p.rewards.stages : [])
  const cleared = Math.max(
    p.completed,
    Math.floor((p.highest - 1) / stages.bossEvery),
  )
  for (let i = 1; i <= cleared; i++) used.add(i * stages.bossEvery)
  if (p.chest) used.add(definition(p.chest.type).stage)
  p.rewards.stages = [...used]
}
export function awardChest(p, random = Math.random) {
  if (p.chest || p.farming || !isBoss(p.stage)) return false
  restoreRewards(p)
  if (p.rewards.stages.includes(p.stage)) return false
  const type = roll(p.stage, random)
  if (!validChest({ type, opened: false })) return false
  p.rewards.stages.push(p.stage)
  awardMaterials(p)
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
