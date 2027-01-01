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

import {
    MODE_BASIC,
    MODE_OPTIMAL,
    defaultFilteringModes,
    getDefaultFilteringMode,
    getFilteringMode,
    getFilteringModeDetails,
    persistHostPermissions,
    setDefaultFilteringMode,
    setFilteringMode,
    setFilteringModeDetails,
    syncWithBrowserPermissions,
} from './mode-manager.js';

import {
    addCustomFilters,
    customFiltersFromHostname,
    getAllCustomFilters,
    getSandboxFilters,
    hasCustomFilters,
    injectCustomFilters,
    moveManagedCustomScriptlets,
    removeAllCustomFilters,
    removeCustomFilters,
    setSandboxFilters,
    startCustomFilters,
    terminateCustomFilters,
} from './filter-manager.js';

import {
    addImportedLists,
    getEnabledImportedLists,
    getFailedImportedLists,
    getImportedLists,
    getMissingImportedLists,
    removeImportedLists,
    rescheduleImportedListsUpdate,
    updateImportedLists,
} from './imported-lists.js';

import {
    adminReadEx,
    getAdminLockedSettings,
    getAdminRulesets,
    loadAdminConfig,
    setRulesetsApplier,
} from './admin.js';

import {
    broadcastMessage,
    hostnameFromMatch,
    hostnamesFromMatches,
    intFromVersion,
} from './utils.js';

import {
    browser,
    localRead, localRemove, localWrite,
    runtime,
    sessionAccessLevel,
    supportsUserScripts,
    webextFlavor,
} from './ext.js';

import {
    defaultConfig,
    loadRulesetConfig,
    process,
    rulesetConfig,
    saveRulesetConfig,
} from './config.js';

import {
    enableRulesets,
    excludeFromStrictBlock,
    getDefaultRulesetsFromEnv,
    getEffectiveUserRules,
    getEnabledRulesets,
    getEnabledRulesetsDetails,
    getRulesetDetails,
    getRulesetRules,
    patchDefaultRulesets,
    setStrictBlockMode,
    updateDynamicAndSessionRules,
    updateSessionRules,
    updateUserRules,
} from './ruleset-manager.js';

import { getBlockStats, startBlockStats } from './block-stats.js';

import {
    getConsoleOutput,
    getMatchedRules,
    isSideloaded,
    toggleDeveloperMode,
    ubolErr,
    ubolLog,
} from './debug.js';

import {
    getRegisteredContentScripts,
    pruneCSSCache,
    registerContentScripts,
} from './scripting-manager.js';

import {
    gotoURL,
    hasBroadHostPermissions,
} from './ext-utils.js';

import {
    injectPreventPopup,
    setPopupBlockMode,
} from './prevent-popup.js';

import {
    processDueJobs,
    resetJobsAlarm,
} from './alarms.js';

import {
    registerUserScripts,
    updateCompiledFilters,
} from './compiled-filters.js';

import { deferredTasks } from './deferred-tasks.js';
import { dnr } from './ext-compat.js';
import { getListOverlaps } from './list-overlaps.js';
import { setNotificationPromptDisabled } from './prevent-notification-prompt.js';
import { startSettingsSync } from './sync-settings.js';
import { supportsOffscreenDocument } from './ext-offscreen.js';
import { toggleToolbarIcon } from './action.js';

/******************************************************************************/

const UBOL_ORIGIN = runtime.getURL('').replace(/\/$/, '').toLowerCase();
const canShowBlockedCount = typeof dnr.setExtensionActionOptions === 'function';

let pendingPermissionRequest;

/******************************************************************************/

function getCurrentVersion() {
    return runtime.getManifest().version;
}

/******************************************************************************/

async function reloadTab(tabId, url = '') {
    return new Promise(resolve => {
        self.setTimeout(( ) => {
            if ( url !== '' ) {
                browser.tabs.update(tabId, { url });
            } else {
                browser.tabs.reload(tabId);
            }
            resolve();
        }, 437);
    });
}

// When a new host permission is granted through the popup panel
async function onPermissionGrantedThruExtension(details, origins) {
    await persistHostPermissions();
    const defaultMode = await getDefaultFilteringMode();
    if ( defaultMode >= MODE_OPTIMAL ) { return; }
    if ( Array.isArray(origins) === false ) { return; }
    const hostnames = hostnamesFromMatches(origins);
    if ( hostnames.includes(details.hostname) === false ) { return; }
    const beforeLevel = await getFilteringMode(details.hostname);
    if ( beforeLevel === details.afterLevel ) { return; }
    const afterLevel = await setFilteringMode(details.hostname, details.afterLevel, true);
    if ( afterLevel !== details.afterLevel ) { return; }
    await registerContentScripts();
    if ( rulesetConfig.autoReload !== true ) { return; }
    await reloadTab(details.tabId, details.url);
}

