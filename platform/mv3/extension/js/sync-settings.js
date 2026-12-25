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
//   o/<name>   a switch of the settings page
//   l/<id>     a filter list: whether it is enabled. The lists added by URL
//              only exist where they were added
//   m/default  the default filtering mode
//   m/<host>   the filtering mode of a site
//   c/<host>   the custom filters of a site
//   s          the text of the custom filters editor
//   d          the text of the DNR rules editor

import {
    SYNC_ENABLED_KEY,
    SYNC_RETRY_KEY,
    SettingsSync,
    mergeLines,
    sameValue,
} from './shared/settings-sync.js';

import {
    addImportedLists,
    getImportedLists,
} from './imported-lists.js';

import {
    adminReadEx,
    getAdminLockedSettings,
    getAdminRulesets,
} from './admin.js';

import {
    browser,
    localRead, localRemove, localWrite,
    runtime,
    webextFlavor,
} from './ext.js';

import {
    defaultConfig,
    rulesetConfig,
} from './config.js';

import {
    defaultFilteringModes,
    getFilteringModeDetails,
} from './mode-manager.js';

import {
    getAllCustomFilters,
    getSandboxFilters,
    setCustomFilters,
} from './filter-manager.js';

import {
    getEnabledRulesets,
    getRulesetDetails,
} from './ruleset-manager.js';

import { broadcastMessage } from './utils.js';
import { hasBroadHostPermissions } from './ext-utils.js';
import { registerContentScripts } from './scripting-manager.js';
import { supportsOffscreenDocument } from './ext-offscreen.js';
import { ubolLog } from './debug.js';

/******************************************************************************/

const MODE_NAMES = [ 'none', 'basic', 'optimal', 'complete' ];

const SWITCH_MESSAGES = {
    autoReload: 'setAutoReload',
    showBlockedCount: 'setShowBlockedCount',
    strictBlockMode: 'setStrictBlockMode',
    popupBlockMode: 'setPopupBlockMode',
    notificationPromptDisabled: 'setNotificationPromptDisabled',
    developerMode: 'setDeveloperMode',
};

// The keys of the local storage where the items are
const reWatched = /^(?:rulesetConfig|rulesets\.imported|filteringModeDetails|sandboxFilters|userDnrRules|permissions\.hostnames|admin\..+|site\..+)$/;

const isListURL = id => /^[a-z-]+:\/\/\S+$/.test(id);
const isText = a => typeof a === 'string' && a.trim() !== '';

/******************************************************************************/

async function getMaskedItems() {
    const [
        lockedSettings,
        adminRulesets,
        adminRulesetTokens,
        noFiltering,
        disabledFeatures,
        hasOmnipotence,
    ] = await Promise.all([
        getAdminLockedSettings(),
        getAdminRulesets(),
        adminReadEx('rulesets'),
        adminReadEx('noFiltering'),
        adminReadEx('disabledFeatures'),
        hasBroadHostPermissions(),
    ]);
    const locked = new Set(lockedSettings);
    const lists = new Set(adminRulesets.map(a => a.slice(1)));
    const allLists = Array.isArray(adminRulesetTokens) &&
        adminRulesetTokens.includes('-*');
    const sites = Array.isArray(noFiltering)
        ? noFiltering.map(a => a.startsWith('-') ? a.slice(1) : a)
        : [];
    const forbidden = Array.isArray(disabledFeatures) ? disabledFeatures : [];
    // The modes depend on the permissions when these are not granted for all
    // the sites
    const allModes = hasOmnipotence !== true || sites.includes('*') ||
        forbidden.includes('filteringMode');
    return id => {
        const name = id.slice(2);
        switch ( id.charAt(0) ) {
        case 'o':
            if ( name === 'developerMode' ) { return forbidden.includes('develop'); }
            return locked.has(name);
        case 'l':
            if ( lists.has(name) ) { return true; }
            if ( isListURL(name) === false ) { return false; }
            return allLists || supportsOffscreenDocument !== true;
        case 'm':
            if ( allModes ) { return true; }
            if ( name === 'default' ) { return locked.has('defaultFiltering'); }
            return sites.some(a => name === a || name.endsWith(`.${a}`));
        case 'd':
            return forbidden.includes('develop');
        default:
            return false;
        }
    };
}

/******************************************************************************/

// Read from the storage: the service worker of the private windows may have
// changed the settings
async function readModes() {
    return await localRead('filteringModeDetails') ?? defaultFilteringModes;
}

