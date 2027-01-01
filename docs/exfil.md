# DEADZONE extraction visual

`web/cinema/exfil.png` is a bespoke silent Bloodshot render authored in `tools/exfil/deadzone_extraction.blood`. It stages a weathered wet landing pad, painted H, amber/red perimeter beacons, a lit mast, and a battered flight recorder in cool low fog.

Rendered on Linux with Bloodshot's CPU tracer at 960×540:

```sh
BLOODSHOT_TRACE=cpu ../blood-ecosystem/bloodshot/target/exfil_scene \
  --still web/cinema/exfil.png --at f0 --size 960x540 --scale 1 --json
```

To rebuild from this source, copy it temporarily to `../blood-ecosystem/bloodshot/src/examples/flagship/exfil_scene.blood`, then run:

```sh
BLOOD_CC=/usr/bin/clang-19 BLOOD_CACHE_DIR=/tmp/luna-exfil-cache \
  ../blood-ecosystem/bloodshot/scripts/bloodshot build exfil_scene
```

The temporary source and binary were removed from the Bloodshot checkout after rendering. No audio or placeholder content is used.
