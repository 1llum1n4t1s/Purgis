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

import { bindBackupCard, confirmThen, showBackupNote } from './shared/backup-card.js';
import { dom, qs$, qsa$ } from './dom.js';
import { downloadText, readFileAsText } from './shared/file-io.js';
import { i18n, i18n$ } from './i18n.js';
import { setAccentColor, setTheme } from './theme.js';
import { bindSettingsSyncCard } from './shared/settings-sync-card.js';
import { onBroadcast } from './broadcast.js';

/******************************************************************************/

async function restoreFromFile(file) {
    showBackupNote();
    const reportError = key => {
        showBackupNote(i18n$(key));
    };

    const expectedFileTypes = [
        'text/plain',
        'application/json',
    ];
    if ( expectedFileTypes.includes(file.type) === false ) {
        return reportError('restoreWrongType');
    }

    const filename = file.name;

    const text = await readFileAsText(file);
    if ( text === undefined ) {
        return reportError('restoreUnreadable');
    }
    let userData;
    try {
        userData = JSON.parse(text);
        if ( typeof userData !== 'object' ) {
            throw 'Invalid';
        }
        if ( typeof userData.userSettings !== 'object' ) {
            throw 'Invalid';
        }
        if (
            Array.isArray(userData.whitelist) === false &&
            typeof userData.netWhitelist !== 'string'
        ) {
            throw 'Invalid';
        }
        if (
            typeof userData.filterLists !== 'object' &&
            Array.isArray(userData.selectedFilterLists) === false
        ) {
            throw 'Invalid';
        }
    }
    catch {
        userData = undefined;
    }
    if ( userData === undefined ) {
        return reportError('restoreInvalidFile');
    }
    const time = new Date(userData.timeStamp);
    const msg = i18n$('aboutRestoreDataConfirm')
                    .replace('{{time}}', time.toLocaleString());
    return confirmThen(msg, ( ) => {
        vAPI.messaging.send('dashboard', {
            what: 'restoreUserData',
            userData,
            file: filename,
        }).then(response => {
            if ( typeof response?.error !== 'string' ) { return; }
            console.error(response.error);
            reportError(response.restarting ? 'restoreFailedRestart' : 'restoreFailed');
        }).catch(reason => {
            console.error(reason);
        });
    });
}

/******************************************************************************/

async function exportToFile() {
    const response = await vAPI.messaging.send('dashboard', {
        what: 'backupUserData',
    });
    if (
        response instanceof Object === false ||
        response.userData instanceof Object === false
    ) {
        return;
    }
    downloadText(JSON.stringify(response.userData, null, '  '), {
        filename: response.localData.lastBackupFile,
    });
    onLocalDataReceived(response.localData);
}

/******************************************************************************/

function onLocalDataReceived(details) {
    let v, unit;
    if ( typeof details.storageUsed === 'number' ) {
        v = details.storageUsed;
        if ( v < 1e3 ) {
            unit = 'genericBytes';
        } else if ( v < 1e6 ) {
            v /= 1e3;
            unit = 'KB';
        } else if ( v < 1e9 ) {
            v /= 1e6;
            unit = 'MB';
        } else {
            v /= 1e9;
            unit = 'GB';
        }
    } else {
        v = '?';
        unit = '';
    }
    dom.text(
        '#storageUsed',
        i18n$('storageUsed')
            .replace('{{value}}', v.toLocaleString(undefined, { maximumSignificantDigits: 3 }))
            .replace('{{unit}}', unit && i18n$(unit) || '')
    );

    const timeOptions = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        timeZoneName: 'short'
    };

    const lastBackupFile = details.lastBackupFile || '';
    if ( lastBackupFile !== '' ) {
        const dt = new Date(details.lastBackupTime);
        const text = i18n$('settingsLastBackupPrompt');
        const node = qs$('#settingsLastBackupPrompt');
        node.textContent = text + '\xA0' + dt.toLocaleString('fullwide', timeOptions);
        node.style.display = '';
    }

    const lastRestoreFile = details.lastRestoreFile || '';
    if ( lastRestoreFile !== '' ) {
        const dt = new Date(details.lastRestoreTime);
        const text = i18n$('settingsLastRestorePrompt');
        const node = qs$('#settingsLastRestorePrompt');
        node.textContent = text + '\xA0' + dt.toLocaleString('fullwide', timeOptions);
        node.style.display = '';
    }

    if ( details.cloudStorageSupported === false ) {
        dom.attr('[data-setting-name="cloudStorageEnabled"]', 'disabled', '');
    }

    if ( details.privacySettingsSupported === false ) {
        dom.attr('[data-setting-name="prefetchingDisabled"]', 'disabled', '');
        dom.attr('[data-setting-name="hyperlinkAuditingDisabled"]', 'disabled', '');
        dom.attr('[data-setting-name="webrtcIPAddressHidden"]', 'disabled', '');
    }
}

