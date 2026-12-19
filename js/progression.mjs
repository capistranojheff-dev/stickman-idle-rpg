import { campaignWallet, creditGold, spendGold } from './currency.mjs'
import { lifetime, eligible, scaled } from './rebirth.mjs'
import { skillState } from './skills.mjs'
import {
  chapterAt,
  lastStage,
  hero,
  upgrades,
  stages as s,
  enemies,
  boss,
} from './data.mjs'
const campaign = () => ({
  ...skillState(),
  stage: 1,
  highest: 1,
  completed: 0,
  farming: false,
  result: null,
  level: 1,
  exp: 0,
  ...campaignWallet(),
  ranks: Object.fromEntries(Object.keys(upgrades).map((k) => [k, 0])),
})
export const fresh = () => ({ ...campaign(), lifetime: lifetime() })
export function rebirth(p) {
  if (!eligible(p)) return false
  const auto = p.auto
  p.lifetime.rebirths = String(BigInt(p.lifetime.rebirths) + 1n)
  Object.assign(p, campaign(), { auto })
  return true
}
export const required = (p) => 30 + (p.level - 1) * 15
export const cost = (p, k) => upgrades[k].cost + upgrades[k].growth * p.ranks[k]
export function stats(p, previewKey) {
  const result = { ...hero }
  for (const [k, u] of Object.entries(upgrades))
    result[k] +=
      (p.ranks[k] + Number(k === previewKey)) * u.step +
      Math.floor((p.level - 1) * u.level)
  result.attack = scaled(result.attack, p.lifetime.rebirths, 10)
  result.hp = scaled(result.hp, p.lifetime.rebirths, 10)
  return result
}
export function buy(p, k) {
  const price = cost(p, k)
  if (!spendGold(p, price)) return false
  p.ranks[k]++
  return true
}
export function opponent(stage, count = '0') {
  const i = stage - 1,
    elite = stage % s.bossEvery === 0
  const type = elite ? boss : enemies[i % enemies.length]
  return {
    ...type,
    name: elite ? chapterAt(stage).lord : type.name,
    boss: elite,
    defense: 0,
    hp: scaled(Math.round((s.hp + s.hpStep * i) * type.hp), count, 6),
    attack: scaled(
      Math.round((s.attack + s.attackStep * i) * type.attack),
      count,
      6,
    ),
  }
}
export function advance(p, won) {
  if (!won) {
    p.result = { kind: 'defeat' }
    return
  }
  const boss = p.stage % s.bossEvery === 0
  const first = boss && p.completed < p.stage / s.bossEvery
  const multiplier = boss ? 3 : 1
  const bonus = first ? p.stage * 4 : 0
  const gold = (s.gold + Math.floor(p.stage / 3)) * multiplier + bonus
  const exp = (s.exp + Math.floor(p.stage / 5)) * multiplier + bonus / 2
  creditGold(p, gold)
  p.exp += exp
  while (p.exp >= required(p)) {
    p.exp -= required(p)
    p.level++
  }
  const reward = { gold, exp, bonus }
  if (!p.farming) {
    p.lifetime.bestCleared = Math.max(p.lifetime.bestCleared, p.stage)
    const next = Math.min(lastStage, p.stage + 1)
    p.highest = Math.max(p.highest, next)
    if (boss) {
      p.completed = Math.max(p.completed, p.stage / s.bossEvery)
      p.result = { kind: 'clear', ...reward }
    } else p.stage = next
  }
  return reward
}
