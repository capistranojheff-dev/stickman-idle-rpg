import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../js/combat.mjs'
import { addItem, manage, validBag, equipped } from '../js/equipment.mjs'
import { catalog, capacity } from '../js/items.mjs'
import { fresh, breakdown, stats } from '../js/progression.mjs'
import { save, load } from '../js/save.mjs'

function equip(p, ...types) {
  for (const type of types)
    assert.ok(manage(p, p.bag.cells.find((i) => i?.type === type).id, 'equip'))
}
function storage(value) {
  let raw = JSON.stringify(value)
  globalThis.localStorage = { getItem: () => raw, setItem: (k, v) => (raw = v) }
}
test('new saves exclude Legendary and Mythical starter items', () => {
  const p = fresh()
  assert.equal(p.bag.cells.length, 40)
  const defs = p.bag.cells.filter(Boolean).map((i) => catalog[i.type])
  assert.deepEqual(
    new Set(defs.map((d) => d.slot)),
    new Set(['Weapon', 'Helmet', 'Armor', 'Boots', 'Ring']),
  )
  assert.deepEqual(
    new Set(defs.map((d) => d.rarity)),
    new Set(['Common', 'Uncommon', 'Rare', 'Epic']),
  )
  assert.equal(stats(p).attack, 12)
  assert.equal(stats(p).crit, 0)
})
test('each slot contributes once, separate from upgrades and permanent bonuses', () => {
  const p = fresh()
  p.level = 2
  p.ranks.attack = 2
  p.lifetime.rebirths = '2'
  assert.ok(addItem(p.bag, 'solar'))
  assert.ok(addItem(p.bag, 'moon'))
  equip(p, 'iron', 'oak', 'vest', 'wind', 'dusk', 'solar')
  assert.deepEqual(breakdown(p).attack, {
    base: 14,
    upgrade: 6,
    permanent: 4,
    equipment: 2,
    total: 26,
  })
  const s = stats(p)
  assert.equal(s.defense, 2)
  assert.equal(s.hp, 176)
  assert.equal(s.speed, 112)
  assert.equal(s.crit, 10)
  assert.equal(s.mult, 185)
  assert.equal(manage(p, 1, 'equip'), false)
  equip(p, 'moon')
  assert.equal(stats(p).attack, 29)
  assert.ok(!p.bag.cells[0].worn)
  assert.ok(manage(p, equipped(p.bag, 'Weapon').id, 'unequip'))
  assert.equal(stats(p).attack, 24)
})
test('speed improves initiative without shortening an active animation', () => {
  const p = fresh(),
    b = new Battle(p)
  b.tick(b.arrival)
  b.order.next = 0
  b.tick(0.2)
  equip(p, 'wind')
  b.refreshGear()
  const hero = b.units[0]
  assert.ok(Math.abs(hero.cooldown - 0.36) < 1e-9)
  b.tick(0.35)
  assert.equal(b.units[1].life, 62)
  b.tick(0.02)
  assert.equal(b.units[1].life, 50)
  assert.equal(hero.interval, 0.88 / 1.12)
})
test('one critical roll per hero hit including skills, no enemy criticals', () => {
  for (const roll of [0.099, 0.1]) {
    const p = fresh(),
      events = []
    p.level = 2
    assert.ok(addItem(p.bag, 'solar'))
    equip(p, 'dusk', 'solar')
    let rolls = 0
    const b = new Battle(
      p,
      (type, data) => {
        if (type === 'strike') events.push(data)
      },
      () => {
        rolls++
        return roll
      },
    )
    b.tick(b.arrival)
    b.units[1].life = 500
    b.cast('spin')
    for (let i = 0; events.length < 3 && i < 60; i++) b.tick(0.1)
    assert.deepEqual(
      events.map((e) => e.damage),
      roll < 0.1 ? [52, 5, 26] : [28, 5, 14],
    )
    assert.equal(rolls, 6) // initiative, break and resistance, two critical checks and enemy accuracy
  }
})
test('armor swaps cannot heal, revive, reset combat or duplicate stats', () => {
  const p = fresh(),
    b = new Battle(p),
    hero = b.units[0]
  hero.life = 103
  for (let i = 0; i < 10; i++) {
    equip(p, 'vest')
    b.refreshGear()
    assert.equal(hero.hp, 138)
    manage(p, 3, 'unequip')
    b.refreshGear()
    assert.equal(hero.life, 103)
  }
  hero.life = 0
  equip(p, 'vest')
  b.refreshGear()
  assert.equal(hero.life, 0)
})
test('full bag blocks insertion but swapping and unequipping keep every instance', () => {
  const p = fresh()
  assert.ok(addItem(p.bag, 'moon'))
  while (p.bag.cells.includes(null)) assert.ok(addItem(p.bag, 'iron'))
  const snapshot = structuredClone(p.bag)
  assert.equal(addItem(p.bag, 'vest'), false)
  assert.deepEqual(p.bag, snapshot)
  equip(p, 'iron', 'moon')
  assert.equal(manage(p, 7, 'sell'), false)
  assert.ok(manage(p, 7, 'unequip'))
  assert.deepEqual(p.bag, snapshot)
  assert.equal(new Set(p.bag.cells.map((i) => i.id)).size, capacity)
  assert.ok(manage(p, 7, 'sell'))
  assert.equal(manage(p, 7, 'sell'), false)
  assert.equal(p.gold, catalog.moon.price)
  assert.ok(addItem(p.bag, 'moon'))
  assert.notEqual(p.bag.cells[6].id, 7)
  assert.ok(validBag(p.bag))
})
test('v4 migration grants one set, preserves prior Rebirth count, equipped items and empty slots across resets', () => {
  const { bag, ...legacy } = fresh()
  Object.assign(legacy, {
    level: 13,
    stage: 50,
    highest: 50,
    completed: 5,
    gold: 298,
    farming: true,
  })
  legacy.lifetime.rebirths = '4'
  legacy.lifetime.bestCleared = 50
  storage({ version: 4, time: 1, player: legacy })
  const { player: p } = load(1)
  assert.deepEqual(p, {
    ...legacy,
    stage: 49,
    rewards: { cycle: '4', stages: [10, 20, 30, 40, 50] },
    bag,
  })
  assert.ok(addItem(p.bag, 'moon'))
  equip(p, 'moon', 'vest')
  assert.ok(manage(p, 1, 'sell'))
  const saved = structuredClone(p.bag)
  assert.ok(save(p, 1))
  const b = new Battle(load(1).player)
  assert.ok(b.choose('rebirth'))
  assert.equal(b.player.lifetime.rebirths, '5')
  assert.equal(b.units[0].attack, 23)
  assert.equal(b.units[0].hp, 198)
  assert.deepEqual(b.player.bag, saved)
  assert.ok(save(b.player, 1))
  assert.deepEqual(load(1).player.bag, saved)
})
test('sold starter set stays empty, duplicate IDs or slots are rejected without rewriting storage', () => {
  const p = fresh()
  for (const item of p.bag.cells.filter(Boolean))
    assert.ok(manage(p, item.id, 'sell'))
  storage({ version: 5, time: 1, player: p })
  assert.deepEqual(load(1).player.bag, p.bag)
  for (const bad of ['id', 'slot']) {
    const q = fresh()
    assert.ok(addItem(q.bag, 'moon'))
    if (bad === 'id') q.bag.cells[2].id = 1
    else q.bag.cells[0].worn = q.bag.cells[6].worn = true
    storage({ version: 5, time: 1, player: q })
    const before = localStorage.getItem()
    assert.ok(load(1).readOnly)
    assert.equal(localStorage.getItem(), before)
  }
})
test('version 0.5 starter gear including old equipped and locked rewards survives reload and Rebirth', () => {
  const p = { ...fresh(), stage: 50, highest: 50, completed: 5 }
  p.bag.cells.fill(null)
  p.bag.next = 1
  for (const type of [
    'iron',
    'oak',
    'vest',
    'wind',
    'dusk',
    'solar',
    'moon',
    'frost',
  ])
    assert.ok(addItem(p.bag, type))
  equip(p, 'solar', 'moon')
  manage(p, 7, 'lock')
  storage({ version: 7, time: 1, player: p })
  const b = new Battle(load(1).player)
  assert.deepEqual(b.player.bag, p.bag)
  assert.ok(b.choose('rebirth'))
  assert.ok(save(b.player, 1))
  assert.deepEqual(load(1).player.bag, p.bag)
})
