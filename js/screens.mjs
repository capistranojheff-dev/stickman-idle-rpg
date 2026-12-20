import { icon, color } from './art.mjs'
import { definition } from './loot.mjs'
import { slots, capacity } from './items.mjs'
import { manage, equipped } from './equipment.mjs'
import { breakdown } from './progression.mjs'
import { forestArt } from './cartoon.mjs'
import { Renderer } from './render.mjs'

const tabs = {
  Hero: 'M12 2a5 5 0 1 1 0 10 5 5 0 1 1 0-10 M3 22Q3 13 12 13T21 22Z',
  Battle:
    'M2 2L7 3 20 17 17 20 3 7Z M22 2L21 7 7 21 3 17 17 3Z M1 14L4 12 11 20 9 22Z M23 14L20 12 13 20 15 22Z',
  Bag: 'M8 5Q8 0 16 2L17 5H20L23 21H1L4 5Z M10 5H15V4H10Z M5 10V12H10V15H14V12H19V10Z',
  Quest: 'M4 3H20V22H4Z M8 1V6H16V1Z M7 9V11H17V9Z M7 14V16H14V14Z',
  Shop: 'M2 3H22L24 11H0Z M3 13H21V22H3Z M7 15V20H12V15Z',
}
const svg = (path, size = 40) =>
  `<svg aria-hidden="true" viewBox="0 0 ${size} ${size}" fill="currentColor" fill-rule="evenodd"><path d="${path}"/></svg>`
const suffix = (key) => (['speed', 'crit', 'mult'].includes(key) ? '%' : '')
const value = (d) => '+' + d.value + suffix(slots[d.slot].key)
const format = (n) => (Math.abs(n) < 100000 ? n : n.toExponential(1))

