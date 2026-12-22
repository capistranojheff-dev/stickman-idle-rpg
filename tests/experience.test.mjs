import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../js/combat.mjs'
import { fresh } from '../js/progression.mjs'
import { chargeArm, turnPhase, contact, flightTime } from '../js/motion.mjs'
import { GameAudio, preferences } from '../js/audio.mjs'

function encounter(stage) {
  const events = []
  const b = new Battle(
    { ...fresh(), level: 7, stage, highest: stage },
    (name, data) => events.push({ name, ...data }),
  )
  b.tick(b.arrival)
  b.order.next = stage === 49 ? 0 : 1
  b.random = () => 0.5
  return { b, events, hero: b.units[0], enemy: b.units[1] }
}
for (const [stage, kind] of [
  [41, 'orb'],
  [42, 'bolt'],
]) {
  test(kind + ' travels before dealing damage and never lands twice', () => {
    const { b, events, hero, enemy } = encounter(stage)
    b.tick(0.241)
    assert.equal(b.projectile.kind, kind)
    assert.deepEqual(
      events.filter((e) => e.name === 'projectile').map((e) => e.kind),
      kind === 'orb' ? ['chant', kind] : [kind],
    )
    b.tick(flightTime - 0.002)
    assert.equal(hero.life, hero.hp)
    b.tick(0.002)
    assert.ok(hero.life < hero.hp)
    assert.equal(b.projectile, null)
    b.tick(0.01)
    assert.equal(events.filter((e) => e.name === 'strike').length, 1)
  })
  test(kind + ' cancels on shooter death and respects dash at arrival', () => {
    for (const dash of [true, false]) {
      const { b, hero, enemy } = encounter(stage)
      b.tick(0.46)
      assert.ok(b.projectile)
      if (dash) b.dodge = true
      else b.hit(0, enemy.hp)
      b.tick(0.21)
      assert.equal(b.projectile, null)
      assert.equal(hero.life, hero.hp)
    }
  })
}
test('Divine Blade contact, recovery and fixed joint lengths', () => {
  const { b, enemy } = encounter(49)
  b.cast('blade')
  b.tick(0)
  const s = b.casting
  assert.equal(s.duration, 3)
  b.tick(2.299)
  assert.equal(enemy.life, enemy.hp)
  b.tick(0.001)
  assert.ok(enemy.life < enemy.hp)
  assert.ok(Math.abs(turnPhase(b.action, 0, s) - contact) < 0.0001)
  b.tick(b.busy)
  assert.ok(!b.casting)
  for (const classic of [true, false]) {
    const lengths = (t) => {
      const [a, b, c, d, e, f] = chargeArm(t, classic)
      return [Math.hypot(a - c, b - d), Math.hypot(c - e, d - f)]
    }
    for (let n = 0; n <= 20; n++)
      lengths(n / 20).forEach((v, i) =>
        assert.ok(Math.abs(v - lengths(0)[i]) < 1e-8),
      )
  }
})
test('vibration is opt-in and simultaneous critical and ultimate use one pulse', () => {
  const a = Object.create(GameAudio.prototype)
  a.play = () => {}
  const pulses = []
  a.pulse = (ms) => pulses.push(ms)
  assert.equal(preferences().vibration, false)
  assert.equal(preferences({ vibration: true }).vibration, true)
  for (const data of [
    {},
    { critical: true },
    { special: true },
    { skill: { id: 'blade' }, critical: true },
  ])
    a.event('strike', data)
  assert.deepEqual(pulses, [28, 48, 75])
})
