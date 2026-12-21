// Deterministic, no equipment, no offline gold, no premium resources.
import { Battle } from '../js/combat.mjs'
import { fresh, cost, opponent } from '../js/progression.mjs'
import { lastStage } from '../js/data.mjs'
import { openChest } from '../js/chest.mjs'
for (const cycles of [0, 1, 5, 10, 20]) {
  const p = fresh()
  p.lifetime.rebirths = String(cycles)
  p.auto = true
  let farmWin = false
  const b = new Battle(
    p,
    (type, data) => {
      if (type === 'round') farmWin = !!(p.farming && data.reward)
    },
    () => 0.5,
  )
  let time = 0,
    losses = 0,
    farms = 0,
    finalFight = 0
  function spend() {
    for (;;) {
      const key = ['attack', 'hp', 'defense'].sort(
        (x, y) => cost(p, x) - cost(p, y),
      )[0]
      if (!b.upgrade(key)) break
    }
  }
  while (time < 7200) {
    if (b.active && p.stage === lastStage) finalFight += 1 / 30
    const stage = p.stage
    b.tick(1 / 30)
    time += 1 / 30
    if (p.result?.kind === 'defeat') {
      losses++
      if (p.farming || stage === 1) {
        b.choose('retry')
        spend()
      } else b.choose('farm')
    } else if (p.result) {
      if (stage === lastStage) break
      openChest(p, () => true)
      b.claim(() => true)
      b.choose('next')
      spend()
    } else if (farmWin) {
      farms++
      spend()
      if (farms % 5 === 0) b.choose('return')
      farmWin = false
    } else if (stage !== p.stage) spend()
  }
  const boss = opponent(lastStage, String(cycles))
  console.log(
    cycles,
    p.stage,
    boss.hp,
    boss.attack,
    Math.round(time),
    losses,
    farms,
    finalFight.toFixed(1),
    p.level,
    p.ranks,
  )
  if (p.result?.kind !== 'clear') process.exitCode = 1
}
