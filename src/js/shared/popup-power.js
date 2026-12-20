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

// The power state of the popup, shared by both editions: the `off` class of
// the body, the pressed state of the power button and the status line below
// it. What makes the state on or off is up to each edition.
//
// `isApplicable` is false on pages Purgis does not work on (a new tab, the
// browser's own pages): the button is disabled and the status line says so,
// rather than claiming that protection is off.

import { dom } from '../dom.js';
import { i18n$ } from '../i18n.js';

export function renderPowerState(isOn, isApplicable = true) {
    dom.cl.toggle(dom.body, 'off', isOn === false || isApplicable === false);
    dom.attr('.p-power-btn', 'aria-pressed',
        isApplicable ? (isOn ? 'true' : 'false') : null
    );
    dom.attr('.p-power-btn', 'disabled', isApplicable ? null : '');
    dom.text('#powerStatus', i18n$(
        isApplicable === false
            ? 'popupPowerNoPage'
            : isOn ? 'popupPowerOn' : 'popupPowerOff'
    ));
}
