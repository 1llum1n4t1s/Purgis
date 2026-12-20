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

// A list of rows of "a name, an optional note and one button", shared by both
// editions: the trusted sites of Purgis and the site settings of Purgis Lite.
// What the button does is up to the caller; it listens on the list and reads
// the `data` of the row from the clicked <li>.
//
// This layer does not use vAPI, ext.js or i18n: the texts come in with the rows.

/******************************************************************************/

// Draw the rows into a `ul` (it gets the `entryList` class that styles the
// rows), replacing what it held. A row is
//   name:            the text of the row
//   note:            optional text after the name (a mode, a warning)
//   invalid:         mark the row as invalid (the note and name turn red)
//   pending:         mark the row as one that is going away (struck through)
//   data:            optional `data-*` values of the <li>
//   actionLabel:     the text of the button
//   actionAriaLabel: the accessible name of the button
// With `fallbackFocus` (an element), the keyboard position is kept: when the
// focus was inside the list it goes to the button of the same row number, the
// last one if the list got shorter, or to `fallbackFocus` if no row is left.
// Returns the number of rows.
export function renderEntryRows(list, rows, { fallbackFocus } = {}) {
    const active = document.activeElement;
    const focused = fallbackFocus && list.contains(active)
        ? Array.from(list.children).indexOf(active.closest('li'))
        : -1;
    list.classList.add('entryList');
    const fragment = document.createDocumentFragment();
    for ( const row of rows ) {
        const li = document.createElement('li');
        if ( row.data ) {
            Object.assign(li.dataset, row.data);
        }
        const name = document.createElement('span');
        name.className = 'entryName';
        name.textContent = row.name;
        li.append(name);
        if ( row.invalid ) {
            li.classList.add('invalid');
        }
        if ( row.pending ) {
            li.classList.add('pending');
        }
        if ( row.note !== undefined ) {
            const note = document.createElement('span');
            note.className = 'entryNote';
            note.textContent = row.note;
            li.append(note);
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'entryAction';
        button.textContent = row.actionLabel;
        button.setAttribute('aria-label', row.actionAriaLabel);
        li.append(button);
        fragment.append(li);
    }
    list.replaceChildren(fragment);
    if ( focused !== -1 ) {
        const items = list.children;
        const item = items[Math.min(focused, items.length - 1)];
        (item ? item.querySelector('.entryAction') : fallbackFocus).focus();
    }
    return rows.length;
}

/******************************************************************************/
