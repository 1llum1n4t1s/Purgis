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
    // 展開状態は呼び出し側（MV2 は保存した値の復元）も #theURL の class で切り替えるので、
    // class を見て aria-expanded をそろえる。
    const syncExpanded = ( ) => {
        dom.attr(
            '#toggleParse',
            'aria-expanded',
            dom.cl.has('#theURL', 'collapsed') ? 'false' : 'true'
        );
    };
    syncExpanded();
    new MutationObserver(syncExpanded).observe(qs$('#theURL'), {
        attributeFilter: [ 'class' ],
        attributes: true,
    });
    dom.on('#toggleParse', 'click', ( ) => {
        dom.cl.toggle('#theURL', 'collapsed');
        if ( typeof onToggle === 'function' ) {
            onToggle(dom.cl.has('#theURL', 'collapsed') === false);
        }
    });
    return true;
}

/******************************************************************************/

// ブロックの理由を、フィルターの書式より前に出す、人の言葉の1文として #reason に描画する。
// listNames にフィルターリスト名（文字列、または国旗画像入りの Node）があれば
// listSentence（{{listname}} を含む）に <q> で埋め込み、無ければ genericSentence を出す。
// 文言は呼び出し側から受け取る。
export function renderBlockReason({ listNames = [], listSentence = '', genericSentence = '' } = {}) {
    const container = qs$('#reason');
    if ( container === null ) { return; }
    const names = listNames.filter(a =>
        typeof a === 'string' ? a !== '' : a instanceof Node
    );
    const placeholder = '{{listname}}';
    const pos = listSentence.indexOf(placeholder);
    const fragment = new DocumentFragment();
    if ( names.length === 0 || pos === -1 ) {
        fragment.append(genericSentence);
    } else {
        const nameNodes = new Intl.ListFormat(undefined, {
            style: 'long',
            type: 'conjunction',
        // 名前そのものではなく添字を並べさせ、あとで名前（Node を含む）へ戻す。
        }).formatToParts(names.map((a, i) => `${i}`)).map(part => {
            if ( part.type === 'literal' ) { return part.value; }
            const q = document.createElement('q');
            q.append(names[Number(part.value)]);
            return q;
        });
        fragment.append(
            listSentence.slice(0, pos),
            ...nameNodes,
            listSentence.slice(pos + placeholder.length)
        );
    }
    dom.clear(container);
    container.append(fragment);
    dom.attr(container, 'hidden', null);
}

/******************************************************************************/

// 原因のフィルターを、理由の文のすぐ下（#why）に描画する。filters には
// { text, source } を渡す。source は、どのリストのものかを添えるとき（一致した
// フィルターが複数あるとき）だけ使う、文字列か Node。
export function renderBlockFilters({ label, filters }) {
    const container = qs$('#why');
    dom.clear(container);
    if ( filters.length === 0 ) { return; }
    const p = dom.create('p');
    p.append(label);
    container.append(p);
    for ( const { text, source } of filters ) {
        const code = dom.create('p');
        code.className = 'why code';
        code.append(text);
        if ( filters.length > 1 && source ) {
            const span = dom.create('span');
            span.className = 'why-source';
            span.append(source);
            code.append(span);
        }
        container.append(code);
    }
}

/******************************************************************************/

// ブロックしたページの転送先を #urlskip に出す。template は {{url}} を含む文言で、
// その位置に転送先へのリンクを入れる（訳に {{url}} が無ければ、文の後ろに付ける）。
export function renderRedirectNotice(template, url) {
    const placeholder = '{{url}}';
    const pos = template.indexOf(placeholder);
    const link = document.createElement('a');
    link.href = url;
    link.className = 'code';
    link.append(urlToFragment(url));
    if ( pos === -1 ) {
        qs$('#urlskip').append(template, ' ', link);
    } else {
        qs$('#urlskip').append(
            template.slice(0, pos),
            link,
            template.slice(pos + placeholder.length)
        );
    }
    dom.attr('#urlskip', 'hidden', null);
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

// 「今後は警告しない」を選んでいる間は、戻る・閉じるを無効にする。
// 見た目の .disabled だけでなく disabled 属性も付け、Enter・Space でも押せないようにする。
export function setupDisableWarning() {
    const apply = checked => {
        for ( const selector of [ '#back', '#bye' ] ) {
            dom.cl.toggle(selector, 'disabled', checked);
            dom.attr(selector, 'disabled', checked ? '' : null);
        }
    };
    dom.on('#disableWarning', 'change', ev => {
        apply(ev.target.checked);
    });
    // ブラウザーがチェック状態を復元した場合は change が来ないので、最初にそろえる。
    apply(qs$('#disableWarning').checked);
}

/******************************************************************************/
