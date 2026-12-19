// Purgis: ストアへ送る配布物（zip / xpi）を、アップロード・提出の前に検査する。
// 使い方:
//   bun scripts/verify-release-artifact.mjs source
//       タグ・commit・package.json の版・ソースの識別子を確かめる（ビルド前）。
//   bun scripts/verify-release-artifact.mjs <variant> <archive>
//       配布物 1 つを検査し、sha256 などを JSON 1 行で標準出力へ出す。
//   bun scripts/verify-release-artifact.mjs all <dist/build>
//       4 つの配布物を版から決まる名前で探して全部検査し、variant ごとの JSON を出す。
// variant: chromium-lite（Purgis Lite・CWS）/ edge-lite（作るだけ）/ firefox-lite（Purgis Lite・AMO）/ firefox-mv2（Purgis・AMO）
// 検査に落ちたときは ARTIFACT_GUARD_REJECTED で終了コード 1 になる。
// 依存は足さない。zip は central directory を自前で読み、重複・不正なパス・CRC 不一致を拒否する。

import { appendFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const check = (condition, message) => {
    if ( condition ) { return; }
    throw new Error(`ARTIFACT_GUARD_REJECTED: ${message}`);
};

const SEMVER = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const LITE_GECKO_ID = 'purgis-lite@1llum1n4t1s.github.io';
const MV2_GECKO_ID = 'purgis@1llum1n4t1s.github.io';

export const VARIANTS = {
    'chromium-lite': {
        file: version => `PurgisLite_${version}.chromium.zip`,
        manifestVersion: 3, name: 'Purgis Lite', shortName: 'Purgis Lite', gecko: null,
        required: [ 'js/background.js', 'dashboard.html', 'popup.html' ],
    },
    'edge-lite': {
        file: version => `PurgisLite_${version}.edge.zip`,
        manifestVersion: 3, name: 'Purgis Lite', shortName: 'Purgis Lite', gecko: null,
        required: [ 'js/background.js', 'dashboard.html', 'popup.html' ],
    },
    'firefox-lite': {
        file: version => `PurgisLite_${version}.firefox.xpi`,
        manifestVersion: 3, name: 'Purgis Lite', shortName: 'Purgis Lite', gecko: LITE_GECKO_ID,
        required: [ 'js/background.js', 'dashboard.html', 'popup.html' ],
    },
    'firefox-mv2': {
        file: version => `Purgis_${version}.firefox.xpi`,
        manifestVersion: 2, name: 'Purgis', shortName: 'Purgis', gecko: MV2_GECKO_ID,
        required: [ 'background.html', 'dashboard.html', 'popup-fenix.html', 'js/background.js' ],
    },
};

// AMO の掲載情報（variant ごと）。firefox-lite は Purgis Lite（MV3）、firefox-mv2 は Purgis（MV2）。
export const AMO_METADATA = {
    'firefox-lite': '.amo-metadata.lite.json',
    'firefox-mv2': '.amo-metadata.mv2.json',
};

const gitHead = () => execFileSync('git', [ 'rev-parse', 'HEAD' ], { cwd: root, encoding: 'utf8' }).trim();

// タグ（環境変数）・commit・package.json の版を照合する。ビルド前後どちらでも使う。
export function verifyRelease() {
    const version = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;
    check(SEMVER.test(version), `package.json の版が x.y.z ではありません: ${version}`);
    const sourceSha = gitHead();
    check(process.env.RELEASE_SOURCE_SHA === sourceSha, 'release source SHA mismatch or missing');
    check(process.env.RELEASE_REF_NAME === `v${version}`, `release tag/version mismatch: ${process.env.RELEASE_REF_NAME} / v${version}`);
    return { sourceSha, version };
}

// ビルド前の検査。タグと版に加えて、配信するソースの識別子と、作業ツリーが commit のままであることを確かめる。
export function verifySource() {
    const release = verifyRelease();
    const json = file => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
    const liteFirefox = json('platform/mv3/firefox/manifest.json');
    const mv2Firefox = json('platform/firefox/manifest.json');
    check(liteFirefox.browser_specific_settings?.gecko?.id === LITE_GECKO_ID, 'Purgis Lite の gecko id が想定と違います');
    check(mv2Firefox.browser_specific_settings?.gecko?.id === MV2_GECKO_ID, 'Purgis の gecko id が想定と違います');
    check(liteFirefox.short_name === VARIANTS['firefox-lite'].shortName && mv2Firefox.short_name === VARIANTS['firefox-mv2'].shortName, 'short_name が想定と違います');
    // AMO へ送る掲載情報。新規アドオンの作成にも使うので、必須の項目と長さを送信前に確かめる。
    for ( const [ variantName, file ] of Object.entries(AMO_METADATA) ) {
        const metadata = json(file);
        check(metadata.version?.license === 'GPL-3.0-only', `${file}: license が GPL-3.0-only ではありません`);
        check(JSON.stringify(metadata.categories?.firefox) === '["privacy-security"]', `${file}: categories が想定と違います`);
        check(metadata.default_locale === 'en-US', `${file}: default_locale が en-US ではありません`);
        for ( const key of [ 'name', 'summary', 'description', 'homepage', 'support_url', 'privacy_policy' ] ) {
            for ( const locale of [ 'en-US', 'ja' ] ) {
                check(typeof metadata[key]?.[locale] === 'string' && metadata[key][locale] !== '', `${file}: ${key}.${locale} がありません`);
            }
        }
        check(metadata.name['en-US'] === VARIANTS[variantName].name && metadata.name.ja === VARIANTS[variantName].name, `${file}: name が ${VARIANTS[variantName].name} ではありません`);
        for ( const locale of [ 'en-US', 'ja' ] ) {
            check([ ...metadata.summary[locale] ].length <= 250 && !/https?:\/\//.test(metadata.summary[locale]), `${file}: summary.${locale} は 250 文字以内で URL を含めません`);
            check([ ...metadata.name[locale] ].length <= 50, `${file}: name.${locale} が長すぎます`);
        }
    }
    // dist/version は CI が書き換えるので対象にしない。
    try {
        execFileSync('git', [ 'diff', '--exit-code', 'HEAD', '--', 'package.json', 'src', 'platform', 'tools', 'scripts', ...Object.values(AMO_METADATA) ], { cwd: root, stdio: 'pipe' });
    } catch {
        check(false, '配信対象のソースが commit と一致しません');
    }
    return release;
}

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for ( let n = 0; n < 256; n++ ) {
        let c = n;
        for ( let k = 0; k < 8; k++ ) { c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; }
        table[n] = c >>> 0;
    }
    return table;
})();
const crc32 = bytes => {
    let c = 0xffffffff;
    for ( let i = 0; i < bytes.length; i++ ) { c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); }
    return (c ^ 0xffffffff) >>> 0;
};

