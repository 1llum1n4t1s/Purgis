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

import * as ut from './utils.js';

import {
    browser,
    localKeys, localRead, localRemove,
    sessionKeys, sessionRead, sessionRemove, sessionWrite,
    webextFlavor,
} from './ext.js';
import { ubolErr, ubolLog } from './debug.js';

import { fetchJSON } from './fetch.js';
import { getEnabledRulesetsDetails } from './ruleset-manager.js';
import { getFilteringModeDetails } from './mode-manager.js';
import { registerCustomFilters } from './filter-manager.js';
import { registerJob } from './alarms.js';
import { registerPreventNotificationPrompt } from './prevent-notification-prompt.js';
import { registerPreventPopup } from './prevent-popup.js';
import { registerToolbarIconToggler } from './action.js';

/******************************************************************************/

const resourceDetailPromises = new Map();

function getScriptletDetails() {
    let promise = resourceDetailPromises.get('scriptlet');
    if ( promise !== undefined ) { return promise; }
    promise = fetchJSON('/rulesets/scriptlet-details').then(
        entries => new Map(entries)
    );
    resourceDetailPromises.set('scriptlet', promise);
    return promise;
}

function getGenericDetails() {
    let promise = resourceDetailPromises.get('generic');
    if ( promise !== undefined ) { return promise; }
    promise = fetchJSON('/rulesets/generic-details').then(
        entries => new Map(entries)
    );
    resourceDetailPromises.set('generic', promise);
    return promise;
}

/******************************************************************************/

const normalizeMatches = matches => {
    if ( matches.length <= 1 ) { return; }
    if ( matches.includes('<all_urls>') === false ) {
        if ( matches.includes('*://*/*') === false ) { return; }
    }
    matches.length = 0;
    matches.push('<all_urls>');
};

/******************************************************************************/

async function resetCSSCache() {
    const keys = await sessionKeys();
    return sessionRemove(keys.filter(a => a.startsWith('cache.css.')));
}

/******************************************************************************/

function registerGeneric(context, genericDetails) {
    const { filteringModeDetails, rulesetsDetails } = context;

    const excludedByFilter = [];
    const includedByFilter = [];
    const js = [];
    for ( const details of rulesetsDetails ) {
        const hostnames = genericDetails.get(details.id);
        if ( hostnames ) {
            if ( hostnames.unhide ) {
                excludedByFilter.push(...hostnames.unhide);
            }
            if ( hostnames.hide ) {
                includedByFilter.push(...hostnames.hide);
            }
        }
        const count = details.css?.generic || 0;
        if ( count === 0 ) { continue; }
        js.push(`/rulesets/scripting/generic/${details.id}.js`);
    }

    if ( js.length === 0 ) { return; }

    js.unshift('/js/scripting/css-api.js', '/js/scripting/isolated-api.js');
    js.push('/js/scripting/css-generic.js');

    const { none, basic, optimal, complete } = filteringModeDetails;
    const includedByMode = [ ...complete ];
    const excludedByMode = [ ...none, ...basic, ...optimal ];

    if ( complete.has('all-urls') === false ) {
        const matches = [
            ...ut.matchesFromHostnames(
                ut.subtractHostnameIters(includedByMode, excludedByFilter)
            ),
            ...ut.matchesFromHostnames(
                ut.intersectHostnameIters(includedByMode, includedByFilter)
            ),
        ];
        if ( matches.length === 0 ) { return; }
        const directive = {
            id: 'css-generic-some',
            js,
            allFrames: true,
            matches,
            runAt: 'document_idle',
        };
        context.toAdd.push(directive);
        return;
    }

    const excludeMatches = [
        ...ut.matchesFromHostnames(excludedByMode),
        ...ut.matchesFromHostnames(excludedByFilter),
    ];
    const directiveAll = {
        id: 'css-generic-all',
        js,
        allFrames: true,
        matches: [ '<all_urls>' ],
        runAt: 'document_idle',
    };
    if ( excludeMatches.length !== 0 ) {
        directiveAll.excludeMatches = excludeMatches;
    }
    context.toAdd.push(directiveAll);

    const matches = [
        ...ut.matchesFromHostnames(
            ut.subtractHostnameIters(includedByFilter, excludedByMode)
        ),
    ];
    if ( matches.length === 0 ) { return; }
    const directiveSome = {
        id: 'css-generic-some',
        js,
        allFrames: true,
        matches,
        runAt: 'document_idle',
    };
    context.toAdd.push(directiveSome);
}

