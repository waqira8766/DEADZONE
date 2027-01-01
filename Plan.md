# DEADZONE Extraction — Hybrid Open World Implementation Plan

**Decision:** Ek persistent, offline city banao. Safehouse se niklo, apna route chuno, supplies dhundo aur decide karo ki abhi loot secure karna hai ya boss territory mein aur aage jaana hai.

**Baseline:** Local v1.14.0 (`4f88168`), 1 January 2027. **Status:** C1 web checkpoint · 7/20 tasks (35%). Unchecked items aur combat multipliers abhi targets hain.

**Architecture:** Blood 0.0.28 mein 60 Hz authoritative simulation, WASM ke through browser aur Android WebView mein same rules. Three.js rendering, SVG/CSS controls, Web Audio aur local persistence existing client mein. [Build guide](README.md) · [Runtime notes](docs/ecosystem.md) · [Controls](docs/playing.md)

## 1. Pehla playable experience

**Overpass, 300 × 300 m.** Safehouse se hospital supply room ka radio call aata hai. Main road chhoti hai, lekin alarm aur infected hain. Shop ki window se courtyard tak silent route hai. Roof se dono routes dikhte hain. Bijli restore karne par pharmacy ka shutter khulta hai aur generator ki awaaz horde ko kheenchti hai. Medicine lekar do exits mein se ek choose karo. Optional boss ko challenge karne par rare equipment mil sakta hai.

**Pehli release ka proof:** Player bina debug commands ke mission, combat, extraction, death, recovery aur offline resume complete kar sake. Same location ko dobara visit karne par uske decisions dikhein. Is loop ke pass hone se pehle city expand nahi hogi.

| Decision | Fayda | Cost aur control |
|---|---|---|
| Persistent city + extraction | Exploration ka lasting impact, loot ka real risk | Save complexity; separate world slot aur recovery snapshot |
| Dense block pehle, 2 × 2 km long-term target | Har street ka purpose test kar sakte hain | Expansion slow hogi; har district ko same gates pass karne hain |
| Modular rooms + manually designed landmarks | Zyada buildings accessible | Repetition; entrances, lighting, furniture aur escape routes vary karo |
| Dangerous hordes + readable attack tells | Positioning aur skill matter karenge | CPU cost aur unfair deaths; population limits aur spawn rules |
| Existing modes parallel rakho | Old profiles aur favourite modes safe | Regression testing badhegi; City rules ko mode boundary ke andar rakho |

### Save, death aur extraction rules

- **Permanent:** Unlocked safehouses, stash, recipes, map discoveries, completed objectives aur banked rewards. Ek starter weapon hamesha available.
- **Field risk:** Death par carried supplies aur unbanked loot ek recoverable bag mein. Player last safehouse par respawn kare. Agli death purana bag replace karegi; risk deploy screen par dikhana. Quest keys aur essential progress safe rahenge.
- **Extraction:** Exit par 12-second visible countdown. Zone chhodne par cancel, loot carried hi rahe. Success par ek transaction mein inventory transfer, reward aur return location save karo. Same extraction ID dobara reward nahi de sakti.
- **Resume:** Pause/quit par current encounter snapshot. Backgrounding par best-effort save aur har 30 seconds rolling checkpoint. Force-close par last complete snapshot se restore. Offline time mein enemies attack ya loot reset nahi karenge.
- **World changes:** Doors, power, broken barriers aur loot stable IDs se track karo. Common supplies ek in-game din baad tab restock hon jab player area se bahar ho. Unique rewards repeat nahi honge. Cleared streets adjacent zones se gradually repopulate hongi.

## 2. Remove, retain, defer

