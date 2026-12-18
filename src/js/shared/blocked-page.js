/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2015-present Raymond Hill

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

// Purgis: MV2 版のブロック画面（src/js/document-blocked.js）と MV3 版の
// strictblock 画面（platform/mv3/extension/js/strictblock.js）で共通の UI 部品。
// 両ファイルにあった urlToFragment / liFromParam / renderParams と、
// 戻る・閉じる・警告無効化の配線をここへ移した。
//
// この層は拡張機能 API（vAPI・ext.js）とメッセージ送信を使わない。
// 文言と、版ごとに挙動が違う操作は呼び出し側から受け取る。

import { dom, qs$ } from '../dom.js';

/******************************************************************************/

export function urlToFragment(raw) {
    try {
        const fragment = new DocumentFragment();
        const url = new URL(raw);
        const href = url.href;
        const hn = url.hostname;
        const i = href.indexOf(hn);
        const b = document.createElement('b');
        b.append(hn);
        fragment.append(href.slice(0,i), b, href.slice(i+hn.length));
        return fragment;
    } catch {
    }
    return raw;
}

/******************************************************************************/

export function renderBlockedURL(raw) {
    dom.clear('#theURL > p > span:first-of-type');
    qs$('#theURL > p > span:first-of-type').append(urlToFragment(raw));
}

/******************************************************************************/

// https://github.com/gorhill/uBlock/issues/691
//   Parse URL to extract as much useful information as possible. This is
//   useful to assist the user in deciding whether to navigate to the web page.

const reURL = /^https?:\/\//;

function liFromParam(name, value) {
    if ( value === '' ) {
        value = name;
        name = '';
    }
    const li = dom.create('li');
    let span = dom.create('span');
    dom.text(span, name);
    li.appendChild(span);
    if ( name !== '' && value !== '' ) {
        li.appendChild(document.createTextNode(' = '));
    }
    span = dom.create('span');
    if ( reURL.test(value) ) {
        const a = dom.create('a');
        dom.attr(a, 'href', value);
        dom.text(a, value);
        span.appendChild(a);
    } else {
        dom.text(span, value);
    }
    li.appendChild(span);
    return li;
}

// https://github.com/uBlockOrigin/uBlock-issues/issues/1649
//   Limit recursion.
function renderParams(parentNode, rawURL, noParamsLabel, depth = 0) {
    let url;
    try {
        url = new URL(rawURL);
    } catch {
        return false;
    }

    const search = url.search.slice(1);
    if ( search === '' ) { return false; }

    url.search = '';
    const li = liFromParam(noParamsLabel, url.href);
    parentNode.appendChild(li);

    const params = new self.URLSearchParams(search);
    for ( const [ name, value ] of params ) {
        const li = liFromParam(name, value);
        if ( depth < 2 && reURL.test(value) ) {
            const ul = dom.create('ul');
            renderParams(ul, value, noParamsLabel, depth + 1);
            li.appendChild(ul);
        }
        parentNode.appendChild(li);
    }

    return true;
}

// URL のパラメータを #parsed に描画し、#toggleParse で展開を切り替えられるようにする。
// パラメータが無いときは何もせず false を返す。
// onToggle には、切り替え後に展開されているかどうか（boolean）を渡す。
export function setupURLParams(rawURL, { noParamsLabel, onToggle } = {}) {
    if ( typeof URL !== 'function' ) { return false; }
    if ( renderParams(qs$('#parsed'), rawURL, noParamsLabel) === false ) {
        return false;
    }
    dom.cl.remove('#toggleParse', 'hidden');
    dom.on('#toggleParse', 'click', ( ) => {
        dom.cl.toggle('#theURL', 'collapsed');
        if ( typeof onToggle === 'function' ) {
            onToggle(dom.cl.has('#theURL', 'collapsed') === false);
        }
    });
    return true;
}

/******************************************************************************/

// https://www.reddit.com/r/uBlockOrigin/comments/breeux/close_this_window_doesnt_work_on_firefox/
//   履歴があれば「戻る」、無ければ「閉じる」だけを見せる。閉じ方は版ごとに違う。

export function setupLeaveButtons({ onClose }) {
    if ( window.history.length > 1 ) {
        dom.on('#back', 'click', ( ) => {
            window.history.back();
        });
        qs$('#bye').style.display = 'none';
    } else {
        dom.on('#bye', 'click', ( ) => {
            onClose();
        });
        qs$('#back').style.display = 'none';
    }
}

// 「今後は警告しない」を選んでいる間は、戻る・閉じるを無効表示にする。
export function setupDisableWarning() {
    dom.on('#disableWarning', 'change', ev => {
        const checked = ev.target.checked;
        dom.cl.toggle('#back', 'disabled', checked);
        dom.cl.toggle('#bye', 'disabled', checked);
    });
}

/******************************************************************************/
