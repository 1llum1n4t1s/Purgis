/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2024-present Raymond Hill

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

import {
    bindReportButtons,
    bindURLElements,
    fillReportedURLs,
} from './shared/report-form.js';
import { getTroubleshootingInfo } from './troubleshooting.js';
import { qs$ } from './dom.js';
import { sendMessage } from './ext.js';

/******************************************************************************/

const reportedPage = (( ) => {
    const url = new URL(window.location.href);
    try {
        const pageURL = url.searchParams.get('url');
        if ( pageURL === null ) { return null; }
        return {
            hostname: fillReportedURLs(pageURL),
            siteMode: parseInt(url.searchParams.get('mode'), 10),
            tabId: parseInt(url.searchParams.get('tabid'), 10) || 0,
        };
    } catch {
    }
    return null;
})();

/******************************************************************************/

const gotoURL = url => {
    sendMessage({ what: 'gotoURL', url });
};

/******************************************************************************/

getTroubleshootingInfo(reportedPage).then(config => {
    const configNode = qs$('[data-i18n="supportS5H"] + pre');
    configNode.textContent = config;

    bindURLElements(gotoURL);

    if ( reportedPage !== null ) {
        bindReportButtons({
            template: 'specific_report_from_ubol.yml',
            hostname: reportedPage.hostname,
            configuration: ( ) => configNode.textContent,
            gotoURL,
        });
    }
});
