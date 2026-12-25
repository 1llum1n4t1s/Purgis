/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2026-present Raymond Hill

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

// Shared by the build of the stock rulesets (make-rulesets.js), the service
// worker and the strict-blocked page: no extension API here.

import { stringifySorted } from './stringify-sorted.js';

/******************************************************************************/

const restrSeparator = '[^%.0-9a-z_-]';

export const regexFromUrlFilter = s => {
    let anchor = 0b000;
    if ( s.startsWith('||') ) {
        anchor = 0b100;
        s = s.slice(2);
    } else if ( s.startsWith('|') ) {
        anchor = 0b010;
        s = s.slice(1);
    }
    if ( s.endsWith('|') ) {
        anchor |= 0b001;
        s = s.slice(0, -1);
    }
    let reStr = s.replace(regexFromUrlFilter.rePlainChars, '\\$&')
                 .replace(regexFromUrlFilter.reSeparators, restrSeparator)
                 .replace(regexFromUrlFilter.reDanglingAsterisks, '')
                 .replace(regexFromUrlFilter.reAsterisks, '.*?');
    if ( anchor & 0b100 ) {
        reStr = (
            reStr.startsWith('\\.') ?
                regexFromUrlFilter.restrHostnameAnchor2 :
                regexFromUrlFilter.restrHostnameAnchor1
        ) + reStr;
    } else if ( anchor & 0b010 ) {
        reStr = '^' + reStr;
    }
    if ( anchor & 0b001 ) {
        reStr += '$';
    } else if ( reStr.endsWith(restrSeparator) ) {
        reStr += '?';
    }
    return (new RegExp(reStr)).source;
};
regexFromUrlFilter.rePlainChars = /[.+?${}()|[\]\\]/g;
regexFromUrlFilter.reSeparators = /\^/g;
regexFromUrlFilter.reDanglingAsterisks = /^\*+|\*+$/g;
regexFromUrlFilter.reAsterisks = /\*+/g;
regexFromUrlFilter.restrHostnameAnchor1 = '^[^:]+://([^:/]+\\.)?';
regexFromUrlFilter.restrHostnameAnchor2 = '^[^:]+://([^:/]+)?';

/******************************************************************************/

const ANY_DOCUMENT_REGEX = '^https?://.*';

function hasTopLevelAlternation(re) {
    let depth = 0;
    let inClass = false;
    for ( let i = 0; i < re.length; i++ ) {
        const c = re.charAt(i);
        if ( c === '\\' ) { i += 1; continue; }
        if ( inClass ) {
            if ( c === ']' ) { inClass = false; }
            continue;
        }
        if ( c === '[' ) { inClass = true; }
        else if ( c === '(' ) { depth += 1; }
        else if ( c === ')' ) { depth -= 1; }
        else if ( c === '|' && depth === 0 ) { return true; }
    }
    return false;
}

// The regex must match the whole URL, which is handed over to the
// strict-blocked page.
export function documentRegexFromCondition(condition) {
    const { urlFilter, regexFilter } = condition;
    let re;
    if ( urlFilter ) {
        re = regexFromUrlFilter(urlFilter);
    } else if ( regexFilter ) {
        re = regexFilter;
        if ( hasTopLevelAlternation(re) ) {
            return `^.*?(?:${re}).*`;
        }
    } else {
        return ANY_DOCUMENT_REGEX;
    }
    if ( re.startsWith('^') === false ) {
        re = `^.*${re}`;
    }
    if ( /(?:\$|\.\*|\.\+)$/.test(re) === false ) {
        re = `${re}.*`;
    }
    return re;
}

/******************************************************************************/

// The block rules compiled in the browser, from the imported lists and the
// user's own filters. They have one of these two priorities, see
// parseNetworkFilter(). Others are not meant to block, i.e. they are exceptions
// to redirections.
const BLOCK_PRIORITY = 10;
const BLOCK_IMPORTANT_PRIORITY = 40;

// Above the block rule, but below the exceptions it must yield to: the
// strict-block rules of the stock rulesets have a priority of 29
const PRIORITY_OFFSET = 19;

export function isDocumentBlockRule(rule) {
    if ( rule.action?.type !== 'block' ) { return false; }
    if ( rule.priority !== BLOCK_PRIORITY ) {
        if ( rule.priority !== BLOCK_IMPORTANT_PRIORITY ) { return false; }
    }
    return rule.condition?.resourceTypes?.includes('main_frame') === true;
}

// Returns the rules showing the strict-blocked page, instead of the error page
// of the browser, for the documents blocked by the given rules. The broadest
// ones first: these take care of all the hostnames at once, while each pattern
// uses a regex of its own.
export function strictBlockRulesFromRules(rules, regexSubstitution, basePriority = 0) {
    const out = new Map();
    for ( const rule of rules ) {
        if ( isDocumentBlockRule(rule) === false ) { continue; }
        const { requestDomains, ...condition } = rule.condition;
        condition.regexFilter = documentRegexFromCondition(condition);
        condition.resourceTypes = [ 'main_frame' ];
        delete condition.urlFilter;
        const priority = basePriority + rule.priority + PRIORITY_OFFSET;
        const key = stringifySorted([
            condition, priority, requestDomains !== undefined,
        ]);
        let entry = out.get(key);
        if ( entry === undefined ) {
            entry = { condition, priority, hostnames: new Set() };
            out.set(key, entry);
        }
        for ( const hn of requestDomains ?? [] ) {
            entry.hostnames.add(hn);
        }
    }
    const isBroad = a => a.condition.regexFilter === ANY_DOCUMENT_REGEX;
    return Array.from(out.values())
        .sort((a, b) => isBroad(b) - isBroad(a))
        .map(({ condition, priority, hostnames }) => {
            if ( hostnames.size !== 0 ) {
                condition.requestDomains = Array.from(hostnames);
            }
            return {
                action: { type: 'redirect', redirect: { regexSubstitution } },
                condition,
                priority,
            };
        });
}

