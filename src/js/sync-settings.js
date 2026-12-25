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

// What is synchronized by this edition, and how. How the devices agree with one
// another is in shared/settings-sync.js.
//
// The items:
//   o/<name>       a user setting
//   h/<name>       an advanced setting
//   l/<asset key>  a filter list: whether it is enabled. The lists added by URL
//                  only exist where they were added
//   t/<directive>  a trusted site
//   r/<rule>       a permanent rule: its action, the last word of the rule
//   f              the text of "My filters"

/* global browser */

import {
    SYNC_ENABLED_KEY,
    SYNC_RETRY_KEY,
    SYNC_STATE_KEY,
    SYNC_STATUS_KEY,
    SettingsSync,
    mergeLines,
} from './shared/settings-sync.js';

import {
    broadcast,
    filteringBehaviorChanged,
    onBroadcast,
} from './broadcast.js';

import {
    permanentFirewall,
    permanentSwitches,
    permanentURLFiltering,
    sessionFirewall,
    sessionSwitches,
    sessionURLFiltering,
} from './filtering-engines.js';

import { TrustedSiteParser } from './trusted-sites.js';
import cosmeticFilteringEngine from './cosmetic-filtering.js';
import { ubolog } from './console.js';
import webext from './webext.js';
import µb from './background.js';

/******************************************************************************/

// How the windows of this device look, or stored as other items
const localUserSettings = new Set([
    'cloudStorageEnabled',
    'externalLists',
    'firewallPaneMinimized',
    'importedLists',
    'popupPanelSections',
]);

// Settings to investigate an issue on one device
const reLocalHiddenSettings = /^(?:cacheStorage|debug|consoleLogLevel$|modifyWebextFlavor$)/;

// The filters must be compiled again
const compilingUserSettings = [
    'ignoreGenericCosmeticFilters',
    'parseAllABPHideFilters',
    'userFiltersTrusted',
];

const isListURL = id => /^[a-z-]+:\/\/\S+$/.test(id);
const isText = a => typeof a === 'string' && a.trim() !== '';

/******************************************************************************/

// What the administrator sets again whenever the browser starts
async function getAdminKinds() {
    const kinds = new Set();
    const directives = new Set();
    const store = await vAPI.adminStorage.get([
        'adminSettings', 'toAdd', 'toOverwrite', 'userSettings',
    ]);
    const { adminSettings, toAdd, toOverwrite, userSettings } = store ?? {};
    const names = new Set(Array.isArray(userSettings)
        ? userSettings.map(a => a?.[0])
        : []
    );
    let data = adminSettings;
    if ( typeof data === 'string' && data !== '' ) {
        try { data = JSON.parse(data); } catch { }
    }
    if ( data instanceof Object ) {
        if ( data.userSettings ) {
            kinds.add('o');
            // Set the lists added by URL
            for ( const name of [ 'externalLists', 'importedLists' ] ) {
                if ( Object.hasOwn(data.userSettings, name) ) { names.add(name); }
            }
        }
        if ( data.hiddenSettings || data.hiddenSettingsString ) { kinds.add('h'); }
        if ( data.selectedFilterLists ) { kinds.add('l'); }
        if ( data.whitelist || data.netWhitelist ) { kinds.add('t'); }
        if (
            data.dynamicFilteringString || data.urlFilteringString ||
            data.hostnameSwitchesString
        ) {
            kinds.add('r');
        }
        if ( data.userFilters ) { kinds.add('f'); }
    }
    if ( toOverwrite?.filterLists?.length ) { kinds.add('l'); }
    if ( toOverwrite?.trustedSiteDirectives?.length ) { kinds.add('t'); }
    if ( toOverwrite?.filters ) { kinds.add('f'); }
    if ( Array.isArray(toAdd?.trustedSiteDirectives) ) {
        toAdd.trustedSiteDirectives.forEach(a => directives.add(a));
    }
    return { kinds, directives, names };
}

let adminKindsPromise;

/******************************************************************************/

const syncedUserSettings = ( ) => Object.keys(µb.userSettingsDefault)
    .filter(a => localUserSettings.has(a) === false);

const syncedHiddenSettings = ( ) => Object.keys(µb.hiddenSettingsDefault)
    .filter(a => reLocalHiddenSettings.test(a) === false);

const permanentRules = ( ) => [
    ...permanentFirewall.toArray(),
    ...permanentSwitches.toArray(),
    ...permanentURLFiltering.toArray(),
];

