/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2022-present Raymond Hill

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
    addImportedLists,
    getEnabledImportedLists,
    getImportedLists,
    updateEnabledImportedLists,
} from './imported-lists.js';

import {
    i18n,
    localRead, localRemove, localWrite,
    rulesetPathFromId,
    runtime,
    sessionRead, sessionRemove, sessionWrite,
    webextFlavor,
} from './ext.js';

import {
    isAnyDocumentRule,
    strictBlockRulesFromRules,
} from './strictblock-rules.js';

import {
    rulesetConfig,
    saveRulesetConfig,
} from './config.js';
import { ubolErr, ubolLog } from './debug.js';

import { dnr } from './ext-compat.js';
import { fetchJSON } from './fetch.js';
import { getAdminRulesets } from './admin.js';
import { hasBroadHostPermissions } from './ext-utils.js';
import { purgisAssets } from './shared/purgis-assets.js';
import { rulesFromText } from './dnr-parser.js';
import { stringifySorted } from './stringify-sorted.js';
import { supportsOffscreenDocument } from './ext-offscreen.js';

/******************************************************************************/

const SPECIAL_RULES_REALM = 5000000;
const USER_RULES_BASE_RULE_ID = 9000000;
// After the rules of the user's own filters, which keep their order
const IMPORTED_RULES_BASE_RULE_ID = 9500000;
const IMPORTED_UNORDERED_RULES_BASE_RULE_ID = 9600000;
const USER_RULES_PRIORITY = 1000000;
const TRUSTED_DIRECTIVE_BASE_RULE_ID = 8000000;
const TRUSTED_DIRECTIVE_PRIORITY = USER_RULES_PRIORITY + 1000000;
const STRICTBLOCK_PRIORITY = 29;
// The rules which show the strict-blocked page for all the documents of a list
// must not be left without room by the regex-based rules of the user
const RESERVED_REGEX_RULE_COUNT = 10;

/******************************************************************************/

const isStrictBlockRule = rule => {
    if ( rule.id >= TRUSTED_DIRECTIVE_BASE_RULE_ID ) { return false; }
    if ( rule.condition?.resourceTypes === undefined ) { return false; }
    if ( rule.condition.resourceTypes.length !== 1 ) { return false; }
    if ( rule.condition.resourceTypes[0] !== 'main_frame' ) { return false; }
    if ( rule.action.type === 'redirect' ) {
        const substitution = rule.action.redirect.regexSubstitution;
        return substitution !== undefined &&
            substitution.includes('/strictblock.');
    }
    if ( rule.action.type === 'allow' ) {
        return Array.isArray(rule.condition?.requestDomains);
    }
    return false;
};

/******************************************************************************/

// Lists offered with the stock ones, which are downloaded when selected: these
// are imported lists, their id is their URL. They can't be compiled without an
// offscreen document.
const downloadableLists = new Map(Object.entries(supportsOffscreenDocument ? purgisAssets : {}).filter(([ , a ]) => a.mv3 !== false).map(([ key, a ]) => [
    a.contentURL,
    {
        id: a.contentURL,
        // Same key as the stock lists, which the regions are sorted by
        langKey: key.split('-')[0],
        // The description of the list is named after it
        descKey: key,
        name: a.title,
        group: a.group,
        tags: a.tags,
        enabled: false,
        homeURL: a.supportURL,
        downloadable: true,
        rules: { total: 0, plain: 0, regex: 0 },
        filters: { total: 0, accepted: 0, rejected: 0 },
    },
]));

export function getRulesetDetails() {
    if ( getRulesetDetails.rulesetDetailsPromise === undefined ) {
        getRulesetDetails.rulesetDetailsPromise = fetchJSON('/rulesets/ruleset-details');
    }
    return Promise.all([
        getRulesetDetails.rulesetDetailsPromise,
        getImportedLists(),
    ]).then(results => {
        const [ stock, imported ] = results;
        const out = new Map(stock.map(entry => [ entry.id, entry ]));
        for ( const [ id, entry ] of downloadableLists ) {
            out.set(id, entry);
        }
        for ( const entry of imported ) {
            const downloadable = downloadableLists.get(entry.id);
            if ( downloadable === undefined ) {
                out.set(entry.id, entry);
                continue;
            }
            // Keep the data of the imported list, but show it in its group
            // langKey is what the regions are sorted by
            const { name, group, tags, homeURL, langKey, descKey } = downloadable;
            out.set(entry.id, {
                ...entry, name, group, tags, homeURL, langKey, descKey, downloadable: true,
            });
        }
        return out;
    });
}

/******************************************************************************/

