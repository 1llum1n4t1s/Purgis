// Purgis: ビルド出力の manifest.json に dist/version の版を書き込み、配布先ごとの調整をする。
// 旧 tools/make-{chromium,firefox,opera}-meta.py を Bun へ移したもの。出力の書式（キーの並び・
// 非 ASCII のエスケープ・字下げ）は旧スクリプトの json.dump(indent=2, sort_keys=True) と同じにしている。
//
// 使い方: bun tools/make-meta.mjs <chromium|firefox|opera> <ビルド出力フォルダー>

import fs from 'node:fs/promises';
import path from 'node:path';

const PROJ_DIR = path.resolve(import.meta.dir, '..');

const [ target, buildArg ] = process.argv.slice(2);
if ( [ 'chromium', 'firefox', 'opera' ].includes(target) === false ) {
    throw new Error(`Unknown target: ${target}`);
}
if ( typeof buildArg !== 'string' || buildArg === '' ) {
    throw new Error('Build dir missing.');
}

// Python の json.dump(indent=2, sort_keys=True) と同じ書式で書き出す。
// JS のオブジェクトは数字のキー（"128" など）を先に並べてしまうため、自前で並べる。
// Python の既定どおり ASCII 以外は \uXXXX にする。
const escapeString = str => JSON.stringify(str).replace(
    /[\u0080-\uffff]/g,
    c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`
);

const toPythonJSON = (value, indent = '') => {
    if ( value === null || typeof value !== 'object' ) {
        return typeof value === 'string' ? escapeString(value) : JSON.stringify(value);
    }
    const inner = `${indent}  `;
    if ( Array.isArray(value) ) {
        if ( value.length === 0 ) { return '[]'; }
        const items = value.map(v => `${inner}${toPythonJSON(v, inner)}`);
        return `[\n${items.join(',\n')}\n${indent}]`;
    }
    const keys = Object.keys(value).sort();
    if ( keys.length === 0 ) { return '{}'; }
    const items = keys.map(k =>
        `${inner}${escapeString(k)}: ${toPythonJSON(value[k], inner)}`
    );
    return `{\n${items.join(',\n')}\n${indent}}`;
};

const version = (await fs.readFile(path.join(PROJ_DIR, 'dist', 'version'), 'utf8')).trim();
const manifestFile = path.join(path.resolve(buildArg), 'manifest.json');
const manifest = JSON.parse(await fs.readFile(manifestFile, 'utf8'));

manifest.version = version;

if ( target === 'chromium' ) {
    // 4つ目の番号を持つ版は開発版。名前で区別する
    if ( /^\d+\.\d+\.\d+\.\d+$/.test(version) ) {
        manifest.name += ' development build';
        manifest.short_name += ' dev build';
        manifest.browser_action.default_title += ' dev build';
    }
} else if ( target === 'firefox' ) {
    // https://bugzilla.mozilla.org/show_bug.cgi?id=1459007
    // sidebar_action があると Firefox は新規インストール時にサイドバーを開く。
    // 安定版（4つ目の番号が無い版）では外す。
    if ( manifest.sidebar_action !== undefined ) {
        if ( /^(\d+\.\d+\.\d+)(\.\d+)$/.test(version) === false ) {
            delete manifest.sidebar_action;
        }
    }
}

await fs.writeFile(manifestFile, `${toPythonJSON(manifest)}\n`);
