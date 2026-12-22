import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GameAudio, preferences, cues } from '../js/audio.mjs'
import { chapters } from '../js/data.mjs'
import { defeatTime, victoryEnd } from '../js/motion.mjs'

test('preferences validate independently of the player save', () => {
  const speech = { vibration: false, voice: 85, voices: true, subtitles: true }
  assert.deepEqual(preferences(null), {
    music: 45,
    effects: 70,
    mute: false,
    ...speech,
  })
  assert.deepEqual(preferences({ music: -1, effects: 110, mute: true }), {
    ...speech,
    music: 0,
    effects: 100,
    mute: true,
  })
  assert.deepEqual(preferences({ music: '10', effects: 0, mute: 'true' }), {
    ...speech,
    music: 45,
    effects: 0,
    mute: false,
  })
})
test('each scene and boss has compressed local audio and the effects fit in their bank', async () => {
  for (const scene of [...chapters.map((c) => c.scene), 'boss', 'effects']) {
    const bytes = await readFile('assets/audio/' + scene + '.ogg')
    assert.equal(bytes.toString('ascii', 0, 4), 'OggS')
    assert.ok(bytes.length < 110000)
    const duration =
      Number(bytes.readBigUInt64LE(bytes.lastIndexOf('OggS') + 6)) / 24000
    if (scene === 'effects')
      assert.ok(
        Math.abs(
          duration - Object.values(cues).reduce((a, c) => a + c.length, 0),
        ) < 0.001,
      )
    else assert.ok(duration >= 12)
  }
  assert.ok(Math.abs(cues.victory.length - (victoryEnd - defeatTime)) < 1e-9)
})

function mixer() {
  const starts = []
  const context = {
    state: 'running',
    currentTime: 0,
    createBufferSource() {
      return {
        connect(bus) {
          this.bus = bus
        },
        start(...args) {
          this.args = args
          starts.push(this)
        },
        stop() {
          this.stopped = true
        },
      }
    },
  }
  const audio = Object.assign(Object.create(GameAudio.prototype), {
    context,
    settings: preferences(),
    bank: {},
    music: {},
    effects: {},
    voices: new Map(),
  })
  audio.round()
  return { audio, starts }
}
test('only the current score can start after slow decodes and repeated selections', async () => {
  const { audio, starts } = mixer()
  const loads = []
  audio.load = (name) =>
    new Promise((resolve) => loads.push(() => resolve(name)))
  audio.select('forest')
  audio.select('boss')
  audio.select('boss')
  assert.equal(loads.length, 2)
  loads[1]()
  loads[0]()
  await Promise.resolve()
  assert.equal(starts.length, 1)
  assert.ok(starts[0].loop)
  assert.equal(starts[0].buffer, 'boss')
  audio.select(null)
  assert.ok(starts[0].stopped)
})
test('one voice per cue, six total, independent music and effects controls', () => {
  const { audio, starts } = mixer()
  audio.play('impact')
  audio.play('impact')
  assert.equal(starts.length, 1)
  assert.equal(starts[0].bus, audio.effects)
  audio.context.currentTime += 0.2
  audio.play('impact')
  assert.ok(starts[0].stopped)
  starts[0].onended()
  assert.equal(audio.voices.size, 1)
  audio.settings.effects = 0
  audio.play('dash')
  audio.play('victory')
  assert.equal(starts.length, 3)
  assert.equal(starts[2].bus, audio.music)
  audio.settings.mute = true
  audio.play('victory')
  assert.equal(starts.length, 3)
  audio.settings = preferences()
  for (const id of Object.keys(cues)) audio.play(id)
  assert.equal(audio.voices.size, 6)
  assert.equal(starts.filter((s) => !s.stopped).length, 6)
})
test('animation edges trigger one roar, swing, impact and celebration without replay on held frames', () => {
  const { audio } = mixer()
  const heard = []
  audio.play = (n) => heard.push(n)
  audio.score = () => {}
  const view = { boss: true, dead: -1, phase: [0, 0] }
  const battle = { intro: 1.9, action: { i: 0 } }
  const draw = () => audio.frame(battle, view, 0)
  draw()
  draw()
  battle.intro = 0
  view.phase[0] = 0.2
  draw()
  draw()
  audio.event('strike', { critical: true })
  view.dead = 1
  view.age = defeatTime - 0.01
  draw()
  assert.deepEqual(heard, ['roar', 'swing', 'critical'])
  view.age = defeatTime
  draw()
  draw()
  view.age = victoryEnd
  draw()
  assert.deepEqual(heard, ['roar', 'swing', 'critical', 'victory'])
})

test('preparing a chapter reuses compressed data without starting playback', async (t) => {
  const { audio, starts } = mixer()
  const ctx = audio.context
  audio.context = null
  audio.warm = new Map()
  globalThis.document = { hidden: false }
  t.after(() => delete globalThis.document)
  const fetched = []
  audio.fetchBytes = async (name, signal, priority) => {
    fetched.push([name, priority])
    return name
  }
  const battle = {
    player: { stage: 1 },
    units: [{ life: 1 }, { life: 1 }],
    intro: 0,
  }
  audio.prime(battle)
  audio.prime(battle)
  assert.deepEqual(fetched, [
    ['forest', 'high'],
    ['effects', 'auto'],
    ['voice/hero', 'auto'],
  ])
  assert.equal(starts.length, 0)
  assert.equal(audio.context, null)
  battle.units[1].boss = true
  battle.intro = 2.5
  audio.prime(battle)
  assert.deepEqual(fetched.slice(3), [
    ['boss', 'high'],
    ['voice/forest', 'auto'],
  ])
  assert.equal(audio.warm.has('forest'), false)
  audio.context = ctx
  ctx.decodeAudioData = async (x) => x
  assert.equal(await audio.load('boss'), 'boss')
  assert.equal(fetched.length, 5)
})

test('an immediate return from background recovers a late suspend without duplicating playback', async (t) => {
  const { audio } = mixer()
  globalThis.document = { hidden: true }
  t.after(() => delete globalThis.document)
  let resumes = 0
  audio.context.state = 'running'
  audio.context.suspend = async () => {
    await Promise.resolve()
    audio.context.state = 'suspended'
  }
  audio.context.resume = async () => {
    resumes++
    audio.context.state = 'running'
  }
  audio.pause()
  document.hidden = false
  audio.unlock()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(resumes, 1)
  assert.equal(audio.context.state, 'running')
  audio.unlock()
  assert.equal(resumes, 1)
})

test('handoff stops stale attack cues without cutting a level reward', () => {
  const { audio, starts } = mixer()
  audio.play('spin')
  audio.play('impact')
  audio.play('level')
  audio.event('turn', {})
  assert.ok(starts[0].stopped && starts[1].stopped)
  assert.ok(!starts[2].stopped)
})