export function initScreens(battle, update, persist, signal) {
  const p = battle.player,
    nav = document.querySelector('nav'),
    panel = document.getElementById('panel'),
    dialog = document.getElementById('itemDialog')
  let tab = 'Battle',
    selected = null,
    confirming = false,
    shownLevel
  nav.innerHTML = Object.entries(tabs)
    .map(
      ([name, path]) =>
        `<button data-tab="${name}" aria-pressed="${name === tab}">${svg(path, 24)}${name}</button>`,
    )
    .join('')
  const battleButton = nav.querySelector('[data-tab="Battle"]')
  function cell(item) {
    if (!item) return '<div class="cell vacant"></div>'
    const d = definition(item.type)
    return `<button class="cell" data-slot="${d.stage ? '' : d.slot}" data-rarity="${d.rarity}" data-id="${item.id}" style="--rarity:${color(d)}" aria-label="${d.name}, ${d.rarity}${item.worn ? ', equipped' : ''}">${icon(d)}<span>${value(d)}</span>${item.locked ? '<i class="padlock" aria-label="Locked"></i>' : ''}${item.worn ? '<b>✓</b>' : ''}</button>`
  }
  function renderBag() {
    const used = p.bag.cells.filter(Boolean).length
    panel.innerHTML = `<h2>Bag · ${used} / ${capacity}</h2><p class="hint">Tap an item to compare or equip it. ✓ Equipped</p>
     <div class="cells">${p.bag.cells.map(cell).join('')}</div>`
  }
  function drawStats() {
    shownLevel = p.level
    const rows = breakdown(p)
    panel.querySelector('tbody').innerHTML = Object.values(slots)
      .map(({ key, label }) => {
        const row = rows[key]
        return `<tr><th>${label}</th>${['base', 'upgrade', 'equipment', 'permanent', 'total'].map((k) => `<td>${row[k] || k === 'total' ? format(row[k]) + suffix(key) : '–'}</td>`).join('')}</tr>`
      })
      .join('')
  }
  function renderHero() {
    const names = Object.keys(slots)
    const slot = (name) => {
      const item = equipped(p.bag, name),
        d = item && definition(item.type)
      return `<button class="worn" ${item ? 'data-id="' + item.id + '"' : 'data-tab="Bag"'} style="--rarity:${d ? color(d) : '#818ba8'}">${d ? icon(d) : svg(slots[name].icon)}<span>${name}<small>${d ? d.name : 'Empty'}</small></span></button>`
    }
    panel.innerHTML = `<h2>Hero · Rebirths ${p.lifetime.rebirths}</h2>
     <div class="loadout"><div>${names.slice(0, 3).map(slot).join('')}</div>
     <canvas width="240" height="320" aria-label="Swordsman"></canvas><div>${names.slice(3).map(slot).join('')}</div></div>
     <h2>Hero Stats</h2><table><thead><tr><th>Stat</th><th>Base</th><th>Upgrade</th><th>Gear</th><th>Rebirth</th><th>Total</th></tr></thead><tbody></tbody></table>
     <p class="hint">Base includes levels. Normal speed and normal hit damage equal 100%.</p>`
    const portrait = new Renderer(panel.querySelector('canvas'))
    portrait.c.fillStyle = '#191d35'
    portrait.c.fillRect(0, 0, 240, 320)
    portrait.c.setTransform(1.3, 0, 0, 1.6, -27, -324)
    portrait.setWeapon(p.bag)
    portrait.fighter(0, 0, false)
    if (document.body.classList.contains('cartoon'))
      forestArt()
        .then(([atlas, , materials]) => {
          if (!portrait.canvas.isConnected) return
          portrait.atlas = atlas
          portrait.materials = materials
          portrait.age = 1
          const c = portrait.c
          c.resetTransform()
          const glow = c.createRadialGradient(120, 210, 5, 120, 210, 160)
          glow.addColorStop(0, '#6d41ae')
          glow.addColorStop(1, '#111732')
          c.fillStyle = glow
          c.fillRect(0, 0, 240, 320)
          c.setTransform(1.32, 0, 0, 1.68, -37, -321)
          portrait.fighter(0, 0, false)
        })
        .catch(() => {})
    drawStats()
  }
  function show(name) {
    tab = name
    for (const button of nav.children)
      button.setAttribute('aria-pressed', String(button.dataset.tab === name))
    panel.hidden = name === 'Battle'
    for (const el of document.querySelectorAll('main>section,#skills,footer'))
      el.inert = !panel.hidden
    panel.scrollTop = 0
    if (name === 'Hero') renderHero()
    else if (name === 'Bag') renderBag()
    else if (name !== 'Battle')
      panel.innerHTML = `<div class="soon">${svg(tabs[name], 24)}<h2>${name}</h2>Coming Soon</div>`
    battleButton.classList.toggle(
      'waiting',
      !!(p.chest || p.result) && tab !== 'Battle',
    )
  }
  function inspect(id, selling = false) {
    const item = p.bag.cells.find((i) => i?.id === id)
    if (!item) return
    selected = id
    confirming = selling
    const d = definition(item.type),
      other = equipped(p.bag, d.slot)
    const current = other && definition(other.type),
      stat = slots[d.slot],
      diff = d.value - (current?.value ?? 0)
    dialog.style.setProperty('--rarity', color(d))
    dialog.innerHTML = `<div class="emblem">${icon(d)}</div>
    <div class="tier">${d.rarity} · ${d.slot}${d.stage ? ' · Stage ' + d.stage : ''}</div><h1 id="itemName">${d.name}</h1>
    <p>${stat.label} ${value(d)} · Sell for ${d.price} Gold</p>
    <p class="compare">${selling ? 'Sell this item permanently? This cannot be undone.' : item.worn ? 'Equipped · Unequip before selling.' : `Equipped: ${current ? current.name + ' ' + value(current) : 'None'}<br>Change: ${diff > 0 ? '+' : ''}${diff}${suffix(stat.key)} ${stat.label}`}</p>
    ${selling ? '' : `<button class="lock" data-action="lock">${item.locked ? 'Unlock Item' : 'Lock Item'}</button>`}
    <div class="choices">${selling ? '<button data-action="confirm">Confirm Sale</button>' : item.worn ? '<button data-action="unequip">Unequip</button>' : '<button data-action="equip">Equip</button>' + (item.locked ? '' : '<button data-action="sell">Sell</button>')}
    <button class="muted" data-action="cancel">${selling ? 'Cancel' : 'Close'}</button></div>`
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('[data-action="cancel"]').focus()
  }
  function select(e) {
    const button = e.target.closest('button')
    if (button?.dataset.tab) show(button.dataset.tab)
    if (button?.dataset.id) inspect(Number(button.dataset.id))
  }
  nav.addEventListener('click', select, { signal })
  panel.addEventListener('click', select, { signal })
  dialog.addEventListener(
    'click',
    (e) => {
      const action = e.target.closest('button')?.dataset.action
      if (!dialog.open || !action) return
      if (action === 'cancel') return dialog.close()
      if (action === 'sell') return inspect(selected, true)
      if ((action === 'confirm') !== confirming) return
      const prior = structuredClone(p.bag),
        gold = p.gold
      if (!manage(p, selected, action === 'confirm' ? 'sell' : action)) return
      if (!persist()) {
        p.bag = prior
        p.gold = gold
        dialog.querySelector('.compare').textContent =
          'Cannot save. Your items are unchanged.'
        return
      }
      if (action === 'lock') {
        if (tab === 'Bag') renderBag()
        inspect(selected)
        return
      }
      battle.refreshGear()
      update()
      dialog.close()
      if (tab === 'Hero') renderHero()
      else {
        const offset = panel.scrollTop
        renderBag()
        panel.scrollTop = offset
      }
    },
    { signal },
  )
  return {
    show,
    round() {
      battleButton.classList.toggle(
        'waiting',
        !!(p.chest || p.result) && tab !== 'Battle',
      )
      if (tab === 'Hero' && shownLevel !== p.level) drawStats()
    },
  }
}