async function pruneInvalidRegexRules(realm, rulesIn, rejected = []) {
    const validateRegex = regex => {
        return dnr.isRegexSupported({ regex, isCaseSensitive: false }).then(result => {
            pruneInvalidRegexRules.validated.set(regex, result?.reason || true);
            if ( result.isSupported ) { return true; }
            rejected.push({ regex, reason: result?.reason });
            return false;
        });
    };

    // Validate regex-based rules
    const toCheck = [];
    for ( const rule of rulesIn ) {
        if ( rule.condition?.regexFilter === undefined ) {
            toCheck.push(true);
            continue;
        }
        const { regexFilter } = rule.condition;
        const reason = pruneInvalidRegexRules.validated.get(regexFilter);
        if ( reason !== undefined ) {
            toCheck.push(reason === true);
            if ( reason === true  ) { continue; }
            rejected.push({ regex: regexFilter, reason });
            continue;
        }
        toCheck.push(validateRegex(regexFilter));
    }

    // Collate results
    const isValid = await Promise.all(toCheck);

    if ( rejected.length !== 0 ) {
        ubolLog(`${realm} realm: rejected regexes:\n`,
            rejected.map(e => `${e.regex} → ${e.reason}`).join('\n')
        );
    }

    return rulesIn.filter((v, i) => isValid[i]);
}
pruneInvalidRegexRules.validated = new Map();

/******************************************************************************/

const isRegexRule = rule => Boolean(rule.condition?.regexFilter);

async function getDynamicRegexRuleCount() {
    const rules = await dnr.getDynamicRules();
    return rules.filter(isRegexRule).length;
}

/******************************************************************************/

// Registering a rule is costly, even more so with the rules of large lists:
// the rules already registered are left alone when they are still wanted.

// What the browser returns for a rule may differ from what was given: the
// default priority is filled in. A difference not known here only means that
// the rule is registered again.
function keyFromRule(rule) {
    return stringifySorted({
        ...rule,
        id: undefined,
        priority: rule.priority ?? 1,
    });
}

// Gives an id to each wanted rule: its present one when it is registered, or
// else a free one from `firstId` on.
function diffRules(currentRules, wantedRules, firstId) {
    const idsFromKey = new Map();
    for ( const rule of currentRules ) {
        const key = keyFromRule(rule);
        const ids = idsFromKey.get(key);
        if ( ids ) {
            ids.push(rule.id);
        } else {
            idsFromKey.set(key, [ rule.id ]);
        }
    }
    const keptIds = new Set();
    const addRules = [];
    for ( const rule of wantedRules ) {
        const id = idsFromKey.get(keyFromRule(rule))?.pop();
        if ( id === undefined ) {
            addRules.push(rule);
            continue;
        }
        rule.id = id;
        keptIds.add(id);
    }
    let ruleId = firstId;
    for ( const rule of addRules ) {
        while ( keptIds.has(ruleId) ) { ruleId += 1; }
        rule.id = ruleId++;
    }
    const removeRuleIds = currentRules.map(a => a.id)
        .filter(id => keptIds.has(id) === false);
    return { addRules, removeRuleIds };
}

// Same, for rules which must have their ids in the order given
function diffOrderedRules(currentRules, wantedRules, firstId) {
    const keyFromId = new Map(currentRules.map(a => [ a.id, keyFromRule(a) ]));
    const keptIds = new Set();
    const addRules = [];
    let ruleId = firstId;
    for ( const rule of wantedRules ) {
        rule.id = ruleId++;
        if ( keyFromId.get(rule.id) === keyFromRule(rule) ) {
            keptIds.add(rule.id);
        } else {
            addRules.push(rule);
        }
    }
    const removeRuleIds = currentRules.map(a => a.id)
        .filter(id => keptIds.has(id) === false);
    return { addRules, removeRuleIds };
}

/******************************************************************************/

// The regex-based rules of the stock rulesets, which are not in these

async function getStockRegexRules() {
    const rulesetDetails = await getEnabledRulesetsDetails(true);

    // Fetch regexes for all enabled rulesets
    const toFetch = [];
    for ( const details of rulesetDetails ) {
        if ( details.rules.regex === 0 ) { continue; }
        toFetch.push(fetchJSON(`/rulesets/regex/${details.id}`));
    }
    const regexRulesets = await Promise.all(toFetch);

    // Collate all regexes rules
    const allRules = [];
    for ( const rules of regexRulesets ) {
        if ( Array.isArray(rules) === false ) { continue; }
        for ( const rule of rules ) {
            allRules.push(rule);
        }
    }
    const validRules = await pruneInvalidRegexRules('regexes', allRules);
    return toSafeDynamicRules(validRules);
}

/******************************************************************************/

// https://github.com/uBlockOrigin/uBOL-home/issues/715

function toSafeDynamicRules(addRules) {
    if ( dnr.RuleConditionKeys?.TOP_DOMAINS ) { return addRules; }
    const safeRules = [];
    for ( const rule of addRules ) {
        const { condition } = rule;
        if ( condition.topDomains ) { continue; }
        if ( condition.excludedTopDomains ) {
            delete condition.excludedTopDomains;
        }
        safeRules.push(rule);
    }
    return safeRules;
}

/******************************************************************************/

