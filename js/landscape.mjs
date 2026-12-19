// Static illustration in a 400 by 440 design space.
export function landscape(w, h, { sky: colors, scene, hills }) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  c.scale(w / 400, h / 440)
  let seed = 125
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function poly(color, ...points) {
    c.fillStyle = color
    c.beginPath()
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1])
    c.fill()
  }
  function rect(color, ...args) {
    c.fillStyle = color
    c.fillRect(...args)
  }
  function disc(color, x, y, r) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, (r * h * 400) / (w * 440), r, 0, 0, 7)
    c.fill()
  }
  const sky = c.createLinearGradient(0, 0, 0, 320)
  colors.forEach((color, i) => sky.addColorStop(i / 4, color))
  rect(sky, 0, 0, 400, 440)
  for (let i = 0; i < 65; i++) {
    const x = rnd() * 400,
      y = rnd() * 119
    disc('#fff4d693', x, y, rnd() + 0.35)
    if (i % 7 === 0) {
      rect('#fff4d6ab', x - 0.45, y - 3, 1, 6)
      rect('#fff4d6ab', x - 2, y - 0.45, 4, 1)
    }
  }
  for (const r of [99, 78, 61, 46])
    disc(r === 46 ? '#fff9cf' : '#ffe49238', 200, 211, r)
  for (const [x, y, size] of [
    [-22, 106, 133],
    [290, 130, 132],
    [40, 141, 98],
    [246, 159, 102],
    [-12, 192, 190],
    [198, 222, 160],
  ]) {
    for (let j = 0; j < 9; j++) {
      const a = x + rnd() * size,
        b = y - rnd() * 17
      poly('#ffd59c73', a - 46, b + 3, a, b, a + 16, b - 4, a + 68, b + 3)
    }
  }
  function ridge(y, color, amp) {
    c.beginPath()
    for (let x = -10; x <= 410; x += 10)
      c.lineTo(
        x,
        y +
          Math.sin(x / 32 + amp) * amp +
          rnd() * 13 -
          Math.abs(x - 200) * 0.23,
      )
    c.lineTo(410, 380)
    c.lineTo(-10, 380)
    c.fillStyle = color
    c.fill()
  }
  ridge(270, hills[0], 17)
  ridge(293, hills[1], 19)
  if (scene === 'castle') {
    // Distant citadel
    const stone = '#88517b'
    rect(stone, 268, 220, 92, 60)
    for (const [x, y, a] of [
      [268, 215, 13],
      [284, 198, 17],
      [307, 174, 20],
      [328, 204, 13],
      [346, 191, 14],
    ]) {
      rect(stone, x, y, a, 80)
      poly(stone, x - 4, y, x + a / 2, y - a * 1.8, x + a + 4, y)
      rect(stone, x + a / 2, y - a * 1.8 - 14, 1, 16)
      poly(
        stone,
        x + a / 2,
        y - a * 1.8 - 14,
        x + a / 2 - 19,
        y - a * 1.8 - 11,
        x + a / 2,
        y - a * 1.8 - 7,
      )
      for (let j = 0; j < 3; j++)
        rect('#ffc083', x + 4 + (j % 2) * 5, y + 5 + j * 10, 2, 5)
    }
  } else if (scene === 'ice') {
    for (const x of [15, 90, 281, 326, 389]) {
      const y = 120 + rnd() * 85
      poly('#5599c4', x - 81, 306, x, y, x + 78, 306)
      poly('#afe7ff', x, y, x + 78, 306, x + 12, 292)
      poly(
        '#efffff',
        x - 24,
        y + 55,
        x,
        y,
        x + 24,
        y + 55,
        x + 7,
        y + 38,
        x,
        y + 60,
        x - 6,
        y + 35,
      )
    }
  } else if (scene === 'fire') {
    poly('#752137', 197, 310, 292, 164, 334, 164, 440, 310)
    poly(
      '#ff7622',
      292,
      164,
      334,
      164,
      351,
      203,
      325,
      182,
      322,
      225,
      309,
      178,
      261,
      215,
    )
    for (let j = 0; j < 55; j++)
      disc('#ffdd79', 312 + rnd() * 70 - 35, 164 - rnd() * 84, rnd() * 2)
  } else if (scene === 'void') {
    disc('#211433', 200, 211, 43)
    for (let j = 0; j < 14; j++) {
      const x = rnd() * 400,
        y = 95 + rnd() * 120
      poly('#491752', x - 8, y, x + 8, y, x, y + 29)
      poly('#ff70aa', x - 8, y, x + 8, y, x, y - 4)
    }
  } else {
    for (const x of [7, 37, 353, 394]) pine(x, 309, 165 + rnd() * 76, '#365960')
  }
  ridge(307, hills[2], 12)
  function pine(x, y, size, color) {
    rect(color, x - size * 0.025, y - size * 0.83, size * 0.05, size * 0.83)
    for (let i = 0; i < 6; i++) {
      const a = size * (0.07 + 0.022 * i),
        b = y - size + i * size * 0.119
      poly(
        color,
        x,
        b,
        x - a,
        b + size * 0.32,
        x,
        b + size * 0.27,
        x + a,
        b + size * 0.32,
      )
    }
  }
  for (let i = 0; i < 75; i++) {
    const x = rnd() * 400
    pine(x, 350, 37 + rnd() * 40 + Math.abs(x - 200) * 0.22, hills[3])
  }
  ridge(345, '#302948', 8)
  for (let i = 0; i < 34; i++) {
    const x = rnd() * 400
    pine(
      x,
      359,
      24 + rnd() * 30 + Math.pow(Math.abs(x - 200) / 200, 5) * 142,
      '#282341',
    )
  }
  rect('#18182f', 0, 355, 400, 90)
  for (let i = 0; i < 55; i++) {
    const x = rnd() * 420 - 20,
      y = 361 + rnd() * 74,
      a = 9 + rnd() * 39
    poly(
      i % 2 ? '#302440' : '#211d37',
      x,
      y,
      x + a,
      y - 4,
      x + a * 0.7,
      y + 16,
      x + 6,
      y + 24,
    )
  }
  for (let x = -4; x < 400; ) {
    const a = 14 + rnd() * 42,
      b = 365 + rnd() * 15
    poly('#683957', x, 356, x + a - 1, 356, x + a - 5, b, x + 8, b + 4)
    poly(
      '#412945',
      x + 8,
      b + 4,
      x + a - 5,
      b,
      x + a - 1,
      358,
      x + a,
      380,
      x + a * 0.4,
      b + 13,
    )
    x += a
  }
  rect('#b85b55', 0, 351, 400, 10)
  for (let i = 0; i < 300; i++) {
    const x = rnd() * 400
    poly(
      i % 2 ? '#ef9150' : '#c65f52',
      x,
      356,
      x + rnd() * 13 - 5,
      352 - rnd() * 12,
      x + 4,
      356,
    )
    rect('#ffcc68', x, 352 + rnd() * 5, rnd() * 7, 1.6)
  }
  rect('#ffd27a', 0, 353, 400, 2)
  if (scene === 'ice' || scene === 'void') {
    rect(scene === 'ice' ? '#defaff' : '#e480ff', 0, 350, 400, 8)
    for (let j = 0; j < 80; j++)
      disc('#ffffffa6', rnd() * 400, 100 + rnd() * 230, rnd() * 1.8)
  }
  return canvas
}
