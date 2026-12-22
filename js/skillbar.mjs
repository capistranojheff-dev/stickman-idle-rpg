import { skills } from './skills.mjs'

export function initSkillBar(battle, persist, signal) {
  const p = battle.player,
    auto = document.getElementById('auto')
  function showAuto() {
    auto.setAttribute('aria-pressed', String(p.auto))
    auto.firstElementChild.textContent = p.auto ? 'ON' : 'OFF'
  }
  showAuto()
  auto.addEventListener(
    'click',
    () => {
      p.auto = !p.auto
      if (p.auto) battle.queued = null
      showAuto()
      persist()
    },
    { signal },
  )
  const buttons = skills.map((skill) => {
    const button = document.getElementById(skill.id)
    button.style.setProperty('--tint', skill.color)
    button.title =
      skill.name +
      ' · ' +
      skill.power * 100 +
      '% ATK · ' +
      skill.turns +
      ' turns'
    button.innerHTML = `<svg viewBox="0 0 34 32" aria-hidden="true"><path d="${skill.icon}"/></svg><span>${skill.id === 'spin' ? 'Whirlwind' : skill.name}</span><b></b><small>Lv. ${skill.level}</small>`
    button.addEventListener(
      'click',
      () => {
        if (!document.querySelector('dialog[open]')) battle.cast(skill.id)
      },
      { signal },
    )

    return { button, skill }
  })
  return () => {
    const blocked = !battle.active || p.auto || !!battle.queued
    for (const item of buttons) {
      const { button, skill } = item
      const locked = p.level < skill.level
      const turns =
        battle.queued === skill ? -1 : Math.ceil(p.cooldowns[skill.id])
      if (locked !== item.locked) {
        item.locked = locked
        button.classList.toggle('locked', locked)
        button.lastElementChild.hidden = !locked
        button.setAttribute(
          'aria-label',
          button.title + (locked ? ' · Unlock at level ' + skill.level : ''),
        )
      }
      const disabled = blocked || locked || turns > 0
      if (item.disabled !== disabled) {
        button.disabled = false
        button.setAttribute('aria-disabled', String(disabled))
        item.disabled = disabled
      }
      if (item.turns !== turns) {
        item.turns = turns
        button.children[2].classList.toggle('queued', turns < 0)
        button.children[2].textContent =
          turns < 0 ? 'Queued' : turns ? turns + (turns === 1 ? ' Turn' : ' Turns') : ''
        button.style.setProperty(
          '--left',
          (100 * Math.max(0, turns)) / skill.turns + '%',
        )
      }
    }
  }
}
