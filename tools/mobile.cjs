// Playwright smoke test. All characters live in a disposable browser profile.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--autoplay-policy=document-user-activation-required'],
  })
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e))
    p.setDefaultTimeout(10000)
    const tap = (s) => p.tap(s)
    const wait = (ms) => p.waitForTimeout(ms)
    const snap = async (n) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' })
    }
    await p.route('**/js/main.mjs*', async (r) => {
      const response = await r.fetch()
      await r.fulfill({
        response,
        body:
          (await response.text()) +
          '\nwindow.game={battle,sound,dialogue,view,controls}',
      })
    })
    const k = 'stickman-idle-rpg:player'
    await p.goto(process.env.URL)
    await wait(700)
    assert.equal(await p.evaluate((k) => localStorage.getItem(k), k), null)
    for (const [width, height] of [[320,480], [360,640], [412,915], [390,844]]) {
      await p.setViewportSize({width, height})
      const home = await p.locator('#home').evaluate(el =>
        [el.clientWidth, el.scrollWidth, el.scrollHeight <= el.clientHeight])
      assert.deepEqual(home, [width,width,true])
      if (width === 320) await snap('menu-small')
    }
    await snap('menu')
    await tap('#menuSettings')
    await snap('settings')
    await p.locator('#quality').selectOption('Medium')
    await tap('#graphics button')
    for (const name of ['Lance', 'Aria', 'Atlas']) {
      await tap('#newGame')
      await p.fill('#heroName', name)
      await tap('#createHero')
      await p.waitForSelector('#guide')
      assert.equal(await p.evaluate(() => game.battle.order.count), 0)
      if (name === 'Lance') {
        await snap('tutorial')
        await tap('#advanceLesson')
      }
      await tap('#skipLesson')
      await p.waitForFunction(
        () => game.sound.context.state === 'running' && game.sound.loop,
      )
      assert.equal(await p.evaluate(() => game.battle.player.name), name)
      if (name === 'Lance') {
        await p.waitForFunction(() => game.battle.summary.taken > 0)
        await snap('battle')
        await tap('#pauseGame')
        const read = () => p.evaluate(() => game.battle.snapshot())
        const state = await read()
        await wait(600)
        assert.deepEqual(await read(), state)
        assert.equal(
          await p.evaluate(() => game.sound.context.state),
          'suspended',
        )
        await tap('#leave')
        await p.waitForSelector('#continue:enabled')
        await tap('#continue')
        await tap('#characters button:first-child')
        await p.waitForFunction(() => window.game)
        assert.equal(
          await p.evaluate(() => game.battle.units[0].life),
          state.units[0].life,
        )
        assert.equal(await p.isVisible('#guide'), false)
        await tap('nav [data-tab=Bag]')
        const frozen = await read()
        await wait(250)
        await snap('bag')
        await p.selectOption('#slotFilter', 'Weapon')
        assert.equal(await p.locator('.cells [data-id]').count(), 1)
        await tap('.cells [data-id]')
        await tap('[data-action=equip]')
        await p.waitForSelector('[data-action=unequip]')
        assert.match(
          await p.locator('#itemDialog').innerText(),
          /Already Equipped/,
        )
        assert.equal(await p.isDisabled('[data-action=sell]'), true)
        await tap('[data-action=unequip]')
        await tap('[data-action=cancel]')
        await tap('[data-layout=compact]')
        await tap('[data-layout=auto]')
        await tap('nav [data-tab=Hero]')
        await wait(350)
        await snap('hero')
        assert.deepEqual(await read(), frozen)
        await tap('nav [data-tab=Battle]')
        const rect = await p.locator('main section canvas').boundingBox()
        const x = await p.evaluate(() => game.view.bars[1].x)
        await p.touchscreen.tap(
          rect.x + (x * rect.width) / 400,
          rect.y + rect.height * 0.65,
        )
        await p.waitForSelector('#details')
        assert.match(await p.locator('#detailBody').innerText(), /Resistance/)
        await tap('#details button')
        await tap('#turn')
        await snap('log')
        await tap('#details button')
        await tap('#map')
        await tap('#details button')
        for (const [width, height] of [
          [320, 480],
          [320, 568],
          [360, 640],
          [390, 844],
          [412, 915],
        ]) {
          await p.setViewportSize({ width, height })
          await wait(200)
          const info = await p.evaluate(() => ({
            width: document.body.scrollWidth,
            nav: [...document.querySelectorAll('nav button')].map(
              (el) => el.getBoundingClientRect().height,
            ),
            skill: spin.offsetWidth,
            bottom: document.querySelector('nav').getBoundingClientRect()
              .bottom,
          }))
          console.log(width, height, info)
          assert.ok(
            info.nav.every((h) => h >= 48) &&
              info.width <= width &&
              info.bottom <= height + 1 &&
              info.skill >= 56,
          )
          if (height === 480) {
            await snap('small')
            await tap('#toggleUpgrades')
            await p.waitForSelector('#rows')
            await tap('#toggleUpgrades')
          }
        }
        await p.setViewportSize({ width: 390, height: 844 })
      }
      await tap('#pauseGame')
      await tap('#leave')
      await p.waitForSelector('#continue:enabled')
    }
    assert.ok(await p.isDisabled('#newGame'))
    await tap('#continue')
    await wait(300)
    await snap('slots')
    await tap('#characters button:nth-child(3)')
    await p.waitForFunction(() => window.game)
    const box = await p.locator('#blade').boundingBox()
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await p.mouse.down()
    await wait(560)
    await p.mouse.up()
    await p.waitForSelector('#details')
    await tap('#details button')
    await tap('#tempo')
    for (const stage of [10, 20, 30, 40, 50]) {
      // Exercise each existing scene at a reproducible test level, with earned stat ranks simulated.
      await p.evaluate((stage) => {
        const b = game.battle
        Object.assign(b.player, {
          level: 15,
          stage,
          highest: stage,
          completed: stage / 10 - 1,
          result: null,
          ranks: { hp: 32, attack: 15, defense: 15 },
          auto: false,
        })
        b.reset()
        b.order.next = 1
        b.attacks = 2
        b.emit('round', {})
      }, stage)
      await p.waitForFunction(() => game.dialogue.boss && !game.view.loading)
      if (stage === 50) {
        await p.waitForFunction(
          () => game.dialogue.turn === 'boss' && game.dialogue.spoken,
        )
        assert.equal(await p.evaluate(() => game.battle.active), false)
        await snap('boss')
      } else await tap('#skipIntro')
      await p.waitForFunction(() => game.battle.warning)
      assert.equal(await p.evaluate(() => game.battle.action.i), 1)
      await p.waitForFunction(() => game.battle.action?.elapsed > 0.4)
      await snap('stage-' + stage)
      await p.waitForFunction(() => game.battle.attacks === 3)
      console.log('Special complete', stage)
    }
    await tap('#auto')
    await p.waitForFunction(
      () => game.battle.casting?.id === 'blade' && game.view.lift > 0.8,
    )
    await snap('divine')
    await p.waitForFunction(() => game.battle.enraged, null, { timeout: 30000 })
    await snap('enrage')
    await p.waitForSelector('#chestTarget', { timeout: 30000 })
    await snap('chest')
    await tap('#chestTarget')
    await p.waitForSelector('#claim')
    const rolled = await p.evaluate(() => game.battle.player.chest.type)
    await p.reload()
    await tap('#continue')
    await tap('#characters button:nth-child(3)')
    await p.waitForSelector('#claim')
    assert.equal(await p.evaluate(() => game.battle.player.chest.type), rolled)
    await tap('#claim')
    await p.waitForSelector('#rebirth')
    await snap('summary')
    await tap('#rebirth')
    await wait(200)
    await snap('rebirth')
    await tap('#confirmRebirth button[value=confirm]')
    await p.waitForFunction(() => game.battle.player.lifetime.rebirths === '1')
    assert.deepEqual(
      await p.evaluate(() => [
        game.battle.player.stage,
        game.battle.player.bag.cells.filter(Boolean).length,
      ]),
      [1, 7],
    )
    await p.setViewportSize({ width: 844, height: 390 })
    assert.equal(await p.isVisible('main'), false)
    assert.deepEqual(errors, [])
    console.log('Passed mobile flow')
  } finally {
    await browser.close()
  }
})()