| Action | Kya aur kyun | Trade-off / safeguard |
|---|---|---|
| Replace | Road ke beech isolated window ko shop wall mein lagao. Fence ko checkpoint se jodo. Random crate clusters aur duplicate signboards hatao. | Cover aur shortcuts kam ho sakte hain. Replacement routes test karke hi old placement retire karo. |
| Simplify | Duplicate commands, permanent button captions, overlapping damage numbers aur forced camera cuts kam karo. | Icon confusion ke liye first-use hints, optional labels, accessible names aur skippable intros. |
| Keep | Vault safety, prone, slide, roll, four cameras, touch layouts, controller, inventory, crafting, infection, fusions, Armory, weather, mixer, offline mode. | Feature density ko contextual controls aur settings ke andar manage karo. |
| Isolate | Arena, replay diagnostics aur developer tools test entry point par rakho. | QA access preserve karo. Normal HUD mein test controls na dikhein. |
| Defer | Hunger, thirst, weapon degradation, full base building, trading, multiplayer, cosmetics aur additional settings tabs. | Core loop stable hone tak extra management aur network complexity avoid hogi. |

Existing six characters aur source sheets preserve karo. Jobs 0001–0036 dubara generate mat karo. New artwork tabhi request karo jab specific gameplay asset ki kami prove ho. Existing exports ko in-game pose aur weapon alignment dekh kar approve karo.

## 3. Blood ecosystem aur system boundaries

| System | Responsibility aur integration |
|---|---|
| Blood | `src/game.blood`, `src/wasm.blood`: simulation tick, combat, world IDs, valid actions aur game state. Client se intent lo; damage, loot aur traversal Blood decide kare. |
| World streaming | Proposed `src/world.blood` + `web/stream.js`: deterministic chunk layout, collision aur render descriptors. Static geometry sirf chunk change par send karo. |
| Persistence | `src/world_save.blood` + `web/saves.js`: versioned snapshot, IndexedDB transaction, last-good recovery. Existing profile keys preserve karo. |
| Bloodlathe / blood-meshoptimizer | Approved sheets se props aur rigs. Mesh optimization se pehle aur baad silhouette, skin weights, animation aur render cost compare karo. |
| Bloodshot | Optional offline renders for loading aur extraction. Live boss ka actual model aur camera gameplay client mein rakho. |
| Blood-web / Blood Watch | Isolated SVG HUD prototype mein framework aur minimal DOM bridge patterns compare karo. Input latency, bundle size aur offline reliability measure karo. |
| bbox3d / bloodvh / bgpu | Collision, ray queries ya GPU bottleneck profile mein confirm hone par isolated benchmark. Android parity aur measurable improvement ke bina runtime dependency add mat karo. |

### World streaming contract

Current footprint ~150 × 110 m hai. Existing simulation scale **20 units/metre** preserve karo. Prototype mein 50 m chunks, 6 × 6 grid, near 3 × 3 active aur outer ring prefetch se start karo. Camera range ke hisaab se low-detail skyline rakho.

```text
chunkSize = 50 * 20
cx, cy = floor(worldX / chunkSize), floor(worldY / chunkSize)
chunkKey = (worldSeed, layoutVersion, cx, cy)
entityKey = (chunkKey, floorId, localSpawnId)
load = generate(chunkKey) + savedDeltas[chunkKey]
unload = persistChanges -> releaseActors -> releaseUnsharedResources
```

World coordinates aur floor ID ko location ka hissa banao. Stairs, ramps aur ladders explicit connections hon. Ground floor ka enemy ceiling ke through attack na kare. Door state collision, vision, sound aur navigation ko same tick pe update kare. Prefetch fail ho to player ko last safe surface par rakho; missing collision ke andar enter mat karne do.

## 4. Implementation order

Har checkbox ek independently reviewable deliverable hai. Pehle failing test ya baseline capture, phir minimal implementation, targeted retest aur actual gameplay screenshot. Pass hone par focused local commit aur evidence record karo. New filenames proposed hain.

### Phase A — Baseline aur cleanup

- [x] **A1. Recovery baseline:** `web/saves.js`, `tools/records.cjs`, `tools/offline.cjs`. Existing profile export, APK aur web ZIP preserve karo. Imported profile ka balance, unlocks, loadout aur controls reload ke baad match hone chahiye.
- [ ] **A2. Performance:** `tools/benchmark.cjs`, `tools/swarm.mjs`, `web/telemetry.js`. Same seed aur inputs se four cameras, 50/100/200/500 infected record karo. Frame time, memory, simulation time aur draw calls alag log karo. Android crash ke liye device model, WebView version, reproduction steps aur logcat capture karo.
- [x] **A3. Geometry:** `src/traversal.blood`, `src/districts.blood`, `web/freight.js`, `web/index.html`. Authored shop aur checkpoint sockets par crossings move karo. `src/traversal_tests.blood`, `src/sector_tests.blood`, `tools/vault.cjs` se both directions, blocked landings, shots aur overhead bypass verify karo.