// Dynamic and session rules share quotas: their updates must not interleave
let pendingRulesUpdate = Promise.resolve();
function queueRulesUpdate(update) {
    const result = pendingRulesUpdate.then(( ) => update());
    pendingRulesUpdate = result.catch(reason => {
        ubolErr(`queueRulesUpdate/${reason}`);
    });
    return result;
}

export function updateDynamicAndSessionRules() {
    return queueRulesUpdate(applyDynamicAndSessionRules);
}

async function applyDynamicAndSessionRules() {
    const currentRules = await dnr.getDynamicRules();

    // This also removes potentially left-over rules from previous version
    const stockRules = currentRules.filter(a => a.id < SPECIAL_RULES_REALM);
    const wantedRules = await getStockRegexRules();
    const { addRules, removeRuleIds } = diffRules(stockRules, wantedRules, 1);

    const regexCountBefore = stockRules.filter(isRegexRule).length;
    const regexCountAfter = wantedRules.filter(isRegexRule).length;
    if ( regexCountAfter !== 0 ) {
        ubolLog(`Using ${regexCountAfter}/${dnr.MAX_NUMBER_OF_REGEX_RULES} dynamic regex-based DNR rules`);
    }
    // If we increase the number of dynamic regex rules, reset session rules to
    // reduce risk of hitting maximum regex count
    if ( regexCountAfter > regexCountBefore ) {
        await clearSessionRules();
    }

    const response = {};

    // The rules of the user only get what the stock rulesets leave: those for
    // which there is no room anymore are removed in the same call, as it fails
    // as a whole when over a limit.
    const userRules = currentRules
        .filter(a => a.id >= USER_RULES_BASE_RULE_ID)
        .sort((a, b) => a.id - b.id);
    const otherRules = currentRules
        .filter(a => a.id >= SPECIAL_RULES_REALM && a.id < USER_RULES_BASE_RULE_ID)
        .concat(wantedRules);
    const fittingRules = rulesWithinDynamicQuota(userRules, otherRules);
    let userRulesComplete = fittingRules.length === userRules.length &&
        await localRead('userDnrRuleDroppedCount') === 0 &&
        (await localRead('userDnrRuleCount') ?? 0) === userRules.length;
    if ( fittingRules.length !== userRules.length ) {
        await localRemove('userDnrRuleDroppedCount');
        const fittingIds = new Set(fittingRules.map(a => a.id));
        for ( const { id } of userRules ) {
            if ( fittingIds.has(id) === false ) { removeRuleIds.push(id); }
        }
    }

    // Unknown after a failure
    let dynamicRules = otherRules.concat(fittingRules);
    try {
        if ( addRules.length !== 0 || removeRuleIds.length !== 0 ) {
            await dnr.updateDynamicRules({ addRules, removeRuleIds });
            ubolLog(`Removed ${removeRuleIds.length}, added ${addRules.length} dynamic DNR rules`);
        }
    } catch(reason) {
        ubolErr(`updateDynamicAndSessionRules/${reason}`);
        response.error = `${reason}`;
        dynamicRules = undefined;
        userRulesComplete = false;
    }

    // There may be room now for rules of the user which were left out
    if ( userRulesComplete === false ) {
        // Already in the queue: not updateUserRules()
        const userRules = await applyUserRules({ dynamicRules, updateSession: false });
        if ( userRules.error ) {
            response.error ||= userRules.error;
        }
        response.dropped = userRules.dropped;
        dynamicRules = undefined;
    }

    const result = await applySessionRules(dynamicRules);
    if ( result?.error ) {
        response.error ||= result.error;
    }

    return response;
}

/******************************************************************************/

