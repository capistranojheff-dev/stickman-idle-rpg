import { Battle } from './combat.mjs'
import { Renderer } from './render.mjs'
import { initUI } from './ui.mjs'
import { load, save, earnings } from './save.mjs'

const view = new Renderer(document.querySelector('canvas'))
const toast = document.getElementById('toast')
const controller = new AbortController()
const { signal } = controller
const state = load()
let pausedAt = null
let messageTime = 0,
  elapsed = 0,
  last = 0,
  frame = 0,
  sinceSave = 0,
  active = false
function message(text) {
  toast.textContent = text
  messageTime = 2.25
}
function persist() {
  if (state.readOnly || !save(battle.player)) message('Saving unavailable')
  sinceSave = 0
}
const battle = new Battle(state.player, (type, data) => {
  view.event(type, data)
  if (type === 'round') {
    const r = data.reward
    message(
      r
        ? (data.levelUp ? 'Level up!  ' : '') +
            '+' +
            r.gold +
            ' Gold   +' +
            r.exp +
            ' EXP'
        : 'Defeated · Try again',
    )
    persist()
  }
  if (type !== 'death') update()
})
const update = initUI(
  battle,
  (key) => {
    if (!battle.upgrade(key)) return
    update()
    persist()
  },
  signal,
)
function loop(now) {
  frame = requestAnimationFrame(loop)
  if (now - last < 32) return
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  elapsed += dt
  sinceSave += dt
  if (messageTime > 0 && (messageTime -= dt) <= 0) toast.textContent = ''
  battle.tick(dt)
  view.draw(battle.units, elapsed, dt)
  if (sinceSave >= 10) persist()
}
function pause() {
  if (!active) return
  active = false
  pausedAt = Date.now()
  cancelAnimationFrame(frame)
  persist()
}
function resume() {
  if (active || document.hidden) return
  active = true
  let gold = state.gold
  if (pausedAt !== null) {
    gold = earnings(pausedAt, Date.now())
    battle.player.gold += gold
  }
  if (gold) message('Welcome back! +' + gold + ' Gold')
  view.resize()
  persist()
  update()
  last = performance.now()
  frame = requestAnimationFrame(loop)
}
window.addEventListener(
  'resize',
  () => {
    if (active) view.resize()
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
