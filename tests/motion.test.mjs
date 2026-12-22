import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../js/combat.mjs'
import { fresh } from '../js/progression.mjs'
import {
  approachTime,
  readyTime,
  contact,
  recovery,
  travelTime,
  attackPhase,
  lunge,
  limitReach,
  victoryArm,
} from '../js/motion.mjs'

test('ready and approach block manual and auto attacks on spawn and on subsequent encounters', () => {
  const p = { ...fresh(), auto: true, level: 6 }
  const hits = []
  const b = new Battle(p, (kind, data) => {
    if (kind === 'strike' && data.i === 0) hits.push(data)
  })
  assert.equal(b.arrival, readyTime + approachTime)
  for (const duration of [readyTime, approachTime - 0.01]) {
    b.tick(duration)
    assert.ok(!b.cast('dash'))
    assert.equal(b.casting, null)
    assert.equal(p.cooldowns.blade, 0)
    assert.equal(b.units[0].cooldown, b.units[0].interval)
  }
  b.order.next = 0
  b.tick(0.02)
  b.tick(0)
  const skill = b.casting
  assert.equal(skill.id, 'dash')
  b.tick(skill.duration * contact - 0.001)
  assert.equal(hits.length, 0)
  b.tick(0.002)
  assert.equal(hits.length, 1)
  b.tick(travelTime)
  assert.equal(b.player.stage, 2)
  assert.ok(b.walking)
  assert.equal(b.arrival, readyTime + approachTime)
  assert.equal(b.cast('spin'), false)
  assert.equal(hits.length, 1)
})
test('both attackers reach full extension on impact then recover separately', () => {
  for (const i of [0, 1]) {
    const wind = i ? 0.24 : 0.16
    assert.equal(attackPhase(null, 0, wind, wind, i), 0)
    const impact = attackPhase(null, recovery[i], 0, wind, i)
    assert.equal(impact, contact)
    assert.equal(lunge(impact), 1)
    assert.equal(lunge(1), 0)
  }
  const range = [165, 150]
  limitReach(range, 1, true)
  assert.ok(range[0] + range[1] <= 96)
  assert.ok(range[0] > range[1])
})
test('independent strikes land once each and pause after defeat', () => {
  const events = []
  const b = new Battle(fresh(), (event, data) => {
    if (event === 'strike') events.push(data.i)
  })
  b.tick(b.arrival)
  b.order.next = 0
  b.random = () => 0.5
  b.tick(0.37)
  assert.deepEqual(events, [])
  b.tick(0.02)
  assert.deepEqual(events, [0])
  b.tick(0.35)
  b.tick(0.6)
  assert.deepEqual(events, [0, 1])
})

test('retry and chapter changes restart the entire entry before auto skill', () => {
  for (const action of ['retry', 'next']) {
    const retry = action === 'retry'
    const p = {
      ...fresh(),
      auto: true,
      level: 7,
      stage: retry ? 3 : 10,
      result: { kind: retry ? 'defeat' : 'clear' },
    }
    const b = new Battle(p)
    assert.ok(b.choose(action))
    assert.equal(b.entry, 'ready')
    const before = structuredClone(b.units)
    b.tick(0.49)
    assert.equal(b.entry, 'ready')
    b.tick(0.02)
    assert.equal(b.entry, 'approach')
    b.tick(0.88)
    b.hit(1, 99)
    assert.deepEqual(b.units, before)
    assert.equal(b.cast('blade'), false)
    assert.equal(b.casting, null)
    b.tick(0.02)
    assert.equal(b.entry, null)
    b.order.next = 0
    b.tick(0.01)
    assert.equal(b.casting.id, 'blade')
  }
})

test('victory keeps both arm segments at their resting lengths throughout the lift', () => {
  for (const classic of [false, true]) {
    const rest = classic
      ? [4, -53, 17, -38, 30, -44]
      : [-14, -51, -10, -34, 13, -33]
    assert.deepEqual(victoryArm(0, classic), rest)
    for (let step = 1; step <= 30; step++) {
      const arm = victoryArm(step / 30, classic)
      for (const i of [0, 2]) {
        const length = (a) => Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1])
        assert.ok(Math.abs(length(arm) - length(rest)) < 1e-9)
      }
    }
    const [x, y, ex, ey, hx, hy] = victoryArm(1, classic)
    if (classic) assert.ok(hy < y && hy < ey && hx > ex && ex > x)
    else {
      assert.ok(hx < ex && ex < x && ey < y)
      assert.ok(hy < ey && hy < -90)
    }
  }
})
