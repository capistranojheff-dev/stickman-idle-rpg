import { fresh } from './progression.mjs'
import { offline } from './data.mjs'
const key = 'stickman-idle-rpg:player',
  version = 1
const migrations = {}
export function save(player, time = Date.now()) {
  try {
    localStorage.setItem(key, JSON.stringify({ version, time, player }))
    return true
  } catch {
    return false
  }
}
export function earnings(time, now) {
  const minutes = Math.min(
    offline.hours * 60,
    Math.max(0, Math.floor((now - time) / 60000)),
  )
  return minutes * offline.goldPerMinute
}
export function load(now = Date.now()) {
  let data
  try {
    data = JSON.parse(localStorage.getItem(key))
    if (!data) return { player: fresh(), gold: 0 }
    while (data.version < version && migrations[data.version])
      data = migrations[data.version](data)
    if (data.version !== version) throw Error()
    const { player: p, time } = data
    const values = [
      time,
      p.stage,
      p.level,
      p.exp,
      p.gold,
      ...Object.keys(fresh().ranks).map((k) => p.ranks[k]),
    ]
    if (
      !values.every((n) => Number.isSafeInteger(n) && n >= 0) ||
      !p.stage ||
      !p.level
    )
      throw Error()
    const gold = earnings(time, now)
    p.gold += gold
    return { player: p, gold }
  } catch {
    return { player: fresh(), gold: 0, readOnly: true }
  }
}