const MAX_TOTAL_BYTES = 512 * 1024 * 1024;

// zip を読んで { name -> Buffer | null（ディレクトリ）} を返す。ZIP64・暗号化・複数ディスクは拒否する。
export function readZip(bytes) {
    let end = bytes.length - 22;
    const lowest = Math.max(0, bytes.length - 22 - 65535);
    while ( end >= lowest && !(bytes.readUInt32LE(end) === 0x06054b50 && end + 22 + bytes.readUInt16LE(end + 20) === bytes.length) ) { end--; }
    check(end >= lowest, 'ZIP の終端が見つかりません');
    check(bytes.readUInt16LE(end + 4) === 0 && bytes.readUInt16LE(end + 6) === 0, 'multi-disk ZIP');
    const count = bytes.readUInt16LE(end + 10);
    check(count === bytes.readUInt16LE(end + 8), 'ZIP の entry 数が食い違います');
    const directorySize = bytes.readUInt32LE(end + 12);
    const directoryOffset = bytes.readUInt32LE(end + 16);
    check(count !== 0xffff && directorySize !== 0xffffffff && directoryOffset !== 0xffffffff, 'ZIP64 は未対応です');
    check(directoryOffset + directorySize === end, 'central directory の位置が不正です');
    const entries = new Map();
    const folded = new Set();
    let total = 0;
    let position = directoryOffset;
    for ( let i = 0; i < count; i++ ) {
        check(position + 46 <= end && bytes.readUInt32LE(position) === 0x02014b50, 'central directory の entry が不正です');
        const madeBy = bytes.readUInt16LE(position + 4);
        const flags = bytes.readUInt16LE(position + 8);
        const method = bytes.readUInt16LE(position + 10);
        const crc = bytes.readUInt32LE(position + 16);
        const compressedSize = bytes.readUInt32LE(position + 20);
        const size = bytes.readUInt32LE(position + 24);
        const nameLength = bytes.readUInt16LE(position + 28);
        const extraLength = bytes.readUInt16LE(position + 30);
        const commentLength = bytes.readUInt16LE(position + 32);
        const externalAttributes = bytes.readUInt32LE(position + 38);
        const localOffset = bytes.readUInt32LE(position + 42);
        const name = bytes.toString('utf8', position + 46, position + 46 + nameLength);
        position += 46 + nameLength + extraLength + commentLength;
        check(position <= end, 'central directory が範囲外です');
        check((flags & 1) === 0, `暗号化された entry: ${name}`);
        check(!entries.has(name) && !folded.has(name.toLowerCase()), `重複した entry: ${name}`);
        const isDirectory = name.endsWith('/');
        const trimmed = isDirectory ? name.slice(0, -1) : name;
        check(trimmed !== '' && !trimmed.startsWith('/') && !name.includes('\\') && !name.includes('\0') && !/^[A-Za-z]:/.test(name), `unsafe ZIP path: ${name}`);
        check(!trimmed.split('/').some(part => part === '' || part === '.' || part === '..'), `unsafe ZIP path: ${name}`);
        // Unix の symlink entry は配布物に入れない。
        check(!((madeBy >>> 8) === 3 && ((externalAttributes >>> 16) & 0o170000) === 0o120000), `symbolic link in archive: ${name}`);
        folded.add(name.toLowerCase());
        if ( isDirectory ) {
            check(size === 0, `ディレクトリ entry に中身があります: ${name}`);
            entries.set(name, null);
            continue;
        }
        total += size;
        check(total <= MAX_TOTAL_BYTES, '展開後のサイズが大きすぎます');
        check(localOffset + 30 <= directoryOffset && bytes.readUInt32LE(localOffset) === 0x04034b50, `local header が不正です: ${name}`);
        const localNameLength = bytes.readUInt16LE(localOffset + 26);
        const localExtraLength = bytes.readUInt16LE(localOffset + 28);
        check(bytes.toString('utf8', localOffset + 30, localOffset + 30 + localNameLength) === name, `local header の名前が central directory と違います: ${name}`);
        const start = localOffset + 30 + localNameLength + localExtraLength;
        check(start + compressedSize <= directoryOffset, `entry の範囲が不正です: ${name}`);
        const raw = bytes.subarray(start, start + compressedSize);
        let data;
        if ( method === 0 ) {
            check(compressedSize === size, `stored entry のサイズが不正です: ${name}`);
            data = raw;
        } else if ( method === 8 ) {
            try { data = inflateRawSync(raw, { maxOutputLength: size === 0 ? 1 : size }); }
            catch { check(false, `展開できません: ${name}`); }
        } else {
            check(false, `未対応の圧縮方式 ${method}: ${name}`);
        }
        check(data.length === size && crc32(data) === crc, `サイズまたは CRC が一致しません: ${name}`);
        entries.set(name, data);
    }
    check(position === end, 'central directory の末尾が一致しません');
    return entries;
}

