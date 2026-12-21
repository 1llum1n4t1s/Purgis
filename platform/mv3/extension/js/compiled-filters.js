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
    browser,
    localRead,
    localRemove,
    localWrite,
    runtime,
    supportsUserScripts,
} from './ext.js';

import {
    closeOffscreenDocument,
    createOffscreenDocument,
} from './ext-offscreen.js';

import {
    getEnabledImportedLists,
    getImportedListCompiledData,
    updateImportedListData,
} from './imported-lists.js';

import {
    intersectHostnameIters,
    matchesFromHostnames,
} from './utils.js';

import { dnr } from './ext-compat.js';
import { getFilteringModeDetails } from './mode-manager.js';
import { getSandboxFilters } from './filter-manager.js';
import { supportsOffscreenDocument } from './ext-offscreen.js';
import { ubolLog } from './debug.js';

/******************************************************************************/

async function parseRawFilters() {
    const {
        promise: offscreenPromise,
        resolve: offscreenResolve,
    } = Promise.withResolvers();
    const offscreenURL = runtime.getURL('/js/offscreen/compile-filters.html');
    const handler = (request, sender, callback) => {
        // Only from our compiler, which is not in a tab
        if ( sender.tab !== undefined ) { return; }
        if ( sender.url !== offscreenURL ) { return; }
        if ( typeof request !== 'object' ) { return; }
        switch ( request?.what ) {
        case 'compileFilters:getResourceTypes':
            callback(Object.values(dnr.ResourceType));
            break;
        case 'compileFilters:getUserList':
            getSandboxFilters().then(text => {
                if ( text ) { ubolLog(`Compiling user filters`); }
                callback(text);
            });
            return true;
        case 'compileFilters:result':
            offscreenResolve(request);
            break;
        case 'compileFilters:getEnabledImportedLists':
            getEnabledImportedLists().then(result => {
                if ( result?.length ) { ubolLog(`Compiling ${result.length} imported lists`); }
                callback(result);
            });
            return true;
        case 'compileFilters:getImportedListCompiledData':
            getImportedListCompiledData(request.listid).then(result => {
                if ( result?.serialized ) { ubolLog(`Reusing cached data for ${result.listid}`); }
                callback(result);
            });
            return true;
        case 'compileFilters:updateImportedListData':
            updateImportedListData(request.listid, request).then(result => {
                if ( result ) { ubolLog(`Updated cached data for ${result.listid}`); }
                callback(result);
            });
            return true;
        default:
            break;
        }
    };
    runtime.onMessage.addListener(handler);
    const {
        promise: timeoutPromise,
        resolve: timeoutResolve,
    } = Promise.withResolvers();
    self.setTimeout(timeoutResolve, 60000);
    // A failure must not leave the listener or the document behind, the next
    // compilation would fail too
    try {
        const [ result ] = await Promise.all([
            Promise.race([ offscreenPromise, timeoutPromise ]),
            createOffscreenDocument('/js/offscreen/compile-filters.html'),
        ]);
        return result;
    } finally {
        runtime.onMessage.removeListener(handler);
        await closeOffscreenDocument();
    }
}

/******************************************************************************/

// `excluded` are the sites where the scripts must not run. When this includes
// all sites, `allowed` are the only sites where they can.
function prepareUserScripts(excluded, allowed, result) {
    const out = [];
    const everywhereExcluded = excluded.has('all-urls');
    const excludeMatches = matchesFromHostnames(
        [ ...excluded ].filter(a => a !== 'all-urls')
    );
    const targetHostnames = hostnames => {
        if ( everywhereExcluded === false ) { return hostnames; }
        // What both cover, whichever is the broader one. `hostnames` is
        // '*' for a script meant to run everywhere.
        const list = [ hostnames ].flat();
        return Array.from(new Set([
            ...intersectHostnameIters(list, allowed),
            ...intersectHostnameIters(allowed, list),
        ]));
    };
    for ( const [ key, world ] of [ [ 'ISOLATED', 'USER_SCRIPT' ], [ 'MAIN', 'MAIN' ] ] ) {
        for ( const script of result?.[key] ?? [] ) {
            const matches = matchesFromHostnames(targetHostnames(script.hostnames));
            if ( matches.length === 0 ) { continue; }
            const directive = {
                id: script.id,
                world,
                allFrames: true,
                js: [ { code: script.code } ],
                runAt: 'document_start',
                matches,
            };
            if ( excludeMatches.length !== 0 ) {
                directive.excludeMatches = excludeMatches.slice();
            }
            out.push(directive);
        }
    }
    return out;
}

/******************************************************************************/

