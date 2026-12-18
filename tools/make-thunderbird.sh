#!/usr/bin/env bash
#
# This script assumes a linux environment

set -e

echo "*** Purgis.thunderbird: Creating web store package"

BLDIR=dist/build
DES="$BLDIR"/Purgis.thunderbird
rm -rf $DES
mkdir -p $DES

echo "*** Purgis.thunderbird: copying common files"
bash ./tools/copy-common-files.sh $DES

echo "*** Purgis.firefox: Copying firefox-specific files"
cp platform/firefox/*.js $DES/js/

echo "*** Purgis.firefox: Copying thunderbird-specific files"
cp platform/thunderbird/manifest.json $DES/

# Firefox store-specific
cp -R $DES/_locales/nb             $DES/_locales/no

# Firefox/webext-specific
rm $DES/img/icon_128.png

echo "*** Purgis.thunderbird: Generating meta..."
python3 tools/make-firefox-meta.py $DES/

if [ "$1" = all ]; then
    echo "*** Purgis.thunderbird: Creating package..."
    pushd $DES > /dev/null
    zip ../$(basename $DES).xpi -qr *
    popd > /dev/null
elif [ -n "$1" ]; then
    echo "*** Purgis.thunderbird: Creating versioned package..."
    pushd $DES > /dev/null
    zip ../$(basename $DES).xpi -qr *
    popd > /dev/null
    mv "$BLDIR"/Purgis.thunderbird.xpi "$BLDIR"/Purgis_"$1".thunderbird.xpi
fi

echo "*** Purgis.thunderbird: Package done."
