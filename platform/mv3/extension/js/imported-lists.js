/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2026-present Raymond Hill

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
    localKeys,
    localRead,
    localRemove,
    localWrite,
    runtime,
} from './ext.js';

import {
    registerJob,
    removeJob,
} from './alarms.js';

import {
    ubolErr,
    ubolLog,
} from './debug.js';

/******************************************************************************/

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const RETRY_DELAY = 60 * 60 * 1000;

/******************************************************************************/

// Not further than the delay, in case the clock was set back
function isRetryTime(retry, now) {
    return retry > now && retry <= now + RETRY_DELAY;
}

// When to download a list next: a failed download is tried again later, and
// data compiled by another version of the extension is outdated.
function getUpdateTime(list) {
    const now = Date.now();
    if ( list.time.retry !== undefined ) {
        return isRetryTime(list.time.retry, now) ? list.time.retry : 0;
    }
    // The clock was set back
    if ( list.time.updated > now ) { return 0; }
    if ( list.compiledVersion !== runtime.getManifest().version ) { return 0; }
    return list.time.updated + list.expires * MS_PER_DAY;
}

// The lists are downloaded concurrently: their updates must not interleave
let pendingListsUpdate = Promise.resolve();
function queueListsUpdate(update) {
    const result = pendingListsUpdate.then(update);
    pendingListsUpdate = result.catch(reason => {
        ubolErr(`queueListsUpdate/${reason}`);
    });
    return result;
}

/******************************************************************************/

async function getCompiledListIds() {
    const out = [];
    const prefix = 'rulesets.imported.compiled.';
    const keys = await localKeys();
    for ( const key of keys ) {
        if ( key.startsWith(prefix) === false ) { continue; }
        out.push(key.slice(prefix.length));
    }
    return out;
}

/******************************************************************************/

// The time registered may be far in the future if the clock was set back since
export function rescheduleImportedListsUpdate() {
    return queueListsUpdate(async ( ) =>
        scheduleImportedListsUpdate(await getImportedLists())
    );
}

async function scheduleImportedListsUpdate(lists) {
    let earlierTime = Infinity;
    for ( const list of lists ) {
        if ( list.enabled !== true ) { continue; }
        earlierTime = Math.min(earlierTime, getUpdateTime(list));
    }
    if ( earlierTime !== Infinity ) {
        return registerJob('updateImportedLists', earlierTime);
    }
    return removeJob('updateImportedLists');
}

/******************************************************************************/

export async function getEnabledImportedLists() {
    const importedLists = await localRead('rulesets.imported') || [];
    return importedLists.filter(a => a.enabled);
}

/******************************************************************************/

export async function getImportedLists() {
    const importedLists = await localRead('rulesets.imported') || [];
    return importedLists || [];
}

/******************************************************************************/

export function updateEnabledImportedLists(toEnable, toDisable) {
    return queueListsUpdate(( ) => enableImportedLists(toEnable, toDisable));
}

async function enableImportedLists(toEnable, toDisable) {
    const importedLists = await getImportedLists();
    const reImported = /^[a-z-]+:\/\//;
    const enableRulesetIds = toEnable.filter(a => reImported.test(a));
    const disableRulesetIds = toDisable.filter(a => reImported.test(a));
    if ( enableRulesetIds.length === 0 ) {
        if ( disableRulesetIds.length === 0 ) { return false; }
    }
    let modified = false;
    for ( const list of importedLists ) {
        if ( toEnable.includes(list.id) ) {
            if ( list.enabled === true ) { continue; }
            list.enabled = true;
            // Selected by the user: do not wait to download it
            delete list.time.retry;
            modified = true;
        } else if ( toDisable.includes(list.id) ) {
            if ( list.enabled !== true ) { continue; }
            list.enabled = false;
            modified = true;
        }
    }
    if ( modified ) {
        await saveImportedLists(importedLists);
    }
    return modified;
}

/******************************************************************************/

export async function saveImportedLists(lists) {
    const compiledLists = await getCompiledListIds();
    const enabledListIds = lists.filter(a => a.enabled).map(a => a.id);
    const toRemove = [];
    for ( const listid of compiledLists ) {
        if ( enabledListIds.includes(listid) ) { continue; }
        toRemove.push(`rulesets.imported.compiled.${listid}`);
    }
    await Promise.all([
        toRemove.length ? localRemove(toRemove) : false,
        localWrite('rulesets.imported', lists),
        scheduleImportedListsUpdate(lists),
    ]);
}

/******************************************************************************/

export async function enableImportedRulesets(rulesets) {
    const toEnable = new Set(rulesets);
    const importedLists = await getImportedLists();
    let modified = 0;
    for ( const list of importedLists ) {
        if ( toEnable.has(list.id) ) {
            if ( list.enabled === true ) { continue; }
            list.enabled = true;
            modified += 1;
        } else {
            if ( list.enabled !== true ) { continue; }
            list.enabled = false;
            modified += 1;
        }
    }
    if ( modified ) {
        await saveImportedLists(importedLists);
    }
    return modified;
}

/******************************************************************************/

