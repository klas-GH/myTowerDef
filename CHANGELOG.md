# myTowerDef Changelog

## Version 2.14.16

### Tapping built towers

- Tapping near the edge of a tower now opens its upgrade menu, not the build menu.

## Version 2.14.15

### Touch taps

- A finger tap on a pad or tower no longer also presses a button in the popup that opens.

## Version 2.14.14

### Install button

- A small header button installs the app where the browser supports it, and shows the steps on iPhone.

## Version 2.14.13

### Install banner removed

- Removed the install popup and header button, so nothing covers the controls. Installing is done from the browser menu.
- Pressing R on a result popup now closes it.

## Version 2.14.12

### Panels pause the game

- The wave waits while Campaign, Challenges or Settings is open; Space cannot start a hidden wave and Escape closes the panel.
- The wave panel lists only the enemy types that are coming.

## Version 2.14.11

### Panels and browser test

- The campaign map and challenges now open over the game instead of below the page.
- The bottom hint wraps instead of being cut off.
- Added `e2e_test.py`, a full-flow browser test that also runs in GitHub Actions.

## Version 2.14.10

### Hit effects

- Enemies flash when hit, Magic shows a splash ring, and kills float their coin reward.
- The empty "Next wave" box is hidden during the last wave.

## Version 2.14.9

### Graphics

- Sharp rendering on high-density screens.
- Stone build pads, tower level dots, and a different projectile for each tower.

## Version 2.14.8

### Late-round balance

- Each round above 1 adds 2 starting coins, so late rounds can be won.
- Added `balance_check.js`, which plays levels and challenges to look for a winning build order.

## Version 2.14.7

### Challenge bar

- Lives, coins and boss shield state now update during a wave.

## Version 2.14.6

### Battery, updates and project upkeep

- The HUD and panels are redrawn only when their values change.
- The service worker loads the latest files when online and falls back to the cache.
- Removed old test logs, added a GitHub Actions test run and an MIT license.

## Version 2.14.5

### Boss penalty and refund text

- A boss reaching the base now costs 3 lives instead of 1.
- Help text now states the sell refund: full between waves, 50% during a wave.

## Version 2.14.4

### Targeting and achievement fixes

- "First" now picks the enemy furthest ahead, including on the same path segment.
- Coins spent no longer add up across restarts toward the big spender achievement.

## Version 2.14.3

### Challenge mode fixes

- Picking a campaign level now ends the active challenge; the boss objective also checks the level.
- Try Again restarts the finished challenge, and Back to campaign returns to the saved level.
- Added Quit challenge, and starting another challenge now switches to it.

## Version 2.14.2

### Background music redesign

- Replaced sustained chords with a filtered, higher-register plucked melody. Short notes and rests remove the continuous low drone and buzzing quality.
- Added regression coverage for note range, filtering, and the short decay envelope; updated app metadata and service-worker cache.

## Version 2.14.1

### Background music volume fix

- Raised the synthesized soundtrack by an octave and increased its gain from 0.0035 to 0.06 so the notes carry on small speakers; the fade-in remains 1 second.
- Fixed game-over and challenge-result dialogs so they appear centered over the screen instead of flowing below the map.
- Added a regression check for the music output level and bumped app metadata and the service-worker cache.

## Version 2.14.0

### Soundtrack, Pixel Art & Balance

- Added a quiet, synthesized ambient soundtrack with its own persistent Settings toggle. It starts only after a user gesture, uses the Web Audio API, and downloads no audio files.
- Reworked all 12 biome backgrounds into a reduced-palette, nearest-neighbor pixel-art style; unit sprites and gameplay layers remain unchanged.
- Increased the enemy HP scaling multiplier from 1.50 to 1.65 and raised Armored enemies' base HP from 70 to 78 for a modest difficulty increase.
- Updated app metadata, service-worker cache, guides, and regression coverage for v2.14.0.

### Validation

- Regression suite and smoke tests pass.
- Pixel-art backgrounds preserve the existing 300×360 canvas size and reduce the per-image download size.

## Version 2.3.11

### Install banner fix

- Removed the fourth **Download** button from the controls row. Controls are again Start Wave, Pause, and Restart only.
- The install banner appears after a **3-second** delay when the app is not installed.
- **Not now** dismisses the banner for the current page view only; reloading the page shows the banner again if the app is still not installed.
- A successful install is saved so the banner does not return after the app is on the home screen or desktop.
- Bumped app metadata and the service-worker cache to v2.3.11.

