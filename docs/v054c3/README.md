# 0.5.4c.3 review

[12-second Stage 1 recording at 1× with game audio](turns.mp4)

[Title](menu.png) · [320 × 480 title](menu-small.png) · [Settings](settings.png) · [Save slots](slots.png) · [Tutorial](tutorial.png)

[Battle](battle.png) · [320 × 480 battle](small.png) · [Combat log](log.png) · [Hero](hero.png) · [Bag](bag.png)

[Thorn King](stage-10.png) · [Dread Lord](stage-20.png) · [Frost Giant](stage-30.png) · [Ash Tyrant](stage-40.png) · [Void Emperor](stage-50.png)

[Introduction](boss.png) · [Divine Blade](divine.png) · [Enrage](enrage.png) · [Chest](chest.png) · [Summary](summary.png) · [Rebirth](rebirth.png)

## Verification

The baseline was merged commit cd9c068, backed up as backup/v054c2-before-054c3. The save schema stays at 9. Old mid-turn saves keep the action and its impact flag while obsolete initiative credit is discarded.

- All 148 tests passed with `node --test tests/*.test.mjs`. Coverage includes both opening actors, extreme speed ratios, 1× and 2× pose exclusivity, impacts, skipped opportunities, resistance, enrage, queued skills, death, audio handoff, reward protection and slot migration. Updated older time-based assertions to follow the longer actions.
- `URL=http://localhost:3091 SHOTS=docs/v054c3 node tools/mobile.cjs` passed in Chromium. It created three disposable characters, resumed an interrupted fight, exercised all five boss specials, reloaded an open chest, claimed it and verified inventory after Rebirth. The boss screenshots use level and rank fixtures to reach the relevant scenes. The recording uses an ordinary new character, Chromium screencast frames and the game's Web Audio mix.
- Touch layouts passed at 320 × 480, 320 × 568, 360 × 640, 390 × 844 and 412 × 915. Navigation heights were 57–72 CSS pixels. The title also passed full-width checks at four sizes. No physical Android phone was tested.
- All five runs of `node tools/balance.mjs` finished without gear, with Auto Skill and cheapest-rank purchases. At Rebirth 0, 1, 5, 10 and 20, respectively, campaign times were 1094, 1531, 1378, 1532 and 1068 seconds with 1, 4, 2, 3 and 0 defeats. This is a fixed roll simulation excluding menu time and speech. Strict alternation makes basic-only progression harder. The early test now checks defeat at Stage 7 with no upgrades and recovery via upgrades, skills and farming. The basic-only campaign test farms in longer blocks within its original 200 encounters. No opponent stat, loot or currency changes.
- The Thorn King has rotating arm segments. The other four bosses retain painted sprites, with body movement and effects driven by the action clock. The sword bosses rotate their weapons around their painted fists. These sprites do not have separately articulated elbows. At 2×, a long voice can be cut short at handoff to avoid stale speech.

## Paired benchmark

Same host and Chromium, 390 × 844, DPR 2, audio enabled, Stage 1 farming at 1×. Each `tools/benchmark.cjs` run sampled draws for 12 seconds after warmup. Low and Medium used 4× CPU throttling and High used native speed. Values compare 0.5.4c.2 → 0.5.4c.3.

| Mode | FPS | P95 frame interval, ms | Final JS heap, KiB | First battle draw, ms |
| --- | --- | --- | --- | --- |
| Low | 30.03 → 29.88 | 35.7 → 38.0 | 2336 → 2329 | 782 → 642 |
| Medium | 29.67 → 29.89 | 44.2 → 39.5 | 2325 → 2330 | 903 → 729 |
| High | 60.00 → 60.00 | 17.7 → 17.4 | 2392 → 2348 | 265 → 322 |

Encoded load rose from 912,454 to 916,482 bytes. The game artwork and audio files are unchanged. Review media is outside the runtime load. The Low frame interval and High startup were slower in these samples. Short runs include browser and automation variability, exclude GPU and decoded audio memory and cannot predict sustained performance or speaker latency on Android.
