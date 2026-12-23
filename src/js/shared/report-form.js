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

*/

// The filter issue report form, shared by both editions: the page URL
// choices, the configuration text and the uAssets issue URLs. Where the page
// URL comes from, how the configuration is collected and how a URL is opened
// is up to each edition.

import { dom, qs$ } from '../dom.js';

const uAssetsIssuesURL = 'https://github.com/uBlockOrigin/uAssets/issues';

// Fills the page URL select with the page URL without credentials and
// fragment, then with the same URL without its query and without its path.
// Returns the hostname of the page, as used in issue titles. Throws if the
// page URL is not a valid URL.
export function fillReportedURLs(pageURL) {
    const parsedURL = new URL(pageURL);
    parsedURL.username = '';
    parsedURL.password = '';
    parsedURL.hash = '';
    const select = qs$('select[name="url"]');
    dom.text(select.options[0], parsedURL.href);
    if ( parsedURL.search !== '' ) {
        const option = dom.create('option');
        parsedURL.search = '';
        dom.text(option, parsedURL.href);
        select.append(option);
    }
    if ( parsedURL.pathname !== '/' ) {
        const option = dom.create('option');
        parsedURL.pathname = '';
        dom.text(option, parsedURL.href);
        select.append(option);
    }
    return parsedURL.hostname.replace(/^(m|mobile|www)\./, '');
}

// Wraps the configuration text for a GitHub issue field
function configToMarkdown(text, collapse = false) {
    text = text.trim();
    return collapse
        ? '<details>\n\n```yaml\n' + text + '\n```\n</details>'
        : '```yaml\n' + text + '\n```\n';
}

// The issue template of the edition is an identifier on the uAssets side,
// `specific_report_from_ubo.yml` for Purgis and `specific_report_from_ubol.yml` for
// Purgis Lite.
function makeSpecificReportURL({ template, hostname, configuration }) {
    const githubURL = new URL(`${uAssetsIssuesURL}/new?template=${template}`);
    const issueType = qs$('select[name="type"]').value;
    let title = `${hostname}: ${issueType}`;
    if ( qs$('#isNSFW').checked ) {
        title = `[nsfw] ${title}`;
    }
    githubURL.searchParams.set('title', title);
    githubURL.searchParams.set(
        'url_address_of_the_web_page',
        '`' + qs$('select[name="url"]').value + '`'
    );
    githubURL.searchParams.set('category', issueType);
    githubURL.searchParams.set('configuration', configuration);
    return githubURL;
}

// The search for the issues already reported for the hostname
function makeFindReportsURL(hostname) {
    const url = new URL(uAssetsIssuesURL);
    url.searchParams.set('q', `is:issue sort:updated-desc "${hostname}" in:title`);
    return url;
}

// Wires the elements which open a page. `gotoURL(url, ev)` opens it.
export function bindURLElements(gotoURL) {
    dom.on('[data-url]', 'click', ev => {
        const elem = ev.target.closest('[data-url]');
        const url = dom.attr(elem, 'data-url');
        if ( typeof url !== 'string' || url === '' ) { return; }
        gotoURL(url, ev);
        ev.preventDefault();
    });
}

// Wires the two buttons of the form. `configuration()` returns the text of the
// configuration as shown in the page; see makeSpecificReportURL for `template`.
export function bindReportButtons({ template, hostname, configuration, gotoURL }) {
    dom.on('[data-i18n="supportReportSpecificButton"]', 'click', ev => {
        const url = makeSpecificReportURL({
            template,
            hostname,
            configuration: configToMarkdown(configuration(), true),
        });
        gotoURL(url.href, ev);
        ev.preventDefault();
    });
    dom.on('[data-i18n="supportFindSpecificButton"]', 'click', ev => {
        gotoURL(makeFindReportsURL(hostname).href, ev);
        ev.preventDefault();
    });
}

// The YAML-like text of the configuration
export function renderData(data, depth = 0) {
    const indent = ' '.repeat(depth);
    if ( Array.isArray(data) ) {
        const out = [];
        for ( const value of data ) {
            out.push(renderData(value, depth));
        }
        return out.join('\n');
    }
    if ( typeof data !== 'object' || data === null ) {
        return `${indent}${data}`;
    }
    const out = [];
    for ( const [ name, value ] of Object.entries(data) ) {
        if ( typeof value === 'object' && value !== null ) {
            out.push(`${indent}${name}:`);
            out.push(renderData(value, depth + 1));
            continue;
        }
        out.push(`${indent}${name}: ${value}`);
    }
    return out.join('\n');
}