**Phase A evidence (local):** `dist/v1.14.0/` mein verified package backups, test profile aur performance baseline hain. `dist/phase-a/overpass.jpg` mein left original, right updated gameplay hai. Offline build `8bf901fe587049f7e607` par 102/102 native tests aur Chromium smoke, vault, movement, touch, fieldkit, records, offline aur memory pass hue. 45 district loads par warm-up ke baad 94–108 geometries, 68–71 textures aur 1,179,648 WASM bytes stable rahe. Physical Android device ke bina A2 ka crash/logcat check pending hai.

**Performance comparison:** 640×360 Chromium SwiftShader, same seed. 16 synchronous crowd probes mein peak draw calls 140 se 148 hue, p95 range 546.5–1293.7 se 547.9–1099.5 ms hui. Alag 60-second runs mein Wide / Close / Third / First p95 633 / 600 / 633 / 683 se 633 / 617 / 867 / 717 ms hue. Third-person cost ko physical device par dobara measure karna hai. Raw runs: `dist/{v1.14.0,phase-a}/{swarm,crowd,benchmark}.json`.

### Phase B — Connected city aur accessible interiors

- [x] **B1. Separate City entry:** `src/game.blood`, `src/wasm.blood`, `web/atlas.js`. New mode ko opt-in rakho. Existing district reset ko chunk transition se alag karo. Street cross karte waqt health, ammo, chase aur mission unchanged rahen.
- [x] **B2. Streaming:** `src/world.blood`, `web/stream.js`, `web/district.js`. 36 chunks, stable IDs, negative coordinates, seam collision aur repeated visits verify karo.
- [x] **B3. Interior kit:** `src/traversal.blood`, `web/scenery.js`, `web/perspective.js`, `web/tactical.js`. Shop, apartment, clinic aur safehouse banao. Doors, windows, stairs, roof aur basement connect karo. Overhead mein current floor ke upar ka roof fade karo. Every accessible room se return path aur camera clearance verify karo.
- [x] **B4. Exploration audit:** Har structure ko map manifest mein enterable, unlockable ya explicitly sealed mark karo. Goal: playable boundary mein har intact building ka accessible interior. Locked building ka unlock route ho. Scenic boundary aur inaccessible rubble visually obvious hon. Har major objective tak do routes aur ek non-vault route verify karo.

**B1 evidence:** Build `48794ef79e255c598727` par 105/105 native tests. Chromium City trial mein limited ammo, Night Mart shelf search, map, East exit ka 12-second hold, success, retry, death aur campaign profile isolation pass hue (`dist/phase-b/city.jpg`). Atlas, contracts, records, fieldkit, smoke, movement, vault, touch aur offline regressions bhi pass hue. Is trial mein stash aur permanent rewards disabled hain.

**B2 evidence:** Offline build `9d62be9dea9ae75e55d3` par 110/110 Blood tests aur 12 Chromium suites pass hue (`dist/phase-b/b2/`). 300 × 300 m City mein 36 chunks aur 30 lockers hain. Full footprint table resident hai; 3 × 3 window local collision aur detailed geometry update karti hai. B3/B4 block boundary par 20 live trips mein 142 meshes reuse hue. Same population ke saath 20 repeat trips par 115 geometries, 85 textures aur 1,245,184 WASM bytes stable rahe. Ek actor ki common skin ab sirf ek bone texture use karti hai. `approach.jpg`, `return-first.jpg` aur `exit.jpg` gameplay frames hain.

**B3 evidence:** Offline build `4416f1b94d2233faa51d` par 116/116 native tests, Blood check aur lint pass hue. `tools/interiors.cjs` ne bina teleport Clinic, Flats aur Safehouse mein enter karke shutter, supply case, rooftop, basement, dono taraf ki stairs, chaar cameras aur ceiling fade verify kiye (`dist/phase-b/b3/retest/`). SwiftShader par camera test ke 10 draws ka wait aur touch test alag kiya. Vault aur offline reload pass hue. 20 live aur 20 repeat trips mein 185 meshes stable rahe; same replay ke dono samples mein 119 geometries, 87 textures aur 1,245,184 WASM bytes the. Room state abhi run tak rehti hai.

