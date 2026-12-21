/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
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

import { browser, i18n, sendMessage } from './ext.js';
import { dom, qs$, qsa$ } from './dom.js';
import { downloadText, readFileAsText } from './shared/file-io.js';
import { bindBackupCard } from './shared/backup-card.js';
import { hashFromIterable } from './dashboard.js';
import { renderEntryRows } from './shared/entry-list.js';
import { renderFilterLists } from './filter-lists.js';

/******************************************************************************/

function renderAdminRules() {
    const { disabledFeatures: forbid = [] } = self.cachedRulesetData;
    if ( forbid.length === 0 ) { return; }
    dom.body.dataset.forbid = forbid.join(' ');
    if ( forbid.includes('dashboard') ) {
        dom.body.dataset.pane = 'about';
    }
}

/******************************************************************************/

// https://github.com/uBlockOrigin/uBOL-home/issues/357
function renderAdminLockedSettings() {
    const { adminLockedSettings: locked = [] } = self.cachedRulesetData;
    const selectors = {
        popupBlockMode: '#popupBlockMode input[type="checkbox"]',
        showBlockedCount: '#showBlockedCount input[type="checkbox"]',
        strictBlockMode: '#strictBlockMode input[type="checkbox"]',
        defaultFiltering: '#defaultFilteringMode input[type="radio"]',
    };
    for ( const key of locked ) {
        const selector = selectors[key];
        if ( selector === undefined ) { continue; }
        for ( const input of qsa$(selector) ) {
            dom.attr(input, 'disabled', '');
            const label = input.closest('label');
            if ( label === null ) { continue; }
            dom.cl.add(label, 'fromAdmin');
            dom.attr(label, 'title', i18n.getMessage('settingManagedByAdmin'));
        }
    }
}

/******************************************************************************/

function renderWidgets() {
    const data = self.cachedRulesetData;
    if ( data.firstRun ) {
        dom.cl.add(dom.body, 'firstRun');
    }

    renderDefaultMode();
    renderSiteModes();

    qs$('#autoReload input[type="checkbox"]').checked = data.autoReload;

    {
        const input = qs$('#showBlockedCount input[type="checkbox"]');
        if ( data.canShowBlockedCount ) {
            input.checked = data.showBlockedCount;
        } else {
            input.checked = false;
            dom.attr(input, 'disabled', '');
        }
    }

    {
        const input = qs$('#strictBlockMode input[type="checkbox"]');
        const canStrictBlock = data.hasOmnipotence;
        input.checked = canStrictBlock && data.strictBlockMode;
        dom.attr(input, 'disabled', canStrictBlock ? null : '');
        // Say why it can't be turned on
        qs$('#strictBlockNeeds').hidden = canStrictBlock;
    }

    {
        const input = qs$('#popupBlockMode input[type="checkbox"]');
        input.checked = data.popupBlockMode;
    }

    {
        const input = qs$('#notificationPromptDisabled input[type="checkbox"]');
        input.checked = data.notificationPromptDisabled === true;
    }

    renderAdminLockedSettings();

    {
        const state = Boolean(data.developerMode) &&
            data.disabledFeatures?.includes('develop') !== true;
        dom.body.dataset.develop = `${state}`;
        dom.prop('#developerMode input[type="checkbox"]', 'checked', state);
    }
}

/******************************************************************************/

async function renderSiteModes() {
    const details = await sendMessage({ what: 'getFilteringModeDetails' });
    if ( details instanceof Object === false ) { return; }
    const levels = [ 'none', 'basic', 'optimal', 'complete' ];
    const sites = [];
    levels.forEach((name, level) => {
        for ( const hostname of details[name] || [] ) {
            if ( hostname === 'all-urls' ) { continue; }
            sites.push({ hostname, level });
        }
    });
    sites.sort((a, b) => a.hostname < b.hostname ? -1 : 1);
    const resetLabel = i18n.getMessage('siteModeResetButton');
    const resetAriaLabel = i18n.getMessage('siteModeResetLabel');
    // 'No filtering' and 'complete' are not offered as a default, so say what
    // they mean
    const noteOfLevel = level => i18n.getMessage(
        level === 0 || level === 3
            ? `siteModeNote${level}`
            : `filteringMode${level}Name`
    );
    const count = renderEntryRows(qs$('#siteModes .siteModeList'), sites.map(
        ({ hostname, level }) => ({
            name: hostname,
            note: noteOfLevel(level),
            data: { hostname },
            actionLabel: resetLabel,
            actionAriaLabel: resetAriaLabel.replace('{{hostname}}', ( ) => hostname),
        })
    ));
    dom.cl.toggle('#siteModes', 'isEmpty', count === 0);
}