// When a new host permission is granted through the browser
async function onPermissionGrantedThruBrowser(origins) {
    const modified = await syncWithBrowserPermissions();
    if ( modified === false ) { return; }
    await registerContentScripts();
    if ( rulesetConfig.autoReload !== true ) { return; }
    if ( origins.length !== 1 ) { return; }
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const tabId = tabs?.[0]?.id;
    if ( typeof tabId !== 'number' || tabId === -1 ) { return; }
    const results = await browser.scripting.executeScript({
        target: { tabId, frameIds: [ 0 ] },
        func: ( ) => document.location.hostname,
    }).catch(( ) => {
    });
    const tabHostname = results?.[0]?.result;
    if ( typeof tabHostname !== 'string' ) { return; }
    const hostname = hostnameFromMatch(origins[0]);
    if ( tabHostname.endsWith(hostname) === false ) { return; }
    const pos = tabHostname.length - hostname.length;
    if ( pos !== 0 && tabHostname.charAt(pos-1) !== '.' ) { return; }
    await reloadTab(tabId);
}

// https://github.com/uBlockOrigin/uBOL-home/issues/280
async function onPermissionsAdded(permissions) {
    const details = pendingPermissionRequest;
    pendingPermissionRequest = undefined;
    const { origins = [] } = permissions;
    if ( details !== undefined ) {
        const hostnames = hostnamesFromMatches(origins);
        if ( hostnames.includes(details.hostname) ) {
            return onPermissionGrantedThruExtension(details, origins).catch(reason => {
                ubolErr(`onPermissionGrantedThruExtension/${reason}`);
            });
        }
    }
    return onPermissionGrantedThruBrowser(origins);
}

async function onPermissionsRemoved() {
    const modified = await syncWithBrowserPermissions();
    if ( modified === false ) { return false; }
    await registerContentScripts();
    return true;
}

async function onPermissionsChanged(op, permissions) {
    await isFullyInitialized;
    const promise = onPermissionsChanged.pending.then(( ) =>
        op === 'removed'
            ? onPermissionsRemoved()
            : onPermissionsAdded(permissions)
    );
    onPermissionsChanged.pending = promise.catch(reason => {
        ubolErr(`onPermissionsChanged/${reason}`);
    });
    return promise;
}
onPermissionsChanged.pending = Promise.resolve();

/******************************************************************************/

// `error`: the rules could not be updated. `dropped`: how many rules were left
// out as over the limits of the browser, which is not a failure. `missing`: how
// many enabled lists filter nothing as they could not be downloaded.
async function applyRulesets(rulesets) {
    const result = await enableRulesets(rulesets);
    const stockUpdated = result.stockUpdated ?? false;
    const importedUpdated = result.importedUpdated ?? false;
    const errors = result.error ? [ result.error ] : [];
    let { dropped } = result;
    // Even without a difference: the configuration may still name lists which
    // were removed from storage beforehand
    if ( Array.isArray(result.enabledRulesets) ) {
        rulesetConfig.enabledRulesets = result.enabledRulesets;
        await saveRulesetConfig();
    }
    // The specific cosmetic filters of imported lists are registered along
    // with those of the stock rulesets.
    if ( importedUpdated ) {
        // A failure to compile must not prevent the registration
        await updateCompiledFilters().catch(reason => {
            ubolErr(`applyRulesets/${reason}`);
            errors.push(`${reason}`);
        });
        const [ , , userRules ] = await Promise.all([
            registerContentScripts(),
            registerUserScripts(),
            updateUserRules(),
        ]);
        // Unsupported regexes are reported where the rules are edited
        if ( userRules.error ) {
            errors.push(userRules.error);
        }
        dropped = userRules.dropped;
    } else if ( stockUpdated ) {
        await registerContentScripts();
    }
    broadcastMessage({ enabledRulesets: rulesetConfig.enabledRulesets });
    // The rules left out before still are when the rules were not updated
    dropped ??= await localRead('userDnrRuleDroppedCount');
    const response = {};
    if ( errors.length !== 0 ) {
        response.error = errors.join('\n');
    }
    if ( dropped ) {
        response.dropped = dropped;
    }
    // Nothing is ever downloaded where the lists can't be compiled
    const missing = supportsOffscreenDocument === true
        ? (await getMissingImportedLists()).length
        : 0;
    if ( missing ) {
        response.missing = missing;
    }
    return response;
}

/******************************************************************************/

// The dashboard and the popup send the lists which were switched, restoring a
// backup all the lists to enable. One change is applied at a time, or the last one to finish would
// undo the others.
let rulesetsQueue = Promise.resolve();

function queueRulesetsChange(change) {
    const result = rulesetsQueue.then(change);
    rulesetsQueue = result.catch(( ) => { });
    return result;
}

// The administrator's changes are applied on top of what is on at that time
setRulesetsApplier(( ) => queueRulesetsChange(( ) =>
    applyRulesets(rulesetConfig.enabledRulesets)
));

