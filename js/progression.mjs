import { starterMaterials } from './materials.mjs'
import { starterBag, bonuses } from './equipment.mjs'
import { campaignWallet, creditGold, spendGold } from './currency.mjs'
import { difficulty, lifetime, eligible, scaled } from './rebirth.mjs'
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
  turnBased: true,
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
export const fresh = () => ({
  ...campaign(),
  lifetime: lifetime(),
  bag: starterBag(),
  materials: starterMaterials(),
  rewards: { cycle: '0', stages: [] },
  reduced: false,
})
export function rebirth(p) {
  if (!eligible(p)) return false
  const auto = p.auto
  p.lifetime.rebirths = String(BigInt(p.lifetime.rebirths) + 1n)
  Object.assign(p, campaign(), {
    auto,
    rewards: { cycle: p.lifetime.rebirths, stages: [] },
  })
  return true
}
export const required = (p) => 30 + (p.level - 1) * 15
export const cost = (p, k) => upgrades[k].cost + upgrades[k].growth * p.ranks[k]
export function breakdown(p, previewKey) {
  const gear = bonuses(p.bag)
  const rows = {}
  for (const [key, baseValue] of Object.entries({
    attack: hero.attack,
    defense: hero.defense,
    hp: hero.hp,
    speed: 100,
    crit: 0,
    mult: 150,
  })) {
    const u = upgrades[key]
    const base = baseValue + (u ? Math.floor((p.level - 1) * u.level) : 0)
    const upgrade = u ? (p.ranks[key] + Number(key === previewKey)) * u.step : 0
    const raw = base + upgrade
    const permanent =
      key === 'attack' || key === 'hp'
        ? scaled(raw, p.lifetime.rebirths, 10) - raw
        : 0
    const equipment = gear[key] ?? 0
    rows[key] = {
      base,
      upgrade,
      equipment,
      permanent,
      total: raw + permanent + equipment,
    }
  }
  return rows
}
export function stats(p, previewKey) {
  const rows = breakdown(p, previewKey)
  const result = {}
  for (const [k, row] of Object.entries(rows)) result[k] = row.total
  result.interval = hero.interval / (result.speed / 100)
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
    hp: scaled(
      Math.round(
        (s.hp + s.hpStep * i) *
          type.hp *
          (elite ? (chapterAt(stage).bossHealth ?? 1) : 1),
      ),
      count,
      difficulty.hp,
    ),
    attack: scaled(
      Math.round((s.attack + s.attackStep * i) * type.attack),
      count,
      difficulty.attack,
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
  const count = p.lifetime.rebirths
  const gold = scaled(
    (s.gold + Math.floor(p.stage / 3)) * multiplier + bonus,
    count,
    difficulty.gold,
  )
  const exp = scaled(
    (s.exp + Math.floor(p.stage / 5)) * multiplier + bonus / 2,
    count,
    difficulty.exp,
  )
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
      if (count !== '0' && bonus) {
        p.result.bonus = scaled(bonus, count, difficulty.gold)
        p.result.bonusExp = scaled(bonus / 2, count, difficulty.exp)
      }
    } else p.stage = next
  }
  return reward
}
