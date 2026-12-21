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

test('preloading preserves the displayed scene until the last sprite decodes', async (t) => {
  const { preloadChapter } = await import('../js/cartoon.mjs')
  let release
  const gate = new Promise((resolve) => (release = resolve))
  const loaded = []
  globalThis.Image = class {
    async decode() {
      loaded.push(this.src.pathname)
      if (this.src.pathname.endsWith('unit-castle.webp')) await gate
    }
  }
  t.after(() => {
    releaseArt()
    delete globalThis.Image
  })
  const first = chapterArt('forest')
  await first
  preloadChapter('castle')
  preloadChapter('castle')
  assert.equal(chapterArt('forest'), first)
  assert.equal(loaded.length, 7)
  let swapped = false
  const next = chapterArt('castle').then(() => (swapped = true))
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(swapped, false)
  release()
  await next
  assert.ok(swapped)
  assert.equal(loaded.length, 7)
})

test('the sword holds for 1.5 seconds before the chest can drop', async () => {
  const { defeatTime, raisedAt } = await import('../js/motion.mjs')
  const { dropStart, landing } = await import('../js/treasure-art.mjs')
  assert.ok(raisedAt > defeatTime)
  assert.equal(dropStart - raisedAt, 1.5)
  assert.ok(landing > dropStart)
})

test('HTML, module graph, stylesheet and CSS artwork share one release', async () => {
  const html = await readFile('index.html', 'utf8')
  const css = await readFile('style.css', 'utf8')
  const version = html.match(/name="version" content="([^"]+)"/)[1]
  const tag = version.replaceAll('.', '')
  assert.ok(html.includes('Version ' + version + '<'))
  assert.ok(html.includes('style.css?v=' + tag + '"'))
  const { readdir } = await import('node:fs/promises')
  for (const file of await readdir('js')) {
    if (file.endsWith('.mjs'))
      assert.ok(html.includes('js/' + file + '?v=' + tag + '"'), file)
  }
  for (const [, query] of css.matchAll(/\.webp([^)'"]*)/g))
    assert.equal(query, '?v=' + tag)
})