async function getStrictBlockRules() {
    if ( rulesetConfig.strictBlockMode === false ) { return []; }

    // https://github.com/uBlockOrigin/uBOL-home/issues/428#issuecomment-3172663563
    // https://bugs.webkit.org/show_bug.cgi?id=298199
    // https://developer.apple.com/forums/thread/756214
    if ( webextFlavor === 'safari' ) { return []; }

    const [
        hasOmnipotence,
        rulesetDetails,
        permanentlyExcluded = [],
        temporarilyExcluded = [],
        sandboxRules,
        importedRules,
    ] = await Promise.all([
        hasBroadHostPermissions(),
        getEnabledRulesetsDetails(true),
        localRead('excludedStrictBlockHostnames'),
        sessionRead('excludedStrictBlockHostnames'),
        localRead('sandboxFilters.dnrRules'),
        localRead('importedFilters.dnrRules'),
    ]);

    // Strict-block rules can only be enforced with omnipotence
    if ( hasOmnipotence === false ) {
        localRemove('excludedStrictBlockHostnames');
        sessionRemove('excludedStrictBlockHostnames');
        return [];
    }

    // Fetch strick-block rules
    const toFetch = [];
    for ( const details of rulesetDetails ) {
        if ( Boolean(details.rules.strictblock) === false ) { continue; }
        toFetch.push(fetchJSON(`/rulesets/strictblock/${details.id}`));
    }
    const rulesets = await Promise.all(toFetch);

    const substitution = `${runtime.getURL('/strictblock.html')}#\\0`;
    const allRules = [];
    for ( const rules of rulesets ) {
        if ( Array.isArray(rules) === false ) { continue; }
        for ( const rule of rules ) {
            rule.action.redirect.regexSubstitution = substitution;
            rule.priority = STRICTBLOCK_PRIORITY;
            // Only for the strict-blocked page
            delete rule.filter;
            allRules.push(rule);
        }
    }

    // What the imported lists and the user's own filters block: without these,
    // the browser shows its own error page, which doesn't tell why
    const ownRules = strictBlockRulesFromRules(sandboxRules ?? [],
        substitution, USER_RULES_PRIORITY
    );
    const listRules = strictBlockRulesFromRules(importedRules ?? [], substitution);

    // The first ones are kept when there are too many. The patterns of the
    // imported lists come last: the browser still blocks what these match,
    // while the stock rulesets have no other rule for the documents.
    const validRules = toSafeDynamicRules(
        await pruneInvalidRegexRules('strictblock', [
            ...ownRules,
            ...listRules.filter(a => isAnyDocumentRule(a)),
            ...allRules,
            ...listRules.filter(a => isAnyDocumentRule(a) === false),
        ])
    );
    if ( validRules.length === 0 ) { return []; }

    const allExcluded = permanentlyExcluded.concat(temporarilyExcluded);
    if ( allExcluded.length === 0 ) { return validRules; }
    // This also overrides the matching block rules, which have a lower priority
    const priorities = new Set(validRules.map(a => a.priority));
    const allowRules = Array.from(priorities).map(priority => ({
        action: { type: 'allow' },
        condition: {
            requestDomains: allExcluded,
            resourceTypes: [ 'main_frame' ],
        },
        priority,
    }));
    return allowRules.concat(validRules);
}

async function excludeFromStrictBlock(hostname, permanent) {
    if ( typeof hostname !== 'string' || hostname === '' ) { return; }
    const readFn = permanent ? localRead : sessionRead;
    const hostnames = new Set(await readFn('excludedStrictBlockHostnames'));
    hostnames.add(hostname);
    const writeFn = permanent ? localWrite : sessionWrite;
    await writeFn('excludedStrictBlockHostnames', Array.from(hostnames));
    return updateSessionRules();
}

async function setStrictBlockMode(state, force = false) {
    const newState = Boolean(state);
    if ( force === false ) {
        if ( newState === rulesetConfig.strictBlockMode ) { return; }
    }
    rulesetConfig.strictBlockMode = newState;
    const promises = [ saveRulesetConfig() ];
    if ( newState === false ) {
        promises.push(
            localRemove('excludedStrictBlockHostnames'),
            sessionRemove('excludedStrictBlockHostnames')
        );
    }
    await Promise.all(promises);
    return updateSessionRules();
}

/******************************************************************************/

function updateSessionRules() {
    return queueRulesUpdate(applySessionRules);
}

// `dynamicRules` are the dynamic rules when they are already known
async function applySessionRules(dynamicRules) {
    const currentRules = await dnr.getSessionRules();
    const strictBlockRules = currentRules.filter(isStrictBlockRule);
    const unfilteredRules = await getStrictBlockRules();
    if ( unfilteredRules.length === 0 && strictBlockRules.length === 0 ) { return; }
    const maxRegexCount = dnr.MAX_NUMBER_OF_REGEX_RULES * 0.95;
    const dynamicRegexCount = dynamicRules !== undefined
        ? dynamicRules.filter(isRegexRule).length
        : await getDynamicRegexRuleCount();
    let regexCount = dynamicRegexCount;
    const wantedRules = unfilteredRules.filter(rule => {
        if ( isRegexRule(rule) === false ) { return true; }
        // Few of them, each for all the hostnames of the lists
        if ( isAnyDocumentRule(rule) ) {
            if ( regexCount >= dnr.MAX_NUMBER_OF_REGEX_RULES ) { return false; }
            regexCount += 1;
            return true;
        }
        if ( regexCount + 1 >= maxRegexCount ) { return false; }
        regexCount += 1;
        return true;
    });
    const rejectedRuleCount = unfilteredRules.length - wantedRules.length;
    if ( rejectedRuleCount !== 0 ) {
        ubolLog(`Too many regex-based filters, ${rejectedRuleCount} session rules dropped`);
    }
    const { addRules, removeRuleIds } = diffRules(strictBlockRules, wantedRules, 1);
    const response = {};
    if ( addRules.length === 0 && removeRuleIds.length === 0 ) { return response; }
    try {
        await dnr.updateSessionRules({ addRules, removeRuleIds });
        ubolLog(`Removed ${removeRuleIds.length}, added ${addRules.length} session DNR rules`);
    } catch(reason) {
        ubolErr(`updateSessionRules/${reason}`);
        response.error = `${reason}`;
    }
    return response;
}

