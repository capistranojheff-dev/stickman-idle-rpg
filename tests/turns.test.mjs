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
test('speed earns bounded extra actions', () => {
  for (const f of [0.1, 0.8, 1.25, 10]) {
    const seq = order(f, 0.1)
    assert.doesNotMatch(seq, /000|111/)
    assert.ok(seq.split(f < 1 ? '0' : '1').length > 16)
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
