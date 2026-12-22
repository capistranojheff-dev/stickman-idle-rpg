import { introDuration } from './bosses.mjs'
import { contact, defeatTime } from './motion.mjs'
import { chapterAt } from './data.mjs'

const key = 'stickman-idle-rpg:audio'
export function preferences(value) {
  const volume = (n, fallback) =>
    Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : fallback
  return {
    music: volume(value?.music, 45),
    effects: volume(value?.effects, 70),
    vibration: value?.vibration === true,
    mute: value?.mute === true,
    voice: volume(value?.voice, 85),
    voices: value?.voices !== false,
    subtitles: value?.subtitles !== false,
  }
}

// Durations in seconds in the single, gapless effects bank.
const actionCues = new Set([
  'swing', 'impact', 'critical', 'spin', 'dash', 'blade', 'chant', 'orb', 'bolt', 'slam',
])
export const cues = {}
let offset = 0
for (const [name, length] of Object.entries({
  step: 0.4,
  swing: 0.2,
  impact: 0.4,
  critical: 0.55,
  spin: 0.7,
  dash: 0.3,
  blade: 0.8,
  roar: 1.4,
  level: 0.8,
  victory: 1.8,
  land: 0.4,
  open: 0.9,
  loot: 0.65,
  epic: 0.85,
  legendary: 1,
  mythic: 0.9,
  chant: 0.35,
  orb: 0.42,
  bolt: 0.3,
  slam: 0.7,
})) {
  cues[name] = { offset, length }
  offset += length
}