// `states`: an array of [ id, state ]. To be called from the queue only.
async function applyRulesetStates(states) {
    const idsWith = async changes => {
        const ids = new Set(await getEnabledRulesets());
        for ( const [ id, state ] of changes ) {
            if ( state ) {
                ids.add(id);
            } else {
                ids.delete(id);
            }
        }
        return Array.from(ids);
    };
    let response = await applyRulesets(await idsWith(states));
    if ( response.error === undefined || states.length < 2 ) { return response; }
    // The browser refuses all the changes of a call when one of them is over
    // its limits: apply those left one by one, first those which make room
    const enabled = new Set(await getEnabledRulesets());
    const left = states.filter(([ id, state ]) => enabled.has(id) !== state)
        .sort((a, b) => a[1] - b[1]);
    if ( left.length === 0 ) { return response; }
    const errors = [];
    for ( const change of left ) {
        response = await applyRulesets(await idsWith([ change ]));
        if ( response.error ) { errors.push(response.error); }
    }
    if ( errors.length !== 0 ) {
        response.error = Array.from(new Set(errors)).join('\n');
    }
    return response;
}

// The switches made while another change is applied are applied together
const pendingRulesetStates = new Map();
let pendingRulesetStatesChange;

function setRulesetState(id, state) {
    pendingRulesetStates.set(id, state);
    pendingRulesetStatesChange ??= queueRulesetsChange(async ( ) => {
        const states = Array.from(pendingRulesetStates);
        pendingRulesetStates.clear();
        pendingRulesetStatesChange = undefined;
        const { error } = await applyRulesetStates(states);
        const [ on, failed ] = await Promise.all([
            getEnabledRulesets(),
            supportsOffscreenDocument === true ? getMissingImportedLists() : [],
        ]);
        return { on, failed, error: error !== undefined };
    });
    return pendingRulesetStatesChange;
}

// Lists which only matter to the developers of the extension
const developerRulesets = new Set([ 'ubol-tests' ]);

async function getPopupLists() {
    const [
        rulesetDetails,
        enabledRulesets,
        adminRulesets,
    ] = await Promise.all([
        getRulesetDetails(),
        getEnabledRulesets(),
        getAdminRulesets(),
    ]);
    const lists = [];
    for ( const ruleset of rulesetDetails.values() ) {
        const { id, group } = ruleset;
        const on = enabledRulesets.includes(id);
        if ( developerRulesets.has(id) && on === false ) {
            if ( rulesetConfig.developerMode !== true ) { continue; }
        }
        lists.push({
            key: id,
            name: ruleset.name || id,
            on,
            // As on the filter lists page of the dashboard
            group: group === 'multipurpose' ? 'misc' : group,
            descKey: ruleset.descKey,
            lang: ruleset.lang,
            langKey: ruleset.langKey,
            preferred: ruleset.preferred,
            downloadable: ruleset.downloadable,
            locked: adminRulesets.includes(`+${id}`) || adminRulesets.includes(`-${id}`),
            counted: group !== 'imported' && ruleset.downloadable !== true,
        });
    }
    return { lists, max: dnr.MAX_NUMBER_OF_ENABLED_STATIC_RULESETS };
}

/******************************************************************************/

// `force` downloads all the enabled lists, not only those due for an update
async function refreshImportedLists(force = false) {
    const nothing = { failed: [], dropped: 0, missing: 0 };
    if ( supportsOffscreenDocument !== true ) { return nothing; }
    const time = Date.now();
    const toUpdate = await updateImportedLists(force);
    if ( toUpdate.length === 0 ) { return nothing; }
    // The lists which fail keep filtering with the data downloaded before
    const errors = [];
    await updateCompiledFilters().catch(reason => {
        ubolErr(`refreshImportedLists/${reason}`);
        errors.push(`${reason}`);
    });
    const failed = await getFailedImportedLists(toUpdate, time);
    const [ , , userRules ] = await Promise.all([
        registerContentScripts(),
        registerUserScripts(),
        updateUserRules(),
    ]);
    if ( userRules.error ) {
        errors.push(userRules.error);
    }
    const response = {
        failed,
        dropped: userRules.dropped ?? 0,
        missing: (await getMissingImportedLists()).length,
    };
    if ( errors.length !== 0 ) {
        response.error = errors.join('\n');
    }
    return response;
}

/******************************************************************************/

async function setDeveloperMode(state) {
    const before = rulesetConfig.developerMode;
    rulesetConfig.developerMode = state === true;
    toggleDeveloperMode(rulesetConfig.developerMode);
    broadcastMessage({ developerMode: rulesetConfig.developerMode });
    if ( rulesetConfig.developerMode !== before ) {
        // The registered rules no longer match, until they are updated
        await localRemove('userDnrRuleDroppedCount');
    }
    await saveRulesetConfig();
    // The rules of the developer only apply in developer mode
    if ( rulesetConfig.developerMode !== before ) {
        const { error } = await updateUserRules();
        if ( error ) { return { error }; }
    }
    return rulesetConfig.developerMode;
}

