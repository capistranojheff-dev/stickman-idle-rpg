import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../js/combat.mjs'
import { fresh, advance, opponent } from '../js/progression.mjs'
import { sortedCells } from '../js/screens.mjs'
import { openChest } from '../js/chest.mjs'
import { difficultyPreview } from '../js/rebirth.mjs'

function encounter(stage = 10) {
  const p = Object.assign(fresh(), { stage, highest: stage, level: 6 })
  const b = new Battle(p, undefined, () => 0.5)
  b.tick(2.5)
  return b
}
test('enrage only once, respects warning clock, caps burst and resets on retry', () => {
  const b = encounter(),
    [h, e] = b.units
  b.attacks = 2
  b.order.next = 1
  b.tick(0.1)
  const interval = e.interval
  b.hit(0, e.hp * 0.7)
  b.hit(0, 1)
  assert.ok(b.warning && b.enraged)
  assert.equal(e.interval, interval / 1.15)
  assert.ok(Math.abs(e.cooldown - 0.82) < 1e-6)
  e.attack = 9999
  b.tick(0.83)
  assert.equal(h.life, h.hp - Math.floor(h.hp * 0.55))
  b.hit(1, 9999)
  b.tick(1.1)
  assert.equal(b.player.result.summary.taken, h.hp)
  assert.ok(b.choose('retry'))
  assert.equal(b.enraged, false)
  assert.equal(b.summary.seconds, 0)
})
for (const stage of [10, 20, 30, 40, 50])
  test('Shadow Dash avoids telegraphed special at ' + stage, () => {
    const b = encounter(stage),
      [h, e] = b.units
    b.attacks = 2
    b.order.next = 0
    assert.ok(b.cast('dash'))
    b.tick(0.5)
    b.tick(b.busy)
    b.tick(0.05)
    assert.ok(b.warning)
    b.tick(0.88)
    assert.equal(b.attacks, 3)
    assert.equal(h.life, h.hp)
    assert.deepEqual(h.effects, {})
  })
for (const stage of [30, 40])
  test('projectile lands once at ' + stage, () => {
    const b = encounter(stage),
      [h, e] = b.units
    b.order.next = 1
    b.tick(b.pattern.wind + 0.01)
    b.tick(0.01)
    assert.equal(b.projectile.kind, stage === 30 ? 'ice' : 'fire')
    assert.equal(h.life, h.hp)
    b.tick(0.4)
    assert.ok(h.life < h.hp)
    assert.equal(b.projectile, null)
    assert.equal(b.attacks, 1)
  })
test('boss summary survives reward claim and excludes overkill', () => {
  const b = encounter(),
    p = b.player
  b.tick(0.2)
  b.hit(0, 100000)
  const r = p.result
  assert.equal(r.summary.dealt, b.units[1].hp)
  assert.equal(r.summary.seconds, 0.2)
  assert.ok(openChest(p, () => true) && b.claim(() => true))
  assert.deepEqual(p.result, r)
  assert.ok(!b.claim(() => true))
})
test('linear cycle scaling and preview', () => {
  for (const n of [0, 1, 5, 10, 20]) {
    const p = fresh()
    p.lifetime.rebirths = String(n)
    const reward = advance(p, true)
    assert.equal(reward.gold, Math.round((10 * (100 + n * 15)) / 100))
    assert.equal(reward.exp, Math.round((9 * (100 + n * 10)) / 100))
    for (const stage of [1, 10, 50]) {
      const unit = opponent(stage, String(n)),
        base = opponent(stage)
      assert.equal(unit.hp, Math.round((base.hp * (100 + n * 25)) / 100))
      assert.equal(
        unit.attack,
        Math.round((base.attack * (100 + n * 15)) / 100),
      )
    }
  }
  assert.match(difficultyPreview('5'), /Enemy HP \+125% → \+150%/)
})
test('sorts consider enhanced value without moving or copying inventory entries', () => {
  const a = { type: 'moon' },
    b = { type: 'iron', enhancement: 10 },
    c = { type: 'frost' }
  const cells = [null, c, b, a]
  for (const [mode, first] of [
    ['stats', c],
    ['rarity', a],
    ['type', b],
    ['level', b],
  ]) {
    const rows = sortedCells(cells, mode)
    assert.equal(rows[0], first)
    assert.equal(rows.at(-1), null)
  }
  assert.deepEqual(cells, [null, c, b, a])
})
