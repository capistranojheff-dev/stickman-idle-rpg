import { materials, art } from './material-art.mjs'
import { icon, color } from './art.mjs'
import { gearStats, quote, enhance, affordable } from './blacksmith.mjs'
import { slots, capacity } from './items.mjs'
import { manage, equipped } from './equipment.mjs'
import { breakdown } from './progression.mjs'
import { sharedArt } from './cartoon.mjs'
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
    materialsOpen = false,
    options = {},
    selected = null,
    offerItem = null,
    nextAttemptAt = 0,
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
    const d = gearStats(item)
    return `<button class="cell" data-id="${item.id}" style="--rarity:${color(d)}" aria-label="${d.name}, ${d.rarity}${item.worn ? ', equipped' : ''}">${icon(d)}<span>${value(d)}</span>${item.locked ? '<i class="padlock" aria-label="Locked"></i>' : ''}${item.worn ? '<b>✓</b>' : ''}</button>`
  }
  function renderBag() {
    const used = p.bag.cells.filter(Boolean).length
    const tabs = `<div class="bag-tabs"><button data-bag="gear" aria-pressed="${!materialsOpen}">Equipment</button><button data-bag="supplies" aria-pressed="${materialsOpen}">Materials</button></div>`
    if (materialsOpen) {
      panel.innerHTML =
        tabs +
        '<h2>Materials</h2>' +
        Object.entries(materials)
          .map(
            ([k, [name, desc]]) =>
              `<div class="supply ${k}">${art[k]}<div><strong>${name}</strong><b>× ${p.materials[k]}</b><p>${desc}</p></div></div>`,
          )
          .join('') +
        '<p class="hint">Each eligible boss grants 1 scroll, 1 charm and 4 stones. Materials carry over through Rebirth.</p>'
      return
    }
    panel.innerHTML =
      tabs +
      `<h2>Bag · ${used} / ${capacity}</h2><p class="hint">Tap an item to compare or equip it. ✓ Equipped</p>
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
        d = item && gearStats(item)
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
    if (p.classic) portrait.fighter(0, 0, false)
    else
      sharedArt()
        .then(([atlas, materials]) => {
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
  function card(item, title) {
    if (!item)
      return `<div class="piece"><small>${title}</small><div class="empty">◇</div><strong>Empty slot</strong><p>No bonus</p></div>`
    const d = gearStats(item),
      base = gearStats(item, 0)
    return `<div class="piece" style="--rarity:${color(d)}"><small>${title}</small>
     <div class="plate">${icon(d)}</div><strong>${base.name} +${item.enhancement ?? 0}</strong>
     <span class="tier">${d.rarity} · ${d.slot}</span><b>${slots[d.slot].label} ${value(d)}</b></div>`
  }
  function comparison(item) {
    const d = gearStats(item),
      other = equipped(p.bag, d.slot),
      stat = slots[d.slot]
    const diff =
      Math.round(10 * (d.value - (other ? gearStats(other).value : 0))) / 10
    return `<div class="pair">${card(item, 'SELECTED ITEM')}${card(other, 'CURRENTLY EQUIPPED')}</div>
      <p class="compare ${diff > 0 ? 'gain' : diff < 0 ? 'loss' : ''}">${stat.label} ${diff > 0 ? '+' : ''}${diff}${suffix(stat.key)}${!diff ? ' · Unchanged' : ''}</p>`
  }
  function inspect(id, selling = false) {
    const item = p.bag.cells.find((i) => i?.id === id)
    if (!item) return
    selected = id
    confirming = selling
    offerItem = null
    const d = gearStats(item)
    dialog.style.setProperty('--rarity', color(d))
    dialog.innerHTML = `<h1 id="itemName">Equipment</h1>${comparison(item)}
      ${
        selling
          ? `<p>Sell ${d.name} for ${d.price} gold? This is permanent.</p>
      <div class="choices"><button class="muted" data-action="inspect">Cancel</button><button data-action="confirm">Confirm Sale</button></div>`
          : `
      <div class="smith-grid">
       <button data-action="${item.worn ? 'unequip' : 'equip'}">${item.worn ? 'Unequip' : 'Equip'}</button>
       <button data-action="smith">Blacksmith</button>
       <button class="muted" data-action="lock">${item.locked ? 'Unlock' : 'Lock'}</button>
       <button class="muted" data-action="sell" ${item.worn || item.locked ? 'disabled' : ''}>Sell · ${d.price} Gold</button>
      </div><button class="close-item" data-action="cancel">Close</button>`
      }`
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    dialog
      .querySelector('[data-action="cancel"],[data-action="inspect"]')
      .focus({ preventScroll: true })
  }
  function refreshOffer() {
    if (!offerItem || !dialog.open) return
    const q = quote(offerItem, options)
    if (!q) return
    const write = (key, n) => {
      const el = dialog.querySelector('[data-count="' + key + '"]')
      if (el && el.textContent !== String(n)) el.textContent = n
    }
    for (const k of ['success', 'failed', 'destroyed']) write(k, q[k] + '%')
    for (const k of Object.keys(materials)) write(k, p.materials[k])
    write('gold', p.gold)
    for (const input of dialog.querySelectorAll('input')) {
      const k = input.name
      input.disabled =
        !p.materials[k] ||
        !quote(offerItem)[k === 'scroll' ? 'destroyed' : 'failed']
    }
    dialog.querySelector('[data-action="forge"]').disabled = !affordable(p, q)
  }
  function smith(message = '') {
    const item = p.bag.cells.find((i) => i?.id === selected)
    if (!item) return
    options = {}
    const d = gearStats(item),
      q = quote(item)
    offerItem = q ? item : null
    const mod = (k) =>
      `<label>${art[k]}<span>${materials[k][0]} × <b data-count="${k}"></b><small>${k === 'scroll' ? 'No destruction' : '+10 points to success'}</small></span><input type="checkbox" name="${k}"></label>`
    dialog.innerHTML = `<div class="forge">
    <h1 id="itemName">Blacksmith</h1>
    <div class="smith-head"><div class="plate">${icon(d)}</div><div><strong>${gearStats(item, 0).name} +${item.enhancement ?? 0}</strong><div class="tier">${d.rarity} · ${d.slot}</div>${slots[d.slot].label}</div></div>
    <div role="status">${message}</div>
    ${
      q
        ? `<div class="smith-stats"><span>Current<b>${value(d)}</b></span><span>At +${q.target}<b>${value(gearStats(item, q.target))}</b></span></div>
    <div class="odds"><span>Success<b data-count="success"></b></span><span>Failure<b data-count="failed"></b></span><span>Destroyed<b data-count="destroyed"></b></span></div>
    <div class="mods">${mod('scroll')}${mod('charm')}
    <div>${art.stone}<span>Enhancement Stone<small>${q.stone} required · <b data-count="stone"></b> owned</small></span></div></div>
    <div>Cost <strong>${q.cost} Gold</strong> · Owned <b data-count="gold"></b></div>
    <small>Each attempt spends the cost and selected materials.</small>`
        : '<b>Maximum enhancement reached</b>'
    }
    <div class="choices"><button class="muted" data-action="inspect">Back</button>${q ? `<button data-action="forge">Enhance +${q.target}</button>` : ''}</div></div>`
    refreshOffer()
    dialog.scrollTop = 0
    dialog
      .querySelector('[data-action="inspect"]')
      .focus({ preventScroll: true })
  }
  dialog.addEventListener(
    'change',
    (e) => {
      if (!offerItem || !e.target.matches('input')) return
      options[e.target.name] = e.target.checked
      refreshOffer()
    },
    { signal },
  )
  function attempt() {
    if (!offerItem || performance.now() < nextAttemptAt) return
    const item = offerItem,
      q = quote(item, options)
    if (!affordable(p, q)) return
    if (
      q.destroyed &&
      !window.confirm(
        `${gearStats(item).name} has a ${q.destroyed}% chance of permanent destruction, even if locked or equipped. Spend ${q.cost} gold, ${q.stone} stones${q.charm ? ' and 1 charm' : ''} and accept this risk?`,
      )
    )
      return
    nextAttemptAt = performance.now() + 550
    offerItem = null
    const result = enhance(p, item, persist, Math.random, {
      ...options,
      confirmed: true,
    })
    if (!result)
      return smith('Save failed. Nothing spent. Reload before trying again.')
    if (item.worn && (result.destroyed || result.lastSuccess))
      battle.refreshGear()
    update()
    if (tab === 'Hero') renderHero()
    else {
      const y = panel.scrollTop
      renderBag()
      panel.scrollTop = y
    }
    if (result.destroyed) {
      dialog.innerHTML = `<h1 id="itemName">Equipment destroyed</h1><p>${gearStats(item).name} was permanently removed.</p><button data-action="cancel">Close</button>`
      return
    }
    dialog.innerHTML = `<h1 id="itemName">${result.lastSuccess ? 'Enhancement successful' : 'Enhancement failed'}</h1>
     ${comparison(result)}
     <p>${q.cost} Gold spent · ${p.gold} left</p><div class="choices"><button class="muted" data-action="inspect">Back</button><button data-action="smith">Continue</button></div>`
    dialog.scrollTop = 0
    dialog.querySelector('button').focus({ preventScroll: true })
  }
  function select(e) {
    const button = e.target.closest('button')
    if (button?.dataset.bag) {
      materialsOpen = button.dataset.bag === 'supplies'
      renderBag()
      panel.scrollTop = 0
    }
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
      if (action === 'inspect') return inspect(selected)
      if (action === 'smith') return smith()
      if (action === 'forge') return attempt()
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
      if (action === 'confirm') dialog.close()
      else inspect(selected)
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
      refreshOffer()
      if (tab === 'Bag' && materialsOpen && p.chest) renderBag()
      battleButton.classList.toggle(
        'waiting',
        !!(p.chest || p.result) && tab !== 'Battle',
      )
      if (tab === 'Hero' && shownLevel !== p.level) drawStats()
    },
  }
}
