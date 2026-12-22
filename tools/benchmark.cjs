const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  })
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    })
    p.on('pageerror', console.error)
    await p.addInitScript((mode) => {
      window.battleFrames = []
      const draw = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function (...a) {
        if (
          a[0].width === this.canvas.width &&
          a[0].height === this.canvas.height &&
          this.canvas.isConnected
        )
          battleFrames.push(performance.now())
        return draw.apply(this, a)
      }
      window.mode = mode
    }, process.argv[2])
    const s = await p.context().newCDPSession(p)
    await s.send('Emulation.setCPUThrottlingRate', {
      rate: process.argv[2] === 'High' ? 1 : 4,
    })
    const url = process.env.URL
    if (!url || !['Low', 'Medium', 'High'].includes(process.argv[2]))
      throw Error('Set URL and pass Low, Medium or High')
    await p.goto(url)
    const menu = await p.locator('#newGame').count()
    if (menu) {
      await p.tap('#newGame')
      await p.fill('#heroName', 'Benchmark')
      await p.tap('#createHero')
      await p.tap('#skipLesson')
    }
    await p.evaluate(() => {
      const k = 'stickman-idle-rpg:player',
        d = JSON.parse(localStorage[k])
      delete d.encounter
      Object.assign(d.player, {
        stage: 1,
        highest: 2,
        level: 6,
        auto: true,
        farming: true,
        graphics: mode,
        reduced: mode === 'Low',
      })
      window.dispatchEvent(new Event('pagehide'))
      localStorage[k] = JSON.stringify(d)
    })
    await s.send('Network.setCacheDisabled', { cacheDisabled: true })
    await p.reload()
    // Initialize the same Playwright selector helpers on both releases.
    await p.locator('main').count()
    if (menu) {
      await p.tap('#continue')
      await p.tap('#characters button:first-child')
    }
    await p.touchscreen.tap(130, 140)
    await p.waitForTimeout(1300)
    console.log(
      process.argv[2],
      await p.evaluate(() => ({
        first: battleFrames[0],
        ready: performance.getEntriesByType('navigation')[0].loadEventEnd,
        bytes: performance
          .getEntries()
          .reduce((a, b) => a + (b.encodedBodySize || 0), 0),
        assets: performance
          .getEntriesByType('resource')
          .filter((x) => x.name.includes('.webp'))
          .map((x) => x.responseEnd),
      })),
    )
    async function sample() {
      await s.send('HeapProfiler.collectGarbage')
      const m = await s.send('Runtime.getHeapUsage')
      console.log(
        Math.round(m.usedSize / 1024),
        await s.send('Memory.getDOMCounters'),
      )
    }
    await sample()
    await p.evaluate(() => (battleFrames.length = 0))
    if (process.argv[3]) {
      for (let j = 0; j < 4; j++) {
        await p.waitForTimeout(Number(process.argv[3]) / 4)
        await sample()
      }
    } else await p.waitForTimeout(12000)
    console.log(
      await p.evaluate(() => {
        let f = battleFrames,
          a = f
            .slice(1)
            .map((v, i) => v - f[i])
            .sort((a, b) => a - b)
        return {
          fps: (1000 * (f.length - 1)) / (f.at(-1) - f[0]),
          p95: a[Math.floor(a.length * 0.95)],
        }
      }),
    )
    await sample()
  } finally {
    await b.close()
  }
})()