async function saveRules(id, rules) {
    const storageId = `${id}Filters.dnrRules`;
    const beforeRules = await localRead(storageId);
    const afterRules = rules?.length && rules;
    const modified = JSON.stringify(afterRules) !== JSON.stringify(beforeRules);
    if ( modified === false ) { return false; }
    if ( Array.isArray(afterRules) ) {
        await localWrite(storageId, afterRules);
    } else {
        await localRemove(storageId);
    }
    return true;
}

/******************************************************************************/

// Imported lists' specific cosmetic data is not embedded in a script, it is
// merged with the stock rulesets' data by the scripting manager. The stamp
// lets the scripting manager know the data has changed.

const IMPORTED_CSS_SPECIFIC_KEY = 'importedFilters.cssSpecific';

async function saveImportedCssSpecific(data) {
    if ( data ) {
        // Keep the stamp when nothing changed, so that stored data is not
        // needlessly stored again.
        const before = await localRead(IMPORTED_CSS_SPECIFIC_KEY);
        if ( before?.data && JSON.stringify(before.data) === JSON.stringify(data) ) {
            return;
        }
        return localWrite(IMPORTED_CSS_SPECIFIC_KEY, { stamp: Date.now(), data });
    }
    return localRemove(IMPORTED_CSS_SPECIFIC_KEY);
}

async function saveUserScripts(result = {}) {
    return Promise.all([
        saveImportedCssSpecific(result.imported?.cssSpecific),
        localWrite('sandboxFilters.userScripts', {
            ISOLATED: result.sandbox?.ISOLATED ?? [],
            MAIN: result.sandbox?.MAIN ?? [],
        }),
        localWrite('importedFilters.userScripts', {
            ISOLATED: result.imported?.ISOLATED ?? [],
            MAIN: result.imported?.MAIN ?? [],
        }),
    ]);
}

async function readUserScripts() {
    const [
        sandbox = {},
        imported = {},
    ] = await Promise.all([
        localRead('sandboxFilters.userScripts'),
        localRead('importedFilters.userScripts'),
    ]);
    return { sandbox, imported };
}

/******************************************************************************/

async function register() {
    if ( supportsUserScripts() ) {
        try {
            const toRemove = await browser.userScripts.getScripts();
            if ( toRemove.length !== 0 ) {
                await browser.userScripts.unregister();
                ubolLog(`Unregistered userscript ${toRemove.map(a => a.id).join()}`);
            }
        } catch {
        }
    }

    const [
        { none, basic, optimal, complete },
        { sandbox, imported },
    ] = await Promise.all([
        getFilteringModeDetails(),
        readUserScripts(),
    ]);

    const toAdd = [
        // The user's own filters also run in basic mode
        ...prepareUserScripts(none,
            [ ...basic, ...optimal, ...complete ],
            sandbox
        ),
        ...prepareUserScripts(new Set([ ...none, ...basic ]),
            [ ...optimal, ...complete ],
            imported
        ),
    ];
    if ( supportsUserScripts() && toAdd.length ) {
        // User scripts may have been allowed after the service worker
        // started, in which case messaging was never enabled for the
        // user script world.
        try {
            await browser.userScripts.configureWorld({ messaging: true });
        } catch {
        }
        try {
            await browser.userScripts.register(toAdd).then(( ) => {
                ubolLog(`Registered userscript ${toAdd.map(v => v.id)}`);
            });
        } catch {
        }
    }
}

/******************************************************************************/

async function update() {
    const [
        hasUserFilters,
        hasImportedLists,
    ] = await Promise.all([
        getSandboxFilters().then(a => Boolean(a)),
        getEnabledImportedLists().then(a => Boolean(a.length)),
    ]);

    let result;
    if ( hasUserFilters || hasImportedLists ) {
        result = await parseRawFilters();
        if ( Boolean(result) === false ) { return; }
    }

    await Promise.all([
        saveRules('sandbox', result?.sandbox?.dnrRules),
        saveRules('imported', result?.imported?.dnrRules),
        saveUserScripts(result),
    ]);
}

/******************************************************************************/

// This recompiles all sandbox and imported filters.

export async function updateCompiledFilters() {
    if ( supportsOffscreenDocument !== true ) { return false; }
    return queueRegister(update);
}

/******************************************************************************/

// This registers previously compiled external filters, according to current
// filtering mode details.

export async function registerUserScripts() {
    if ( supportsOffscreenDocument !== true ) { return false; }
    return queueRegister(register);
}

/******************************************************************************/

let pendingRegister = Promise.resolve();

// A failure is reported to the caller only, the next operations still run
function queueRegister(op) {
    const result = pendingRegister.then(op);
    pendingRegister = result.catch(( ) => { });
    return result;
}
