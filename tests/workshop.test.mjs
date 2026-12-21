import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, rebirth } from '../js/progression.mjs'
import { addItem } from '../js/equipment.mjs'
import { enhance } from '../js/blacksmith.mjs'
import { save, load } from '../js/save.mjs'
import {
  autoPick,
  review,
  exchange,
  craftOffer,
  craft,
  dustValue,
} from '../js/workshop.mjs'
const ok = () => true
for (const mode of ['sell', 'dismantle']) {
  test(
    mode + ' excludes protected gear, guards valuable items and commits once',
    () => {
      const p = fresh(),
        [a, b, c, d] = p.bag.cells
      a.worn = true
      b.locked = true
      c.enhancement = 2
      for (const i of [a, b]) assert.equal(review(p, [i, d], mode), null)
      assert.equal(review(p, [d, d], mode), null)
      const q = review(p, [c, d], mode)
      assert.equal(exchange(p, q, ok), false)
      const before = structuredClone(p)
      assert.equal(
        exchange(p, q, () => false, true),
        false,
      )
      assert.deepEqual(p, before)
      assert.ok(exchange(p, q, ok, true))
      assert.equal(exchange(p, q, ok, true), false)
      assert.equal(p.gold, mode === 'sell' ? q.total : 0)
      assert.equal(p.materials.dust, mode === 'sell' ? 0 : q.total)
      assert.equal(p.bag.cells.length, 40)
      assert.equal(p.bag.cells.filter(Boolean).length, 4)
    },
  )
}
test('normal and epic filters skip enhanced, worn, locked and high rarities', () => {
  for (const rarity of ['Normal', 'Epic', 'Legendary', 'Mythic']) {
    const i = { type: '10:' + rarity + ':Ring' }
    for (const group of ['Normal', 'Epic']) {
      assert.equal(autoPick(i, group), rarity === group)
      for (const patch of [
        { worn: true },
        { locked: true },
        { enhancement: 1 },
      ])
        assert.equal(autoPick({ ...i, ...patch }, group), false)
    }
    assert.ok(dustValue({ ...i, enhancement: 10 }) === 2 * dustValue(i))
  }
})
test('full bag, crafting prices, rollback and replay protection', () => {
  const p = fresh()
  while (addItem(p.bag, 'iron')) {}
  p.materials.dust = 170
  for (const [key, cost] of [
    ['scroll', 50],
    ['charm', 25],
    ['stone', 10],
  ]) {
    const n = p.materials[key]
    const q = craftOffer(p.materials, key, 2)
    assert.equal(q.cost, 2 * cost)
    assert.equal(
      craft(p, q, () => false),
      false,
    )
    assert.ok(craft(p, q, ok))
    assert.equal(craft(p, q, ok), false)
    assert.equal(p.materials[key], n + 2)
  }
  assert.equal(p.materials.dust, 0)
  for (const n of [-1, 0, 1, 1.1, Infinity])
    assert.equal(craftOffer(p.materials, 'stone', n), null)
  assert.equal(p.bag.cells.filter(Boolean).length, 40)
})
test('v8 adds dust once and retains materials through upgrades, reload and Rebirth', () => {
  const p = fresh()
  p.materials.scroll = 0
  delete p.materials.dust
  let raw = JSON.stringify({ version: 8, player: p, time: 1 })
  globalThis.localStorage = { getItem: () => raw, setItem: (_, v) => (raw = v) }
  const next = load(1).player
  assert.equal(next.materials.dust, 0)
  assert.equal(next.materials.scroll, 0)
  next.gold = 10
  next.materials.dust = 123
  enhance(next, next.bag.cells[0], () => save(next, 1))
  const restored = load(1).player
  restored.completed = 5
  assert.ok(rebirth(restored))
  assert.equal(restored.materials.dust, 123)
})
test('an item locked during review cancels the whole sale', () => {
  const p = fresh()
  const [a, b] = p.bag.cells
  const q = review(p, [a, b], 'sell')
  b.locked = true
  assert.equal(
    exchange(p, q, () => assert.fail(), true),
    false,
  )
  assert.equal(p.gold, 0)
  assert.deepEqual(p.bag.cells.slice(0, 2), [a, b])
})
test('crafting and dismantling persist together with balances, including across stale tabs', () => {
  let raw
  globalThis.localStorage = { getItem: () => raw, setItem: (_, s) => (raw = s) }
  const p = fresh()
  addItem(p.bag, '50:Mythic:Necklace')
  save(p, 1)
  const session = {},
    oldSession = {}
  const player = load(1, session).player,
    stale = load(1, oldSession).player
  const confirm = () => save(player, 1, session)
  const item = player.bag.cells[6]
  const q = review(player, [item], 'dismantle')
  assert.ok(exchange(player, q, confirm, true))
  assert.ok(craft(player, craftOffer(player.materials, 'charm', 3), confirm))
  assert.equal(save(stale, 1, oldSession), false)
  const restored = load(1).player
  assert.equal(restored.materials.dust, 5)
  assert.equal(restored.materials.charm, 6)
  assert.equal(restored.bag.cells[6], null)
  assert.equal(
    exchange(restored, q, () => assert.fail(), true),
    false,
  )
})
