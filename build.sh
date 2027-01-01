#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

export PATH="$HOME/.blood/bin:$PATH"

# Pin a compatible bitcode writer and linker even if a shell selects Clang 19.
if [[ -x /usr/bin/clang-18 && -x /usr/bin/wasm-ld-18 ]]; then
  export BLOOD_CC=/usr/bin/clang-18
  export BLOOD_WASM_LD=/usr/bin/wasm-ld-18
fi
echo "Checking & testing DEADZONE • Extraction..."
python3 tools/city-codec.py --check
blood check --all-errors
blood test --engine native

echo "Building zero-import wasm32-unknown-unknown binary..."
mkdir -p web
blood build deadzone.dz_new -o web/game.wasm --emit cdylib --target wasm32-unknown-unknown --opt z --lto full

python3 tools/package-web.py
ls -lh web/game.wasm dist/DEADZONE-web.zip
echo "Done! Serve ./web/ with any static HTTP server."