/******************************************************************************/

function resetUserData() {
    vAPI.messaging.send('dashboard', {
        what: 'resetUserData',
    });
}

/******************************************************************************/

function synchronizeDOM() {
    dom.cl.toggle(
        dom.body,
        'advancedUser',
        qs$('[data-setting-name="advancedUserEnabled"]').checked === true
    );
}

/******************************************************************************/

function changeUserSettings(name, value) {
    vAPI.messaging.send('dashboard', {
        what: 'userSettings',
        name,
        value,
    });

    // Maybe reflect some changes immediately
    switch ( name ) {
    case 'advancedUserEnabled':
        // The sidebar of the dashboard shows 'My rules' only to advanced users
        if ( self.parent !== self ) {
            self.parent.postMessage(
                { what: 'advancedUserEnabled', value },
                self.location.origin
            );
        }
        break;
    case 'uiTheme':
        setTheme(value, true);
        break;
    case 'uiAccentCustom':
    case 'uiAccentCustom0':
        setAccentColor(
            qs$('[data-setting-name="uiAccentCustom"]').checked,
            qs$('[data-setting-name="uiAccentCustom0"]').value,
            true
        );
        break;
    default:
        break;
    }
}

/******************************************************************************/

function onValueChanged(ev) {
    const input = ev.target;
    const name = dom.attr(input, 'data-setting-name');
    let value = input.value;
    // Maybe sanitize value
    switch ( name ) {
    case 'largeMediaSize':
        value = Math.min(Math.max(Math.floor(parseInt(value, 10) || 0), 0), 1000000);
        break;
    default:
        break;
    }
    if ( value !== input.value ) {
        input.value = value;
    }

    changeUserSettings(name, value);
}

/******************************************************************************/

// TODO: use data-* to declare simple settings

function renderUserSettings(details) {
    for ( const checkbox of qsa$('[data-setting-type="bool"]') ) {
        const name = dom.attr(checkbox, 'data-setting-name') || '';
        if ( details[name] === undefined ) { continue; }
        checkbox.checked = details[name] === true;
    }
    for ( const elem of qsa$('[data-setting-type="value"]') ) {
        elem.value = details[dom.attr(elem, 'data-setting-name')];
    }
    synchronizeDOM();
}

function onUserSettingsReceived(details) {
    const checkboxes = qsa$('[data-setting-type="bool"]');
    const onchange = ev => {
        const checkbox = ev.target;
        const name = checkbox.dataset.settingName || '';
        changeUserSettings(name, checkbox.checked);
        synchronizeDOM();
    };
    for ( const checkbox of checkboxes ) {
        const name = dom.attr(checkbox, 'data-setting-name') || '';
        if ( details[name] === undefined ) {
            dom.attr(checkbox.closest('.checkbox'), 'disabled', '');
            dom.attr(checkbox, 'disabled', '');
            continue;
        }
        dom.on(checkbox, 'change', onchange);
    }

    if ( details.canLeakLocalIPAddresses === true ) {
        qs$('[data-setting-name="webrtcIPAddressHidden"]')
            .closest('div.li')
            .style.display = '';
    }

    qsa$('[data-setting-type="value"]').forEach(function(elem) {
        dom.on(elem, 'change', onValueChanged);
    });

    bindBackupCard(qs$('#localData'), {
        filePicker: qs$('#restoreFilePicker'),
        resetConfirm: i18n$('aboutResetDataConfirm'),
        onBackup: exportToFile,
        onRestore: restoreFromFile,
        onReset: resetUserData,
    });

    renderUserSettings(details);
}

