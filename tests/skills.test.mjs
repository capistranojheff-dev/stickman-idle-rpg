import { openChest } from '../js/chest.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../js/combat.mjs'
import { fresh } from '../js/progression.mjs'
import { load, save } from '../js/save.mjs'

function setup(level = 6, stage = 49) {
  const player = { ...fresh(), level, stage, highest: stage }
  const hits = []
  const b = new Battle(player, (event, hit) => {
    if (event === 'strike') hits.push(hit)
  })
  b.order.next = 0
  b.random = () => 0.5
  if (b.arrival) b.tick(b.arrival)
  return { b, player, hits }
}
function run(b, seconds) {
  for (let n = 0; n < Math.round(seconds * 100); n++) b.tick(0.01)
}
for (const [id, level, power, cd] of [
  ['spin', 2, 2, 3],
  ['dash', 4, 3, 4],
  ['blade', 6, 6, 8],
]) {
  test(
    id +
      ' unlocks at the correct level and hits once on normal and boss stages',
    () => {
      assert.equal(setup(level - 1).b.cast(id), false)
      for (const stage of [49, 50]) {
        const { b, player, hits } = setup(level, stage)
        if (stage === 50) {
          assert.equal(b.cast(id), false)
          b.tick(2.51)
        }
        const [hero, enemy] = b.units
        assert.ok(b.cast(id))
        b.tick(0)
        assert.equal(player.cooldowns[id], cd)
        assert.equal(enemy.life, enemy.hp)
        run(b, b.action.contact)
        assert.equal(enemy.life, enemy.hp - hero.attack * power)
        assert.equal(b.cast(id), false)
        assert.equal(b.cast(id), false)
        run(b, 0.05)
        assert.equal(hits.filter((h) => !h.i).length, 1)
        assert.equal(b.cast(id), false)
      }
    },
  )
  test(id + ' cooldown expires after exactly ' + cd + ' eligible turns', () => {
    const { b, player } = setup()
    for (const u of b.units) u.hp = u.life = 1e5
    b.cast(id)
    b.tick(0)
    for (let left = cd; left; left--) {
      assert.equal(player.cooldowns[id], left)
      assert.ok(!b.cast(id))
      b.tick(b.busy)
      if (b.order.next === 1) b.tick(2)
      b.tick(0)
      if (b.statusTurn) b.tick(0.29)
    }
    assert.ok(b.cast(id))
  })
}
test('dash dodges the next enemy action only', () => {
  const { b } = setup()
  b.cast('dash')
  run(b, 2.6)
  assert.equal(b.summary.taken, 0)
  run(b, 3.8)
  assert.ok(b.summary.taken > 0)
})
test('manual tap queues once behind a basic swing', () => {
  const { b, hits } = setup()
  run(b, 0.9)
  assert.ok(b.cast('spin'))
  assert.equal(b.cast('dash'), false)
  assert.equal(hits.length, 1)
  run(b, 3.1)
  assert.equal(hits.length, 3)
  assert.equal(hits[2].skill.id, 'spin')
})
test('automatic priority, mutual exclusion and basic attacks', () => {
  const { b, player, hits } = setup()
  player.auto = true
  run(b, 14)
  const hero = hits.filter((h) => h.i === 0)
  assert.deepEqual(
    hero.slice(0, 3).map((h) => h.skill.id),
    ['blade', 'dash', 'spin'],
  )
  assert.ok(hero.some((h) => !h.skill))
  player.auto = false
  run(b, 3)
  assert.equal(hits.filter((h) => h.skill).length, 3)
})
test('no dead targets or cooldown reset on chapter clear and farming', () => {
  const { b, player } = setup(6, 10)
  b.tick(2.51)
  b.units[1].life = 1
  b.cast('blade')
  assert.equal(b.cast('dash'), false)
  b.tick(2.3)
  assert.equal(player.result.kind, 'clear')
  b.tick(30)
  assert.equal(b.cast('spin'), false)
  assert.equal(player.cooldowns.blade, 8)
  assert.ok(!b.choose('farm'))
  assert.ok(openChest(player, () => true))
  assert.ok(b.claim(() => true))
  assert.ok(!b.choose('farm'))
  assert.ok(b.choose('next'))
  assert.equal(player.stage, 11)
  assert.equal(player.cooldowns.blade, 8)
  assert.equal(b.cast('blade'), false)
})
test('defeat, retry and reload preserve cooldowns and auto setting', () => {
  const { b, player } = setup()
  b.cast('blade')
  b.units[0].life = 1
  b.tick(0)
  b.tick(b.busy)
  b.tick(0.01)
  b.tick(0.7)
  b.tick(1.1)
  assert.equal(player.result.kind, 'defeat')
  const left = player.cooldowns.blade
  b.tick(99)
  assert.equal(b.cast('dash'), false)
  assert.ok(b.choose('retry'))
  assert.equal(player.cooldowns.blade, left)
  let raw
  globalThis.localStorage = { getItem: () => raw, setItem: (k, v) => (raw = v) }
  player.auto = true
  save(player, 0)
  const restored = load(90000).player
  assert.equal(restored.auto, true)
  assert.equal(restored.cooldowns.blade, left)
  assert.equal(new Battle(restored).cast('blade'), false)
})
test('version 2 migration keeps pending results, stats and unlocked skills', () => {
  const { auto, cooldowns, ...old } = fresh()
  Object.assign(old, {
    stage: 20,
    highest: 21,
    level: 6,
    completed: 2,
    gold: 75,
    result: { kind: 'clear', bonus: 80, gold: 128, exp: 79 },
  })
  globalThis.localStorage = {
    getItem: () => JSON.stringify({ version: 2, time: 100, player: old }),
  }
  const { player } = load(100)
  assert.deepEqual(player, {
    ...old,
    rewards: { cycle: '0', stages: [10, 20] },
    auto: false,
    cooldowns,
  })
  const b = new Battle(player)
  assert.ok(b.choose('next'))
  assert.ok(!b.cast('blade'))
  b.tick(b.arrival)
  assert.ok(b.cast('blade'))
})
