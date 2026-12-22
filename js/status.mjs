export const effects = {
  stun: ['✹', 'Stun', 'Skip an action'],
  freeze: ['❄', 'Freeze', 'Skip an action'],
  burn: ['♨', 'Burn', 'Take fire damage'],
  poison: ['☠', 'Poison', 'Take poison damage'],
  slow: ['↓', 'Slow', 'Longer attack preparation (+25%)'],
  break: ['⚔', 'Defense Break', 'Defense −25%'],
  silence: ['×', 'Silence', 'Basic attacks only'],
  shield: ['◇', 'Shield', 'Incoming damage −30%'],
  regen: ['+', 'Regeneration', 'Recover HP'],
}
export const resistance = (u) => (u.boss ? 0.45 : u.shot ? 0.2 : 0.15)
export function apply(u, id, turns = 2, power = 0, roll = 1) {
  const control = id === 'stun' || id === 'freeze'
  if (control && (u.guard || u.effects.stun || u.effects.freeze))
    return 'Immune'
  if (roll < resistance(u)) return 'Resisted'
  u.effects[id] = { turns: Math.min(control ? 2 : 4, turns), power }
  return effects[id][1]
}
// Count durations against the owner's opportunities, including skipped turns.
export function begin(u) {
  const e = u.effects
  const skip = e.stun ? 'Stunned' : e.freeze ? 'Frozen' : null
  const silence = !!e.silence
  const damage = (e.burn?.power || 0) + (e.poison?.power || 0)
  if (e.regen) u.life = Math.min(u.hp, u.life + e.regen.power)
  for (const key in e) if (--e[key].turns <= 0) delete e[key]
  u.guard = skip ? 2 : Math.max(0, u.guard - 1)
  return { skip, silence, damage }
}
