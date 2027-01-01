# DEADZONE 1.7 performance baseline

The [raw recording](baseline-1.7.json) covers one 60-second run per camera on a shared Linux server. Chromium 161 used SwiftShader software rendering at 640 × 360 with pixel ratio 1. These numbers measure the server's software renderer. Phone frame rates and thermal behavior remain unmeasured.

| Camera | Frames | Average FPS | Median frame time | 95th percentile |
|---|---:|---:|---:|---:|
| Wide | 212 | 3.53 | 250 ms | 599.9 ms |
| Close | 207 | 3.45 | 250.1 ms | 566.7 ms |
| Third person | 185 | 3.07 | 283.4 ms | 849.9 ms |
| First person | 180 | 3.00 | 266.7 ms | 833.2 ms |

## Reproduce the recording

Serve the web directory, then run the following command with the browser dependencies in the [build guide](../README.md).

```sh
node tools/benchmark.cjs http://127.0.0.1:8765/ benchmark.json
```

The script selects Overpass, seed 1729, 12 walkers, the Assault Carbine and rain. Each camera receives the same 3,600 simulation ticks of movement and fire. The character survives without taking damage or earning salvage. All four recordings ended with 12 kills. Avoid switching windows during a run. Losing focus interrupts the replay.

For a manual session open **Settings → Video → Open benchmark** or append `?arena=1` to the game URL. Open **Arena** to configure a run. **Reset** restores the configured encounter. **All views** records all four passes. Use **Export JSON** before exiting. Results include the five longest frames and peak draw, geometry, texture and enemy counts. The starting configuration has one walker. Changing the count to eight and resetting to one restored player position (1500, 1100), 48 walker HP, the carbine and zero salvage.

## Frame scheduling

A separate synthetic clock supplied 7,200 callbacks at 120 Hz to the browser loop for each cap. Rendering was stubbed for this measurement. The scheduler requested 1,800, 2,700 and 3,600 draws at the 30, 45 and 60 FPS limits respectively. The simulation advanced 59.9993 seconds in each case. Sustained display rates require a device that can render at those speeds.

## Loading

A separate 390 × 844 Chromium session measured 37 ms for loading the simulation, 100 ms for shader preparation and 1,848 ms from navigation to the first hangar render. These measurements overlap. Inspect the browser performance entries named `simulation-load`, `shader-warmup` and `hangar-ready` on another device.

## Resource checks

Two consecutive passes through all nine districts completed. The second pass peaked at 135 geometry objects and 113 textures, followed by 117 textures in the first-person check. The first pass loaded fewer animated units. These counts include models still streaming during the run. They cannot establish a long-term memory plateau. Use the current limits of seven nearby animated enemies in Android, ten on low and twenty on high. Track cold and warm runs separately on the target device before raising those limits.

## Device budgets and repeated district loads in 1.10

`web/budget.js` sets ceilings for rendering. The lowest eligible tier wins. Small displays and touch input use Touch unless a lower tier applies. Android WebView uses Mobile or Compact. The safe URL option also skips loading infected rigs.

| Tier | Hero / enemy texture width | Parallel unit loads | Animated live / fallen | Idle skeletons | Bodies / marks / particles |
|---|---|---|---|---|---|
| Compact (safe mode or ≤2 GB) | 512 / 256 | 1 | 4 / 2 | 5 | 10 / 24 / 160 |
| Mobile (APK or ≤4 GB) | 768 / 384 | 1 | 7 / 3 | 8 | 16 / 42 / 270 |
| Touch | 1024 / 512 | 2 | 12 / 4 | 14 | 24 / 70 / 430 |
| Full | 2048 / 1024 | 4 | 20 / 8 | 22 | 42 / 110 / 760 |

Use `node tools/memory.cjs http://127.0.0.1:8765/` with the browser setup in the README. The test loads all nine districts five times with a fixed six-walker setup. On Chromium with SwiftShader at 640 × 360, passes three through five returned the same counts for each district. Geometries ranged from 79 to 91, textures from 57 to 58, and WebAssembly memory stayed at 1,179,648 bytes. This checks renderer resources and linear memory. It does not measure native Android heap usage or total GPU memory.

## 1.12 swarm and rendering checks

The [raw measurements](swarm-1.12.json) include the WASM hash and five separate Node 22 processes on a shared Linux host, while browser checks ran in parallel. Each process ran `node tools/swarm.mjs` with seed 1729. Each population had a 120-tick warmup followed by 600 measured calls. The first two columns of timings report the median of each run's statistic. Peak is the slowest individual call in all five processes.

| Infected | Median tick, ms | 95th percentile, ms | Peak, ms |
|---:|---:|---:|---:|
| 50 | 0.067 | 0.093 | 16.472 |
| 100 | 0.140 | 0.444 | 9.592 |
| 200 | 0.279 | 2.599 | 23.411 |
| 500 | 0.898 | 3.231 | 18.443 |

Times include simulation and binary frame encoding. They exclude JavaScript decoding, animation, GPU uploads, drawing, audio and display scheduling. The host showed occasional long stalls. Keep the normal horde ceiling and device-specific rig budgets. The arena's 500-enemy stress case is unsuitable as a phone performance target without hardware measurements.

The Chromium memory check cycled all nine districts five times. In the warm passes the scene used 107–123 geometries, 68–70 textures and 1,179,648 bytes of WASM linear memory. Counts depend on which rigs have finished decoding. Android system memory and sustained Adreno frame pacing still require device testing.