function showModePermissionNote(show) {
    const note = qs$('#modePermissionNote');
    note.hidden = show === false;
    note.textContent = show ? i18n.getMessage('modePermissionDenied') : '';
}

function renderDefaultMode() {
    const defaultLevel = self.cachedRulesetData.defaultFilteringMode;
    if ( defaultLevel !== 0 ) {
        // 'Complete' is chosen per site in the popup: it shows as 'optimal' here
        const shownLevel = Math.min(defaultLevel, 2);
        qs$(`.filteringModeCard input[type="radio"][value="${shownLevel}"]`).checked = true;
    } else {
        dom.prop('.filteringModeCard input[type="radio"]', 'checked', false);
    }
}

/******************************************************************************/

async function onFilteringModeChange(ev) {
    const input = ev.target;
    const newLevel = parseInt(input.value, 10);
    const data = self.cachedRulesetData;
    showModePermissionNote(false);

    switch ( newLevel ) {
    case 1: {
        const actualLevel = await sendMessage({
            what: 'setDefaultFilteringMode',
            level: newLevel,
        });
        data.defaultFilteringMode = actualLevel;
        break;
    }
    case 2: {
        const granted = await browser.permissions.request({
            origins: [ '<all_urls>' ],
        });
        if ( granted ) {
            const actualLevel = await sendMessage({
                what: 'setDefaultFilteringMode',
                level: newLevel,
            });
            data.defaultFilteringMode = actualLevel;
            data.hasOmnipotence = true;
        } else {
            showModePermissionNote(true);
        }
        break;
    }
    default:
        break;
    }
    renderWidgets();
}

dom.on('#siteModes .siteModeList', 'click', 'button', async ev => {
    const hostname = ev.target.closest('li')?.dataset.hostname;
    if ( hostname === undefined ) { return; }
    await sendMessage({
        what: 'setFilteringMode',
        hostname,
        level: self.cachedRulesetData.defaultFilteringMode,
    });
    renderSiteModes();
});

dom.on('#defaultFilteringMode',
    'change',
    '.filteringModeCard input[type="radio"]',
    ev => { onFilteringModeChange(ev); }
);

/******************************************************************************/

async function backupSettings() {
    const api = await import('./backup-restore.js');
    const data = await api.backupToObject(self.cachedRulesetData);
    if ( data instanceof Object === false ) { return; }
    const json = JSON.stringify(data, null, 2)  + '\n';
    downloadText(json, {
        filename: 'my-ubol-settings.json',
        type: 'application/json',
    });
}

function showBackupNote(text = '') {
    const note = qs$('#backupNote');
    note.textContent = text;
    note.hidden = text === '';
}

const isPlainObject = a => a instanceof Object && Array.isArray(a) === false;
const isBoolean = a => typeof a === 'boolean';
const isString = a => typeof a === 'string';
const isStringArray = a => Array.isArray(a) && a.every(isString);

// The keys backupToObject() writes (and `cosmeticFilters`, found in older
// backups of uBO Lite), each with the shape restoreFromObject() reads
const backupShape = {
    autoReload: isBoolean,
    developerMode: isBoolean,
    popupBlockMode: isBoolean,
    notificationPromptDisabled: isBoolean,
    showBlockedCount: isBoolean,
    strictBlockMode: isBoolean,
    rulesets: isStringArray,
    filteringModes: a => isPlainObject(a) && Object.values(a).every(isStringArray),
    customFilters: a => Array.isArray(a) && a.every(entry =>
        Array.isArray(entry) && isString(entry[0]) && isStringArray(entry[1])
    ),
    cosmeticFilters: isStringArray,
    sandboxFilters: isStringArray,
    dnrRules: isStringArray,
};

// Restoring replaces the settings one after the other: the whole file is checked
// first. A backup of Purgis (MV2) also has a version, but none of the above.
const isBackupData = data => {
    if ( isPlainObject(data) === false ) { return false; }
    if ( isString(data.version) === false ) { return false; }
    const mv2Keys = [ 'userSettings', 'selectedFilterLists', 'timeStamp' ];
    if ( mv2Keys.some(key => Object.hasOwn(data, key)) ) { return false; }
    return Object.entries(backupShape).every(([ key, isValid ]) =>
        Object.hasOwn(data, key) === false || isValid(data[key])
    );
};

