# Changelog

## 0.5.4c.3 — Strict alternating turns and mobile design

- Speed weights only the opening roll. Pass control after recovery and a 320 ms pause. Stun and Freeze consume the owner's scheduled opportunities. Discard old speed credits when continuing a fight.
- Synchronize movement, projectiles, contact, recoil, return and audio with the current action. Extend Whirlwind Slash and Shadow Dash, preserve Divine Blade's 2.3-second impact and move damage text below the fighters.
- Rotate the Thorn King's arm at fixed lengths, attach the two sword bosses' weapons to their painted fists and adjust boss headroom. Show active and skipped turns, full cooldown labels and grounded highlights.
- Widen portrait layouts, enlarge the title hero, controls and labels, and show portrait cards for occupied slots. Retain the existing storage keys, equipment and progression.

## 0.5.4c.2 — Turn-based combat, mobile UI and adventure startup

- Resolve one action at a time with speed-based initiative, turn cooldowns, queued skills, enemy specials and nine status effects. Keep full-length introductions and Divine Blade.
- Add the turn strip, recent events, inspection, chapter progress, speed selection and pause controls. Increase the final boss health multiplier from 1.30 to 1.45 while retaining linear Rebirth scaling.
- Add three named local saves, shared settings, a title menu, optional tutorial and encounter recovery. Existing characters remain in Slot 1.
- Expand portrait controls, equipment filters, compact and automatic sorting, and the Rebirth comparison.

## 0.5.4c.1 — Combat, Audio and Rebirth

- Restore audio on load when allowed, with first-touch recovery. Refresh five challenges, extend Divine Blade and rotate victory calls.
- Add boss-specific attacks, warning markers, optional impact shake and Enrage at 30% HP. Shadow Dash can evade special attacks.
- Increase Void Emperor base health by 30%. Preview linear enemy and reward modifiers before Rebirth. Show active time and damage totals after defeat or boss loot.
- Pause combat in Hero and Bag. Sort gear without moving saved slots, enlarge controls and show equipped status and upgrade shortages. No save migration required.

## 0.5.4c — Batch Selling, Dismantling and Crafting

- Review single or batch sales and dismantling. Keep equipped and locked gear safe and require extra confirmation for upgraded, Legendary and Mythic gear.
- Earn stackable Magic Dust and craft stones, charms or scrolls in chosen quantities. Save version 9 preserves existing materials and equipment.
- Separate Upgrade and Crafting tabs under Equipment Upgrade. Existing upgrade costs, stats, protection and odds are unchanged.

## 0.5.4b — Enhancement Materials and Equipment Protection

- Add stackable materials to Bag, a one-time starter package and guaranteed materials alongside eligible boss chests. Save version 8 keeps equipment, enhancements and progress intact.
- Require 1–4 stones for +7 through +10. Confirm permanent destruction risk, protect equipment with a scroll or increase success with a charm. Save all costs and results in one write.
- Compare enhanced stats side by side and preview effective odds in wider, scrollable portrait dialogs.

## 0.5.4a — Blacksmith and Equipment Enhancement Foundation

- Open the Blacksmith from Bag or Hero inspection for any equipment slot. Preview the next stat, price and effective odds through +10.
- Add 10% of the original stat per success. Charge gold per attempt and count all destruction rolls as ordinary failures. No item or level loss.
- Save the outcome and gold together. Retain gear across Rebirth and treat existing items as +0.

## 0.5.3.3 — Enhanced Combat Experience

- Queue skill calls, rotate three attack and three pain reactions, and announce each skill on the battlefield.
- Charge Divine Blade with two extended voice takes. Land one downward hit at 1.8 seconds, followed by a golden shockwave and recovery through 2.5 seconds.
- Give Wraiths magical orbs and Sentinels ranged bolts while keeping melee and boss timings. Dissolve Wraiths and collapse defeated bosses and heroes.
- Emphasize critical hits and add optional vibration for critical hits, ultimate impacts, boss specials and rare loot. Low graphics omits shake and reduces particles.

## 0.5.3.2 — Voice Quality and Audio Improvements