// Only the rules which applySessionRules() puts back: the rule of the trusted
// sites must stay
async function clearSessionRules() {
    const currentRules = await dnr.getSessionRules();
    const removeRuleIds = currentRules.map(a => a.id)
        .filter(id => id < TRUSTED_DIRECTIVE_BASE_RULE_ID);
    if ( removeRuleIds.length === 0 ) { return; }
    return dnr.updateSessionRules({ removeRuleIds });
}

/******************************************************************************/

function filteringModesToDNR(modes) {
    const noneHostnames = new Set([ ...modes.none ]);
    const notNoneHostnames = new Set([ ...modes.basic, ...modes.optimal, ...modes.complete ]);
    const requestDomains = [];
    const excludedRequestDomains = [];
    const allowEverywhere = noneHostnames.has('all-urls');
    if ( allowEverywhere ) {
        excludedRequestDomains.push(...notNoneHostnames);
    } else {
        requestDomains.push(...noneHostnames);
    }
    const noneCount = allowEverywhere
        ? notNoneHostnames.size
        : noneHostnames.size;
    requestDomains.sort();
    excludedRequestDomains.sort();
    // In the queue: this rule counts against the limits which the other updates
    // measure before adding their own
    return queueRulesUpdate(( ) => dnr.setAllowAllRules(
        TRUSTED_DIRECTIVE_BASE_RULE_ID,
        requestDomains,
        excludedRequestDomains,
        allowEverywhere,
        TRUSTED_DIRECTIVE_PRIORITY
    )).then(modified => {
        if ( modified === false ) { return; }
        ubolLog(`${allowEverywhere ? 'Enabled' : 'Disabled'} DNR filtering for ${noneCount} sites`);
    });
}

/******************************************************************************/

export async function getDefaultRulesetsFromEnv() {
    const dropCountry = lang => {
        const pos = lang.indexOf('-');
        if ( pos === -1 ) { return lang; }
        return lang.slice(0, pos);
    };

    const langSet = new Set();

    for ( const lang of navigator.languages.map(dropCountry) ) {
        langSet.add(lang);
    }
    langSet.add(dropCountry(i18n.getUILanguage()));

    const reTargetLang = new RegExp(
        `\\b(${Array.from(langSet).join('|')})\\b`
    );

    const reMobile = /\bMobile\b/.test(navigator.userAgent)
        ? /\bmobile\b/
        : null

    const rulesetDetails = await getRulesetDetails();
    const out = [];
    for ( const ruleset of rulesetDetails.values() ) {
        if ( ruleset.group === 'imported' ) { continue; }
        // Selected by the user, never a default
        if ( ruleset.downloadable ) { continue; }
        const { id, enabled } = ruleset;
        if ( enabled ) {
            out.push(id);
            continue;
        }
        if ( typeof ruleset.lang === 'string' ) {
            if ( reTargetLang.test(ruleset.lang) ) {
                out.push(id);
                continue;
            }
        }
        if ( typeof ruleset.tags === 'string' ) {
            if ( reMobile?.test(ruleset.tags) ) {
                out.push(id);
                continue;
            }
        }
    }
   
    return out;
}

/******************************************************************************/

export async function patchDefaultRulesets() {
    const [
        oldDefaultIds = [],
        newDefaultIds,
        staticRulesetIds,
    ] = await Promise.all([
        localRead('defaultRulesetIds'),
        getDefaultRulesetsFromEnv(),
        getStaticRulesets().then(a => a.map(a => a.id)),
    ]);
    const toAdd = [];
    const toRemove = [];
    // New default rulesets to add
    for ( const id of newDefaultIds ) {
        if ( oldDefaultIds.includes(id) ) { continue; }
        toAdd.push(id);
    }
    // Old default rulesets to remove
    for ( const id of oldDefaultIds ) {
        if ( newDefaultIds.includes(id) ) { continue; }
        toRemove.push(id);
    }
    // Non-default rulesets removed from stock lists
    const removedStockLists = new Map([
        [ 'dpollock-0', {
            name: 'Dan Pollock’s hosts file',
            url: 'https://someonewhocares.org/hosts/hosts',
            homeURL: 'https://someonewhocares.org/hosts/',
        }],
    ]);
    const reImported = /^[a-z]+:\/\//;
    const importedToAdd = [];
    for ( const id of rulesetConfig.enabledRulesets ) {
        if ( reImported.test(id) ) { continue; }
        if ( staticRulesetIds.includes(id) ) { continue; }
        if ( toRemove.includes(id) ) { continue; }
        if ( toAdd.includes(id) ) { continue; }
        toRemove.push(id);
        if ( removedStockLists.has(id) ) {
            importedToAdd.push(removedStockLists.get(id));
        }
    }
    if ( importedToAdd.length ) {
        await addImportedLists(importedToAdd);
        toAdd.push(...importedToAdd.map(a => a.url));
    }
    localWrite('defaultRulesetIds', newDefaultIds);
    if ( toAdd.length === 0 && toRemove.length === 0 ) { return; }
    const enabledRulesets = new Set(rulesetConfig.enabledRulesets);
    toAdd.forEach(id => enabledRulesets.add(id));
    toRemove.forEach(id => enabledRulesets.delete(id));
    const patchedRulesets = Array.from(enabledRulesets);
    ubolLog(`Patched rulesets: ${rulesetConfig.enabledRulesets} => ${patchedRulesets}`);
    rulesetConfig.enabledRulesets = patchedRulesets;
}

