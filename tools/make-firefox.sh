#!/usr/bin/env bash
#
# This script assumes a linux environment

set -e

echo "*** Purgis.firefox: Creating web store package"

BLDIR=dist/build
DES="$BLDIR"/Purgis.firefox
mkdir -p $DES
rm -rf $DES/*

echo "*** Purgis.firefox: Copying common files"
bash ./tools/copy-common-files.sh $DES

# Firefox-specific
echo "*** Purgis.firefox: Copying firefox-specific files"
cp platform/firefox/*.json $DES/
cp platform/firefox/*.js   $DES/js/

# Firefox store-specific
cp -R $DES/_locales/nb     $DES/_locales/no

# Firefox/webext-specific
rm $DES/img/icon_128.png

echo "*** Purgis.firefox: Generating meta..."
python3 tools/make-firefox-meta.py $DES/

if [ "$1" = all ]; then
    echo "*** Purgis.firefox: Creating package..."
    pushd $DES > /dev/null
    zip ../$(basename $DES).xpi -qr *
    popd > /dev/null
elif [ -n "$1" ]; then
    echo "*** Purgis.firefox: Creating versioned package..."
    pushd $DES > /dev/null
    zip ../$(basename $DES).xpi -qr *
    popd > /dev/null
    mv "$BLDIR"/Purgis.firefox.xpi "$BLDIR"/Purgis_"$1".firefox.xpi
fi

echo "*** Purgis.firefox: Package done."
