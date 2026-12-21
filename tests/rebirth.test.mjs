import { openChest } from '../js/chest.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../js/combat.mjs'
import { fresh, stats, opponent } from '../js/progression.mjs'
import { eligible, unlockExpansion, scaled } from '../js/rebirth.mjs'
import { save, load } from '../js/save.mjs'
import { lastStage } from '../js/data.mjs'
function storage(value) {
  let raw = JSON.stringify(value)
  globalThis.localStorage = { setItem: (k, v) => (raw = v), getItem: () => raw }
}
test('legacy clears unlock Rebirth from farming and pending results without resetting saves', () => {
  for (const farming of [true, false]) {
    const { lifetime, ...old } = fresh()
    Object.assign(old, {
      stage: 50,
      highest: 50,
      completed: 5,
      level: 13,
      gold: 401,
      exp: 6,
      farming,
      result: farming
        ? null
        : { kind: 'clear', bonus: 200, gold: 278, exp: 157 },
    })
    storage({ version: 3, time: 1, player: old })
    const { player: p } = load(1)
    assert.deepEqual(p, {
      ...old,
      stage: farming ? 49 : 50,
      rewards: { cycle: '0', stages: [10, 20, 30, 40, 50] },
      lifetime: { ...lifetime, bestCleared: 50 },
    })
    assert.ok(eligible(p))
    assert.ok(new Battle(p).choose('rebirth'))
  }
})
test('real boss victories award one reset each and preserve permanent data', () => {
  const p = fresh()
  p.lifetime.purchased = 555
  p.lifetime.achievements = ['original']
  p.auto = true
  assert.ok(!new Battle(p).choose('rebirth'))
  for (let n = 1; n <= 3; n++) {
    Object.assign(p, {
      stage: lastStage,
      highest: lastStage,
      level: 9,
      gold: 500,
      exp: 12,
    })
    p.ranks.attack = 500
    const b = new Battle(p)
    for (let t = 0; t < 300 && !p.result; t++) b.tick(1 / 30)
    assert.equal(p.result.kind, 'clear')
    assert.ok(openChest(p, () => true))
    assert.ok(b.claim(() => true))
    const bag = structuredClone(p.bag)
    assert.ok(b.choose('rebirth'))
    assert.equal(b.choose('rebirth'), false)
    assert.deepEqual(p, {
      ...fresh(),
      bag,
      rewards: { cycle: String(n), stages: [] },
      materials: { dust: 0, scroll: 2 + n, charm: 3 + n, stone: 6 + 4 * n },
      auto: true,
      lifetime: {
        rebirths: String(n),
        bestCleared: lastStage,
        purchased: 555,
        achievements: ['original'],
      },
    })
    assert.equal(stats(p).hp, 120 + n * 12)
    assert.equal(stats(p).attack, Math.round(12 * (1 + n * 0.1)))
    assert.equal(b.units[0].life, stats(p).hp)
    assert.ok(b.units[1].hp > opponent(1).hp)
    assert.equal(b.cast('blade'), false)
    storage(null)
    assert.ok(save(p, 1))
    assert.deepEqual(load(1).player, p)
  }
})
test('future campaign expansion unlocks the next stage without skipping progress', () => {
  const p = { ...fresh(), stage: 50, highest: 50, completed: 5, farming: true }
  unlockExpansion(p, 1000)
  assert.equal(p.stage, 50)
  assert.equal(p.highest, 51)
  assert.ok(eligible(p))
  const other = { ...fresh(), highest: 50, stage: 50, completed: 4 }
  unlockExpansion(other, 1000)
  assert.equal(other.highest, 50)
  assert.ok(!eligible(other))
})
test('counter is exact beyond numeric precision and combat stays finite', () => {
  const p = { ...fresh(), completed: 5, highest: 50, stage: 50 }
  p.lifetime.rebirths = '9'.repeat(340)
  assert.ok(new Battle(p).choose('rebirth'))
  assert.equal(p.lifetime.rebirths, '1' + '0'.repeat(340))
  for (const stat of [
    stats(p).hp,
    stats(p).attack,
    scaled(100000, p.lifetime.rebirths, 6),
  ])
    assert.ok(Number.isSafeInteger(stat) && stat > 0)
})

test('repeat Stage 50 clear repairs stale or missing completion data without awarding gold again', () => {
  for (const version of [3, 4]) {
    const player = {
      ...fresh(),
      stage: 50,
      highest: 50,
      completed: 4,
      level: 13,
      gold: 298,
      exp: 102,
      result: { kind: 'clear', gold: 78, exp: 57, bonus: 0 },
    }
    if (version === 3) {
      delete player.completed
      delete player.lifetime
    } else player.lifetime.rebirths = '2'
    storage({ version, player, time: 1 })
    const { player: p, readOnly } = load(1)
    assert.ok(!readOnly)
    assert.ok(eligible(p))
    assert.equal(p.completed, 5)
    assert.equal(p.gold, 298)
    assert.equal(p.level, 13)
    const battle = new Battle(p)
    assert.ok(!battle.choose('farm'))
    assert.ok(eligible(p))
    assert.ok(battle.choose('rebirth'))
    assert.equal(p.lifetime.rebirths, version === 3 ? '1' : '3')
    assert.ok(!battle.choose('rebirth'))
  }
})
test('Stage 50 access and past cycles never substitute for a current victory', () => {
  const p = { ...fresh(), stage: 50, highest: 50, completed: 4 }
  assert.ok(!eligible(p))
  p.lifetime.bestCleared = 50
  assert.ok(eligible(p))
  p.lifetime.rebirths = '1'
  assert.ok(!eligible(p))
  p.farming = true
  assert.ok(eligible(p))
})
