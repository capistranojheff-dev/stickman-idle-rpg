// Only campaign gold is spendable. Permanent balances live outside campaign state.
export const campaignWallet = () => ({ gold: 0 })
export function creditGold(player, amount) {
  player.gold = Math.min(Number.MAX_SAFE_INTEGER, player.gold + amount)
}
export function spendGold(player, amount) {
  if (player.gold < amount) return false
  player.gold -= amount
  return true
}
