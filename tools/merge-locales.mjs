// Purgis: 上流の Crowdin の messages.json を Purgis の _locales へ合流する。
// 丸ごと上書きすると Purgis 独自の翻訳と版名が消えるため、Purgis のファイルに無いキーだけを足し、
// 既存のキーは変えない。tools/import-crowdin.sh が使う。
//
// 使い方: bun tools/merge-locales.mjs <上流の messages.json> <Purgis の _locales/<lang>/messages.json>
//
// 同じ _locales の en で文言に「Purgis」を含むキーは、上流の訳が上流の名前になるので足さない
// （無いキーは英語の表示になる）。en に無いキー（Purgis が使わない文言）も足さない。

import fs from 'node:fs/promises';
import path from 'node:path';

const readJSON = async file => JSON.parse(await fs.readFile(file, 'utf8'));

// ファイルが無いのは新しい言語。壊れた JSON などは止める
const readOptionalJSON = file => readJSON(file).catch(e => {
    if ( e.code === 'ENOENT' ) { return {}; }
    throw e;
});

const [ upstreamPath, destPath ] = process.argv.slice(2);
if ( upstreamPath === undefined || destPath === undefined ) {
    console.error('Usage: bun tools/merge-locales.mjs <upstream.json> <purgis.json>');
    process.exit(1);
}

const upstream = await readJSON(upstreamPath);
const dest = await readOptionalJSON(destPath);
const en = await readOptionalJSON(
    path.join(path.dirname(destPath), '..', 'en', 'messages.json')
);

const added = Object.entries(upstream).filter(([ key ]) =>
    key !== 'dummy' &&
    Object.hasOwn(dest, key) === false &&
    Object.hasOwn(en, key) &&
    en[key].message.includes('Purgis') !== true
);

if ( added.length !== 0 ) {
    // "dummy" は末尾に保つ
    const { dummy = upstream.dummy, ...out } = dest;
    Object.assign(out, Object.fromEntries(added));
    if ( dummy !== undefined ) { out.dummy = dummy; }
    await fs.mkdir(path.dirname(destPath), { recursive: true });
    await fs.writeFile(destPath, `${JSON.stringify(out, null, 2)}\n`);
}
