// Purgis Lite の累計ブロック数（js/block-stats.js）で数えるルールの表を作る。
// 使い方: bun tools/mv3-countable-rules.mjs <ビルドした拡張機能のフォルダー>
// ブラウザーが返すのは当たったルールの ID だけで、許可・URL の掃除・ヘッダーの変更も混じる。
// 通信を止めるルール（block と、同梱ファイルへの差し替え）の ID を [開始, 終了, …] で書き出す。
// ルールの ID が確定したあと（salvage-ruleids.mjs のあと）に実行する。

import fs from 'node:fs';
import path from 'node:path';

const [ packageDir ] = process.argv.slice(2);
if ( packageDir === undefined ) {
    console.error('usage: bun tools/mv3-countable-rules.mjs <packageDir>');
    process.exit(1);
}

const isCountable = ({ action }) =>
    action.type === 'block' ||
    action.type === 'redirect' && action.redirect?.extensionPath !== undefined;

const mainDir = path.join(packageDir, 'rulesets/main');
const table = {};
for ( const name of fs.readdirSync(mainDir).sort() ) {
    const rules = JSON.parse(fs.readFileSync(path.join(mainDir, name), 'utf8'));
    const ranges = [];
    let inRange = false;
    for ( const rule of rules.sort((a, b) => a.id - b.id) ) {
        if ( isCountable(rule) === false ) { inRange = false; continue; }
        if ( inRange ) {
            ranges[ranges.length-1] = rule.id;
        } else {
            ranges.push(rule.id, rule.id);
            inRange = true;
        }
    }
    if ( ranges.length === 0 ) { continue; }
    table[path.basename(name, '.json')] = ranges;
}
if ( Object.keys(table).length === 0 ) {
    throw new Error(`no countable rule in ${mainDir}`);
}
fs.writeFileSync(path.join(packageDir, 'rulesets/countable-rules.json'), JSON.stringify(table));