/******************************************************************************/

// Chromium は「ユーザースクリプトを許可」の切り替えを知らせるイベントを出さない。
// メッセージを受けるたびに確かめ、使えるようになっていたら登録し直す。
// https://github.com/uBlockOrigin/uBOL-home/issues/751
function syncUserScriptsAvailability() {
    const available = supportsUserScripts();
    if ( available === rulesetConfig.userScripts ) { return; }
    rulesetConfig.userScripts = available;
    saveRulesetConfig();
    if ( available === false ) { return; }
    ubolLog('User scripts became available');
    registerUserScripts();
}

/******************************************************************************/

async function isAdminLockedSetting(name) {
    const locked = await getAdminLockedSettings();
    return locked.includes(name);
}

/******************************************************************************/

async function processDeferredTasks() {
    if ( deferredTasks.size === 0 ) { return; }
    const promises = [];
    if ( deferredTasks.has('registerContentScripts') ) {
        promises.push(registerContentScripts());
    }
    if ( deferredTasks.has('registerUserScripts') ) {
        promises.push(registerUserScripts());
    }
    if ( deferredTasks.has('updateUserRules') ) {
        promises.push(updateUserRules());
    }
    deferredTasks.clear();
    if ( promises.length === 0 ) { return; }
    return Promise.all(promises);
}

/******************************************************************************/

