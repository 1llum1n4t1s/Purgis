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

/* global chrome */

(function uBOL_popupPrefilter() {

    const { hostname, href } = document.location;
    const hostnameBits = self.$hostnameBits$;
    const bitMask = self.$hostnameBitMask$;

    const hasBit = i =>
        (hostnameBits.charCodeAt(i / 6 | 0) - 48 >>> i % 6 & 1) !== 0;

    const maybeListed = hn => {
        let hash = 5381;
        for ( let i = 0; i < hn.length; i++ ) {
            hash = (hash << 5) + hash ^ hn.charCodeAt(i);
        }
        return hasBit(hash & bitMask) && hasBit(hash >>> 15 & bitMask);
    };

    const matchesHostname = ( ) => {
        for ( let pos = 0; ; ) {
            if ( maybeListed(hostname.slice(pos)) ) { return true; }
            pos = hostname.indexOf('.', pos) + 1;
            if ( pos === 0 || hostname.includes('.', pos) === false ) { return false; }
        }
    };

    const matchesURL = ( ) => {
        const url = href.toLowerCase();
        if ( self.$literals$.split('\n').some(a => url.includes(a)) ) { return true; }
        const regexes = self.$regexes$;
        for ( let i = 0; i < regexes.length; i += 2 ) {
            if ( url.includes(regexes[i+0]) === false ) { continue; }
            if ( new RegExp(regexes[i+1], 'i').test(href) ) { return true; }
        }
        return false;
    };

    if ( matchesHostname() === false && matchesURL() === false ) { return; }

    chrome.runtime.sendMessage({ what: 'injectPreventPopup' }).catch(( ) => { });

})();

void 0;
