// ビルド先のファイルに書かれた「断片を埋め込む」指示を、src/partials/ の中身に置き換える。
//
// ページに注入するスクリプトと HTML は import で部品を読めないため、両版で共有する部分を
// src/partials/ に 1 つだけ置き、ビルド時にここで埋め込む。指示は 1 行に単独で書く。
//
//   JS:   // @include hash-from-str.js
//   HTML: <!-- @include blocked-page.html prompt=docblockedPrompt1 -->
//
// HTML の断片の {{名前}} は、指示に書いた「名前=値」に置き換わる。断片の字下げは指示の行に
// 合わせる。断片が無い・値が足りない・指示が残った場合は、ビルドを止める。
//
// 使い方: bun tools/expand-includes.mjs <ビルド先のフォルダーかファイル>...

import { extname, join } from 'node:path';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';

const partialsDir = join(import.meta.dirname, '..', 'src', 'partials');
const reDirective = /^([ \t]*)(?:\/\/ @include (\S+)|<!-- @include (\S+)((?: \w+=\S+)*) -->)[ \t]*$/gm;
const reLeftover = /@include [\w-]+\.(?:js|html)|\{\{\w+\}\}/;
const reLicense = /^\/\*{10,}[\s\S]*?\*\/\n+/;

const partials = new Map();

function readPartial(name) {
    if ( partials.has(name) === false ) {
        const text = readFileSync(join(partialsDir, name), 'utf8');
        partials.set(name,
            text.replaceAll('\r\n', '\n').replace(reLicense, '').trimEnd()
        );
    }
    return partials.get(name);
}

function expand(text) {
    return text.replace(reDirective, (_, indent, jsName, htmlName, args = '') => {
        const values = new Map(
            args.trim().split(' ').filter(a => a !== '').map(a => {
                const pos = a.indexOf('=');
                return [ a.slice(0, pos), a.slice(pos + 1) ];
            })
        );
        const name = jsName ?? htmlName;
        return readPartial(name)
            .replace(/\{\{(\w+)\}\}/g, (_, key) => {
                if ( values.has(key) ) { return values.get(key); }
                throw new Error(`${name}: ${key} の値がありません`);
            })
            .replace(/^(?=.)/gm, indent);
    });
}

function* filesFrom(path) {
    if ( statSync(path).isDirectory() === false ) {
        yield path;
        return;
    }
    for ( const entry of readdirSync(path, { recursive: true, withFileTypes: true }) ) {
        if ( entry.isFile() === false ) { continue; }
        if ( /^\.(?:js|html)$/.test(extname(entry.name)) === false ) { continue; }
        yield join(entry.parentPath, entry.name);
    }
}

let count = 0;
for ( const path of process.argv.slice(2).flatMap(a => Array.from(filesFrom(a))) ) {
    const before = readFileSync(path, 'utf8');
    if ( before.includes('@include ') === false ) { continue; }
    let after;
    try {
        after = expand(before.replaceAll('\r\n', '\n'));
        const leftover = reLeftover.exec(after);
        if ( leftover ) { throw new Error(`展開できない指示があります: ${leftover[0]}`); }
    } catch (reason) {
        console.error(`expand-includes: ${path}: ${reason.message}`);
        process.exit(1);
    }
    writeFileSync(path, before.includes('\r\n') ? after.replaceAll('\n', '\r\n') : after);
    count += 1;
}
console.log(`expand-includes: ${count} files`);