async function read() {
    adminKindsPromise ??= getAdminKinds();
    const [ admin, userFilters ] = await Promise.all([
        adminKindsPromise,
        µb.loadUserFilters(),
    ]);
    const items = {};
    for ( const name of syncedUserSettings() ) {
        items[`o/${name}`] = µb.userSettings[name];
    }
    for ( const name of syncedHiddenSettings() ) {
        items[`h/${name}`] = µb.hiddenSettings[name];
    }
    const selected = new Set(µb.selectedFilterLists);
    const imported = new Set(µb.userSettings.importedLists);
    for ( const [ key, entry ] of Object.entries(µb.availableFilterLists) ) {
        if ( isListURL(key) ) { continue; }
        if ( entry.content !== undefined && entry.content !== 'filters' ) { continue; }
        items[`l/${key}`] = selected.has(key);
    }
    for ( const url of imported ) {
        items[`l/${url}`] = selected.has(url);
    }
    for ( const line of µb.trustedSites.toLines() ) {
        if ( µb.defaultTrustedSiteDirectives.includes(line) ) { continue; }
        items[`t/${line}`] = true;
    }
    for ( const rule of permanentRules() ) {
        const pos = rule.lastIndexOf(' ');
        items[`r/${rule.slice(0, pos)}`] = rule.slice(pos + 1);
    }
    const unreadable = Boolean(userFilters.error);
    if ( unreadable === false && isText(userFilters.content) ) {
        items.f = userFilters.content.trim();
    }
    const masked = id => {
        const kind = id.charAt(0);
        const name = id.slice(2);
        if ( admin.kinds.has(kind) ) { return true; }
        if ( kind === 'o' ) { return admin.names.has(name); }
        if ( kind === 'l' ) {
            return isListURL(name) && (
                admin.names.has('externalLists') || admin.names.has('importedLists')
            );
        }
        if ( kind === 'h' ) { return Object.hasOwn(µb.hiddenSettingsAdmin, name); }
        if ( kind === 't' ) {
            return admin.directives.has(name) ||
                µb.defaultTrustedSiteDirectives.includes(name);
        }
        return kind === 'f' && unreadable;
    };
    return { items, masked };
}

/******************************************************************************/

const isFixed = id =>
    id.startsWith('o/') || id.startsWith('h/') ||
    id.startsWith('l/') && isListURL(id.slice(2)) === false;

const enginesOfRule = parts => [
    [ permanentFirewall, sessionFirewall ],
    [ permanentSwitches, sessionSwitches ],
    [ permanentURLFiltering, sessionURLFiltering ],
].find(([ engine ]) => engine.validateRuleParts(parts.slice()) !== undefined);

