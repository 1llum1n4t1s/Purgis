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

import { dom, qs$ } from './dom.js';
import { markCurrentTab } from './shared/dashboard-nav.js';

/******************************************************************************/

function discardUnsavedData(synchronous = false) {
    const paneFrame = qs$('#iframe');
    const paneWindow = paneFrame.contentWindow;
    if (
        typeof paneWindow.hasUnsavedData !== 'function' ||
        paneWindow.hasUnsavedData() === false
    ) {
        return true;
    }

    if ( synchronous ) {
        return false;
    }

    const dialog = qs$('#unsavedWarning');
    // Already asking: the answer of the first question stands
    if ( dialog.open ) { return false; }

    // A modal dialog: the focus starts on 'Back to editing', Esc and a click
    // outside answer the same, and the focus goes back to where it was
    return new Promise(resolve => {
        const opener = document.activeElement;
        const abort = new AbortController();
        const { signal } = abort;
        dialog.returnValue = '';
        dialog.addEventListener('click', ev => {
            if ( ev.target === dialog ) { dialog.close('stay'); }
            const button = ev.target.closest('button[data-answer]');
            if ( button === null ) { return; }
            dialog.close(button.dataset.answer);
        }, { signal });
        dialog.addEventListener('close', ( ) => {
            abort.abort();
            if ( opener instanceof HTMLElement ) { opener.focus(); }
            resolve(dialog.returnValue === 'leave');
        }, { once: true });
        dialog.showModal();
        qs$(dialog, '[data-answer="stay"]').focus();
    });
}

function loadDashboardPanel(pane, first) {
    const tabButton = qs$(`[data-pane="${pane}"]`);
    if ( tabButton === null || dom.cl.has(tabButton, 'selected') ) { return; }
    const loadPane = ( ) => {
        self.location.replace(`#${pane}`);
        dom.cl.remove('.tabButton.selected', 'selected');
        dom.cl.add(tabButton, 'selected');
        markCurrentTab(qs$('#dashboard-nav'), tabButton);
        const iframe = qs$('#iframe');
        // The name of the frame for assistive technology: the name of the page
        const label = qs$(tabButton, '[data-i18n]');
        if ( label !== null ) { iframe.title = label.textContent.trim(); }
        iframe.contentWindow.location.replace(pane);
        if ( pane !== 'no-dashboard.html' ) {
            iframe.addEventListener('load', ( ) => {
                qs$('.wikilink').href = iframe.contentWindow.wikilink || '';
            }, { once: true });
            vAPI.localStorage.setItem('dashboardLastVisitedPane', pane);
        }
    };
    if ( first ) {
        return loadPane();
    }
    const r = discardUnsavedData();
    if ( r === false ) { return; }
    if ( r === true ) { return loadPane(); }
    r.then(status => {
        if ( status === false ) { return; }
        loadPane();
    });
}

function onTabClickHandler(ev) {
    loadDashboardPanel(dom.attr(ev.target.closest('.tabButton'), 'data-pane'));
}

if ( self.location.hash.slice(1) === 'no-dashboard.html' ) {
    dom.cl.add(dom.body, 'noDashboard');
}

(async ( ) => {
    // Wait for uBO's main process to be ready
    await new Promise(resolve => {
        const check = async ( ) => {
            try {
                const response = await vAPI.messaging.send('dashboard', {
                    what: 'readyToFilter'
                });
                if ( response ) { return resolve(true); }
                const iframe = qs$('#iframe');
                if ( iframe.src !== '' ) {
                    iframe.src = '';
                }
            } catch {
            }
            vAPI.defer.once(250).then(( ) => check());
        };
        check();
    });

    // 'My rules' is in the sidebar of advanced users only
    {
        const userSettings = await vAPI.messaging.send('dashboard', {
            what: 'userSettings',
        }).catch(( ) => null);
        dom.cl.toggle(dom.body, 'advancedUser',
            userSettings instanceof Object &&
            userSettings.advancedUserEnabled === true
        );
        // The settings page tells when the user turns advanced features on or off
        self.addEventListener('message', ev => {
            if ( ev.origin !== self.location.origin ) { return; }
            const msg = ev.data;
            if ( msg instanceof Object === false ) { return; }
            if ( msg.what !== 'advancedUserEnabled' ) { return; }
            dom.cl.toggle(dom.body, 'advancedUser', msg.value === true);
        });
    }

    dom.cl.remove(dom.body, 'notReady');

    const results = await Promise.all([
        // https://github.com/uBlockOrigin/uBlock-issues/issues/106
        vAPI.messaging.send('dashboard', { what: 'dashboardConfig' }),
        vAPI.localStorage.getItemAsync('dashboardLastVisitedPane'),
    ]);

    {
        const details = results[0] || {};
        if ( details.noDashboard ) {
            self.location.hash = '#no-dashboard.html';
            dom.cl.add(dom.body, 'noDashboard');
        } else if ( self.location.hash === '#no-dashboard.html' ) {
            self.location.hash = '';
        }
    }

    {
        let pane = results[1] || null;
        if ( self.location.hash !== '' ) {
            pane = self.location.hash.slice(1) || null;
        }
        loadDashboardPanel(pane !== null ? pane : 'settings.html', true);

        dom.on('.tabButton', 'click', onTabClickHandler);

        // https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event
        dom.on(self, 'beforeunload', ( ) => {
            if ( discardUnsavedData(true) ) { return; }
            event.preventDefault();
            event.returnValue = '';
        });

        // https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event
        dom.on(self, 'hashchange', ( ) => {
            const pane = self.location.hash.slice(1);
            if ( pane === '' ) { return; }
            loadDashboardPanel(pane);
        });

    }
})();
