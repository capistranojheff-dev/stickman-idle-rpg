# Stickman Idle RPG v0.5.4c.3 · Alternating combat and mobile design

A portrait auto-battler built with HTML, CSS, vanilla JavaScript and Canvas 2D.
All artwork is bundled locally. No installation, build step, account or external assets are required.

[See the release checks and gameplay screenshots](docs/v054c3/README.md). Run `node tools/balance.mjs` for five deterministic campaigns.

## Start an adventure

Choose **Continue** and tap a saved hero, or use **New Game** to name a hero in the first empty slot. Three local characters can share a browser. The title screen waits for your selection. Settings are shared. The six short lessons are optional and only appear on new characters.

Tap **Ⅱ** to pause and return to the menu. Hero, Bag, dialogs and the compact upgrade drawer suspend combat too. Tap **Map** for chapter progress and the center of the turn strip for the last 18 events and status descriptions. Tap a fighter on the enemy side for its stats. Hold a skill for details.

## Audio

Sound starts automatically where permitted. Otherwise tap anywhere to enable it. Open the gear beside the gold counter to adjust Music, Sound effects, Voice or Mute All. The sliders save immediately under `stickman-idle-rpg:audio`, independently of the version 9 character save. Hiding the page suspends playback. An already muted session stays silent.

The five chapter scores and the boss score are original eight-bar loops composed for this game. All instruments and sound effects were synthesized from scratch using oscillators, envelopes and filtered noise. No external samples are required. Files are mono Ogg Vorbis at 24 kHz. The game prioritizes compressed bytes for the current score and primes the enabled shared banks before the first tap. Playback and decoding use one Web Audio context shared across reload recovery and gesture retries within a page. Release-tagged URLs allow browser cache reuse across reloads. The victory fanfare uses the music slider and spans the sword lift and 1.5-second celebration.

The existing animation loop supplies movement and attack phases. Combat events supply skill casts, damage and level-ups. The chest sequence supplies ground contact, opening and rarity reveal. The mixer limits simultaneous cues to six, with one voice per cue and a single looping score. If the browser cannot decode a file, the game continues silently for that sound. Missed cues are never replayed late.

## Character dialogue

Use **Voices** and **Subtitles** independently in Settings. Mute All leaves captions available. The game lowers the music while a line plays, then restores the selected level.

The hero alternates between two calls per skill and clears stale calls before the opposing action. Defeat, confirmed Rebirth and the start of the victory pose have priority over skill calls. A single speaker plays at a time. During boss entrances the challenge and reply use the temporarily locked action row. **Skip Intro** jumps to **FIGHT**. Both paths keep attacks and damage disabled until that cue ends.

A shared 2.6-second cooldown limits attack and damage reactions. Repeating the same kind of reaction requires another 1.5 seconds. Skill calls and the victory cheer can interrupt a grunt. Grunts have no text overlay.

[Watch the battlefield recording with game audio](docs/v0533/combat.mp4). The English clips were synthesized offline with Kokoro v1.0, with custom vocal emphasis and dynamics. The game uses the recorded timing without changing pitch. No speech service or voice model runs on the phone. The shared hero bank is reused, and only the current boss clip is requested during an introduction. See [voice credits](assets/audio/voice/CREDITS.txt).

## Cartoon artwork

All 50 stages use the cartoon swordsman, three regular enemy designs and five chapter bosses. The hero's visible equipment shares artwork with the Bag, item details, chest rewards and Hero screen.

Tap the gear beside your gold to choose Low (reduced effects and resolution), Medium (default) or High (up to 60 FPS). **Use classic artwork** restores the original battle art. Players who already enabled reduced effects start on Low. Settings are optional fields in save version 7.

The current chapter uses shared WebP sheets and regular enemy sprites. Clearing a chapter preloads the next background and boss. The previous frame stays visible until all new artwork has decoded. Combat waits during loading. The static background is cached at the battlefield resolution. The two sprite sheets supply modular body parts, weapons, and gear. The same animation phases drive both rendering styles. No separate animation loop or sprite library is required.

## Release caching

