# DEADZONE • Extraction

**Web 1.15.2** · Single player

**[Play in your browser](https://waqira8766.github.io/DEADZONE/)** · [Update and launch](https://waqira8766.github.io/DEADZONE/recover.html) · [Latest tagged Android and web downloads](https://github.com/waqira8766/DEADZONE/releases/latest)

Survive Last Stand, attempt the daily siege or face three bosses in Boss Rush. Fight through nine quarantine districts, evolve your loadout and decide when to extract. Switch between two overhead views, third person and first person during the same encounter.

**New in 1.15:** Street swarms can grow to 128 infected. When 24 or more close in, find open ground and press **E** to drive the armored Interceptor for up to a minute, once per district. [Driving controls](docs/playing.md#interceptor-07) · [Ammunition and weapons](docs/playing.md#ammunition-and-weapons)

Try the Trident, Breach Twin or Arc Driver in the hangar. Infected take more punishment, and bosses have ten times their previous health. Watch the attack wind-up, dodge at contact and use the recovery window to reload. The opening, hangar and pause menu all offer fullscreen on supported browsers.

**Web preview: [City / Overpass](docs/playing.md#city--overpass-trial).** Choose **Districts → City / Overpass** to explore a connected 300 × 300 m area. Search Night Mart, visit the clinic, climb to the rooftop or shelter in the basement. Hold either exit for 12 seconds to extract. Pause to save the encounter, then choose **Resume City** in the same browser. [City roadmap](Plan.md)

![Refinery at sunset with the mobile controls](docs/refinery-112.jpg)

Search supply lockers, craft gear and manage infection. Combine weapons into eight fusions, break elite armor and choose whether to risk a final black box recovery before extraction. Ammunition is limited. Survive waves or loot supplies to replenish your reserves.

Look for mint strips on fences and window sills in each district. In first or third person, line up with the opening and tap **VAULT** or press **Space** to cross.

Preview attachments in the Armory and compare them with your saved loadout before applying changes. In Settings, enlarge menu text, move the panel left or right and adjust music, ambience and effects independently.

[Field guide](docs/playing.md) · [Roadmap](List.md) · [Performance baseline](docs/performance.md) · [Production notes](docs/ecosystem.md) · [Asset manifest](docs/assets/production-index.md) · [Contributing](CONTRIBUTING.md)

## Run locally

The repository includes the WebAssembly build, Three.js modules and runtime assets. From the repository root, start a local server with Python 3.

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory web
```

Open [the hangar](http://127.0.0.1:8765/) in a WebGL 2 browser. Select **Districts → Free Run** by tapping a district, or choose **Full Campaign** for the complete route. For a repeatable combat scenario, open [the arena](http://127.0.0.1:8765/?arena=1).

## Project map

| Location | Responsibility |
|---|---|
| [Simulation](src/) | Blood runs combat, progression and movement at 60 ticks per second. |
| [Web client](web/) | Three.js draws the world. Browser modules handle input, UI and offline caching. |
| [Android](android/) | The WebView launcher loads the packaged web client. |
| [Tools](tools/) | Packaging, browser checks, camera benchmarks and model export. |

## Build prerequisites

The simulation uses Blood 0.0.28. The build script selects Clang 18 and wasm-ld 18 when available. The Android packager uses Java 21, SDK platform 36 and build-tools 36.1.0. Set `ANDROID_HOME` or `ANDROID_SDK_ROOT` to your SDK. The development key lives outside this repository.

## Build

Run the relevant command from the repository root. Generated packages go in the ignored `dist/` directory.

- `bash build.sh` checks Blood sources, runs native tests, builds web/game.wasm and writes dist/DEADZONE-web.zip.
- `bash tools/package-android.sh` packages current web assets and signs dist/DEADZONE.apk with the local development key. Run the build first after simulation changes.
- `python3 tools/package-web.py` refreshes web/sw.js and the offline archive after changes to web assets.
- `node tools/export-arms.mjs /path/to/three/examples/jsm/exporters/GLTFExporter.js` writes individual GLBs under dist/armory. The export was tested with Node 22 and Three.js 0.180.0 for the exporter. The browser uses the vendored renderer.

### Publish

Changes to the web client or web packaging on `main` trigger [GitHub Pages](.github/workflows/pages.yml). The workflow rebuilds the offline archive, checks the committed service worker and publishes the extracted game. After changing Blood code, rebuild and commit `web/game.wasm` and `web/sw.js` with the simulation sources. Tagged releases carry the signed development APK and downloadable archives.

## Browser checks

With the web directory served locally, run `node tools/smoke.cjs http://127.0.0.1:8765/`. Set `PLAYWRIGHT_CORE` to the installed Playwright Core package directory and `CHROME_BINARY` to the Chromium executable if they are outside the default locations. The test opens all nine maps, checks weapon IDs and traversal, and verifies the hangar controls at five viewport sizes. The test page injects a fixed clock for reproducible movement. Run `node tools/touch.cjs` with the same server and browser settings to check layout editing, multi-touch aiming, sprint lock, camera changes and canceled gestures.

The same arguments work with `tools/movement.cjs` for stance and gestures, `tools/records.cjs` for reports and save persistence, `tools/atlas.cjs` for map planning, `tools/contracts.cjs` for mission selection and banking, and `tools/photo.cjs` for sandbox and camera capture.

Additional checks use the same local URL.

- `tools/vault.cjs` checks fence and window crossings on Overpass, including blocked approaches. Pass a screenshot directory after the URL to capture each crossing.
- `tools/interiors.cjs`, `tools/city.cjs` and `tools/persistence.cjs` cover City navigation, extraction, reloads and recovery after interrupted or corrupt saves.
- `node tools/checkpoint.mjs` compares 300 frames across WASM slots. `node tools/exploration.mjs` checks entrances, sealed structures and walking routes. After changing persisted Blood fields, review the schema in `tools/city-codec.py` and regenerate `src/city_codec.blood` before building.
- `tools/fieldkit.cjs` covers search, reloads, inventory, quick slots, the recipe catalog, Surge and portrait control clearance.
- `tools/views.cjs` captures the working props, five districts and a skippable boss intro. The extraction menu uses a test frame.
- `tools/offline.cjs` checks installation, offline reload and deployment. Regenerate the worker after editing web files.
- `node tools/fusions.mjs` checks the eight weapon pairs against Blood, upgrade hints, discovery bits and damage reporting.
- `python3 tools/verify-release.py` compares the APK payload, web archive, offline hashes and current web files.
- `node tools/swarm.mjs` measures the simulation and frame encoding without WebGL. See [the performance notes](docs/performance.md).

## Models

All six survivors and seven infected classes have rigged models under `web/units`. Equipment moves with each survivor's skeleton. Distant or still-loading infected use lighter procedural models. The nearby animated enemy limit depends on the device and quality settings, up to twenty on high. Use [safe mode](https://waqira8766.github.io/DEADZONE/?safe=1) for lower resolution and simplified enemies. The game shares weapon geometry between the Armory and combat. Magazines, charging handles and break-action barrels move with the reload timer.


## Credits

See the [animation credit](web/units/LICENSE-quaternius.txt) and font notices for [Anton](web/ui/anton-license.txt), [Barlow Condensed](web/ui/barlowcondensed-license.txt) and [IBM Plex Mono](web/ui/ibmplexmono-license.txt).
