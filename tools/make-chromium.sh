#!/usr/bin/env bash
#
# This script assumes a linux environment

set -e

echo "*** Purgis.chromium: Creating web store package"

DES=dist/build/Purgis.chromium
rm -rf $DES
mkdir -p $DES

echo "*** Purgis.chromium: Copying common files"
bash ./tools/copy-common-files.sh $DES

# Chromium-specific
echo "*** Purgis.chromium: Copying chromium-specific files"
cp platform/chromium/*.js   $DES/js/
cp platform/chromium/*.html $DES/
cp platform/chromium/*.json $DES/

# Chrome store-specific
cp -R $DES/_locales/nb $DES/_locales/no

echo "*** Purgis.chromium: Generating meta..."
python3 tools/make-chromium-meta.py $DES/

if [ "$1" = all ]; then
    echo "*** Purgis.chromium: Creating plain package..."
    pushd $(dirname $DES/) > /dev/null
    zip Purgis.chromium.zip -qr $(basename $DES/)/*
    popd > /dev/null
elif [ -n "$1" ]; then
    echo "*** Purgis.chromium: Creating versioned package..."
    pushd $(dirname $DES/) > /dev/null
    zip Purgis_"$1".chromium.zip -qr $(basename $DES/)/*
    popd > /dev/null
fi

echo "*** Purgis.chromium: Package done."
