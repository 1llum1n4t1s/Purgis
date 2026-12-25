/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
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

/******************************************************************************/

// The parts of a text: its lines, or its blocks separated by `---`. Each one
// spans up to the start of the next one.
function partsOf(text, blocks) {
    const reEnd = blocks ? /^---[^\S\n]*(?:\n|$)/gm : /\n|$/g;
    const parts = [];
    let from = 0;
    while ( from < text.length ) {
        reEnd.lastIndex = from;
        const match = reEnd.exec(text);
        const end = match ? match.index : text.length;
        const to = match ? end + match[0].length : end;
        const part = text.slice(from, end).replace(/^\n+/, '').trimEnd();
        if ( part !== '' ) { parts.push({ part, from, to }); }
        from = to;
    }
    return parts;
}

// Merge what was saved elsewhere into a text being edited, so that saving the
// text does not undo it.
//
//   base:   the text before it was edited
//   edited: the text being edited
//   saved:  the text which was saved in the meantime
//
// Return the changes to make to `edited`. The text is not replaced as a whole,
// which would move the cursor.

export function mergeEdits(base, edited, saved, blocks = false) {
    const mine = partsOf(edited, blocks);
    const [ before, current, after ] = [
        partsOf(base, blocks), mine, partsOf(saved, blocks)
    ].map(parts => new Set(parts.map(a => a.part)));
    const changes = [];
    for ( const { part, from, to } of mine ) {
        if ( before.has(part) === false || after.has(part) ) { continue; }
        changes.push({ from, to });
    }
    const added = Array.from(after).filter(a =>
        before.has(a) === false && current.has(a) === false
    );
    if ( added.length === 0 ) { return changes; }
    // The last line is left as is: it may be where the user is typing
    const insert = (blocks ? '\n---\n' : '\n') +
        added.join(blocks ? '\n---\n' : '\n') + '\n';
    changes.push({ from: edited.length, insert });
    return changes;
}

/******************************************************************************/

// Execute `op`, which gives the focus to an editor, without moving the focus
export function keepFocus(op) {
    const focused = document.activeElement;
    op();
    if ( focused === document.activeElement ) { return; }
    if ( focused === null || focused === document.body ) {
        document.activeElement?.blur();
    } else {
        focused.focus();
    }
}

/******************************************************************************/
