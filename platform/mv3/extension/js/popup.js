/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2022-present Raymond Hill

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

import { browser, runtime, sendMessage } from './ext.js';
import { dom, qs$, qsa$ } from './dom.js';
import { guessRegistrableDomain, renderHostname } from './shared/hostname.js';
import { i18n$ } from './i18n.js';
import punycode from './punycode.js';
import { renderPowerState } from './shared/popup-power.js';

/******************************************************************************/

const popupPanelData = {};
const  currentTab = {};
const tabURL = new URL(runtime.getURL('/'));

/******************************************************************************/

function renderAdminRules() {
    const { disabledFeatures: forbid = [] } = popupPanelData;
    if ( forbid.length === 0 ) { return; }
    dom.body.dataset.forbid = forbid.join(' ');
}

/******************************************************************************/

// 英語の「filtering mode」「basic」「optimal」は、文の途中で使う小文字の語なので、
// 見出しとボタンに置くときだけ語頭を大文字にする（ほかの言語は変えない）。
function capitalizeEnglishLabels() {
    let language = '';
    try {
        language = browser.i18n.getUILanguage();
    } catch {
    }
    if ( /^en\b/i.test(language) === false ) { return; }
    const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1);
    for ( const elem of qsa$('.p-panel-title, .p-segmented > button > span:first-child') ) {
        elem.textContent = capitalize(elem.textContent);
    }
    const group = qs$('.p-segmented');
    group.setAttribute('aria-label', capitalize(group.getAttribute('aria-label') || ''));
}

/******************************************************************************/

const BLOCKING_MODE_MAX = 3;
let currentLevel = 0;
let lastOnLevel = 0;
// このタブでブロックした数を、表示する文字で持つ。数えていない（ツールバーの
// 件数表示がオフ）ときは null。
let blockedCount = null;
// 「最適」に必要な、このサイトの読み取り許可がまだ無いか。
let needsPermission = false;
// 直前に許可を求めて、断られたか。
let permissionDenied = false;

// 説明の文言。1 と 2 は2択のボタンに、3 は2択に無い「完全」に対応する。
const modeHintKeys = new Map([
    [ 1, 'popupModeHintBasic' ],
    [ 2, 'popupModeHintOptimal' ],
    [ 3, 'popupModeHintComplete' ],
]);

// オン／オフのボタンと、強さの2択を今のレベルに合わせる。
// レベル 0（フィルタリングなし）をオフとして扱う。
// ポップアップに並ぶのは「基本」と「最適」の2択なので、「完全」（3）のサイトでは
// どちらも選ばれた状態にせず、説明で「完全」で動いていることを伝える。
function renderFilteringMode(level) {
    const isOn = level > 0;
    renderPowerState(isOn);
    // ラジオグループの作法に合わせ、Tab で止まるのは選択中のボタンだけにする。
    // どれも選ばれていないときは、オフなら先頭、「完全」なら「最適」のボタンで止まる。
    const checkedLevel = level === 1 || level === 2 ? level : 0;
    for ( const button of qsa$('.p-segmented > button[data-level]') ) {
        const buttonLevel = parseInt(button.dataset.level, 10);
        dom.attr(button, 'aria-checked', buttonLevel === checkedLevel ? 'true' : 'false');
        dom.cl.toggle(button, 'needs-permission', buttonLevel === 2 && needsPermission && level < 2);
    }
    syncSegmentTabStop();
    // 管理者がモードの変更を禁じているときは、「最適を押すと切り替わる」とは書かない
    const isLocked = (dom.body.dataset.forbid || '').split(' ').includes('filteringMode');
    const hintKey = level === 3 && isLocked
        ? 'popupModeHintCompleteLocked'
        : modeHintKeys.get(level);
    dom.text('#modeHint', hintKey !== undefined ? i18n$(hintKey) : '');
    renderModeNote(level);
    if ( isOn ) { lastOnLevel = level; }
    renderBlockedCount(isOn);
}

