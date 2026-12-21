import test from 'node:test'
import assert from 'node:assert/strict'
import { enhance, gearStats, quote } from '../js/blacksmith.mjs'
import { fresh, rebirth, stats } from '../js/progression.mjs'
import { addItem, validBag, manage } from '../js/equipment.mjs'
import { slots } from '../js/items.mjs'
import { load, save } from '../js/save.mjs'

const funded = () => ({
  ...fresh(),
  materials: { dust: 0, stone: 20, scroll: 10, charm: 10 },
  gold: 50000,
})
test('all ten protected rates and roll boundaries, including converted destruction', () => {
  const rates = [100, 100, 100, 90, 80, 70, 60, 45, 30, 20]
  for (const [level, success] of rates.entries()) {
    for (const roll of [
      0,
      success / 100 - 0.00001,
      Math.min(0.99999, success / 100),
      0.999999,
    ]) {
      const p = funded(),
        item = p.bag.cells[0]
      item.enhancement = level
      const offer = quote(item, { scroll: true })
      assert.deepEqual(offer, {
        success,
        scroll: Number(level >= 6),
        charm: 0,
        stone: Math.max(0, level - 5),
        failed: 100 - success,
        destroyed: 0,
        target: level + 1,
        cost: 10 * (level + 1) ** 2,
      })
      const result = enhance(
        p,
        item,
        () => true,
        () => roll,
        { scroll: true },
      )
      assert.equal(result.enhancement, level + Number(roll < success / 100))
      assert.equal(result.id, item.id)
      assert.equal(p.gold, 50000 - offer.cost)
      assert.equal(
        enhance(p, item, () => true),
        null,
      )
      assert.equal(p.gold, 50000 - offer.cost)
    }
  }
})
for (const [slot, { key }] of Object.entries(slots)) {
  test(
    slot + ' adds a tenth of base per level, preserves lock and caps at +10',
    () => {
      const p = funded(),
        base = stats(p)[key]
      addItem(p.bag, '10:Normal:' + slot)
      let item = p.bag.cells.find((x) => x?.type.endsWith(':' + slot))
      manage(p, item.id, 'equip')
      manage(p, item.id, 'lock')
      const original = gearStats(item).value
      for (let level = 1; level <= 10; level++) {
        item = enhance(
          p,
          item,
          () => true,
          () => 0,
          { confirmed: true },
        )
        assert.equal(stats(p)[key], base + (original * (10 + level)) / 10)
        assert.ok(item.locked && item.worn && validBag(p.bag))
      }
      assert.equal(quote(item), null)
      assert.equal(
        enhance(p, item, () => assert.fail()),
        null,
      )
      manage(p, item.id, 'unequip')
      assert.equal(stats(p)[key], base)
    },
  )
}
test('insufficient gold and unsuccessful persistence preserve both gold and equipment', () => {
  const p = fresh(),
    item = p.bag.cells[0]
  assert.equal(
    enhance(
      p,
      item,
      () => assert.fail(),
      () => assert.fail(),
    ),
    null,
  )
  p.gold = 10
  assert.equal(
    enhance(p, item, () => false),
    null,
  )
  assert.equal(p.gold, 10)
  assert.equal(p.bag.cells[0], item)
  for (const invalid of [-1, 11, 1.3, '3', null]) {
    item.enhancement = invalid
    assert.equal(validBag(p.bag), false)
  }
})
test('legacy items, paid failure, stale tabs, reload and Rebirth preserve committed results', () => {
  let raw
  globalThis.localStorage = {
    getItem: () => raw,
    setItem: (_, value) => (raw = value),
  }
  const a = {},
    b = {}
  save(funded(), 1)
  const p = load(1, a).player,
    stale = load(1, b).player
  let item = p.bag.cells[0]
  const commit = () => save(p, 1, a)
  for (let i = 0; i < 3; i++) item = enhance(p, item, commit)
  enhance(p, item, commit, () => 0.99)
  assert.equal(save(stale, 1, b), false)
  const restored = load(1).player
  assert.equal(restored.gold, 49700)
  assert.equal(restored.bag.cells[0].enhancement, 3)
  assert.equal(restored.bag.cells[0].lastSuccess, false)
  restored.completed = 5
  assert.ok(rebirth(restored))
  assert.equal(restored.bag.cells[0].enhancement, 3)
  assert.equal(restored.gold, 0)
})