async function read() {
    const [
        masked,
        config,
        rulesetDetails,
        enabledRulesets,
        importedLists,
        modes,
        customFilters,
        sandboxFilters,
        dnrRules,
    ] = await Promise.all([
        getMaskedItems(),
        localRead('rulesetConfig'),
        getRulesetDetails(),
        getEnabledRulesets(),
        getImportedLists(),
        readModes(),
        getAllCustomFilters(),
        getSandboxFilters(),
        localRead('userDnrRules'),
    ]);
    const items = {};
    for ( const name of Object.keys(SWITCH_MESSAGES) ) {
        items[`o/${name}`] = (config ?? rulesetConfig)[name] ?? defaultConfig[name];
    }
    const enabled = new Set(enabledRulesets);
    for ( const id of rulesetDetails.keys() ) {
        if ( isListURL(id) ) { continue; }
        items[`l/${id}`] = enabled.has(id);
    }
    for ( const { id } of importedLists ) {
        items[`l/${id}`] = enabled.has(id);
    }
    items['m/default'] = 1;
    MODE_NAMES.forEach((name, level) => {
        for ( const hostname of modes[name] ?? [] ) {
            items[hostname === 'all-urls' ? 'm/default' : `m/${hostname}`] = level;
        }
    });
    for ( const [ hostname, selectors ] of customFilters ) {
        if ( selectors.length === 0 ) { continue; }
        items[`c/${hostname}`] = selectors.toSorted();
    }
    if ( isText(sandboxFilters) ) { items.s = sandboxFilters.trim(); }
    if ( isText(dnrRules) ) { items.d = dnrRules.trim(); }
    return { items, masked };
}

/******************************************************************************/

const isFixed = id =>
    id.startsWith('o/') || id === 'm/default' ||
    id.startsWith('l/') && isListURL(id.slice(2)) === false;

