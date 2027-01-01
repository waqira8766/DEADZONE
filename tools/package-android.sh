#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/godot-env/android}}"
BT="$SDK/build-tools/36.1.0"
JAR="$SDK/platforms/android-36/android.jar"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
export PATH="$JAVA_HOME/bin:$PATH"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
PRIVATE="${XDG_DATA_HOME:-$HOME/.local/share}/deadzone/android"
KEY="$PRIVATE/development.p12"
mkdir -p "$TMP/res/drawable-nodpi" "$TMP/classes"
python3 tools/package-web.py
cp web/icon-192.png "$TMP/res/drawable-nodpi/launcher.png"
"$BT/aapt2" compile --dir "$TMP/res" -o "$TMP/resources.zip"
"$BT/aapt2" link -I "$JAR" --manifest android/AndroidManifest.xml -o "$TMP/app.apk" "$TMP/resources.zip"
javac --release 8 -classpath "$JAR" -d "$TMP/classes" android/src/dev/deadzone/game/*.java
"$BT/d8" --min-api 26 --lib "$JAR" --output "$TMP" "$TMP"/classes/dev/deadzone/game/*.class
python3 - "$TMP" <<'PY'
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
from sys import argv
from pathlib import Path
tmp = Path(argv[1])
with ZipFile(tmp / "app.apk", "a", compression=ZIP_DEFLATED) as apk, ZipFile("dist/DEADZONE-web.zip") as web:
    apk.write(tmp / "classes.dex", "classes.dex")
    for name in web.namelist():
        # Let AssetManager stream the large models and images directly from the APK.
        # This avoids inflating a second full copy during parallel WebView requests.
        raw = name.lower().endswith((".glb", ".jpg", ".png", ".webp", ".woff2", ".mp3", ".ogg"))
        apk.writestr("assets/game/" + name, web.read(name), compress_type=ZIP_STORED if raw else ZIP_DEFLATED)
PY
"$BT/zipalign" -f 4 "$TMP/app.apk" "$TMP/aligned.apk"
if [[ ! -e "$KEY" ]]; then
  ( umask 077
    mkdir -p "$PRIVATE"
    if [[ ! -s "$PRIVATE/pass" ]]; then openssl rand -hex 24 > "$PRIVATE/pass"; fi
    keytool -genkeypair -alias deadzone -keystore "$KEY" -storetype PKCS12 -storepass:file "$PRIVATE/pass" -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=DEADZONE Development' -noprompt
  )
fi
"$BT/apksigner" sign --ks "$KEY" --ks-key-alias deadzone --ks-pass "file:$PRIVATE/pass" --v4-signing-enabled false --out "$TMP/DEADZONE.apk" "$TMP/aligned.apk"
"$BT/apksigner" verify --verbose "$TMP/DEADZONE.apk"
"$BT/zipalign" -c 4 "$TMP/DEADZONE.apk"
mv -f "$TMP/DEADZONE.apk" dist/DEADZONE.apk
ls -lh dist/DEADZONE.apk dist/DEADZONE-web.zip
