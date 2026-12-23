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

// JSON with sorted properties and lists, without the private properties. Called
// for each rule many times: JSON.stringify() with a replacer is much slower.

export function stringifySorted(v) {
    if ( Array.isArray(v) ) {
        if ( typeof v[0] === 'string' ) { return JSON.stringify(v.sort()); }
        return `[${v.map(a => stringifySorted(a) ?? 'null').join()}]`;
    }
    if ( v instanceof Object === false ) { return JSON.stringify(v); }
    let out = '';
    for ( const k of Object.keys(v).sort() ) {
        if ( k.startsWith('_') ) { continue; }
        const s = stringifySorted(v[k]);
        if ( s === undefined ) { continue; }
        if ( out !== '' ) { out += ','; }
        out += `"${k}":${s}`;
    }
    return `{${out}}`;
}
