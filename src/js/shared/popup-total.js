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

// The card of the popup which shows what was blocked so far, over all sites, in
// both editions. Each edition counts in its own way and passes the count.

import { dom, qs$ } from '../dom.js';
import { i18n$ } from '../i18n.js';

/******************************************************************************/

// The size of what was blocked is unknown, since it was never downloaded: this
// is an average. Over the sites of tools/bench/sites.txt, pages loaded with and
// without Purgis Lite differed by 117 KB per blocked request (2026-12, 95%
// interval over the sites: 45 to 312 KB). The value is kept below that interval,
// and close to the 30,485 bytes used by Brave on iOS.
const BYTES_PER_BLOCKED_REQUEST = 30000;

const SIZE_UNITS = [ 'kilobyte', 'megabyte', 'gigabyte', 'terabyte' ];

// Rounded down to two digits: more would suggest a precision which it lacks
function formatSize(bytes) {
    let value = bytes / 1000;
    let i = 0;
    while ( value >= 1000 && i < SIZE_UNITS.length - 1 ) {
        value /= 1000;
        i += 1;
    }
    const step = 10 ** (Math.floor(Math.log10(value)) - 1);
    // The division leaves noise after the last digit
    const rounded = Number((Math.floor(value / step + 1e-9) * step).toPrecision(2));
    return new Intl.NumberFormat(undefined, {
        style: 'unit',
        unit: SIZE_UNITS[i],
        maximumFractionDigits: 1,
    }).format(rounded);
}

// Hidden as long as there is nothing to show
export function renderBlockTotal(count, tooltip = '') {
    const card = qs$('#blockTotal');
    card.hidden = Number.isFinite(count) === false || count <= 0;
    if ( card.hidden ) { return; }
    dom.text('#blockTotalCount', count.toLocaleString());
    dom.text('#blockTotalData', i18n$('popupTotalDataSavedValue').replace('{{size}}',
        formatSize(count * BYTES_PER_BLOCKED_REQUEST)
    ));
    qs$('#blockTotalCount').title = tooltip;
}
