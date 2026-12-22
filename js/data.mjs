export const hero = { hp: 120, attack: 12, defense: 1, interval: 0.88 }
export const enemies = [
  { name: 'Shade', hp: 1, attack: 1, interval: 1.48 },
  { name: 'Wraith', shot: 'orb', hp: 0.88, attack: 0.92, interval: 1.21 },
  { name: 'Sentinel', shot: 'bolt', hp: 1.18, attack: 1.12, interval: 1.66 },
]
export const boss = {
  name: 'Dread Lord',
  hp: 1.58,
  attack: 1.18,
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

export const chapters = [
  {
    name: 'Forgotten Forest',
    lord: 'Thorn King',
    scene: 'forest',
    accent: '#a6ff87',
    cloak: '#236753',
    sky: ['#373867', '#9469a0', '#ffa580', '#ffda8a', '#fff2b3'],
    hills: ['#bc8686', '#906688', '#49626b', '#264949'],
  },
  {
    name: 'Shadow Kingdom',
    lord: 'Dread Lord',
    scene: 'castle',
    accent: '#ed97ff',
    cloak: '#793bb2',
    sky: ['#211944', '#533786', '#b175cb', '#f6a4ba', '#ffcd97'],
    hills: ['#995896', '#633d82', '#462861', '#311e50'],
  },
  {
    name: 'Frozen Lands',
    lord: 'Frost Giant',
    scene: 'ice',
    accent: '#8bfaff',
    cloak: '#2061a3',
    sky: ['#163165', '#406dc1', '#7cd6ed', '#d5fcff', '#ffffff'],
    hills: ['#a2cce8', '#78abd6', '#5080b3', '#305880'],
  },
  {
    name: 'Inferno Valley',
    lord: 'Ash Tyrant',
    scene: 'fire',
    accent: '#ffb338',
    cloak: '#b02a20',
    sky: ['#391635', '#912643', '#ef5235', '#ff9e39', '#ffe068'],
    hills: ['#dd5431', '#9f2c31', '#762333', '#531f30'],
  },
  {
    name: 'Dark Abyss',
    lord: 'Void Emperor',
    bossHealth: 1.45,
    scene: 'void',
    accent: '#ff5798',
    cloak: '#872251',
    sky: ['#0c0d29', '#352063', '#812488', '#ee57af', '#faa6c8'],
    hills: ['#902682', '#5b1662', '#360f49', '#230e37'],
  },
]
export const lastStage = chapters.length * stages.bossEvery
export const chapterAt = (stage) =>
  chapters[Math.floor((stage - 1) / stages.bossEvery)]
