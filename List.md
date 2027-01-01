# DEADZONE upgrade plan

**120 planned upgrades across 12 phases** · Starting build 1.6 · 2027-01-01

**Build 1.7** · [Performance report and reproduction steps](docs/performance.md)

Arena reset, four camera replays and synthetic frame scheduling were exercised in Chromium. The touch check passed after correcting canceled movement. The hardware checks remain open. Device access is required for sustained display targets, vibration, gyroscope calibration and Android recovery. Use the existing models for development. See the latest asset production notes below.

**Build 1.7.1** · Native tests and Chromium checks passed for crouch, slide, stamina recovery, simultaneous twin sticks, rotation, zoom and target toggling. The layout test also covers touch cancellation, sprint lock and saved controls.

**Build 1.8** · 34 native tests passed. In Chromium, a match produced a timeline, source totals, grade, replay and saved mastery. Reopening the same profile after reload preserved the match without duplicating rewards. Previewed nine districts and placed a waypoint before deploying. The replay shows the final eight seconds from above and is available until redeployment or reload.

**Build 1.9** · 37 native tests passed, including all three Boss Rush rounds, daily waves, modifier rewards and sandbox caps. Chromium verified mission selection, Hardcore accounting, sandbox configuration, paused camera movement, JPEG capture and return to combat. Physical Android photo downloads still need a device check.

**Build 1.10** · The renderer memory check passed across five loops of all nine districts. See [device budgets](docs/performance.md). Chromium accepted a versioned profile, rejected unknown keys and restored the previous balance after undo. The checkpoint covers persistent progress before deployment. It cannot resume a fight in progress.

**Build 1.11** · Chromium tested the carbine workbench, exploded assembly, optic and grip toggles, local persistence and evolution path. Ammunition, suppressors and extended magazines remain open.

## Build 1.12 · 75 of 120 complete

The [field guide](docs/playing.md) covers the new controls. The Blood test suite passed 92 of 92 cases. The [asset index](docs/assets/production-index.md) tracks the two new props, the landing pad render and outstanding model work.

| IDs completed | Evidence |
|---|---|
| 036, 040 | Prone clearance and recovery tests, portrait and landscape controls, simulated controller remapping and saved configuration. |
| 041–045, 047–049 | Field kit and ballistics tests, four workbench parts, limited and arcade ammunition, combat feedback, sword guard, counters and finishers. |
| 055–056, 058–059 | Quick slots, wheel, radar, directional warnings, instanced crowds and bounded rig pools. The renderer check cycles all nine districts five times. |
| 061–069 | Eight two-weapon recipes, saved discoveries, activation previews, attribution and effect tests. |
| 071–072, 077–079 | Senses, coordinated flanks, recovery, elite defenses, boss telegraphs and skippable introductions. |
| 084–086 | Daylight, rain, fog, power, flashlight, visibility, traction and wet-road rendering. See [runtime notes](docs/ecosystem.md). |
| 091–093, 098 | Search and crafting, sorting and quick use, plate fitting, exposure thresholds, Surge and treatment interrupts. |

Partial work includes 031 (gyro controls need hardware checks), 060 (server [simulation results](docs/swarm-1.12.json) only), 088–089 (footsteps and local reflections), 094 (plates) and 095 (crafting). Keep these open. Physical controller and Adreno verification are still outstanding.

## Build 1.13 · 79 of 120 complete

| IDs | Verification |
|---|---|
| 011, 013 | Chromium touch viewports: checked SVG controls, large text, left and right docking, settings persistence and the Deploy button with simulated cutouts. The 740×360 layout uses one survivor row to keep Deploy above the bottom inset. |
| 017 | Checked four independent Web Audio gains, loop playback, mute, restore, reload and music adjustment from pause. |
| 026 | Compared saved and preview attachments, checked standard and evolved shot spread, applied and discarded changes and reloaded the saved kit. |

