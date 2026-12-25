/*******************************************************************************

    Purgis - a comprehensive, efficient content blocker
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

// What the filter lists page of both editions shows on the rows of the lists:
// the description, the note about overlapping lists and the search. The markup
// of a row differs between the editions, the class names used here do not.

import { dom, qs$, qsa$ } from '../dom.js';
import { notesFromOverlaps, overlapText } from './list-overlap.js';
import { searchRegExpOf } from './list-tree.js';

const leafSelector = '#lists .listEntry[data-role="leaf"]';

/******************************************************************************/

// The one-line description of a list in the language of the display, or '' (the
// lists the user adds have none). The message is named after the key of the
// list in lower case: 'ublock-filters' is 'listDesc_ublock_filters'.
// `translate` is the `i18n$` of the edition.
export const listDescriptionOf = (listkey, translate) =>
    translate(`listDesc_${listkey.replace(/[^A-Za-z0-9]/g, '_').toLowerCase()}`);

/******************************************************************************/

// Marks the enabled lists whose content mostly is in another enabled list. The
// answer comes after the lists are shown, and only the last request counts.
//   load():       resolves with the overlaps found by the background
//   keyOf(entry): the key of the list of a row
//   nameOf(key):  the name of a list, or a falsy value if it is not in the page
let lastOverlapsRequest = 0;

export async function renderListOverlaps({ load, keyOf, nameOf, translate }) {
    const request = lastOverlapsRequest += 1;
    const overlaps = await load();
    if ( request !== lastOverlapsRequest ) { return; }
    const notes = notesFromOverlaps(Array.isArray(overlaps) ? overlaps : []);
    for ( const listEntry of qsa$(leafSelector) ) {
        const note = notes.get(keyOf(listEntry));
        const name = note && nameOf(note.other);
        const text = name ? overlapText(note, name, translate) : '';
        dom.text(qs$(listEntry, '.listoverlap'), text);
        dom.cl.toggle(listEntry, 'overlapping', text !== '');
    }
}

/******************************************************************************/

// Wires the search field and the button to clear it.
//   haystackOf(entry): the text to search for a row, undefined to skip the row
export function bindListSearch(input, { haystackOf, translate }) {
    const search = ( ) => {
        const pattern = input.value.trim();
        dom.cl.toggle('#lists', 'searchMode', pattern !== '');
        const noMatch = qs$('#listsNoMatch');
        if ( pattern === '' ) {
            noMatch.hidden = true;
            return;
        }
        const re = searchRegExpOf(pattern);
        for ( const listEntry of qsa$(leafSelector) ) {
            const haystack = haystackOf(listEntry);
            if ( haystack === undefined ) { continue; }
            dom.cl.toggle(listEntry, 'searchMatch', re.test(haystack));
        }
        // A group matches when one of its lists does, at any depth
        for ( const listEntry of qsa$('#lists .listEntry:not([data-role="leaf"])') ) {
            dom.cl.toggle(listEntry, 'searchMatch',
                qs$(listEntry, '[data-role="leaf"].searchMatch') !== null
            );
        }
        // Nothing found: say so, and offer to clear the search
        const found = qs$(`${leafSelector}.searchMatch`) !== null;
        noMatch.hidden = found;
        if ( found ) { return; }
        dom.text('#listsNoMatchText',
            translate('listsNoMatch').replace('{{query}}', ( ) => pattern)
        );
    };
    dom.on(input, 'input', search);
    dom.on('#listsNoMatchClear', 'click', ( ) => {
        input.value = '';
        search();
        input.focus();
    });
}
