import { create, slots, load } from './save.mjs'
import { Renderer } from './render.mjs'
import { sharedArt } from './cartoon.mjs'
import { fresh } from './progression.mjs'
const el = (id) => document.getElementById(id)
const displayKey = 'stickman-idle-rpg:display'
export const english = {
  tutorial: [
    [
      'Take turns',
      'Your hero fights automatically. Speed decides who starts. Turns alternate after that. Tap the turn strip for recent events and status details. Tap an enemy to inspect it.',
    ],
    [
      'Grow stronger',
      'Spend gold on Attack, Max HP and Defense under Hero Upgrades. Farm earlier encounters after defeat.',
    ],
    [
      'Choose your skills',
      'Hold a skill to read its effects. Tap to queue one for your next turn, or enable Auto Skill. Cooldowns count hero turns.',
    ],
    [
      'Equip your finds',
      'Open Bag to compare and equip items. Lock favorites before selling or dismantling. Combat waits while you manage gear.',
    ],
    [
      'Claim boss treasure',
      'Tap the chest after the victory pose. Each boss drops one per Rebirth. A full Bag keeps your reward waiting.',
    ],
    [
      'Begin again',
      'Clear Stage 50 to unlock Rebirth. Keep your gear, materials and permanent bonuses. Review the next challenge before confirming.',
    ],
  ],
}
export function tutorial(player, persist) {
  if (!player.tutorial) return
  const guide = el('guide')
  let page = 0
  function finish() {
    player.tutorial = false
    persist()
    guide.close()
  }
  function show() {
    const [title, copy] = english.tutorial[page]
    el('lesson').textContent = title
    el('explain').textContent = copy
    el('advanceLesson').textContent =
      page === 5 ? 'Start adventure' : 'Next · ' + (page + 1) + ' / 6'
  }
  el('advanceLesson').onclick = () =>
    ++page === english.tutorial.length ? finish() : show()
  el('skipLesson').onclick = finish
  guide.oncancel = finish
  show()
  guide.showModal()
}
function titleHero() {
  sharedArt()
    .then(([atlas, materials]) => {
      const scene = new Renderer(el('titleHero'))
      scene.setWeapon(fresh().bag)
      scene.atlas = atlas
      scene.materials = materials
      scene.age = 1
      // A transparent layer keeps the original forest visible behind the hero.

      const c = scene.c
      // A shallow mossy ledge grounds the feet independently of background cropping.
      for (const [y, color] of [[282, '#262338'], [276, '#665744'], [271, '#acbc59']]) {
        c.fillStyle = color
        c.beginPath()
        c.ellipse(205, y, 137, 15, 0, 0, Math.PI * 2)
        c.fill()
      }
      c.setTransform(3.26, 0, 0, 2.18, -134, -502)
      scene.fighter(0, 0, false)
    })
    .catch(() => (el('titleHero').hidden = true))
}
export function displaySettings() {
  const old = load().player
  let prefs = old
  try {
    prefs = JSON.parse(localStorage.getItem(displayKey)) || old
  } catch {}
  el('classic').checked = !!prefs.classic
  el('shake').checked = prefs.shake !== false
  el('quality').value = prefs.reduced
    ? 'Low'
    : prefs.graphics === 'High'
      ? 'High'
      : 'Medium'
  const read = () => ({
    graphics: el('quality').value,
    reduced: el('quality').value === 'Low',
    shake: el('shake').checked,
    classic: el('classic').checked,
  })
  el('graphics').addEventListener('close', () => {
    try {
      localStorage.setItem(displayKey, JSON.stringify(read()))
    } catch {}
  })
  return read
}
export function start(session, sound) {
  titleHero()
  const menu = el('home'),
    picker = el('picker'),
    list = el('characters'),
    creator = el('creator')
  const music = { player: { stage: 1 }, units: [{ life: 1 }, { life: 1 }] }
  sound.prime(music)
  sound.unlock()
  const visibility = () => (document.hidden ? sound.pause() : sound.unlock())
  document.addEventListener('visibilitychange', visibility)
  el('menuSettings').onclick = () => el('graphics').showModal()
  function describe(r) {
    return (
      r.name +
      ' · Lv. ' +
      r.level +
      ' · Stage ' +
      r.stage +
      ' · Rebirths ' +
      r.rebirths
    )
  }
  function refresh() {
    const rows = slots()
    const last = rows.filter((r) => r.name).sort((a, b) => b.time - a.time)[0]
    el('continue').disabled = !last
    el('lastHero').textContent = last ? describe(last) : 'No adventure saved'
    el('newGame').disabled = !rows.some((r) => r.empty)
    if (rows.some((r) => r.unavailable))
      el('homeNote').textContent = 'An unreadable save is protected.'
  }
  refresh()
  return new Promise((resolve) => {
    function play(slot) {
      session.slot = slot
      const data = load(Date.now(), session)
      if (data.readOnly || session.snapshot === null) {
        refresh()
        return
      }
      picker.close()
      menu.hidden = true
      el('titleHero').width = 1
      document.removeEventListener('visibilitychange', visibility)
      document.querySelector('main').hidden = false
      resolve(data)
    }
    let empty
    function choose(creating) {
      creator.hidden = !creating
      el('pickTitle').textContent = creating ? 'New Game' : 'Continue'
      list.replaceChildren()
      const rows = slots()
      empty = rows.find((r) => r.empty)?.slot
      for (const r of rows) {
        const button = document.createElement('button')
        if (r.name) button.className = 'occupied'
        button.disabled = creating || !r.name
        button.textContent =
          'Slot ' +
          r.slot +
          '   ·   ' +
          (r.empty
            ? 'Empty'
            : r.unavailable
              ? 'Unavailable'
              : r.name + '\n' + describe(r).slice(r.name.length + 3) +
                '\nSaved ' +
                new Date(r.time).toLocaleString('en'))
        if (!creating && r.name) button.onclick = () => play(r.slot)
        list.append(button)
      }
      el('createHero').textContent = 'Begin · Slot ' + empty
      el('createHero').disabled = !empty
      picker.showModal()
    }
    el('continue').onclick = () => choose(false)
    el('newGame').onclick = () => choose(true)
    creator.onsubmit = (e) => {
      e.preventDefault()
      if (!create(empty, el('heroName').value)) {
        el('slotError').textContent =
          'Enter a name and check that the slot is still free and storage is available.'
        refresh()
        return
      }
      play(empty)
    }
  })
}
