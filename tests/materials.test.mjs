import test from 'node:test'
import assert from 'node:assert/strict'
import { enhance, quote } from '../js/blacksmith.mjs'
import { fresh } from '../js/progression.mjs'
import { save, load } from '../js/save.mjs'
import { awardChest } from '../js/chest.mjs'
import { Battle } from '../js/combat.mjs'
function setup(level = 9) {
  const p = fresh(),
    item = p.bag.cells[0]
  p.gold = 2000
  Object.assign(item, { enhancement: level, worn: true })
  return { p, item }
}
test('all optional combinations and stone costs for each target', () => {
  for (const [i, [base, risk]] of [
    [100, 0],
    [100, 0],
    [100, 0],
    [90, 0],
    [80, 0],
    [70, 0],
    [60, 5],
    [45, 10],
    [30, 15],
    [20, 20],
  ].entries()) {
    for (const scroll of [true, false])
      for (const charm of [true, false]) {
        const { item } = setup(i)
        const q = quote(item, { scroll, charm })
        assert.equal(q.success, Math.min(100, base + (charm ? 10 : 0)))
        assert.equal(q.destroyed, scroll ? 0 : risk)
        assert.equal(q.failed, 100 - q.success - q.destroyed)
        assert.equal(q.stone, Math.max(0, i - 5))
      }
  }
})
test('destruction requires consent, removes worn bonuses and stays removed after reload', () => {
  let raw
  globalThis.localStorage = { getItem: () => raw, setItem: (_, s) => (raw = s) }
  const { p, item } = setup(),
    battle = new Battle(p)
  assert.equal(battle.units[0].attack, 15.8)
  const attempt = (confirmed) =>
    enhance(
      p,
      item,
      () => save(p, 1),
      () => 0.8,
      { confirmed, charm: true },
    )
  assert.equal(attempt(false), null)
  assert.equal(p.gold, 2000)
  assert.equal(attempt(true).destroyed, true)
  battle.refreshGear()
  assert.equal(battle.units[0].attack, 12)
  assert.equal(attempt(true), null)
  const restored = load(1).player
  assert.equal(restored.bag.cells[0], null)
  assert.equal(restored.gold, 1000)
  assert.deepEqual(restored.materials, {
    dust: 0,
    scroll: 2,
    charm: 2,
    stone: 2,
  })
})
test('protected failure, boosted success and resource rollback', () => {
  for (const roll of [0.29, 0.3, 0.99]) {
    const { p, item } = setup()
    const before = structuredClone(p)
    const attempt = (save) =>
      enhance(
        p,
        item,
        () => save,
        () => roll,
        { scroll: true, charm: true },
      )
    assert.equal(attempt(false), null)
    assert.deepEqual(p, before)
    assert.equal(attempt(true).enhancement, roll < 0.3 ? 10 : 9)
    assert.deepEqual(p.materials, { dust: 0, scroll: 1, charm: 2, stone: 2 })
    assert.equal(p.gold, 1000)
  }
  for (const key of ['stone', 'scroll', 'charm']) {
    const { p, item } = setup()
    p.materials[key] = 0
    assert.equal(
      enhance(
        p,
        item,
        () => assert.fail(),
        () => assert.fail(),
        { scroll: true, charm: true },
      ),
      null,
    )
  }
})
test('legacy starter granted once, stacks stay out of bag and cannot be farmed', () => {
  const { p } = setup(7)
  delete p.materials
  let raw = JSON.stringify({ version: 7, player: p, time: 1 })
  globalThis.localStorage = { getItem: () => raw, setItem: (_, s) => (raw = s) }
  const restored = load(1).player
  assert.deepEqual(restored.materials, {
    dust: 0,
    scroll: 2,
    charm: 3,
    stone: 6,
  })
  assert.equal(restored.bag.cells[0].enhancement, 7)
  restored.materials.scroll = 0
  save(restored, 1)
  const next = load(1).player
  assert.equal(next.materials.scroll, 0)
  next.stage = next.highest = 10
  next.farming = true
  assert.equal(awardChest(next), false)
  next.farming = false
  assert.ok(awardChest(next))
  delete next.chest
  assert.equal(awardChest(next), false)
  assert.deepEqual(next.materials, { dust: 0, scroll: 1, charm: 4, stone: 10 })
  assert.deepEqual(next.bag, p.bag)
})
test('every unprotected target has exact outcome counts and one paid attempt per offer', () => {
  for (let level = 6; level < 10; level++) {
    const counts = [0, 0, 0]
    for (let i = 0; i < 100; i++) {
      const { p, item } = setup(level)
      const options = { confirmed: true }
      const result = enhance(
        p,
        item,
        () => true,
        () => i / 100,
        options,
      )
      counts[result.destroyed ? 2 : result.lastSuccess ? 0 : 1]++
      assert.equal(
        enhance(
          p,
          item,
          () => assert.fail(),
          () => assert.fail(),
          options,
        ),
        null,
      )
      assert.equal(p.materials.stone, 6 - (level - 5))
      assert.equal(p.gold, 2000 - 10 * (level + 1) ** 2)
    }
    assert.deepEqual(
      counts,
      [
        [60, 35, 5],
        [45, 45, 10],
        [30, 55, 15],
        [20, 60, 20],
      ][level - 6],
    )
  }
})
