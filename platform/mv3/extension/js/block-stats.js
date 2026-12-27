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

// The number of requests blocked so far, over all sites. The browser remembers
// which rules were matched for 5 minutes only, so they are read more often than
// that and added up. Only the count, and the numbers and times of rules that
// were counted, are stored: no address and no site name.

import { browser, sessionRead, sessionWrite, webextFlavor } from './ext.js';
import { dnr } from './ext-compat.js';
import { ubolErr } from './debug.js';

/******************************************************************************/

const STORAGE_KEY = 'blockStats';
const LAST_READ_KEY = 'blockStats.lastRead';
const ALARM_NAME = 'blockStats';

// Must be less than the 5 minutes during which matched rules are remembered
const PERIOD_IN_MINUTES = 4;

// The browser allows 20 reads per 10 minutes
const MIN_READ_INTERVAL = 40 * 1000;

const isSupported = webextFlavor === 'chromium' &&
    typeof dnr.getMatchedRules === 'function' &&
    browser.runtime.getManifest().permissions
        ?.includes('declarativeNetRequestFeedback') === true;

// The matched rules and the storage are shared with the service worker of the
// private windows: only one of the two must count.
const canCollect = isSupported &&
    browser.extension?.inIncognitoContext !== true;

/******************************************************************************/

const isCountable = ({ action }) =>
    action?.type === 'block' ||
    action?.type === 'redirect' && action.redirect?.extensionPath !== undefined;

const isInRanges = (ranges, id) => {
    if ( Array.isArray(ranges) === false ) { return false; }
    for ( let i = 0; i < ranges.length; i += 2 ) {
        if ( id < ranges[i] ) { return false; }
        if ( id <= ranges[i+1] ) { return true; }
    }
    return false;
};

// Made by tools/mv3-countable-rules.mjs
let countableRulesPromise;

const getCountableRules = ( ) => {
    countableRulesPromise ??= fetch('/rulesets/countable-rules.json').then(response =>
        response.json()
    ).catch(reason => {
        countableRulesPromise = undefined;
        throw reason;
    });
    return countableRulesPromise;
};

// Matched rules also comprise those which allow, clean an URL or modify
// headers: these did not prevent anything from being downloaded. Session rules
// only serve the blocked page and trusted sites.
async function countBlocked(rows) {
    const dynamicRows = rows.filter(a => a.rule.rulesetId === dnr.DYNAMIC_RULESET_ID);
    const staticRows = rows.filter(a =>
        a.rule.rulesetId !== dnr.DYNAMIC_RULESET_ID &&
        a.rule.rulesetId !== dnr.SESSION_RULESET_ID
    );
    let count = 0;
    if ( staticRows.length !== 0 ) {
        const countable = await getCountableRules();
        for ( const { rule } of staticRows ) {
            if ( isInRanges(countable[rule.rulesetId], rule.ruleId) ) { count += 1; }
        }
    }
    if ( dynamicRows.length !== 0 ) {
        const ruleIds = Array.from(new Set(dynamicRows.map(a => a.rule.ruleId)));
        const rules = await dnr.getDynamicRules({ ruleIds });
        const countable = new Set(rules.filter(isCountable).map(a => a.id));
        for ( const { rule } of dynamicRows ) {
            if ( countable.has(rule.ruleId) ) { count += 1; }
        }
    }
    return count;
}

/******************************************************************************/

const keyFromRow = ({ rule }) => `${rule.rulesetId}/${rule.ruleId}`;
const timedKeyFromRow = row => `${row.timeStamp}/${keyFromRow(row)}`;

// Two matches of a rule at the same time have the same key: one key stands for
// one match
const takeOut = (keys, key) => {
    const i = keys.indexOf(key);
    if ( i === -1 ) { return false; }
    keys.splice(i, 1);
    return true;
};