async function onMessage(request, sender) {

    const tabId = sender?.tab?.id ?? false;
    const frameId = tabId && (sender?.frameId ?? false);

    // Does not require extension to be fully initialized

    // Does not require a trusted origin.

    switch ( request.what ) {

    case 'insertCSS':
        if ( frameId === false ) { return false; }
        // https://bugs.webkit.org/show_bug.cgi?id=262491
        if ( frameId !== 0 && webextFlavor === 'safari' ) { return; }
        return browser.scripting.insertCSS({
            css: request.css,
            origin: 'USER',
            target: { tabId, frameIds: [ frameId ] },
        }).catch(reason => {
            ubolLog(`insertCSS/${reason}`);
        });

    case 'removeCSS':
        if ( frameId === false ) { return false; }
        // https://bugs.webkit.org/show_bug.cgi?id=262491
        if ( frameId !== 0 && webextFlavor === 'safari' ) { return; }
        return browser.scripting.removeCSS({
            css: request.css,
            origin: 'USER',
            target: { tabId, frameIds: [ frameId ] },
        }).catch(reason => {
            ubolLog(`removeCSS/${reason}`);
        });

    case 'injectCSSProceduralAPI':
        return browser.scripting.executeScript({
            files: [ '/js/scripting/css-procedural-api.js' ],
            target: { tabId, frameIds: [ frameId ] },
            injectImmediately: true,
        }).catch(reason => {
            ubolLog(`executeScript/${reason}`);
        });

    default:
        break;
    }

    // Requires extension to be fully initialized

    await isFullyInitialized;

    syncUserScriptsAvailability();

    // Does not require a trusted origin.

    switch ( request.what ) {

    case 'toggleToolbarIcon': {
        if ( tabId ) {
            toggleToolbarIcon(tabId);
        }
        return;
    }

    case 'injectPreventPopup':
        if ( frameId === false ) { return; }
        return injectPreventPopup(tabId, frameId, sender.url);

    case 'startCustomFilters':
        if ( frameId === false ) { return; }
        return startCustomFilters(tabId, frameId);

    case 'terminateCustomFilters':
        if ( frameId === false ) { return; }
        return terminateCustomFilters(tabId, frameId);

    case 'injectCustomFilters':
        if ( frameId === false ) { return; }
        return injectCustomFilters(tabId, frameId, request.hostname);

    case 'toolOverlayPairing': {
        if ( frameId === false ) { return; }
        const time = Date.now();
        if ( request.contentScript ) {
            const password = self.crypto.randomUUID();
            onMessage.toolOverlayPairing = { password, tabId, frameId, time };
            return { password };
        }
        const pairing = onMessage.toolOverlayPairing;
        const succeed = (time - (pairing.time ?? 0)) < 2000;
        const response = succeed ? { password: pairing.password } : undefined;
        browser.tabs.sendMessage(pairing.tabId,
            { what: 'toolOverlayPairing', succeed },
            { frameId: pairing.frameId }
        );
        return response;
    }

    default:
        break;
    }

    // Requires a trusted origin.

    // https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/runtime/MessageSender
    //   Firefox API does not set `sender.origin`
    const isTrustedOrigin = sender?.origin === undefined ||
        sender.origin.toLowerCase() === UBOL_ORIGIN;
    if ( isTrustedOrigin === false ) { return; }

    switch ( request.what ) {

    case 'applyRulesets':
        return queueRulesetsChange(( ) => applyRulesets(request.enabledRulesets));

    case 'changeRulesets': {
        return queueRulesetsChange(async ( ) => {
            const response = await applyRulesetStates(request.states);
            if ( request.toRemove ) {
                await removeImportedLists(request.toRemove);
            }
            return response;
        });
    }

    case 'setRulesetState':
        return setRulesetState(request.id, request.state === true);

    case 'getPopupLists':
        return getPopupLists();

    case 'getDisabledFeatures':
        return adminReadEx('disabledFeatures');

    case 'getDefaultConfig': {
        const rulesets = await getDefaultRulesetsFromEnv();
        return {
            autoReload: defaultConfig.autoReload,
            developerMode: defaultConfig.developerMode,
            showBlockedCount: defaultConfig.showBlockedCount,
            strictBlockMode: defaultConfig.strictBlockMode,
            popupBlockMode: defaultConfig.popupBlockMode,
            notificationPromptDisabled: defaultConfig.notificationPromptDisabled,
            rulesets,
            filteringModes: Object.assign(defaultFilteringModes),
        };
    }

    case 'getCurrentConfig':
        return rulesetConfig;

    case 'getOptionsPageData': {
        const [
            hasOmnipotence,
            defaultFilteringMode,
            rulesetDetails,
            enabledRulesets,
            adminRulesets,
            disabledFeatures,
            adminLockedSettings,
        ] = await Promise.all([
            hasBroadHostPermissions(),
            getDefaultFilteringMode(),
            getRulesetDetails(),
            getEnabledRulesets(),
            getAdminRulesets(),
            adminReadEx('disabledFeatures'),
            getAdminLockedSettings(),
        ]);
        process.firstRun = false;
        return {
            hasOmnipotence,
            defaultFilteringMode,
            enabledRulesets,
            adminRulesets,
            maxNumberOfEnabledRulesets: dnr.MAX_NUMBER_OF_ENABLED_STATIC_RULESETS,
            rulesetDetails: Array.from(rulesetDetails.values()),
            autoReload: rulesetConfig.autoReload,
            showBlockedCount: rulesetConfig.showBlockedCount,
            canShowBlockedCount,
            strictBlockMode: rulesetConfig.strictBlockMode,
            popupBlockMode: rulesetConfig.popupBlockMode,
            notificationPromptDisabled: rulesetConfig.notificationPromptDisabled,
            firstRun: process.firstRun,
            isSideloaded,
            developerMode: rulesetConfig.developerMode,
            disabledFeatures,
            adminLockedSettings,
            supportsCompiledFilters: supportsOffscreenDocument,
            supportsUserScripts: supportsUserScripts(),
        };
    }

    case 'getEnabledRulesets':
        return getEnabledRulesets();

    case 'getListOverlaps':
        return getListOverlaps();

    case 'getRulesetDetails': {
        const rulesetDetails = await getRulesetDetails();
        return Array.from(rulesetDetails.values());
    }

    case 'getEnabledRulesetsDetails':
        return getEnabledRulesetsDetails();

    case 'getRulesetRules':
        return getRulesetRules(request.id);

    case 'hasBroadHostPermissions':
        return hasBroadHostPermissions();

    case 'setAutoReload':
        rulesetConfig.autoReload = request.state && true || false;
        await saveRulesetConfig();
        broadcastMessage({ autoReload: rulesetConfig.autoReload });
        return;

    case 'setShowBlockedCount':
        if ( await isAdminLockedSetting('showBlockedCount') ) {
            broadcastMessage({ showBlockedCount: rulesetConfig.showBlockedCount });
            return;
        }
        rulesetConfig.showBlockedCount = request.state && true || false;
        if ( canShowBlockedCount ) {
            dnr.setExtensionActionOptions({
                displayActionCountAsBadgeText: rulesetConfig.showBlockedCount,
            });
        }
        await saveRulesetConfig();
        broadcastMessage({ showBlockedCount: rulesetConfig.showBlockedCount });
        return;

    case 'setStrictBlockMode': {
        if ( await isAdminLockedSetting('strictBlockMode') ) {
            broadcastMessage({ strictBlockMode: rulesetConfig.strictBlockMode });
            return;
        }
        const result = await setStrictBlockMode(request.state);
        broadcastMessage({ strictBlockMode: rulesetConfig.strictBlockMode });
        return result?.error ? { error: result.error } : undefined;
    }

    case 'setPopupBlockMode':
        if ( await isAdminLockedSetting('popupBlockMode') ) {
            broadcastMessage({ popupBlockMode: rulesetConfig.popupBlockMode });
            return;
        }
        await setPopupBlockMode(request.state);
        await registerContentScripts();
        broadcastMessage({ popupBlockMode: rulesetConfig.popupBlockMode });
        return;

    case 'setNotificationPromptDisabled':
        await setNotificationPromptDisabled(request.state);
        await registerContentScripts();
        broadcastMessage({
            notificationPromptDisabled: rulesetConfig.notificationPromptDisabled,
        });
        return;

    case 'setDeveloperMode':
        return setDeveloperMode(request.state);

    case 'popupPanelData': {
        const results = await Promise.all([
            hasBroadHostPermissions(),
            getFilteringMode(request.hostname),
            adminReadEx('disabledFeatures'),
            hasCustomFilters(request.hostname),
        ]);
        return {
            hasOmnipotence: results[0],
            level: results[1],
            autoReload: rulesetConfig.autoReload,
            showBlockedCount: rulesetConfig.showBlockedCount,
            isSideloaded,
            developerMode: rulesetConfig.developerMode,
            disabledFeatures: results[2],
            hasCustomFilters: results[3],
        };
    }

    case 'getFilteringMode': {
        return getFilteringMode(request.hostname);
    }

    case 'gotoURL':
        return gotoURL(request.url, request.type);

    case 'setFilteringMode': {
        const beforeLevel = await getFilteringMode(request.hostname);
        if ( request.level === beforeLevel ) { return beforeLevel; }
        const afterLevel = await setFilteringMode(request.hostname, request.level, true);
        await Promise.all([ registerContentScripts(), registerUserScripts() ]);
        return afterLevel;
    }

    case 'setPendingFilteringMode':
        pendingPermissionRequest = request;
        return;

    case 'getDefaultFilteringMode': {
        return getDefaultFilteringMode();
    }

    case 'setDefaultFilteringMode': {
        const beforeLevel = await getDefaultFilteringMode();
        const afterLevel = await setDefaultFilteringMode(request.level, true);
        if ( afterLevel !== beforeLevel ) {
            await Promise.all([ registerContentScripts(), registerUserScripts() ]);
        }
        return afterLevel;
    }

    case 'getFilteringModeDetails':
        return getFilteringModeDetails(true);

    case 'setFilteringModeDetails': {
        await setFilteringModeDetails(request.modes);
        await Promise.all([ registerContentScripts(), registerUserScripts() ]);
        const defaultFilteringMode = await getDefaultFilteringMode();
        broadcastMessage({ defaultFilteringMode });
        return getFilteringModeDetails(true);
    }

    case 'excludeFromStrictBlock':
        return excludeFromStrictBlock(request.hostname, request.permanent);

    case 'getBlockStats':
        return getBlockStats();

    case 'getMatchedRules':
        return getMatchedRules(request.tabId);

    case 'showMatchedRules':
        browser.windows.create({
            type: 'popup',
            url: `/matched-rules.html?tab=${request.tabId}`,
        });
        return;

    case 'getAllDynamicRules':
        return dnr.getDynamicRules();

    case 'getAllSessionRules':
        return dnr.getSessionRules();

    case 'getEffectiveUserRules':
        return getEffectiveUserRules();

    case 'updateUserDnrRules':
        return updateUserRules();

    case 'getAllCustomFilters':
        return getAllCustomFilters();

    case 'addCustomFilters': {
        const modified = await addCustomFilters(request.hostname, request.selectors);
        if ( modified !== true ) { return; }
        await registerContentScripts();
        return;
    }

    case 'addManyCustomFilters': {
        const promises = [];
        for ( const [ hostname, selectors ] of request.entries ) {
            if ( typeof hostname !== 'string' ) { continue; }
            if ( hostname === '' ) { continue; }
            if ( Array.isArray(selectors) === false ) { continue; }
            if ( selectors.length === 0 ) { continue; }
            promises.push(addCustomFilters(hostname, selectors));
        }
        const results = await Promise.all(promises);
        if ( results.some(a => a) === false ) { return; }
        await registerContentScripts();
        return;
    }

    case 'removeCustomFilters': {
        const { selectors } = request;
        const modified = await removeCustomFilters(request.hostname, selectors);
        if ( modified !== true ) { return; }
        await registerContentScripts();
        return;
    }

    case 'removeAllCustomFilters': {
        const modified = await removeAllCustomFilters(request.hostname);
        if ( modified !== true ) { return; }
        // Registration reads what the compilation stores
        try {
            await updateCompiledFilters();
        } finally {
            await Promise.all([
                registerContentScripts(),
                registerUserScripts(),
                updateUserRules(),
            ]);
        }
        return;
    }

    case 'getSandboxFilters':
        return getSandboxFilters();

    case 'setSandboxFilters': {
        const before = await getSandboxFilters();
        await setSandboxFilters(request.text);
        // The compilation also covers imported lists, which may have been
        // removed: the content scripts have their cosmetic filters
        const register = async ( ) => {
            const [ userRules ] = await Promise.all([
                updateUserRules(),
                registerContentScripts(),
                registerUserScripts(),
            ]);
            return userRules.error;
        };
        try {
            await updateCompiledFilters();
        } catch(reason) {
            // Not in use: what is stored must match what is in use
            await setSandboxFilters(before);
            await register().catch(( ) => { });
            throw reason;
        }
        const error = await register().catch(reason => `${reason}`);
        // Compiled: the filters are saved even when not all are in use
        return error ? { saved: true, error } : undefined;
    }

    case 'customFiltersFromHostname':
        return customFiltersFromHostname(request.hostname);

    case 'getRegisteredContentScripts':
        return getRegisteredContentScripts();

    case 'getConsoleOutput':
        return getConsoleOutput();

    case 'addImportedLists':
        return addImportedLists(request.lists);

    case 'removeImportedLists':
        return removeImportedLists(request.lists);

    case 'importFilterList': {
        const modified = await addImportedLists([ request.url ]);
        if ( modified !== true ) { break; }
        return queueRulesetsChange(( ) =>
            applyRulesetStates([ [ request.url, true ] ])
        );
    }

    case 'getImportedLists': {
        return getImportedLists();
    }

    case 'updateImportedLists':
        return refreshImportedLists(request.force === true);

    case 'pruneCSSCache': {
        return pruneCSSCache();
    }

    // This is used to ensure we are not suspended while busy fetching filter
    // lists from remote servers.
    case 'keepAlive':
        return;

    default:
        break;
    }
}