All 92 native tests passed. The signed development APK and web ZIP contain identical game files (108, including the service worker). Physical Android checks remain open.

## Build 1.14 · 80 of 120 complete

038 · First- and third-person players can vault the marked fence and window in each district. The HUD and jump action use the same landing check. A blocked exit cancels the crossing, including when a strike appears during the vault.

All 97 native tests passed, covering both directions in nine districts, occupied landings, world and cage bounds, window edges and shots through the opening. Chromium checked touch and Space on Overpass, including a blocked window approach. The development APK and web ZIP match across 108 files.

## How to use this list

Work through one numbered item at a time. Check it off once it works, record the build and test result beside it, then move to the next unchecked item. Keep the IDs stable. The order is a recommendation. A phase can ship in several small releases.

Each checkbox groups related work into one upgrade. The count excludes existing features, model files, animation clips and release checks. The later experiments depend on performance and playtesting.

## Starting point

Version 1.6 already has nine districts, twenty weapon families, four camera views, Campaign, Blitz, Free Run and Endless. Keep existing saves, Auto Attack, 3D sprint lock, dual triggers, tap or hold aim, layout editing, jumping, mantling and rolling working throughout.

| Order | Upgrade area | IDs |
|---|---|---|
| 1 | Foundation and test arena | 001–010 |
| 2 | Shared UI and accessibility | 011–020 |
| 3 | Lobby, armory and rewards | 021–030 |
| 4 | 3D movement and aiming | 031–040 |
| 5 | Combat and weapon handling | 041–050 |
| 6 | 2.5D controls and hordes | 051–060 |
| 7 | Weapon fusion and abilities | 061–070 |
| 8 | Infected and bosses | 071–080 |
| 9 | World, rendering and sound | 081–090 |
| 10 | Loot, survival and progression | 091–100 |
| 11 | Connected districts and game modes | 101–110 |
| 12 | Creator tools and co-op | 111–120 |

## 1. Foundation and test arena

- [x] 001 · Create a developer-only arena using Overpass, one carbine and one walker. Add a one-tap reset.
- [x] 002 · Add a seed and a replayable movement and firing script so every run starts the same way.
- [x] 003 · Add a developer console to select weapons, enemies, weather and spawn counts.
- [x] 004 · Record frame time, slowest frames, draw calls, active enemies and loaded resources.
- [x] 005 · Benchmark the same 60-second fight in Wide, Close, Third Person and First Person.
- [ ] 006 · Test sustained 30, 45 and 60 FPS targets on compatible displays. Keep simulation speed constant.
- [x] 007 · Profile loading and prewarm expensive shaders before deployment.
- [x] 008 · Set device memory budgets and test repeated district changes for leaks.
- [ ] 009 · Test Android backgrounding, rotation, renderer recovery and offline startup on a phone.
- [x] 010 · Save a versioned baseline report with device, settings and reproducible steps.

**Phase check** — Repeat a fixed encounter on the web and Android and compare frame times.

## 2. Shared UI and accessibility

- [x] 011 · Standardize type, spacing, restrained amber and mint accents, panel textures and SVG icons.
- [x] 012 · Build reusable button, dialog, tab, notification and progress components.
- [x] 013 · Check safe areas, landscape orientation, large text and one-handed reach.
- [x] 014 · Add shared HUD opacity, size, visibility and named control presets.
- [x] 015 · Add colorblind palettes, high contrast and non-color danger cues.
- [x] 016 · Add adjustable shake, reduced motion and optional haptics.
- [x] 017 · Split audio into music, ambience, effects and master controls.
- [x] 018 · Expose resolution, shadow, effects, quality and battery-saver preferences.
- [x] 019 · Add a performance monitor with frame-time history and a benchmark shortcut.
- [x] 020 · Add skippable, camera-specific tutorials that teach one action at a time.

