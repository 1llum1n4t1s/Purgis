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
import { downloadText, openFilePicker, readFileAsText } from './shared/file-io.js';
import { hashFromIterable } from './dashboard.js';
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
    }

    {
        const input = qs$('#popupBlockMode input[type="checkbox"]');
        input.checked = data.popupBlockMode;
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
    const list = qs$('#siteModes .siteModeList');
    list.textContent = '';
    for ( const { hostname, level } of sites ) {
        const item = document.createElement('li');
        const name = document.createElement('span');
        name.className = 'siteName';
        name.textContent = hostname;
        const mode = document.createElement('span');
        mode.className = 'siteMode';
        mode.textContent = i18n.getMessage(`filteringMode${level}Name`);
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.hostname = hostname;
        button.textContent = i18n.getMessage('siteModeResetButton');
        button.setAttribute('aria-label',
            i18n.getMessage('siteModeResetLabel').replace('{{hostname}}', hostname)
        );
        item.append(name, mode, button);
        list.append(item);
    }
    dom.cl.toggle('#siteModes', 'isEmpty', sites.length === 0);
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
    const hostname = ev.target.dataset.hostname;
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

async function restoreSettings() {
    const promise = new Promise(resolve => {
        const input = qs$('section[data-pane="settings"] input[type="file"]');
        input.onchange = ev => {
            dom.cl.add(dom.body, 'busy');
            input.onchange = null;
            const file = ev.target.files[0];
            if ( file === undefined || file.name === '' ) { return resolve(); }
            readFileAsText(file).then(text => {
                if ( text === undefined ) { return resolve(); }
                let data;
                try {
                    data = JSON.parse(text);
                } catch {
                }
                if ( data instanceof Object === false ) { return resolve(); }
                import('./backup-restore.js').then(api => {
                    resolve(api.restoreFromObject(data));
                });
            });
        };
        input.oncancel = ( ) => {
            resolve();
        };
        openFilePicker(input);
    });
    await promise;
    dom.cl.remove(dom.body, 'busy');
}

async function resetSettings() {
    const response = self.confirm(i18n.getMessage('resetToDefaultConfirm'));
    if ( response !== true ) { return; }
    dom.cl.add(dom.body, 'busy');
    const api = await import('./backup-restore.js');
    await api.restoreFromObject({});
    dom.cl.remove(dom.body, 'busy');
}

/******************************************************************************/

dom.on('#autoReload input[type="checkbox"]', 'change', ev => {
    sendMessage({
        what: 'setAutoReload',
        state: ev.target.checked,
    });
});

dom.on('#showBlockedCount input[type="checkbox"]', 'change', ev => {
    sendMessage({
        what: 'setShowBlockedCount',
        state: ev.target.checked,
    });
});

dom.on('#strictBlockMode input[type="checkbox"]', 'change', ev => {
    sendMessage({
        what: 'setStrictBlockMode',
        state: ev.target.checked,
    });
});

dom.on('#popupBlockMode input[type="checkbox"]', 'change', ev => {
    sendMessage({
        what: 'setPopupBlockMode',
        state: ev.target.checked,
    });
});

dom.on('#developerMode input[type="checkbox"]', 'change', ev => {
    const state = ev.target.checked;
    sendMessage({ what: 'setDeveloperMode', state });
    dom.body.dataset.develop = `${state}`;
});

dom.on('section[data-pane="settings"] button:has([data-i18n="backupButton"])', 'click', ( ) => {
    backupSettings();
});

dom.on('section[data-pane="settings"] button:has([data-i18n="restoreButton"])', 'click', ( ) => {
    restoreSettings();
});

dom.on('section[data-pane="settings"] button:has([data-i18n="resetToDefaultButton"])', 'click', ( ) => {
    resetSettings();
});

/******************************************************************************/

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

    if ( message.hasOmnipotence !== undefined ) {
        if ( message.hasOmnipotence !== local.hasOmnipotence ) {
            local.hasOmnipotence = message.hasOmnipotence;
            render = true;
        }
    }

    if ( message.defaultFilteringMode !== undefined ) {
        if ( message.defaultFilteringMode !== local.defaultFilteringMode ) {
            local.defaultFilteringMode = message.defaultFilteringMode;
            render = true;
        }
    }

    if ( message.autoReload !== undefined ) {
        if ( message.autoReload !== local.autoReload ) {
            local.autoReload = message.autoReload;
            render = true;
        }
    }

    if ( message.showBlockedCount !== undefined ) {
        if ( message.showBlockedCount !== local.showBlockedCount ) {
            local.showBlockedCount = message.showBlockedCount;
            render = true;
        }
    }

    if ( message.strictBlockMode !== undefined ) {
        if ( message.strictBlockMode !== local.strictBlockMode ) {
            local.strictBlockMode = message.strictBlockMode;
            render = true;
        }
    }

    if ( message.popupBlockMode !== undefined ) {
        if ( message.popupBlockMode !== local.popupBlockMode ) {
            local.popupBlockMode = message.popupBlockMode;
            render = true;
        }
    }

    if ( message.developerMode !== undefined ) {
        if ( message.developerMode !== local.developerMode ) {
            local.developerMode = message.developerMode;
            render = true;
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
}).catch(reason => {
    console.error(reason);
});

/******************************************************************************/
