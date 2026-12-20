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
import { i18n } from './i18n.js';

/******************************************************************************/

// The privacy policy has a Japanese and an English edition; the page links to
// the English one, so show the Japanese one to the users of Japanese
if ( i18n.getUILanguage().toLowerCase().startsWith('ja') ) {
    const link = qs$('#aboutPrivacyPolicyLink');
    link.href = link.href.replace('privacy-policy.en.md', 'privacy-policy.md');
}

/******************************************************************************/

(async ( ) => {
    const appData = await vAPI.messaging.send('dashboard', {
        what: 'getAppData',
    });

    dom.text('#aboutNameVer', appData.name + ' ' + appData.version);
})();
