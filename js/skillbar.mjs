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
    const button = document.createElement('button')
    button.style.setProperty('--tint', skill.color)
    button.title =
      skill.name + ' · ' + skill.power * 100 + '% ATK · ' + skill.cooldown + 's'
    button.innerHTML = `<svg viewBox="0 0 34 32" aria-hidden="true"><path d="${skill.icon}"/></svg><span></span><b></b>`
    button.addEventListener('click', () => battle.cast(skill.id), { signal })
    auto.before(button)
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
        button.children[1].textContent = locked
          ? 'Lv. ' + skill.level
          : skill.label
        button.setAttribute(
          'aria-label',
          button.title + (locked ? ' · Unlock at level ' + skill.level : ''),
        )
      }
      const disabled = blocked || locked || seconds > 0
      if (item.disabled !== disabled) button.disabled = item.disabled = disabled
      if (item.seconds !== seconds) {
        item.seconds = seconds
        button.lastChild.textContent =
          seconds < 0 ? 'Queued' : seconds ? seconds + 's' : ''
        button.style.setProperty(
          '--left',
          (100 * Math.max(0, seconds)) / skill.cooldown + '%',
        )
      }
    }
  }
}
