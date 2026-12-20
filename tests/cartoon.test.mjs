import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chapterArt, releaseArt } from '../js/cartoon.mjs'
import { fresh, rebirth } from '../js/progression.mjs'
import { save, load } from '../js/save.mjs'

test('the forest shares its decoded sheets and releases them between chapters', async (t) => {
  let count = 0
  globalThis.Image = class {
    async decode() {
      count++
      const bytes = await readFile(this.src)
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
      assert.ok(bytes.length < 160000)
    }
  }
  t.after(() => {
    releaseArt()
    delete globalThis.Image
  })
  const pending = chapterArt('forest')
  assert.equal(chapterArt('forest'), pending)
  const art = await pending
  assert.equal(art.length, 3)
  assert.equal(count, 5)
  for (const scene of ['castle', 'ice', 'fire', 'void']) {
    const [shared, bg, boss] = await chapterArt(scene)
    assert.equal(shared, art[0])
    assert.ok(bg.src.pathname.endsWith('/' + scene + '.webp'))
    assert.ok(boss.src.pathname.endsWith('/unit-' + scene + '.webp'))
  }
  releaseArt()
  assert.notEqual(await chapterArt('forest'), art)
  assert.equal(count, 18)
})
test('graphics preferences survive save, reload and Rebirth without consuming gear', (t) => {
  let raw
  globalThis.localStorage = {
    getItem: () => raw,
    setItem: (_, value) => (raw = value),
  }
  t.after(() => {
    delete globalThis.localStorage
  })
  const p = {
    ...fresh(),
    highest: 50,
    stage: 50,
    completed: 5,
    classic: true,
    graphics: 'High',
  }
  assert.ok(save(p, 1))
  const q = load(1).player
  assert.ok(rebirth(q))
  assert.equal(q.graphics, 'High')
  assert.equal(q.classic, true)
  assert.deepEqual(q.bag, p.bag)
})
