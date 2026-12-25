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

// The sync card of the settings page, shared by both editions (the markup is
// src/partials/settings-sync-card.html). How the background is reached stays
// with each edition; it comes in as callbacks.

/******************************************************************************/

const statusKeys = {
    off: 'settingsSyncStateOff',
    working: 'settingsSyncStateWorking',
    ready: 'settingsSyncStateReady',
    partial: 'settingsSyncStatePartial',
    full: 'settingsSyncStateFull',
    error: 'settingsSyncStateError',
};

const failures = [ 'partial', 'full', 'error' ];

//   getText(key):       the text of the language of the user
//   read():             resolves to { supported, enabled, state }
//   setEnabled(enabled), retry()
//   onChange(callback): call back when what read() returns changed
export async function bindSettingsSyncCard(root, {
    getText,
    read,
    setEnabled,
    retry,
    onChange,
}) {
    const input = root.querySelector('input[type="checkbox"]');
    const status = root.querySelector('.syncStatus');
    const button = root.querySelector('button');

    const render = async ( ) => {
        const { supported, enabled, state } = await read();
        root.hidden = supported !== true;
        input.checked = enabled;
        // The state follows the switch with a delay
        let shown = 'off';
        if ( enabled ) {
            shown = Object.hasOwn(statusKeys, state) && state !== 'off'
                ? state
                : 'working';
        }
        const text = getText(statusKeys[shown]);
        // Nothing to announce when the text is the same
        if ( status.textContent !== text ) { status.textContent = text; }
        status.classList.toggle('warn', failures.includes(shown));
        button.hidden = enabled === false;
        button.disabled = shown === 'working';
    };

    input.addEventListener('change', async ( ) => {
        await setEnabled(input.checked);
        render();
    });
    button.addEventListener('click', ( ) => { retry(); });
    onChange(render);
    await render();
}

/******************************************************************************/
