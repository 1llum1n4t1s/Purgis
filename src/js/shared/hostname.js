/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2014-present Raymond Hill

    This program is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with this program.  If not, see {http://www.gnu.org/licenses/}.

    Home: https://github.com/gorhill/uBlock
*/

// Purgis: MV2 版と MV3 版のポップアップで共通の、ホスト名表示の UI 部品。
// MV2 版の popup-fenix.js にあった偽装ドメイン（紛らわしいキリル文字）対策と、
// #hostname の描画をここへ集めた。
//
// この層は拡張機能 API（vAPI・ext.js）とメッセージ送信を使わない。
// punycode の置き場所は版ごとに違うため、toUnicode は呼び出し側から渡す。

/******************************************************************************/

// https://github.com/gorhill/uBlock/issues/2550
// Solution inspired from
// - https://bugs.chromium.org/p/chromium/issues/detail?id=683314
// - https://bugzilla.mozilla.org/show_bug.cgi?id=1332714#c17
// Confusable character set from:
// - http://unicode.org/cldr/utility/list-unicodeset.jsp?a=%5B%D0%B0%D1%81%D4%81%D0%B5%D2%BB%D1%96%D1%98%D3%8F%D0%BE%D1%80%D4%9B%D1%95%D4%9D%D1%85%D1%83%D1%8A%D0%AC%D2%BD%D0%BF%D0%B3%D1%B5%D1%A1%5D&g=gc&i=
// Linked from:
// - https://www.chromium.org/developers/design-documents/idn-in-google-chrome
const reCyrillicNonAmbiguous = /[\u0400-\u042b\u042d-\u042f\u0431\u0432\u0434\u0436-\u043d\u0442\u0444\u0446-\u0449\u044b-\u0454\u0457\u0459-\u0460\u0462-\u0474\u0476-\u04ba\u04bc\u04be-\u04ce\u04d0-\u0500\u0502-\u051a\u051c\u051e-\u052f]/;
const reCyrillicAmbiguous = /[\u042c\u0430\u0433\u0435\u043e\u043f\u0440\u0441\u0443\u0445\u044a\u0455\u0456\u0458\u0461\u0475\u04bb\u04bd\u04cf\u0501\u051b\u051d]/;

// Unicode 表記のホスト名が、ラテン文字と紛らわしいキリル文字だけで
// 偽装されている可能性があるかを返す。
export function isConfusableHostname(pretty) {
    return reCyrillicAmbiguous.test(pretty) &&
           reCyrillicNonAmbiguous.test(pretty) === false;
}

// punycode のホスト名を Unicode 表記にする。偽装の可能性があるときは
// punycode のまま返す。
export function safePunycodeToUnicode(hn, toUnicode) {
    const pretty = toUnicode(hn);
    return pretty === hn || isConfusableHostname(pretty) === false
        ? pretty
        : hn;
}

// 登録ドメイン（example.com など）の見積もり。MV3 版には公開サフィックスのリストが
// 無いので、末尾の2ラベルを取り、国別 TLD の下の co.jp・com.au などの形だけ3ラベルにする。
// 表示（太字と、長いときの省略の順）にだけ使う。判断には使わないこと。
const reIPv4 = /^\d+\.\d+\.\d+\.\d+$/;
const secondLevelLabels = new Set([
    'ac', 'co', 'com', 'ed', 'edu', 'go', 'gov', 'gr', 'lg', 'ne', 'net', 'or', 'org',
]);

export function guessRegistrableDomain(hostname) {
    if ( reIPv4.test(hostname) || hostname.startsWith('[') ) { return hostname; }
    const labels = hostname.split('.');
    if ( labels.length <= 2 ) { return hostname; }
    const tld = labels[labels.length - 1];
    const sld = labels[labels.length - 2];
    const n = tld.length === 2 && secondLevelLabels.has(sld) ? 3 : 2;
    return labels.slice(-n).join('.');
}

// #hostname（子に span を2つ持つ）へホスト名を描画する。
//   domain を渡したとき: 1つ目の span にサブドメイン部分（末尾に "."）、
//     2つ目の span に登録ドメインを入れる。domain が空ならどちらも空にする。
//   domain を省略したとき: ホスト名全体を1つ目の span に入れる。
export function renderHostname(elem, { hostname, domain, toUnicode }) {
    const [ elemHn, elemDn ] = elem.children;
    let hn = '', dn = '';
    if ( domain === undefined ) {
        hn = safePunycodeToUnicode(hostname, toUnicode);
    } else if ( domain !== '' ) {
        dn = safePunycodeToUnicode(domain, toUnicode);
        if ( hostname !== domain ) {
            hn = safePunycodeToUnicode(
                hostname.slice(0, -domain.length - 1),
                toUnicode
            ) + '.';
        }
    }
    elemHn.textContent = hn;
    elemDn.textContent = dn;
}

/******************************************************************************/
