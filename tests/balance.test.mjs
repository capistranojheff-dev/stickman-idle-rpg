import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../js/combat.mjs'
import { fresh } from '../js/progression.mjs'
import { load, save } from '../js/save.mjs'
import { awardChest, openChest } from '../js/chest.mjs'
import { addItem } from '../js/equipment.mjs'
for (const opened of [false, true]) {
  test(
    'v6 boss farming migrates after pending reward, opened=' + opened,
    () => {
      const old = {
        ...fresh(),
        stage: 20,
        highest: 21,
        completed: 2,
        farming: true,
        chest: { type: '20:Epic:Boots', opened },
      }
      delete old.rewards
      old.lifetime.rebirths = '3'
      addItem(old.bag, '20:Epic:Boots')
      let raw = JSON.stringify({ version: 6, player: old, time: 1 })
      globalThis.localStorage = {
        getItem: () => raw,
        setItem: (k, v) => (raw = v),
      }
      const p = load(1).player,
        b = new Battle(p),
        commit = () => save(p, 1)
      assert.equal(p.stage, 20)
      assert.deepEqual(p.chest, old.chest)
      assert.equal(b.choose('return'), false)
      if (!opened) assert.ok(openChest(p, commit))
      assert.ok(b.claim(commit))
      assert.equal(p.stage, 19)
      assert.ok(!b.units[1].boss)
      const q = load(1).player
      assert.equal(q.stage, 19)
      assert.equal(
        q.bag.cells.filter((x) => x?.type === old.chest.type).length,
        2,
      )
      assert.deepEqual(q.rewards, { cycle: '3', stages: [10, 20] })
      assert.ok(new Battle(q).choose('return'))
      assert.equal(q.stage, 21)
      q.stage = 20
      assert.ok(!awardChest(q))
    },
  )
}
test('free farming skips the boss at a chapter boundary, even with no gold', () => {
  const p = {
    ...fresh(),
    stage: 11,
    highest: 11,
    completed: 1,
    result: { kind: 'defeat' },
  }
  const b = new Battle(p)
  assert.equal(p.gold, 0)
  assert.ok(b.choose('farm'))
  assert.equal(p.stage, 9)
  p.ranks.attack = 100
  b.reset()
  for (let i = 0; i < 500 && !p.gold; i++) b.tick(0.033)
  assert.ok(p.gold > 0 && p.exp > 0)
  assert.equal(p.stage, 9)
  assert.ok(!p.chest)
  assert.ok(b.choose('return'))
  assert.equal(p.stage, 11)
})
for (const stage of [10, 20, 30, 40, 50]) {
  test(
    'stage ' +
      stage +
      ' blocks intro damage, gates skills and telegraphs specials',
    () => {
      const p = { ...fresh(), stage, highest: stage, level: 6, auto: true }
      const hits = []
      const b = new Battle(p, (type, data) => {
        if (type === 'strike') hits.push(data)
      })
      const [hero, boss] = b.units
      for (let i = 0; i < 249; i++) {
        b.tick(0.01)
        b.hit(1, 999, true)
        assert.ok(!b.cast('spin'))
      }
      assert.equal(hero.life, hero.hp)
      assert.equal(boss.life, boss.hp)
      assert.equal(hits.length, 0)
      b.order.next = 0
      b.random = () => 0.4
      b.tick(0.02)
      b.tick(0.02)
      assert.equal(b.casting.id, 'blade')
      assert.equal(hits.length, 0)
      p.auto = false
      b.attacks = 2
      b.tick(b.busy)
      b.order.next = 1
      b.tick(0.02)
      assert.ok(b.warning)
      for (let i = 0; i < 91; i++) b.tick(0.01)
      assert.equal(hits.filter((x) => x.special).length, 1)
      assert.ok(!b.warning)
      assert.equal(!!hero.effects.slow, stage === 30)
      assert.equal(!!hero.effects.burn, stage === 40)
      for (let i = 0; i < 560; i++) b.tick(0.01)
      assert.equal(hits.filter((x) => x.burn).length, stage === 40 ? 2 : 0)
      assert.ok(!hero.effects.slow)
    },
  )
}
test('eligibility is consumed on drop and renewed by a successful Rebirth', () => {
  const p = { ...fresh(), stage: 50, highest: 50, completed: 4, reduced: true }
  const b = new Battle(p)
  assert.ok(!b.choose('rebirth'))
  assert.ok(awardChest(p))
  p.completed = 5
  assert.ok(!b.choose('rebirth'))
  assert.ok(openChest(p, () => true))
  assert.ok(b.claim(() => true))
  assert.ok(!awardChest(p))
  const bag = structuredClone(p.bag)
  assert.ok(b.choose('rebirth'))
  assert.deepEqual(p.bag, bag)
  assert.ok(p.reduced)
  assert.deepEqual(p.rewards, { cycle: '1', stages: [] })
  p.stage = p.highest = 50
  assert.ok(awardChest(p))
  assert.ok(!awardChest(p))
})
