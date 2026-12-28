#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT HUP INT TERM
cat data/arabalur-data.[0-9][0-9][0-9] > "$tmp"
echo "cdb2e693f89f989d9c94b9ef7bdce7e6e5af920239272d5c6cea8a350740d292  $tmp" | sha256sum -c -
mkdir -p dist
tar -xzf "$tmp" -C dist --no-same-owner --no-same-permissions

# Serve the original CNMC query responses alongside their monthly digests.
mkdir -p dist/observatorio/archive
cp -R data/cnmc/. dist/observatorio/archive/

# Municipal CP and BU indices, local plant models and transport.
cat data/industrial/geo.[0-9][0-9][0-9] > "$tmp"
echo "7334274f497f0a4a7aff1fa366bd0cd03bfc66258b2c481448d606ceb4f8178f  $tmp" | sha256sum -c -
mkdir -p dist/portal/industrial
tar -xzf "$tmp" -C dist/portal/industrial --no-same-owner --no-same-permissions