Build 1.7 added five settings tabs, three layout slots with separate orientations, camera tutorials, graphics and motion preferences, and a frame history graph. Build 1.13 adds an independent music channel. The lobby supports dragging to rotate, a static background and reduced updates in battery mode. Try V in third person to switch shoulders. Gyroscope support is opt-in and awaits a phone check.

**Phase check** — Complete a run on a small phone with readable controls and no blocked actions.

## 3. Lobby, armory and rewards

- [x] 021 · Make the lobby survivor rotatable and preview the held kit and outfit.
- [x] 022 · Add an animated background with a low-power static fallback.
- [x] 023 · Add profile, rank, experience, mission alerts and quick deployment.
- [x] 024 · Turn the district selector into a zoomable map with danger, rewards and waypoints.
- [x] 025 · Add a workbench with exploded weapon views and attachment previews.
- [x] 026 · Compare damage, recoil, range and accuracy before committing an upgrade.
- [x] 027 · Show evolution paths, passive requirements and animated upgrade previews.
- [x] 028 · Add a skippable deployment transition and final-moment replay.
- [x] 029 · Show a post-match timeline, damage by weapon, boss contribution, loot and grade.
- [x] 030 · Save match history, achievements, personal records and mastery progress.

**Phase check** — Choose a district, inspect a weapon, deploy and retry without losing settings.

## 4. 3D movement and aiming

- [ ] 031 · Add optional gyroscope aiming with permission handling, calibration and a touch fallback.
- [x] 032 · Add an in-combat shoulder swap with camera collision checks.
- [x] 033 · Add adjustable field of view and customizable crosshairs.
- [x] 034 · Implement crouching with matching camera height, hitboxes and animation.
- [x] 035 · Add a sprint-to-slide transition with momentum and a recovery delay.
- [x] 036 · Add prone movement and clearance checks before standing.
- [x] 037 · Add tactical stamina and tune sprint lock, rolls and recovery together.
- [x] 038 · Extend mantling to fences and windows with safe landing checks.
- [ ] 039 · Add left and right cover leaning with muzzle obstruction checks.
- [x] 040 · Add controller support with remapping, dead zones and correct button prompts.

**Phase check** — Traverse the test course in both ground views and switch cameras without stuck input.

## 5. Combat and weapon handling

- [x] 041 · Introduce an optional magazine and reserve-ammo system while preserving arcade play.
- [x] 042 · Animate reloads, interruptions and ammunition counters for each weapon family.
- [x] 043 · Add recoil recovery, weapon weight, sway and scoped handling.
- [x] 044 · Add attachment slots for sights, suppressors, magazines and grips.
- [x] 045 · Tune thin-cover penetration by material, projectile and remaining energy.
- [ ] 046 · Add dual pistols with separate muzzle points and alternating shots.
- [x] 047 · Add throwable grenades and incendiaries with trajectory previews.
- [x] 048 · Add katana combos, timed blocks, parries and contextual finishers.
- [x] 049 · Add hit confirmation, directional damage, shell ejection and nearby muzzle lighting.
- [ ] 050 · Add inspection, healing and maintenance animations with interrupt rules.

**Phase check** — Make every weapon usable in manual and automatic fire across the four cameras.

## 6. 2.5D controls and hordes

- [x] 051 · Add visible dual analog sticks with independent aiming and firing.
- [x] 052 · Add tap-to-mark targeting with clear lock and release feedback.
- [x] 053 · Add pinch zoom and two-finger rotation without stealing joystick touches.
- [ ] 054 · Fade buildings that obscure the player and pull back during large encounters.
- [x] 055 · Add a radial weapon wheel, ability cooldown rings and quick item slots.
- [x] 056 · Add segmented health, armor, proximity arrows and a circular tactical radar.
- [x] 057 · Add configurable damage numbers, streaks and a live damage-per-second readout.
- [x] 058 · Add directional dash trails, readable attack zones and elite markers.
- [x] 059 · Pool enemies and effects, instance distant crowds and reduce distant animation work.
- [ ] 060 · Benchmark 50, 100, 200 and 500 enemies. Choose a stable cap per device.