- Replace the previous voice bank with a male hero and five distinct English boss voices. Preserve the boss scripts, captions and Skip Intro.
- Add three swing grunts and two pain responses. Space reactions apart and prioritize named skill calls and the victory cheer.
- Restore audio preferences at startup, prioritize the current score, reuse cached compressed files and start decoding on the first permitted gesture.
- Keep the existing music, effects, character animation, save schema and gameplay.

## 0.5.3.1 — Character Voice Acting and Boss Dialogue

- Add English hero calls for skills, defeat, Rebirth and the approved victory animation, with alternate skill takes and a shared cooldown.
- Give each of the five bosses a voiced challenge and the hero a reply. Keep combat paused until FIGHT, including after Skip Intro.
- Add independent voice volume, speech and subtitle controls. Preserve existing audio preferences and player saves.
- Reuse one hero bank, load the relevant boss on demand, and lower music during speech.

## 0.5.3 — Sound Effects and Background Music

- Add five original chapter themes, a boss battle loop and a victory fanfare timed to the approved celebration.
- Add footsteps, sword swings, impacts, critical strikes, three skill sounds, boss roars, level-ups, chest landing and opening, and four loot reveal sounds.
- Enable sound after interaction, suspend it when hidden and save independent music, effects and mute preferences in Settings.
- Keep the existing combat loop, art, campaign, Pages path and save format.

## 0.5.2.1 — Critical Animation and Mobile UI Fix

- Start regular encounters and retries with a 0.5 second ready stance and 0.9 second approach. Freeze attacks, damage and skill casting until entry ends.
- Finish the boss defeat, raise the sword and hold it for 1.5 seconds before dropping the saved chest. Keep the existing one-per-cycle limit.
- Preload the next chapter on clear, hold the last cartoon frame during decoding and retry failed loads. Only draw classic characters by explicit choice.
- Increase the visible skill circles to 64–72 CSS pixels and enlarge the SVG icons and lock labels.
- Version the page, module graph, stylesheet and artwork together. Save version 7 remains unchanged.

## 0.5.2 — Natural Combat and Visual Polish

- Add an opening guard stance and a brief approach before regular fights. Block attacks and skills during entry.
- Synchronize attack poses with impact, limit simultaneous lunges, and animate knockback, recovery, defeat and boss victory. Walk between regular fights with a subtle camera pan on Medium and High.
- Highlight critical hits in gold, tint sword trails by rarity, and add a short Divine Blade burst.
- Use four evenly spaced 56–64 CSS pixel controls, full skill names and centered cooldown numbers. Reserve space for navigation icons, labels and the bottom safe area.
- Keep save version 7, equipment, Rebirth, campaign stages and boss rewards unchanged.

## 0.5.1 — Complete Fantasy Cartoon Overhaul

- Extend the cartoon hero, enemy artwork and battle effects across all 50 stages. Refresh forest lighting and add four illustrated chapter backgrounds.
- Share equipment sprites and rarity finishes across the character, Bag, rewards and item details. Increase skill button height and use circular controls.
- Keep shared sprites cached while replacing chapter-specific artwork on transitions. Retain classic artwork and Low, Medium and High settings.
- Stop issuing Solar Crest and Moonfang in new starter bags. Keep the item definitions, existing inventory, save format and earned drop rates.

## 0.5 — Fantasy Cartoon Visual Overhaul (review prototype)

- Introduce a layered swordsman, Shade and Stage 10 Thorn King in Forgotten Forest. Keep the other enemy models and chapters unchanged for review.
- Show equipped swords, helmets, breastplates and boots in battle and on the Hero screen. Attach HP bars to the animated poses.
- Refresh navy and gold panels, skill badges, cooldowns and inventory highlights.
- Add Low, Medium, High and classic artwork controls beside the gold counter. Reuse save version 7, combat timing, chest eligibility and the existing animation loop.

## 0.4.1 — Boss Loot and Farming Balance

- Each boss awards one chest per Rebirth cycle. Save version 7 keeps existing gear and pending treasure, including drops earned while farming in 0.4.
- Farm regular monsters for gold and EXP from the defeat screen. Skip boss stages and return to the highest unlocked stage with Return to Adventure.
- Replace boss farming choices with chapter progression or confirmed Rebirth. Existing boss farms move back to a regular stage after pending rewards are resolved.
- Give all five bosses distinct 2.5-second entrances, attacks and defeats. Add impact timing, temporary frost slow, burn damage and a saved reduced-effects setting.

