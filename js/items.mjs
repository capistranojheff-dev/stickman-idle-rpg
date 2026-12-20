export const capacity = 40
export const rarities = {
  Common: '#bdc6df',
  Uncommon: '#5ce2a1',
  Rare: '#63b3ff',
  Epic: '#c689ff',
  Legendary: '#ffc255',
  Mythical: '#ff748d',
}
export const slots = {
  Weapon: {
    key: 'attack',
    label: 'Attack',
    icon: 'M6 33L28 5 37 3 35 12 10 37Z M4 22L19 37 22 33 7 18Z',
  },
  Helmet: {
    key: 'defense',
    label: 'Defense',
    icon: 'M4 19Q4 3 20 3Q36 3 36 19V34L27 37V24L33 19H23V34H17V19H7L13 24V37L4 34Z',
  },
  Armor: {
    key: 'hp',
    label: 'Max HP',
    icon: 'M2 9L12 3Q20 13 28 3L38 9 34 17 29 15 31 34 20 38 9 34 11 15 6 17Z',
  },
  Boots: {
    key: 'speed',
    label: 'Attack Speed',
    icon: 'M6 4H26L21 21 35 27 38 36H4L5 28 11 13H6Z',
  },
  Ring: {
    key: 'crit',
    label: 'Critical Rate',
    icon: 'M11 6L15 2H25L29 6 20 15Z M11 10L16 15A9 9 0 1 0 24 15L29 10A15 15 0 1 1 11 10Z',
  },
  Necklace: {
    key: 'mult',
    label: 'Critical Damage',
    icon: 'M3 4H7Q8 18 20 19Q32 18 33 4H37Q35 22 20 23Q5 22 3 4M20 18L29 27 20 39 11 27Z',
  },
}
export const catalog = {
  iron: {
    name: 'Iron Edge',
    slot: 'Weapon',
    rarity: 'Common',
    value: 2,
    price: 4,
  },
  oak: {
    name: 'Oak Helm',
    slot: 'Helmet',
    rarity: 'Common',
    value: 1,
    price: 4,
  },
  vest: {
    name: 'Ranger Vest',
    slot: 'Armor',
    rarity: 'Uncommon',
    value: 18,
    price: 7,
  },
  wind: {
    name: 'Windwalkers',
    slot: 'Boots',
    rarity: 'Rare',
    value: 12,
    price: 10,
  },
  dusk: {
    name: 'Dusk Band',
    slot: 'Ring',
    rarity: 'Epic',
    value: 10,
    price: 16,
  },
  solar: {
    name: 'Solar Crest',
    slot: 'Necklace',
    rarity: 'Legendary',
    value: 35,
    price: 24,
  },
  moon: {
    name: 'Moonfang',
    slot: 'Weapon',
    rarity: 'Mythical',
    value: 5,
    price: 32,
  },
  frost: {
    name: 'Frost Guard',
    slot: 'Armor',
    rarity: 'Rare',
    value: 28,
    price: 11,
  },
}
export const starters = [
  'iron',
  'oak',
  'vest',
  'wind',
  'dusk',
  'solar',
  'moon',
  'frost',
]