**B4 evidence:** Build `d68f61e00c740702bd58` ki 111 packaged files staged sources se match hui. `tools/exploration.mjs` mein 127 manifest entries, chaar buildings ke aath entrances, 30 lockers, 40 walking paths aur Night Mart se dono exits tak chaar non-vault runs pass hue. Atlas par shutter, loot aur floor feedback, sealed structures aur label taps verify hue. Frozen ZIP par 11 Chromium suites pass hue; logs aur gameplay `dist/phase-b/b4/final/` mein hain. Ye 300 × 300 m Overpass prototype ka checkpoint hai.

### Phase C — Survival aur persistence

- [x] **C1. Save schema:** `src/world_save.blood`, `web/saves.js`. Seed, layout version, tick, RNG state, player, entities, objectives, inventory, world deltas aur extraction IDs serialize karo. New slot validate karke active pointer switch karo. Corrupt newest snapshot, quota failure aur interrupted write par previous valid save restore karo.
- [ ] **C2. Loot economy:** `src/fieldkit.blood`, `src/infection.blood`, `web/field.js`. Searchable drawers, vehicle trunks, limited ammo, medkits, bleeding, infection treatment aur slot capacity. Full bag mein rejected pickup world se disappear nahi hona chahiye.
- [ ] **C3. Mission:** `src/operations.blood`, `src/extraction.blood`, `web/operations.js`. Section 1 ka generator, pharmacy aur two exits complete karo. Proposed `tools/city.cjs` mein death, bag recovery, second death, countdown cancel, successful extraction, reload aur repeated reward attempt test karo.

**C1 evidence:** Web build `5aefff364513dd49d3dd` par 122/122 native tests pass hue. `tools/checkpoint.mjs` mein 300 frames byte-for-byte match hue aur 150 restores par WASM memory 1,376,256 bytes rahi. Packaged build mein `tools/persistence.cjs` ne Night Mart, exit timer, basement loot, first-person aim, 30-second autosave, background pause aur campaign isolation verify kiye. Quota failure, interrupted write aur damaged latest slot ke baad pichhli fight restore hui. `tools/offline.cjs` mein network band karke City save, reload aur resume pass hue. Local captures: `dist/phase-c/c1/final/`. Save isi browser aur site tak limited hai. Death ya extraction ke baad naya run shuru hota hai; stash aur recovery bag abhi pending hain.

### Phase D — Horde aur boss combat

- [ ] **D1. Population:** `src/horde.blood`, `src/game.blood`. Cell-based neighbour queries aur pooled actors profile karo. Nearby full AI, mid-range reduced updates, distant groups summarized. Chunk boundaries cross karte waqt enemy count conserve karo.
- [ ] **D2. Director:** `src/mutants.blood`, `src/horde_tests.blood`. Gunfire, alarms, day/night aur recent damage ko pressure inputs banao. Walker surround, runner flank, spitter distance, brute barrier attack. Visible empty room, inaccessible floor aur player ke bilkul paas spawn reject karo.
- [ ] **D3. Boss:** `src/apex.blood`, `src/game.blood`, `web/index.html`, `web/combatfx.js`. Section 5 ke HP bars aur thresholds implement karo. Burst damage, simultaneous phase skips, death, reload aur duplicate boss reward test karo.
- [ ] **D4. Weapon feel:** `web/motion.js`, `web/actors.js`, `web/soundstage.js`. Recoil recovery, armor impact, directional flinch, reload interruption aur melee push add karo. Movement ke saath aim, ammo deduction aur hit timing align karo. Weak devices par corpse aur particle pools bound karo.

### Phase E — Animated SVG interface