export class GameAudio {
  constructor(signal) {
    let saved
    try {
      saved = JSON.parse(localStorage.getItem(key))
    } catch {}
    this.settings = preferences(saved)
    this.voices = new Map()
    this.track = null
    this.warm = new Map()
    this.round()
    for (const name of Object.keys(this.settings)) {
      const input = document.getElementById('sound-' + name)
      if (name === 'vibration' && typeof navigator.vibrate !== 'function') {
        input.disabled = true
        continue
      }
      const property =
        typeof this.settings[name] === 'boolean' ? 'checked' : 'valueAsNumber'
      input[property] = this.settings[name]
      const display = () => {
        if (property === 'valueAsNumber')
          document.getElementById(name + '-value').textContent =
            this.settings[name] + '%'
      }
      display()
      input.addEventListener(
        'input',
        () => {
          this.settings[name] = input[property]
          display()
          this.mix()
          this.unlock()
          try {
            localStorage.setItem(key, JSON.stringify(this.settings))
          } catch {}
        },
        { signal },
      )
    }
    for (const event of [
      'pointerdown',
      'pointerup',
      'touchend',
      'keydown',
      'click',
    ])
      document.addEventListener(
        event,
        (e) => {
          // Touch activation belongs to release. Mouse activation begins on press.
          if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return
          this.unlock()
        },
        {
          capture: true,
          signal,
        },
      )
    signal.addEventListener(
      'abort',
      () => {
        this.select(null)
        this.context?.close().catch(() => {})
      },
      { once: true },
    )
  }
  mix() {
    if (!this.context) return
    for (const name of ['music', 'effects', 'voice']) {
      const off =
        this.settings.mute || (name === 'voice' && !this.settings.voices)
      const level =
        (this.settings[name] / 100) *
        (name === 'music' && this.ducked ? 0.32 : 1)
      const gain = this[name].gain
      gain.cancelScheduledValues(this.context.currentTime)
      if (name === 'music' && !off)
        gain.setTargetAtTime(level, this.context.currentTime, 0.035)
      else gain.value = off ? 0 : level
    }
  }
  duck(active) {
    if (!!this.ducked === active) return
    this.ducked = active
    this.mix()
  }
  unlock() {
    if (document.hidden || this.settings.mute || this.hold) return
    this.paused = false
    if (!this.context) {
      try {
        this.context = new AudioContext({ latencyHint: 'interactive' })
      } catch {
        return
      }
      for (const name of ['music', 'effects', 'voice']) {
        this[name] = this.context.createGain()
        this[name].connect(this.context.destination)
      }
      this.music.gain.value = 0
      this.mix()
    }
    if (this.failed) this.select(null)
    if (this.context.state !== 'running') {
      // A policy-blocked resume can stay pending until user activation.
      // Retry on gestures without constructing a second mixer.
      this.resume()
    }
    if (this.battle) this.score(this.battle)
    if (
      !this.bank &&
      !this.loading &&
      (this.settings.effects || this.settings.music)
    ) {
      this.loading = true
      this.load('effects')
        .then((bank) => {
          this.bank = bank
        })
        .catch(() => {})
        .finally(() => {
          this.loading = false
        })
    }
  }
  // Start fetching the current scene before requesting autoplay.
  prime(battle) {
    this.battle = battle
    const previous = this.warm
    this.warm = new Map()
    if (this.context || this.settings.mute || document.hidden) return
    const preload = (name, priority = 'auto') => {
      this.warm.set(
        name,
        previous.get(name) ??
          this.fetchBytes(name, undefined, priority).catch(() => null),
      )
    }
    const track = this.currentTrack(battle)
    if (track) preload(track, 'high')
    if (this.settings.effects || this.settings.music) preload('effects')
    if (this.settings.voice && this.settings.voices) {
      if (battle.intro > 0.55)
        preload('voice/' + chapterAt(battle.player.stage).scene)
      preload('voice/hero')
    }
  }
  async fetchBytes(name, signal, priority = 'auto') {
    const url = new URL('../assets/audio/' + name + '.ogg', import.meta.url)
    url.search = new URL(import.meta.url).search
    const response = await fetch(url, {
      signal,
      priority,
      cache: 'force-cache',
    })
    if (!response.ok) throw new Error('Audio unavailable')
    return response.arrayBuffer()
  }
  async load(name, signal) {
    const pending = this.warm.get(name)
    this.warm.delete(name)
    const bytes = (await pending) ?? (await this.fetchBytes(name, signal))
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
    return this.context.decodeAudioData(bytes)
  }
  pause() {
    this.paused = true
    // A fast app switch may restore visibility before suspend resolves.
    this.context
      ?.suspend()
      .then(() => {
        if (!this.paused && !this.settings.mute) this.resume()
      })
      .catch(() => {})
  }
  resume() {
    if (this.context && this.context.state !== 'running' && !document.hidden)
      this.context.resume().catch(() => {})
  }
  select(track) {
    if (this.track === track) return
    this.failed = false
    this.request?.abort()
    this.loop?.stop()
    this.loop = null
    this.track = track
    if (!track) return
    this.request = new AbortController()
    const { signal } = this.request
    this.load(track, signal)
      .then((buffer) => {
        if (signal.aborted) return
        const source = this.context.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.connect(this.music)
        source.start()
        this.loop = source
      })
      .catch(() => {
        // Retry only on a later interaction, never every animation frame.
        if (!signal.aborted) this.failed = true
      })
  }
  play(name) {
    const music = name === 'victory'
    if (
      !this.bank ||
      this.context.state !== 'running' ||
      this.settings.mute ||
      !this.settings[music ? 'music' : 'effects']
    )
      return
    const { offset, length } = cues[name]
    const now = this.context.currentTime
    const previous = this.voices.get(name)
    if (previous && now - previous.time < 0.08) return
    previous?.source.stop()
    if (this.voices.size >= 6 && !previous) {
      const [oldest, voice] = this.voices.entries().next().value
      voice.source.stop()
      this.voices.delete(oldest)
    }
    const source = this.context.createBufferSource()
    source.buffer = this.bank
    source.connect(music ? this.music : this.effects)
    this.voices.set(name, { source, time: now })
    source.onended = () => {
      if (this.voices.get(name)?.source === source) this.voices.delete(name)
    }
    source.start(now, offset, name === 'step' ? 0.18 : length)
  }
  round() {
    this.phase = [0, 0]
    this.intro = introDuration
    this.age = 0
    this.foot = null
  }
  pulse(ms) {
    if (this.settings?.vibration && !document.hidden) navigator.vibrate?.(ms)
  }
  event(type, data) {
    if (type === 'round') {
      this.round()
      if (data.levelUp) this.play('level')
    } else if (type === 'turn') {
      for (const [name, voice] of this.voices)
        if (actionCues.has(name)) voice.source.stop()
    } else if (type === 'cast') this.play(data.skill.id)
    else if (type === 'projectile')
      this.play(['fire', 'ice'].includes(data.kind) ? 'orb' : data.kind)
    else if (type === 'strike' && !data.burn) {
      const blade = data.skill?.id === 'blade'
      if (blade) this.play('slam')
      if (blade || data.special || data.critical)
        this.pulse(blade ? 75 : data.special ? 48 : 28)
      this.play(data.critical ? 'critical' : 'impact')
    }
  }
  currentTrack(battle) {
    const p = battle.player

    const [hero, enemy] = battle.units
    const stopped =
      p.result || p.chest || !hero.life || (enemy.boss && !enemy.life)
    if (stopped) return null
    const name = enemy.boss ? 'boss' : chapterAt(p.stage).scene
    if ((!this.settings.music || this.settings.mute) && this.track !== name)
      return null
    return name
  }
  score(battle) {
    if (this.context) this.select(this.currentTrack(battle))
  }
  frame(battle, view, time) {
    this.score(battle)
    if (
      view.boss &&
      this.intro > introDuration - 0.55 &&
      battle.intro <= introDuration - 0.55 &&
      battle.intro > 0.55
    )
      this.play('roar')
    this.intro = battle.intro
    if (view.dead === 1 && view.boss) {
      if (this.age < defeatTime && view.age >= defeatTime) {
        this.play('victory')
        this.onVictory?.()
      }
      this.age = view.age
    }
    for (let i = 0; i < 2; i++) {
      const phase = view.phase[i]
      if (
        view.dead < 0 &&
        battle.action?.i === i &&
        !battle.action.done &&
        (i ? !view.shot : !battle.casting) &&
        this.phase[i] < contact * 0.34 &&
        phase >= contact * 0.34 &&
        phase <= contact
      ) {
        this.play('swing')
        if (!i) this.onSwing?.()
      }
      this.phase[i] = phase
    }
    // Feet touch down at zero crossings of the walking pose.
    const foot = Math.floor((time * 15) / Math.PI)
    if (
      this.foot !== null &&
      foot !== this.foot &&
      (battle.entry === 'approach' ||
        view.travel > 0 ||
        (battle.intro > 0.55 && battle.intro < 1.8))
    )
      this.play('step')
    this.foot = foot
  }
}