## Version 2.3.10

### Download / Install

- Added a visible **Download** button in the main controls row (alongside Start Wave, Pause, and Restart).
- The Download button captures the browser's native `beforeinstallprompt` event and triggers the install UI on demand.
- When no native prompt is available (e.g. iOS Safari), Download opens platform-specific manual install instructions.
- The compact header ⬇ button remains as a backup after the install banner is dismissed.
- Download controls hide automatically once the app is installed or running in standalone mode.
- Bumped app metadata and the service-worker cache to v2.3.10.

## Version 2.3.9

### Usability & Visual Polish

- Added a central `CONFIG` object for layout and balance constants (splash radius/damage, sell-wave penalty, sprite sizes, particle/shot caps) so tuning no longer requires hunting magic numbers.
- Selected-tower range rings now use a dashed stroke in the tower's type color; Magic also previews its splash radius when selected.
- Placement ghost shows a dashed range ring (and Magic splash ring) colored by affordability.
- Max-level towers draw a gold ring so players can see upgrades are finished without opening the panel.
- Tower and enemy sprites render slightly larger on the board (still using the 128px source art).
- Desktop: `.app` max-width expands to 640px on viewports ≥900px for a more comfortable board size.
- README documents regenerating assets via `python generate_game_art.py` (Pillow required); pre-committed `assets/` remain the default.

### Validation

- Existing sell-refund labeling and placement/range previews preserved.
- Bumped app metadata and the service-worker cache to v2.3.9.

## Version 2.3.8

### Avoiding Repeat Install Prompts

- Use the browser's native install flow as the only install prompt where supported; keep manual instructions for browsers without native installation UI.
- Persist an accepted native install prompt or the browser's `appinstalled` event so successful installs are not offered again after refresh.
- Dismissing without installing still allows manual instructions to return after refresh.
- Bumped app metadata and the service-worker cache to v2.3.8.

## Version 2.3.7

### Mobile Install

- Confirmed the install banner appears on phone-sized displays after a short delay for browsers without `beforeinstallprompt`, unless the app is installed or the banner was dismissed during the current page view.
- Added platform-specific manual install instructions for iOS Safari, Android, and other browsers. The fallback button now dismisses the informational banner instead of appearing to do nothing.
- Dismissal is no longer persisted, so the banner can be shown again after a page refresh.
- Bumped app metadata and the service-worker cache to v2.3.7.

### Validation

- Regression checks cover iOS/Android fallback instructions and install-banner visibility.
- `git diff --check` is clean.

## Version 2.3.6

### Gameplay Balance

- Reduced the Cannon's purchase cost from 80 to 60 coins across game logic, build menu, and documentation.
- Magic bolts now deal full damage to their target and half damage to other living enemies within a 38px radius. Splash hits respect boss shields, awards kills/rewards once, and use a distinct purple projectile and impact effect.
- The tower picker labels Magic's splash-damage ability; bumped app metadata and service-worker cache to v2.3.6.

### Validation

- Regression suite verifies cannon pricing and magic splash damage/rewards.
- `git diff --check` is clean.

## Version 2.3.5

### Visual Improvements

- Replaced the simple map-like backgrounds with 12 illustrated biome scenes, including jungle foliage, ocean ripples, meadow flowers, desert dunes, ruins, crystals, and other theme-specific scenery.
- Replaced the tiny geometric unit icons with larger transparent cartoon characters and towers: a fox-like standard enemy, speedy runner, armored creature, crowned boss, archer keep, cannon, and magic tower.
- The illustrated biome is now the canvas base layer; the route, build spots, towers, enemies, and combat effects are drawn over it.
- Narrow phones now show the title and a separate full-width stats/action row so coin and life counts stay visible.
- Added `generate_game_art.py` to regenerate the backgrounds and sprites with Pillow; bumped app metadata and the service-worker cache to refresh installed copies.

### Validation

- Regression checks and narrow-screen visual checks pass.
- `git diff --check` is clean.

## Version 2.3.4

### Bug Fixes

