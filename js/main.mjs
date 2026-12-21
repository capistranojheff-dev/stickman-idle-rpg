import { Dialogue } from './dialogue.mjs'
import { GameAudio } from './audio.mjs'
import { chapterAt, lastStage } from './data.mjs'
import { preloadChapter } from './cartoon.mjs'
import { treasure } from './treasure.mjs'
import { initScreens } from './screens.mjs'
import { creditGold } from './currency.mjs'
import { initSkillBar } from './skillbar.mjs'
import { Battle } from './combat.mjs'
import { Renderer } from './render.mjs'
import { initUI } from './ui.mjs'
import { load, save, earnings } from './save.mjs'

const view = new Renderer(document.querySelector('canvas'))
const toast = document.getElementById('toast')
const controller = new AbortController()
const { signal } = controller
const sound = new GameAudio(signal)
const session = {}
const state = load(Date.now(), session)
let lastLevel = state.player.level
let pausedAt = null
let messageTime = 0,
  elapsed = 0,
  last = 0,
  nextDraw = 0,
  frame = 0,
  sinceSave = 0,
  active = false
function message(text) {
  toast.textContent = text
  messageTime = 2.25
}
function persist() {
  if (state.readOnly || !save(battle.player, Date.now(), session)) {
    message('Saving unavailable')
    return false
  }
  sinceSave = 0
  return true
}
const battle = new Battle(state.player, (type, data) => {
  sound.event(type, data)
  if (type === 'projectile') return
  if (type === 'round') {
    if (!sound.context) sound.prime(battle)
    dialogue.reset(
      Boolean(data.reward || battle.player.result?.kind === 'defeat'),
    )
  }
  if (type === 'strike' && data.i === 1 && !data.burn && battle.units[0].life)
    dialogue.react('hurt')
  if (type === 'cast') dialogue.skill(data.skill.id)
  if (type === 'death' && data.i === 0) dialogue.say('defeat')
  if (type === 'strike' && battle.player.level > lastLevel) sound.play('level')
  lastLevel = battle.player.level
  if (type !== 'status') view.event(type, data)
  if (
    type === 'cast' ||
    (type === 'strike' && (battle.player.chest || battle.player.result))
  )
    persist()
  if (type === 'round' || (type === 'strike' && battle.player.chest)) {
    drop.sync()
    screens.round()
  }
  if (type === 'round') {
    const r = data.reward
    toast.textContent = ''
    if (r && !battle.player.result) {
      const prefix = data.levelUp ? 'Level up!  ' : ''
      message(prefix + '+' + r.gold + ' Gold   +' + r.exp + ' EXP')
    }
    persist()
  }
  if (type !== 'death') update()
})
const dialogue = new Dialogue(sound, battle, signal)
sound.onSwing = () => dialogue.react('attack')
sound.onVictory = () => dialogue.say('victory')
const effects = document.getElementById('effects')
const graphics = document.getElementById('graphics')
const quality = document.getElementById('quality')
const classic = document.getElementById('classic')
const player = state.player
quality.value = player.reduced
  ? 'Low'
  : player.graphics === 'High'
    ? 'High'
    : 'Medium'
classic.checked = !!player.classic
function labelGraphics() {
  effects.title = 'Audio and graphics · ' + quality.value
}
labelGraphics()
effects.addEventListener('click', () => graphics.showModal(), { signal })
graphics.addEventListener(
  'close',
  () => {
    player.graphics = quality.value
    player.reduced = quality.value === 'Low'
    player.classic = classic.checked
    labelGraphics()
    persist()
    view.resize(battle)
  },
  { signal },
)
const updateSkills = initSkillBar(battle, persist, signal)
const updateUI = initUI(
  battle,
  (key) => {
    if (!battle.upgrade(key)) return
    update()
    persist()
  },
  signal,
)
for (const action of ['next', 'farm', 'retry', 'return']) {
  document
    .getElementById(action)
    .addEventListener('click', () => battle.choose(action), { signal })
}
function update() {
  updateUI()
  const p = battle.player
  if (!p.classic && p.result?.kind === 'clear' && p.stage < lastStage) {
    // Warm only the next scene during the victory and chest sequence.
    preloadChapter(chapterAt(p.stage + 1).scene)
  }
  view.setWeapon(battle.player.bag)
  drop.refreshSpace()
}
const screens = initScreens(battle, update, persist, signal)
const drop = treasure(battle, view, persist, screens, signal, sound)
const confirmation = document.getElementById('confirmRebirth')
for (const id of ['rebirth', 'rebirthMenu']) {
  document.getElementById(id).addEventListener(
    'click',
    () => {
      const count = BigInt(battle.player.lifetime.rebirths)
      const before = count * 10n
      const after = before + 10n
      document.getElementById('bonusPreview').textContent =
        `Rebirth ${count + 1n} · Permanent bonuses\nATK +${before}% → +${after}%\nMax HP +${before}% → +${after}%\nEnemies gain 6% base ATK and HP per cycle.`
      confirmation.returnValue = 'cancel'
      confirmation.showModal()
    },
    { signal },
  )
}
confirmation.addEventListener(
  'close',
  () => {
    if (confirmation.returnValue === 'confirm' && battle.choose('rebirth'))
      dialogue.say('rebirth')
  },
  { signal },
)
function loop(now) {
  frame = requestAnimationFrame(loop)
  if (now + 1 < nextDraw) return
  const budget = 1000 / (player.graphics === 'High' ? 60 : 30)
  nextDraw = Math.max(now + budget * 0.5, nextDraw + budget)
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  elapsed += dt
  sinceSave += dt
  if (messageTime > 0 && (messageTime -= dt) <= 0) toast.textContent = ''
  if (confirmation.open || graphics.open) return sound.score(battle)
  if (!view.ready(battle, now)) return
  if (!dialogue.tick(dt)) battle.tick(dt)
  updateSkills()
  if (!drop.revealed && (!battle.player.result || battle.player.chest)) {
    view.draw(battle, elapsed, dt)
    drop.draw(dt)
  }
  sound.frame(battle, view, elapsed)
  if (sinceSave >= 10) persist()
}
function pause() {
  if (!active) return
  active = false
  sound.pause()
  pausedAt = Date.now()
  cancelAnimationFrame(frame)
  persist()
}
function resume() {
  if (active || document.hidden) return
  active = true
  if (!sound.context) sound.prime(battle)
  sound.resume()
  let gold = state.gold
  if (pausedAt !== null) {
    gold = earnings(pausedAt, Date.now())
    creditGold(battle.player, gold)
  }
  if (gold) message('Welcome back! +' + gold + ' Gold')
  view.resize(battle)
  updateSkills()
  persist()
  update()
  last = performance.now()
  nextDraw = last + 1000 / (player.graphics === 'High' ? 60 : 30)
  frame = requestAnimationFrame(loop)
}
window.addEventListener(
  'resize',
  () => {
    if (active) view.resize(battle)
  },
  { signal },
)
document.addEventListener(
  'visibilitychange',
  () => (document.hidden ? pause() : resume()),
  { signal },
)
window.addEventListener('pageshow', resume, { signal })
window.addEventListener(
  'pagehide',
  (e) => {
    pause()
    if (!e.persisted) controller.abort()
  },
  { signal },
)
resume()