const FORBIDDEN_EXTENSIONS = /\.(map|pem|key|crx|zip|xpi|swp|bak|orig|rej|log)$|~$/i;
const FORBIDDEN_SEGMENTS = new Set([ 'node_modules', '__macosx', 'web-ext-artifacts' ]);

// 配布物に入れてはいけないもの（ビルドの記録・デバッグ用のルールセット・秘密・提出の状態・エディターの残骸）を拒否する。
function checkForbidden(names) {
    for ( const name of names ) {
        const parts = name.replace(/\/$/, '').split('/');
        check(!parts.some(part => part.startsWith('.')), `dotfile in archive: ${name}`);
        check(!parts.some(part => FORBIDDEN_SEGMENTS.has(part.toLowerCase())), `forbidden folder in archive: ${name}`);
        check(name.endsWith('/') || !FORBIDDEN_EXTENSIONS.test(parts.at(-1)), `forbidden file in archive: ${name}`);
        check(name !== 'log.txt', `build log in archive: ${name}`);
        check(!/^rulesets\/debug(\/|$)/.test(name), `debug ruleset in archive: ${name}`);
    }
}

const parseJson = (bytes, label) => {
    try { return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')); }
    catch { check(false, `JSON として読めません: ${label}`); }
};

// manifest が参照するファイルのパス（配布物の中に無ければならないもの）を集める。
function manifestReferences(manifest) {
    const refs = new Set();
    const add = value => {
        if ( typeof value !== 'string' || value === '' || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(value) ) { return; }
        refs.add(value.replace(/^\/+/, '').split(/[?#]/)[0]);
    };
    const addIcons = value => {
        if ( typeof value === 'string' ) { add(value); }
        else if ( value && typeof value === 'object' ) { Object.values(value).forEach(add); }
    };
    addIcons(manifest.icons);
    for ( const key of [ 'action', 'browser_action', 'page_action' ] ) {
        addIcons(manifest[key]?.default_icon);
        add(manifest[key]?.default_popup);
    }
    add(manifest.background?.service_worker);
    add(manifest.background?.page);
    manifest.background?.scripts?.forEach(add);
    add(manifest.options_ui?.page);
    add(manifest.options_page);
    for ( const resource of manifest.declarative_net_request?.rule_resources ?? [] ) { add(resource.path); }
    for ( const script of manifest.content_scripts ?? [] ) {
        script.js?.forEach(add);
        script.css?.forEach(add);
    }
    add(manifest.storage?.managed_schema);
    return [ ...refs ];
}

export function verifyArchive(archivePath, variantName) {
    const variant = VARIANTS[variantName];
    check(variant !== undefined, `unknown variant: ${variantName}`);
    const release = verifyRelease();
    const absolutePath = path.resolve(archivePath);
    check(path.basename(absolutePath) === variant.file(release.version), `ファイル名が想定と違います: ${path.basename(absolutePath)} / ${variant.file(release.version)}`);
    const bytes = readFileSync(absolutePath);
    const entries = readZip(bytes);
    const names = [ ...entries.keys() ];
    checkForbidden(names);

    const manifestBytes = entries.get('manifest.json');
    check(Buffer.isBuffer(manifestBytes), 'ルートに manifest.json がありません');
    const manifest = parseJson(manifestBytes, 'manifest.json');
    check(manifest.manifest_version === variant.manifestVersion, `manifest_version が ${variant.manifestVersion} ではありません`);
    check(manifest.version === release.version, `manifest の版 (${manifest.version}) がタグの版 (${release.version}) と違います`);
    check(manifest.short_name === variant.shortName, `short_name (${manifest.short_name}) が ${variant.shortName} ではありません`);
    check(!manifest.permissions?.includes('declarativeNetRequestFeedback'), 'デバッグ用の権限 declarativeNetRequestFeedback が残っています（開発用ビルド）');

    // 言語: 既定の言語の messages.json が必要。全言語が読めること、manifest の __MSG_ が解決できることを確かめる。
    check(typeof manifest.default_locale === 'string' && manifest.default_locale !== '', 'default_locale がありません');
    const locales = new Set(names.filter(name => name.startsWith('_locales/') && name.split('/').length > 2).map(name => name.split('/')[1]));
    check(locales.has(manifest.default_locale), `_locales/${manifest.default_locale} がありません`);
    const messages = new Map();
    for ( const locale of locales ) {
        const data = entries.get(`_locales/${locale}/messages.json`);
        check(Buffer.isBuffer(data), `_locales/${locale}/messages.json がありません`);
        const parsed = parseJson(data, `_locales/${locale}/messages.json`);
        messages.set(locale, new Map(Object.entries(parsed).map(([ key, value ]) => [ key.toLowerCase(), value?.message ])));
    }
    const defaults = messages.get(manifest.default_locale);
    for ( const [ , key ] of JSON.stringify(manifest).matchAll(/__MSG_([A-Za-z0-9_@]+)__/g) ) {
        check(typeof defaults.get(key.toLowerCase()) === 'string', `既定の言語に manifest が使う文言 ${key} がありません`);
    }
    const resolvedName = manifest.name?.replace(/^__MSG_([A-Za-z0-9_@]+)__$/, (_, key) => defaults.get(key.toLowerCase()));
    check(resolvedName === variant.name, `name (${resolvedName}) が ${variant.name} ではありません`);

    // 拡張機能 ID: Firefox は固定の gecko id と「データを収集しない」宣言、他は gecko 設定なし。
    const gecko = manifest.browser_specific_settings?.gecko;
    if ( variant.gecko !== null ) {
        check(gecko?.id === variant.gecko, `gecko id (${gecko?.id}) が ${variant.gecko} ではありません`);
        check(JSON.stringify(gecko.data_collection_permissions?.required) === '["none"]', 'data_collection_permissions が none ではありません');
        check(typeof gecko.strict_min_version === 'string', 'strict_min_version がありません');
    } else {
        check(gecko === undefined, 'Chromium 系の配布物に gecko の設定が入っています');
    }

    // 必須ファイル: manifest が参照するもの・LICENSE・variant ごとの入口。
    const required = new Set([ 'LICENSE.txt', ...variant.required, ...manifestReferences(manifest) ]);
    for ( const name of required ) {
        check(Buffer.isBuffer(entries.get(name)), `必須ファイルがありません: ${name}`);
    }
    if ( variant.manifestVersion === 3 ) {
        check(manifest.declarative_net_request?.rule_resources?.length > 0, 'declarative_net_request のルールセットがありません');
    }

    const record = {
        ...release,
        variant: variantName,
        path: absolutePath,
        sha256: sha256(bytes),
        size: bytes.length,
        fileCount: names.filter(name => !name.endsWith('/')).length,
        version: manifest.version,
        name: resolvedName,
        shortName: manifest.short_name,
        addonId: gecko?.id ?? null,
        locales: locales.size,
        signature: 'unsigned store submission; store signs separately',
    };
    if ( process.env.GITHUB_STEP_SUMMARY ) {
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n\`\`\`json\n${JSON.stringify(record, null, 2)}\n\`\`\`\n`);
    }
    return record;
}

export function verifyAll(directory) {
    const { version } = verifyRelease();
    const result = {};
    for ( const [ name, variant ] of Object.entries(VARIANTS) ) {
        result[name] = verifyArchive(path.join(directory, variant.file(version)), name);
    }
    return result;
}

if ( process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) ) {
    const [ mode, target ] = process.argv.slice(2);
    if ( mode === 'source' ) {
        console.log(JSON.stringify(verifySource()));
    } else if ( mode === 'all' ) {
        check(typeof target === 'string' && target !== '', 'all には配布物のフォルダーを渡してください');
        console.log(JSON.stringify(verifyAll(target)));
    } else {
        check(typeof target === 'string' && target !== '', `${mode} には配布物のファイルを渡してください`);
        console.log(JSON.stringify(verifyArchive(target, mode)));
    }
}