## 0.4 — Boss Treasure Chests, Equipment and Inventory

- Drop one free chest on the battlefield after every boss defeat. Tap the landed chest to reveal an item and claim it before continuing.
- Show Normal 75%, Epic 20%, Legendary 4.5% and Mythic 0.5% odds. Scale bonuses with stage and rarity.
- Add procedural chest effects, SVG equipment artwork, visible equipped swords and item locks.
- Save version 6 preserves sealed and revealed treasure across reloads, including when the bag is full. Preserve existing gear, Rebirth counts and starter grants.

### Equipment and inventory foundation

- Add Hero, Battle and Bag navigation. Combat continues in the background. Quest and Shop show Coming Soon.
- Add six gear slots and six rarities. Inspect, compare, swap or unequip items. Selling requires confirmation and equipped gear cannot be sold.
- Add 40 bag cells and eight one-time starter items. Save version 5 retains gear and equipped choices through Rebirth. Existing Rebirth counts and campaign progress carry forward.
- Add basic attack speed and critical hit calculations. Show stat contributions and mark critical damage in gold.
- Enlarge skill touch targets to at least 48 CSS pixels and display full names, level locks and countdowns.

## 0.3.2 — Rebirth recovery

- Recover missing chapter counts from saved victories and farming, including repeat Stage 50 clears. Reaching the boss alone does not qualify.
- Show Rebirth Now above Continue Farming, preview both permanent bonuses before confirmation, and keep the counter and game version visible.

## 0.3.1 — Skill UI Fix, Rebirth System, and Dynamic Health Bars

- Reserve three compact skill slots and a small Auto Skill toggle above Hero Upgrades. Version static asset URLs for the Pages deployment.
- Attach names and smooth health indicators to animated fighters, with delayed damage trails.
- Unlock Rebirth at Stage 50. Confirm to start a new run with an additive 10% ATK and Max HP bonus. Enemy ATK and HP increase by 6% per cycle. Farming remains free.
- Save format 4 migrates previous saves without starting a new run. Existing clears count toward Rebirth. Track lifetime progress separately from campaign gold and resettable upgrades.
- Derive the campaign limit from chapter data and unlock the next adventure when an expansion is available. No new stages in this release.

## 0.3 — Skills and Ultimate Update

- Unlock Whirlwind Slash, Shadow Dash and Divine Blade at levels 2, 4 and 6. Dash provides brief invulnerability.
- Tap to cast or enable Auto Skill. The skill bar shows level requirements, queued casts and remaining cooldowns.
- Reuse the existing Canvas loop for spinning, dash and ultimate effects. Skills and basic attacks share one hero action at a time.
- Save format 3 upgrades formats 1 and 2 on the same storage key. Auto Skill defaults to off. Cooldowns persist through retries, farming, chapter transitions and reloads. They pause outside active combat.

## 0.2 — Combat and Progression Update

| Stages | Chapter | Boss |
| --- | --- | --- |
| 1–10 | Forgotten Forest | Thorn King |
| 11–20 | Shadow Kingdom | Dread Lord |
| 21–30 | Frozen Lands | Frost Giant |
| 31–40 | Inferno Valley | Ash Tyrant |
| 41–50 | Dark Abyss | Void Emperor |

- Each chapter has a distinct landscape and enemy palette. Only the active background is generated and cached.
- Bosses have larger health bars, an entrance animation and a warning before each heavy strike.
- Boss victories pause progression. Regular boss rewards are triple the stage rate. The first clear adds four times the stage number in gold and twice the stage number in EXP.
- Defeat pauses combat without losing progress. Retry, upgrade or farm an earlier stage. Farming repeats until you choose to return or lose a fight.
- Completing Dark Abyss ends the campaign. Farming and replays remain available.
- Portrait layouts use the full mobile viewport width.
- Save format 2 keeps the existing storage key, currency, EXP, level and upgrades. Version 0.1 recorded only the current stage. Migration uses it as the highest known unlock and counts earlier chapters as completed. Saves past Stage 50 retain their original stage in legacyStage and resume farming Stage 50. New saves remember pending decisions, completed chapters and the highest unlock.

## 0.1 — Initial release

Automatic combat, hero upgrades, leveling, stage progression, boss fights and capped offline gold.
