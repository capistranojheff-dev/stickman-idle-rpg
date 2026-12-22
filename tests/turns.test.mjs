import test from 'node:test'
import assert from 'node:assert/strict'
import { takeTurn, initiative } from '../js/turns.mjs'
const order = (interval, roll) => {
  const units = [{ interval }, { interval: 1 }],
    s = initiative(units, roll)
  return Array.from({ length: 30 }, () => takeTurn(s, units)).join('')
}
test('ties alternate and either side can open', () => {
  assert.equal(order(1, 0.2), '01'.repeat(15))
  assert.equal(order(1, 0.8), '10'.repeat(15))
})
test('speed only weights initiative, including at extreme ratios', () => {
  for (const f of [0.1, 0.8, 1.25, 10]) {
    assert.equal(order(f, 0.5), (f < 1 ? '01' : '10').repeat(15))
  }
})
import { enemyMove, selectSkill } from '../js/turns.mjs'
import { enemies } from '../js/data.mjs'
test('regular skills retain attack range and have distinct effects', () => {
  const moves = enemies.map((u) => enemyMove(u, {}, '', 1))
  assert.equal(new Set(moves.map((m) => m.effect)).size, 3)
  assert.deepEqual(
    moves.map((m) => m.shot),
    [null, 'orb', 'bolt'],
  )
})
test('automatic hero conserves ultimate on low enemies', () => {
  const b = {
    units: [{ attack: 8 }, { life: 16 }],
    player: { auto: true },
    ready: () => true,
  }
  assert.equal(selectSkill(b).id, 'spin')
  b.units[1].life = 90
  assert.equal(selectSkill(b).id, 'blade')
})
import { begin, apply } from '../js/status.mjs'
test('two skipped opportunities and shared freeze/stun immunity', () => {
  const u = { effects: {}, guard: 0 }
  apply(u, 'stun', 2)
  for (let n = 0; n < 2; n++) {
    assert.equal(begin(u).skip, 'Stunned')
    assert.equal(apply(u, 'freeze'), 'Immune')
  }
  assert.equal(begin(u).skip, null)
  assert.equal(apply(u, 'stun'), 'Immune')
  begin(u)
  assert.equal(apply(u, 'freeze', 1, 0, 0.01), 'Resisted')
  assert.equal(apply(u, 'freeze', 1), 'Freeze')
})
test('turn effects stack by kind, never duplicate', () => {
  const u = { effects: {}, hp: 50, life: 33, guard: 0 }
  for (const id of [
    'burn',
    'poison',
    'poison',
    'regen',
    'shield',
    'slow',
    'break',
    'silence',
  ])
    apply(u, id, 2, 5)
  assert.deepEqual(begin(u), { skip: null, silence: true, damage: 10 })
  begin(u)
  assert.equal(u.life, 43)
  assert.deepEqual(u.effects, {})
})
import { bagView } from '../js/screens.mjs'
import { fresh } from '../js/progression.mjs'
test('filtered compact views preserve identities, flags and capacity', () => {
  const cells = fresh().bag.cells
  cells[0].worn = true
  cells[4].locked = true
  const item = cells[1]
  cells[1] = null
  cells[37] = item
  const compact = bagView(cells, 'bag')
  assert.equal(compact.length, 40)
  assert.equal(compact[5], item)
  assert.equal(compact[0], cells[0])
  assert.equal(compact[3].locked, true)
  assert.ok(
    bagView(cells, 'rarity', 'Rare', 'Armor').every((i) => i.type === 'frost'),
  )
})
import { Battle } from '../js/combat.mjs'
test('the enemy attacks during both skipped hero opportunities; no overlapping recovery', () => {
  const turns = [],
    strikes = []
  const b = new Battle(
    fresh(),
    (kind, data) => {
      if (kind === 'turn') turns.push([b.action.i, b.action.skip])
      if (kind === 'strike') strikes.push(data.burn ? 'poison' : data.i)
    },
    () => 0.5,
  )
  b.tick(b.arrival)
  b.units[0].interval = b.units[1].interval
  b.order.next = 0
  apply(b.units[0], 'stun', 2)
  for (let i = 0; i < 5; i++) {
    b.tick(0.01)
    if (b.statusTurn) {
      assert.equal(b.action, null)
      b.tick(0.29)
      b.tick(0.01)
    }
    const a = b.action
    assert.ok(a)
    b.tick(a.duration - 0.02)
    assert.equal(b.action, a)
    b.tick(0.011)
    assert.equal(b.action, null)
  }
  assert.deepEqual(turns, [
    [0, 'Stunned'],
    [1, null],
    [0, 'Stunned'],
    [1, null],
    [0, null],
  ])
  assert.deepEqual(strikes, [1, 1, 'poison', 0])
})

import { turnPhase, contact } from '../js/motion.mjs'

for (const speed of [1, 2]) {
  for (const stage of [1, 2, 3, 10, 20, 30, 40, 50]) {
    test('exclusive poses and impacts at ' + speed + '×, stage ' + stage, () => {
      const turns = [], strikes = []
      const b = new Battle({ ...fresh(), stage, highest: stage, auto: true, level: 6 },
        (type, data) => {
          if (type === 'turn') turns.push(b.action.i)
          if (type === 'strike' && !data.burn) {
            assert.ok(b.action.elapsed >= b.action.contact - 1e-8)
            assert.equal(turnPhase(b.action, 1 - data.i, b.casting), 0)
            strikes.push(b.order.count)
          }
        }, () => 0.95)
      b.tick(b.intro || b.arrival)
      for (const u of b.units) u.hp = u.life = 100000
      b.units[1].interval = 0.01
      for (let frame = 0; frame < 1200 && turns.length < 9; frame++) {
        b.tick((b.casting?.id === 'blade' ? 1 : speed) / 30)
        const a = b.action
        if (!a) continue
        assert.equal(turnPhase(a, 1 - a.i, b.casting), 0)
        if (a.skip || a.elapsed >= a.home)
          assert.equal(turnPhase(a, a.i, b.casting), 0)
        if (!a.skip) assert.ok(a.duration - a.home >= 0.35)
      }
      assert.deepEqual(turns, [1,0,1,0,1,0,1,0,1])
      assert.equal(new Set(strikes).size, strikes.length)
      assert.ok(strikes.length >= 4)
    })
  }
}
test('old speed credits cannot repeat the last actor after reload', () => {
  const b = new Battle(fresh(), undefined, () => 0.4)
  b.tick(b.arrival)
  b.tick(0.1)
  const s = JSON.parse(JSON.stringify(b.snapshot()))
  Object.assign(s.order, { credit: [0, 1], next: 0, streak: 1 })
  b.restore(s)
  b.tick(b.busy)
  b.tick(0.01)
  assert.equal(b.action.i, 1)
})

test('freeze spends both hero opportunities without consuming a queued skill', () => {
  const b = new Battle({ ...fresh(), level: 6 }, undefined, () => 0.5)
  b.tick(b.arrival)
  b.order.next = 0
  assert.ok(b.cast('spin'))
  apply(b.units[0], 'freeze', 2)
  for (let n = 0; n < 2; n++) {
    b.tick(0.01)
    assert.equal(b.action.skip, 'Frozen')
    assert.equal(turnPhase(b.action, 0), 0)
    b.tick(b.busy)
    b.tick(0.01)
    assert.equal(b.action.i, 1)
    b.tick(b.busy)
  }
  assert.equal(apply(b.units[0], 'stun', 2), 'Immune')
  b.tick(0.01)
  if (b.statusTurn) b.tick(0.29)
  assert.equal(b.casting.id, 'spin')
})
