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

import { dom, qs$ } from './dom.js';
import {
    filterFromDocumentRule,
    isDocumentBlockRule,
    matchDocumentRule,
} from './strictblock-rules.js';
import { localRead, sendMessage } from './ext.js';
import {
    renderBlockFilters,
    renderBlockReason,
    renderBlockedURL,
    renderRedirectNotice,
    setupDisableWarning,
    setupLeaveButtons,
    setupURLParams,
} from './shared/blocked-page.js';
import { deserialize } from '../lib/s14e-serializer.js';
import { fetchJSON } from './fetch.js';
import { i18n$ } from './i18n.js';
import { urlSkip } from './urlskip.js';

/******************************************************************************/

const MODE_OPTIMAL = 2;

const rulesetDetailsPromise = sendMessage({ what: 'getEnabledRulesetsDetails' });

/******************************************************************************/

const toURL = new URL('about:blank');
const toFinalURL = new URL('about:blank');

try {
    toURL.href = self.location.hash.slice(1);
    toFinalURL.href = toURL.href;
} catch {
}

renderBlockedURL(toURL.href);

/******************************************************************************/

async function proceed() {
    const permanent = qs$('#disableWarning').checked;
    // Do not exclude current hostname from strict-block ruleset if a urlskip
    // directive to another site is in effect.
    // TODO: what if the urlskip directive leads to a different subdomain on
    //       same site?
    if ( toFinalURL.hostname !== toURL.hostname && permanent !== true ) {
        return window.location.replace(toFinalURL.href);
    }
    await sendMessage({
        what: 'excludeFromStrictBlock',
        hostname: toURL.hostname,
        permanent,
    });
    window.location.replace(toURL.href);
}

/******************************************************************************/

// Enforce popup filters

(async ( ) => {
    const openedByScript = self.opener !== null && self.history.length === 1;
    if ( openedByScript === false ) { return; }
    const [ currentConfig, filteringMode ] = await Promise.all([
        sendMessage({ what: 'getCurrentConfig' }),
        sendMessage({ what: 'getFilteringMode', hostname: toURL.hostname }),
    ]);
    if ( currentConfig.popupBlockMode !== true ) { return; }
    if ( (filteringMode >= MODE_OPTIMAL) === false ) { return; }
    const rulesetDetails = await rulesetDetailsPromise;
    const toImport = [];
    for ( const details of rulesetDetails ) {
        if ( Boolean(details.popups) === false ) { continue; }
        toImport.push(`/rulesets/scripting/popup/${details.id}.js`);
    }
    if ( toImport.length === 0 ) { return; }
    await Promise.all(toImport.map(a => import(a)));
    self.preventPopupTarget = toURL;
    await import('/js/scripting/prevent-popup.js');
})();

/******************************************************************************/

// URL のパラメータ表示（共通部品）。MV3 版は展開状態を保存しない。
setupURLParams(toURL.href, {
    noParamsLabel: i18n$('strictblockNoParamsPrompt'),
});

/******************************************************************************/

// Find which filters caused the blocking, and the lists they come from.

async function findStockFilters(details) {
    const rules = await fetchJSON(`/rulesets/strictblock/${details.id}`);
    const out = [];
    for ( const rule of rules ) {
        const match = matchDocumentRule(rule, toURL);
        if ( match === undefined ) { continue; }
        // The types of the filter are not in the rule
        const { hostname } = match;
        let text = rule.filter;
        if ( text === undefined ) {
            text = hostname ? `||${hostname}^` : '*';
        } else if ( hostname ) {
            text = `${text}$to=${hostname}`;
        }
        out.push({ text, source: details.name, certain: true });
    }
    return out;
}

function findCompiledFilters(rules, source) {
    const out = [];
    for ( const rule of rules ?? [] ) {
        if ( isDocumentBlockRule(rule) === false ) { continue; }
        const match = matchDocumentRule(rule, toURL);
        if ( match === undefined ) { continue; }
        const text = filterFromDocumentRule(rule, match.hostname);
        out.push({ text, source, certain: match.certain });
    }
    return out;
}

async function findImportedFilters(importedLists) {
    // Reading the data of all the lists is slow: first look in the rules made
    // from all of these
    const allRules = await localRead('importedFilters.dnrRules');
    if ( findCompiledFilters(allRules).length === 0 ) { return []; }
    const results = await Promise.all(importedLists.map(async details => {
        const serialized = await localRead(`rulesets.imported.compiled.${details.id}`);
        if ( Boolean(serialized) === false ) { return []; }
        return findCompiledFilters(deserialize(serialized).dnrRules, details.name);
    }));
    return results.flat();
}

(async ( ) => {
    const rulesetDetails = await rulesetDetailsPromise;
    const results = await Promise.allSettled([
        localRead('sandboxFilters.dnrRules').then(rules =>
            findCompiledFilters(rules, i18n$('sandboxEditorLabel'))
        ),
        ...rulesetDetails.filter(a => a.rules?.strictblock).map(findStockFilters),
        findImportedFilters(rulesetDetails.filter(a => /^[a-z-]+:\/\//.test(a.id))),
    ]);
    let found = results.flatMap(a => a.value ?? []);
    if ( found.some(a => a.certain) ) {
        found = found.filter(a => a.certain);
    }
    // Same filter in many lists: show it once
    const filters = new Map();
    for ( const { text, source } of found ) {
        const sources = filters.get(text) ?? new Set();
        filters.set(text, sources.add(source));
    }
    // リストが特定できなくても、一般的な1文は必ず出す。
    renderBlockReason({
        listNames: Array.from(new Set(found.map(a => a.source))),
        listSentence: i18n$('blockedReasonList'),
        genericSentence: i18n$('blockedReasonGeneric'),
    });
    renderBlockFilters({
        label: i18n$('docblockedPrompt2'),
        filters: Array.from(filters, ([ text, sources ]) => ({
            text,
            source: Array.from(sources).join(' / '),
        })),
    });
})();

/******************************************************************************/

// Offer to skip redirection whenever possible

(async ( ) => {
    const rulesetDetails = await rulesetDetailsPromise;
    const toFetch = [];
    for ( const details of rulesetDetails ) {
        if ( Boolean(details.rules?.urlskip) === false ) { continue; }
        toFetch.push(fetchJSON(`/rulesets/urlskip/${details.id}`));
    }
    if ( toFetch.length === 0 ) { return; }
    const urlskipLists = await Promise.all(toFetch);
    const toHn = toURL.hostname;
    const matchesHn = hn => {
        if ( toHn.endsWith(hn) === false ) { return false; }
        if ( hn.length === toHn.length ) { return true; }
        return toHn.charAt(toHn.length - hn.length - 1) === '.';
    };
    for ( const urlskips of urlskipLists ) {
        for ( const urlskip of urlskips ) {
            const re = new RegExp(urlskip.re, urlskip.c ? undefined : 'i');
            if ( re.test(toURL.href) === false ) { continue; }
            if ( urlskip.hostnames ) {
                if ( urlskip.hostnames.some(hn => matchesHn(hn)) === false ) {
                    continue;
                }
            }
            const finalURL = urlSkip(toURL.href, false, urlskip.steps);
            if ( finalURL === undefined ) { continue; }
            toFinalURL.href = finalURL;
            renderRedirectNotice(i18n$('strictblockRedirectSentence1'), finalURL);
            return;
        }
    }
})();

/******************************************************************************/

setupLeaveButtons({
    onClose: ( ) => { window.close(); },
});

setupDisableWarning();

dom.on('#proceed', 'click', ( ) => { proceed(); });

dom.cl.remove(dom.body, 'loading');

/******************************************************************************/
