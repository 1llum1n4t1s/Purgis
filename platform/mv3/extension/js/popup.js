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
import { i18n$ } from './i18n.js';
import punycode from './punycode.js';
import { renderHostname } from './shared/hostname.js';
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

const BLOCKING_MODE_MAX = 3;
let currentLevel = 0;
let lastOnLevel = 0;
// このタブでブロックした数。数えていない（ツールバーの件数表示がオフ）ときは null。
let blockedCount = null;

// ポップアップに並ぶのは「基本」と「最適」の2択。すでに「完全」（3）にしてあるサイトは
// そのまま「完全」で動き、ここでは「最適」と表示する。
const shownLevelOf = level => Math.min(level, 2);

// オン／オフのボタンと、強さの2択を今のレベルに合わせる。
// レベル 0（フィルタリングなし）をオフとして扱う。
function renderFilteringMode(level) {
    const isOn = level > 0;
    renderPowerState(isOn);
    dom.attr('#powerSwitch', 'aria-pressed', isOn ? 'true' : 'false');
    // ラジオグループの作法に合わせ、Tab で止まるのは選択中のボタンだけにする。
    // オフ（どれも選ばれていない）のときは先頭のボタンで止まる。
    const buttons = qsa$('.p-segmented > button[data-level]');
    const shownLevel = shownLevelOf(level);
    const hasChecked = Array.from(buttons).some(a =>
        parseInt(a.dataset.level, 10) === shownLevel
    );
    for ( const [ i, button ] of Array.from(buttons).entries() ) {
        const checked = parseInt(button.dataset.level, 10) === shownLevel;
        dom.attr(button, 'aria-checked', checked ? 'true' : 'false');
        const focusable = checked || hasChecked === false && i === 0;
        dom.attr(button, 'tabindex', focusable ? '0' : '-1');
    }
    if ( isOn ) { lastOnLevel = level; }
    renderBlockedCount(isOn);
}

function renderBlockedCount(isOn) {
    const element = qs$('#blockedCount');
    element.hidden = isOn === false || blockedCount === null;
    if ( element.hidden ) { return; }
    element.textContent = i18n$('popupBlockedCount')
        .replace('{{count}}', blockedCount.toLocaleString());
}

// ブラウザーは、ツールバーの件数表示がオンのとき、タブごとのブロック数を
// バッジの文字として持っている。それを読んで、ポップアップにも出す。
async function readBlockedCount() {
    blockedCount = null;
    if ( popupPanelData.showBlockedCount !== true ) { return; }
    if ( typeof currentTab.id !== 'number' ) { return; }
    try {
        const text = await browser.action.getBadgeText({ tabId: currentTab.id });
        const count = text === '' ? 0 : parseInt(text.replace(/\D/g, ''), 10);
        if ( isNaN(count) === false ) { blockedCount = count; }
    } catch {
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
            setFilteringMode(beforeLevel);
            dom.text('.p-strength .p-hint', i18n$('popupModePermissionDenied'));
            return;
        }
    }
    dom.text('.p-strength .p-hint', '');
    const actualLevel = await sendMessage({
        what: 'setFilteringMode',
        hostname: targetHostname,
        level: afterLevel,
    });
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
    let level = 0;
    if ( currentLevel === 0 ) {
        level = lastOnLevel || (popupPanelData.hasOmnipotence ? 2 : 1);
    }
    setFilteringMode(Math.min(level, BLOCKING_MODE_MAX), true);
});

// ボタンの中の文字を押した場合も拾うため、委譲ではなく closest() で探す。
dom.on('.p-segmented', 'click', ev => {
    const button = ev.target.closest('button[data-level]');
    if ( button === null ) { return; }
    const level = parseInt(button.dataset.level, 10);
    if ( currentLevel > 0 && level === shownLevelOf(currentLevel) ) { return; }
    setFilteringMode(level, true);
});

// https://github.com/uBlockOrigin/uBOL-home/issues/654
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
    // クリックと同じく、確定処理の途中では受け付けない（body.busy）
    if ( dom.cl.has(dom.body, 'busy') ) { return; }
    const target = buttons[j];
    target.focus();
    const level = parseInt(target.dataset.level, 10);
    if ( currentLevel > 0 && level === shownLevelOf(currentLevel) ) { return; }
    setFilteringMode(level, true);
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

    await readBlockedCount();
    setFilteringMode(popupPanelData.level);

    renderHostname(qs$('#hostname'), {
        hostname: tabURL.hostname,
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
            dom.text('#hostname', i18n$('popupNoWebsite'));
        }
    } catch {
    } finally {
        dom.cl.remove(dom.body, 'loading', 'busy');
    }
}

tryInit();

/******************************************************************************/

