# Production notes for 1.12

[Player guide](playing.md) · [Production index](assets/production-index.md) · [Manifest](assets/production-manifest.json)

## What runs in the game

Blood owns the fixed-step simulation. The same WASM binary runs on the web and inside the Android WebView. The frame contains action cues, weather inputs, infection timers, recipe bits, per-recipe damage, armor, ammunition and loot. Three.js handles the cameras, skinning and lighting. The client projects the simulated throwing arc and attack zones into the active view. Web Audio uses those same events to time impacts, guard sounds and reloads.

The accelerated day takes 156 seconds. The visible sky and key light follow the same direction. Rain modifies traction, and light, weather, noise and wounds affect detection. Nearby powered lamps are capped at two, or one at reduced quality. The Boss Rush camera uses the current boss rig in the live scene. It checks the shot against obstacle bounds and replaces the normal camera for a single render pass. Reduced motion, elite reinforcements, missing rigs or an obstructed view keep the combat camera active.

The [Blood project directory](https://useblood.dev/projects/) provided candidates for the offline and runtime pipelines. The decisions below distinguish actual production runs from source reviews.

## Tools used on the Linux build host

| Tool | Work performed | Limits |
|---|---|---|
| [Bloodlathe](https://github.com/Sstobo/bloodlathe) | Built two textured, rigid supply props from ordered views and surface sheets. The [manifest](assets/production-manifest.json) records prompts, input files, measurements and commands. | Geometry follows image guides and a prop specification. Visually check the fit before accepting a model. There is no general photogrammetry stage. |
| [blood-meshoptimizer](https://github.com/lassenordahl/blood-meshoptimizer) | Ran the vertex cache optimizer on individual primitives, checked geometry and retained improvements. [Measurements and reproduction](mesh.md). | Reordering indices changes cache behavior. The file sizes stayed the same. No new skinned LODs were shipped. |
| [Bloodshot](https://github.com/anomalyco/bloodshot) | CPU-rendered the [landing pad still](../web/cinema/exfil.png) from an [authored scene](../tools/exfil/deadzone_extraction.blood). Tested a [survivor render](bloodshot.md) separately. [Rebuild instructions](exfil.md). | The game loads one 960 × 540 still at the extraction decision. The real-time explosions, particles, lighting, audio and camera work run in the client. |

The reviewed repositories above use MIT licenses for their tool code. Keep each asset's provenance and third-party notices with any redistribution. The game retains its existing animation and font credits.

## Evaluated without adding runtime dependencies

| Candidate | Decision |
|---|---|
| [bbox3d](https://github.com/Joseluk/bbox3d) and [bloodvh](https://github.com/lassenordahl/bloodvh) | The current crowd grid, elevation checks and footprint tests fit the map. No measured speedup justified an additional physics world or mesh acceleration structure. [API comparison and test plan](collision.md). |
| [Dapple](https://github.com/wlkr-si/dapple) | CPU rendering of glass typography is a potential title treatment. It would require a separate scene adaptation to render these districts. No runtime ray tracing. |
| [Retina](https://github.com/BenGFly/retina) | GPU film renderer. No compatible CPU backend was verified on this host. |
| [blood-gltf](https://github.com/yusakman/blood-gltf) | The parser covers accessors, skins and animations. Texture decoding and upload already work through the existing GLTFLoader. |
| [blood-webgl](https://github.com/yusakman/blood-webgl) | WebGL 2 bindings require a host implementation. The existing Three.js renderer already manages materials, scene ownership and animation. |
| [blood-brotli](https://github.com/arch-fan/blood-brotli) | Offline compression is a possible hosting optimization when a server can negotiate encodings. The APK reads packaged assets directly and the current static server serves the original bytes. |

The alternatives received documentation and source review only. The [swarm results](swarm-1.12.json) measure the shipped simulation. They are not comparisons with a replacement engine.
