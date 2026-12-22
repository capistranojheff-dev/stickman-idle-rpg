import { starterMaterials, validMaterials } from './materials.mjs'
import { redirectFarm } from './bosses.mjs'
import { restoreRewards, validChest } from './chest.mjs'
import { starterBag, validBag } from './equipment.mjs'
import { completedChapters, lifetime, unlockExpansion } from './rebirth.mjs'
import { creditGold } from './currency.mjs'
import { skills, skillState } from './skills.mjs'
import { fresh } from './progression.mjs'
import { offline, stages, lastStage, chapters } from './data.mjs'
const legacyKey = 'stickman-idle-rpg:player',
  version = 9
const migrations = {
  8(data) {
    const p = data.player
    if (!p.materials) throw Error()
    return {
      ...data,
      version: 9,
      player: { ...p, materials: { dust: 0, ...p.materials } },
    }
  },
  7(data) {
    return {
      ...data,
      version: 8,
      player: {
        ...data.player,
        materials: data.player.materials ?? starterMaterials(),
      },
    }
  },
  6(data) {
    return { ...data, version: 7 }
  },
  5(data) {
    return { ...data, version: 6 }
  },
  4(data) {
    return {
      ...data,
      version: 5,
      player: { ...data.player, bag: data.player.bag ?? starterBag() },
    }
  },
  3(data) {
    const p = data.player
    return {
      ...data,
      version: 4,
      player: {
        ...p,
        lifetime: p.lifetime ?? {
          ...lifetime(),
          bestCleared: Math.max(
            p.highest - 1,
            completedChapters(p) * stages.bossEvery,
          ),
        },
      },
    }
  },
  2(data) {
    return { ...data, version: 3, player: { ...data.player, ...skillState() } }
  },
  1(data) {
    const p = data.player
    const stage = Math.min(p.stage, lastStage)
    return {
      ...data,
      version: 2,
      player: {
        result: null,
        ...p,
        stage,
        highest: stage,
        completed: Math.min(
          chapters.length,
          Math.floor((p.stage - 1) / stages.bossEvery),
        ),
        farming: p.stage > lastStage,
        legacyStage: p.stage,
      },
    }
  },
}
export function save(player, time = Date.now(), session) {
  try {
    const key = slotKey(session?.slot)
    // A stale tab must not overwrite a newer enhancement on pagehide.
    if (session && localStorage.getItem(key) !== session.snapshot) return false
    const snapshot = JSON.stringify({
      version,
      time,
      player,
      encounter: session?.battle?.snapshot(),
    })
    localStorage.setItem(key, snapshot)
    if (session) session.snapshot = snapshot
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
export function load(now = Date.now(), session) {
  let data
  try {
    const snapshot = localStorage.getItem(slotKey(session?.slot))
    if (session) session.snapshot = snapshot
    data = JSON.parse(snapshot)
    if (!data) return { player: fresh(), gold: 0 }
    while (data.version < version && migrations[data.version])
      data = migrations[data.version](data)
    if (data.version !== version) throw Error()
    const { player: p, time } = data
    const values = [
      time,
      p.lifetime.bestCleared,
      p.stage,
      p.level,
      p.highest,
      p.completed ?? 0,
      p.exp,
      p.gold,
      ...Object.keys(fresh().ranks).map((k) => p.ranks[k]),
    ]
    if (
      (p.chest !== undefined && !validChest(p.chest)) ||
      !validBag(p.bag) ||
      !validMaterials(p.materials) ||
      !values.every((n) => Number.isSafeInteger(n) && n >= 0) ||
      typeof p.lifetime.rebirths !== 'string' ||
      !/^(0|[1-9][0-9]*)$/.test(p.lifetime.rebirths) ||
      !p.stage ||
      p.stage > p.highest ||
      p.highest > lastStage ||
      p.completed > chapters.length ||
      typeof p.auto !== 'boolean' ||
      skills.some(
        ({ id, cooldown }) =>
          !Number.isFinite(p.cooldowns[id]) ||
          p.cooldowns[id] < 0 ||
          p.cooldowns[id] > cooldown,
      ) ||
      typeof p.farming !== 'boolean' ||
      (p.result !== null && !['defeat', 'clear'].includes(p.result.kind)) ||
      (p.result?.kind === 'clear' &&
        ![p.result.gold, p.result.exp, p.result.bonus].every(
          Number.isSafeInteger,
        )) ||
      !p.level
    )
      throw Error()
    const gold = earnings(time, now)
    if (p.completed !== completedChapters(p)) {
      p.completed = completedChapters(p)
      p.lifetime.bestCleared = Math.max(
        p.lifetime.bestCleared,
        p.completed * stages.bossEvery,
      )
    }
    if (p.completed * stages.bossEvery > p.highest) throw Error()
    restoreRewards(p)
    p.reduced = p.reduced === true
    redirectFarm(p)
    unlockExpansion(p)
    creditGold(p, gold)
    return { player: p, gold, encounter: data.encounter }
  } catch {
    return { player: fresh(), gold: 0, readOnly: true }
  }
}

function slotKey(id = 1) {
  if (![1, 2, 3].includes(id)) throw Error('Invalid character slot')
  return id === 1 ? legacyKey : legacyKey + ':' + id
}
export function slots() {
  return [1, 2, 3].map((slot) => {
    try {
      const raw = localStorage.getItem(slotKey(slot))
      if (raw === null) return { slot, empty: true }
      const { time } = JSON.parse(raw)
      const data = load(time, { slot })
      if (data.readOnly) throw Error()
      const { name = 'Hero', level, stage, lifetime } = data.player
      return { slot, name, level, stage, rebirths: lifetime.rebirths, time }
    } catch {
      return { slot, unavailable: true }
    }
  })
}
export function create(slot, name) {
  const player = fresh()
  player.name = name.trim().slice(0, 16)
  if (!player.name) return false
  player.tutorial = true
  return save(player, Date.now(), { slot, snapshot: null })
}
