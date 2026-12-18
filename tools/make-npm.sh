#!/usr/bin/env bash
#
# This script assumes a linux environment

set -e

DES="dist/build/Purgis.npm"

TMPDIR="$PWD/tmp"
mkdir -p "$TMPDIR/node_modules"

rm -rf $DES

./tools/make-nodejs.sh $DES
./tools/make-assets.sh $DES

# Target-specific
cp    platform/npm/.npmignore  $DES/
cp    platform/npm/*.json      $DES/
cp    platform/npm/*.js        $DES/
cp -R platform/npm/tests       $DES/
cp    platform/npm/README.md   $DES/

cd $DES
cd tests/data
tar xzf bundle.tgz
cd -
bun --bun run build
tarballname=$(bun pm pack --quiet)
if [ "$1" ]; then
    echo "*** Purgis.npm: Creating versioned package..."
    mv $tarballname ../Purgis_$1.npm.tgz
else
    echo "*** Purgis.npm: Creating plain package..."
    mv $tarballname ../Purgis.npm.tgz
fi
ln -sf "$TMPDIR/node_modules"
if [ -z "$GITHUB_ACTIONS" ]; then
    bun install
fi
cd -

echo "*** Purgis.npm: Package done."
