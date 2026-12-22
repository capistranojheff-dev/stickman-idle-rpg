import { start, displaySettings, tutorial } from './startup.mjs'
import { hud } from './hud.mjs'
import { difficultyPreview } from './rebirth.mjs'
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
import { save, earnings } from './save.mjs'

const view = new Renderer(document.querySelector('main canvas'))
const toast = document.getElementById('toast')
const controller = new AbortController()
const { signal } = controller
const sound = new GameAudio(signal)
const session = {}
const preferences = displaySettings()
const state = await start(session, sound)
Object.assign(state.player, preferences())
let dirty = false
const saved = document.getElementById('saved')
let best = state.player.lifetime.bestCleared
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
    dirty = false
    sinceSave = 0
    saved.textContent = 'Save failed'
    message('Saving unavailable')
    return false
  }
  dirty = false
  sinceSave = 0
  saved.textContent = '✓ Saved'
  return true
}
const battle = new Battle(state.player, (type, data) => {
  sound.event(type, data)
  if (type === 'projectile') return
  if (['turn', 'queue', 'strike', 'evade'].includes(type)) dirty = true
  if (type === 'round') {
    if (!sound.context) sound.prime(battle)
    dialogue.reset(
      Boolean(data.reward || battle.player.result?.kind === 'defeat'),
    )
  }
  if (type === 'strike' && data.i === 1 && !data.burn && battle.units[0].life)
    dialogue.react('hurt')
  if (type === 'turn') {
    dialogue.calls.length = 0
    if (dialogue.line) dialogue.stop()
  }
  if (type === 'cast') dialogue.skill(data.skill.id)
  if (type === 'death' && data.i === 0) dialogue.say('defeat')
  if (type === 'strike' && battle.player.level > lastLevel) sound.play('level')
  lastLevel = battle.player.level
  if (type !== 'status') view.event(type, data)
  if (
    type === 'queue' ||
    (type === 'strike' && (battle.player.chest || battle.player.result))
  )
    persist()
  if (type === 'round' || (type === 'strike' && battle.player.chest)) {
    drop.sync()
    screens.round()
  }
  if (type === 'turn' || type === 'evade' || type === 'strike')
    controls.feedback(type, data)
  if (type === 'round') {
    const r = data.reward
    toast.textContent = ''
    if (r && !battle.player.result) {
      const prefix = data.levelUp ? 'Level up!  ' : ''
      message(prefix + '+' + r.gold + ' Gold   +' + r.exp + ' EXP')
    }
    if (battle.player.lifetime.bestCleared > best) {
      best = battle.player.lifetime.bestCleared
      if (best % 5 === 0 && !battle.player.chest)
        message('New best · Stage ' + best + ' cleared')
    }
    persist()
  }
  if (type !== 'death') update()
})
sound.battle = battle
session.battle = battle
battle.restore(state.encounter)
if (battle.casting) view.skill = battle.casting
if (battle.delay) view.event('death', { i: battle.units[0].life ? 1 : 0 })
const dialogue = new Dialogue(sound, battle, signal)
sound.onSwing = () => dialogue.react('attack')
sound.onVictory = () => dialogue.victory()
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
const shake = document.getElementById('shake')
shake.checked = player.shake !== false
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
    player.shake = shake.checked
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
  controls.update()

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
const controls = hud(battle, view, signal)
const upgradesTitle = document.querySelector('footer h2')
const toggleUpgrades = document.getElementById('toggleUpgrades')
function expand(open) {
  upgradesTitle.parentNode.classList.toggle('expanded', open)
  toggleUpgrades.textContent = open ? 'Close upgrades ▾' : 'Hero Upgrades ▴'
  toggleUpgrades.setAttribute('aria-expanded', String(open))
}
toggleUpgrades.onclick = () =>
  expand(!upgradesTitle.parentNode.classList.contains('expanded'))
document.getElementById('upgrade').addEventListener(
  'click',
  () => {
    if (innerHeight <= 610) expand(true)
  },
  { signal },
)
document
  .querySelector('nav')
  .addEventListener('click', () => expand(false), { signal })

const paused = document.getElementById('paused'),
  detailsDialog = document.getElementById('details'),
  guide = document.getElementById('guide')
document.getElementById('pauseGame').onclick = () => paused.showModal()
document.getElementById('pauseSettings').onclick = () => graphics.showModal()
document.getElementById('leave').onclick = () => {
  if (!persist()) {
    document.getElementById('pauseError').textContent =
      'Save failed. Your adventure remains open.'
    return
  }
  active = false
  cancelAnimationFrame(frame)
  controller.abort()
  location.reload()
}
const confirmation = document.getElementById('confirmRebirth')
for (const id of ['rebirth', 'rebirthMenu']) {
  document.getElementById(id).addEventListener(
    'click',
    () => {
      document.getElementById('bonusPreview').innerHTML = difficultyPreview(
        player.lifetime.rebirths,
      )
        .split('\n')
        .map(
          (row, i) =>
            '<span class="' +
            (i === 2 || i === 3 ? 'loss' : 'gain') +
            '">' +
            row +
            '</span>',
        )
        .join('')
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
  nextDraw = Math.max(now + budget * 0.25, nextDraw + budget)
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  const hold =
    screens.managing ||
    upgradesTitle.parentNode.classList.contains('expanded') ||
    confirmation.open ||
    paused.open ||
    detailsDialog.open ||
    guide.open
  if (sound.hold !== hold) {
    sound.hold = hold
    if (hold) sound.pause()
    else sound.unlock()
  }
  if (hold || graphics.open) return
  const step =
    battle.active && battle.casting?.id !== 'blade' ? dt * controls.speed : dt
  elapsed += step
  sinceSave += dt
  if (messageTime > 0 && (messageTime -= dt) <= 0) toast.textContent = ''
  if (!view.ready(battle, now)) return
  if (!dialogue.tick(dt)) battle.tick(step)
  updateSkills()
  if (!drop.revealed && (!battle.player.result || battle.player.chest)) {
    view.draw(battle, elapsed, step)
    drop.draw(dt)
  }
  sound.frame(battle, view, elapsed)
  if (dirty || sinceSave >= 10) persist()
  if (sinceSave > 0.7 && saved.textContent === '✓ Saved') saved.textContent = ''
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
  sound.unlock()
  dialogue.prepare()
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
    if (innerHeight > 610) expand(false)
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
tutorial(player, persist)
resume()
