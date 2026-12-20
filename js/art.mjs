import { tiers } from './loot.mjs'
import { rarities } from './items.mjs'

export const rankOf = (d) =>
  Math.max(
    0,
    tiers.findIndex(
      (t) => t.name === (d.rarity === 'Mythical' ? 'Mythic' : d.rarity),
    ),
  )
export const color = (d) => rarities[d.rarity] ?? tiers[rankOf(d)].color
const palettes = [
  ['#cad7df', '#597087', '#95532f', '#fff4cb'],
  ['#dfb3ff', '#6b32b6', '#3d216c', '#86ffff'],
  ['#fff49a', '#ef901a', '#863c15', '#ff5438'],
  ['#ff637d', '#87234c', '#211839', '#ffb7d8'],
]
// Layered forged silhouettes, in a 64-unit icon box.
const shapes = {
  Weapon: [
    'M27 51L27 15 32 2 37 15 37 51Z',
    'M32 4L37 15V47H32Z',
    'M28 45H36V61H28Z M16 40L29 44H36L48 40V46L34 50H30L16 46Z',
    'M32 6L31 40 29 16Z',
  ],
  Helmet: [
    'M9 50V26Q9 6 32 6Q55 6 55 26V50L42 59 43 40 50 34 36 35 34 53H30L28 35 14 34 21 40 22 59Z',
    'M32 7Q55 8 55 27L35 31Z M43 40L52 36V49L42 57Z',
    'M7 26L32 31 57 26V33L32 38 7 33Z M27 7L32 3 37 7 34 31H30Z',
    'M13 24Q15 13 25 12L20 24Z',
  ],
  Armor: [
    'M6 15L21 7Q32 23 43 7L58 15 50 33 49 53 32 61 15 53 14 33Z',
    'M32 23L54 16 47 38 47 51 32 57Z M14 31L32 39 50 31 47 40 32 47 17 40Z',
    'M3 22L9 10 21 6 24 16 15 25Z M40 16L43 6 55 10 61 22 49 25Z M15 45L32 51 49 45 48 52 32 59 16 52Z',
    'M17 19L29 25 29 34 20 30Z',
  ],
  Boots: [
    'M11 7H44L35 39 54 45 59 57H7L8 45 16 35Z',
    'M27 14H41L32 38 46 47 32 53 19 40Z',
    'M7 5H47L43 16 11 19Z M7 51L59 50 60 59H6Z M13 31L37 26 35 35 12 40Z',
    'M16 21L24 20 19 29H16Z M44 43L52 46 54 49H40Z',
  ],
  Ring: [
    'M32 12A24 24 0 1 1 31.9 12 M32 23A14 14 0 1 0 32.1 23',
    'M11 29Q8 54 34 59Q54 56 55 33L47 38Q41 53 27 50L17 43Z',
    'M13 10L23 4H41L51 10 42 25 32 30 22 25Z',
    'M12 31L16 24 19 31 15 40Z',
  ],
  Necklace: [
    'M4 5H11Q14 29 32 32Q50 29 53 5H60Q57 34 32 39Q7 34 4 5Z',
    'M9 10L17 22 14 26Z M55 10L47 22 50 26Z',
    'M15 35L32 24 49 35 43 51 32 62 21 51Z',
    'M19 36L30 29 24 46Z',
  ],
}
const crest = [
  'M-6 -3H6V4H-6Z',
  'M0 -17L4 -6 15 -13 11 -1 0 10 -11 -1 -15 -13 -4 -6Z',
  'M0 -10L6 -4 14 -13 24 -15 17 -8 25 -9 15 1 9 0 12 7 0 13 -12 7 -9 0 -15 1 -25 -9 -17 -8 -24 -15 -14 -13 -6 -4Z',
  'M0 -18L5 -6 13 -11 10 -3 23 -16 16 2 10 5 13 14 0 8 -13 14 -10 5 -16 2 -23 -16 -10 -3 -13 -11 -5 -6Z',
]
const centers = {
  Weapon: [32, 44],
  Helmet: [32, 26],
  Armor: [32, 30],
  Boots: [26, 24],
  Ring: [32, 15],
  Necklace: [32, 40],
}
export function finish(d) {
  return (
    {
      Uncommon: 'hue-rotate(75deg)',
      Rare: 'hue-rotate(185deg)',
      Epic: 'hue-rotate(245deg) saturate(1.6)',
      Legendary: 'saturate(1.6) brightness(1.15)',
      Mythic: 'hue-rotate(-50deg) saturate(2)',
      Mythical: 'hue-rotate(-50deg) saturate(2)',
    }[d.rarity] ?? 'none'
  )
}
export function icon(d) {
  const rank = rankOf(d),
    [metal, shade, trim, gem] = palettes[rank]
  const [x, y] = centers[d.slot],
    size = rank ? 6 : 3
  const base = shapes[d.slot]
    .map(
      (path, i) =>
        `<path d="${path}" fill="${[metal, shade, trim, '#fffbe0'][i]}" stroke-width="${[2, 0, 1.5, 0][i]}"/>`,
    )
    .join('')
  const detail = [
    '<circle cx="-5" r="1.5"/><circle cx="5" r="1.5"/>',
    '<path d="M-9 -8L-6 -2 -1 2 M9 -8L6 -2 1 2" fill="none" stroke="#7fffff"/>',
    '<path d="M-14 -5L-5 -2 -8 1Z M14 -5L5 -2 8 1Z" fill="#ff4322"/><path d="M-6 5L0 11 6 5" fill="none" stroke="#71280d"/>',
    '<path d="M-18 -9L-14 0 -6 3 M18 -9L14 0 6 3" fill="none" stroke="#ff204b" stroke-width="2"/>',
  ][rank]
  return `<svg data-slot="${d.slot}" style="--finish:${finish(d)}" aria-hidden="true" viewBox="0 0 64 64" stroke="#141329" stroke-linejoin="round" fill-rule="evenodd"><g transform="rotate(${d.slot === 'Weapon' ? 36 : 0} 32 32)">${base}<g transform="translate(${x} ${y})" fill="${metal}"><path d="${crest[rank]}" fill="${rank === 3 ? trim : shade}" stroke="${metal}" stroke-width="2"/>${detail}<path d="M0 -${size}L${size} 0 0 ${size} -${size} 0Z" fill="${gem}"/><path d="M0 -4V0L-3 0Z" fill="white" stroke="none"/></g></g></svg>`
}
export function sword(path, d) {
  const rank = rankOf(d),
    [metal, shade, trim, gem] = palettes[rank]
  path(trim, 6, 0, 9, 0, -16)
  path('#171328', 0, -7, -9, -6, -58, 0, -76, 6, -58, 7, -9)
  path(metal, 0, -5, -11, -4, -58, 0, -72, 4, -58, 5, -11)
  path(rank === 3 ? trim : shade, 0, 0, -12, 0, -69, 4, -58, 5, -12)
  for (const side of [-1, 1]) {
    if (rank === 0) path(trim, 4, 0, -11, side * 12, -13)
    if (rank === 1) path(shade, 0, 0, -8, side * 13, -22, side * 10, -10, 0, -4)
    if (rank === 2)
      path(
        metal,
        0,
        0,
        -8,
        side * 8,
        -18,
        side * 18,
        -23,
        side * 12,
        -15,
        side * 17,
        -15,
        side * 8,
        -7,
      )
    if (rank === 3)
      path(
        metal,
        0,
        0,
        -8,
        side * 9,
        -26,
        side * 8,
        -15,
        side * 16,
        -22,
        side * 9,
        -6,
        0,
        -4,
      )
  }
  path(gem, 0, 0, -18, 5, -11, 0, -6, -5, -11)
}