// A failure to read must not be taken for an empty storage, or the count would
// start over: hence no `localRead()`, which hides failures.
async function readStats() {
    const bin = await browser.storage.local.get(STORAGE_KEY);
    const {
        blockedCount = 0,
        lastTime = 0,
        lastKeys = [],
        aheadKeys = [],
    } = bin[STORAGE_KEY] ?? {};
    return { blockedCount, lastTime, lastKeys, aheadKeys };
}

// The count and the reading position are written together, so that a service
// worker stopped halfway neither loses nor repeats anything.
const writeStats = stats => browser.storage.local.set({ [STORAGE_KEY]: stats });

async function collect() {
    const now = Date.now();
    const lastRead = await sessionRead(LAST_READ_KEY) ?? 0;
    if ( Math.abs(now - lastRead) < MIN_READ_INTERVAL ) { return; }

    const stats = await readStats();

    // When the clock was set back, what was counted has a time still to come. It
    // is remembered (`aheadKeys`), or it would be counted again at that time.
    const isSetBack = stats.lastTime > now + 1000;
    const since = isSetBack ? now : stats.lastTime;

    await sessionWrite(LAST_READ_KEY, now);
    const { rulesMatchedInfo } = await dnr.getMatchedRules(
        since !== 0 ? { minTimeStamp: since - 1 } : {}
    );
    const maxTime = isSetBack ? Infinity : Date.now() + 1;
    const rows = rulesMatchedInfo.filter(a =>
        a.timeStamp >= since && a.timeStamp <= maxTime
    );

    // `lastKeys` is what was counted at the very time where the previous read
    // stopped
    const lastKeysLeft = stats.lastKeys.slice();
    const aheadKeysLeft = stats.aheadKeys.slice();
    const newRows = rows.filter(row => {
        if ( takeOut(aheadKeysLeft, timedKeyFromRow(row)) ) { return false; }
        if ( row.timeStamp !== stats.lastTime ) {
            return row.timeStamp > stats.lastTime;
        }
        return takeOut(lastKeysLeft, keyFromRow(row)) === false;
    });
    if ( newRows.length === 0 && isSetBack === false ) { return; }

    const blockedCount = stats.blockedCount + await countBlocked(newRows);
    if ( isSetBack ) {
        return writeStats({
            blockedCount,
            lastTime: now,
            lastKeys: [],
            aheadKeys: rows.map(timedKeyFromRow),
        });
    }

    const lastTime = newRows.reduce((a, row) => Math.max(a, row.timeStamp), 0);
    const lastKeys = newRows.filter(a => a.timeStamp === lastTime).map(keyFromRow);
    if ( lastTime === stats.lastTime ) {
        lastKeys.push(...stats.lastKeys);
    }
    const aheadKeys = stats.aheadKeys.filter(a => parseFloat(a) >= lastTime);
    return writeStats({ blockedCount, lastTime, lastKeys, aheadKeys });
}

// One at a time
let pending = Promise.resolve();

function queueCollect() {
    pending = pending.then(collect).catch(reason => {
        ubolErr(`blockStats/${reason}`);
    });
    return pending;
}

/******************************************************************************/

// `undefined` where the browser cannot tell
export async function getBlockStats() {
    if ( isSupported === false ) { return; }
    if ( canCollect ) { await queueCollect(); }
    const { blockedCount } = await readStats();
    return { blockedCount };
}

export async function startBlockStats() {
    if ( canCollect === false ) { return; }
    const alarm = await browser.alarms.get(ALARM_NAME);
    if ( alarm?.periodInMinutes !== PERIOD_IN_MINUTES ) {
        await browser.alarms.create(ALARM_NAME, { periodInMinutes: PERIOD_IN_MINUTES });
    }
    return queueCollect();
}

if ( canCollect ) {
    browser.alarms.onAlarm.addListener(alarm => {
        if ( alarm.name !== ALARM_NAME ) { return; }
        queueCollect();
    });
}
