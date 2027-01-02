#!/usr/bin/env python3
"""Package exactly one offline version. Run again whenever a web file changes."""
import base64
import hashlib
import json
from pathlib import Path
from urllib.parse import quote
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
OUT = ROOT / "dist"
OUT.mkdir(exist_ok=True)
files = {}
roots = {"index.html", "play.html", "manifest.webmanifest", "game.wasm",
         "icon-192.png", "icon-512.png", "offline.js", "assets/keyart.jpg",
         "assets/asphalt.png", "vendor/three.module.min.js", "cinema/intro.mp4"}
roots.update(("vendor/loaders/GLTFLoader.js","vendor/utils/BufferGeometryUtils.js","vendor/utils/SkeletonUtils.js"))
obsolete = {"assets/" + name + ".png" for name in
            ("ammo", "brute", "crate", "medkit", "nuke", "pillar", "runner", "spitter", "survivor", "walker")}
obsolete.update(("effects/hit.efkefc", "effects/light.efkefc", "icon-source.svg"))
for path in sorted(WEB.rglob("*")):
    rel = path.relative_to(WEB)
    if not path.is_file() or path.is_symlink() or any(p.startswith(".") for p in rel.parts):
        continue
    name = rel.as_posix()
    if name == "sw.js":
        continue
    if name in obsolete or (rel.parts[0] in {"models", "vendor"} and name not in roots):
        continue
    files[name] = path.read_bytes()
missing = roots.difference(files)
if missing:
    raise SystemExit("Missing offline assets " + ", ".join(sorted(missing)))
if files["game.wasm"][:4] != b"\0asm":
    raise SystemExit("Invalid game.wasm")
worker = (ROOT / "tools" / "package-worker.js").read_text()
entries = [[quote(k, safe="/-._~"), "sha256-" + base64.b64encode(hashlib.sha256(v).digest()).decode()]
           for k, v in files.items() if k != "cinema/intro.mp4"]
worker = worker.replace("__DEADZONE_FILES__", json.dumps(entries, separators=(",", ":")))
version = hashlib.sha256(worker.encode()).hexdigest()[:20]
files["sw.js"] = worker.replace("__DEADZONE_VERSION__", version).encode()
target = WEB / "sw.js"
if not target.exists() or target.read_bytes() != files["sw.js"]:
    temporary = target.with_name(".sw.js.tmp")
    temporary.write_bytes(files["sw.js"])
    temporary.replace(target)
archive = OUT / "DEADZONE-web.zip"
temporary = archive.with_suffix(".zip.tmp")
with ZipFile(temporary, "w") as z:
    for name, data in files.items():
        entry = ZipInfo(name)
        entry.external_attr = 0o100644 << 16
        z.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=7)
temporary.replace(archive)
print(f"Offline build {version} • {len(files)} files • {archive.name} ({archive.stat().st_size:,} bytes)")
