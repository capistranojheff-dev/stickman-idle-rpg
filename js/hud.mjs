import { effects, resistance } from './status.mjs'
import { speeds, enemyMove } from './turns.mjs'
import { chapters, chapterAt, stages } from './data.mjs'
import { skills } from './skills.mjs'
const get = (id) => document.getElementById(id)
export function hud(b, view, signal) {
  const dialog = get('details'),
    line = get('turn'),
    icons = get('conditions')
  function inspect(title, lines) {
    get('detailTitle').textContent = title
    get('detailBody').textContent = lines.join('\n')
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }
  function statuses() {
    return b.units.flatMap((u, i) =>
      Object.entries(u.effects).map(([id, { turns }]) => {
        const [icon, name, tip] = effects[id]
        return {
          icon: icon + turns,
          text:
            (i ? u.name : 'Hero') + ' · ' + name + ' ' + turns + (turns === 1 ? ' turn — ' : ' turns — ') + tip,
        }
      }),
    )
  }
  const names = ['Hero', 'Enemy']
  line.onclick = () => {
    const a = b.action
    inspect('Combat log', [
      ...(b.player.result
        ? ['Battle complete']
        : [a ? a.name : 'Ready', 'Next · ' + names[b.order.next]]),
      ...statuses(),
      '',
      'Latest first',
      ...b.log,
    ])
  }
  const inspectEnemy = () => {
    const [, e] = b.units
    const move = enemyMove(
      e,
      b.pattern,
      chapterAt(b.player.stage).scene,
      e.boss ? 2 : 1,
    )
    inspect(e.name, [
      Math.round(e.life) + ' / ' + Math.round(e.hp) + ' HP',
      'Attack ' + e.attack + ' · Defense ' + e.defense,
      'Speed ' +
        speeds(b.units)[1] +
        ' · Resistance ' +
        Math.round(resistance(e) * 100) +
        '%',
      move.name +
        ' · ' +
        effects[move.effect][1] +
        (e.boss ? ' every third attack' : ' on attack 2, then every third'),
      e.boss ? 'Enrages at 30% HP' : '',
      ...statuses(),
    ])
  }
  view.canvas.addEventListener(
    'click',
    (e) => {
      const r = view.canvas.getBoundingClientRect()
      if (
        !b.player.chest &&
        !b.player.result &&
        Math.abs(
          ((e.clientX - r.left) * 400) / r.width - (view.bars[1].x || 296),
        ) < 75
      )
        inspectEnemy()
    },
    { signal },
  )
  get('map').onclick = () =>
    inspect(
      'Adventure',
      chapters.map(
        (c, i) =>
          (b.player.completed > i
            ? '✓ Completed'
            : Math.floor((b.player.stage - 1) / stages.bossEvery) === i
              ? '◆ Current'
              : b.player.highest > i * stages.bossEvery
                ? 'Open'
                : 'Locked') +
          ' · ' +
          c.name,
      ),
    )
  const tips = [
    'May lower defense for two turns.',
    'Evade the next enemy attack.',
    'Charge for 2.3 seconds. Gain a shield after impact.',
  ]
  skills.forEach((s, i) => {
    const btn = get(s.id)
    let hold
    const cancel = () => clearTimeout(hold)
    function show() {
      inspect(s.name, [
        'Unlock at Lv. ' + s.level,
        s.power * 100 + '% ATK · ' + s.turns + ' hero turns to recharge',
        tips[i],
        'Turn Auto Skill off to queue one skill.',
      ])
    }
    btn.addEventListener(
      'pointerdown',
      () => {
        cancel()
        hold = setTimeout(show, 480)
      },
      { signal },
    )
    for (const event of ['pointerup', 'pointercancel', 'pointerleave'])
      btn.addEventListener(event, cancel, { signal })
    btn.oncontextmenu = (e) => {
      e.preventDefault()
      cancel()
      show()
    }
  })
  let speed = 1
  get('tempo').onclick = (e) => {
    speed = 3 - speed
    e.currentTarget.textContent = speed + '×'
  }
  return {
    feedback(type, data) {
      if (type === 'turn') return
      const text =
        type === 'evade'
          ? b.log[0].split(' · ')[0]
          : data.critical
            ? 'Critical!'
            : ''
      if (text && b.action) b.action.feedback = text
    },
    get speed() {
      return speed
    },
    inspect,
    update() {
      const a = b.action
      const who = a ? names[a.i] : names[b.order.next]
      line.dataset.side = a ? names[a.i] : ''
      get('actor').textContent = b.player.result
        ? 'Battle report'
        : b.entry
          ? 'Preparing'
          : b.statusTurn
            ? 'Status damage'
            : a ? who + ' Turn' : 'Ready'
      const status = statuses()
      icons.textContent = b.player.result
        ? 'Combat log ▾'
        : [a?.skip ? a.skip + ' · Skipped' : a?.feedback || a?.name,
            ...status.map((s) => s.icon)].filter(Boolean).join(' ') ||
          'Next · ' + names[b.order.next] + ' ▾'
      icons.title = status.map((s) => s.text).join('\n')
    },
  }
}