**Phase check** — Play Wide and Close with manual aim, auto aim and independent movement during a swarm.

## 7. Weapon fusion and abilities

- [x] 061 · Build a shared fusion recipe system with previews, unlock conditions and save support.
- [x] 062 · Combine katana and lightning into Thunder Blade with a spinning chain attack.
- [x] 063 · Combine shotgun and fire into Dragon’s Breath with burning pellets.
- [x] 064 · Combine sniper and railgun into Hyper Rail with aligned pierce hits.
- [x] 065 · Combine drone and flamethrower into Inferno Swarm with target spacing.
- [x] 066 · Combine frost lance and grenade into Blizzard Bomb with freeze and shatter.
- [x] 067 · Combine minigun and electricity into Tesla Cannon with chained arcs.
- [x] 068 · Combine harpoon and explosives into Detonator Spear with delayed blasts.
- [x] 069 · Combine pistol and katana into Gunblade with alternating ranged and melee hits.
- [ ] 070 · Prototype gravity wells, orbital strikes and ricochets with limits on overlapping effects.

**Phase check** — Every recipe shows its ingredients, result and damage contribution in a run.

## 8. Infected and bosses

- [x] 071 · Let infected investigate sound, light and blood trails with limited memory.
- [x] 072 · Add flanking, surrounding and stampede behaviors with room to escape.
- [ ] 073 · Teach enemies to climb selected obstacles and break marked doors and windows.
- [ ] 074 · Add crawlers, vehicle ambushes and underground spawns.
- [ ] 075 · Add grabs with accessible escape inputs and recovery protection.
- [ ] 076 · Add destructible nests, elite modifiers and night-only infected.
- [x] 077 · Build multi-stage bosses with telegraphed attacks and skippable entrances.
- [x] 078 · Build an encounter director with adjustable pressure and recovery periods.
- [x] 079 · Prototype adaptive mutants with visible weaknesses and counters.
- [ ] 080 · Let a surviving rival return with persistent scars and altered attack patterns.

**Phase check** — Survive an encounter using stealth, cover and readable attack cues.

## 9. World, rendering and sound

- [ ] 081 · Build a modular kit for enterable buildings, stairs, rooftops and basements.
- [ ] 082 · Create a connected supermarket, hospital, military checkpoint and subway route.
- [ ] 083 · Stream district sections, share materials and unload distant assets.
- [x] 084 · Add a day and night cycle with local power switches and working flashlights.
- [x] 085 · Connect storms, rain and fog to visibility, movement and enemy behavior.
- [x] 086 · Improve contact shadows, wet streets, puddles and light shafts with quality tiers.
- [ ] 087 · Add destructible furniture, movable barrels, spreading fires and breakable crossings.
- [ ] 088 · Add terrain-aware footsteps, foot placement, landing reactions and camera bob.
- [ ] 089 · Add spatial audio, indoor reverb and transitions between rooms and streets.
- [x] 090 · Budget persistent blood, debris, ragdolls and impact marks by device.

**Phase check** — Explore one complete indoor and outdoor district before applying the design elsewhere.

## 10. Loot, survival and progression

- [x] 091 · Create a shared item catalog with rarity, weight, stacking and icons.
- [x] 092 · Add searchable lockers, vehicles and crates with seeded loot.
- [x] 093 · Build a drag-and-drop backpack with sorting, filtering, quick equip and discard.
- [ ] 094 · Add armor, helmets, backpacks and comparison previews.
- [ ] 095 · Add crafting, repairs and recoverable materials.
- [ ] 096 · Add a skill tree, mastery rewards, earned skins and survivor outfits.
- [x] 097 · Add daily and optional challenges with selectable difficulty modifiers.
- [x] 098 · Prototype an infection meter with temporary powers, risk and treatment.
- [x] 099 · Add versioned autosaves, recovery checkpoints, export and import.
- [x] 100 · Add a separate hardcore ruleset with clearly explained loss conditions.

