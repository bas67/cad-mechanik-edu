#!/usr/bin/env bash
# CAD Mechanik EDU – wydanie Linux (AppImage + .deb) i opcjonalny manifest aktualizacji.
# Użycie:
#   tools/wydanie-linux.sh                                   # tylko budowa
#   tools/wydanie-linux.sh ~/CAD-Release-Keys zmiany.txt [stable|beta]   # budowa + podpisany manifest
set -euo pipefail
cd "$(dirname "$0")/.."
V=$(node -p "require('./package.json').version")
KEYS=${1:-}; NOTES=${2:-}; CHANNEL=${3:-stable}
if [ -n "$KEYS" ] && [ -f "$KEYS/public.pem" ]; then cp "$KEYS/public.pem" desktop/update-public.pem; fi
[ -f desktop/update-public.pem ] || echo "UWAGA: brak desktop/update-public.pem – Centrum aktualizacji będzie wyłączone."
[ -d node_modules ] || npm install
npm test
rm -rf dist/linux-unpacked
npx electron-builder --linux AppImage deb --x64
OUT=dist/wydanie; mkdir -p "$OUT"
cp "dist/CAD-Mechanik-EDU-$V-linux-x86_64.AppImage" "dist/CAD-Mechanik-EDU-$V-linux-amd64.deb" "$OUT/"
if [ -n "$KEYS" ]; then
  [ -n "$NOTES" ] || { echo "Podaj plik z listą zmian."; exit 2; }
  UPD="$OUT/CAD-Mechanik-EDU-$V-linux-x64.AppImage"; cp "dist/CAD-Mechanik-EDU-$V-linux-x86_64.AppImage" "$UPD"
  MAN="$OUT/release-$V-$CHANNEL-linux-x64.json"; rm -f "$MAN"
  node tools/release.cjs sign "$KEYS/private.pem" "$CHANNEL" "$V" linux-x64 "$UPD" "$NOTES" "$MAN"
fi
(cd "$OUT" && sha256sum ./*.AppImage ./*.deb > SHA256SUMS-linux.txt)
ls -lh "$OUT"
