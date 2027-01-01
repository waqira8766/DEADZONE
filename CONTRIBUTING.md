# Working on DEADZONE

Use the existing `main` branch directly. Start with `git pull --ff-only origin main` in a clean workspace. Keep each commit focused on a playable change and use `git push origin main`.

Pick a numbered item from [the roadmap](List.md). Keep its ID stable and record the build, scenario and outcome when marking it complete. Document any remaining phone checks.

- Keep game rules in Blood and share them across all four cameras. Coordinate frame format changes with the browser decoder.
- Use the [arena](docs/performance.md) to compare changes with the same seed and inputs. Check ordinary campaign progression separately.
- Rebuild the offline archive after changing the web client. Include the resulting service worker and any updated simulation binary in the same commit.
- Keep generated packages, personal settings and signing material outside Git. Preserve asset credits and record where new assets came from.

For a control change, include the affected camera, screen dimensions, input device and expected behavior in the commit or issue. See [the build guide](README.md) for browser and packaging commands.
