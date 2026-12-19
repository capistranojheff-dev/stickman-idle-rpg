# Stickman Idle RPG v0.1

A portrait auto-battler built with HTML, CSS, vanilla JavaScript and Canvas 2D.
All artwork is drawn locally. No installation, build step, account or external assets are required.

## Run

From this directory, with Python 3 installed, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open the root page on port 8000 in a modern browser. Use HTTP because the game uses ES modules.
For phone testing, serve the project through a static web host that serves .mjs as JavaScript.
Hold the phone upright. On desktop the game stays in a centered portrait panel.

## Play

The swordsman fights automatically. Spend gold on Attack, Max HP and Defense.
Each victory awards gold and EXP. Leveling improves all three stats.
Each new fight starts at full health. Every tenth stage has a boss worth triple rewards.
Losing sends you back one stage, with a floor of Stage 1. Try spreading early
purchases across all three upgrades before facing the first boss.

Progress saves locally after each round and purchase, every ten seconds during
play and when leaving. Reloading starts the saved stage again. Hidden tabs
stop combat and drawing. Returning awards 2 gold per full minute away, up to
480 gold for four hours. Use one tab for each save. Clearing site data removes
progress. If storage is blocked or the save version is unsupported, the game
can run without saving.

## Development

- `js/data.mjs` defines stats, opponents, stage scaling, upgrades and offline rewards.
- `js/combat.mjs` resolves timed attacks and emits events.
- `js/progression.mjs` handles purchases, leveling, rewards and stage changes.
- `js/render.mjs` animates fighters and effects. `js/landscape.mjs` caches scenery.
  Replace these two modules to change the battlefield art without changing combat.
- `js/ui.mjs` connects the HUD and upgrade controls to game state.
- `js/save.mjs` validates versioned localStorage data under `stickman-idle-rpg:player`.
  When changing the schema, increment the version and add a migration for the previous version.
- `js/main.mjs` owns the single animation loop, saves and page lifecycle.
  Rendering targets about 30 FPS with a 1.75 pixel ratio ceiling and at most 28 active effects.

## Check

Run `node --test` with Node.js 20 or newer. No packages are needed.
Tests cover automatic combat, defeat, progression through the first boss,
purchases, save round trips, invalid saves and the offline cap.

For browser checks, test portrait sizes starting at 320 × 568, then rotate a
touch device. Check that the controls fit and no horizontal scrolling occurs.
After two wins, buy Attack and reload. Attack should still be 15. Hide the
tab for a full minute and confirm the welcome reward. Check the browser
console for errors and use the Performance panel to inspect frame timing.
