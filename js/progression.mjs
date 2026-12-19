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
export const fresh = () => ({
  ...skillState(),
  stage: 1,
  highest: 1,
  completed: 0,
  farming: false,
  result: null,
  level: 1,
  exp: 0,
  gold: 0,
  ranks: Object.fromEntries(Object.keys(upgrades).map((k) => [k, 0])),
})
export const required = (p) => 30 + (p.level - 1) * 15
export const cost = (p, k) => upgrades[k].cost + upgrades[k].growth * p.ranks[k]
export function stats(p) {
  const result = { ...hero }
  for (const [k, u] of Object.entries(upgrades))
    result[k] += p.ranks[k] * u.step + Math.floor((p.level - 1) * u.level)
  return result
}
export function buy(p, k) {
  const price = cost(p, k)
  if (p.gold < price) return false
  p.gold -= price
  p.ranks[k]++
  return true
}
export function opponent(stage) {
  const i = stage - 1,
    elite = stage % s.bossEvery === 0
  const type = elite ? boss : enemies[i % enemies.length]
  return {
    ...type,
    name: elite ? chapterAt(stage).lord : type.name,
    boss: elite,
    defense: 0,
    hp: Math.round((s.hp + s.hpStep * i) * type.hp),
    attack: Math.round((s.attack + s.attackStep * i) * type.attack),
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
  p.gold += gold
  p.exp += exp
  while (p.exp >= required(p)) {
    p.exp -= required(p)
    p.level++
  }
  const reward = { gold, exp, bonus }
  if (!p.farming) {
    const next = Math.min(lastStage, p.stage + 1)
    p.highest = Math.max(p.highest, next)
    if (boss) {
      p.completed = Math.max(p.completed, p.stage / s.bossEvery)
      p.result = { kind: 'clear', ...reward }
    } else p.stage = next
  }
  return reward
}