- [ ] **E1. Combat first:** `web/controls.js`, `web/command.css`, `web/touch.js`. Section 6 ke first 12 icons ship karo. Action availability Blood se lo. Touch hold ke beech icon swap se wrong action fire nahi hona chahiye.
- [ ] **E2. HUD:** `web/field.js`, `web/radar.js`, `web/layout.js`. Boss segments, armor, compass, objective distance aur selected enemy HP. Portrait, short landscape, cutout aur four-finger input test karo.
- [ ] **E3. Menus:** `web/deck.css`, `web/armory.js`, `web/bench.js`, `web/records.js`. Survivor preview, gear grid, comparison arrows, radial quick slots, extraction summary aur death recap. Drag ka tap alternative aur controller focus path rakho.

### Phase F — Expansion gates

- [ ] **F1. 500 m:** Overpass se Freight Yard connect karo. Highway aur service tunnel dono routes. Chasing enemies aur loot district boundary cross kar sakein.
- [ ] **F2. 1 km:** Field Hospital, Refinery aur Flood Channel. Labs, industrial hazards, sewers aur power puzzles. Pehle ek drivable vehicle test karo: fuel, damage, noise, trunk, safe exit aur speed-based prefetch. Streaming fail ho to driving release hold karo.
- [ ] **F3. 2 km target:** Dock 06, Quarantine Market, Shipbreaker aur Outfall. Ships, rooftops, cargo, bunkers aur final boss. Har expansion par previous saves migrate karo. Empty travel time high ho to density improve karo, map size freeze rakho.

## 5. Combat tuning — 10× pressure target

City mode ke initial tuning values. **Boss HP exactly 10×** current scaled value. Peak spawn requests 10× tak. Overall difficulty ko playtests se judge karo; multipliers victory rate predict nahi karte.

| Parameter | v1.14 reference | City proposal |
|---|---:|---:|
| Opening group | 14 | 40, staggered from multiple streets |
| Base interval | 0.54 s | 0.18 s |
| Peak before modifiers | 5/s | 50/s for 2 s, then recovery |
| Regular population ceiling | 47 initially, max 88 | Test 150, 200, 300; 500 stress only |
| Walker / Runner / Spitter base HP | 48 / 32 / 46 | 150 / 100 / 150 |
| Boomer / Brute / Elite base HP | 56 / 235 / 520 | 200 / 750 / 2,600 |
| Boss base before scaling | 3,800 | 38,000 |
| Damage / speed | Existing curves | Start 1.5× / 1.1×; test upper limits 2× / 1.3× separately |

Spawn requests cap par expire hon; delayed backlog ek saath release mat karo. 0–30 m full combat, 30–80 m simplified steering, 80–150 m group simulation aur uske baad district population. Sniper scope ya incoming attack par relevant enemies promote karo. Visual quality change karne se damage ya timing change nahi honi chahiye.

### Multi-bar boss HUD

Mini boss ×5. Nine district bosses: **×10, ×15, ×20, ×25, ×30, ×40, ×50, ×75, ×100**. Counter mein current bar included hai. Total HP ko bars mein divide karo; dobara multiply mat karo.

```text
maxHP = existingScaledBossHP * 10
hp = clamp(currentHP, 0, maxHP)
remaining = ceil(hp * bars / maxHP)
fill = hp == 0 ? 0 : hp * bars / maxHP - (remaining - 1)
```

Example: 500,000 HP / 100 bars. 287,500 HP par **×58, 50%**. 285,000 par **×57, 100%**. Zero par counter aur fill dono zero. Integer HP ho to boundary calculation integer arithmetic se karo.

| HP threshold | Behaviour | Player ka counter |
|---|---|---|
| 100% | Heavy melee | Wind-up dekh kar sidestep |
| 80% | Charge aur slam | Marked lane se niklo |
| 60% | Armor aur limited reinforcements | Exposed joint hit karo |
| 40% | Combo aur area denial | Recovery window mein attack |
| 20% | Enrage | Cover use karo, stamina bachao |
| 10% | Final attack pattern | Clear warning ke baad dodge |

Ek hit multiple thresholds cross kare to lowest surviving phase activate karo. Pending attacks stack mat karo. Dead boss reinforcements summon nahi kar sakta. First boss ko starter, mid-tier aur high-DPS loadouts se test karo. Agar combat repetitive ho to weak-point uptime aur ammo supply tune karo. Track kill time, ammo spent, deaths, unavoidable hits aur extraction success.