/******************************************************************************/

export async function getEnabledRulesets() {
    const [
        stockRulesets,
        importedLists,
    ] = await Promise.all([
        dnr.getEnabledRulesets(),
        getEnabledImportedLists(),
    ]);
    return stockRulesets.concat(importedLists.map(a => a.id));
}

/******************************************************************************/

export async function getRulesetRules(id) {
    const rulesetDetails = await getRulesetDetails();
    const ruleset = rulesetDetails.get(id);
    if ( ruleset === undefined ) { return; }
    if ( /^[a-z-]+:\/\//.test(id) ) {
        const serialized = await localRead(`rulesets.imported.compiled.${id}`);
        return { serialized };
    }
    if ( Boolean(ruleset.rules) === false ) { return; }
    const { total, regex } = ruleset.rules;
    const promises = [];
    if ( total !== regex ) {
        promises.push(fetchJSON(rulesetPathFromId(id).replace(/\.json$/, '')));
    }
    if ( regex ) {
        promises.push(fetchJSON(`/rulesets/regex/${id}`));
    }
    const result = await Promise.all(promises);
    return { rules: result.flat() };
}

/******************************************************************************/

async function updateEnabledRulesets(toEnable, toDisable, out) {
    const reImported = /^[a-z-]+:\/\//;
    const enableRulesetIds = toEnable.filter(a => reImported.test(a) === false);
    const disableRulesetIds = toDisable.filter(a => reImported.test(a) === false);
    if ( enableRulesetIds.length === 0 ) {
        if ( disableRulesetIds.length === 0 ) { return false; }
    }
    return await dnr.updateEnabledRulesets({
        enableRulesetIds,
        disableRulesetIds,
    }).then(( ) => {
        return true;
    }).catch(reason => {
        ubolErr(`updateEnabledRulesets/${reason}`);
        out.error = `${reason}`;
        return false;
    });
}

/******************************************************************************/

// Lists to download are imported when selected for the first time.
async function importSelectedDownloadableLists(ids) {
    const toImport = ids.filter(id => downloadableLists.has(id));
    if ( toImport.length === 0 ) { return; }
    const importedIds = new Set((await getImportedLists()).map(a => a.id));
    const toAdd = toImport.filter(id => importedIds.has(id) === false);
    if ( toAdd.length === 0 ) { return; }
    await addImportedLists(toAdd.map(id => {
        const { name, homeURL } = downloadableLists.get(id);
        return { url: id, name, homeURL };
    }));
}

async function enableRulesets(ids) {
    const afterIds = new Set(ids);
    const [
        beforeIds,
        adminIds,
        rulesetDetails,
    ] = await Promise.all([
        getEnabledRulesets().then(ids => new Set(ids)),
        getAdminRulesets(),
        getRulesetDetails(),
    ]);

    for ( const token of adminIds ) {
        const c0 = token.charAt(0);
        const id = token.slice(1);
        if ( c0 === '+' ) {
            afterIds.add(id);
        } else if ( c0 === '-' ) {
            afterIds.delete(id);
        }
    }

    await importSelectedDownloadableLists(Array.from(afterIds));

    const enableRulesetSet = new Set();
    const disableRulesetSet = new Set();
    for ( const id of afterIds ) {
        if ( beforeIds.has(id) ) { continue; }
        enableRulesetSet.add(id);
    }
    for ( const id of beforeIds ) {
        if ( afterIds.has(id) ) { continue; }
        disableRulesetSet.add(id);
    }

    const response = {};

    // Be sure the rulesets to enable/disable do exist in the current version,
    // otherwise the API throws.
    for ( const id of enableRulesetSet ) {
        if ( rulesetDetails.has(id) ) { continue; }
        enableRulesetSet.delete(id);
        if ( /^[a-z-]+:\/\//.test(id) ) {
            response.importedUpdated = true;
        } else {
            response.stockUpdated = true;
        }
    }
    for ( const id of disableRulesetSet ) {
        if ( rulesetDetails.has(id) ) { continue; }
        disableRulesetSet.delete(id);
    }

    // Callers store `enabledRulesets`: it must be there on every path
    if ( enableRulesetSet.size === 0 && disableRulesetSet.size === 0 ) {
        response.enabledRulesets = Array.from(beforeIds);
        return response;
    }

    const enableRulesetIds = Array.from(enableRulesetSet);
    const disableRulesetIds = Array.from(disableRulesetSet);

    if ( enableRulesetIds.length !== 0 ) {
        ubolLog(`Enable rulesets: ${enableRulesetIds}`);
    }
    if ( disableRulesetIds.length !== 0 ) {
        ubolLog(`Disable ruleset: ${disableRulesetIds}`);
    }

    response.stockUpdated = await updateEnabledRulesets(
        enableRulesetIds,
        disableRulesetIds,
        response,
    ) || response.stockUpdated;
    if ( response.stockUpdated ) {
        const result = await updateDynamicAndSessionRules();
        if ( result?.error ) {
            response.error ||= result.error;
        }
        if ( result?.dropped ) {
            response.dropped = result.dropped;
        }
        response.changed = true;
    }

    // Must be called even when `importedUpdated` is already set
    response.importedUpdated = await updateEnabledImportedLists(
        enableRulesetIds,
        disableRulesetIds
    ) || response.importedUpdated;
    if ( response.importedUpdated ) {
        response.changed = true;
    }

    await getEnabledRulesets().then(enabledRulesets => {
        ubolLog(`Enabled rulesets: ${enabledRulesets}`);
        response.enabledRulesets = enabledRulesets;
        return dnr.getAvailableStaticRuleCount();
    }).then(count => {
        ubolLog(`Available static rule count: ${count}`);
        response.staticRuleCount = count;
    }).catch(reason => {
        ubolErr(`getEnabledRulesets/${reason}`);
    });

    return response;
}

