// Purgis: MV3 版（Purgis Lite）の _locales を2つの文言から組み立てる。両版で使う文言を1か所に書くため。
//
// - src/_locales/<lang>/messages.json: platform/mv3/shared-locale-keys.json に挙げたキーの正本。
// - platform/mv3/extension/_locales/<lang>/messages.json: MV3 版だけが使う文言と、
//   同じキー名でも MV3 版で言い回しが違う文言（extName の「Purgis Lite」など）。
//
// 上流で両版のキー名が違うだけの同じ文言は、[ MV3 版のキー, src/_locales のキー ] の組で挙げる。
// 画面側のキー名を変えずに済むので、上流の変更を取り込みやすい。
//
// 使い方:
//   bun tools/mv3-locales.mjs build <出力先の _locales フォルダー>
//   bun tools/mv3-locales.mjs prune
//
// prune は MV3 側から共有キーを取り除く。tools/import-crowdin.sh は上流にあって無いキーを足すので、
// MV3 側に無い共有キーも足される。その後に使う。

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHARED_DIR = path.join(ROOT, 'src', '_locales');
const MV3_DIR = path.join(ROOT, 'platform', 'mv3', 'extension', '_locales');
const KEYS_FILE = path.join(ROOT, 'platform', 'mv3', 'shared-locale-keys.json');

const readJSON = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const writeJSON = (file, data) =>
    fs.writeFile(file, `${JSON.stringify(data, null, 2)}\n`);

const listLanguages = async dir => {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries.filter(a => a.isDirectory()).map(a => a.name).sort();
};

const loadSharedKeys = async ( ) => {
    const keys = await readJSON(KEYS_FILE);
    if ( Array.isArray(keys) === false || keys.length === 0 ) {
        throw new Error(`${KEYS_FILE}: expected a non-empty array of keys`);
    }
    return keys.map(a => Array.isArray(a)
        ? { key: a[0], source: a[1] }
        : { key: a, source: a }
    );
};

const build = async outDir => {
    if ( typeof outDir !== 'string' || outDir === '' ) {
        throw new Error('build: missing output directory');
    }
    const sharedKeys = await loadSharedKeys();
    const sharedEn = await readJSON(path.join(SHARED_DIR, 'en', 'messages.json'));
    const missing = sharedKeys.map(a => a.source).filter(k => sharedEn[k] === undefined);
    if ( missing.length !== 0 ) {
        throw new Error(`src/_locales/en lacks shared keys: ${missing.join(', ')}`);
    }
    const languages = await listLanguages(MV3_DIR);
    for ( const lang of languages ) {
        const mv3 = await readJSON(path.join(MV3_DIR, lang, 'messages.json'));
        const clashes = sharedKeys.map(a => a.key).filter(k => mv3[k] !== undefined);
        if ( clashes.length !== 0 ) {
            throw new Error(
                `platform/mv3/extension/_locales/${lang} redefines shared keys` +
                ` (run "bun tools/mv3-locales.mjs prune"): ${clashes.join(', ')}`
            );
        }
        const sharedFile = path.join(SHARED_DIR, lang, 'messages.json');
        // 正本に無い言語は英語に任せる。壊れた JSON などはビルドを止める
        const shared = await readJSON(sharedFile).catch(e => {
            if ( e.code === 'ENOENT' ) { return {}; }
            throw e;
        });
        const out = {};
        for ( const { key, source } of sharedKeys ) {
            if ( shared[source] === undefined ) { continue; }
            out[key] = shared[source];
        }
        Object.assign(out, mv3);
        await fs.mkdir(path.join(outDir, lang), { recursive: true });
        await writeJSON(path.join(outDir, lang, 'messages.json'), out);
    }
    console.log(`MV3 _locales: ${languages.length} languages, ${sharedKeys.length} shared keys`);
};

const prune = async ( ) => {
    const sharedKeys = new Set((await loadSharedKeys()).map(a => a.key));
    let removed = 0;
    for ( const lang of await listLanguages(MV3_DIR) ) {
        const file = path.join(MV3_DIR, lang, 'messages.json');
        const mv3 = await readJSON(file);
        const out = {};
        for ( const [ key, value ] of Object.entries(mv3) ) {
            if ( sharedKeys.has(key) ) { removed += 1; continue; }
            out[key] = value;
        }
        if ( Object.keys(out).length === Object.keys(mv3).length ) { continue; }
        await writeJSON(file, out);
    }
    console.log(`MV3 _locales: removed ${removed} shared entries`);
};

const [ command, arg ] = process.argv.slice(2);
if ( command === 'build' ) {
    await build(arg);
} else if ( command === 'prune' ) {
    await prune();
} else {
    console.error('Usage: bun tools/mv3-locales.mjs build <dir> | prune');
    process.exit(1);
}
