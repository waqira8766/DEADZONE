# DEADZONE Extraction handover

Snapshot of [main at a9166c7](https://github.com/waqira8766/DEADZONE/commit/a9166c735c51cb728785729014dd0d7a5845e12f) · 1 January 2027 · documented build 1.12.0

[Play](https://waqira8766.github.io/DEADZONE/) · [Latest published release](https://github.com/waqira8766/DEADZONE/releases/latest) · [Build guide](README.md) · [Controls](docs/playing.md) · [Roadmap](List.md) · [Image jobs](prompt.md)

## Start here

Work is paused at the owner's request. This handover is the only requested change. No game work, asset generation, publishing or agent jobs should resume on the strength of this file alone. When work resumes, check the latest instructions, Git status and current files first. Work directly on main in waqira8766/DEADZONE. No forks or feature branches. Preserve unrelated work, stage specific paths, commit logical changes and verify the remote SHA. Keep commits local if authentication fails.

The project is an existing single-player mobile and browser survival game. Preserve progression, saves, controls and working releases. The goal is responsive combat, readable enemy intent, convincing human movement, grounded environments and reliable extraction under swarm load. The owner wants visible results, brief updates about every five minutes during long jobs, actual model renders or gameplay captures, and a stable phone-shareable Pages URL. Temporary tunnels have had DNS failures. Check the Pages run and published build before calling a change live.

**75 of 120 upgrades complete, 45 open (62.5% complete).** These are roadmap checkboxes, independent of art and model counts. The earlier 40/120 figure was for 1.11. The 1.12 notes record 92 passing Blood tests. That is historical evidence. This documentation update did not rerun gameplay or certify an APK.

## Most recent character batch

The owner supplied 24 PNGs in one archive, six per person. All four standalone Bloodlathe GLBs exist. The local ZIP passed CRC validation and all four GLBs matched the loose files byte for byte. Each has a 65-joint skin. Counts below come from GLB metadata. Visual approval, clip quality and phone performance require separate checks.

| Owner name | Prompt jobs | Triangles | Clips | Status at snapshot |
|---|---|---:|---:|---|
| Medic | 0001–0006 | 28,553 | 13 | [medic.glb](web/units/medic.glb) matches archive, hero ID 4 |
| Helper / Ranger | 0007–0012 | 28,003 | 13 | [helper.glb](web/units/helper.glb) matches archive, hero ID 5 |
| Breacher | 0013–0018 | 28,412 | 13 | Standalone, tactical vest and goggles |
| Engineer | 0019–0024 | 29,186 | 8 | Standalone, cap and blue-green work jacket |

**Helper is the olive-jacketed scout.** Prompt folder `ranger`, GLB stem `helper`, UI Ranger, simulation HERO_RANGER. Keep this mapping and existing IDs intact. The older [asset index](docs/assets/production-index.md) predates this delivery and still lists blocked masters. The tracked unit directory now has 13 GLBs. Breacher also names a boss. Volt and Pyro already use engineer and breacher descriptions. None of those labels proves the two new models are installed.

### Where the files live

Paths below are relative to the original studio workspace, one level above the Game checkout. A fresh clone does **not** include these external files. Request the archive from the owner if moving hosts. Keep uploaded source material private and untouched.

- `DEADZONE-four.zip` contains four GLBs, manifest.json and Bloodlathe and Quaternius license texts. Use the manifest for source filenames and hashes.
- `DEADZONE-four/` contains the loose exports, lineup.png, per-character previews and build reports. The original archive was named `Jan 01 - 15_20.zip`.
- `blood-ecosystem/bloodlathe/studio/creatures/dz4-<name>/` holds working source sets. See `out/figure/dz4-<name>/` for intermediate builds and `out/deadzone-pack/` for the earlier nine-character pack. Temporary directories are disposable.
- At inspection, `gallery/` and `docs/assets/character-batch.md` were untracked in Game. Preserve them. They are outside this commit.

The archive used descriptive filenames in mixed order. These are one-based file positions in the original ZIP. Verify by visual identity and silhouette overlap if the order changes.

| Character | Master | Body | Head | Hand | Body normal | Head normal |
|---|---:|---:|---:|---:|---:|---:|
| Medic | 1 | 5 | 15 | 12 | 14 | 24 |
| Helper | 2 | 7 | 16 | 18 | 9 | 23 |
| Breacher | 3 | 8 | 13 | 19 | 11 | 22 |
| Engineer | 4 | 6 | 17 | 20 | 10 | 21 |

The incoming wide sheets were 2720×1530. Bloodlathe requires a 2:1 eight-view canvas. Normalize working copies while retaining every head and boot. Transform each color sheet and its normal identically. Check view centers, blue background, visible eye masks, wrist colors and hat edges. Engineer's head check reported 5.25% mismatch. Inspect the cap and face in motion before accepting. Avoid rebuilding from filename order.

## Recommended next session

1. If asked to continue the four characters, review the lineup and actual idle, walk, sprint, turn, hit and weapon poses in the game loader. Check for foot sliding, reversed movement, shoulder distortion, hands through weapons, floating caps and texture seams. Keep independent exports unless the owner requests runtime integration.
2. For integration, decide whether Breacher and Engineer are skins or distinct roles. Engineer has carry and interact clips but lacks sprint, pistol, hit, roll and death clips. Breacher lacks roll and death. Define fallbacks or add compatible moves before use. Preserve existing IDs and saves. Check hero limits and unlock gates in src/game.blood, WASM serialization, UI profiles, rig arrays, selection, previews, scaling and offline caching together. Test loading during combat and corpse continuity.
3. Reconcile [production manifest](docs/assets/production-manifest.json) and index with the verified files when updating the asset ledger. Record standalone and integrated status separately. For more art the next unaccounted prompt block is Marksman 0025–0030. Recheck incoming files before ordering anything.
4. For general development, work one [roadmap](List.md) ID at a time. Record evidence and limitations before checking it off. Prioritize the reported Android crash and sustained device checks when hardware is available. Continue independent software tasks if hardware is absent. The first open design item is 011.

## Image and GLB workflow

The five-batch plan covers **500 model slots** including reuse. The owner capped the current dispatch at **1,000 PNGs**. [prompt.md](prompt.md) defines 66 humanoids × 6, 100 gear sets × 3, 100 world sets × 3 and four standalone albedos. That gives 266 model reference sets and four material folders. This upload accounts for 24 jobs, leaving 976 positions outside this delivery. Audit reuse before treating any as missing.

The owner can supply image ZIPs from external agents. Preserve folder names at the root of DEADZONE-1000.zip. Queue independent masters together, then attach the specified references in order for dependent jobs. Keep all views of one character consistent. Use master, body, head, hand, body-normal and head-normal PNGs. For props use master, prop and surface, with measured prop.json and matching front, side, back and top views. Use the exact dimensions and prompts in the dispatch file.

The requested split for large production runs is Astra Extra High for engineering and integration, Luna Low for prompt work, generation, Bloodlathe, Bloodshot production, mesh processing and validation. Verify available models and current authorization first. Disclose unavailable delegation. Do not silently move bulk production to a costlier model. When authorized, assign separate names and output folders, process each asset end to end and avoid shared engine edits.

Read the installed Bloodlathe skill and the tool repository's AGENTS.md. Run from the Bloodlathe root in a separate shell from the game build. The studio toolchain is pinned separately.

```sh
export PATH="$HOME/.blood/toolchains/v0.0.25:$HOME/.blood/bin:/system/conda/node/nvm/versions/node/v22.23.5/bin:$PATH"
export BLOOD_CC=clang-19
export XDG_CACHE_HOME=/tmp/bcache
./bloodlathe skeletons
./bloodlathe next dz4-medic
```

The cache path avoids the studio filesystem's Git cache problem. Use the person skeleton for these four humans. Follow the tool's current instructions for questions, start, sheet checks, moves.txt and build. Keep prior good exports. Verify textures, skin weights, dimensions, ground pivot, orientation, clip names, collision, triangle cost and on-device memory. Include provenance, licenses, checksums and a rendered preview. Never infer animation quality from clip counts.

[Production notes](docs/ecosystem.md) distinguish tested tools from candidates. Bloodlathe reconstructs from ordered views and specifications. Bloodshot rendered the [extraction still](docs/exfil.md) offline on CPU. [Mesh optimization](docs/mesh.md) tested index ordering, with skinned LODs still unproven. [Collision evaluation](docs/collision.md) retained the existing grid and footprint tests. Require measured wins before adding bbox3d or bloodvh. Dapple remains experimental and Retina lacked a verified CPU path. Avoid GPU assumptions on the studio host.

## Game architecture and quality goals

| Area | Start with | Preserve and improve |
|---|---|---|
| Simulation | src/game.blood, src/wasm.blood, src/traversal.blood | Fixed 60 Hz rules shared across views, movement, elevation, hero IDs and progression |
| Encounters | src/horde.blood, mutants.blood, apex.blood, extraction.blood, districts.blood under src | Flanks, senses, attack warnings, armor breaks, boss phases, hazards and extraction risk |
| Loadout | src/equipment.blood, src/fieldkit.blood, src/fusions.blood, web/armory.js | Search, ammo choices, attachments, eight fusions, rewards and infection treatment |
| Rendering | web/rigs.js, actors.js, motion.js, perspective.js under web | Smooth camera changes, readable recoil and impacts, synchronized sound, stable pooled rigs |
| Controls and UI | web/index.html, web/touch.js, web/gamepad.js, web/preferences.js | Two overhead views, third and first person, hybrid left stick, aim and fire, SVG buttons, adjustable layout, auto-attack choice and accessible safe areas |
| Runtime | web/budget.js, web/sw.js, android/ | Adaptive graphics, bounded particles, offline startup, Android WebView recovery and save compatibility |

Keep the nine districts, Last Stand, daily siege, Boss Rush, campaign, free run and sandbox working. Test jump, climb and roll in close cameras plus transitions back to overhead. Preserve keyboard, mouse, touch and gamepad. Favor realistic wear, coherent lighting, legible contrast and deliberate environmental storytelling. Improve challenge through behavior and counterplay. Target Adreno 710-class phones. Separate server simulation measurements from displayed FPS, heat and battery behavior. See [performance](docs/performance.md) and [swarm measurements](docs/swarm-1.12.json).

## Rebuild and verify

From the Game checkout use Blood 0.0.28, Clang and wasm-ld 18, Node 22, Python 3 and WebGL 2 Chromium. Android uses Java 21, platform 36 and build-tools 36.1.0. Keep signing keys and credentials outside Git. Set ANDROID_HOME or ANDROID_SDK_ROOT. Configure PLAYWRIGHT_CORE and CHROME_BINARY for local browser checks as needed.

```sh
bash build.sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory web
```

From a second terminal in Game, run the relevant checks. For web-only edits refresh the offline package with `python3 tools/package-web.py` before testing.

```sh
url=http://127.0.0.1:8765/
node tools/smoke.cjs "$url"
node tools/rig-continuity.cjs "$url"
node tools/touch.cjs "$url"
node tools/movement.cjs "$url"
node tools/offline.cjs "$url"
node tools/swarm.mjs
bash tools/package-android.sh
python3 tools/verify-release.py
```

Use `?arena=1` and a normal run. Check saved profiles, four cameras, aiming during movement, portrait and landscape, pause, backgrounding, rotation, cold offline launch and renderer loss. For the reported APK crash collect device model, Android and WebView versions, steps and filtered logcat before diagnosing. Physical gyro, controller, vibration, sustained display targets and crash recovery remain unverified. Keep 031, 060, 088–089 and 094–095 open for their partial work.

Build dist/DEADZONE-web.zip and dist/DEADZONE.apk from the same revision. Existing local packages may predate main. Verify before distribution. Commit matching web/game.wasm and web/sw.js when affected. [Pages workflow](.github/workflows/pages.yml) handles relevant web changes on main. A documentation push does not establish a new game release. Preserve the prior working version until the new release passes.

## Open work at this snapshot

The following entries are copied from [List.md](List.md) for continuity. Update the original checklist as work progresses. Its current state takes precedence over this snapshot.

### 1. Foundation and test arena

- 006 · Test sustained 30, 45 and 60 FPS targets on compatible displays. Keep simulation speed constant.
- 009 · Test Android backgrounding, rotation, renderer recovery and offline startup on a phone.

### 2. Shared UI and accessibility

- 011 · Standardize type, spacing, restrained amber and mint accents, panel textures and SVG icons.
- 013 · Check safe areas, landscape orientation, large text and one-handed reach.
- 017 · Split audio into music, ambience, effects and master controls.

### 3. Lobby, armory and rewards

- 026 · Compare damage, recoil, range and accuracy before committing an upgrade.

### 4. 3D movement and aiming

- 031 · Add optional gyroscope aiming with permission handling, calibration and a touch fallback.
- 038 · Extend mantling to fences and windows with safe landing checks.
- 039 · Add left and right cover leaning with muzzle obstruction checks.

### 5. Combat and weapon handling

- 046 · Add dual pistols with separate muzzle points and alternating shots.
- 050 · Add inspection, healing and maintenance animations with interrupt rules.

### 6. 2.5D controls and hordes

- 054 · Fade buildings that obscure the player and pull back during large encounters.
- 060 · Benchmark 50, 100, 200 and 500 enemies. Choose a stable cap per device.

### 7. Weapon fusion and abilities

- 070 · Prototype gravity wells, orbital strikes and ricochets with limits on overlapping effects.

### 8. Infected and bosses

- 073 · Teach enemies to climb selected obstacles and break marked doors and windows.
- 074 · Add crawlers, vehicle ambushes and underground spawns.
- 075 · Add grabs with accessible escape inputs and recovery protection.
- 076 · Add destructible nests, elite modifiers and night-only infected.
- 080 · Let a surviving rival return with persistent scars and altered attack patterns.

### 9. World, rendering and sound

- 081 · Build a modular kit for enterable buildings, stairs, rooftops and basements.
- 082 · Create a connected supermarket, hospital, military checkpoint and subway route.
- 083 · Stream district sections, share materials and unload distant assets.
- 087 · Add destructible furniture, movable barrels, spreading fires and breakable crossings.
- 088 · Add terrain-aware footsteps, foot placement, landing reactions and camera bob.
- 089 · Add spatial audio, indoor reverb and transitions between rooms and streets.

### 10. Loot, survival and progression

- 094 · Add armor, helmets, backpacks and comparison previews.
- 095 · Add crafting, repairs and recoverable materials.
- 096 · Add a skill tree, mastery rewards, earned skins and survivor outfits.

### 11. Connected districts and game modes

- 101 · Link districts through streaming boundaries while retaining standalone Free Run.
- 102 · Create an evolving headquarters with rescued survivors, upgrades and safe houses.
- 103 · Add NPC factions, territory changes, rescue tasks and companion commands.
- 104 · Allow tactical squad orders in 2.5D and direct combat in 3D within the same run.
- 105 · Add driveable vehicles, fuel, damage and safe entry and exit points.
- 106 · Add seeded helicopter crashes, supply convoys and extraction pickups.
- 107 · Build Fortress mode with barricades, mines, electric fences and turrets.
- 109 · Build Convoy and Nightmare with escort rules and limited visibility.
- 110 · Expand Endless with optional Blood Moon attacks every seventh night.

### 12. Creator tools and co-op

- 113 · Build a map editor with prop snapping and spawn validation.
- 114 · Add a mission editor with objective chains and local playtesting.
- 115 · Define shared entity IDs, input messages and version compatibility for co-op.
- 116 · Prototype two-player movement and combat in the test arena.
- 117 · Synchronize enemy decisions, hit validation, drops and mission progress.
- 118 · Add private lobbies, invitations, teammate markers and revives.
- 119 · Test reconnects, high latency, dropped packets and duplicate reward prevention.
- 120 · Pilot a complete co-op district and verify offline solo play still works.
