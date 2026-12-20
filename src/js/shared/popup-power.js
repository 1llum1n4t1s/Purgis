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
// the body and the status line below the power button. What makes the state
// on or off is up to each edition.

import { dom } from '../dom.js';
import { i18n$ } from '../i18n.js';

export function renderPowerState(isOn) {
    dom.cl.toggle(dom.body, 'off', isOn === false);
    dom.text('#powerStatus', i18n$(isOn ? 'popupPowerOn' : 'popupPowerOff'));
}
