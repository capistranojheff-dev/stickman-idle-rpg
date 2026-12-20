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
      showAuto()
      persist()
    },
    { signal },
  )
  const buttons = skills.map((skill) => {
    const button = document.getElementById(skill.id)
    button.style.setProperty('--tint', skill.color)
    button.title =
      skill.name + ' · ' + skill.power * 100 + '% ATK · ' + skill.cooldown + 's'
    button.innerHTML = `<svg viewBox="0 0 34 32" aria-hidden="true"><path d="${skill.icon}"/></svg><span>${skill.name}</span><b></b><small>Lv. ${skill.level}</small>`
    button.addEventListener('click', () => battle.cast(skill.id), { signal })

    return { button, skill }
  })
  return () => {
    const blocked = !battle.active || !!battle.casting || !!battle.queued
    for (const item of buttons) {
      const { button, skill } = item
      const locked = p.level < skill.level
      const seconds =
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
      const disabled = blocked || locked || seconds > 0
      if (item.disabled !== disabled) button.disabled = item.disabled = disabled
      if (item.seconds !== seconds) {
        item.seconds = seconds
        button.children[2].classList.toggle('queued', seconds < 0)
        button.children[2].textContent =
          seconds < 0 ? 'Queued' : seconds ? seconds + 's' : ''
        button.style.setProperty(
          '--left',
          (100 * Math.max(0, seconds)) / skill.cooldown + '%',
        )
      }
    }
  }
}
