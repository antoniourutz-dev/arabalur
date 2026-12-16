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
