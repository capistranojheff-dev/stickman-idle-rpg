import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Dialogue, heroLines, challenges } from '../js/dialogue.mjs'
import { Battle } from '../js/combat.mjs'
import { fresh } from '../js/progression.mjs'
import { preferences } from '../js/audio.mjs'
import { chapters } from '../js/data.mjs'
import { defeatTime, victoryEnd } from '../js/motion.mjs'

function setup(t, stage = 10) {
  const skip = new EventTarget(),
    caption = {}
  globalThis.document = {
    getElementById: (id) => (id === 'speech' ? caption : skip),
  }
  t.after(() => {
    delete globalThis.document
  })
  const battle = new Battle({
    ...fresh(),
    stage,
    highest: stage,
    level: 7,
    auto: true,
  })
  const sound = { settings: preferences(), voices: new Map(), duck() {} }
  const dialogue = new Dialogue(sound, battle, new AbortController().signal)
  function tick() {
    if (!dialogue.tick(0.05)) battle.tick(0.05)
  }
  return { battle, dialogue, skip, caption, sound, tick }
}

test('all challenges and the reply hold combat through FIGHT even before audio unlock', (t) => {
  for (let i = 0; i < chapters.length; i++) {
    const { battle, dialogue, caption, tick } = setup(t, (i + 1) * 10)
    const states = new Set()
    for (let frame = 0; frame < 180 && battle.intro; frame++) {
      assert.ok(!battle.cast('spin'))
      if (dialogue.turn) states.add(caption.textContent)
      if (battle.intro <= 0.55) states.add('FIGHT')
      tick()
    }
    assert.deepEqual(
      [...states],
      [
        chapters[i].lord + ' · ' + challenges[chapters[i].scene][0],
        'Hero · Bring it on!',
        'FIGHT',
      ],
    )
    assert.equal(battle.intro, 0)
    assert.ok(
      battle.units.every((u) => u.life === u.hp && u.cooldown === u.interval),
    )
    battle.order.next = 0
    tick()
    assert.equal(battle.casting.id, 'blade')
  }
})

test('skip cancels dialogue and keeps the final cue unskippable', (t) => {
  const { battle, skip, dialogue, caption, tick } = setup(t)
  for (let i = 0; i < 45; i++) tick()
  assert.equal(dialogue.turn, 'boss')
  skip.dispatchEvent(new Event('click'))
  assert.ok(skip.hidden && caption.hidden)
  assert.equal(battle.intro, 0.55)
  tick()
  skip.dispatchEvent(new Event('click'))
  assert.equal(battle.intro, 0.5)
  assert.ok(!battle.active)
})

test('muted voices leave captions enabled, skills alternate and cannot stack', (t) => {
  const { dialogue, sound, caption, tick } = setup(t, 1)
  sound.settings.mute = true
  dialogue.skill('spin')
  dialogue.skill('dash')
  assert.equal(dialogue.line, heroLines.spin)
  assert.ok(!caption.hidden)
  for (let i = 0; i < 21; i++) tick()
  assert.equal(dialogue.line, heroLines.dash)
  for (let i = 0; i < 50; i++) tick()
  dialogue.skill('spin')
  assert.equal(dialogue.line, heroLines.spin2)
  dialogue.say('victory')
  assert.equal(dialogue.line, heroLines.victory)
  assert.ok(dialogue.line.duration < victoryEnd - defeatTime)
})

test('voice preferences survive reload with previous sound levels', () => {
  const settings = {
    vibration: false,
    music: 20,
    effects: 43,
    voice: 0,
    voices: false,
    subtitles: true,
    mute: false,
  }
  assert.deepEqual(preferences(JSON.parse(JSON.stringify(settings))), settings)
})
test('compressed speech matches the cue bank and fits each challenge', async () => {
  for (const name of ['hero', ...Object.keys(challenges)]) {
    const file = await readFile('assets/audio/voice/' + name + '.ogg')
    const duration =
      Number(file.readBigUInt64LE(file.lastIndexOf('OggS') + 6)) / 24000
    assert.ok(duration > 0.5)
    if (name === 'hero')
      assert.ok(
        Math.abs(
          duration -
            Object.values(heroLines).reduce(
              (sum, take) => sum + take.duration,
              0,
            ),
        ) < 0.001,
      )
    else assert.ok(duration <= challenges[name][1])
  }
})

test('automatic transitions let a call finish without covering defeat controls', (t) => {
  const { dialogue, battle, caption, tick } = setup(t, 1)
  dialogue.say('defeat')
  battle.player.result = { kind: 'defeat' }
  dialogue.reset(true)
  tick()
  assert.equal(dialogue.line, heroLines.defeat)
  assert.ok(caption.hidden)
  for (let i = 0; i < 30; i++) tick()
  assert.equal(dialogue.line, null)
})

test('grunts rotate, share a rate limit, and yield to skills and victory', (t) => {
  const { sound, dialogue, caption } = setup(t, 1)
  const active = new Set()
  sound.context = {
    state: 'running',
    createBufferSource: () => ({
      connect() {},
      start() {
        active.add(this)
      },
      stop() {
        active.delete(this)
      },
    }),
  }
  dialogue.hero = {}
  dialogue.heroRequest = Promise.resolve()
  dialogue.react('attack')
  assert.equal(dialogue.line, heroLines.hah)
  assert.ok(caption.hidden)
  dialogue.tick(1.1)
  dialogue.react('hurt')
  assert.equal(dialogue.line, null)
  dialogue.tick(2.2)
  dialogue.react('hurt')
  assert.equal(dialogue.line, heroLines.ugh)
  dialogue.skill('dash')
  assert.equal(dialogue.line.text, 'Shadow Dash!')
  dialogue.react('attack')
  assert.equal(dialogue.line, heroLines.dash)
  dialogue.say('victory')
  assert.equal(dialogue.line.text, 'YEAHHH! We did it!')
  assert.equal(active.size, 1)
  dialogue.tick(5)
  dialogue.react('attack')
  assert.equal(dialogue.line, heroLines.yah)
})

test('three consecutive casts serialize their compressed takes without a cooldown', (t) => {
  const { dialogue, sound } = setup(t, 1)
  const offsets = []
  sound.context = {
    state: 'running',
    createBufferSource: () => ({
      connect() {},
      start(_, offset) {
        offsets.push(offset)
      },
      stop() {},
    }),
  }
  dialogue.hero = {}
  dialogue.heroRequest = Promise.resolve()
  dialogue.skill('spin')
  dialogue.tick(0.55)
  dialogue.skill('dash')
  dialogue.tick(0.36)
  dialogue.skill('blade')
  for (const line of [heroLines.spin, heroLines.dash, heroLines.blade]) {
    assert.equal(dialogue.line, line)
    dialogue.source.onended()
    dialogue.tick(line.duration)
  }
  assert.deepEqual(offsets, [
    heroLines.spin.offset,
    heroLines.dash.offset,
    heroLines.blade.offset,
  ])
  assert.equal(dialogue.line, null)
})

test('victory takes rotate and fit the existing celebration window', (t) => {
  const { dialogue } = setup(t, 1)
  for (const id of ['victory', 'victory2', 'victory3', 'victory']) {
    dialogue.victory()
    assert.equal(dialogue.line, heroLines[id])
    assert.ok(dialogue.line.duration < victoryEnd - defeatTime)
  }
})