/******************************************************************************/

// Specific cosmetic filters of all enabled rulesets are merged, then split in
// buckets according to hostname, such that a content script needs to read only
// the few buckets relevant to its document, regardless of the number of
// enabled rulesets.

const SPECIFIC_BUCKET_COUNT = 512;
const SPECIFIC_BUCKET_PREFIX = 'css.specific.bucket.';
const SPECIFIC_REGEXES_KEY = 'css.specific.regexes';
const SPECIFIC_DIGESTS_KEY = 'css.specific.digests';
const SPECIFIC_STORED_KEY = 'css.specific.stored';

// Written by compiled-filters.js
const IMPORTED_CSS_SPECIFIC_KEY = 'importedFilters.cssSpecific';

// Must mirror css-specific.js's version

const specificBucketFromHostname = hn => {
    let hash = 5381;
    for ( let i = 0; i < hn.length; i++ ) {
        hash = (hash << 5) + hash ^ hn.charCodeAt(i);
    }
    return (hash >>> 0) % SPECIFIC_BUCKET_COUNT;
};

function specificBucketsFromRulesets(datasets) {
    const buckets = Array.from({ length: SPECIFIC_BUCKET_COUNT }, ( ) => new Map());
    const allRegexes = [];
    for ( const data of datasets ) {
        const { selectors, selectorLists, selectorListRefs, hostnames, regexes } = data;
        // Excepted selectors are stored apart from the selectors to enforce
        const appendList = (entry, ilist) => {
            for ( const i of JSON.parse(`[${selectorLists[ilist]}]`) ) {
                if ( i >= 0 ) {
                    entry[0].push(selectors[i]);
                } else {
                    entry[1].push(selectors[~i]);
                }
            }
            return entry;
        };
        for ( let i = 0; i < hostnames.length; i++ ) {
            const hn = hostnames[i];
            const bucket = buckets[specificBucketFromHostname(hn)];
            let entry = bucket.get(hn);
            if ( entry === undefined ) {
                bucket.set(hn, entry = [ [], [] ]);
            }
            appendList(entry, selectorListRefs[i]);
        }
        for ( let i = 0; i < regexes.length; i += 3 ) {
            allRegexes.push(
                regexes[i+0],
                regexes[i+1],
                appendList([ [], [] ], regexes[i+2])
            );
        }
    }
    const out = { [SPECIFIC_REGEXES_KEY]: allRegexes };
    for ( let i = 0; i < SPECIFIC_BUCKET_COUNT; i++ ) {
        out[`${SPECIFIC_BUCKET_PREFIX}${i}`] = Array.from(buckets[i]).flat();
    }
    return out;
}

async function digestsFromBuckets(buckets) {
    return Object.fromEntries(await Promise.all(
        Object.entries(buckets).map(async ([ key, bucket ]) =>
            [ key, await ut.digestFromText(JSON.stringify(bucket)) ]
        )
    ));
}

async function storeSpecificCosmetic(rulesetIds, imported) {
    // A storage failure must not prevent the registration of content scripts.
    // Without the token, the data will be stored again next time.
    try {
        await updateSpecificCosmetic(rulesetIds, imported);
    } catch(reason) {
        ubolErr(`storeSpecificCosmetic/${reason}`);
    }
}

