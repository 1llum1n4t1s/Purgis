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

    Home: https://github.com/gorhill/uBlock/

*/

/******************************************************************************/

(( ) => {
    if ( self !== self.top ) { return; }

    const { preventPopupDetails } = self;
    if ( Array.isArray(preventPopupDetails) === false ) { return; }
    self.preventPopupDetails = undefined;

    const docloc = self.preventPopupTarget;
    const href = docloc.href;
    const targets = docloc.hostname.split('.').map((e, i, a) =>
        a.slice(i).join('.')
    );

    // `hostnames` is ` hostname hostname `: one string instead of an array,
    // since this data is evaluated in all pages.
    const matchesHostname = hostnames =>
        targets.some(target => hostnames.includes(` ${target} `));

    const regexSearch = regexes => {
        for ( let i = 0; i < regexes.length; i += 2 ) {
            if ( href.includes(regexes[i+0]) === false ) { continue; }
            const entries = JSON.parse(regexes[i+1]);
            for ( const entry of entries ) {
                if ( entry.xto && matchesHostname(entry.xto) ) { continue; }
                if ( entry.to && matchesHostname(entry.to) === false ) { continue; }
                const re = new RegExp(entry.re, entry.f);
                if ( re.test(href) === false ) { continue; }
                return i;
            }
        }
        return -1;
    }

    let shouldClose = false;
    for ( const { block } of preventPopupDetails ) {
        if ( matchesHostname(block.hostnames) === false ) {
            if ( regexSearch(block.regexes) === -1 ) { continue; }
        }
        shouldClose = true;
        break;
    }
    if ( shouldClose === false ) { return; }
    for ( const { allow } of preventPopupDetails ) {
        if ( matchesHostname(allow.hostnames) === false ) {
            if ( regexSearch(allow.regexes) === -1 ) { continue; }
        }
        shouldClose = false;
        break;
    }
    if ( shouldClose === false ) { return; }
    
    self.close();
})();

/******************************************************************************/

void 0;