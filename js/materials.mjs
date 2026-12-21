export const starterMaterials = () => ({
  dust: 0,
  scroll: 2,
  charm: 3,
  stone: 6,
})
export const bossMaterials = { scroll: 1, charm: 1, stone: 4 }
export function validMaterials(m) {
  return Object.keys(starterMaterials()).every(
    (k) => Number.isSafeInteger(m?.[k]) && m[k] >= 0,
  )
}
export function awardMaterials(p) {
  for (const [key, n] of Object.entries(bossMaterials))
    p.materials[key] = Math.min(Number.MAX_SAFE_INTEGER, p.materials[key] + n)
}
