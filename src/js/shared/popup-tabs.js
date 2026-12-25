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

// The tabs of the popup, shared by both editions: this site, filter lists,
// settings. The popup always opens on the first one.

import { dom, qs$, qsa$ } from '../dom.js';

/******************************************************************************/

// onShown: the id of a panel => called each time the panel is shown
export function initPopupTabs(onShown) {
    const tablist = qs$('#popupTabs');
    const tabs = Array.from(qsa$(tablist, '[role="tab"]'));

    const select = tab => {
        for ( const other of tabs ) {
            const selected = other === tab;
            dom.attr(other, 'aria-selected', selected ? 'true' : 'false');
            dom.attr(other, 'tabindex', selected ? null : '-1');
            qs$(`#${dom.attr(other, 'aria-controls')}`).hidden = selected === false;
        }
        const id = dom.attr(tab, 'aria-controls');
        dom.body.dataset.tab = id;
        onShown[id]?.();
    };

    dom.on(tablist, 'click', ev => {
        const tab = ev.target.closest('[role="tab"]');
        if ( tab !== null ) { select(tab); }
    });

    dom.on(tablist, 'keydown', ev => {
        const n = tabs.length;
        const i = tabs.indexOf(ev.target.closest('[role="tab"]'));
        if ( i === -1 ) { return; }
        const step = dom.attr(dom.body, 'dir') === 'rtl' ? -1 : 1;
        let j;
        switch ( ev.key ) {
        case 'ArrowLeft': j = (i - step + n) % n; break;
        case 'ArrowRight': j = (i + step + n) % n; break;
        case 'Home': j = 0; break;
        case 'End': j = n - 1; break;
        default: return;
        }
        ev.preventDefault();
        select(tabs[j]);
        tabs[j].focus();
    });
}

// An administrator may have closed the pages where the lists and the settings
// are: there is then only the first tab left, and no need for the row of tabs.
export function showPopupTabs(state) {
    qs$('#popupTabs').hidden = state === false;
}
