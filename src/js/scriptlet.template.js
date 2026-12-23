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

// ruleset: $rulesetId$

// Important!
// Isolate from global scope

// Start of local scope
(function uBOL_scriptlets($SECRET_ID$) {

/******************************************************************************/

const scriptletGlobals = self[$SECRET_ID$];

if ( scriptletGlobals.origins.length === 0 ) { return; }

/******************************************************************************/

const $hasHostnames$ = self.$hasHostnames$;
const $hasEntities$ = self.$hasEntities$;
const $hasAncestors$ = self.$hasAncestors$;
const $hasRegexes$ = self.$hasRegexes$;

/******************************************************************************/

const todo = new Set();

if ( $hasHostnames$ ) {
    // One string instead of arrays: this code is injected in all frames, and
    // creating thousands of array entries each time is costly.
    // Format: ` hostname|refs hostname|refs `
    const hostnameRefs = self.$scriptletHostnameRefs$;
    // Where the hostnames of a given length start, to search only these:
    // `[ length, start, length, start, ..., 0, end ]`
    const hostnameIndex = self.$scriptletHostnameIndex$;
    const collectRefs = hn => {
        let i = 0;
        while ( hostnameIndex[i] !== hn.length ) {
            i += 2;
            if ( i >= hostnameIndex.length ) { return; }
        }
        const start = hostnameIndex[i+1];
        const needle = ` ${hn}|`;
        // The last space is shared with the next length
        const pos = hostnameRefs.slice(start, hostnameIndex[i+3] + 1).indexOf(needle);
        if ( pos === -1 ) { return; }
        const beg = start + pos + needle.length;
        const end = hostnameRefs.indexOf(' ', beg);
        for ( const ref of JSON.parse(`[${hostnameRefs.slice(beg, end)}]`) ) {
            todo.add(ref);
        }
    };
    const collectRefsFromOrigin = (hnDetails, suffix = '') => {
        for ( const hn of hnDetails.hns ) {
            collectRefs(`${hn}${suffix}`);
        }
        if ( $hasEntities$ ) {
            for ( const en of hnDetails.ens ) {
                collectRefs(`${en}${suffix}`);
            }
        }
    };
    collectRefsFromOrigin(scriptletGlobals.origins[0]);
    if ( $hasAncestors$ ) {
        for ( const entry of scriptletGlobals.origins ) {
            if ( entry.i === 0 ) { continue; }
            collectRefsFromOrigin(entry, '>>');
        }
    }
}

if ( $hasRegexes$ ) {
    const scriptletFromRegexes = self.$scriptletFromRegexes$;
    const { hns, path } = scriptletGlobals.origins[0];
    for ( let i = 0, n = scriptletFromRegexes.length; i < n; i += 2 ) {
        const { needle, hn, pn } = scriptletFromRegexes[i+0];
        let rehn, repn;
        for ( const target of hns ) {
            if ( target.includes(needle) === false ) { continue; }
            if ( rehn === undefined ) { rehn = new RegExp(hn); }
            if ( rehn.test(target) === false ) { continue; }
            if ( pn && path ) {
                if ( repn === undefined ) { repn = new RegExp(pn); }
                if ( repn.test(path) === false ) { continue; }
            }
            for ( const ref of JSON.parse(`[${scriptletFromRegexes[i+1]}]`) ) {
                todo.add(ref);
            }
        }
    }
}

// Execute scriptlets
if ( todo.size && todo.has(0) === false ) {
    const arglists = self.$scriptletArglists$;
    const args = self.$scriptletArgs$;
    const { functionRefs } = scriptletGlobals;
    for ( const ref of todo ) {
        if ( ref < 0 ) { continue; }
        if ( todo.has(~ref) ) { continue; }
        const arglist = JSON.parse(`[${arglists[ref]}]`);
        const fn = functionRefs[arglist[0]];
        try { fn(...arglist.slice(1).map(a => args[a])); }
        catch { }
    }
}

/******************************************************************************/

// End of local scope
})(self.$scriptletSecret$);

void 0;
