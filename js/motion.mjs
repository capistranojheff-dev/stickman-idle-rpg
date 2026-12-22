// All times in active seconds. Combat and artwork share the contact phase.
export const flightTime = 0.42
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

export function lunge(phase) {
  if (phase < contact) return ease((phase / contact - 0.34) / 0.66)
  return 1 - ease((phase - contact) / (1 - contact))
}

// Sample the scheduler clock. Projectiles release before damage lands.
export function turnPhase(action, i, skill) {
  if (!action || action.i !== i || action.skip) return 0
  const { elapsed, contact: impact, home = action.duration, shot } = action
  const release = shot ? impact - flightTime : impact
  if (elapsed < release) {
    if (skill?.impact) {
      // Hold the charged blade until the final quarter-second.
      return 0.13 * ease(elapsed / 0.55) +
        0.27 * ease((elapsed - impact + 0.26) / 0.26)
    }
    const announce = Math.min(0.1, release / 4)
    return contact * ease((elapsed - announce) / (release - announce))
  }
  const back = shot ? release : impact + 0.16
  if (elapsed >= home) return 0
  return contact + (1 - contact) * ease((elapsed - back) / (home - back))
}

// Keep the attacker outside the defender’s body.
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

// Rotate both segments about their joints. Neither segment changes length.
export function chargeArm(lift, classic = false) {
  const [x, y, ex, ey, hx, hy] = victoryArm(0, classic)
  const upper = (classic ? -1.42 : 1.96) * lift,
    lower = (classic ? -0.78 : -1.76) * lift
  const a = x + (ex - x) * Math.cos(upper) - (ey - y) * Math.sin(upper)
  const b = y + (ex - x) * Math.sin(upper) + (ey - y) * Math.cos(upper)
  return [
    x,
    y,
    a,
    b,
    a + (hx - ex) * Math.cos(lower) - (hy - ey) * Math.sin(lower),
    b + (hx - ex) * Math.sin(lower) + (hy - ey) * Math.cos(lower),
  ]
}