// The lists to download again. Their compiled data is kept until the download
// succeeds, so that they keep filtering when it fails.
const toRefetch = new Set();

export async function getImportedListCompiledData(listid) {
    const refetch = toRefetch.delete(listid);
    const serialized = await localRead(`rulesets.imported.compiled.${listid}`);
    return {
        listid,
        refetch: refetch || Boolean(serialized) === false &&
            await queueListsUpdate(( ) => shouldFetchMissingList(listid)),
        serialized,
    };
}

// A list without data is downloaded by any compilation. When this failed, wait
// before trying again: a server which does not answer would slow down every
// change of the filter lists.
async function shouldFetchMissingList(listid) {
    const lists = await getImportedLists();
    const list = lists.find(a => listid === a.id);
    if ( list === undefined ) { return false; }
    const now = Date.now();
    if ( isRetryTime(list.time.retry, now) ) { return false; }
    // Removed when the download succeeds
    list.time.retry = now + RETRY_DELAY;
    await saveImportedLists(lists);
    return true;
}

/******************************************************************************/

export function updateImportedListData(listid, details) {
    return queueListsUpdate(( ) => saveImportedListData(listid, details));
}

async function saveImportedListData(listid, details) {
    if ( details.compiled ) {
        await localWrite(`rulesets.imported.compiled.${listid}`, details.compiled);
    } else {
        await localRemove(`rulesets.imported.compiled.${listid}`);
    }
    const lists = await getImportedLists();
    const list = lists.find(a => listid === a.id);
    if ( list === undefined ) { return; }
    list.time.updated = Date.now();
    delete list.time.retry;
    list.compiledVersion = runtime.getManifest().version;
    if ( details.title ) { list.name = details.title; }
    if ( details.homeURL ) { list.homeURL = details.homeURL; }
    if ( details.expires ) { list.expires = details.expires; }
    if ( details.filterStats ) { list.filters = details.filterStats; }
    if ( details.ruleStats ) { list.rules = details.ruleStats; }
    await saveImportedLists(lists);
    return { listid };
}

/******************************************************************************/

// URL will be ruleset id

export function addImportedLists(toImport) {
    return queueListsUpdate(( ) => addLists(toImport));
}

async function addLists(toImport) {
    const lists = await getImportedLists();
    const beforeCount = lists.length;
    for ( let details of toImport ) {
        if ( typeof details === 'string' ) {
            details = { url: details };
        }
        const { url } = details;
        if ( lists.some(a => a.id === url) ) { continue; }
        lists.push({
            id: url,
            name: details.name ?? url,
            group: 'imported',
            enabled: false,
            homeURL: details.homeURL ?? '',
            expires: 7,
            time: {
                added: Date.now(),
                updated: 0,
            },
            filters: {
                total: 0,
                accepted: 0,
                rejected: 0,
            },
            rules: {
                total: 0,
                plain: 0,
                regex: 0,
            },
        });
    }
    if ( lists.length !== beforeCount ) {
        await saveImportedLists(lists);
    }
    return true;
}

/******************************************************************************/

export function removeImportedLists(ids) {
    return queueListsUpdate(( ) => removeLists(ids));
}

async function removeLists(ids) {
    const setOfIds = new Set(Array.isArray(ids) ? ids : [ ids ]);
    const beforeLists = await getImportedLists();
    const afterLists = beforeLists.filter(a => setOfIds.has(a.id) === false);
    if ( afterLists.length === beforeLists.length ) { return false; }
    await saveImportedLists(afterLists);
    // What was kept to compare the lists with one another
    await localRemove(Array.from(setOfIds, a => `rulesets.imported.signature.${a}`));
    return true;
}

/******************************************************************************/

// `force` updates every enabled list, not only the ones due for it. Returns the
// ids of the lists to download.
export function updateImportedLists(force = false) {
    return queueListsUpdate(async ( ) => {
        const lists = await getImportedLists();
        if ( lists.length === 0 ) { return []; }
        const now = Date.now();
        const toUpdate = [];
        for ( const list of lists ) {
            if ( list.enabled !== true ) { continue; }
            if ( force === false && getUpdateTime(list) > now ) { continue; }
            toUpdate.push(list.id);
            // Tried again later unless the download succeeds, even if we are
            // interrupted
            list.time.retry = now + RETRY_DELAY;
        }
        // This also registers the job again: running it removed it
        await saveImportedLists(lists);
        if ( toUpdate.length !== 0 ) {
            toUpdate.forEach(a => toRefetch.add(a));
            ubolLog(`Will update imported filter lists: ${toUpdate.join()}`);
        }
        return toUpdate;
    });
}

// The enabled lists which filter nothing as they could not be downloaded
export async function getMissingImportedLists() {
    const [ lists, compiledIds ] = await Promise.all([
        getEnabledImportedLists(),
        getCompiledListIds(),
    ]);
    return lists.filter(a => compiledIds.includes(a.id) === false).map(a => a.id);
}

// The lists among `ids` which were not downloaded since `time`
export async function getFailedImportedLists(ids, time) {
    const lists = await getEnabledImportedLists();
    return lists.filter(a => ids.includes(a.id) && a.time.updated < time)
        .map(a => a.id);
}
