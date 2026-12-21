# 0.5.4c.1 review

[Boss challenge](challenge.png) · [Enrage](enrage.png) · [Defeat](summary.png) · [Campaign complete](clear.png) · [Rebirth](rebirth.png) · [Hero](hero.png) · [Comparison](comparison.png) · [Upgrade](upgrade.png)

These are Chromium screenshots of the live Canvas renderer and controls at 390 × 844. The test used temporary Stage 30 and Stage 50 fixtures with injected hits to reproduce the warning and defeat quickly. The short summary times are from those fixtures.

## Balance

Run `node tools/balance.mjs`. Each row starts a fresh run at the given count with Auto Skill, no worn equipment, no offline income and deterministic drops. The simulation buys the cheapest available rank after each win, and farms five regular enemies after a loss. At 30 steps per second, the clock includes the base cinematic and movement, excludes speech and human menu time, and stops at the final kill. Stage 50 time counts active combat across all attempts.

| Rebirths | Final HP | ATK | Campaign seconds | Losses | Farm kills | Stage 50 seconds |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 1,234 | 82 | 461 | 1 | 5 | 24.2 |
| 1 | 1,543 | 94 | 492 | 1 | 5 | 24.5 |
| 5 | 2,777 | 144 | 582 | 2 | 10 | 37.9 |
| 10 | 4,319 | 205 | 460 | 0 | 0 | 12.0 |
| 20 | 7,404 | 328 | 442 | 0 | 0 | 13.5 |

Enemy HP, attack, gold and EXP add 25%, 15%, 15% and 10% of base per cycle. Hero attack and HP still gain 10% of level and rank-adjusted stats per cycle. Equipment remains additive. The original final boss took about ten seconds under the new scaling. Raising its base HP by 55% broke the existing basic-attack campaign test. The final 30% adjustment passes. Higher cycles can still be faster because extra rewards buy ranks and levels sooner. Optimized gear can shorten these fights further.

## Checks

- `node --test tests/*.test.mjs` passed 116 tests. Coverage includes boss and skill timing, Enrage, special evasion, summary accounting, linear scaling, gear sorting, protected transactions, stale saves, Rebirth, full bags, pending treasure, claim replay and audio lifecycle.
- Chromium restored a saved 38% music setting under both autoplay policies. With activation required, the suspended context ran on a normal touch, including after reload. Simulated hide and show suspended and resumed the boss score. With autoplay allowed, the score loop started without input. The Frost Giant spoke while combat was gated. Switching between Hero, Bag and Upgrade held HP and attack clocks constant.
- A separate Chromium run stepped through normal attacks and Enrage specials in all five scenes, using Skip Intro and controlled cooldowns. At Stage 50 the Divine Blade source started during the raised charge and the victory source played during the celebration. Tapping the dropped chest, claiming the item and opening the Rebirth preview succeeded.
- Upgrade width measured 304, 342 and 391 CSS pixels at 320 × 568, 360 × 740 and 412 × 915. Neither page nor dialog had horizontal overflow.
- Offline Whisper tiny.en recognized the five boss scripts and both Divine Blade calls in decoded Ogg audio. One call transcribed with an extra “The”. The voices are synthesized. Emotional quality, speaker clarity and real Android audio latency still need listening tests. Consecutive calls queue so a rapid manual combo can lag the animation. Ending dialogue takes priority.

## Performance

The same Playwright harness ran both releases in local Chromium with a 390 × 844 touch viewport, DPR 2, cold reload and audio enabled. It counted actual background draws during 12 seconds of Level 6 Auto Skill Stage 1 farming after a 1.3-second warmup. Low and Medium used 4× CPU throttling, High native CPU. First frame is measured from reload. P95 is the 95th percentile interval between draws.

| Mode | 0.5.4c FPS | 0.5.4c.1 FPS | P95 ms before → after | First frame ms before → after |
|---|---:|---:|---:|---:|
| Low | 25.1 | 29.4 | 68.1 → 43.5 | 1709 → 436 |
| Medium | 23.5 | 25.0 | 81.3 → 79.9 | 659 → 773 |
| High | 59.3 | 60.0 | 19.6 → 18.7 | 341 → 229 |

These are single samples on a shared host. Timing varied between runs. Medium missed 30 FPS at 4× throttle and took longer to draw its first frame. Low came close to 30. These measurements cannot establish sustained performance on a physical Android phone.

The assets directory grew from 1,655,737 to 1,684,977 bytes (+1.8%). Cold Stage 1 encoded payload grew from 847,805 to 877,183 bytes. Screenshots and development tools are outside the runtime payload.

To repeat on a local test server with Playwright installed separately, run `URL=http://localhost:8000/ node tools/benchmark.cjs Medium` for each version and substitute Low and High as needed. Set `CHROMIUM_PATH` if Chromium is installed elsewhere. The test uses a disposable browser profile.
