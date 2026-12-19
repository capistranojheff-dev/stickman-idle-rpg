import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../js/combat.mjs'
import { fresh, opponent, advance, cost } from '../js/progression.mjs'
import { save, load } from '../js/save.mjs'

function fight(b) {
  for (let n = 0; n < 1800; n++) {
    b.tick(1 / 30)
    if (b.delay) {
      const hp = b.units[0].life
      b.tick(1.1)
      return hp
    }
  }
  assert.fail('Battle timed out')
}

test('automatic combat, mutual damage, rewards and fresh opponents', () => {
  const p = fresh(),
    b = new Battle(p)
  assert.equal(fight(b), 105)
  assert.equal(p.stage, 2)
  assert.equal(p.gold, 10)
  assert.equal(p.exp, 9)
  assert.equal(b.units[0].life, 120)
  assert.equal(b.units[1].life, opponent(2).hp)
  assert.equal(b.upgrade('attack'), false)
})
test('defeat, stage floor and revival', () => {
  const p = fresh(),
    b = new Battle(p)
  b.units[0].life = 1
  assert.equal(fight(b), 0)
  assert.deepEqual(p, fresh())
  assert.equal(b.units[0].life, 120)
  p.stage = 8
  advance(p, false)
  assert.equal(p.stage, 7)
})
test('early progression and boss balance', () => {
  for (let n = 1; n <= 100; n++) assert.equal(opponent(n).boss, n % 10 === 0)
  for (const spending of [false, true]) {
    const p = fresh(),
      b = new Battle(p)
    for (let n = 1; n <= 9; n++) {
      assert.ok(fight(b) > 0)
      if (spending) for (const k of Object.keys(p.ranks)) b.upgrade(k)
    }
    assert.equal(p.stage, 10)
    assert.ok(p.level > 1)
    assert.equal(fight(b) > 0, spending)
    assert.equal(p.stage, spending ? 11 : 9)
  }
})
test('upgrades increase stats, deduct gold and increase cost', () => {
  const p = fresh(),
    b = new Battle(p)
  for (const k of Object.keys(p.ranks)) {
    const before = b.units[0][k],
      price = cost(p, k)
    p.gold = price
    assert.ok(b.upgrade(k))
    assert.equal(p.gold, 0)
    assert.ok(cost(p, k) > price)
    assert.ok(b.units[0][k] > before)
  }
})
test('persistence, clock rollback, offline cap, unknown and corrupt saves', () => {
  let raw
  globalThis.localStorage = {
    getItem: () => raw,
    setItem: (key, value) => {
      raw = value
    },
  }
  const p = fresh()
  p.stage = 24
  p.ranks.attack = 6
  assert.ok(save(p, 100))
  assert.deepEqual(load(0).player, p)
  assert.equal(load(60100).gold, 2)
  assert.equal(load(86400100).player.gold, 480)
  raw = '{"version":2}'
  assert.ok(load().readOnly)
  raw = '{'
  assert.ok(load().readOnly)
})
