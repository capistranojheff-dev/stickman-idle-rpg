// turns is the number of subsequent hero opportunities to recharge.
// cooldown is only the legacy seconds denominator for existing saves.
export const skills = [
  {
    id: 'spin',
    name: 'Whirlwind Slash',
    label: 'Whirlwind',
    level: 2,
    power: 2,
    cooldown: 5,
    turns: 3,
    duration: 0.55,
    color: '#65e6ff',
    icon: 'M4 19C1 4 27 -2 31 14C25 6 13 9 11 15L16 14L8 23Z M30 17C30 31 7 35 3 22C12 29 22 24 23 20L18 21L26 12Z',
  },
  {
    id: 'dash',
    name: 'Shadow Dash',
    label: 'Dash',
    level: 4,
    power: 3,
    cooldown: 8,
    turns: 4,
    duration: 0.36,
    invulnerable: true,
    color: '#56c4ff',
    icon: 'M2 9H14L22 16L14 23H2L11 16Z M14 4H21L33 16L21 28H14L26 16Z',
  },
  {
    id: 'blade',
    name: 'Divine Blade',
    label: 'Divine Blade',
    level: 6,
    power: 6,
    cooldown: 20,
    turns: 8,
    duration: 3,
    impact: 2.3,
    color: '#ffd16a',
    icon: 'M17 0L21 8L19 21H15L13 8Z M3 14L14 20H20L31 14L25 23H19V29L17 32L15 29V23H9Z M4 3L6 7L10 8L6 9L4 13L3 9L0 8L3 7Z',
  },
]
export const autoPriority = [...skills].reverse()
export const skillState = () => ({
  auto: false,
  cooldowns: Object.fromEntries(skills.map((s) => [s.id, 0])),
})
