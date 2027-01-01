# Bloodshot CPU render

Generated `tools/cinema/deadzone_survivor.png` with the installed Linux Bloodshot film binary:

```sh
BLOODSHOT_TRACE=cpu ../blood-ecosystem/bloodshot/target/deadzone_studio \
  --still tools/cinema/deadzone_survivor.png --at f0 --size 256x256 --scale 1 \
  --set asset=3 --set mask=0 --json
```

Platform: Linux x86_64, headless CPU path. The 256×256 PNG rendered successfully in about two seconds. The film's CPU verifier also returned `clean: true` across 6 frames (`--lint --json`). This is a still render of the existing DEADZONE survivor asset, not a new animation. The studio film warns that one opaque emitter has no emissive map; its render remains usable, but that material warning is unresolved. No music or sound was added.

The Bloodshot engine repository declares MIT in `blood-ecosystem/bloodshot/LICENSE`. The rendered image comes from its `deadzone_studio` film source, so retain that attribution and verify any separate DEADZONE game asset rights before redistributing outside this project.
