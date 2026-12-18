#!/usr/bin/env bash
#
# This script assumes a linux environment

set -e

DES="dist/build/Purgis.dig"

./tools/make-nodejs.sh $DES
./tools/make-assets.sh $DES

cp -R platform/dig/*   $DES/

cd $DES
bun --bun run build

echo "*** Purgis.dig: Package done."