Use the [versioned game link](https://capistranojheff-dev.github.io/stickman-idle-rpg/?v=054c3) after deployment to request fresh HTML. The HTML import map, module entry, stylesheet, WebP and audio URLs share the same release tag. An already open tab keeps its loaded version until navigation. Refresh without clearing site data so local saves remain available.

## Run

From this directory, with Python 3 installed, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open the root page on port 8000 in a modern browser. Use HTTP because the game uses ES modules.
For phone testing, serve the project through a static web host that serves .mjs as JavaScript.
Hold the phone upright. On desktop the game stays in a centered portrait panel.

## Play

Each regular encounter starts with a 0.5 second guard and a 0.9 second approach before either side can attack or cast. After a win, the hero walks into the next encounter. Bosses retain their cinematic entrances and the hero raises his sword for 1.5 seconds before the treasure drops.

The first actor is drawn in proportion to speed. After that, turns alternate strictly. A stunned or frozen fighter forfeits each affected opportunity. Each recovery is followed by a 320 ms handoff at 1×. Recovery and projectile travel belong to the active turn. Tap **1×** to accelerate ordinary actions. Dialogue, introductions, Divine Blade, victories and chest animations keep their original pace.

The swordsman fights automatically. Spend gold on Attack, Max HP and Defense.
Each victory awards gold and EXP. Leveling improves all three stats.
Each fight starts at full health. Every tenth stage ends a chapter. A boss
warns you before every third hit. At 30% HP, Enrage shortens attack preparation by 10% and adds 12% post-defense damage once per fight. A direct boss hit is capped at 55% of Max HP. Spend gold during combat or after defeat.

- **Chapter Cleared** and **Defeated** show active battle time and actual damage dealt and taken, excluding overkill. Chapter Cleared shows the total rewards, including any first-clear bonus.
  Choose Next Chapter after claiming the chest, or Rebirth Now at the finale.
- **Defeated** pauses play. Retry the same fight, upgrade while paused, or farm
  the closest earlier regular stage. Stage 1 has no earlier stage to farm.
- **Farming** repeats one stage for gold and EXP until you tap Return to Adventure
  to resume at the highest unlocked stage. Boss stages are skipped.

Boss entrances take 2.5 seconds plus the challenge and reply. Wait for FIGHT to finish before attacking.
The Frost Giant can slow initiative for two opportunities and the Ash Tyrant
can inflict two burn ticks. Select Low in Graphics to reduce effects.
The setting persists across reloads and Rebirth.

## Equipment and inventory

Open **Bag** to inspect the six starter items. New players receive one set, initially unequipped. Previously granted Solar Crest and Moonfang items remain in existing saves. Select an item to compare its bonus
against your current gear. Equipping a replacement leaves both items in
their original cells. The 40 slots include equipped items.

Open **Hero** for the six equipment slots and a breakdown of total stats.
Select a worn item to unequip it, or an empty slot to open the bag. You can
sell unequipped gear for campaign gold after confirmation. Sales are permanent.
Use **Lock** to protect an item from sale. Unlock it before selling.

### Free boss chests

Each boss drops one free chest per Rebirth cycle on the battlefield.
Tap it after it lands, then tap **Claim Item** to continue. The game saves the
drop at defeat. Returning to the game resumes the same chest or revealed item.
If all 40 cells are occupied, sell an unlocked, unequipped item in Bag, then
return to Battle to claim the pending reward. Combat waits until you claim.

Each chest contains one item. The odds are **Normal 75%**, **Epic 20%**,
**Legendary 4.5%** and **Mythic 0.5%**. Each of the six slots has an equal
chance. Bonuses scale with boss stage and rarity. Starter gear retains its
original stats and rarity labels. Repeat kills earn no extra first-clear bonus.

- Weapons, helmets and armor add flat Attack, Defense and Max HP after Rebirth bonuses.
- Boots improve the chance to act first. Skill cooldowns are unchanged.
- Rings add critical chance. Critical damage starts at 150% and necklaces add
  percentage points. Basic attacks and skills each roll once per hit.

Hero and Bag pause combat and cooldowns. Sort equipment by rarity, slot, effective numeric bonus or upgrade level. **Compact Bag** commits the displayed sort order and packs all gear together without changing IDs. **Auto Sort** remembers the sort for that character. Filtering only changes the view. A dot on Battle indicates a pending result.
Quest and Shop are placeholders.

## Batch actions and crafting

In **Bag → Equipment**, choose **Batch Sell** for gold or **Batch Dismantle** for Magic Dust. Tap items or use the Normal and Epic selectors. Normal includes legacy Common gear. Automatic selection skips upgraded, Legendary and Mythic items. Manually selected valuable items require a second confirmation. Equipped or locked equipment cannot be sold or dismantled.

Review the exact amounts before confirming. Dust starts at 5 for Normal or Common, 8 for Uncommon, 12 for Rare, 20 for Epic, 40 for Legendary and 80 for Mythic or Mythical. Each upgrade level adds 10% of the base yield, rounded up once on the total per item.

Open **Upgrade → Crafting** from inspection, or **Bag → Materials → Crafting** even with no equipment. Select a recipe and quantity. Each Enhancement Stone costs 10 dust, Lucky Charm 25 and Protection Scroll 50. Dust stacks separately from the 40 slots and survives Rebirth.

## Upgrade

Inspect equipment in Bag or Hero, then tap **Upgrade**. All six slots start at +0. Each success adds 10% of the original item stat, including fractional points. At +10 the original item stat doubles. Enhancements survive Rebirth.

Open **Bag → Materials** to see your stacks. New and migrating saves receive 2 Protection Scrolls, 3 Lucky Charms and 6 Enhancement Stones once. Each eligible boss victory adds 1 scroll, 1 charm and 4 stones when the chest drops, even with a full equipment bag. Each boss pays once per Rebirth. Materials survive Rebirth and use none of the 40 equipment slots.

Each attempt costs 10 × target level squared in gold. Failure keeps the level. Destruction removes the item permanently, including equipped or locked items. Lock prevents selling and dismantling. Confirm any unprotected risk before spending.

| Target | Stones | Success | Failure | Destruction |
|---|---:|---:|---:|---:|
| +1 to +3 | 0 | 100% | 0% | 0% |
| +4 | 0 | 90% | 10% | 0% |
| +5 | 0 | 80% | 20% | 0% |
| +6 | 0 | 70% | 30% | 0% |
| +7 | 1 | 60% | 35% | 5% |
| +8 | 2 | 45% | 45% | 10% |
| +9 | 3 | 30% | 55% | 15% |
| +10 | 4 | 20% | 60% | 20% |

One Protection Scroll converts all destruction risk to failure. One Lucky Charm adds 10 percentage points to success, taking from failure first and capping success at 100%. Select either or both before each attempt. Options with no benefit are disabled. The displayed odds include your selections. Every committed attempt consumes the shown gold, required stones and selected materials together. Use one game tab at a time. Reload a stale tab if another tab updated your save.

## Skills

Tap a skill between the battlefield and upgrades. Unlocks follow your current
hero level, including on older saves. Auto Skill starts off. Turn it on to
prefer an efficient finishing move or save health with Shadow Dash before a boss special. Basic attacks continue automatically.

| Skill | Level | Damage | Cooldown |
| --- | --- | --- | --- |
| Whirlwind Slash | 2 | 200% ATK | 3 turns |
| Shadow Dash | 4 | 300% ATK | 4 turns |
| Divine Blade | 6 | 600% ATK | 8 turns |

Divine Blade charges for a downward hit at 2.3 seconds and finishes recovery at 3 seconds. Wraiths cast orbs and Sentinels fire bolts. Their projectiles travel for 0.42 seconds and expire if the shooter dies. Turn on **Vibration** in Settings for impact and rare loot feedback on supported devices.

With Auto Skill off, queue one ready skill for the next available hero action. Shadow Dash evades the next enemy attack. Divine Blade grants a short shield. Whirlwind Slash can break defense. Recharge counts subsequent hero opportunities, including skipped ones, and carries across stages, defeat and reload.

Stun and Freeze share a two-opportunity immunity after a skip. Burn and Poison deal periodic damage. Slow lengthens basic preparation by 25%, Silence blocks skills, Defense Break weakens armor, Shield reduces incoming damage and Regeneration restores HP. Durations count the affected fighter’s opportunities. Bosses resist 45% of resistible effects, ranged units 20% and others 15%.

## Rebirth

Clear Stage 50 to unlock Rebirth permanently. Each run must clear that stage
once before claiming its reward. Choose **Rebirth Now** at campaign completion. Canceling leaves
the run intact. Confirming starts at Stage 1, level 1, with campaign gold,
EXP, upgrades, skills, cooldowns and chapter clears reset. Auto Skill preference,
lifetime records, gear, inventory and permanent balances survive. Each Rebirth adds 10% of
base ATK and Max HP, including level and upgrade contributions. Enemies gain
15% of base ATK and 25% of base HP per cycle. Combat gold increases by 15% and EXP by 10% per cycle. Combat stats round to whole numbers.

## Saves

See [the changelog](CHANGELOG.md) for chapters and save migration details.

Progress saves locally at turn and impact checkpoints, after purchases and when leaving. Slot 1 keeps the original key. Slots 2 and 3 use suffixes `:2` and `:3`. The first load converts old seconds into a rounded-up proportion of turn cooldowns. The optional encounter record preserves HP, effects, queued actions, projectiles and initiative. Interrupted introductions replay. Pending rewards take precedence over combat. Hidden tabs
stop combat and drawing. Returning awards 2 gold per full minute away, up to
480 gold for four hours. Use one tab for each save. Clearing site data removes
progress. If storage is blocked or the save version is unsupported, the affected slot is unavailable and cannot be overwritten from New Game.

## Development

- Save version 9 adds Magic Dust at zero without replacing existing stacks.
- Save version 8 adds independent material stacks. The migration from version 7 grants the starter package once.
- Save version 7 records boss stage IDs against the current Rebirth count. Earlier clears, unlocked stages and outstanding items establish past rewards. Old boss farms move to the previous regular stage after pending treasure is claimed.
- `js/bosses.mjs` defines attack patterns and farming rules. `js/cinematics.mjs` draws procedural effects during the existing render pass.

- `js/items.mjs` defines slots and starter items. `js/loot.mjs` sets boss weights and stat scaling.
- `js/chest.mjs` handles opening and claiming. `js/treasure.mjs` connects battlefield input to the single render loop. `js/treasure-art.mjs` and `js/art.mjs` draw the chest and gear.
- `js/equipment.mjs` manages the fixed-capacity bag, unique IDs and equipped bonuses.
  Check the return value of `addItem` before consuming a future reward.
- `js/screens.mjs` handles navigation, item inspection and the hero stat breakdown.
- Save version 5 adds the bag during migration from version 4. An empty bag is valid. Version 6 retains the existing bag and supports item locks and pending treasure.


- `js/rebirth.mjs` separates the Stage 50 milestone from the chapter-derived
  maximum. Append chapters to the configuration to extend the campaign.
  Returning players who cleared a former finale can continue to its successor.
  Only the current scene is drawn. The counter uses an exact decimal string.
  For counts over nine digits both sides use common scaled combat units.
- `js/currency.mjs` handles campaign gold. Permanent balances are isolated
  in lifetime data. There is no purchase or payment flow.
- `js/health.mjs` caches two name and HP panels and follows head transforms.
- Update the asset query version in `index.html` and the import map together
  for releases to avoid mixing stale files. Serve the repository root as before.


- `js/data.mjs` defines stats, opponents, stage scaling, upgrades and offline rewards.
- `js/skills.mjs` defines the skills and defaults. `js/skillbar.mjs` handles touch controls and cooldowns.
- `js/combat.mjs` runs one action at a time. `js/turns.mjs` handles initiative and decisions. `js/status.mjs` handles turn effects. `js/motion.mjs` shares contact timing, recovery and approach durations with the Canvas renderer. The startup flow and tutorial live in `js/startup.mjs`.
- `js/progression.mjs` handles purchases, leveling, rewards and stage changes.
- `js/render.mjs` animates fighters and effects. `js/landscape.mjs` caches scenery.
  `js/cartoon.mjs` handles chapter artwork, character poses and equipment. Keep sprite source rectangles aligned with the sheets in `assets/`.
- `js/ui.mjs` connects the HUD and upgrade controls to game state.
- `js/save.mjs` validates versioned localStorage data under `stickman-idle-rpg:player`.
  When changing the schema, increment the version and add a migration for the previous version.
- `js/main.mjs` owns the single animation loop, saves and page lifecycle.
  Low and Medium target 30 FPS. High targets 60 FPS. The canvas pixel ratio is capped at 1 on Low, 1.5 on Medium and 1.75 on High.

## Check

Run `node --test` with Node.js 20 or newer. No packages are needed.
Tests cover automatic combat, defeat, progression through all five chapters,
skills, inventory operations, critical hits, attack speed, Rebirth, save migrations and the offline cap.

For browser checks, test portrait sizes starting at 320 × 480, then rotate a
touch device. Check that the controls fit and no horizontal scrolling occurs.
After two wins, buy Attack and reload. Attack should still be 15. Hide the
tab for a full minute and confirm the welcome reward. Check the browser
console for errors and use the Performance panel to inspect frame timing.
