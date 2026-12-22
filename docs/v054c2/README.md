# 0.5.4c.2 review

The branch started at merged commit `0450866`, tagged `backup/v054c1-before-054c2`. No deployment or visibility changes.

## Gameplay captures

[Title](menu.png) · [Three slots](slots.png) · [Tutorial](tutorial.png) · [Battle](battle.png) · [320 × 480](small.png) · [Turn log](log.png) · [Hero](hero.png) · [Bag](bag.png)

[Boss introduction](boss.png) · [Divine Blade](divine.png) · [Enrage](enrage.png) · [Chest](chest.png) · [Victory summary](summary.png) · [Rebirth](rebirth.png)

Chromium captured the actual Canvas and HTML controls. The mobile test creates disposable characters. It uses stage fixtures with level 15 and simulated upgrade ranks to reach the bosses, then runs the real scheduler. The deterministic campaign simulation below runs from Stage 1 independently.

## Coverage

All 129 Node tests passed. The mobile flow completed without page errors. It resumed an opened chest after a full reload, checked the reward type, claimed it and confirmed that the seventh item survived Rebirth. Landscape rotation hid the game on the touch viewport.

- The single scheduler handles entry, initiative, preparation, travel, impact and recovery. The opener is weighted by speed. Initiative costs are bounded and equal speeds alternate. Two consecutive opportunities are the limit before control effects. A two-turn stun can still skip both scheduled hero turns.
- Enemy skills, hero queues, cooldowns, chance and resistance checks, status expiry, Enrage and the delayed ultimate run on the same combat clock. Ordinary actions support 2×. The 3-second ultimate, dialogue and victory sequences stay at normal speed.
- The turn strip opens an 18-event log with effect descriptions. Tap enemies for stats, hold skills for details and tap Map for chapter progress. On short screens, tapping Hero Upgrades expands the controls and suspends combat.
- Save tests include old cooldown conversion, slot isolation, stale writes, protected equipment, HP after armor changes, interrupted actions, full bags, Rebirth and duplicate reward attempts. Slot 1 uses the existing storage key. Graphics preferences and audio settings apply across characters. No reset or delete control.
- The browser test covers menu startup, Settings, New Game, tutorial, Continue, pause, equipment management, all five boss specials, dialogue and Skip Intro. The test uses a browser-only module interception to read gameplay state. The shipped game exposes no test controls.
- Tested touch viewports were 320 × 480, 320 × 568, 360 × 640, 390 × 844 and 412 × 915. Navigation targets measured 57–72 CSS pixels high. Skill diameters ranged from 62 to 82 CSS pixels. No document-level horizontal overflow was detected.

## Balance

Run `node tools/balance.mjs`. Each deterministic simulation uses 30 steps per second, Auto Skill, no equipment and no offline income. It buys the cheapest rank and farms five times after a loss. Time includes entry and transition animations and excludes manual menu time and speech. The final fight column sums active Stage 50 time.

| Rebirths | Stage 50 HP | ATK | Campaign seconds | Losses | Farm kills | Final fight seconds |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 1,377 | 82 | 504 | 0 | 0 | 17.6 |
| 1 | 1,721 | 94 | 543 | 0 | 0 | 19.6 |
| 5 | 3,098 | 144 | 642 | 1 | 5 | 19.4 |
| 10 | 4,820 | 205 | 598 | 0 | 0 | 18.6 |
| 20 | 8,262 | 328 | 554 | 0 | 0 | 19.6 |

The existing 25/15/15/10% linear HP, attack, gold and EXP increments remain. Increasing the Void Emperor's health multiplier from 1.30 to 1.45 extended the simulated R20 fight from 15.4 to 19.6 seconds. A separate basic-only regression allows 200 encounters including failures and farming, up from 100 under simultaneous attacks. Upgraded equipment, different initiative rolls and manual play can change these results. Later runs can be faster because rewards fund extra ranks.

## Performance

The same benchmark ran both versions on the same host sequentially in Chromium. Each test used a cold reload, touch viewport of 390 × 844 at DPR 2, Stage 1 farming at level 6 with Auto Skill and audio, a 1.3-second warmup and 12 seconds of background draws. Low and Medium ran at 4× CPU throttling, High at native speed. Heap is post-GC JavaScript memory at the end, in KiB. P95 measures the 95th percentile interval between canvas draws.

| Mode | FPS before → after | P95 ms before → after | Heap before → after |
|---|---:|---:|---:|
| Low | 30.00 → 30.00 | 36.7 → 36.2 | 2,199 → 2,336 |
| Medium | 30.00 → 30.00 | 36.9 → 36.7 | 2,198 → 2,338 |
| High | 60.01 → 60.00 | 17.6 → 17.7 | 2,280 → 2,357 |

The earlier Medium slowdown did not reproduce on this host. Both builds used the same Medium canvas resolution cap. Menus now suspend combat drawing. The additional interface increases DOM and heap use. Runtime assets remained at 1,684,977 bytes. Cold encoded Stage 1 payload rose from 877,183 to 912,454 bytes. First battle draw took 936/919/307 ms versus 409/277/175 ms, including the new automated Continue and slot taps. Screenshots do not load with the game.

## Reproduce

Run `node --test tests/*.test.mjs` and `node tools/balance.mjs`. Serve the project root over HTTP. With Playwright installed separately and Chromium available, run `URL=http://localhost:8000/ node tools/mobile.cjs` and `URL=http://localhost:8000/ node tools/benchmark.cjs Medium`. Substitute Low and High for the other modes. Set `CHROMIUM_PATH` for a different Chromium path.

These are emulated mobile checks. Physical Android performance, speaker latency, OS interruptions, edge insets and long-session memory behavior still need device testing. The short benchmark excludes GPU and decoded audio memory. Saves remain local to the browser and origin. Use one tab per character. An interrupted boss introduction replays before combat. Audio already spoken during an interrupted attack is not replayed.
