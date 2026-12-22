// Speed weights the opener only. A skipped opportunity also passes control.
export function speeds(units) {
  return units.map((u) =>
    Math.round((100 / u.interval) * (u.effects?.slow?.turns ? 0.75 : 1)),
  )
}
export function initiative(units, roll) {
  const [a, b] = speeds(units)
  const first = roll < a / (a + b) ? 0 : 1
  return { next: first, last: null, count: 0 }
}
export function takeTurn(state) {
  const i = state.next
  state.count++
  state.last = i
  state.next = 1 - i
  return i
}
export const enemySkills = {
  Shade: { name: 'Venom Cut', effect: 'poison' },
  Wraith: { name: 'Hush Hex', effect: 'silence' },
  Sentinel: { name: 'Piercing Bolt', effect: 'break' },
  forest: { effect: 'stun' },
  castle: { effect: 'break' },
  ice: { effect: 'freeze' },
  fire: { effect: 'burn' },
  void: { effect: 'silence' },
}
export function enemyMove(unit, pattern, scene, attacks) {
  const special = attacks % 3 === (unit.boss ? 2 : 1)
  const shot = unit.shot || (unit.boss && !special && pattern.shot) || null
  const skill = enemySkills[unit.boss ? scene : unit.name]
  return {
    special,
    shot,
    effect: special ? skill?.effect : null,
    name: special
      ? unit.boss
        ? pattern.move
        : skill?.name
      : {
          ice: 'Ice lance',
          fire: 'Fireball',
          orb: 'Spirit orb',
          bolt: 'Quick shot',
        }[shot] || 'Strike',
  }
}
export function selectSkill(b) {
  if (b.queued) return b.queued
  if (!b.player.auto) return null
  const [h, e] = b.units
  const available = skills.filter((s) => b.ready(s))
  if (e.boss && b.attacks % 3 === 2 && available.includes(skills[1]))
    return skills[1]
  return available.find((s) => h.attack * s.power >= e.life) || available.at(-1)
}
import { skills } from './skills.mjs'