// Tab で止まるのは、選択中のボタンだけにする。どれも選ばれていないときは、
// オフなら先頭、「完全」なら「最適」のボタン。矢印キーで動かしたあとも、
// フォーカスが外れたら選択中に戻す。
function syncSegmentTabStop() {
    const level = currentLevel;
    const checkedLevel = level === 1 || level === 2 ? level : 0;
    const tabLevel = level === 3 ? 2 : checkedLevel || 1;
    for ( const button of qsa$('.p-segmented > button[data-level]') ) {
        const buttonLevel = parseInt(button.dataset.level, 10);
        dom.attr(button, 'tabindex', buttonLevel === tabLevel ? '0' : '-1');
    }
}

dom.on('.p-segmented', 'focusout', ev => {
    if ( ev.currentTarget.contains(ev.relatedTarget) ) { return; }
    syncSegmentTabStop();
});

// 押す前に知らせる注記。許可が要ることの予告と、断られたあとの次の行動。
function renderModeNote(level) {
    let key = '';
    if ( permissionDenied ) {
        key = 'popupModePermissionDenied';
    } else if ( needsPermission && level < 2 ) {
        key = 'popupModeNeedsPermission';
    }
    qs$('#modeNote').hidden = key === '';
    dom.text('#modeNoteText', key !== '' ? i18n$(key) : '');
}

function renderBlockedCount(isOn) {
    const element = qs$('#blockedCount');
    element.hidden = isOn === false || blockedCount === null;
    if ( element.hidden ) { return; }
    dom.text(qs$(element, '.p-power-count-value'), blockedCount);
}

// ブラウザーは、ツールバーの件数表示がオンのとき、タブごとのブロック数を
// バッジの文字として持っている。それを読んで、ポップアップにも出す。
async function readBlockedCount() {
    blockedCount = null;
    if ( popupPanelData.showBlockedCount !== true ) { return; }
    if ( typeof currentTab.id !== 'number' ) { return; }
    try {
        const text = await browser.action.getBadgeText({ tabId: currentTab.id });
        if ( text === '' ) {
            blockedCount = '0';
        } else if ( /^\d+$/.test(text) ) {
            blockedCount = parseInt(text, 10).toLocaleString();
        } else {
            // 「999+」「12k」のように、ブラウザーが縮めた形は、読み替えずにそのまま出す
            blockedCount = text;
        }
    } catch {
    }
}

// 「最適」以上には、このサイトのデータを読む許可が要る。全サイトの許可があれば要らない。
// 押す前に知らせるため、ポップアップを開いたときに確かめておく。
async function readPermissionState() {
    needsPermission = false;
    if ( popupPanelData.hasOmnipotence === true ) { return; }
    try {
        const granted = await browser.permissions.contains({
            origins: [ `*://*.${tabURL.hostname}/*` ],
        });
        needsPermission = granted !== true;
    } catch {
        needsPermission = true;
    }
}

async function setFilteringMode(level, commit = false) {
    const beforeLevel = currentLevel;
    currentLevel = level;
    renderFilteringMode(level);
    if ( commit !== true ) { return; }
    dom.cl.add(dom.body, 'busy');
    await commitFilteringMode(beforeLevel, level);
    dom.cl.remove(dom.body, 'busy');
}

