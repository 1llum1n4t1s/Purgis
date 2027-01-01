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

// Important!
// Isolate from global scope

// Start of local scope
(function uBOL_scriptletFrameworkBegin($SECRET_ID$) {

/******************************************************************************/

const scriptletGlobals = self[$SECRET_ID$] = {};

if ( typeof $SCRIPTLET_GLOBALS$ !== 'undefined' && self.$SCRIPTLET_GLOBALS$ === undefined ) {
    Object.assign(scriptletGlobals, $SCRIPTLET_GLOBALS$); // eslint-disable-line
}

/******************************************************************************/

self.$scriptletFunctions$

/******************************************************************************/

scriptletGlobals.origins = (( ) => {
    const docloc = document.location;
    const origins = [{ origin: docloc.origin, path: docloc.pathname }];
    if ( docloc.ancestorOrigins?.length ) {
        const topOrigin = docloc.ancestorOrigins[docloc.ancestorOrigins.length-1];
        if ( topOrigin !== 'null' ) {
            origins.push({ origin: topOrigin });
        } else if ( scriptletGlobals.topOrigin ) {
            origins.push({ origin: scriptletGlobals.topOrigin });
        }
    }
    const out = [];
    for ( let i = 0; i < origins.length; i++ ) {
        const { origin, path } = origins[i];
        const beg = origin.indexOf('://') + 3;
        if ( beg === 2 ) { continue; }
        const end = origin.indexOf(':', beg);
        const hn = origin.slice(beg, end > 0 ? end : undefined);
        if ( hn.length === 0 ) { continue; }
        const hns = [ hn ];
        for ( let pos = 0; ; ) {
            pos = hn.indexOf('.', pos) + 1;
            if ( pos === 0 ) { break; }
            hns.push(hn.slice(pos));
        }
        hns.push('*');
        const ens = [];
        for ( let hn of hns ) {
            for (;;) {
                const pos = hn.lastIndexOf('.');
                if ( pos === -1 ) { break; }
                hn = hn.slice(0, pos);
                ens.push(`${hn}.*`);
            }
        }
        ens.sort((a, b) => {
            const d = b.length - a.length;
            if ( d !== 0 ) { return d; }
            return a > b ? -1 : 1;
        });
        out.push({ hns, ens, path, i });
    }
    return out;
})();

scriptletGlobals.functionRefs = self.$scriptletFunctionRefs$;

/******************************************************************************/

scriptletGlobals.runScriptlets = (( ) => {
    const { functionRefs, origins } = scriptletGlobals;
    if ( origins.length === 0 ) { return ( ) => { }; }

    const targetsFromNames = (names, suffix) => names.map(a => {
        const hn = `${a}${suffix}`;
        const dot = hn.lastIndexOf('.');
        const label = dot === -1 ? '.' : hn.slice(dot + 1);
        const name = dot === -1 ? hn : hn.slice(0, dot);
        return {
            wholeKey: ` ${label}|`,
            dividedKey: ` ${label}/${name.length}|`,
            needle: ` ${name}`,
        };
    });
    const targetsFromOrigin = (entry, suffix = '') => ({
        hns: targetsFromNames(entry.hns, suffix),
        ens: targetsFromNames(entry.ens, suffix),
    });
    const documentTargets = targetsFromOrigin(origins[0]);
    const ancestorTargets = origins.filter(a => a.i !== 0)
        .map(a => targetsFromOrigin(a, '>>'));

    const collectRefs = (details, target, todo) => {
        const { hostnameIndex, hostnameRefs } = details;
        let key = target.wholeKey;
        let pos = hostnameIndex.indexOf(key);
        if ( pos === -1 ) {
            key = target.dividedKey;
            pos = hostnameIndex.indexOf(key);
            if ( pos === -1 ) { return; }
        }
        const sectionBeg = parseInt(hostnameIndex.slice(pos + key.length), 10);
        const section = hostnameRefs.slice(sectionBeg,
            hostnameRefs.indexOf(' . ', sectionBeg) + 1
        );
        const { needle } = target;
        pos = -1;
        for (;;) {
            pos = section.indexOf(needle, pos + 1);
            if ( pos === -1 ) { return; }
            const c = section.charAt(pos + needle.length);
            if ( c === '|' || c === ' ' ) { break; }
        }
        const beg = section.indexOf('|', pos) + 1;
        const end = section.indexOf(' ', beg);
        for ( const ref of JSON.parse(`[${section.slice(beg, end)}]`) ) {
            todo.add(ref);
        }
    };

    const collectRefsFromTargets = (details, targets, todo) => {
        for ( const target of targets.hns ) {
            collectRefs(details, target, todo);
        }
        if ( details.hasEntities === false ) { return; }
        for ( const target of targets.ens ) {
            collectRefs(details, target, todo);
        }
    };

    const collectRefsFromRegexes = (regexes, todo) => {
        const { hns, path } = origins[0];
        for ( let i = 0, n = regexes.length; i < n; i += 2 ) {
            const { needle, hn, pn } = regexes[i+0];
            let rehn, repn;
            for ( const target of hns ) {
                if ( target.includes(needle) === false ) { continue; }
                if ( rehn === undefined ) { rehn = new RegExp(hn); }
                if ( rehn.test(target) === false ) { continue; }
                if ( pn && path ) {
                    if ( repn === undefined ) { repn = new RegExp(pn); }
                    if ( repn.test(path) === false ) { continue; }
                }
                for ( const ref of JSON.parse(`[${regexes[i+1]}]`) ) {
                    todo.add(ref);
                }
            }
        }
    };

    const stringAt = (packed, index) => {
        if ( typeof packed !== 'string' ) { return packed[index]; }
        let beg = 0;
        for ( let i = 0; i < index; i++ ) {
            beg = packed.indexOf('\x7F', beg) + 1;
        }
        const end = packed.indexOf('\x7F', beg);
        return packed.slice(beg, end === -1 ? undefined : end);
    };

    return details => {
        const todo = new Set();
        collectRefsFromTargets(details, documentTargets, todo);
        if ( details.hasAncestors ) {
            for ( const targets of ancestorTargets ) {
                collectRefsFromTargets(details, targets, todo);
            }
        }
        collectRefsFromRegexes(details.regexes, todo);
        if ( todo.size === 0 || todo.has(0) ) { return; }
        const { arglists, args } = details;
        for ( const ref of todo ) {
            if ( ref < 0 ) { continue; }
            if ( todo.has(~ref) ) { continue; }
            const arglist = JSON.parse(`[${stringAt(arglists, ref)}]`);
            const fn = functionRefs[arglist[0]];
            try { fn(...arglist.slice(1).map(a => stringAt(args, a))); }
            catch { }
        }
    };
})();

/******************************************************************************/

// End of local scope
})(self.$scriptletSecret$);

void 0;