/******************************************************************************/

async function getStaticRulesets() {
    const manifest = runtime.getManifest();
    return manifest.declarative_net_request.rule_resources;
}

/******************************************************************************/

async function getEnabledRulesetsDetails(stockOnly = false) {
    const [
        rulesetIds,
        rulesetDetails,
    ] = await Promise.all([
        getEnabledRulesets(),
        getRulesetDetails(),
    ]);
    const reImported = /^[a-z-]+:\/\//;
    const out = [];
    for ( const id of rulesetIds ) {
        if ( stockOnly && reImported.test(id) ) { continue; }
        const ruleset = rulesetDetails.get(id);
        if ( ruleset === undefined ) { continue; }
        out.push(ruleset);
    }
    return out;
}

/******************************************************************************/

async function getEffectiveUserRules() {
    const allRules = await dnr.getDynamicRules();
    const userRules = [];
    for ( const rule of allRules ) {
        if ( rule.id < USER_RULES_BASE_RULE_ID ) { continue; }
        userRules.push(rule);
    }
    return userRules;
}

function updateUserRules() {
    return queueRulesUpdate(applyUserRules);
}

function isUnsafe(rule) {
    return rule.action.type === 'redirect' ||
        rule.action.type === 'modifyHeaders';
}

// The rules are added in one call, which fails as a whole when over a limit:
// keep those which fit, the first ones having priority.
function rulesWithinDynamicQuota(rules, otherRules) {
    let count = (dnr.MAX_NUMBER_OF_DYNAMIC_RULES ??
        dnr.MAX_NUMBER_OF_DYNAMIC_AND_SESSION_RULES ??
        Infinity) - otherRules.length;
    // Keep room for the rule of the trusted sites, added with the first one.
    // It is neither an unsafe nor a regex-based rule.
    if ( otherRules.some(a => a.id === TRUSTED_DIRECTIVE_BASE_RULE_ID) === false ) {
        count -= 1;
    }
    let unsafeCount = (dnr.MAX_NUMBER_OF_UNSAFE_DYNAMIC_RULES ?? Infinity) -
        otherRules.filter(isUnsafe).length;
    let regexCount = (dnr.MAX_NUMBER_OF_REGEX_RULES ?? Infinity) -
        RESERVED_REGEX_RULE_COUNT -
        otherRules.filter(isRegexRule).length;
    return rules.filter(rule => {
        const unsafe = isUnsafe(rule);
        const regex = isRegexRule(rule);
        if ( count <= 0 ) { return false; }
        if ( unsafe && unsafeCount <= 0 ) { return false; }
        if ( regex && regexCount <= 0 ) { return false; }
        count -= 1;
        if ( unsafe ) { unsafeCount -= 1; }
        if ( regex ) { regexCount -= 1; }
        return true;
    });
}