- **Header overflow on narrow phones**: The header is now locked to a single row on every screen width. The title, subtitle, and stats all shrink via `clamp()` and never wrap, so the header cannot overflow the viewport even on the narrowest phones. The old `@media (max-width: 380px)` override was removed since the clamp values already handle small screens.
- **PNG assets now actually render**: `scheduleRedraw` was calling `update(0)`, but `update()` returns early when `mode !== "playing"`. It now calls `draw()` directly, so the canvas re-renders as soon as a background or unit PNG finishes loading — even on the title screen — instead of falling back to the procedural drawing forever. This makes the themed backgrounds and unit icons visible.
- **PNG assets available offline**: The service worker now precaches all gameplay backgrounds, tower sprites, and enemy sprites so installed apps don't fall back to procedural graphics when offline.
- **Stale regression check**: `live_heading_uses_v230` asserted the old level-title version string; it now asserts `v2.3.4` so the live heading is verified against the shipped version.

### Validation

- All 192 regression checks pass.
- Smoke test passes.
- `git diff --check` is clean.

## Version 2.3.3

## Version 2.3.2

### New Features

- **Themed background PNGs**: Generated 12 background PNGs (one per level theme) via `gen_assets.py` + PIL. Each draws the level's ground color, road polyline, and decorative layer items (palm trees, coral, flowers, cacti, etc.) so every level has a distinct base layer.
- **Unit icon PNGs**: Generated 7 unit icon PNGs — `enemy_standard`, `enemy_runner`, `enemy_armored`, `enemy_boss`, `tower_archer`, `tower_cannon`, `tower_magic`. Each is a 28x28 RGBA icon with a distinct silhouette: round body for Standard, sleek diamond with speed streak for Runner, heavy hexagon with plate line for Armored, crowned boss body for Boss, bow for Archer, barrel for Cannon, crystal facet for Magic.
- `drawTowerIcon` and `drawEnemyIcon` now prefer the pre-rendered PNG via `ctx.drawImage`, falling back to the procedural drawing when an asset is missing or still loading.
- Assets are loaded lazily and cached (`loadBg`/`loadUnit`) so repeated draws do not re-decode.

### Validation

- All 178 regression checks pass.
- Smoke test passes.
- `git diff --check` is clean.

## Version 2.3.1

### Bug Fixes

- **Boss notification while paused**: The boss spawn notification timeout no longer replaces the paused status message. The normal wave status returns after play resumes.

### Validation

- All 103 regression checks pass.
- Smoke test passes.
- Save-data version remains at 2 (no schema change).

## Version 2.2.0

### New Features

- **Boss shield phase**: Bosses now have a shield phase that absorbs a portion of incoming damage. While the shield is active, the boss takes 70% reduced damage and the excess damage is applied to the shield HP. When the shield breaks, the boss becomes fully vulnerable. A purple shield bar appears above the boss health bar while the shield is active, with a "SHIELD" label.

- **Boss spawn warning banner**: A purple banner appears at the top of the canvas when a boss is queued to spawn on the final wave, so players can prepare their defenses. The banner is derived from the actual spawn queue so it cannot disagree with spawning.

- **Boss spawn notification**: When the boss actually spawns, a transient "👑 BOSS APPROACHING — focus fire!" message appears in the status bar for 2.5 seconds.

### Bug Fixes

- **Regression test pattern fix**: The `manifest_v2200` regression check was still asserting against the old `"version":  "2.1.0"` string. Updated to check for `"version":  "2.2.0"`.

### Backward Compatibility

- All 12 levels, 3 waves per level, 50-round campaign progression preserved.
- All tower types, enemy types, wave compositions, rewards, and difficulty scaling preserved.
- 80 starting coins, Cannon cost of 80 coins preserved.
- 50% initial enemy HP increase and 10% initial speed increase preserved.
- Legendary defender victory celebration preserved.
- All 102 regression tests pass.
- Smoke test passes.
- Save-data version remains at 2 (no schema change).

### Files Changed

- `game.js`: Added boss shield phase, boss spawn warning banner, boss spawn notification.
- `regression.js`: Added 6 new tests for boss shield phase and boss spawning on all 12 final waves.
- `README.md`: Updated version to 2.2.0.
- `featuresOpt.txt`: Updated version to 2.2.0.
- `quick_Guide.txt`: Updated version to 2.2.0.
- `manifest.json`: Updated version to 2.2.0.
- `sw.js`: Updated cache version to mytd-v2.2.0.

## Version 2.1.0

### New Features

- **Pause state**: New Pause button in the controls bar. Pausing freezes all gameplay-affecting simulation (enemy movement, projectiles, spawns, combat timers) while visual particle effects continue to decay so the player can still see feedback. Resuming does not duplicate loops or scheduled spawns. The pause button is disabled when not in an active wave.

