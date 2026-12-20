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

// The sidebar of both editions: tells assistive technology which page is
// shown, and brings its button into view when the sidebar is a scrolling bar.
// How the page is switched stays with each edition.

export function markCurrentTab(nav, tabButton) {
    for ( const other of nav.querySelectorAll('.tabButton[aria-current]') ) {
        if ( other !== tabButton ) { other.removeAttribute('aria-current'); }
    }
    if ( tabButton === null ) { return; }
    tabButton.setAttribute('aria-current', 'page');
    tabButton.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
