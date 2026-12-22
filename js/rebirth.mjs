import { stages, lastStage } from './data.mjs'
export const milestone = 50
export const cleared = (p) => p.completed * stages.bossEvery
// Only this run can qualify. A lifetime record survives Rebirth and cannot
// establish that the player has earned another one.
export function completedChapters(p) {
  const won = p.result?.kind === 'clear' || p.farming
  const previousClear =
    p.lifetime?.rebirths === '0' &&
    p.lifetime.bestCleared >= milestone &&
    p.highest >= milestone
  const proven = Math.max(won ? p.stage : 0, previousClear ? milestone : 0)
  return Math.max(p.completed ?? 0, Math.floor(proven / stages.bossEvery))
}
export const eligible = (p) =>
  completedChapters(p) * stages.bossEvery >= milestone
export function lifetime(completed = 0) {
  return {
    rebirths: '0',
    bestCleared: completed * stages.bossEvery,
    purchased: 0,
  }
}
// Keep the exact counter as decimal digits. For extreme counts use the same
// power-of-ten combat unit on both sides to keep arithmetic finite.
export function scaled(base, count, percent) {
  const shift = Math.max(0, count.length - 9)
  const factor = 100n + BigInt(count) * BigInt(percent)
  const divisor = 100n * 10n ** BigInt(shift)
  return Number((BigInt(base) * factor + divisor / 2n) / divisor)
}
export function unlockExpansion(p, limit = lastStage) {
  if (cleared(p) >= p.highest && p.highest < limit)
    p.highest = Math.min(limit, cleared(p) + 1)
}

export const difficulty = { hp: 25, attack: 15, gold: 15, exp: 10 }
export function difficultyPreview(rebirths) {
  const count = BigInt(rebirths)
  const change = (n) => `+${count * BigInt(n)}% → +${(count + 1n) * BigInt(n)}%`
  return [
    `Cycle ${count} → ${count + 1n}`,
    'Hero ATK & Max HP ' + change(10),
    'Enemy HP ' + change(difficulty.hp),
    'Enemy ATK ' + change(difficulty.attack),
    'Gold ' + change(difficulty.gold),
    'EXP ' + change(difficulty.exp),
  ].join('\n')
}