/******************************************************************************/

function onCommand(command, tab) {
    switch ( command ) {
    case 'enter-zapper-mode': {
        if ( browser.scripting === undefined ) { return; }
        browser.scripting.executeScript({
            files: [ '/js/scripting/tool-overlay.js', '/js/scripting/zapper.js' ],
            target: { tabId: tab.id },
        });
        break;
    }
    case 'enter-picker-mode': {
        if ( browser.scripting === undefined ) { return; }
        browser.scripting.executeScript({
            files: [
                '/js/scripting/css-procedural-api.js',
                '/js/scripting/tool-overlay.js',
                '/js/scripting/picker.js',
            ],
            target: { tabId: tab.id },
        });
        break;
    }
    default:
        break;
    }
}

/******************************************************************************/

async function startSession() {
    const currentVersion = getCurrentVersion();
    const isNewVersion = currentVersion !== rulesetConfig.version;

    // Admin settings override user settings
    await loadAdminConfig();

    // The default rulesets may have changed, find out new ruleset to enable,
    // obsolete ruleset to remove.
    if ( isNewVersion ) {
        ubolLog(`Version change: ${rulesetConfig.version} => ${currentVersion}`);
        if ( intFromVersion(rulesetConfig.version) <= intFromVersion('2026.914.1325') ) {
            const modified = await moveManagedCustomScriptlets();
            if ( modified ) {
                deferredTasks.add('registerContentScripts');
            }
        }
        rulesetConfig.version = currentVersion;
        await patchDefaultRulesets();
        saveRulesetConfig();
    }

    const {
        stockUpdated,
        importedUpdated,
        enabledRulesets,
    } = await enableRulesets(rulesetConfig.enabledRulesets);
    if ( (stockUpdated || importedUpdated) && Array.isArray(enabledRulesets) ) {
        rulesetConfig.enabledRulesets = enabledRulesets;
        saveRulesetConfig();
    }

    // https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/declarativeNetRequest#rulesets
    // "The set of enabled static rulesets is persisted across sessions but not across extension updates"
    // "[Dynamic] rules persist across sessions and extension updates"
    // "[Session] rules do not persist across browser sessions"
    if ( isNewVersion ) {
        updateDynamicAndSessionRules();
    } else {
        updateSessionRules();
    }

    // Permissions may have been removed while the extension was disabled
    const permissionsUpdated = await syncWithBrowserPermissions();

    // Toggling "user scripts" permission doesn't cause a permissions change
    // event.
    const userScripts = supportsUserScripts();
    const userScriptsChanged = userScripts !== rulesetConfig.userScripts;
    if ( userScriptsChanged ) {
        rulesetConfig.userScripts = userScripts;
        saveRulesetConfig();
    }

    // https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/scripting/RegisteredContentScript#persistacrosssessions
    // "When an extension updates, content scripts are cleared"
    // https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/userScripts#extension_updates
    // "User scripts are cleared when an extension updates"
    const shouldInject = isNewVersion || permissionsUpdated ||
        isSideloaded && rulesetConfig.developerMode;
    if ( shouldInject || stockUpdated || importedUpdated ) {
        deferredTasks.add('registerContentScripts');
    }
    // Compiled data of imported lists may be from an older version: compile
    // again from the cached lists, which does not require network access.
    const hasImportedLists = isNewVersion &&
        (await getEnabledImportedLists()).length !== 0;
    if ( importedUpdated || hasImportedLists ) {
        // A failure must not prevent the start: what was compiled before is used
        await updateCompiledFilters().catch(reason => {
            ubolErr(`startSession/${reason}`);
        });
        deferredTasks.add('registerUserScripts');
        deferredTasks.add('updateUserRules');
    } else if ( shouldInject ) {
        deferredTasks.add('registerUserScripts');
        deferredTasks.add('updateUserRules');
    } else if ( userScriptsChanged ) {
        deferredTasks.add('registerUserScripts');
    }

    // Cosmetic filtering-related content scripts cache fitlering data in
    // session storage.
    sessionAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' });

    // https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/declarativeNetRequest
    //   Firefox API does not support `dnr.setExtensionActionOptions`
    if ( canShowBlockedCount ) {
        dnr.setExtensionActionOptions({
            displayActionCountAsBadgeText: rulesetConfig.showBlockedCount,
        });
    }

    // Switch to basic filtering if uBOL doesn't have broad permissions at
    // install time.
    if ( process.firstRun ) {
        const enableOptimal = await hasBroadHostPermissions();
        if ( enableOptimal === false ) {
            const afterLevel = await setDefaultFilteringMode(MODE_BASIC);
            if ( afterLevel === MODE_BASIC ) {
                deferredTasks.add('registerContentScripts');
                process.firstRun = false;
            }
        }
    }

    await processDeferredTasks();

    await rescheduleImportedListsUpdate().catch(reason => {
        ubolErr(`rescheduleImportedListsUpdate/${reason}`);
    });

    // Lists compiled by another version are downloaded again, without delaying
    // the start
    if ( hasImportedLists ) {
        refreshImportedLists().catch(reason => {
            ubolErr(`refreshImportedLists/${reason}`);
        });
    }

    // Required to ensure up to date properties are available when needed
    adminReadEx('disabledFeatures').then(items => {
        if ( Array.isArray(items) === false ) { return; }
        if ( items.includes('develop') ) {
            if ( rulesetConfig.developerMode ) {
                setDeveloperMode(false);
            }
        }
    });
}

