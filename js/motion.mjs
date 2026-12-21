// All times in active seconds. Combat and artwork share the contact phase.
export const contact = 0.4
export const recovery = [0.22, 0.32]
export const approachTime = 0.9
export const readyTime = 0.5
export const defeatTime = 0.64
export const raisedAt = defeatTime + 0.3
export const victoryEnd = raisedAt + 1.5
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

// Rotate the resting shoulder-to-elbow and elbow-to-grip vectors without scaling.
export function victoryArm(win, classic = false) {
  const x = classic ? 4 : -14 - 6 * win
  const y = classic ? -53 : -51 - 9 * win
  const upper = (classic ? -0.85 : 2.56) * win
  const lower = (classic ? -0.93 : 4.48) * win
  const ux = classic ? 13 : 4,
    uy = classic ? 15 : 17
  const fx = classic ? 13 : 23,
    fy = classic ? -6 : 1
  const elbowX = x + ux * Math.cos(upper) - uy * Math.sin(upper)
  const elbowY = y + ux * Math.sin(upper) + uy * Math.cos(upper)
  return [
    x,
    y,
    elbowX,
    elbowY,
    elbowX + fx * Math.cos(lower) - fy * Math.sin(lower),
    elbowY + fx * Math.sin(lower) + fy * Math.cos(lower),
  ]
}
