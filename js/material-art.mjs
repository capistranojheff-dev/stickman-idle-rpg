// Small reusable silhouettes, facets and enamel details in a 96-unit grid.
const shapes = {
  scroll: `<g transform="rotate(21 48 48)">
 <path fill="#ffce73" d="M17 18H75V76H18Q26 51 17 18Z"/>
 <path fill="#fff1b0" stroke="none" d="M23 22H66L70 72H27Z"/>
 <path fill="#b86431" d="M17 10H74Q85 18 74 26H17Q5 17 17 10ZM20 68H74Q86 76 74 85H20Q8 76 20 68Z"/>
 <path stroke="#ffdc70" stroke-width="5" d="M18 15H73M21 73H74"/>
 <path fill="#ffe394" d="M12 11H21V25H12ZM66 11H75V25H66ZM14 69H23V84H14ZM65 69H74V84H65Z"/>
 <path fill="#d33146" d="M39 56L36 79L48 72L58 79L55 56Z"/>
 <path fill="#db8728" d="M26 34L48 27L70 34Q69 57 48 66Q27 57 26 34Z"/>
 <path fill="#2689d8" stroke="#fff499" d="M31 37L48 32L65 37Q62 53 48 60Q34 53 31 37Z"/>
 <path fill="#e3ffff" stroke="none" d="M48 34L52 43L61 45L52 48L48 57L44 48L35 45L44 43Z"/></g>`,
  charm: `<path fill="none" stroke="#ffcc49" stroke-width="6" d="M48 33C14 3 82 3 48 33Z"/>
 <path fill="#bf681c" d="M48 18L61 30L79 36L88 55L72 70L48 86L23 70L8 55L17 36L35 30Z"/>
 <circle cx="48" cy="52" r="32" fill="#ffe779"/><circle cx="48" cy="52" r="26" fill="#124955"/>
 <g transform="translate(48 52) rotate(16)">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})"><path fill="#1cbd79" stroke="#033c39" d="M0 0Q-22 -17 -9 -23Q-3 -26 0 -20Q7 -29 12 -19Q15 -10 0 0Z"/><path stroke="#abff8b" d="M-8 -17L0 -5"/></g>`).join('')}</g>
 <path fill="#fff9b1" stroke="#ffac27" d="M48 42L57 52L48 62L39 52Z"/>`,
  stone: `<path fill="#451996" d="M6 67L8 40L29 48L49 8L69 27L65 50L86 38L90 66L63 86L27 85Z"/>
 <path fill="#956aff" d="M28 65L29 33L49 8L69 27L62 63L46 82Z"/>
 <path fill="#deccff" d="M29 33L49 8L69 27L46 39Z"/>
 <path fill="#7338ed" d="M46 39L69 27L62 63L46 82Z"/>
 <path fill="#b98cff" d="M25 80L6 67L8 40L25 53L35 77ZM61 79L68 57L86 38L90 66Z"/>
 <path stroke="#fff5ff" d="M12 49L21 57L24 67M47 43V65M37 30L49 16M72 59L83 48"/>
 <path fill="#fffbbd" stroke="none" d="M46 24L49 34L60 36L50 40L46 53L42 40L30 36L42 33Z"/>`,
}
export const materials = {
  scroll: [
    'Protection Scroll',
    'Turns all destruction risk into failure for one attempt.',
  ],
  charm: ['Lucky Charm', 'Adds 10 percentage points to success, up to 100%.'],
  stone: [
    'Enhancement Stone',
    'Required for +7 through +10. Each attempt uses 1, 2, 3 or 4 stones respectively.',
  ],
}
export const art = Object.fromEntries(
  Object.entries(shapes).map(([key, path]) => [
    key,
    `<svg aria-hidden="true" viewBox="0 0 96 96" stroke="#241530" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${path}<path fill="#fffbd0" stroke="none" d="M80 8L82 16L90 18L82 20L80 28L78 20L70 18L78 16ZM10 8L12 14L18 16L12 18L10 24L8 18L2 16L8 14Z"/></svg>`,
  ]),
)
