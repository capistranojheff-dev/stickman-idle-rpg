import { stages, lastStage } from './data.mjs'
export const milestone = 50
export const cleared = (p) => p.completed * stages.bossEvery
export const eligible = (p) => cleared(p) >= milestone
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
