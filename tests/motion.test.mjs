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
} from '../js/motion.mjs'

test('ready and approach block manual and auto attacks on spawn and on subsequent encounters', () => {
  const p = { ...fresh(), auto: true, level: 6 }
  const hits = []
  const b = new Battle(p, (kind, data) => {
    if (kind === 'strike') hits.push(data)
  })
  assert.equal(b.arrival, readyTime + approachTime)
  for (const duration of [readyTime, approachTime - 0.01]) {
    b.tick(duration)
    assert.ok(!b.cast('dash'))
    assert.equal(b.casting, null)
    assert.equal(p.cooldowns.blade, 0)
    assert.equal(b.units[0].cooldown, b.units[0].interval)
  }
  b.tick(0.02)
  b.tick(0.01)
  const skill = b.casting
  assert.equal(skill.id, 'blade')
  b.tick(skill.duration * contact - 0.001)
  assert.equal(hits.length, 0)
  b.tick(0.002)
  assert.equal(hits.length, 1)
  b.tick(travelTime)
  assert.equal(b.player.stage, 2)
  assert.ok(b.walking)
  assert.equal(b.arrival, approachTime)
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
  b.tick(0.87)
  assert.deepEqual(events, [])
  b.tick(0.02)
  assert.deepEqual(events, [0])
  b.tick(0.6)
  assert.deepEqual(events, [0, 1])
})