/******************************************************************************/

bindSettingsSyncCard(qs$('#settingsSync'), {
    getText: i18n$,
    read: ( ) => vAPI.messaging.send('dashboard', { what: 'getSettingsSync' }),
    setEnabled: enabled => vAPI.messaging.send('dashboard', {
        what: 'setSettingsSync',
        enabled,
    }),
    retry: ( ) => vAPI.messaging.send('dashboard', { what: 'retrySettingsSync' }),
    onChange(callback) {
        onBroadcast(msg => {
            if ( msg.what === 'settingsSyncChanged' ) { callback(); }
        });
    },
});

// The settings were changed by another device
onBroadcast(async msg => {
    if ( msg.what !== 'settingsSynced' ) { return; }
    const details = await vAPI.messaging.send('dashboard', { what: 'userSettings' });
    renderUserSettings(details);
    setTheme(details.uiTheme, true);
    setAccentColor(details.uiAccentCustom, details.uiAccentCustom0, true);
    if ( self.parent !== self ) {
        self.parent.postMessage(
            { what: 'advancedUserEnabled', value: details.advancedUserEnabled },
            self.location.origin
        );
    }
    renderProtectionStatus();
});

/******************************************************************************/

// What the extension is doing for the user, on top of the page. A value that
// can't be read is left out, and so is the whole card if none can be read.
async function renderProtectionStatus() {
    const send = what => vAPI.messaging.send('dashboard', { what })
        .catch(( ) => null);
    const [ lists, trusted ] = await Promise.all([
        send('getLists'),
        send('getWhitelist'),
    ]);
    const countTemplate = i18n$('settingsStatusCount');
    let shown = false;
    const show = (selector, text) => {
        dom.text(`${selector} dd`, text);
        qs$(selector).hidden = false;
        shown = true;
    };

    if ( lists instanceof Object && lists.available instanceof Object ) {
        let count = 0;
        let latest = 0;
        for ( const [ listkey, details ] of Object.entries(lists.available) ) {
            if ( listkey === 'user-filters' || details.off === true ) { continue; }
            count += 1;
            const writeTime = lists.cache?.[listkey]?.writeTime;
            if ( typeof writeTime === 'number' && writeTime > latest ) {
                latest = writeTime;
            }
        }
        show('#statusLists', countTemplate.replace('{{count}}', count.toLocaleString()));
        if ( latest !== 0 ) {
            show('#statusUpdated', i18n.renderElapsedTimeToString(latest));
        }
    }

    if ( trusted instanceof Object && Array.isArray(trusted.whitelist) ) {
        // The built-in entries (the pages of the browser) are not the user's
        const builtin = new Set(trusted.whitelistDefault);
        let count = 0;
        for ( const rawLine of trusted.whitelist ) {
            const line = rawLine.trim();
            if ( line === '' || line.startsWith('#') ) { continue; }
            if ( builtin.has(line) ) { continue; }
            count += 1;
        }
        show('#statusTrusted', countTemplate.replace('{{count}}', count.toLocaleString()));
    }

    qs$('#protectionStatus').hidden = shown === false;
}

dom.on('#statusOpenLists', 'click', ( ) => {
    const pane = '3p-filters.html';
    if ( self.parent !== self ) {
        self.parent.location.hash = `#${pane}`;
    } else {
        self.location.href = `dashboard.html#${pane}`;
    }
});

renderProtectionStatus();

/******************************************************************************/

self.wikilink = 'https://github.com/gorhill/uBlock/wiki/Dashboard:-Settings';

self.hasUnsavedData = function() {
    return false;
};

/******************************************************************************/

vAPI.messaging.send('dashboard', { what: 'userSettings' }).then(result => {
    onUserSettingsReceived(result);
});

vAPI.messaging.send('dashboard', { what: 'getLocalData' }).then(result => {
    onLocalDataReceived(result);
});

// https://github.com/uBlockOrigin/uBlock-issues/issues/591
dom.on(
    '[data-i18n-title="settingsAdvancedUserSettings"]',
    'click',
    self.uBlockDashboard.openOrSelectPage
);

/******************************************************************************/
