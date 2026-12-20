import { chapterAt, stages } from './data.mjs'
export const introDuration = 2.5
export const isBoss = (stage) => stage % stages.bossEvery === 0
export const farmStage = (stage) => {
  let n = Math.max(1, stage - 1)
  while (n > 1 && isBoss(n)) n--
  return n
}
export function redirectFarm(p) {
  if (p.farming && isBoss(p.stage) && !p.chest) {
    p.stage = farmStage(p.stage)
    if (p.result?.kind === 'clear') p.result = null
  }
}
const patterns = {
  forest: { move: 'Shockwave', wind: 0.34, reach: 72, color: '#c0ed72' },
  castle: {
    combo: 2,
    move: 'Twin slash',
    wind: 0.26,
    reach: 150,
    color: '#c17aff',
  },
  ice: {
    smash: true,
    move: 'Ice smash',
    wind: 0.48,
    reach: 98,
    color: '#82eeff',
    slow: 2,
  },
  fire: {
    move: 'Burning slash',
    wind: 0.33,
    reach: 110,
    color: '#ff783b',
    burn: 2,
  },
  void: {
    combo: 3,
    move: 'Void blast',
    wind: 0.42,
    reach: 125,
    color: '#c59bff',
  },
}
export const bossPattern = (stage) =>
  patterns[chapterAt(stage).scene] ?? patterns.forest