/******************************************************************************/

async function start() {
    await loadRulesetConfig();

    if ( process.wakeupRun === false ) {
        await startSession();
    }

    const scripts = await getRegisteredContentScripts();
    if ( scripts.length === 0 ) {
        await registerContentScripts();
    }

    toggleDeveloperMode(rulesetConfig.developerMode);
}

/******************************************************************************/

// https://github.com/uBlockOrigin/uBOL-home/issues/199
// Force a restart of the extension once when an "internal error" occurs

const isFullyInitialized = start().then(( ) => {
    localRemove('goodStart');
    return false;
}).catch(reason => {
    ubolErr(reason);
    if ( process.wakeupRun ) { return; }
    return localRead('goodStart').then(goodStart => {
        if ( goodStart === false ) {
            localRemove('goodStart');
            return false;
        }
        return localWrite('goodStart', false).then(( ) => true);
    });
}).then(restart => {
    if ( restart !== true ) { return; }
    runtime.reload();
});

// The messages whose callers use the response as a value
const reDataRequest = /^(?:get|has)[A-Z]|^(?:popupPanelData|customFiltersFromHostname|setFilteringMode|setDefaultFilteringMode)$/;

// A failure is answered too, so that the sender is not left waiting: { error }
// to an operation, nothing to a request for a value.
function answerMessage(request, sender, callback) {
    onMessage(request, sender).then(callback, reason => {
        ubolErr(`onMessage/${request.what}/${reason}`);
        callback(reDataRequest.test(request.what)
            ? undefined
            : { error: `${reason}` }
        );
    });
    return true;
}