**Phase check** — Loot a building, survive extraction and restore the inventory after relaunch.

## 11. Connected districts and game modes

- [ ] 101 · Link districts through streaming boundaries while retaining standalone Free Run.
- [ ] 102 · Create an evolving headquarters with rescued survivors, upgrades and safe houses.
- [ ] 103 · Add NPC factions, territory changes, rescue tasks and companion commands.
- [ ] 104 · Allow tactical squad orders in 2.5D and direct combat in 3D within the same run.
- [ ] 105 · Add driveable vehicles, fuel, damage and safe entry and exit points.
- [ ] 106 · Add seeded helicopter crashes, supply convoys and extraction pickups.
- [ ] 107 · Build Fortress mode with barricades, mines, electric fences and turrets.
- [x] 108 · Build Boss Rush and Last Stand with dedicated objectives and scoring.
- [ ] 109 · Build Convoy and Nightmare with escort rules and limited visibility.
- [ ] 110 · Expand Endless with optional Blood Moon attacks every seventh night.

**Phase check** — Finish a round trip from headquarters without losing the existing arcade modes.

## 12. Creator tools and co-op

- [x] 111 · Turn the arena into a player sandbox with configurable spawns and weapons.
- [x] 112 · Add a photo camera with free movement, filters and HUD hiding.
- [ ] 113 · Build a map editor with prop snapping and spawn validation.
- [ ] 114 · Add a mission editor with objective chains and local playtesting.
- [ ] 115 · Define shared entity IDs, input messages and version compatibility for co-op.
- [ ] 116 · Prototype two-player movement and combat in the test arena.
- [ ] 117 · Synchronize enemy decisions, hit validation, drops and mission progress.
- [ ] 118 · Add private lobbies, invitations, teammate markers and revives.
- [ ] 119 · Test reconnects, high latency, dropped packets and duplicate reward prevention.
- [ ] 120 · Pilot a complete co-op district and verify offline solo play still works.

**Phase check** — Two players can finish one district with consistent rewards and recover from a disconnect.

## Asset production alongside the roadmap

Budget up to **500 additional GLBs** and approximately **150 shared animation clips**. These are planning estimates. Start with existing assets and request new models only as an upgrade needs them. The current unit folder has 13 GLBs and the released weapon archive has 40 forms. The archive contains standalone exports of weapons generated in the game.

| Batch | Proposed allocation | Maximum new GLBs |
|---|---|---:|
| 1 | 15 playable characters, 20 infected, 15 firearms | 50 |
| 2 | 50 building pieces, 35 interiors, 15 street props | 100 |
| 3 | 30 firearms, 25 melee weapons, 35 attachments, 10 evolutions | 100 |
| 4 | 25 vehicles, 30 loot items, 25 equipment pieces, 20 defenses | 100 |
| 5 | 15 infected, 15 bosses, 15 NPCs, 15 evolutions, 30 street props, 25 plants and rocks, 15 destructibles, 10 military props, 10 mission objects | 150 |

For each batch, test one representative model for scale, pivot, collision, rig compatibility and memory before making variants. Keep standalone Bloodlathe exports and integrate validated game copies separately. Track provenance, reuse rigs and textures, and load only what the current district needs.

## Release routine

- Keep simulation and progression rules in Blood. Share them across camera modes. Keep rendering, touch input and menus in the web client.
- Check the changed feature in the arena and in a normal run. Compare performance with the same device, scene and settings.
- Run the relevant tests in [the build guide](README.md), including browser smoke and multi-touch tests. Check camera changes, rotation, pause, resume and saved settings.
- Package web and Android from the same revision. Check offline launch and upgrade from the previous save. Record physical-device tests separately from browser emulation.
- Keep the previous working release available until the new one passes. Update this list with completed IDs, evidence and any remaining limitations.
