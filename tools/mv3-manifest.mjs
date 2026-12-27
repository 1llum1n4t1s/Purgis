// MV3 版のビルド後に manifest.json を書き換え、確定した版を標準出力に出す。
// 使い方: bun tools/mv3-manifest.mjs <manifest.json> <platform> [tagname]
// - tagname なし（手元のビルド）: DNR のデバッグ用権限を足し、Firefox では開発用の ID にする。
//   Chromium 版は累計ブロック数に使うので、配信用のビルドにもこの権限がある。
//   開発者モードが使えるかどうかは js/build-flags.js で決まる（tools/make-mv3.sh が書く）。
// - tagname あり（配信用のビルド）: 版を tagname にそろえる。

import fs from 'node:fs';

const [ manifestPath, platform, tagname = '' ] = process.argv.slice(2);
if ( manifestPath === undefined || platform === undefined ) {
    console.error('usage: bun tools/mv3-manifest.mjs <manifest.json> <platform> [tagname]');
    process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

if ( tagname === '' ) {
    manifest.permissions = manifest.permissions ?? [];
    if ( manifest.permissions.includes('declarativeNetRequestFeedback') === false ) {
        manifest.permissions.push('declarativeNetRequestFeedback');
    }
    if ( platform === 'firefox' ) {
        manifest.browser_specific_settings ??= {};
        manifest.browser_specific_settings.gecko ??= {};
        manifest.browser_specific_settings.gecko.id = 'purgis-lite.dev@1llum1n4t1s.github.io';
    }
} else {
    manifest.version = tagname;
}

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(manifest.version);