async function commitFilteringMode(beforeLevel, afterLevel) {
    if ( tabURL.hostname === '' ) { return; }
    const targetHostname = tabURL.hostname;
    permissionDenied = false;
    qs$('#modeFailNote').hidden = true;
    renderModeNote(beforeLevel);
    if ( afterLevel > 1 ) {
        if ( beforeLevel <= 1 ) {
            sendMessage({
                what: 'setPendingFilteringMode',
                tabId: currentTab.id,
                url: tabURL.href,
                hostname: targetHostname,
                beforeLevel,
                afterLevel,
            });
        }
        let granted = false;
        try {
            granted = await browser.permissions.request({
                origins: [ `*://*.${targetHostname}/*` ],
            });
        } catch {
        }
        if ( granted !== true ) {
            permissionDenied = true;
            setFilteringMode(beforeLevel);
            return;
        }
        needsPermission = false;
        // 古い「許可を求めます」の注記を消す
        renderModeNote(currentLevel);
    }
    const actualLevel = await sendMessage({
        what: 'setFilteringMode',
        hostname: targetHostname,
        level: afterLevel,
    });
    // 応答が無い（背景で失敗した）ときは、直前の表示に戻して知らせる
    if ( typeof actualLevel !== 'number' ) {
        qs$('#modeFailNote').hidden = false;
        setFilteringMode(beforeLevel);
        return;
    }
    if ( actualLevel !== afterLevel ) {
        setFilteringMode(actualLevel);
    }
    if ( actualLevel !== beforeLevel && popupPanelData.autoReload ) {
        const justReload = tabURL.href === currentTab.url;
        self.setTimeout(( ) => {
            if ( justReload ) {
                browser.tabs.reload(currentTab.id);
            } else {
                browser.tabs.update(currentTab.id, { url: tabURL.href });
            }
        }, 437);
    }
}

// オフにするとレベル 0、オンに戻すと直前のレベル（なければ既定のレベル）にする。
dom.on('#powerSwitch', 'click', ( ) => {
    // 確定処理の途中では受け付けない（キーボードの Space・Enter は body.busy で止まらない）
    if ( dom.cl.has(dom.body, 'busy') ) { return; }
    let level = 0;
    if ( currentLevel === 0 ) {
        level = lastOnLevel || (popupPanelData.hasOmnipotence ? 2 : 1);
    }
    setFilteringMode(Math.min(level, BLOCKING_MODE_MAX), true);
});

// ボタンの中の文字を押した場合も拾うため、委譲ではなく closest() で探す。
// 「完全」（3）のサイトで「最適」を押したときは、レベル 2 を確定する。
dom.on('.p-segmented', 'click', ev => {
    const button = ev.target.closest('button[data-level]');
    if ( button === null ) { return; }
    if ( dom.cl.has(dom.body, 'busy') ) { return; }
    const level = parseInt(button.dataset.level, 10);
    if ( level === currentLevel ) { return; }
    setFilteringMode(level, true);
});

// https://github.com/uBlockOrigin/uBOL-home/issues/654
// 矢印キー・Home・End は、フォーカスを動かすだけにする。モードの確定（権限の
// 確認とページの再読み込みを伴う）は Space・Enter のクリックで行う。
dom.on('.p-segmented', 'keydown', ev => {
    const button = ev.target.closest('button[data-level]');
    if ( button === null ) { return; }
    const buttons = Array.from(qsa$('.p-segmented > button[data-level]'));
    const n = buttons.length;
    const i = buttons.indexOf(button);
    let j;
    switch ( ev.key ) {
    case 'ArrowLeft':
    case 'ArrowUp':
        j = (i - 1 + n) % n;
        break;
    case 'ArrowRight':
    case 'ArrowDown':
        j = (i + 1) % n;
        break;
    case 'Home':
        j = 0;
        break;
    case 'End':
        j = buttons.length - 1;
        break;
    default:
        return;
    }
    ev.preventDefault();
    const target = buttons[j];
    // Tab で止まるボタンも、フォーカスに合わせて動かす
    for ( const button of buttons ) {
        dom.attr(button, 'tabindex', button === target ? '0' : '-1');
    }
    target.focus();
});

/******************************************************************************/

dom.on('#gotoMatchedRules', 'click', ev => {
    if ( ev.isTrusted !== true ) { return; }
    if ( ev.button !== 0 ) { return; }
    sendMessage({
        what: 'showMatchedRules',
        tabId: currentTab.id,
    });
});

/******************************************************************************/

dom.on('#gotoReport', 'click', ev => {
    if ( ev.isTrusted !== true ) { return; }
    let url;
    try {
        url = new URL(currentTab.url);
    } catch {
    }
    if ( url === undefined ) { return; }
    const reportURL = new URL(runtime.getURL('/report.html'));
    reportURL.searchParams.set('tabid', currentTab.id);
    reportURL.searchParams.set('url', tabURL.href);
    reportURL.searchParams.set('mode', popupPanelData.level);
    sendMessage({
        what: 'gotoURL',
        url: `${reportURL.pathname}${reportURL.search}`,
    });
});

