import { openChest } from '../js/chest.mjs'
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
      b.tick(b.delay)
      if (b.player.chest) {
        assert.ok(openChest(b.player, () => true))
        assert.ok(b.claim(() => true))
      }
      return hp
    }
  }
  assert.fail('Battle timed out')
}

test('automatic combat, mutual damage, rewards and fresh opponents', () => {
  const p = fresh(),
    b = new Battle(p)
  const remaining = fight(b)
  assert.ok(remaining > 0 && remaining < 120)
  assert.equal(p.stage, 2)
  assert.equal(p.gold, 10)
  assert.equal(p.exp, 9)
  assert.equal(b.units[0].life, 120)
  assert.equal(b.units[1].life, opponent(2).hp)
  assert.equal(b.upgrade('attack'), false)
})
test('defeat pauses until retry and never rolls back', () => {
  const p = fresh(),
    b = new Battle(p)
  b.units[0].life = 1
  assert.equal(fight(b), 0)
  assert.equal(p.result.kind, 'defeat')
  assert.equal(b.choose('farm'), false)
  b.tick(99)
  assert.equal(b.units[0].life, 0)
  assert.ok(b.choose('retry'))
  assert.deepEqual(p, fresh())
  assert.equal(b.units[0].life, 120)
  p.stage = 8
  advance(p, false)
  assert.equal(p.stage, 8)
})
test('early progression and boss balance', () => {
  for (let n = 1; n <= 50; n++) assert.equal(opponent(n).boss, n % 10 === 0)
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
    assert.equal(p.stage, 10)
    assert.equal(p.highest, spending ? 11 : 10)
    assert.equal(p.result.kind, spending ? 'clear' : 'defeat')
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
  p.highest = p.stage = 24
  p.ranks.attack = 6
  assert.ok(save(p, 100))
  assert.deepEqual(load(0).player, {
    ...p,
    rewards: { cycle: '0', stages: [10, 20] },
  })
  assert.equal(load(60100).gold, 2)
  assert.equal(load(86400100).player.gold, 480)
  raw = '{"version":6}'
  assert.ok(load().readOnly)
  raw = '{'
  assert.ok(load().readOnly)
})

test('v0.1 saves retain stats, earnings and legacy stage', () => {
  for (const n of [1, 10, 11, 50, 67]) {
    const legacy = {
      stage: n,
      gold: 51,
      exp: 17,
      level: 8,
      ranks: { hp: 4, attack: 3, defense: 1 },
    }
    globalThis.localStorage = {
      getItem: () => JSON.stringify({ version: 1, player: legacy, time: 0 }),
    }
    const { player: p } = load(60000)
    assert.equal(p.gold, 53)
    assert.equal(p.legacyStage, n)
    assert.equal(p.completed, Math.min(5, Math.floor((n - 1) / 10)))
    assert.equal(p.highest, Math.min(n, 50))
    assert.equal(p.farming, n > 50)
    assert.deepEqual(p.ranks, legacy.ranks)
    assert.equal(p.level, 8)
    assert.equal(p.exp, 17)
  }
})
test('defeat allows upgrades, repeated farming and return to highest', () => {
  const p = { ...fresh(), stage: 10, highest: 10, gold: 50 }
  const b = new Battle(p)
  assert.equal(fight(b), 0)
  assert.ok(b.upgrade('attack'))
  b.tick(20)
  assert.equal(b.units[0].life, 0)
  assert.equal(p.gold, 35)
  assert.ok(b.choose('farm'))
  for (let n = 0; n < 3; n++) {
    assert.ok(fight(b) > 0)
    assert.equal(p.stage, 9)
  }
  assert.ok(b.choose('return'))
  assert.equal(p.stage, 10)
  assert.ok(!p.farming)
})
test('intro holds attacks and special is telegraphed', () => {
  const p = { ...fresh(), stage: 10, highest: 10 }
  const events = []
  let time = 0
  const b = new Battle(p, (type, data) => {
    if (type === 'turn' && b.warning) events.push(time)
    if (data.special) events.push(time)
  })
  b.random = () => 0.5
  b.tick(1)
  assert.equal(b.units[0].cooldown, 0.88)
  for (; time < 10 && events.length < 2; time += 0.033) b.tick(0.033)
  assert.equal(events.length, 2)
  assert.ok(events[1] - events[0] > 0.85)
})
test('clear survives reload, victory disallows farming and replay grants only base rewards', () => {
  let raw
  globalThis.localStorage = { setItem: (k, v) => (raw = v), getItem: () => raw }
  const p = { ...fresh(), stage: 10, highest: 10 }
  p.ranks.attack = 400
  fight(new Battle(p))
  assert.equal(p.completed, 1)
  assert.equal(p.result.bonus, 40)
  assert.ok(save(p, 1))
  const q = load(1).player
  let b = new Battle(q)
  b.tick(100)
  assert.deepEqual(p, q)
  assert.ok(!b.choose('farm'))
  assert.ok(b.choose('next'))
  assert.equal(q.stage, 11)
  q.stage = q.highest = 50
  q.completed = 4
  b = new Battle(q)
  fight(b)
  assert.equal(q.completed, 5)
  assert.equal(q.highest, 50)
  assert.ok(!b.choose('next'))
  assert.ok(!b.choose('farm'))
  q.result = null
  b = new Battle(q)
  fight(b)
  assert.equal(q.result.bonus, 0)
})
test('campaign can be completed with earned upgrades and farming', () => {
  const p = fresh(),
    b = new Battle(p)
  for (let i = 0; i < 200; i++) {
    fight(b)
    if (p.result?.kind === 'clear') {
      if (!b.choose('next')) break
    } else if (p.result) b.choose('farm')
    else if (p.farming) b.choose('return')
    for (const k of Object.keys(p.ranks)) b.upgrade(k)
  }
  assert.equal(p.completed, 5)
  assert.equal(p.stage, 50)
})