async function updateSpecificCosmetic(rulesetIds, imported) {
    // Session storage does not survive a browser restart, or an update of the
    // extension, so the stored data can't be older than the rulesets.
    const importedData = imported?.data;
    const expectedCount = rulesetIds.length + (importedData ? 1 : 0);
    const token = importedData
        ? [ ...rulesetIds, `imported@${imported.stamp}` ].join(' ')
        : rulesetIds.join(' ');
    if ( token !== '' && await sessionRead(SPECIFIC_STORED_KEY) === token ) { return; }
    await sessionRemove(SPECIFIC_STORED_KEY);

    const storedKeys = new Set(await localKeys());
    let toKeep = {};
    let datasets = [];
    if ( expectedCount !== 0 ) {
        datasets = await Promise.all(
            rulesetIds.map(id => fetchJSON(`/rulesets/scripting/specific/${id}`))
        );
        datasets = datasets.filter(a => a);
        if ( importedData ) { datasets.push(importedData); }
        toKeep = specificBucketsFromRulesets(datasets);
        toKeep[SPECIFIC_DIGESTS_KEY] = await digestsFromBuckets(toKeep);
        // Only what changed, as the whole can be many megabytes
        const before = await localRead(SPECIFIC_DIGESTS_KEY) ?? {};
        const after = toKeep[SPECIFIC_DIGESTS_KEY];
        const toStore = Object.fromEntries(Object.entries(toKeep).filter(([ key ]) =>
            storedKeys.has(key) === false || after[key] === undefined ||
            after[key] !== before[key]
        ));
        // All at once, so that content scripts never see a partial update, and
        // that the digests are always those of the stored buckets
        await browser.storage.local.set(toStore);
    }

    await localRemove(Array.from(storedKeys).filter(a => {
        // TODO: remove after a few versions after 2026.516.1652
        if ( a.startsWith('css.procedural.') ) { return true; }
        return a.startsWith('css.specific.') && Object.hasOwn(toKeep, a) === false;
    }));

    // Try again next time if a ruleset could not be fetched
    if ( token === '' || datasets.length !== expectedCount ) { return; }
    return sessionWrite(SPECIFIC_STORED_KEY, token);
}

/******************************************************************************/

async function registerCosmetic(context) {
    const { filteringModeDetails, rulesetsDetails } = context;

    const rulesetIds = [];
    for ( const rulesetDetails of rulesetsDetails ) {
        const count = rulesetDetails.css?.specific ?? 0;
        if ( count === 0 ) { continue; }
        rulesetIds.push(rulesetDetails.id);
    }
    // The browser gives them in no particular order: the same rulesets must
    // give the same data, which is then not stored again
    rulesetIds.sort();

    const imported = await localRead(IMPORTED_CSS_SPECIFIC_KEY);
    const hasImported = Boolean(imported?.data);

    const { none, basic, optimal, complete } = filteringModeDetails;
    const matches = [
        ...ut.matchesFromHostnames(optimal),
        ...ut.matchesFromHostnames(complete),
    ];
    if ( (rulesetIds.length === 0 && hasImported === false) || matches.length === 0 ) {
        return storeSpecificCosmetic([]);
    }

    await storeSpecificCosmetic(rulesetIds, hasImported ? imported : undefined);

    normalizeMatches(matches);

    const js = [ '/js/scripting/css-api.js', '/js/scripting/isolated-api.js' ];
    if ( webextFlavor === 'safari' ) {
        js.push('/js/scripting/css-procedural-api.js');
    }
    js.push('/js/scripting/css-specific.js');

    const excludeMatches = [];
    if ( none.has('all-urls') === false && basic.has('all-urls') === false ) {
        const toExclude = [
            ...ut.matchesFromHostnames(none),
            ...ut.matchesFromHostnames(basic),
        ];
        for ( const hn of toExclude ) {
            excludeMatches.push(hn);
        }
    }

    const directive = {
        id: 'css-specific',
        js,
        matches,
        allFrames: true,
        runAt: 'document_start',
    };
    if ( excludeMatches.length !== 0 ) {
        directive.excludeMatches = excludeMatches;
    }

    // register
    context.toAdd.push(directive);
}

/******************************************************************************/

