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

/* globals classesFromNode, idFromNode */

/******************************************************************************/

// Important!
// Isolate from global scope
(function uBOL_cssGeneric() {

const genericSelectorMaps = (self.genericSelectorMaps ?? []).filter(a => a.length);
self.genericSelectorMaps = undefined;

const genericDetails = self.genericDetails ?? [];
self.genericDetails = undefined;

if ( genericDetails.length === 0 ) { return; }
if ( document.documentElement === null ) { return; }

/******************************************************************************/

const maxSurveyTimeSlice = 4;
const maxSurveyNodeSlice = 64;
// eslint-disable-next-line no-unused-vars -- 埋め込む hashes-from-node.js が使う
const seenHashes = new Set();
const newHashes = new Set();
const pendingSelectors = [];
const pendingStyles = [];
const stopAllRatio = 0.95; // To be investigated

let surveyCount = 0;
let surveyMissCount = 0;
let styleSheetTimer;
let processTimer;
let domChangeTimer;
let lastDomChange = Date.now();

/******************************************************************************/

const pendingNodes = {
    addedNodes: [],
    nodeSet: new Set(),
    add(node) {
        this.addedNodes.push(node);
    },
    next(out) {
        for ( const added of this.addedNodes ) {
            if ( added.isConnected === false ) { continue; }
            if ( this.nodeSet.has(added) ) { continue; }
            this.nodeSet.add(added);
            if ( added.firstElementChild === null ) { continue; }
            for ( const descendant of added.querySelectorAll('[id],[class]') ) {
                this.nodeSet.add(descendant);
            }
        }
        this.addedNodes.length = 0;
        for ( const node of this.nodeSet ) {
            this.nodeSet.delete(node);
            out.push(node);
            if ( out.length === maxSurveyNodeSlice ) { break; }
        }
    },
    hasNodes() {
        return this.addedNodes.length !== 0 || this.nodeSet.size !== 0;
    },
};

/******************************************************************************/

// eslint-disable-next-line no-unused-vars -- 埋め込む hash-from-str.js が使う
const hashMask = 0xFFFF;
// @include hash-from-str.js
// @include hashes-from-node.js

/******************************************************************************/

// A selector map is an array of strings, the array size is a power of 2. Must
// mirror packLowlyGeneric() in make-rulesets.js.

const processPendingHashes = ( ) => {
    for ( const hash of newHashes ) {
        const needle = `\x7F${hash} `;
        for ( const selectorMap of genericSelectorMaps ) {
            const bucket = selectorMap[hash & selectorMap.length - 1];
            const pos = bucket.indexOf(needle);
            if ( pos === -1 ) { continue; }
            const beg = pos + needle.length;
            pendingSelectors.push(bucket.slice(beg, bucket.indexOf('\x7F', beg)));
        }
    }
};

/******************************************************************************/

const exceptPendingSelectors = ( ) => {
    if ( exceptionSet.size === 0 ) { return pendingSelectors.join(',\n'); }
    const exceptions = Array.from(exceptionSet);
    return pendingSelectors.map(selectors =>
        exceptions.some(a => selectors.includes(a))
            ? selectors.split(',\n').filter(a => exceptionSet.has(a) === false).join(',\n')
            : selectors
    ).filter(a => a !== '').join(',\n');
};

/******************************************************************************/

const uBOL_processNodes = ( ) => {
    const t0 = performance.now();
    const nodes = [];
    const deadline = t0 + maxSurveyTimeSlice;
    for (;;) {
        pendingNodes.next(nodes);
        if ( nodes.length === 0 ) { break; }
        for ( const node of nodes ) {
            idFromNode(node);
            classesFromNode(node);
        }
        nodes.length = 0;
        if ( performance.now() >= deadline ) { break; }
    }
    surveyCount += 1;
    // Nodes left over because of the time slice must not wait for the next
    // DOM mutation: resume surveying them in a later task.
    if ( pendingNodes.hasNodes() && processTimer === undefined ) {
        processTimer = self.setTimeout(( ) => {
            processTimer = undefined;
            uBOL_processNodes();
        }, 16);
    }
    processPendingHashes();
    const styleSheetSelectors = exceptPendingSelectors();
    newHashes.clear();
    pendingSelectors.length = 0;
    if ( styleSheetSelectors === '' ) {
        surveyMissCount += 1;
        if ( surveyCount >= 64 ) {
            if ( (surveyMissCount / surveyCount) >= stopAllRatio ) {
                stopAll(`too many misses in surveyor (${surveyMissCount}/${surveyCount})`);
            }
        }
        return;
    }
    surveyMissCount = 0;
    pendingStyles.push(`${styleSheetSelectors}{display:none!important;}`);
    if ( styleSheetTimer !== undefined ) { return; }
    styleSheetTimer = self.requestAnimationFrame(( ) => {
        styleSheetTimer = undefined;
        self.cssAPI.insert(pendingStyles.join('\n'));
        pendingStyles.length = 0;
    });
};

/******************************************************************************/

const uBOL_processChanges = mutations => {
    for ( const mutation of mutations ) {
        if ( mutation.type === 'childList' ) {
            for ( const added of mutation.addedNodes ) {
                if ( added.nodeType !== 1 ) { continue; }
                if ( added.parentElement === null ) { continue; }
                pendingNodes.add(added);
            }
        } else if ( mutation.attributeName === 'class' ) {
            classesFromNode(mutation.target);
        } else {
            idFromNode(mutation.target);
        }
    }
    if ( pendingNodes.hasNodes() === false ) {
        if ( newHashes.size === 0 ) { return; }
    }
    lastDomChange = Date.now();
    if ( processTimer !== undefined ) { return; }
    processTimer = self.setTimeout(( ) => {
        processTimer = undefined;
        uBOL_processNodes();
    }, 64);
};

/******************************************************************************/

const stopAll = ( ) => {
    if ( domChangeTimer !== undefined ) {
        self.clearTimeout(domChangeTimer);
        domChangeTimer = undefined;
    }
    if ( domMutationObserver ) {
        domMutationObserver.disconnect();
        domMutationObserver.takeRecords();
        domMutationObserver = undefined;
    }
    genericSelectorMaps.length = 0;
};

/******************************************************************************/

// Perform once:
// - Inject highly generics
// - Collate exceptions matching current context

const exceptionSet = new Set();
for ( const entry of genericDetails ) {
    const { highlyGeneric, exceptions, hostnames } = entry;
    if ( highlyGeneric ) {
        pendingSelectors.push(highlyGeneric);
    }
    if ( hostnames.length === 0 ) { continue; }
    let i = -1;
    for ( const hostname of self.isolatedAPI.contexts.hostnames ) {
        i = self.isolatedAPI.binarySearch(hostnames, hostname, i);
        if ( i >= 0 ) {
            exceptions[i].split('\n').forEach(a => exceptionSet.add(a));
        } else {
            i = ~i + 1;
        }
    }
    if ( entry.hasEntities ) {
        i = -1;
        for ( const entity of self.isolatedAPI.contexts.entities ) {
            i = self.isolatedAPI.binarySearch(hostnames, entity, i);
            if ( i >= 0 ) {
                exceptions[i].split('\n').forEach(a => exceptionSet.add(a));
            } else {
                i = ~i + 1;
            }
        }
    }
}
genericDetails.length = 0;

/******************************************************************************/

// Start applying generic cosmetic filters

pendingNodes.add(document.documentElement);
uBOL_processNodes();

let domMutationObserver = new MutationObserver(uBOL_processChanges);
domMutationObserver.observe(document, {
    attributeFilter: [ 'class', 'id' ],
    attributes: true,
    childList: true,
    subtree: true,
});

const needDomChangeObserver = ( ) => {
    domChangeTimer = undefined;
    if ( domMutationObserver === undefined ) { return; }
    if ( (Date.now() - lastDomChange) > 30000 ) {
        return stopAll('no more DOM changes');
    }
    domChangeTimer = self.setTimeout(needDomChangeObserver, 30000);
};

needDomChangeObserver();

/******************************************************************************/

})();

/******************************************************************************/
