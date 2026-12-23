// Purgis: ビルド済み拡張機能の中で、相対パスの import と HTML の
// <script src> / <link href> が実在するファイルを指しているかを調べる。
// src/js/shared などのコピー漏れはビルドが成功しても実行時まで分からないため、CI で確かめる。
//
// 使い方: bun tools/check-build-imports.mjs dist/build/Purgis.chromium dist/build/PurgisLite.chromium ...

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const reImport = /(?:^|[\s;])(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|(?:^|[\s;(])import\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/gm;
const reHtmlRef = /<(?:script|link)\b[^>]*?\s(?:src|href)="([^"#?:]+)"/g;

const walk = function*(dir) {
    for ( const entry of fs.readdirSync(dir, { withFileTypes: true }) ) {
        const full = path.join(dir, entry.name);
        if ( entry.isDirectory() ) {
            if ( entry.name === 'lib' || entry.name === 'rulesets' ) { continue; }
            yield* walk(full);
        } else {
            yield full;
        }
    }
};

let missing = 0;
let checked = 0;
const roots = process.argv.slice(2);
if ( roots.length === 0 ) {
    console.error('対象のビルドフォルダーを指定してください');
    process.exit(2);
}
for ( const root of roots ) {
    if ( fs.existsSync(root) === false ) {
        console.error(`ビルドフォルダーがありません: ${root}`);
        process.exit(2);
    }
    for ( const file of walk(root) ) {
        const text = fs.readFileSync(file, 'utf8');
        const refs = [];
        // 断片（src/partials）の埋め込み漏れ
        if ( /\.(?:js|html)$/.test(file) && /^\s*(?:\/\/|<!--) @include \S+\.(?:js|html)\b/m.test(text) ) {
            missing += 1;
            console.error(`埋め込まれていない断片: ${path.relative('.', file)}`);
        }
        if ( file.endsWith('.js') ) {
            for ( const m of text.matchAll(reImport) ) {
                refs.push(path.resolve(path.dirname(file), m[1] || m[2]));
            }
        } else if ( file.endsWith('.html') ) {
            for ( const m of text.matchAll(reHtmlRef) ) {
                const ref = m[1];
                refs.push(ref.startsWith('/')
                    ? path.join(root, ref)
                    : path.resolve(path.dirname(file), ref));
            }
        }
        for ( const ref of refs ) {
            checked += 1;
            if ( fs.existsSync(ref) ) { continue; }
            missing += 1;
            console.error(`見つからない参照: ${path.relative('.', file)} -> ${path.relative('.', ref)}`);
        }
    }
}
console.log(`参照 ${checked} 件を確認し、見つからないもの ${missing} 件`);
process.exit(missing === 0 ? 0 : 1);
