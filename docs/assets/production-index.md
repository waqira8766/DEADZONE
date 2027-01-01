# DEADZONE production asset index

Canonical, complete prompts and per-slot specifications are in [`production-manifest.json`](production-manifest.json). This index is deliberately compact.

## Audit

- Inventory: 11 unit GLBs, 11 web models, 40 weapon/evolution GLBs, 10 world texture files, 11 sprites/key art, 9 district map images.
- Bloodlathe creates procedural geometry from ordered multi-view sheets; it is not image-to-3D. Props require a square sheet of four orthographic front/side/back/top cells plus a 2×2 material sheet and measured `prop.json`.
- Source sheets and raw staged props stay under `concepts/production/` and `dist/production/`. Integrated runtime exports can appear under `web/props/` and `web/cinema/`; their presence and hashes are recorded in JSON.
- 500 GLB slots across five batches are planned; they are not all generated. Roughly 150 animation clips is a planning estimate. Status, source refs, exact prompts, commands, dimensions and technical criteria are in JSON.

## Unmet, reuse and improvement

| Batch | Scope | Initial status |
|---|---|---|
| 1 | 15 survivors, 20 infected, 15 firearms | existing survivors/infected/weapons are reuse candidates; Medic/Ranger image masters blocked; remaining slots unmet |
| 2 | 50 building pieces, 35 interiors, 15 street props | unmet |
| 3 | 30 firearms, 25 melee, 35 attachments, 10 evolutions | reuse archive first; remaining slots unmet |
| 4 | 25 vehicles, 30 loot (including the two cache priorities), 25 equipment, 20 defenses | two cache props built; remaining slots unmet |
| 5 | 15 infected, 15 bosses, 15 NPCs, 15 evolutions, 30 street, 25 flora/rocks, 15 destructibles, 10 military, 10 mission props | existing apex boss reusable; remaining slots unmet |
| Supplemental raster | 8 material families, 10 HUD pieces, 14 VFX atlases, Bloodshot exfil render | exfil integrated; remaining graphics unmet |

Improvement work across reusable models: verify scale/origin, UV/material and memory budgets; add far LOD/cards where supported; validate rig compatibility and collision; preserve originals and version improvements separately.

## Priority cache assets

| Asset | Dimensions | Interaction | Master source | Final GLB |
|---|---:|---|---|---|
| `field-supply-locker` | target 1.15 × 0.62 × 1.42 m; actual bounds in JSON | two-door supply cache; closed rigid model, gameplay owns open state | `concepts/production/field-supply-locker-master.png`; exact `prop_views` and `surface_sheet` prompts in JSON | `dist/production/props/field-supply-locker.glb` |
| `medical-trauma-case` | target 0.48 × 0.34 × 0.35 m; actual bounds in JSON | medical loot/cache; closed rigid model, gameplay owns open state | `concepts/production/medical-trauma-case-master.png`; exact `prop_views` and `surface_sheet` prompts in JSON | `dist/production/props/medical-trauma-case.glb` |

## Bloodshot render

`web/cinema/exfil.png` is the silent 960×540 extraction still. Source: `tools/exfil/deadzone_extraction.blood`; rebuild/render commands and SHA-256 are in JSON. See [`docs/exfil.md`](../exfil.md).

## Roadmap mapping

All IDs 001–120 are in JSON under `roadmap`, including checked/unmet state and their asset slots. `entries` has unique IDs, exact image prompts, references, dimensions/layout, source and GLB paths, true tool commands, materials, UV, rig, LOD, collision, optimization and validation requirements.

## Build status

Manifest created and verified for 120 roadmap IDs, unique asset names, and 500 planned GLB slots. The two Batch 4 cache props are generated, measured, built, and present in `web/props/`; staged and runtime paths and hashes are recorded in JSON. The Bloodshot extraction still is integrated at `web/cinema/exfil.png` from `tools/exfil/deadzone_extraction.blood`. Medic and Ranger masters remain blocked because built-in imagegen returned HTTP 429 usage_limit_reached; no retry or alternate generator was used.
