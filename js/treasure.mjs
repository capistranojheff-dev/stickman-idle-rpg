import { openChest } from './chest.mjs'
import { definition, rates } from './loot.mjs'
import { icon, color, rankOf } from './art.mjs'
import { slots } from './items.mjs'
import {
  drawChest,
  dropStart,
  ground,
  landing,
  reveal,
} from './treasure-art.mjs'

export function treasure(battle, view, persist, screens, signal, sound) {
  const p = battle.player
  const hit = document.getElementById('chestTarget'),
    odds = document.getElementById('odds')
  const card = document.getElementById('treasure'),
    claim = document.getElementById('claim')
  const error = document.getElementById('chestError')
  odds.textContent = rates
  let current,
    item,
    x,
    age = 0,
    opening = 0
  function sync(restored = false) {
    if (current === p.chest) return
    current = p.chest
    hit.hidden = card.hidden = odds.hidden = true
    error.textContent = ''
    if (!current) return
    item = definition(current.type)
    age = restored ? landing : 0
    opening = current.opened ? reveal : 0
    x = restored ? 296 : null
    card.style.setProperty('--glow', color(item))
    card.dataset.rank = rankOf(item)
    const { key, label } = slots[item.slot]
    const suffix = ['crit', 'mult', 'speed'].includes(key) ? '%' : ''
    card.querySelector('.prize').innerHTML =
      `<div class="artifact">${icon(item)}</div><div><small>${item.rarity} · Stage ${item.stage}</small><h1>${item.name}</h1><strong>${label} +${item.value}${suffix}</strong></div>`
    refreshSpace()
  }
  function refreshSpace() {
    const full = !p.bag.cells.includes(null)
    const label = full ? 'Bag full · Free a slot' : 'Claim Item'
    if (claim.textContent !== label) claim.textContent = label
  }
  hit.addEventListener(
    'click',
    () => {
      if (age < landing || opening || !p.chest) return
      if (!openChest(p, persist)) {
        error.textContent = 'Save failed. Tap the chest to retry.'
        return
      }
      hit.hidden = true
      error.textContent = ''
      sound.play('open')
      opening = 0.001
    },
    { signal },
  )
  claim.addEventListener(
    'click',
    () => {
      if (!p.chest || opening < reveal) return
      if (!p.bag.cells.includes(null)) return screens.show('Bag')
      if (!battle.claim(persist))
        error.textContent = 'Save failed. Your reward is still here.'
    },
    { signal },
  )
  sync(true)
  return {
    sync,
    refreshSpace,
    get revealed() {
      return !card.hidden
    },
    draw(dt) {
      if (!current) return
      if (age < ground && age + dt >= ground) sound.play('land')
      age += dt
      if (x === null && age >= dropStart)
        x = Math.max(70, Math.min(330, view.bars[1].x))
      if (opening && opening < reveal) {
        opening = Math.min(reveal, opening + dt)
        if (opening === reveal) {
          if (rankOf(item) > 0) sound.pulse(55)
          sound.play(['loot', 'epic', 'legendary', 'mythic'][rankOf(item)])
        }
      }
      if (age >= dropStart && odds.hidden) odds.hidden = false
      if (age >= landing && !opening && hit.hidden) {
        hit.style.left = x / 4 + '%'
        hit.hidden = false
      }
      if (opening >= reveal) {
        card.hidden = false
        return
      }
      drawChest(view.c, x, age, opening, rankOf(item), p.reduced)
    },
  }
}