function accepts(id, value) {
    const name = id.slice(2);
    if ( id === 's' || id === 'd' ) {
        return value === null || isText(value);
    }
    if ( name === '' ) { return false; }
    if ( value === null ) { return isFixed(id) === false && /^[lmc]\//.test(id); }
    switch ( id.slice(0, 2) ) {
    case 'o/':
        return Object.hasOwn(SWITCH_MESSAGES, name) && typeof value === 'boolean';
    case 'l/':
        return typeof value === 'boolean';
    case 'm/':
        return Number.isInteger(value) && MODE_NAMES[value] !== undefined && /[\s/]/.test(name) === false;
    case 'c/':
        return Array.isArray(value) && value.length !== 0 &&
            value.every(a => isText(a)) && /[\s/]/.test(name) === false;
    default:
        return false;
    }
}

// What the user wrote is never lost when a device joins
function merge(id, local, remote) {
    if ( id === 's' ) { return mergeLines(local, remote); }
    if ( id === 'd' ) {
        const blocksOf = text => (text ?? '').split(/^---[^\S\n]*$/m)
            .map(a => a.replace(/^\n+/, '').trimEnd())
            .filter(a => a !== '');
        const blocks = blocksOf(remote);
        const added = blocksOf(local).filter(a => blocks.includes(a) === false);
        return added.length !== 0
            ? blocks.concat(added).join('\n---\n')
            : undefined;
    }
    if ( id.startsWith('c/') ) {
        return Array.from(new Set([ ...remote ?? [], ...local ])).sort();
    }
}

/******************************************************************************/

async function applyLists(changes, dispatch) {
    const [ rulesetDetails, importedLists ] = await Promise.all([
        getRulesetDetails(),
        getImportedLists(),
    ]);
    const known = new Set(importedLists.map(a => a.id));
    const states = [];
    const toAdd = [];
    const toRemove = [];
    for ( const [ id, value ] of changes ) {
        states.push([ id, value === true ]);
        if ( value === null ) {
            toRemove.push(id);
        } else if ( isListURL(id) && known.has(id) === false ) {
            const { name, homeURL } = rulesetDetails.get(id) ?? {};
            toAdd.push({ url: id, name, homeURL });
        }
    }
    if ( toAdd.length !== 0 ) {
        await addImportedLists(toAdd);
    }
    return dispatch({
        what: 'changeRulesets',
        states,
        toRemove: toRemove.length !== 0 ? toRemove : undefined,
    });
}

async function applyModes(changes, dispatch) {
    const before = await readModes();
    const modes = MODE_NAMES.map(name => new Set(before[name]));
    for ( const [ name, value ] of changes ) {
        const hostname = name === 'default' ? 'all-urls' : name;
        modes.forEach(a => a.delete(hostname));
        if ( value === null ) { continue; }
        modes[value].add(hostname);
    }
    const response = await dispatch({
        what: 'setFilteringModeDetails',
        modes: Object.fromEntries(
            MODE_NAMES.map((name, i) => [ name, Array.from(modes[i]) ])
        ),
    });
    broadcastMessage({ filteringModeDetails: await getFilteringModeDetails(true) });
    return response;
}

async function applyCustomFilters(changes) {
    for ( const [ hostname, selectors ] of changes ) {
        await setCustomFilters(hostname, selectors ?? []);
    }
    await registerContentScripts();
}

async function applyDnrRules(text, dispatch) {
    // The registered rules no longer match, until they are updated
    await localRemove('userDnrRuleDroppedCount');
    await (text !== null
        ? localWrite('userDnrRules', text)
        : localRemove('userDnrRules')
    );
    return dispatch({ what: 'updateUserDnrRules' });
}

async function apply(changes, dispatch) {
    const entriesOf = kind => Object.entries(changes)
        .filter(([ id ]) => id.startsWith(`${kind}/`))
        .map(([ id, value ]) => [ id.slice(2), value ]);
    // A failure must not prevent the other changes. The caller finds out what
    // could not be applied.
    const attempt = async op => {
        try {
            const response = await op();
            if ( response?.error ) { ubolLog(`Sync/${response.error}`); }
        } catch(reason) {
            ubolLog(`Sync/${reason}`);
        }
    };
    if ( changes.d !== undefined ) {
        await attempt(( ) => applyDnrRules(changes.d, dispatch));
    }
    for ( const [ name, state ] of entriesOf('o') ) {
        await attempt(( ) => dispatch({ what: SWITCH_MESSAGES[name], state }));
    }
    const lists = entriesOf('l');
    if ( lists.length !== 0 ) {
        await attempt(( ) => applyLists(lists, dispatch));
    }
    const modes = entriesOf('m');
    if ( modes.length !== 0 ) {
        await attempt(( ) => applyModes(modes, dispatch));
    }
    const customFilters = entriesOf('c');
    if ( customFilters.length !== 0 ) {
        await attempt(( ) => applyCustomFilters(customFilters));
    }
    if ( changes.s !== undefined ) {
        await attempt(( ) =>
            dispatch({ what: 'setSandboxFilters', text: changes.s ?? '' })
        );
    }
}

/******************************************************************************/

// `dispatch` executes a message as if sent by the dashboard. `ready` resolves
// once the extension is initialized, to whether the browser just started.
export function startSettingsSync(dispatch, ready) {
    // Safari has the API, but synchronizes nothing
    if ( webextFlavor === 'safari' ) { return; }
    if ( browser.storage?.sync === undefined ) { return; }
    // The storage is shared with the service worker of the private windows:
    // only one of the two must synchronize
    if ( browser.extension?.inIncognitoContext ) { return; }

    const sync = new SettingsSync({
        adapter: {
            read,
            isFixed,
            accepts,
            merge,
            apply: changes => apply(changes, dispatch),
            // The mode of a site may be implied by the one of a broader site
            isExact: id => id.startsWith('m/') === false || id === 'm/default',
        },
        local: browser.storage.local,
        sync: browser.storage.sync,
        version: runtime.getManifest().version,
        log: ubolLog,
    });
    sync.start(ready);

    // One listener per area: what is written in the session storage must not
    // start the service worker
    browser.storage.local.onChanged.addListener(changes => {
        if ( changes[SYNC_ENABLED_KEY] ) {
            sync.toggle(changes[SYNC_ENABLED_KEY].newValue === true);
        }
        if ( changes[SYNC_RETRY_KEY] ) {
            sync.retry();
        }
        // Firefox also reports what was written again with the same value
        const changed = Object.entries(changes).some(([ key, change ]) =>
            reWatched.test(key) &&
            sameValue(change.oldValue, change.newValue) === false
        );
        if ( changed ) { sync.onLocalChange(); }
    });
    browser.storage.sync.onChanged.addListener(changes => {
        sync.onRemoteChange(changes);
    });
}

/******************************************************************************/
