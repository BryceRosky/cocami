#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
output="${1:-build/cocami.app}"
if [[ "$(uname -s)" != Darwin ]] || ! xcrun --find swiftc >/dev/null 2>&1; then
  echo "Build on macOS with Xcode Command Line Tools (xcode-select --install)." >&2
  exit 1
fi
if ! node --no-warnings -e 'if(Number(process.versions.node.split(".")[0])<24)process.exit(1);require("node:sqlite")' 2>/dev/null; then
  echo "Install Node.js 24+ with node:sqlite and put node on PATH." >&2
  exit 1
fi
mkdir -p "$(dirname "$output")"
tmp=$(mktemp -d)
bundle="$tmp/cocami.app"
mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources"
# Some CLT upgrades leave two SwiftBridging module maps. Mask the older one only for this build.
trap 'rm -rf "$tmp"' EXIT
inc="$(xcode-select -p)/usr/include/swift"
flags=()
if [[ -f "$inc/bridging.modulemap" && -f "$inc/module.modulemap" ]] && grep -q 'module SwiftBridging' "$inc/module.modulemap"; then
  touch "$tmp/empty"
  printf '{"version":0,"roots":[{"type":"file","name":"%s/module.modulemap","external-contents":"%s/empty"}]}' "$inc" "$tmp"  > "$tmp/shim.yaml"
  flags=(-vfsoverlay "$tmp/shim.yaml" -Xcc -ivfsoverlay -Xcc "$tmp/shim.yaml")
fi
swiftc "${flags[@]}" -O cocami.swift -o "$bundle/Contents/MacOS/cocami"
"$bundle/Contents/MacOS/cocami" --icon "$PWD/cocami.png" "$bundle/Contents/Resources/cocami.icns"
cp engine.mjs index.html markdown-it.min.js cocami.png "$bundle/Contents/Resources/"
cat > "$bundle/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleDisplayName</key><string>CoCaMi</string>
<key>CFBundleName</key><string>CoCaMi</string>
<key>CFBundleIdentifier</key><string>local.cocami.desktop</string>
<key>CFBundleExecutable</key><string>cocami</string>
<key>CFBundleIconFile</key><string>cocami</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>2</string>
<key>CFBundleShortVersionString</key><string>1.1</string>
<key>LSMinimumSystemVersion</key><string>15.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force --sign - "$bundle"
codesign --verify --deep --strict "$bundle"
ditto --norsrc "$bundle" "$output"
codesign --verify "$output"
