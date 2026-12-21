import { chapterAt } from './data.mjs'

// Consecutive takes in the mono hero bank, with boundaries in seconds.
const takes = [
  ['spin', 0.0, 'Whirlwind Slash!'],
  ['dash', 0.967958, 'Shadow Dash!'],
  ['blade', 1.757792, 'Divine Blade!'],
  ['victory', 4.250458, 'YEAHHH! We did it!'],
  ['defeat', 5.844917, "I'll come back stronger!"],
  ['rebirth', 7.156, 'A new adventure begins!'],
  ['reply', 8.534708, 'Bring it on!'],
  ['spin2', 9.325792, 'Whirlwind Slash!'],
  ['dash2', 10.438292, 'Shadow Dash!'],
  ['blade2', 11.281833, 'Divine Blade!'],
  ['hah', 13.723208, 'Hah!'],
  ['yah', 14.144833, 'Yah!'],
  ['hyah', 14.592, 'Hyaaah!'],
  ['ugh', 15.020875, 'Ugh!'],
  ['argh', 15.441, 'Argh!'],
  ['aaagh', 15.905792, 'Aaagh!'],
  ['victory2', 16.579667, 'We won! Onward!'],
  ['victory3', 17.54975, 'Yes! Another victory!'],
]
export const heroLines = Object.fromEntries(
  takes.map(([id, offset, text], i) => [
    id,
    { offset, text, duration: (takes[i + 1]?.[1] ?? 18.713125) - offset },
  ]),
)
export const challenges = {
  forest: ['You dare enter my kingdom, little warrior?', 3.95],
  castle: ['Your journey ends here!', 1.9],
  ice: ['I shall freeze your very soul!', 2.4],
  fire: ['Everything shall burn!', 1.7],
  void: ['Even the gods fear my power. What hope do you have?', 3.85],
}