function accepts(id, value) {
    if ( id === 'f' ) { return value === null || isText(value); }
    const name = id.slice(2);
    if ( name === '' ) { return false; }
    if ( value === null ) { return isFixed(id) === false && /^[ltr]\//.test(id); }
    const isLike = defaults => Object.hasOwn(defaults, name) &&
        typeof value === typeof defaults[name];
    switch ( id.slice(0, 2) ) {
    case 'o/':
        return isLike(µb.userSettingsDefault) && localUserSettings.has(name) === false;
    case 'h/':
        return isLike(µb.hiddenSettingsDefault) &&
            reLocalHiddenSettings.test(name) === false;
    case 'l/':
        return typeof value === 'boolean';
    case 't/':
        return value === true && TrustedSiteParser.fromLine(name)?.directive === name;
    case 'r/':
        return typeof value === 'string' && /^\S+$/.test(value) &&
            enginesOfRule([ ...name.split(' '), value ]) !== undefined;
    default:
        return false;
    }
}

// What the user wrote is never lost when a device joins
const merge = (id, local, remote) =>
    id === 'f' ? mergeLines(local, remote) : undefined;

/******************************************************************************/

function applyUserSettings(changes) {
    for ( const [ name, value ] of changes ) {
        if ( name.startsWith('uiAccentCustom') ) {
            // Built again by the next page opened
            µb.uiAccentStylesheet = '';
        }
        µb.changeUserSettings(name, value);
    }
}

function applyLists(changes) {
    const { userSettings } = µb;
    const imported = new Set(userSettings.importedLists);
    const states = [];
    const toRemove = [];
    for ( const [ id, value ] of changes ) {
        if ( value === null ) {
            toRemove.push(id);
            continue;
        }
        if ( isListURL(id) ) { imported.add(id); }
        states.push([ id, value ]);
    }
    if ( imported.size !== userSettings.importedLists.length ) {
        userSettings.importedLists = Array.from(imported).sort();
        µb.saveUserSettings();
    }
    µb.applyFilterListSelection({ states, toRemove });
}

function applyTrustedSites(changes) {
    const lines = new Set(µb.trustedSites.toLines());
    for ( const [ line, value ] of changes ) {
        if ( value === null ) {
            lines.delete(line);
        } else {
            lines.add(line);
        }
    }
    µb.trustedSites.fromLines(Array.from(lines));
    µb.saveWhitelist();
}

function applyRules(changes) {
    const before = new Map(permanentRules().map(rule => {
        const pos = rule.lastIndexOf(' ');
        return [ rule.slice(0, pos), rule.slice(pos + 1) ];
    }));
    for ( const [ rule, value ] of changes ) {
        const action = value ?? before.get(rule);
        if ( action === undefined ) { continue; }
        const parts = [ ...rule.split(' '), action ];
        // As in "My rules", the change is effective at once
        for ( const engine of enginesOfRule(parts) ?? [] ) {
            if ( value === null ) {
                engine.removeFromRuleParts(parts.slice());
            } else {
                engine.addFromRuleParts(parts.slice());
            }
        }
    }
    µb.savePermanentFirewallRules();
    µb.saveHostnameSwitches();
    µb.savePermanentURLFilteringRules();
    cosmeticFilteringEngine.removeFromSelectorCache('*');
}

async function apply(changes) {
    const entriesOf = kind => Object.entries(changes)
        .filter(([ id ]) => id.startsWith(`${kind}/`))
        .map(([ id, value ]) => [ id.slice(2), value ]);
    let mustLoadLists = false;
    const userSettings = entriesOf('o');
    if ( userSettings.length !== 0 ) {
        applyUserSettings(userSettings);
        if ( userSettings.some(a => compilingUserSettings.includes(a[0])) ) {
            µb.removeCompiledFilterList(µb.userFiltersPath);
            mustLoadLists = true;
        }
    }
    const hiddenSettings = entriesOf('h');
    if ( hiddenSettings.length !== 0 ) {
        µb.changeHiddenSettings({
            ...µb.hiddenSettings,
            ...Object.fromEntries(hiddenSettings),
        });
    }
    const trustedSites = entriesOf('t');
    if ( trustedSites.length !== 0 ) {
        applyTrustedSites(trustedSites);
    }
    const rules = entriesOf('r');
    if ( rules.length !== 0 ) {
        applyRules(rules);
    }
    if ( trustedSites.length !== 0 || rules.length !== 0 ) {
        filteringBehaviorChanged();
    }
    const lists = entriesOf('l');
    if ( lists.length !== 0 ) {
        applyLists(lists);
        mustLoadLists = true;
    }
    if ( changes.f !== undefined ) {
        await µb.saveUserFilters(changes.f ?? '');
        mustLoadLists = true;
    }
    // For the pages of the dashboard which are open
    broadcast({ what: 'settingsSynced' });
    if ( mustLoadLists === false ) { return; }
    await µb.loadFilterLists();
    broadcast({ what: 'userFiltersUpdated' });
}

/******************************************************************************/

const localKeys = [ SYNC_ENABLED_KEY, SYNC_STATE_KEY, SYNC_STATUS_KEY ];

const settingsSync = webext.storage.sync instanceof Object
    ? new SettingsSync({
        adapter: { read, isFixed, accepts, merge, apply, isExact: ( ) => true },
        local: webext.storage.local,
        sync: webext.storage.sync,
        version: vAPI.app.version,
        log: ubolog,
        onStatus: ( ) => { broadcast({ what: 'settingsSyncChanged' }); },
    })
    : undefined;

// To be called once all is loaded
export function startSettingsSync() {
    if ( settingsSync === undefined ) { return; }
    settingsSync.start(true);

    const watched = new Set([
        ...syncedUserSettings(),
        'dynamicFilteringString',
        'hiddenSettings',
        'hostnameSwitchesString',
        'importedLists',
        'netWhitelist',
        'selectedFilterLists',
        'urlFilteringString',
    ]);
    browser.storage.onChanged.addListener((changes, area) => {
        if ( area === 'sync' ) {
            return settingsSync.onRemoteChange(changes);
        }
        if ( area !== 'local' ) { return; }
        if ( changes[SYNC_ENABLED_KEY] ) {
            settingsSync.toggle(changes[SYNC_ENABLED_KEY].newValue === true);
        }
        if ( changes[SYNC_RETRY_KEY] ) {
            settingsSync.retry();
        }
        if ( Object.keys(changes).some(a => watched.has(a)) ) {
            settingsSync.onLocalChange();
        }
    });
    // Not in the same storage
    onBroadcast(msg => {
        if ( msg.what !== 'userFiltersSaved' ) { return; }
        settingsSync.onLocalChange();
    });
}

export async function getSettingsSync() {
    const bin = await vAPI.storage.get([ SYNC_ENABLED_KEY, SYNC_STATUS_KEY ]);
    return {
        supported: settingsSync !== undefined,
        enabled: bin?.[SYNC_ENABLED_KEY] === true,
        state: bin?.[SYNC_STATUS_KEY]?.state,
    };
}

export function setSettingsSync(enabled) {
    return vAPI.storage.set({ [SYNC_ENABLED_KEY]: enabled });
}

export function retrySettingsSync() {
    return vAPI.storage.set({ [SYNC_RETRY_KEY]: Date.now() });
}

// Before the storage is cleared, which also turns the synchronization off. The
// function returned puts it back as it was.
export async function suspendSettingsSync() {
    await settingsSync?.suspend();
    const bin = await vAPI.storage.get(localKeys);
    return ( ) => vAPI.storage.set(bin ?? {});
}

/******************************************************************************/
