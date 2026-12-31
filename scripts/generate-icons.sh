#!/usr/bin/env bash
set -euo pipefail

# Regenerate all PWA & favicon assets from the official black-background
# ASAWER WAX STOCK logo without distorting proportions or altering colors.
# Usage:
#   bash scripts/generate-icons.sh

SRC="public/logo.png"
if [[ ! -f "$SRC" ]]; then
  echo "Error: $SRC not found."
  exit 1
fi

# Favicon PNG (64x64) and multi-resolution favicon.ico (64, 48, 32, 16)
convert "$SRC" -filter Lanczos -resize 64x64 -background '#000000' -gravity center -extent 64x64 -alpha off public/favicon.png
convert "$SRC" -filter Lanczos -background '#000000' -alpha off -define icon:auto-resize=64,48,32,16 public/favicon.ico

# iOS Apple Touch Icon (180x180 opaque black background)
convert "$SRC" -filter Lanczos -resize 172x172 -background '#000000' -gravity center -extent 180x180 -alpha off public/apple-touch-icon.png

# Standard PWA icons (192x192 and 512x512)
convert "$SRC" -filter Lanczos -resize 192x192 -background '#000000' -gravity center -extent 192x192 -alpha off public/icon-192.png
convert "$SRC" -filter Lanczos -resize 512x512 -background '#000000' -gravity center -extent 512x512 -alpha off public/icon-512.png

# Maskable PWA icon (512x512 full-bleed #000000 with safe-zone margin)
convert "$SRC" -filter Lanczos -resize 392x392 -background '#000000' -gravity center -extent 512x512 -alpha off public/icon-maskable-512.png

echo "Generated all icon assets cleanly from $SRC."
