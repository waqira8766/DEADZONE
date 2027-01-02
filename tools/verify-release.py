"""Check the web archive, offline cache, workspace and packaged Android payload."""
import base64
import hashlib
import json
from pathlib import Path
from urllib.parse import unquote
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
PREFIX = "assets/game/"


def check(valid, message):
    if not valid:
        raise SystemExit(message)


with ZipFile(DIST / "DEADZONE.apk") as apk, ZipFile(DIST / "DEADZONE-web.zip") as web:
    for archive in [apk, web]:
        check(len(archive.namelist()) == len(set(archive.namelist())), f"Duplicate in {archive.filename}")
        bad = archive.testzip()
        check(not bad, f"Bad CRC for {bad}")
    names = set(web.namelist())
    check({f[len(PREFIX):] for f in apk.namelist() if f.startswith(PREFIX)} == names,
          "Web and Android file sets differ")
    check({"classes.dex", "AndroidManifest.xml"} <= set(apk.namelist()), "Android shell missing")
    check({"game.wasm", "index.html", "cinema/exfil.png", "props/medical-trauma-case.glb",
           "props/field-supply-locker.glb", "sw.js"} <= names, "Required files missing")
    worker = web.read("sw.js").decode()
    entries = json.loads(worker.split("const FILES = ", 1)[1].split(";\n", 1)[0])
    integrity = {unquote(url): digest for url, digest in entries}
    check("cinema/intro.mp4" in names, "Missing opening cinematic")
    check(names - {"sw.js", "cinema/intro.mp4"} == set(integrity) and len(entries) == len(integrity),
          "Offline and web file sets differ")
    for name in sorted(names):
        content = web.read(name)
        check(apk.read(PREFIX + name) == content == (ROOT / "web" / name).read_bytes(),
              f"Game payload mismatch for {name}")
        if name in integrity:
            digest = base64.b64encode(hashlib.sha256(content).digest()).decode()
            check(integrity[name] == "sha256-" + digest, f"Stale worker hash for {name}")
    print(f"Verified {len(names)} game files, including {len(integrity)} offline responses")