function registerScriptlet(context, scriptletDetails) {
    const { filteringModeDetails, rulesetsDetails } = context;

    const hasBroadHostPermission =
        filteringModeDetails.optimal.has('all-urls') ||
        filteringModeDetails.complete.has('all-urls');

    const permissionRevokedMatches = [
        ...ut.matchesFromHostnames(filteringModeDetails.none),
        ...ut.matchesFromHostnames(filteringModeDetails.basic),
    ];
    const permissionGrantedHostnames = [
        ...filteringModeDetails.optimal,
        ...filteringModeDetails.complete,
    ];

    // Nowhere to run, e.g. every site is in basic or no-filtering mode
    if ( hasBroadHostPermission === false && permissionGrantedHostnames.length === 0 ) {
        return;
    }

    for ( const world of [ 'ISOLATED', 'MAIN' ] ) {
        const js = [];
        const matches = hasBroadHostPermission
            ? [ '*' ]
            : [ ...permissionGrantedHostnames ];
        const excludeMatches = hasBroadHostPermission
            ? [ ...permissionRevokedMatches ]
            : [];
        for ( const { id } of rulesetsDetails ) {
            if ( scriptletDetails.has(id) === false ) { continue; }
            const details = scriptletDetails.get(id);
            if ( details[world] === undefined ) { continue; }
            js.push(`/rulesets/scripting/scriptlet/${world.toLowerCase()}/${id}.js`);
        }
        if ( js.length === 0 ) { continue; }
        js.unshift(`/rulesets/scripting/scriptlet/${world.toLowerCase()}/scriptlet-begin.js`);
        js.push(`/rulesets/scripting/scriptlet/${world.toLowerCase()}/scriptlet-end.js`);
        const directive = {
            id: `scriptlets-${world.toLowerCase()}`,
            js,
            allFrames: true,
            matchOriginAsFallback: true,
            runAt: 'document_start',
            world,
        };
        directive.matches = ut.matchesFromHostnames(matches);
        normalizeMatches(directive.matches);
        if ( excludeMatches.length !== 0 ) {
            directive.excludeMatches = excludeMatches;
        }

        // register
        context.toAdd.push(directive);
    }
}

/******************************************************************************/

// Issue: Safari appears to completely ignore excludeMatches
// https://github.com/radiolondra/ExcludeMatches-Test

export async function registerContentScripts() {
    if ( browser.scripting === undefined ) { return false; }
    const result = registerContentScripts.pendingOp.then(( ) =>
        registerContentScripts.register()
    );
    // A failure is reported to the caller only, the next operations still run
    registerContentScripts.pendingOp = result.catch(( ) => { });
    return result;
}
registerContentScripts.pendingOp = Promise.resolve();

registerContentScripts.register = async function register() {
    const [
        filteringModeDetails,
        rulesetsDetails,
        scriptletDetails,
        genericDetails,
    ] = await Promise.all([
        getFilteringModeDetails(),
        getEnabledRulesetsDetails(true),
        getScriptletDetails(),
        getGenericDetails(),
    ]);
    const toAdd = [];
    const context = {
        filteringModeDetails,
        rulesetsDetails,
        toAdd,
    };

    await Promise.all([
        registerScriptlet(context, scriptletDetails),
        registerCosmetic(context),
        registerGeneric(context, genericDetails),
        registerCustomFilters(context),
        registerPreventPopup(context),
        registerPreventNotificationPrompt(context),
        registerToolbarIconToggler(context),
    ]);

    ubolLog(`Unregistered all content (css/js)`);
    try {
        await browser.scripting.unregisterContentScripts();
    } catch(reason) {
        ubolErr(`unregisterContentScripts/${reason}`);
    }

    if ( toAdd.length !== 0 ) {
        ubolLog(`Registered ${toAdd.map(v => v.id)} content (css/js)`);
        try {
            await browser.scripting.registerContentScripts(toAdd);
        } catch(reason) {
            ubolErr(`registerContentScripts/${reason}`);
        }
    }

    await Promise.all([
        resetCSSCache(),
        registerJob('pruneCSSCache', Date.now() + 15 * 60 * 1000),
    ]);

    return true;
};

/******************************************************************************/

export async function getRegisteredContentScripts() {
    const scripts = await browser.scripting.getRegisteredContentScripts();
    return scripts.map(a => a.id);
}

/******************************************************************************/

export async function pruneCSSCache() {
    registerJob('pruneCSSCache', Date.now() + 15 * 60 * 1000);
    const MAX_CACHE_ENTRY_LOW = 256;
    const MAX_CACHE_ENTRY_HIGH = MAX_CACHE_ENTRY_LOW +
        Math.max(Math.round(MAX_CACHE_ENTRY_LOW / 8), 8);
    const keys = await sessionKeys() || [];
    const cacheKeys = keys.filter(a => a.startsWith('cache.css.'));
    if ( cacheKeys.length < MAX_CACHE_ENTRY_HIGH ) { return; }
    const entries = await Promise.all(cacheKeys.map(async a => {
        const entry = await sessionRead(a) || {};
        entry.key = a;
        return entry;
    }));
    entries.sort((a, b) => b.t - a.t);
    sessionRemove(entries.slice(MAX_CACHE_ENTRY_LOW).map(a => a.key));
}

/******************************************************************************/
