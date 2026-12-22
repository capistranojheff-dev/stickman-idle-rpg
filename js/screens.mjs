import {
  available,
  autoPick,
  review,
  exchange,
  dustValue,
  recipes,
  craftOffer,
  craft,
} from './workshop.mjs'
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

const tier = {
  Common: 0,
  Normal: 0,
  Uncommon: 1,
  Rare: 2,
  Epic: 3,
  Legendary: 4,
  Mythic: 5,
  Mythical: 5,
}
export function sortedCells(cells, mode) {
  if (mode === 'bag') return cells
  const keys = {
    rarity: (d) => -tier[d.rarity],
    type: (d) => Object.keys(slots).indexOf(d.slot),
    stats: (d) => -d.value,
    level: (_, i) => -(i.enhancement ?? 0),
  }
  const key = keys[mode]
  return cells
    .map((item) => ({
      item,
      key: item ? key(gearStats(item), item) : Infinity,
    }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.item)
}
export function bagView(cells, mode, rarity = '', slot = '') {
  const rows = sortedCells(cells, mode)
  return rarity || slot
    ? rows.filter((item) => {
        if (!item) return false
        const d = gearStats(item)
        return (!slot || d.slot === slot) && (!rarity || rarity === d.rarity)
      })
    : rows.filter(Boolean).concat(rows.filter((x) => !x))
}
export function initScreens(battle, update, persist, signal) {
  const p = battle.player,
    nav = document.querySelector('nav'),
    panel = document.getElementById('panel'),
    dialog = document.getElementById('itemDialog')
  let tab = 'Battle',
    sort = p.sortMode || 'bag',
    rarity = '',
    slotFilter = '',
    materialsOpen = false,
    options = {},
    selected = null,
    offerItem = null,
    nextAttemptAt = 0,
    batch = null,
    pending = null,
    order = null,
    shownLevel
  const picked = new Set()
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
    return `<button class="cell" data-id="${item.id}" style="--rarity:${color(d)}" aria-label="${d.name}, ${d.rarity}${item.worn ? ', equipped' : ''}">${icon(d)}<span>${value(d)}</span>${item.enhancement ? '<em>+' + item.enhancement + '</em>' : ''}${item.locked ? '<i class="padlock" aria-label="Locked"></i>' : ''}${item.worn ? '<b>✓</b>' : ''}</button>`
  }
  function resetBatch(mode = null) {
    batch = mode
    picked.clear()
  }
  function batchBar() {
    if (!batch)
      return `<div class="bag-tabs"><button data-mode="sell">Batch Sell</button><button data-mode="dismantle">Batch Dismantle</button></div><p class="hint">Tap gear to inspect it. ✓ Equipped</p>`
    return `<div class="batch"><div class="filters"><button data-filter="Normal">Select Normal</button><button data-filter="Epic">Select Epic</button><button data-filter="clear">Deselect All</button></div>
   <div class="bag-tabs"><button data-mode="">Cancel</button><button data-review disabled>Review ${batch === 'sell' ? 'Sale' : 'Dismantle'}</button></div>
   <p role="status"></p></div>`
  }
  function totals() {
    const q = review(p, [...picked], batch)
    panel.querySelector('.batch p').textContent =
      picked.size +
      ' selected · ' +
      (q?.total ?? 0) +
      (batch === 'sell' ? ' Gold' : ' Magic Dust')
    panel.querySelector('[data-review]').disabled = !q
    for (const el of panel.querySelectorAll('.cell[data-id]')) {
      const item = p.bag.cells.find((i) => i?.id === Number(el.dataset.id))
      el.disabled = !available(item)
      el.setAttribute('aria-pressed', picked.has(item))
    }
  }
  function reviewItems(items, mode) {
    pending = review(p, items, mode)
    if (!pending) return
    const sell = mode === 'sell'
    dialog.innerHTML = `<h1 id="itemName">${sell ? 'Sell' : 'Dismantle'} ${items.length} item${items.length === 1 ? '' : 's'}?</h1>
   <div class="receipt">${items.map((i) => `<div><span>${gearStats(i).name} · ${gearStats(i).rarity}</span><b>+${sell ? gearStats(i).price : dustValue(i)}</b></div>`).join('')}</div>
   <p>Receive <strong>${pending.total} ${sell ? 'Gold' : 'Magic Dust'}</strong></p>
   <p class="compare">These items will be removed permanently.</p>
   <div class="choices"><button class="muted" data-action="${batch ? 'cancel' : 'inspect'}">Cancel</button><button data-action="confirm">Confirm ${sell ? 'Sale' : 'Dismantle'}</button></div>`
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    dialog.querySelector('button').focus({ preventScroll: true })
  }
  function finishExchange() {
    if (!pending) return
    const q = pending
    if (
      q.valuable.length &&
      !window.confirm(
        'Valuable gear selected: ' +
          q.valuable.map((i) => gearStats(i).name).join(', ') +
          '. Permanently ' +
          q.mode +
          ' these items?',
      )
    )
      return
    pending = null
    if (!exchange(p, q, persist, true)) {
      dialog.querySelector('.compare').textContent =
        'Transaction failed. No items removed.'
      dialog.querySelector('[data-action="confirm"]').disabled = true
      return
    }
    resetBatch()
    dialog.close()
    update()
    renderBag()
    panel.scrollTop = 0
  }
  function upgradeTabs(crafting) {
    return `<h1 id="itemName">EQUIPMENT UPGRADE</h1><div class="bag-tabs"><button data-action="smith" aria-pressed="${!crafting}" ${selected === null ? 'disabled' : ''}>Upgrade</button><button data-action="crafting" aria-pressed="${crafting}">Crafting</button></div>`
  }
  function crafting(key = 'stone', message = '') {
    offerItem = null
    dialog.innerHTML = `<div class="forge">${upgradeTabs(true)}
   <div class="dust-balance">${art.dust} Magic Dust · ${p.materials.dust}</div>
   <div class="recipes">${Object.entries(recipes)
     .map(
       ([k, cost]) =>
         `<button data-recipe="${k}" aria-pressed="${key === k}">${art[k]}<span>${materials[k][0]}<small>${cost} dust each</small></span><b>×${p.materials[k]}</b></button>`,
     )
     .join('')}</div>
   <label for="quantity">Quantity</label>
   <div class="quantity"><button data-step="-1" aria-label="Decrease quantity">−</button><input id="quantity" type="number" min="1" step="1" value="1" inputmode="numeric"><button data-step="1" aria-label="Increase quantity">+</button></div>
   <div class="cost"></div><div role="status">${message}</div>
   <div class="choices"><button class="muted" data-action="${selected === null ? 'cancel' : 'inspect'}">Back</button><button data-action="craft">Craft</button></div></div>`
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    refreshCraft()
  }
  function refreshCraft() {
    const key = dialog.querySelector('[data-recipe][aria-pressed=true]')
      ?.dataset.recipe
    if (!key) return
    const count = dialog.querySelector('#quantity').valueAsNumber
    order = craftOffer(p.materials, key, count)
    dialog.querySelector('[data-action="craft"]').disabled = !order
    dialog.querySelector('.cost').textContent =
      Number.isSafeInteger(count * recipes[key]) &&
      Number.isSafeInteger(count) &&
      count > 0
        ? 'Cost · ' +
          count * recipes[key] +
          ' Magic Dust' +
          (order ? '' : ' · Insufficient resources')
        : 'Enter a positive whole number'
  }
  dialog.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'quantity') refreshCraft()
    },
    { signal },
  )
  function renderBag() {
    const used = p.bag.cells.filter(Boolean).length
    const tabs = `<div class="bag-tabs"><button data-bag="gear" aria-pressed="${!materialsOpen}">Equipment</button><button data-bag="supplies" aria-pressed="${materialsOpen}">Materials</button></div>`
    if (materialsOpen) {
      panel.innerHTML =
        tabs +
        '<h2>Materials</h2><button class="open-craft" data-open>Crafting</button>' +
        Object.entries(materials)
          .map(
            ([k, [name, desc]]) =>
              `<div class="supply ${k}">${art[k]}<div><strong>${name}</strong><b>× ${p.materials[k]}</b><p>${desc}</p></div></div>`,
          )
          .join('') +
        '<p class="hint">Each eligible boss grants 1 scroll, 1 charm and 4 stones. Materials carry over through Rebirth.</p>'
      return
    }
    const choices = {
      bag: 'Bag order',
      rarity: 'Rarity',
      type: 'Equipment type',
      stats: 'Effective stat',
      level: 'Upgrade level',
    }
    const cells = bagView(p.bag.cells, sort, rarity, slotFilter)
    const filter = (id, label, values, v) =>
      '<select aria-label="' +
      label +
      '" id="' +
      id +
      '"><option value="">' +
      label +
      '</option>' +
      values
        .map(
          (k) =>
            '<option ' + (k === v ? 'selected' : '') + '>' + k + '</option>',
        )
        .join('') +
      '</select>'
    panel.innerHTML =
      tabs +
      `<label class="sort">Sort by<select id="gearSort">${Object.entries(
        choices,
      )
        .map(
          ([k, v]) =>
            `<option value="${k}" ${k === sort ? 'selected' : ''}>${v}</option>`,
        )
        .join('')}</select></label>
 <div class="gearTools">${filter('rarity', 'All rarities', Object.keys(tier), rarity)}${filter('slotFilter', 'All types', Object.keys(slots), slotFilter)}
 <button data-layout="compact">Compact Bag</button><button data-layout="auto" aria-pressed="${!!p.sortMode}">Auto Sort · ${p.sortMode ? 'On' : 'Off'}</button></div>
 <h2>Bag · ${used} / ${capacity}</h2>${batchBar()}
     <div class="cells">${cells.map(cell).join('')}</div>`
    if (batch) totals()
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
     <p class="hint">Base includes levels. Speed affects first turn odds only. Normal damage equals 100%.</p>`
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
    resetBatch()
    tab = name
    for (const button of nav.children)
      button.setAttribute('aria-pressed', String(button.dataset.tab === name))
    panel.hidden = name === 'Battle'
    for (const el of document.querySelectorAll(
      'main>section,#skills,footer,#controls',
    ))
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
    if (item.worn)
      return `<div class="single">${card(item, 'CURRENTLY EQUIPPED')}</div><p class="compare">Already Equipped</p>`
    return `<div class="pair">${card(item, 'SELECTED ITEM')}${card(other, 'CURRENTLY EQUIPPED')}</div>
      <p class="compare ${diff > 0 ? 'gain' : diff < 0 ? 'loss' : ''}">${stat.label} ${diff > 0 ? '+' : ''}${diff}${suffix(stat.key)}${item.worn ? ' · Already Equipped' : !diff ? ' · Unchanged' : ''}</p>`
  }
  function inspect(id) {
    const item = p.bag.cells.find((i) => i?.id === id)
    if (!item) return
    selected = id
    pending = null
    offerItem = null
    const d = gearStats(item)
    dialog.style.setProperty('--rarity', color(d))
    dialog.innerHTML = `<h1 id="itemName">Equipment</h1>${comparison(item)}
      <div class="smith-grid">
       <button data-action="${item.worn ? 'unequip' : 'equip'}">${item.worn ? 'Unequip' : 'Equip'}</button>
       <button data-action="smith">Upgrade</button>
       <button class="muted" data-action="lock">${item.locked ? 'Unlock' : 'Lock'}</button>
       <button class="muted" data-action="sell" ${item.worn || item.locked ? 'disabled' : ''}>Sell · ${d.price} Gold</button>
       <button class="muted" data-action="dismantle" ${available(item) ? '' : 'disabled'}>Dismantle · ${dustValue(item)} Dust</button>
       <button class="muted" data-action="cancel">Close</button>
      </div>`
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
    const missing = []
    if (q.cost > p.gold) missing.push(q.cost - p.gold + ' more gold')
    if (q.stone > p.materials.stone)
      missing.push(q.stone - p.materials.stone + ' more enhancement stone(s)')
    dialog.querySelector('[data-short]').textContent = missing.length
      ? 'Need ' + missing.join(' and ')
      : ''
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
    ${upgradeTabs(false)}
    <div class="smith-head"><div class="plate">${icon(d)}</div><div><strong>${gearStats(item, 0).name} +${item.enhancement ?? 0}</strong><div class="tier">${d.rarity} · ${d.slot}</div>${slots[d.slot].label}</div></div>
    <div role="status">${message}</div>
    ${
      q
        ? `<div class="smith-stats"><span>Current<b>${value(d)}</b></span><span>At +${q.target}<b>${value(gearStats(item, q.target))}</b></span></div>
    <div class="odds"><span>Success<b data-count="success"></b></span><span>Failure<b data-count="failed"></b></span><span>Destroyed<b data-count="destroyed"></b></span></div>
    <div class="mods">${mod('scroll')}${mod('charm')}
    <div>${art.stone}<span>Enhancement Stone<small>${q.stone} required · <b data-count="stone"></b> owned</small></span></div></div>
    <div>Cost <strong>${q.cost} Gold</strong> · Owned <b data-count="gold"></b></div>
    <strong class="loss" data-short></strong><small>Each attempt spends the cost and selected materials.</small>`
        : '<b>Maximum upgrade reached</b>'
    }
    <div class="choices"><button class="muted" data-action="inspect">Back</button>${q ? `<button data-action="forge">Upgrade +${q.target}</button>` : ''}</div></div>`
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
    dialog.innerHTML = `<h1 id="itemName">${result.lastSuccess ? 'Upgrade successful' : 'Upgrade failed'}</h1>
     ${comparison(result)}
     <p>${q.cost} Gold spent · ${p.gold} left</p><div class="choices"><button class="muted" data-action="inspect">Back</button><button data-action="smith">Continue</button></div>`
    dialog.scrollTop = 0
    dialog.querySelector('button').focus({ preventScroll: true })
  }
  function select(e) {
    const button = e.target.closest('button')
    if (!button) return
    if (button.dataset.layout) {
      if (button.dataset.layout === 'compact') {
        p.bag.cells = bagView(p.bag.cells, sort)
        rarity = slotFilter = ''
      } else {
        p.sortMode = p.sortMode ? null : sort === 'bag' ? 'rarity' : sort
        sort = p.sortMode || 'bag'
      }
      persist()
      return renderBag()
    }
    if (button.hasAttribute('data-open')) {
      selected = null
      return crafting()
    }
    if (button.hasAttribute('data-mode')) {
      resetBatch(button.dataset.mode || null)
      return renderBag()
    }
    if (batch && button.hasAttribute('data-review'))
      return reviewItems([...picked], batch)
    if (batch && button.dataset.filter) {
      if (button.dataset.filter === 'clear') picked.clear()
      else
        for (const i of bagView(p.bag.cells, sort, rarity, slotFilter))
          if (autoPick(i, button.dataset.filter)) picked.add(i)
      return totals()
    }
    if (batch && button.dataset.id) {
      const i = p.bag.cells.find((i) => i?.id === Number(button.dataset.id))
      if (available(i)) picked.has(i) ? picked.delete(i) : picked.add(i)
      return totals()
    }
    if (button?.dataset.bag) {
      resetBatch()
      materialsOpen = button.dataset.bag === 'supplies'
      renderBag()
      panel.scrollTop = 0
    }
    if (button?.dataset.tab) show(button.dataset.tab)
    if (button?.dataset.id) inspect(Number(button.dataset.id))
  }
  panel.addEventListener(
    'change',
    (e) => {
      if (e.target.id === 'rarity' || e.target.id === 'slotFilter') {
        if (e.target.id === 'rarity') rarity = e.target.value
        else slotFilter = e.target.value
        picked.clear()
        return renderBag()
      }
      if (e.target.id === 'gearSort') {
        sort = e.target.value
        if (p.sortMode) {
          p.sortMode = sort
          persist()
        }
        renderBag()
      }
    },
    { signal },
  )
  nav.addEventListener('click', select, { signal })
  panel.addEventListener('click', select, { signal })
  dialog.addEventListener(
    'click',
    (e) => {
      const btn = e.target.closest('button')
      if (!dialog.open || !btn || btn.disabled) return
      const { action, recipe, step } = btn.dataset
      if (recipe) return crafting(recipe)
      if (step) {
        const input = dialog.querySelector('#quantity')
        input.value = Math.max(1, (input.valueAsNumber || 0) + Number(step))
        return refreshCraft()
      }
      if (action === 'crafting') return crafting()
      if (action === 'craft') {
        if (!order || performance.now() < nextAttemptAt) return
        const q = order
        order = null
        nextAttemptAt = performance.now() + 550
        const saved = craft(p, q, persist)
        if (materialsOpen && tab === 'Bag') renderBag()
        return crafting(
          q.key,
          saved
            ? 'Crafted ' + q.count + ' × ' + materials[q.key][0]
            : 'Save failed. No dust spent.',
        )
      }
      if (!dialog.open || !action) return
      if (action === 'inspect') return inspect(selected)
      if (action === 'smith') return smith()
      if (action === 'forge') return attempt()
      if (action === 'cancel') return dialog.close()
      if (action === 'confirm') return finishExchange()
      if (action === 'sell' || action === 'dismantle')
        return reviewItems(
          [p.bag.cells.find((i) => i?.id === selected)],
          action,
        )
      const prior = structuredClone(p.bag),
        gold = p.gold
      if (!manage(p, selected, action)) return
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
      inspect(selected)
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
    get managing() {
      return tab !== 'Battle' || dialog.open
    },
    round() {
      refreshOffer()
      if (p.chest && dialog.open && dialog.querySelector('[data-recipe]'))
        crafting(
          dialog.querySelector('[data-recipe][aria-pressed=true]').dataset
            .recipe,
        )
      if (tab === 'Bag' && materialsOpen && p.chest) renderBag()
      battleButton.classList.toggle(
        'waiting',
        !!(p.chest || p.result) && tab !== 'Battle',
      )
      if (tab === 'Hero' && shownLevel !== p.level) drawStats()
    },
  }
}