runtime.onMessage.addListener((request, sender, callback) => {
    if ( request.what.includes(':') ) { return; }
    return answerMessage(request, sender, callback);
});

// The listener must be added even when user scripts are not yet allowed:
// the user may allow them while the service worker is running.
if ( runtime.onUserScriptMessage ) {
    if ( supportsUserScripts() ) {
        browser.userScripts.configureWorld({ messaging: true });
    }
    runtime.onUserScriptMessage.addListener(answerMessage);
}

startBlockStats().catch(reason => {
    ubolErr(`startBlockStats/${reason}`);
});

startSettingsSync(
    request => onMessage(request),
    isFullyInitialized.then(( ) => process.wakeupRun === false)
);

browser.permissions.onRemoved.addListener((...args) => {
    isFullyInitialized.then(( ) => {
        onPermissionsChanged('removed', ...args);
    });
});

browser.permissions.onAdded.addListener((...args) => {
    isFullyInitialized.then(( ) => {
        onPermissionsChanged('added', ...args);
    });
});

browser.commands.onCommand.addListener((...args) => {
    isFullyInitialized.then(( ) => {
        onCommand(...args);
    });
});

browser.alarms.onAlarm.addListener(alarm => {
    if ( alarm.name !== 'deferredJobs' ) { return; }
    isFullyInitialized.then(( ) => {
        if ( process.wakeupRun === false && process.firstAlarm !== true ) {
            process.firstAlarm = true;
            return resetJobsAlarm();
        }
        processDueJobs(onMessage);
    });
});