// `dynamicRules` are the dynamic rules when they are already known
async function applyUserRules({ dynamicRules, updateSession = true } = {}) {
    const [
        currentRules,
        userRulesText = '',
        sandboxRules,
        importedRules,
    ] = await Promise.all([
        dynamicRules ?? dnr.getDynamicRules(),
        localRead('userDnrRules'),
        localRead('sandboxFilters.dnrRules'),
        localRead('importedFilters.dnrRules'),
    ]);

    const effectiveRulesText = rulesetConfig.developerMode
        ? userRulesText
        : '';

    const parsed = rulesFromText(effectiveRulesText);
    const { rules } = parsed;
    if ( Array.isArray(sandboxRules) ) {
        sandboxRules.forEach(a => rules.push(a));
    }
    // User rules have high priority
    rules.forEach(a => {
        a.priority = (a.priority || 1) + USER_RULES_PRIORITY;
    });
    const ownRules = new Set(rules);
    if ( Array.isArray(importedRules) ) {
        importedRules.forEach(a => rules.push(a));
    }
    const userRules = currentRules.filter(a => a.id >= USER_RULES_BASE_RULE_ID);
    const otherRules = currentRules.filter(a => a.id < USER_RULES_BASE_RULE_ID);
    const rejectedRegexes = [];
    const validRules = await pruneInvalidRegexRules('user', rules, rejectedRegexes);
    const safeRules = toSafeDynamicRules(validRules);
    const wantedRules = rulesWithinDynamicQuota(safeRules, otherRules);
    const out = { added: 0, removed: 0, errors: [] };

    if ( rejectedRegexes.length !== 0 ) {
        rejectedRegexes.forEach(e =>
            out.errors.push(`regexFilter: ${e.regex} → ${e.reason}`)
        );
    }
    // Not a failure: the count is reported apart from the errors
    const droppedCount = safeRules.length - wantedRules.length;
    if ( droppedCount !== 0 ) {
        ubolLog(`updateUserRules() / ${droppedCount} rules dropped: over the limit of dynamic DNR rules`);
        out.dropped = droppedCount;
    }

    // The first of the user's own rules has priority over the next ones: these
    // are few, and keep their order. So do the imported rules which redirect
    // or modify headers: with the same priority, the browser may use the id to
    // choose which one applies.
    const importedWantedRules = wantedRules.filter(a => ownRules.has(a) === false);
    const diffs = [
        diffOrderedRules(
            userRules.filter(a => a.id < IMPORTED_RULES_BASE_RULE_ID),
            wantedRules.filter(a => ownRules.has(a)),
            USER_RULES_BASE_RULE_ID
        ),
        diffOrderedRules(
            userRules.filter(a => a.id >= IMPORTED_RULES_BASE_RULE_ID &&
                a.id < IMPORTED_UNORDERED_RULES_BASE_RULE_ID
            ),
            importedWantedRules.filter(isUnsafe),
            IMPORTED_RULES_BASE_RULE_ID
        ),
        diffRules(
            userRules.filter(a => a.id >= IMPORTED_UNORDERED_RULES_BASE_RULE_ID),
            importedWantedRules.filter(a => isUnsafe(a) === false),
            IMPORTED_UNORDERED_RULES_BASE_RULE_ID
        ),
    ];
    const addRules = diffs.flatMap(a => a.addRules);
    const removeRuleIds = diffs.flatMap(a => a.removeRuleIds);

    // Regex-based rules share one quota with session rules: make room for
    // ours, applySessionRules() then uses what is left
    const addsRegex = addRules.some(isRegexRule);

    let userRuleCount = wantedRules.length;
    try {
        // The count is there only when the registered rules are as they should
        if ( addRules.length !== 0 || removeRuleIds.length !== 0 ) {
            await localRemove('userDnrRuleDroppedCount');
        }
        if ( addsRegex ) { await clearSessionRules(); }
        // In one call, as each takes a time which depends on how many rules
        // are registered. A bad rule in user rules text also prevents the
        // rules from being removed: these are then removed separately, to
        // ensure registered rules match user rules text.
        if ( addRules.length !== 0 || removeRuleIds.length !== 0 ) {
            try {
                await dnr.updateDynamicRules({ addRules, removeRuleIds });
            } catch(reason) {
                if ( addRules.length !== 0 && removeRuleIds.length !== 0 ) {
                    await dnr.updateDynamicRules({ removeRuleIds });
                }
                throw reason;
            }
        }
        ubolLog(`updateUserRules() / Removed ${removeRuleIds.length}, added ${addRules.length} DNR rules`);
        out.added = addRules.length;
        out.removed = removeRuleIds.length;
        await localWrite('userDnrRuleDroppedCount', droppedCount);
    } catch(reason) {
        ubolErr(`updateUserRules/${reason}`);
        out.errors.push(`${reason}`);
        out.error = `${reason}`;
        userRuleCount = (await getEffectiveUserRules()).length;
    } finally {
        if ( userRuleCount === 0 ) {
            await localRemove('userDnrRuleCount');
        } else {
            await localWrite('userDnrRuleCount', userRuleCount);
        }
        // The strict-block rules are also made from these rules
        const changesRules = addRules.length !== 0 || removeRuleIds.length !== 0;
        if ( changesRules && updateSession ) {
            await applySessionRules(out.error
                ? undefined
                : otherRules.concat(wantedRules)
            );
        }
    }
    return out;
}

/******************************************************************************/

export {
    enableRulesets,
    excludeFromStrictBlock,
    filteringModesToDNR,
    getEffectiveUserRules,
    getEnabledRulesetsDetails,
    setStrictBlockMode,
    updateSessionRules,
    updateUserRules,
};
