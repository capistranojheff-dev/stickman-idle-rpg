# Changelog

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
