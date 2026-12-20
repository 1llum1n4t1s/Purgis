/*******************************************************************************

    Purgis - a comprehensive, efficient content blocker
    Copyright (C) 2014-present Raymond Hill
    Copyright (C) 2026-present Purgis contributors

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

*/

// Order of the lists, shared by both editions. The lists of the "regions"
// group go by language key (the 'jpn' of 'jpn-1'), the lists which Purgis adds
// after the stock ones of the same key, in the order of their names. The other
// nested groups put the preferred entries first, then go by name.

import { purgisAssets } from './purgis-assets.js';

const reEmojis = /\p{Emoji}+/gu;

// A group of lists (the Polish ones, say) has the key of its first list
const languageKeyOf = ([ key, details ]) => {
    if ( details.lists ) {
        const first = Object.entries(details.lists)[0];
        if ( first ) { return languageKeyOf(first); }
    }
    return details.langKey || key.split('-')[0].toLowerCase();
};

const isAdded = ([ key, details ]) =>
    details.downloadable === true || purgisAssets[key] !== undefined;

const nameOf = ([ key, details ]) =>
    String(details.title || details.name || key).replace(reEmojis, '');

// `entries` is `Object.entries()` of the lists of the group
export function sortRegionEntries(entries) {
    return entries.sort((a, b) => {
        const c = languageKeyOf(a).localeCompare(languageKeyOf(b));
        if ( c !== 0 ) { return c; }
        const aAdded = isAdded(a);
        const bAdded = isAdded(b);
        if ( aAdded !== bAdded ) { return aAdded ? 1 : -1; }
        if ( aAdded ) { return nameOf(a).localeCompare(nameOf(b)); }
        return a[0].localeCompare(b[0]);
    });
}

// Siblings below the top level of a group: the preferred ones first, then by
// name with the emojis left out
export function sortListEntries(entries) {
    return entries.sort((a, b) => {
        const aPreferred = a[1].preferred === true;
        const bPreferred = b[1].preferred === true;
        if ( aPreferred !== bPreferred ) { return aPreferred ? -1 : 1; }
        return nameOf(a).localeCompare(nameOf(b));
    });
}

// `parentkey` is the key of the group the entries belong to, `depth` is 0 for
// the groups themselves, which keep the order they are declared in
export function sortTreeEntries(entries, parentkey, depth) {
    if ( parentkey === 'regions' ) { return sortRegionEntries(entries); }
    if ( depth !== 0 ) { return sortListEntries(entries); }
    return entries;
}