export class Dialogue {
  constructor(sound, battle, signal) {
    this.sound = sound
    this.battle = battle
    this.caption = document.getElementById('speech')
    this.skip = document.getElementById('skipIntro')
    this.skip.addEventListener('click', () => this.finishIntro(), { signal })
    this.wins = 0
    this.calls = []
    this.alternates = new Set()
    this.gruntWait = 0
    this.reactionWait = 0
    this.rotation = { attack: 0, hurt: 0 }
    this.lastReaction = null
    this.reset()
  }
  reset(automatic = false) {
    // A stage change or defeat overlay can arrive before the last syllable.
    // Let the current take finish, but keep result controls unobstructed.
    if (!automatic || this.battle.intro) {
      this.calls.length = 0
      this.stop()
    } else if (this.battle.player.result || this.battle.intro)
      this.caption.hidden = true
    this.turn = null
    this.skip.hidden = this.battle.intro <= 0.55
    if (this.heroFailed) {
      this.heroFailed = false
      this.heroRequest = null
    }
    if (!this.battle.intro) this.releaseBoss()
  }
  releaseBoss() {
    this.request?.abort()
    this.request = null
    this.boss = null
    this.scene = null
  }
  get audible() {
    const { context, settings } = this.sound
    return (
      context?.state === 'running' &&
      settings.voices &&
      settings.voice > 0 &&
      !settings.mute
    )
  }
  prepare() {
    const { settings, context } = this.sound
    if (!context || settings.mute || !settings.voices || !settings.voice) return
    if (!this.heroRequest) {
      this.heroRequest = this.sound
        .load('voice/hero')
        .then((buffer) => {
          this.hero = buffer
        })
        .catch(() => {
          this.heroFailed = true
        })
    }
    if (this.battle.intro <= 0.55) return
    const scene = chapterAt(this.battle.player.stage).scene
    if (this.scene === scene || !challenges[scene]) return
    this.releaseBoss()
    this.scene = scene
    this.request = new AbortController()
    const { signal } = this.request
    this.sound
      .load('voice/' + scene, signal)
      .then((buffer) => {
        if (!signal.aborted) this.boss = buffer
      })
      .catch(() => {})
  }
  stop() {
    this.source?.stop()
    this.source = null
    this.sound.duck(false)
    this.line = null
    this.isReaction = false
    this.caption.hidden = true
  }
  say(id, reaction = false) {
    this.stop()
    if (!reaction && !/^(spin|blade|dash)/.test(id)) this.calls.length = 0
    this.isReaction = reaction
    const chapter = chapterAt(this.battle.player.stage)
    const boss = id === 'boss'
    const [text, duration] = challenges[chapter.scene] ?? []
    this.line = boss ? { text, duration, offset: 0 } : heroLines[id]
    this.caption.textContent =
      (boss ? chapter.lord : 'Hero') + ' · ' + this.line.text
    this.caption.hidden =
      (!!this.battle.active && !!this.battle.casting) ||
      reaction ||
      !this.sound.settings.subtitles
    this.age = 0
    this.spoken = false
    this.tryPlay()
  }
  tryPlay() {
    // A challenge can wait briefly for the first tap or a slow download.
    // Never replay a combat call after its animation.
    if (
      this.spoken ||
      !this.audible ||
      this.age >
        (this.turn === 'boss'
          ? 1.5
          : this.isReaction
            ? 0.25
            : this.line.duration)
    )
      return
    const buffer = this.turn === 'boss' ? this.boss : this.hero
    if (!buffer) return
    const source = this.sound.context.createBufferSource()
    source.buffer = buffer
    source.connect(this.sound.voice)
    this.source = source
    this.age = 0
    this.spoken = true
    if (!this.isReaction) this.sound.duck(true)
    source.onended = () => {
      if (this.source !== source) return
      this.source = null
      this.sound.duck(false)
    }
    source.start(0, this.line.offset, this.line.duration)
  }
  react(kind) {
    if (
      !this.audible ||
      !this.hero ||
      this.line ||
      this.turn ||
      this.reactionWait > 0 ||
      this.gruntWait > 0
    )
      return
    const variants =
      kind === 'attack' ? ['hah', 'yah', 'hyah'] : ['ugh', 'argh', 'aaagh']
    // Alternate opportunities so a faster sword cannot starve pain reactions.
    if (kind === this.lastReaction && this.reactionWait > -1.5) return
    this.lastReaction = kind
    this.say(variants[this.rotation[kind]++ % variants.length], true)
    this.reactionWait = 2.6
  }
  victory() {
    this.say(['victory', 'victory2', 'victory3'][this.wins++ % 3])
  }
  skill(id) {
    if (this.turn || (!this.audible && !this.sound.settings.subtitles)) return
    const alt = this.alternates.has(id)
    const take = alt ? id + '2' : id
    if (this.line && !this.isReaction) this.calls.push(take)
    else this.say(take)
    if (alt) this.alternates.delete(id)
    else this.alternates.add(id)
    this.gruntWait = 2
  }
  finishIntro() {
    if (this.battle.intro <= 0.55) return
    this.stop()
    this.turn = null
    this.skip.hidden = true
    this.releaseBoss()
    this.sound.voices.get('roar')?.source.stop()
    this.battle.startFightCue()
  }
  // Hold the final cinematic frame with the combat engine's intro gate still closed.
  tick(dt) {
    this.prepare()
    this.reactionWait = Math.max(-2, this.reactionWait - dt)
    this.gruntWait = Math.max(0, this.gruntWait - dt)
    if (this.line) {
      this.age += dt
      const visible =
        !this.isReaction &&
        !(this.battle.active && this.battle.casting) &&
        this.sound.settings.subtitles &&
        (!this.battle.intro || this.turn) &&
        (!this.battle.player.result || this.battle.player.chest)
      if (this.caption.hidden === Boolean(visible))
        this.caption.hidden = !visible
      if (!this.audible && this.source) this.source.stop()
      this.tryPlay()
      const hold = this.turn === 'reply' ? 1.15 : this.line.duration
      if (this.age >= hold && (!this.source || this.age > hold + 0.5)) {
        if (this.turn === 'boss') {
          this.turn = 'reply'
          this.say('reply')
        } else if (this.turn === 'reply') {
          this.finishIntro()
          return true
        } else if (this.calls.length) this.say(this.calls.shift())
        else this.stop()
      }
    }
    if (this.turn) return true
    const intro = this.battle.intro
    if (intro > 0.55 && intro - dt <= 0.55) {
      if (
        !challenges[chapterAt(this.battle.player.stage).scene] ||
        (!this.audible && !this.sound.settings.subtitles)
      ) {
        this.finishIntro()
      } else {
        this.turn = 'boss'
        this.say('boss')
      }
      return true
    }
    return false
  }
}
