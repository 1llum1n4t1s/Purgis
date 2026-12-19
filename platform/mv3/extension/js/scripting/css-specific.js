/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2019-present Raymond Hill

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

/* global chrome */

// Important!
// Isolate from global scope
(async function uBOL_cssSpecific() {

/******************************************************************************/

const { isolatedAPI } = self;

const sessionRead = async function(key) {
    try {
        const bin = await chrome.storage.session.get(key);
        return bin?.[key] ?? undefined;
    } catch {
    }
};

const sessionWrite = function(key, data) {
    try {
        chrome.storage.session.set({ [key]: data });
    } catch {
    }
};

const localReadMany = async function(keys) {
    try {
        return await chrome.storage.local.get(keys) ?? {};
    } catch {
    }
    return {};
};

// Must mirror scripting-manager.js's version

const SPECIFIC_BUCKET_COUNT = 512;
const SPECIFIC_BUCKET_PREFIX = 'css.specific.bucket.';
const SPECIFIC_REGEXES_KEY = 'css.specific.regexes';

const specificBucketFromHostname = hn => {
    let hash = 5381;
    for ( let i = 0; i < hn.length; i++ ) {
        hash = (hash << 5) + hash ^ hn.charCodeAt(i);
    }
    return (hash >>> 0) % SPECIFIC_BUCKET_COUNT;
};

const fillCache = async function() {
    const needles = new Set([
        ...isolatedAPI.contexts.hostnames,
        ...isolatedAPI.contexts.entities,
    ]);
    const bucketKeys = new Set();
    for ( const needle of needles ) {
        bucketKeys.add(`${SPECIFIC_BUCKET_PREFIX}${specificBucketFromHostname(needle)}`);
    }
    const bin = await localReadMany([
        'filteringModeDetails',
        SPECIFIC_REGEXES_KEY,
        ...bucketKeys,
    ]);

    const selectors = new Set();
    const exceptions = new Set();
    const addEntry = entry => {
        for ( const selector of entry[0] ) { selectors.add(selector); }
        for ( const selector of entry[1] ) { exceptions.add(selector); }
    };
    for ( const key of bucketKeys ) {
        const bucket = bin[key] ?? [];
        for ( let i = 0; i < bucket.length; i += 2 ) {
            if ( needles.has(bucket[i+0]) ) { addEntry(bucket[i+1]); }
        }
    }
    const regexes = bin[SPECIFIC_REGEXES_KEY] ?? [];
    for ( let i = 0; i < regexes.length; i += 3 ) {
        if ( thisHostname.includes(regexes[i+0]) === false ) { continue; }
        if ( new RegExp(regexes[i+1]).test(thisHostname) === false ) { continue; }
        addEntry(regexes[i+2]);
    }

    const skip = bin.filteringModeDetails?.none.some(a => {
        if ( topHostname.endsWith(a) === false ) { return false; }
        const n = a.length;
        return topHostname.length === n || topHostname.at(-n-1) === '.';
    });
    for ( const selector of exceptions ) {
        selectors.delete(selector);
    }
    if ( skip ) {
        selectors.clear();
    }
    cacheEntry.s = [];
    cacheEntry.p = [];
    for ( const selector of selectors ) {
        if ( selector.startsWith('{') ) {
            cacheEntry.p.push(JSON.parse(selector));
        } else {
            cacheEntry.s.push(selector);
        }
    }
    return cacheEntry;
};

const topHostname = isolatedAPI.contexts.topHostname;
const thisHostname = document.location.hostname || '';
const cachePath = topHostname !== thisHostname ? `${topHostname}/` : '';
const cacheKey = `cache.css.${cachePath}${thisHostname}`;

let cacheEntry = await sessionRead(cacheKey) ?? { t: 0 };
if ( cacheEntry.t === 0 ) {
    cacheEntry = await fillCache();
}
const now = Math.round(Date.now() / (5 * 60000));
const since = now - cacheEntry.t;
if ( since > 1 ) {
    cacheEntry.t = now;
    sessionWrite(cacheKey, cacheEntry);
}

const { s, p } = cacheEntry;

if ( s.length !== 0 ) {
    self.cssAPI.insert(`${s.join(',\n')}{display:none!important;}`, true);
}

if ( p.length === 0 ) { return; }

if ( self.ProceduralFiltererAPI === undefined ) {
    self.ProceduralFiltererAPI = chrome.runtime.sendMessage({
        what: 'injectCSSProceduralAPI'
    }).catch(( ) => {
    });
}

await self.ProceduralFiltererAPI;
self.listsProceduralFiltererAPI = new self.ProceduralFiltererAPI();

const declaratives = p.filter(a => a.cssable);
if ( declaratives.length !== 0 ) {
    self.listsProceduralFiltererAPI.addDeclaratives(declaratives);
}
const procedurals = p.filter(a => !a.cssable);
if ( procedurals.length !== 0 ) {
    self.listsProceduralFiltererAPI.addProcedurals(procedurals);
}

/******************************************************************************/

})();

void 0;
