import { chapterAt, lastStage, upgrades, stages } from './data.mjs'
import { cost, required } from './progression.mjs'
const icons = {
  attack:
    '<path fill="#ffab40" d="M4 39l12-12 5 5L9 44H4Z"/><path fill="#fff" d="M13 29L35 7l10-3-3 11-21 22Z"/><path fill="#8ecbff" stroke="none" d="M17 33L43 6l-2 8-21 21Z"/><path fill="#ffc346" d="M7 24l4-3 18 18-4 3Z"/>',
  hp: '<path fill="#fa4057" d="M24 43L5 24Q-3 4 17 6L24 12 31 6Q51 4 43 24Z"/><path fill="#ff9b95" stroke="none" d="M8 20Q7 9 16 10L20 14Q13 13 12 21Z"/>',
  defense:
    '<path fill="#b6e4ff" d="M24 3L44 10Q45 35 24 45Q3 35 4 10Z"/><path fill="#3986eb" d="M24 10L38 15Q37 31 24 38Q11 31 10 15Z"/><path fill="#80cfff" stroke="none" d="M24 11V37Q12 30 11 16Z"/>',
}
const get = (id) => document.getElementById(id)
function write(el, value) {
  if (el.textContent !== String(value)) el.textContent = value
}
function width(el, ratio) {
  const value = (100 * ratio).toFixed(2) + '%'
  if (el.dataset.width !== value) {
    el.style.width = value
    el.dataset.width = value
  }
}
export function initUI(battle, onBuy, signal) {
  const p = battle.player
  const bars = battle.units.map(() => {
    const box = document.createElement('div')
    box.innerHTML =
      '<div class="name"></div><div class="health"><div></div><b></b></div>'
    document.querySelector('.bars').append(box)
    return box
  })
  const steps = Array.from({ length: stages.bossEvery }, () => {
    const dot = document.createElement('span')
    get('steps').append(dot)
    return dot
  })
  const rows = Object.entries(upgrades).map(([key, u]) => {
    const row = document.createElement('div')
    row.className = 'row'
    row.innerHTML = `<svg viewBox="0 0 48 48" stroke="#111529" stroke-width="2">${icons[key]}</svg>
      <div>${u.label}<small></small><p><b></b><em>+${u.step}</em></p></div>
      <button aria-label="Upgrade ${u.label}">Upgrade<span><i></i><b></b></span></button>`
    get('rows').append(row)
    const button = row.querySelector('button')
    button.addEventListener('click', () => onBuy(key), { signal })
    return { key, row, button }
  })
  const result = get('result')
  get('upgrade').addEventListener(
    'click',
    () => {
      result.classList.add('compact')
      document.querySelector('#rows button:enabled')?.focus()
    },
    { signal },
  )
  get('back').addEventListener('click', () => battle.choose('return'), {
    signal,
  })
  let previousResult
  return () => {
    const chapter = chapterAt(p.stage)
    const boss = battle.units[1].boss
    bars[1].classList.toggle('boss', boss)
    write(get('chapter'), chapter.name)
    write(
      get('alert'),
      battle.intro
        ? chapter.lord + ' approaches'
        : battle.warning
          ? '⚠ Heavy strike incoming'
          : '',
    )
    get('alert').classList.toggle('danger', battle.warning)
    get('return').hidden = !p.farming || Boolean(p.result)
    get('return').disabled = battle.units.some((unit) => !unit.life)
    get('toast').hidden = Boolean(battle.intro || battle.warning)
    get('back').hidden = !p.farming
    write(get('back'), 'Return to Stage ' + p.highest)
    write(get('return'), 'Return to Stage ' + p.highest)
    if (previousResult !== p.result) {
      previousResult = p.result
      result.hidden = !p.result
      result.classList.remove('compact')
      if (p.result) {
        const clear = p.result.kind === 'clear',
          final = p.stage === lastStage
        result.classList.toggle('lost', !clear)
        write(get('badge'), clear ? '♛' : '⚔')
        write(
          get('outcome'),
          clear
            ? final
              ? 'Campaign Complete'
              : 'Chapter Cleared'
            : 'Defeated',
        )
        write(get('location'), chapter.name + ' · Stage ' + p.stage)
        write(
          get('reward'),
          clear
            ? '+' + p.result.gold + ' Gold   ·   +' + p.result.exp + ' EXP'
            : 'Your progress is safe',
        )
        const bonus = p.result.bonus
        write(
          get('bonus'),
          bonus
            ? 'Includes first clear +' +
                bonus +
                ' Gold · +' +
                bonus / 2 +
                ' EXP'
            : '',
        )
        get('next').hidden = !clear || final
        get('retry').hidden = get('upgrade').hidden = clear
        get('farm').disabled = !clear && p.stage === 1
        write(get('farm'), clear ? 'Continue Farming' : 'Farm Previous Stage')
      }
    }
    write(get('level'), 'Lv. ' + p.level)
    write(get('exp'), p.exp + ' / ' + required(p) + ' EXP')
    width(get('xp'), p.exp / required(p))
    write(get('gold'), p.gold.toLocaleString('en-US'))
    write(
      get('stage'),
      (p.farming ? 'Farming · ' : boss ? 'Boss Stage ' : 'Stage ') + p.stage,
    )
    steps.forEach((dot, i) =>
      dot.classList.toggle('lit', i <= (p.stage - 1) % steps.length),
    )
    bars.forEach((bar, i) => {
      const f = battle.units[i]
      write(bar.firstChild, i ? f.name : 'Hero')
      width(bar.lastChild.firstChild, f.life / f.hp)
      write(bar.lastChild.lastChild, f.life + ' / ' + f.hp)
    })
    for (const { key, row, button } of rows) {
      write(row.querySelector('small'), 'Lv. ' + (p.ranks[key] + 1))
      write(row.querySelector('b'), battle.units[0][key])
      write(button.querySelector('b'), cost(p, key))
      if (button.disabled !== p.gold < cost(p, key))
        button.disabled = p.gold < cost(p, key)
    }
  }
}
