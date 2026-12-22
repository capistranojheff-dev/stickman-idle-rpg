import test from 'node:test'
import assert from 'node:assert/strict'
import { definition, roll, tiers } from '../js/loot.mjs'
import { slots } from '../js/items.mjs'
import { fresh, stats } from '../js/progression.mjs'
import { addItem, manage, validBag } from '../js/equipment.mjs'
import { awardChest, openChest, claimChest } from '../js/chest.mjs'
import { save, load } from '../js/save.mjs'
import { rebirth } from '../js/progression.mjs'
import { Battle } from '../js/combat.mjs'
import { icon } from '../js/art.mjs'
test('all 1000 rarity tickets have exactly the advertised distribution', () => {
  const counts = {}
  for (let n = 0; n < 1000; n++) {
    const { rarity } = definition(roll(10, () => (n + 0.5) / 1000))
    counts[rarity] = (counts[rarity] ?? 0) + 1
  }
  assert.deepEqual(counts, { Normal: 750, Epic: 200, Legendary: 45, Mythic: 5 })
})
test('each slot scales with boss stage and tier', () => {
  for (const slot of Object.keys(slots)) {
    let previous = 0
    for (const { name } of tiers) {
      const item = definition('50:' + name + ':' + slot)
      assert.ok(item.value > previous)
      assert.ok(item.value > definition('10:' + name + ':' + slot).value)
      previous = item.value
    }
  }
  for (const type of [
    '9:Normal:Weapon',
    '50:Rare:Weapon',
    '10:Epic:foo',
    '50:Epic:Weapon:extra',
  ])
    assert.equal(definition(type), undefined)
})

test('scaled items equip once, locked or worn loot cannot be sold', () => {
  const p = fresh(),
    type = '30:Legendary:Armor',
    id = p.bag.next
  assert.ok(addItem(p.bag, type))
  assert.ok(manage(p, id, 'lock'))
  assert.ok(manage(p, id, 'equip'))
  assert.ok(validBag(p.bag))
  assert.equal(stats(p).hp, 120 + definition(type).value)
  assert.ok(!manage(p, id, 'sell'))
  assert.ok(manage(p, id, 'unequip'))
  assert.ok(!manage(p, id, 'sell'))
  assert.ok(manage(p, id, 'lock'))
  assert.ok(manage(p, id, 'sell'))
  assert.ok(!manage(p, id, 'sell'))
})

const ok = () => true
test('sealed and revealed rewards survive refresh, failed writes, full bag and Rebirth', () => {
  let raw
  globalThis.localStorage = {
    getItem: () => raw,
    setItem: (key, value) => (raw = value),
  }
  let p = { ...fresh(), stage: 50, highest: 50, completed: 4 }
  const commit = () => save(p, 0)
  assert.ok(awardChest(p, () => 0.999))
  p.completed = 5
  const type = p.chest.type
  assert.ok(commit())
  p = load(0).player
  assert.ok(!p.chest.opened)
  assert.ok(!awardChest(p, () => 0))
  assert.ok(!claimChest(p, ok))
  assert.ok(!openChest(p, () => false))
  assert.ok(openChest(p, commit))
  p = load(0).player
  assert.equal(p.chest.type, type)
  assert.ok(!openChest(p, commit))
  assert.ok(rebirth(p))
  assert.ok(commit())
  p = load(0).player
  assert.equal(p.chest.type, type)
  const before = structuredClone(p)
  assert.ok(!claimChest(p, () => false))
  assert.deepEqual(p, before)
  while (p.bag.cells.includes(null)) addItem(p.bag, 'iron')
  assert.ok(!claimChest(p, commit))
  assert.equal(p.chest.type, type)
  manage(p, 1, 'sell')
  assert.ok(claimChest(p, commit))
  p = load(0).player
  assert.ok(!claimChest(p, commit))
  assert.equal(p.bag.cells.filter((i) => i?.type === type).length, 1)
})
test('boss death blocks all attacks and movement until claim, replays cannot earn more gear', () => {
  const p = { ...fresh(), stage: 10, highest: 10, level: 6 }
  const b = new Battle(p)
  for (let i = 0; i < 3; i++) {
    b.tick(2.5)
    b.order.next = 0
    b.units[1].life = 1
    b.tick(1)
    if (i) {
      b.tick(b.delay)
      assert.ok(!p.chest)
      assert.equal(p.result.bonus, 0)
      p.result = null
      b.reset()
      continue
    }
    assert.ok(p.chest)
    const frozen = structuredClone(p)
    b.tick(60)
    assert.deepEqual(p, frozen)
    assert.ok(!b.choose('return') && !b.choose('next') && !b.cast('spin'))
    assert.equal(p.gold, 40 + (i + 1) * 39)
    openChest(p, ok)
    assert.ok(b.claim(ok))
    assert.ok(!b.claim(ok))
    assert.ok(!b.choose('farm'))
    p.result = null
    b.reset()
    assert.equal(p.stage, 10)
  }
})

test('each drop design has unique geometry independent of color', () => {
  const designs = new Set()
  for (const slot of Object.keys(slots)) {
    for (const { name } of tiers) {
      const svg = icon(definition('10:' + name + ':' + slot))
      designs.add(svg.replace(/#[0-9a-f]{6}/gi, ''))
    }
  }
  assert.equal(designs.size, 24)
})