export const isAnyDocumentRule = rule =>
    rule.condition?.regexFilter === ANY_DOCUMENT_REGEX;

/******************************************************************************/

function hostnameFromList(hostnames, hostname) {
    const set = new Set(hostnames);
    for ( let hn = hostname; ; ) {
        if ( set.has(hn) ) { return hn; }
        const pos = hn.indexOf('.');
        if ( pos === -1 ) { return; }
        hn = hn.slice(pos + 1);
    }
}

// The conditions which can't be verified with only the URL
const unverifiable = [
    'domainType',
    'excludedInitiatorDomains',
    'excludedRequestMethods',
    'excludedTopDomains',
    'initiatorDomains',
    'requestMethods',
    'responseHeaders',
    'excludedResponseHeaders',
    'topDomains',
];

// Returns the matched hostname if any, and whether the match is certain.
export function matchDocumentRule(rule, url) {
    const { condition } = rule;
    const {
        excludedRequestDomains,
        isUrlFilterCaseSensitive,
        requestDomains,
    } = condition;
    let hostname;
    if ( requestDomains ) {
        hostname = hostnameFromList(requestDomains, url.hostname);
        if ( hostname === undefined ) { return; }
    }
    if ( excludedRequestDomains ) {
        if ( hostnameFromList(excludedRequestDomains, url.hostname) ) { return; }
    }
    if ( condition.urlFilter || condition.regexFilter ) {
        const re = condition.urlFilter
            ? regexFromUrlFilter(condition.urlFilter)
            : condition.regexFilter;
        try {
            const flags = isUrlFilterCaseSensitive ? '' : 'i';
            if ( new RegExp(re, flags).test(url.href) === false ) { return; }
        } catch {
            return;
        }
    }
    return {
        hostname,
        certain: unverifiable.every(a => condition[a] === undefined),
    };
}

/******************************************************************************/

const optionFromType = {
    main_frame: 'document',
    sub_frame: 'subdocument',
    xmlhttprequest: 'xhr',
};

// More types than a filter would enumerate
const ALL_TYPES_COUNT = 10;

// Beyond this, the hostnames are of no help to recognize the filter
const MAX_HOSTNAMES_COUNT = 10;

// The filter as found in a list, or an equivalent one: this is made from the
// rule, as the text of the filters is not kept.
export function filterFromDocumentRule(rule, hostname) {
    const { condition } = rule;
    const options = [];
    let pattern = '';
    if ( condition.regexFilter ) {
        pattern = `/${condition.regexFilter}/`;
    } else if ( condition.urlFilter ) {
        pattern = condition.urlFilter;
    } else if ( hostname ) {
        pattern = `||${hostname}^`;
    } else {
        pattern = '*';
    }
    const { resourceTypes = [] } = condition;
    if ( resourceTypes.length >= ALL_TYPES_COUNT ) {
        options.push('all');
    } else {
        options.push(...resourceTypes.map(a => optionFromType[a] ?? a));
    }
    if ( condition.domainType ) {
        options.push(condition.domainType === 'thirdParty' ? '3p' : '1p');
    }
    if ( hostname && (condition.regexFilter || condition.urlFilter) ) {
        options.push(`to=${hostname}`);
    }
    const addHostnames = (name, included = [], excluded = []) => {
        const hostnames = [ ...included, ...excluded.map(a => `~${a}`) ];
        if ( hostnames.length === 0 ) { return; }
        if ( hostnames.length > MAX_HOSTNAMES_COUNT ) {
            hostnames.splice(MAX_HOSTNAMES_COUNT, Infinity, '\u2026');
        }
        options.push(`${name}=${hostnames.join('|')}`);
    };
    // Filters with other exceptions may have been merged in the rule: these are
    // about other sites
    addHostnames('denyallow', condition.excludedRequestDomains?.filter(a =>
        hostname === undefined || a.endsWith(`.${hostname}`)
    ));
    addHostnames('domain', condition.initiatorDomains, condition.excludedInitiatorDomains);
    addHostnames('top', condition.topDomains, condition.excludedTopDomains);
    addHostnames('method', condition.requestMethods, condition.excludedRequestMethods);
    if ( condition.isUrlFilterCaseSensitive ) { options.push('match-case'); }
    if ( rule.priority === BLOCK_IMPORTANT_PRIORITY ) { options.push('important'); }
    return options.length === 0 ? pattern : `${pattern}$${options.join(',')}`;
}

/******************************************************************************/
