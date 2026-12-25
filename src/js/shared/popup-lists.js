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

// The filter lists in the popup, shared by both editions: a tab with a search
// field and one switch per list. The lists which are on come
// first, the others follow by group. A row stays where it is after it was
// switched, so that the next click does not land on another list.
//
// Each edition says how to get the lists, how to switch one and how to reload
// the page. The background applies the switches one after the other, so a click
// does not have to wait for the previous one, and closing the popup loses none.

import { dom, qs$, qsa$ } from '../dom.js';
import { groupNameOf, renderNumber, searchRegExpOf } from './list-tree.js';
import { i18n, i18n$ } from '../i18n.js';
import { listDescriptionOf } from './list-view.js';
import { sortTreeEntries } from './list-order.js';

/******************************************************************************/

// The groups in the order of the filter lists page. A list of another group is
// shown with the miscellaneous ones.
const groupOrder = [
    'default',
    'ads',
    'privacy',
    'malware',
    'multipurpose',
    'cookies',
    'social',
    'annoyances',
    'misc',
    'regions',
    'imported',
    'custom',
];

/******************************************************************************/

// load():             resolves with `{ lists, max }`. A list has `key`, `name`,
//                     `on`, `group`, and may have `descKey`, `locked` (set by
//                     the administrator), `counted` (counts towards `max`) and
//                     the fields the order depends on (see list-order.js).
// toggle(key, state): resolves with `{ on, failed, error }`: the keys of the
//                     lists which are on, the keys of those which could not be
//                     downloaded, whether some rules were refused.
// canReload():        whether there is a page to reload
// reload():           reloads the page
export function initPopupLists({ load, toggle, canReload, reload }) {
    const rows = qs$('#filterListsRows');
    const input = qs$('#filterListsSearch');
    const noMatch = qs$('#filterListsNoMatch');
    const note = qs$('#filterListsNote');
    const reloadNotice = qs$('#filterListsReload');

    // key => { list, button, pending }
    const entries = new Map();
    let max = Infinity;
    let loading = false;

    const showNote = (lines = []) => {
        dom.text(note, lines.join('\n'));
        note.hidden = lines.length === 0;
    };

    const renderState = ({ list, button, pending }) => {
        dom.cl.toggle(button, 'on', list.on);
        dom.attr(button, 'aria-checked', list.on ? 'true' : 'false');
        dom.attr(button, 'aria-busy', pending !== 0 ? 'true' : null);
    };

    // The browser limits how many of the lists of the package can be on
    const renderLimit = ( ) => {
        let count = 0;
        for ( const { list } of entries.values() ) {
            if ( list.counted && list.on ) { count += 1; }
        }
        const atLimit = count >= max;
        for ( const { list, button } of entries.values() ) {
            button.disabled = list.locked === true ||
                atLimit && list.counted === true && list.on === false;
        }
        const limitNote = qs$('#filterListsLimit');
        limitNote.hidden = atLimit === false;
        dom.text(limitNote, atLimit
            ? i18n$('rulesetLimitReached').replace('{{count}}', renderNumber(max))
            : ''
        );
    };

    const onClick = async key => {
        const entry = entries.get(key);
        const { list } = entry;
        const state = list.on === false;
        list.on = state;
        entry.pending += 1;
        renderState(entry);
        renderLimit();
        showNote();
        let result;
        try {
            result = await toggle(key, state);
        } catch {
        }
        entry.pending -= 1;
        // Show what is in effect. The lists with a switch still to be applied
        // keep showing what the user asked for.
        let refused = false;
        if ( Array.isArray(result?.on) ) {
            const on = new Set(result.on);
            refused = on.has(key) !== state && entry.pending === 0;
            for ( const other of entries.values() ) {
                if ( other.pending !== 0 ) { continue; }
                other.list.on = on.has(other.list.key);
                renderState(other);
            }
        } else {
            refused = true;
            if ( entry.pending === 0 ) { list.on = state === false; }
            renderState(entry);
        }
        renderLimit();
        const lines = [];
        if ( refused ) {
            lines.push(i18n$('settingApplyFailed'));
        } else if ( result?.error ) {
            lines.push(i18n$('filtersSavedNotApplied'));
        }
        const failed = (result?.failed ?? [])
            .filter(key => entries.get(key)?.list.on)
            .map(key => entries.get(key).list.name);
        if ( failed.length !== 0 ) {
            lines.push(i18n$('popupListsFailed')
                .replace('{{names}}', ( ) => failed.join(', '))
            );
        }
        if ( lines.length !== 0 ) { showNote(lines); }
        if ( refused === false && canReload() ) {
            reloadNotice.hidden = false;
        }
    };

    const createRow = list => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'p-switch';
        button.setAttribute('role', 'switch');
        const caption = document.createElement('span');
        caption.className = 'caption';
        // The names are not translated: keep their own direction
        const name = document.createElement('bdi');
        name.append(i18n.patchUnicodeFlags(list.name));
        caption.append(name);
        const toggle = document.createElement('span');
        toggle.className = 'p-toggle';
        toggle.setAttribute('aria-hidden', 'true');
        button.append(caption, toggle);
        const description = listDescriptionOf(list.descKey ?? list.key, i18n$);
        if ( description !== '' ) { button.title = description; }
        button.addEventListener('click', ( ) => { onClick(list.key); });
        const entry = { list, button, pending: 0 };
        entries.set(list.key, entry);
        renderState(entry);
        return button;
    };

    const createGroup = (name, lists) => {
        const group = document.createElement('div');
        group.className = 'p-list-group';
        group.setAttribute('role', 'group');
        if ( name !== '' ) {
            const heading = document.createElement('h3');
            heading.className = 'p-switch-heading';
            heading.id = `filterListsGroup${rows.childElementCount}`;
            heading.textContent = name;
            group.setAttribute('aria-labelledby', heading.id);
            group.append(heading);
        } else {
            group.setAttribute('aria-label', i18n$('aboutFilterLists'));
        }
        group.append(...lists.map(createRow));
        rows.append(group);
    };

    const render = lists => {
        const groups = new Map(groupOrder.map(name => [ name, [] ]));
        for ( const list of lists ) {
            const group = groups.get(list.group) ?? groups.get('misc');
            group.push(list);
        }
        const sorted = [];
        for ( const [ name, group ] of groups ) {
            // The depth is the one of the lists inside of a group
            const treeEntries = sortTreeEntries(
                group.map(list => [ list.key, list ]), name, 1
            );
            sorted.push([ name, treeEntries.map(a => a[1]) ]);
        }
        rows.replaceChildren();
        entries.clear();
        const on = sorted.flatMap(([ , group ]) => group.filter(a => a.on));
        if ( on.length !== 0 ) { createGroup('', on); }
        for ( const [ name, group ] of sorted ) {
            const off = group.filter(a => a.on === false);
            if ( off.length === 0 ) { continue; }
            createGroup(groupNameOf(name, i18n$), off);
        }
        renderLimit();
    };

    const search = ( ) => {
        const re = searchRegExpOf(input.value.trim());
        let found = false;
        for ( const { list, button } of entries.values() ) {
            const match = re === null || re.test(`${list.name}\n${button.title}`);
            button.hidden = match === false;
            found ||= match;
        }
        for ( const group of qsa$(rows, '.p-list-group') ) {
            group.hidden = qs$(group, '.p-switch:not([hidden])') === null;
        }
        rows.hidden = found === false;
        rows.scrollTop = 0;
        noMatch.hidden = found || entries.size === 0;
        dom.text(noMatch, noMatch.hidden ? '' : i18n$('listsNoMatch')
            .replace('{{query}}', ( ) => input.value.trim())
        );
    };

    dom.on(input, 'input', search);

    dom.on(qs$(reloadNotice, 'button'), 'click', ( ) => {
        reloadNotice.hidden = true;
        reload();
    });

    // The lists are asked for when the tab is first shown, not each time the
    // popup is
    return async function show() {
        if ( entries.size !== 0 || loading ) { return; }
        loading = true;
        showNote();
        dom.attr(rows, 'aria-busy', 'true');
        try {
            const response = await load();
            max = response.max ?? Infinity;
            render(response.lists);
            search();
        } catch {
            showNote([ i18n$('popupListsUnavailable') ]);
        }
        dom.attr(rows, 'aria-busy', null);
        loading = false;
    };
}