- **Campaign selection menu**: New 🗺 Campaign button in the header opens a grid of all 12 levels. Each card shows the level number, name, and status (locked, completed, or current). Locked levels are disabled and cannot be selected through the UI. The menu is dismissible via its close button or the shared overlay backdrop.

- **Combat feedback particles**: New transient particle system that spawns small bursts on enemy hit and kill events. Particles have velocity, friction, and lifetime decay. They are capped at 120 per frame so their array cannot grow indefinitely. Particles are disabled when reduced-motion is enabled.

- **Boss visual enhancements**: Bosses now get a distinct purple health-bar frame, a "BOSS" label above their health bar, and a larger kill burst on defeat. Boss hit feedback uses a gold color to distinguish it from normal enemy hits.

- **Particle and shot caps**: Added MAX_PARTICLES (120) and MAX_SHOTS (200) constants that cap the transient effect arrays after each frame's filter, preventing unbounded growth during long waves with many units.

### Bug Fixes

- **Regression test pattern fix**: The `manifest_v2100` regression check was still asserting against the old `"version":  "2.0.0"` string. Updated to check for `"version":  "2.1.0"`.
- **Combat particle updates**: Particle motion and lifetime now update during active waves as well as while paused.
- **Campaign unlock preservation**: Replaying a completed level no longer reduces campaign completion progress or relocks later levels.
- **Pause control state**: The pause button is reset and disabled when a wave ends or the base is defeated.

### Backward Compatibility

- All 12 levels, 3 waves per level, 50-round campaign progression preserved.
- All tower types, enemy types, wave compositions, rewards, and difficulty scaling preserved.
- 80 starting coins, Cannon cost of 80 coins preserved.
- 50% initial enemy HP increase and 10% initial speed increase preserved.
- Legendary defender victory celebration preserved.
- All 93 regression tests pass.
- Smoke test passes.
- Save-data version remains at 2 (no schema change).

### Files Changed

- `game.js`: Added pause state, particle system, particle/shot caps, campaign selection menu, boss visual enhancements.
- `index.html`: Added campaign button to header, campaign panel section, pause button to controls.
- `style.css`: Added campaign panel, campaign grid, campaign card styles.
- `regression.js`: Updated version checks to v2.1.0.
- `README.md`: Updated version to 2.1.0.
- `featuresOpt.txt`: Updated version to 2.1.0.
- `quick_Guide.txt`: Updated version to 2.1.0.
- `manifest.json`: Updated version to 2.1.0.
- `sw.js`: Updated cache version to mytd-v2.1.0.

## Version 2.0.0

### New Features

- **Campaign persistence**: Save/restore campaign progress, settings, achievements, and statistics using browser localStorage. Data is validated on load, with versioning for future migrations. Includes a "Reset Saved Progress" option with confirmation.

- **Settings panel**: Toggle sound effects on/off, reduced motion, and view statistics and achievements. Settings persist between sessions and update the running game immediately.

- **Game over overlay**: Dedicated game-over screen with restart button, separate from the round notice overlay.

- **Boss encounters**: Boss enemies spawn on wave 3 (the final wave) of every level. Bosses are high-HP armored enemies with a purple crown visual. They reward a large bounty and are tracked in statistics.

- **Achievements system**: 14 achievements including First Defense, All Twelve, Legendary Defender, Boss Slayer, Speed Demon, Tank Buster, Master Archer, Cannon Master, Wizard, Upgrade Artist, and more.

- **Statistics tracking**: Rounds completed, enemies defeated, towers built/upgraded, campaign victories, bosses/runners/armored defeated, per-type tower counts, max coins spent.

### Bug Fixes

- **Mojibake emoji fix**: Fixed 15+ mojibake emoji sequences in game.js that were causing the "round_50_resets_to_baseline_round_one" regression test to fail.

### Files Changed

- `game.js`: Added persistence, settings, achievements, boss, statistics, and game over overlay.
- `index.html`: Added settings panel and game over overlay to HTML structure.
- `style.css`: Added styles for settings panel, game over overlay, icon button, and achievement lines.
- `regression.js`: Updated version checks from v1.9.32 to v2.0.0.
- `README.md`: Updated version to 2.0.0.
- `featuresOpt.txt`: Updated version to 2.0.0.
- `quick_Guide.txt`: Updated version to 2.0.0.
- `manifest.json`: Updated version to 2.0.0.
- `sw.js`: Updated version to 2.0.0.
- `CHANGELOG.md`: New file documenting v2.0.0 changes.