// All times in active seconds. Combat and artwork share the contact phase.
export const contact = 0.4
export const recovery = [0.22, 0.32]
export const approachTime = 0.42
export const readyTime = 0.34
export const travelTime = 0.86
export const clamp01 = (x) => Math.max(0, Math.min(1, x))
export function ease(x) {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}

export function attackPhase(skill, remaining, cooldown, wind, i) {
  if (skill) return clamp01(1 - remaining / skill.duration)
  if (remaining) return 1 - ((1 - contact) * remaining) / recovery[i]
  return contact * ease(1 - cooldown / wind)
}
export function lunge(phase) {
  if (phase < contact) return ease((phase / contact - 0.34) / 0.66)
  return 1 - ease((phase - contact) / (1 - contact))
}

// Share the space between simultaneous lunges without changing attack timers.
export function limitReach(distance, aspect, boss) {
  const available = 192 - Math.min(104, aspect * (boss ? 96 : 78))
  const sum = distance[0] + distance[1]
  if (sum > available) {
    distance[0] *= available / sum
    distance[1] *= available / sum
  }
}
