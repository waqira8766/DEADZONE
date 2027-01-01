# DEADZONE • Extraction 1.6

A nine-district survival shooter for mobile and desktop. Blood 0.0.28 runs combat, objectives and progression at 60 simulation ticks per second. The browser renders DZ10 frames using Three.js and WebGL 2. The Android package runs the same assets offline in a WebView.

## Play

Serve the web directory over HTTP. Use HTTPS or localhost to install the offline version. If a previous version is installed, press Update in the hangar once downloading finishes. The APK includes the assets for local use.

| Action | Touch | Keyboard or mouse |
| --- | --- | --- |
| Move | Use the stick in 3D or drag on the left | WASD or arrow keys |
| Aim in Wide or Close | Drag on the right | Hold left mouse button |
| Dash in Wide or Close | DASH | Space or Shift |
| Look in Third Person or First Person | Swipe on the right | Move the mouse or turn with J/L |
| Sprint lock in 3D | Drag up past the chevrons, release when the lock appears. Touch the left movement area to stop. | Hold forward |
| Manual fire in 3D | Drag FIRE to aim or hold the left trigger and swipe on the right | Left mouse button |
| Focus in 3D | Tap or hold the reticle | Right mouse button or Z |
| Jump or climb in 3D | JUMP near a ledge becomes CLIMB | Space |
| Roll in 3D | ROLL | Shift |
| Change held weapon | Tap the weapon strip | Q |
| Use charged skill | Skill button | E |
| Choose upgrade | Tap a card | 1–3 |
| Reroll | Reroll button | R |
| Pause | Pause button | Esc or P |
| Auto Attack | Settings → Auto Attack | Settings → Auto Attack |
| Camera view | Tap the camera icon | C |

On touchscreens, open Settings → Edit 3D Touch Layout to drag and resize controls. Tap the double arrow to move the toolbar. Save stores separate portrait and landscape layouts on this device. Scope Mode switches between tap and hold. Scoped Speed adjusts sensitivity while zoomed. Sprint Lock is on by default.

The camera cycles through Wide, Close, Third Person and First Person. The two ground views support climbing, rolling and jumping. Aim up or down with direct-fire weapons. A headshot deals 1.65× damage. Change shoulder position or look sensitivity under Settings. Multiple equipped weapons fire together. The weapon strip controls which one you hold.

Feet follow movement while the upper body tracks aim. Walk with a short left-stick drag, then push farther to jog or sprint. The katana commits to a direction during the wind-up and releases as the edge crosses the target. Enemy swings can be dodged before contact. The camera setting is saved on this device.

Open Settings in the hangar or pause menu to toggle Auto Attack. The choice is saved locally. With it on, weapons fire automatically. With it off, use the manual controls for your view. Shots and swings already in progress finish normally. Kills and objectives charge the survivor skill. Stay inside the mint mission ring to complete the current objective. Hold the gold relay for five seconds to call the boss early, earn extra salvage and fully charge your skill. Avoid red strike zones. Clear Outfall and extract, or continue into another district.

From Districts, choose Full Campaign for the nine-stage route or tap any map to play one district in Free Run. Use the starting weapon selector in the hangar to try any of 18 handheld weapons in Free Run. Free Run awards salvage. Progress through the campaign to unlock starting kits permanently. Random Duo draws a handheld plus a drone or orbiting blades each time you deploy. The final three stops are Quarantine Market, Shipbreaker and Outfall. Watch for a supply drop early in each district and stay with the escort for a pulse that stuns nearby infected.

Campaign has a 100-second boss timer per district. Blitz reduces it to 42 seconds and increases movement speed and spawn frequency for enemies. Both require completing the district objective. Blitz pays double salvage. Workshop upgrades are permanent on the same browser origin or app installation. The hangar saves four upgrade tracks, kit, mode, unlocks and records locally.

There are six survivors and twenty weapon families. Each weapon evolves at level six with a paired passive and can reach level 36. The four new weapons are the Harpoon, Shock Pistol, Rotary Cannon and Frost Lance. Open Armory to inspect both forms, drag to rotate and tap the magnifier to zoom. Unlock additional starting kits by clearing districts.

## Build

Run these from the Game directory.

- `bash build.sh` checks Blood sources, runs native tests, builds web/game.wasm and writes dist/DEADZONE-web.zip.
- `bash tools/package-android.sh` packages current web assets and signs dist/DEADZONE.apk with the local development key. Run the build first after simulation changes.
- `python3 tools/package-web.py` refreshes web/sw.js and the offline archive after changes to web assets.
- `node tools/export-arms.mjs /path/to/three/examples/jsm/exporters/GLTFExporter.js` writes individual GLBs under dist/armory. The export was tested with Node 22 and Three.js 0.180.0 for the exporter. The browser uses the vendored renderer.

## Models

The four starting survivors and seven infected classes use the eleven Bloodlathe GLBs under web/units. The humanoid animation credit is in web/units/LICENSE-quaternius.txt. Medic, Ranger and distant or still-loading enemies use the procedural rigs. The nearby animated enemy limit is seven in the APK, ten on low quality and twenty on high. On devices that struggle to run the game, open the web link with ?safe=1 for lower resolution and simplified enemies. The game shares weapon geometry between the armory and combat. The standalone weapon files use vertex colors and include moving parts where applicable.

## Browser checks

With the web directory served locally, run `node tools/smoke.cjs http://127.0.0.1:8765/`. Set `PLAYWRIGHT_CORE` to the installed Playwright Core package directory and `CHROME_BINARY` to the Chromium executable if they are outside the default locations. The test opens all nine maps, checks weapon IDs and traversal, and verifies the hangar controls at five viewport sizes. The test page injects a fixed clock for reproducible movement. Run `node tools/touch.cjs` with the same server and browser settings to check layout editing, multi-touch aiming, sprint lock, camera changes and canceled gestures.