/******************************************************************************/

dom.on('#gotoDashboard', 'click', ev => {
    if ( ev.isTrusted !== true ) { return; }
    if ( ev.button !== 0 ) { return; }
    runtime.openOptionsPage();
});

/******************************************************************************/

dom.on('#gotoZapper', 'click', ( ) => {
    if ( browser.scripting === undefined ) { return; }
    browser.scripting.executeScript({
        files: [ '/js/scripting/tool-overlay.js', '/js/scripting/zapper.js' ],
        target: { tabId: currentTab.id },
    });
    self.close();
});

/******************************************************************************/

dom.on('#gotoPicker', 'click', ( ) => {
    if ( browser.scripting === undefined ) { return; }
    browser.scripting.executeScript({
        files: [
            '/js/scripting/css-procedural-api.js',
            '/js/scripting/tool-overlay.js',
            '/js/scripting/picker.js',
        ],
        target: { tabId: currentTab.id },
    });
    self.close();
});

/******************************************************************************/

dom.on('#gotoUnpicker', 'click', ( ) => {
    if ( browser.scripting === undefined ) { return; }
    browser.scripting.executeScript({
        files: [
            '/js/scripting/css-procedural-api.js',
            '/js/scripting/tool-overlay.js',
            '/js/scripting/unpicker.js',
        ],
        target: { tabId: currentTab.id },
    });
    self.close();
});

/******************************************************************************/

async function init() {
    const [ tab ] = await browser.tabs.query({
        active: true,
        currentWindow: true,
    });
    if ( tab instanceof Object === false ) { return false; }
    Object.assign(currentTab, tab);

    let url;
    try {
        const strictBlockURL = runtime.getURL('/strictblock.');
        url = new URL(currentTab.url);
        if ( url.href.startsWith(strictBlockURL) ) {
            url = new URL(url.hash.slice(1));
        }
        tabURL.href = url.href || '';
    } catch {
    }
    if ( url === undefined ) { return false; }
    if ( url.hostname === '' ) { return false; }
    if ( /^https?:/.test(url.protocol) === false ) { return false; }

    const response = await sendMessage({
        what: 'popupPanelData',
        origin: url.origin,
        hostname: tabURL.hostname,
    });
    if ( response instanceof Object === false ) { return false; }
    Object.assign(popupPanelData, response);

    renderAdminRules();
    capitalizeEnglishLabels();

    await Promise.all([ readBlockedCount(), readPermissionState() ]);
    setFilteringMode(popupPanelData.level);

    renderHostname(qs$('#hostname'), {
        hostname: tabURL.hostname,
        domain: guessRegistrableDomain(tabURL.hostname),
        toUnicode: punycode.toUnicode,
    });

    dom.cl.toggle('#gotoMatchedRules', 'enabled',
        popupPanelData.isSideloaded === true &&
        popupPanelData.developerMode &&
        typeof currentTab.id === 'number' &&
        isNaN(currentTab.id) === false
    );

    const isHTTP = url.protocol === 'http:' || url.protocol === 'https:';
    dom.cl.toggle(dom.root, 'isHTTP', isHTTP);

    dom.cl.toggle('#gotoUnpicker', 'enabled', popupPanelData.hasCustomFilters);

    return true;
}

async function tryInit() {
    try {
        const status = await init();
        if ( status === false ) {
            dom.cl.add(dom.body, 'nodata');
            // 電源のボタンは隠さず、押せない状態にして状態の行で伝える（MV2 版と同じ）
            renderPowerState(false, false);
            // 1つ目の span に入れる。長いときはここが省略される
            dom.text(qs$('#hostname').firstElementChild, i18n$('popupNoWebsite'));
        }
    } catch {
    } finally {
        dom.cl.remove(dom.body, 'loading', 'busy');
    }
}

tryInit();

/******************************************************************************/

