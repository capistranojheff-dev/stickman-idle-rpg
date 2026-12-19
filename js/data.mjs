export const hero = { hp: 120, attack: 12, defense: 1, interval: 0.88 }
export const enemies = [
  { name: 'Shade', hp: 1, attack: 1, interval: 1.48 },
  { name: 'Wraith', hp: 0.88, attack: 0.92, interval: 1.21 },
  { name: 'Sentinel', hp: 1.18, attack: 1.12, interval: 1.66 },
]
export const boss = {
  name: 'Dread Lord',
  hp: 1.85,
  attack: 1.35,
  interval: 1.45,
}
export const stages = {
  bossEvery: 10,
  hp: 62,
  hpStep: 11,
  attack: 6,
  attackStep: 1.3,
  gold: 10,
  exp: 9,
}
export const upgrades = {
  attack: { label: 'Attack', step: 3, cost: 15, growth: 7, level: 2 },
  hp: { label: 'Max HP', step: 25, cost: 12, growth: 5, level: 12 },
  defense: { label: 'Defense', step: 2, cost: 18, growth: 8, level: 0.5 },
}
export const offline = { hours: 4, goldPerMinute: 2 }
