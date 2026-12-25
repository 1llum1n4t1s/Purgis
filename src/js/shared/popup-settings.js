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

// The settings in the popup, shared by both editions: switches, and rows of
// buttons for a choice, by group. What needs more room or a file (site lists,
// backup) is only in the dashboard, which the button below opens.

import { dom, qs$ } from '../dom.js';
import { i18n$ } from '../i18n.js';

/******************************************************************************/

// load():          resolves with an array of `{ title, items }`. An item has
//                  `key`, `label`, `value`, and may have `note`, `disabled`
//                  (the reason to show, or true), `choices` (an array of
//                  `{ value, label }`, for a choice instead of a switch) and
//                  `reload` (the page must be reloaded for it to take effect).
// set(key, value): called right from the click, as asking for a permission
//                  must be. Resolves with a text to show when refused.
// canReload():     whether there is a page to reload
// reload():        reloads the page
// openMore():      opens the dashboard
export function initPopupSettings({ load, set, canReload, reload, openMore }) {
    const rows = qs$('#popupSettingsRows');
    const note = qs$('#popupSettingsNote');
    const reloadNotice = qs$('#popupSettingsReload');

    // key => { item, element, pending }
    const entries = new Map();

    const showNote = (text = '') => {
        dom.text(note, text);
        note.hidden = text === '';
    };

    const renderState = ({ item, element, reason, pending }) => {
        const disabled = Boolean(item.disabled);
        if ( item.choices ) {
            for ( const button of element.querySelectorAll('button') ) {
                const on = button.dataset.value === `${item.value}`;
                dom.attr(button, 'aria-pressed', on ? 'true' : 'false');
                button.disabled = disabled;
            }
        } else {
            const on = item.value === true;
            dom.cl.toggle(element, 'on', on);
            dom.attr(element, 'aria-checked', on ? 'true' : 'false');
            element.disabled = disabled;
        }
        dom.attr(element, 'aria-busy', pending ? 'true' : null);
        // Why it can't be used is shown, the explanation is only a tooltip
        const text = typeof item.disabled === 'string' ? item.disabled : '';
        dom.text(reason, text);
        reason.hidden = text === '';
        dom.attr(element, 'aria-describedby', text !== '' ? reason.id : null);
    };

    const refresh = async ( ) => {
        const groups = await load();
        for ( const item of groups.flatMap(group => group.items) ) {
            const entry = entries.get(item.key);
            if ( entry === undefined || entry.pending ) { continue; }
            entry.item = item;
            renderState(entry);
        }
    };

    const onClick = async (key, value) => {
        const entry = entries.get(key);
        // One change at a time for each setting, so that they can't be applied
        // in another order
        if ( entry.pending || entry.item.value === value ) { return; }
        const before = entry.item.value;
        entry.pending = true;
        entry.item.value = value;
        renderState(entry);
        showNote();
        let refused = '';
        try {
            refused = await set(key, value) || '';
        } catch {
            refused = i18n$('settingApplyFailed');
        }
        entry.pending = false;
        // Show what is in effect
        try {
            await refresh();
        } catch {
            if ( refused !== '' ) { entry.item.value = before; }
            renderState(entry);
        }
        if ( refused === '' && entry.pending === false && entry.item.value !== value ) {
            refused = i18n$('settingApplyFailed');
        }
        if ( refused !== '' ) {
            showNote(refused);
        } else if ( entry.item.reload && canReload() ) {
            reloadNotice.hidden = false;
        }
    };

    const createSwitch = item => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'p-switch';
        button.setAttribute('role', 'switch');
        const caption = document.createElement('span');
        caption.className = 'caption';
        caption.textContent = item.label;
        const toggle = document.createElement('span');
        toggle.className = 'p-toggle';
        toggle.setAttribute('aria-hidden', 'true');
        button.append(caption, toggle);
        button.addEventListener('click', ( ) => {
            onClick(item.key, entries.get(item.key).item.value !== true);
        });
        return button;
    };

    const createChoice = item => {
        const group = document.createElement('div');
        group.className = 'p-choice';
        group.setAttribute('role', 'group');
        const label = document.createElement('p');
        label.id = `popupSetting-${item.key}`;
        label.textContent = item.label;
        group.setAttribute('aria-labelledby', label.id);
        const buttons = document.createElement('div');
        buttons.className = 'p-segmented';
        for ( const choice of item.choices ) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.value = `${choice.value}`;
            button.textContent = choice.label;
            button.addEventListener('click', ( ) => { onClick(item.key, choice.value); });
            buttons.append(button);
        }
        group.append(label, buttons);
        return group;
    };

    const createGroup = ({ title, items }, i) => {
        const group = document.createElement('div');
        group.className = 'p-list-group';
        group.setAttribute('role', 'group');
        const heading = document.createElement('h3');
        heading.className = 'p-switch-heading';
        heading.id = `popupSettingsGroup${i}`;
        heading.textContent = title;
        group.setAttribute('aria-labelledby', heading.id);
        group.append(heading);
        for ( const item of items ) {
            const element = item.choices ? createChoice(item) : createSwitch(item);
            if ( item.note ) { element.title = item.note; }
            const reason = document.createElement('p');
            reason.className = 'p-switch-note';
            reason.id = `popupSettingReason-${item.key}`;
            const entry = { item, element, reason, pending: false };
            entries.set(item.key, entry);
            renderState(entry);
            group.append(element, reason);
        }
        return group;
    };

    const render = async ( ) => {
        const groups = await load();
        entries.clear();
        rows.replaceChildren(
            ...groups.filter(group => group.items.length !== 0).map(createGroup)
        );
    };

    dom.on(qs$('#popupSettingsMore'), 'click', openMore);

    dom.on(qs$(reloadNotice, 'button'), 'click', ( ) => {
        reloadNotice.hidden = true;
        reload();
    });

    // Drawn each time the tab is shown, except while a change is applied: a
    // permission granted in the first tab may have made a switch usable.
    return async function show() {
        if ( Array.from(entries.values()).some(a => a.pending) ) { return; }
        try {
            await render();
            showNote();
        } catch {
            showNote(i18n$('settingApplyFailed'));
        }
    };
}