async function restoreSettings(file) {
    showBackupNote();
    const text = await readFileAsText(file);
    let data;
    try {
        data = JSON.parse(text);
    } catch {
    }
    if ( isBackupData(data) === false ) {
        showBackupNote(i18n.getMessage('restoreInvalidFile'));
        return;
    }
    // Restoring overwrites the current settings: ask first. The busy state is
    // lifted while the question is shown.
    dom.cl.remove(dom.body, 'busy');
    const agreed = window.confirm(i18n.getMessage('restoreConfirm'));
    dom.cl.add(dom.body, 'busy');
    if ( agreed === false ) { return; }
    try {
        const api = await import('./backup-restore.js');
        await api.restoreFromObject(data);
    } catch(reason) {
        console.error(reason);
        showBackupNote(i18n.getMessage('restoreFailed'));
    }
}

async function resetSettings() {
    showBackupNote();
    try {
        const api = await import('./backup-restore.js');
        await api.restoreFromObject({});
    } catch(reason) {
        console.error(reason);
        showBackupNote(i18n.getMessage('restoreFailed'));
    }
}

bindBackupCard(qs$('section[data-pane="settings"] .backupCard'), {
    busy: true,
    resetConfirm: i18n.getMessage('resetToDefaultConfirm'),
    onBackup: backupSettings,
    onRestore: restoreSettings,
    onReset: resetSettings,
});

/******************************************************************************/

// Each switch sends its state to the background as one message
const switchMessages = {
    '#autoReload': 'setAutoReload',
    '#showBlockedCount': 'setShowBlockedCount',
    '#strictBlockMode': 'setStrictBlockMode',
    '#popupBlockMode': 'setPopupBlockMode',
    '#notificationPromptDisabled': 'setNotificationPromptDisabled',
};
for ( const [ selector, what ] of Object.entries(switchMessages) ) {
    dom.on(`${selector} input[type="checkbox"]`, 'change', ev => {
        sendMessage({ what, state: ev.target.checked });
    });
}

dom.on('#developerMode input[type="checkbox"]', 'change', ev => {
    const state = ev.target.checked;
    sendMessage({ what: 'setDeveloperMode', state });
    self.cachedRulesetData.developerMode = state;
    dom.body.dataset.develop = `${state}`;
    // Some lists are only shown in developer mode
    renderFilterLists(true);
});

/******************************************************************************/

// The values of the widgets above: a change made elsewhere is taken over and
// the widgets are drawn again
const widgetKeys = [
    'hasOmnipotence',
    'defaultFilteringMode',
    'autoReload',
    'showBlockedCount',
    'strictBlockMode',
    'popupBlockMode',
    'notificationPromptDisabled',
    'developerMode',
];

function listen() {
    const bc = new self.BroadcastChannel('uBOL');
    bc.onmessage = listen.onmessage;
}

listen.onmessage = ev => {
    const message = ev.data;
    if ( message instanceof Object === false ) { return; }
    const local = self.cachedRulesetData;
    let render = false;
    let renderLists = false;

    for ( const key of widgetKeys ) {
        if ( message[key] === undefined ) { continue; }
        if ( message[key] === local[key] ) { continue; }
        local[key] = message[key];
        render = true;
        // Some lists are only shown in developer mode
        if ( key === 'developerMode' ) {
            renderLists = true;
        }
    }

    if ( message.adminRulesets !== undefined ) {
        if ( hashFromIterable(message.adminRulesets) !== hashFromIterable(local.adminRulesets) ) {
            local.adminRulesets = message.adminRulesets;
            renderLists = true;
        }
    }

    if ( message.enabledRulesets !== undefined ) {
        local.enabledRulesets = message.enabledRulesets;
        renderLists = true;
    }

    if ( render ) {
        renderWidgets();
    }
    if ( renderLists ) {
        renderFilterLists(true);
    }
};

/******************************************************************************/

self.cachedRulesetData = {};

sendMessage({
    what: 'getOptionsPageData',
}).then(data => {
    if ( !data ) { return; }
    self.cachedRulesetData = data;
    const supports = []
    if ( data.supportsUserScripts ) {
        supports.push('user-scripts');
    }
    if ( data.supportsCompiledFilters ) {
        supports.push('compiled-filters');
    }
    dom.body.dataset.supports = supports.join(' ');
    try {
        renderAdminRules();
        renderWidgets();
    } catch(reason) {
        console.error(reason);
    } finally {
        dom.cl.remove(dom.body, 'loading');
    }
    listen();
    // The lists may have been drawn before this data arrived, without knowing
    // the developer mode: draw them again (does nothing if not drawn yet)
    renderFilterLists(true);
}).catch(reason => {
    console.error(reason);
});

/******************************************************************************/