## 6. Visual direction — tactical UI aur motion

**Visual hierarchy:** Gunmetal panels, orange primary action, mint interaction, red danger, blue armor. Shape aur icon se bhi meaning convey karo. Text HP, ammo, distance, mission aur item names ke liye rakho. Decorative captions optional.

| Surface | Treatment |
|---|---|
| Hangar | Existing rotating 3D survivor, compact icon rail, loadout preview, clear Deploy action |
| Top left / center / right | Health + armor + infection / compass + boss / radar + threats |
| Bottom | Left joystick, center weapon silhouette + ammo, right fire + contextual cluster |
| Inventory | Thumbnail grid, stack count, equipped tick, rarity shape, compare arrows, inspect view |
| Results | Killer aur damage breakdown, recovered loot, lost bag location, banked rewards |

**First 12 SVGs:** Fire, aim, reload, roll, crouch, prone, jump, vault, interact, heal, weapon swap, skill. Shared 24-unit viewBox aur consistent strokes. Actual actions ke saath library expand karo. Fire aur jump ki fixed positions preserve karo. Interaction priority: active hold → aimed target → nearest valid target. Dangerous action ko hold confirmation do.

**Microinteractions:** Press feedback 80–120 ms, icon transition 120–180 ms, damage trail ~300 ms. Simulation time se cooldown arcs, reload progress aur extraction ring drive karo. Armor crack, headshot aur skill-ready animation event par ek baar. Reduced motion mein static state, minimal flashes. Minimum 44 CSS px hit targets, accessible names, optional labels, keyboard focus aur saved layout support.

## 7. Quality gates aur release procedure

1. Same seed par old aur City runs compare karo. Fresh tests mein combat, save recovery, inventory, navigation aur boss bar arithmetic cover karo.
2. Blood check, lint aur native tests chalao. Build ke baad local server start karo. Browser suites sequentially run karo.

```sh
export PATH="$HOME/.blood/bin:$PATH"
export XDG_CACHE_HOME=/tmp/opencode/deadzone-city-cache
export BLOOD_CC=/usr/bin/clang-18
blood check --all-errors
blood lint
bash build.sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory web
```

Second terminal, Node 22 aur Chromium setup ke saath:

```sh
url=http://127.0.0.1:8765/
for suite in smoke movement vault touch fieldkit records; do
  node "tools/$suite.cjs" "$url" || exit 1
done
node tools/gamepad.mjs
node tools/memory.cjs "$url"
node tools/offline.cjs "$url"
node tools/swarm.mjs
```

3. City suite banne ke baad `node tools/city.cjs "$url"` bhi required. Actual captures: day/night, indoor/outdoor, boss ×100, blocked action, extraction aur death. Test viewport 320×640, 390×844, 740×360, 852×393 aur desktop.
4. **Physical Android gate:** Cold offline boot, 10 background/resume cycles, rotation, low storage, WebView recovery aur 20-minute thermal run. Proposed minimum-tier 30 FPS target: p95 frame time ≤33.3 ms. Test 45/60 separately. 20 repeated routes par warm-up ke baad continuously growing memory fail hai. Server SwiftShader results ko phone FPS mat samjho.
5. **Visual budget:** Pehle GPU instancing, occlusion culling, LOD aur baked lighting. Phir PBR materials, contact shadows, atmospheric fog, foot IK aur additive hit reactions. Har effect ka on/off capture aur frame cost compare karo. Heavy reflections aur volumetrics optional high-tier effects hain.
6. **Packaging:** Approved milestone par `bash tools/package-android.sh`, phir `python3 tools/verify-release.py`. WASM, offline worker, web ZIP aur signed APK ek revision se match hon. Previous build aur profile backup preserve karo. Auth unavailable ho to local status record karo. Remote SHA aur live build verify karke hi published mark karo.

**Stop conditions:** Lost save, repeated extraction payout, invisible collision, inescapable room, unavoidable spawn death, sustained memory growth ya reproducible crash par expansion roko. Last verified version preserve karo aur regression reproduce karne wala test add karo.

**First action on implementation approval:** A1 baseline capture. First visible milestone: real shop window aur checkpoint ke saath Overpass ka before/after gameplay capture.
