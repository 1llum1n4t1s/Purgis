/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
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

import { dom, qs$, qsa$ } from './dom.js';
import {
    groupNameOf,
    isListURL,
    placeInTree,
    renderNodeStats,
    renderNumber,
    searchRegExpOf,
    selectionOfNode,
} from './shared/list-tree.js';
import { hashFromIterable, nodeFromTemplate } from './dashboard.js';
import { i18n, i18n$ } from './i18n.js';
import { sendMessage } from './ext.js';
import { sortTreeEntries } from './shared/list-order.js';

/******************************************************************************/

// The one-line description of a stock list in the language of the display, or
// ''. The message is named after the id of the list ('ublock-filters' is
// 'listDesc_ublock_filters').
const descriptionOf = rulesetId =>
    i18n$(`listDesc_${rulesetId.replace(/[^A-Za-z0-9]/g, '_')}`);

const rulesetMap = new Map();
const visuallyEnabledRulesets = new Set();

// Lists which only matter to the developers of the extension
const developerRulesets = new Set([ 'ubol-tests' ]);

/******************************************************************************/

function renderTotalRuleCounts() {
    let rulesetCount = 0;
    let filterCount = 0;
    let ruleCount = 0;
    for ( const listEntry of qsa$('#lists .listEntry[data-role="leaf"][data-rulesetid]') ) {
        if ( qs$(listEntry, 'input[type="checkbox"]:checked') === null ) { continue; }
        if ( listEntry.dataset.imported === undefined && listEntry.dataset.downloadable === undefined ) {
            rulesetCount += 1;
        }
        const stats = rulesetStats(listEntry.dataset.rulesetid);
        if ( stats === undefined ) { continue; }
        ruleCount += stats.ruleCount;
        filterCount += stats.filterCount;
    }
    dom.text('#listsOfBlockedHostsPrompt', i18n$('perRulesetStats')
        .replace('{{ruleCount}}', renderNumber(ruleCount))
        .replace('{{filterCount}}', renderNumber(filterCount))
    );

    const max = self.cachedRulesetData.maxNumberOfEnabledRulesets;
    const atLimit = rulesetCount >= max;
    dom.cl.toggle(dom.body, 'noMoreRuleset', atLimit);
    for ( const input of qsa$('#lists .listEntry[data-role="leaf"][data-rulesetid]:not([data-imported]):not([data-downloadable]):not(.fromAdmin) > .detailbar input[type="checkbox"]') ) {
        if ( atLimit && input.checked === false ) {
            input.disabled = true;
            input.dataset.limited = '';
        } else if ( input.dataset.limited !== undefined ) {
            input.disabled = false;
            delete input.dataset.limited;
        }
    }
    const note = qs$('#rulesetLimitNote');
    if ( note !== null ) {
        note.hidden = atLimit === false;
        note.textContent = atLimit
            ? i18n$('rulesetLimitReached').replace('{{count}}', renderNumber(max))
            : '';
    }
}

/******************************************************************************/

function updateNodes(listEntries) {
    listEntries = listEntries || qs$('#lists');
    const sublistSelector = '.listEntry[data-rulesetid] > .detailbar input';
    const checkedSublistSelector = `${sublistSelector}:checked`;
    const adminSublistSelector = '.listEntry.fromAdmin[data-rulesetid] > .detailbar input';
    for ( const listEntry of qsa$(listEntries, '.listEntry[data-nodeid]') ) {
        const countElem = qs$(listEntry, ':scope > .detailbar .count');
        if ( countElem === null ) { continue; }
        const { selected, all } = selectionOfNode(
            listEntry,
            sublistSelector,
            checkedSublistSelector
        );
        const totalCount = all.length;
        const checkedCount = selected.length;
        dom.text(countElem, renderNodeStats(checkedCount, totalCount));
        const checkboxElem = qs$(listEntry, ':scope > .detailbar .checkbox');
        if ( checkboxElem === null ) { continue; }
        const checkboxInput = qs$(checkboxElem, 'input');
        dom.prop(checkboxInput, 'checked', checkedCount !== 0);
        dom.cl.toggle(checkboxElem, 'partial',
            checkedCount !== 0 && checkedCount !== totalCount
        );
        const adminCount = qsa$(listEntry, adminSublistSelector).length;
        const fromAdmin = adminCount === totalCount;
        dom.cl.toggle(listEntry, 'fromAdmin', fromAdmin);
        dom.attr(checkboxInput, 'disabled', fromAdmin ? '' : null);
    }
}

/******************************************************************************/

function rulesetStats(rulesetId) {
    const rulesetDetails = rulesetMap.get(rulesetId);
    if ( rulesetDetails === undefined ) { return; }
    const { rules, filters } = rulesetDetails;
    const ruleCount = rules.plain + rules.regex;
    const filterCount = filters.accepted;
    return { ruleCount, filterCount };
}

/******************************************************************************/

function isAdminRuleset(listkey) {
    const { adminRulesets = [] } = self.cachedRulesetData;
    for ( const id of adminRulesets ) {
        const pos = id.indexOf(listkey);
        if ( pos === 0 ) { return true; }
        if ( pos !== 1 ) { continue; }
        const c = id.charAt(0);
        if ( c === '+' || c === '-' ) { return true; }
    }
    return false;
}

/******************************************************************************/

export async function renderFilterLists(incremental = false) {
    if ( incremental && renderFilterLists.visible !== true ) { return; }
    renderFilterLists.visible = true;

    const [
        enabledRulesets,
        allRulesetDetails,
    ] = await Promise.all([
        sendMessage({ what: 'getEnabledRulesets' }),
        sendMessage({ what: 'getRulesetDetails' }),
    ]);

    self.cachedRulesetData.enabledRulesets = enabledRulesets;
    self.cachedRulesetData.rulesetDetails = allRulesetDetails;

    // The lists for developers are only shown in developer mode, unless one is
    // on, so that it can be turned off
    const developerMode = dom.body.dataset.develop === 'true';
    const rulesetDetails = allRulesetDetails.filter(ruleset =>
        developerMode ||
        developerRulesets.has(ruleset.id) === false ||
        enabledRulesets.includes(ruleset.id)
    );

    visuallyEnabledRulesets.clear();
    rulesetMap.clear();
    rulesetDetails.forEach(rule => {
        rulesetMap.set(rule.id, rule);
    });

    const listStatsTemplate = i18n$('perRulesetStats');
    const beforeListEntries = new Set(qsa$('#lists .listEntry:not([data-role="root"])'));

    const initializeListEntry = (ruleset, listEntry) => {
        const on = enabledRulesets.includes(ruleset.id);
        if ( on ) {
            visuallyEnabledRulesets.add(ruleset.id);
        }
        if ( dom.cl.has(listEntry, 'toggled') === false ) {
            dom.prop(qs$(listEntry, ':scope > .detailbar input'), 'checked', on);
        }
        if ( ruleset.homeURL ) {
            dom.attr(qs$(listEntry, 'a.support'), 'href', ruleset.homeURL);
        }
        // A one-line description of the stock lists, when there is one. The
        // message is named after the id of the list ('ublock-filters' is
        // 'listDesc_ublock_filters'); an imported list has none.
        dom.text(qs$(listEntry, '.listdesc'), descriptionOf(ruleset.id));
        const isImported = ruleset.group === 'imported';
        dom.cl.toggle(listEntry, 'isDefault',
            ruleset.enabled === true && isImported === false &&
            ruleset.downloadable !== true
        );
        if ( ruleset.downloadable ) {
            listEntry.dataset.downloadable = '';
        }
        if ( isImported ) {
            listEntry.dataset.imported = '';
        }
        const stats = rulesetStats(ruleset.id);
        if ( stats === undefined ) { return; }
        listEntry.title = listStatsTemplate
            .replace('{{ruleCount}}', renderNumber(stats.ruleCount))
            .replace('{{filterCount}}', renderNumber(stats.filterCount));
        if ( isImported ) { return; }
        const fromAdmin = isAdminRuleset(ruleset.id);
        dom.cl.toggle(listEntry, 'fromAdmin', fromAdmin);
        dom.attr(
            qs$(listEntry, '.input.checkbox input'),
            'disabled',
            fromAdmin ? '' : null
        );
    };

    const createListEntry = (entryid, listDetails, depth) => {
        if ( listDetails.lists === undefined ) {
            const listEntry = qs$(`[data-role="leaf"][data-rulesetid="${entryid}"]`);
            if ( listEntry !== null ) { return listEntry; }
            return nodeFromTemplate('listEntryLeaf', '.listEntry');
        }
        if ( depth !== 0 ) {
            const listEntry = qs$(`[data-role="node"][data-nodeid="${entryid}"]`);
            if ( listEntry !== null ) { return listEntry; }
            return nodeFromTemplate('listEntryNode', '.listEntry');
        }
        const listEntry = qs$(`[data-role="rootnode"][data-nodeid="${entryid}"]`);
        if ( listEntry !== null ) { return listEntry; }
        return nodeFromTemplate('listEntryRoot', '.listEntry');
    };

    const createListEntries = (parentkey, listTree, depth = 0) => {
        const treeEntries = Object.entries(listTree);
        const listEntries = qs$(`#lists .listEntry[data-nodeid="${parentkey}"] > .listEntries`) ||
            qs$('#lists > .listEntries') ||
            nodeFromTemplate('listEntries', '.listEntries');
        sortTreeEntries(treeEntries, parentkey, depth);
        for ( const [ listid, listDetails ] of treeEntries ) {
            const listEntry = createListEntry(listid, listDetails, depth);
            beforeListEntries.delete(listEntry);
            const newEntry = listEntry.parentElement === null;
            if ( listDetails.lists === undefined ) {
                listEntry.dataset.rulesetid = listid;
            } else {
                listEntry.dataset.nodeid = listid;
            }
            if ( newEntry ) {
                qs$(listEntry, ':scope > .detailbar .listname').append(
                    i18n.patchUnicodeFlags(listDetails.name)
                );
            }
            if ( listDetails.lists !== undefined ) {
                const listEntries = createListEntries(listid, listDetails.lists, depth+1)
                if ( listEntries.parentElement === null ) {
                    listEntry.append(listEntries);
                }
            } else {
                initializeListEntry(listDetails, listEntry);
            }
            if ( newEntry ) {
                listEntries.append(listEntry);
            }
        }
        return listEntries;
    };

    // Visually split the filter lists in groups
    const groups = [
        [
            'default',
            rulesetDetails.filter(ruleset =>
                ruleset.group === 'default'
            ),
        ], [
            'ads',
            rulesetDetails.filter(ruleset =>
                ruleset.group === 'ads'
            ),
        ], [
            'privacy',
            rulesetDetails.filter(ruleset =>
                ruleset.group === 'privacy'
            ),
        ], [
            'malware',
            rulesetDetails.filter(ruleset =>
                ruleset.group === 'malware'
            ),
        ], [
            'annoyances',
            rulesetDetails.filter(ruleset =>
                ruleset.group === 'annoyances'
            ),
        ], [
            'misc',
            rulesetDetails.filter(ruleset =>
                ruleset.group === undefined &&
                typeof ruleset.lang !== 'string'
            ),
        ], [
            'regions',
            rulesetDetails.filter(ruleset =>
                ruleset.group === 'regions'
            ),
        ], [
            'imported',
            rulesetDetails.filter(ruleset =>
                ruleset.group === 'imported'
            ),
        ],
    ];

    // Build list tree
    const listTree = {};
    for ( const [ nodeid, rulesets ] of groups ) {
        const details = { name: groupNameOf(nodeid, i18n$), lists: {} };
        listTree[nodeid] = details;
        for ( const ruleset of rulesets ) {
            placeInTree(details.lists, ruleset.parent, ruleset.id, ruleset,
                parent => ({ name: parent, lists: {} })
            );
        }
    }
    // Replace composite list with only one sublist with sublist itself
    const promoteLonelySublist = (parent, depth = 0) => {
        if ( Boolean(parent.lists) === false ) { return parent; }
        const childKeys = Object.keys(parent.lists);
        for ( const childKey of childKeys ) {
            const child = promoteLonelySublist(parent.lists[childKey], depth + 1);
            if ( child === parent.lists[childKey] ) { continue; }
            parent.lists[child.id] = child;
            delete parent.lists[childKey];
        }
        if ( depth === 0 ) { return parent; }
        if ( childKeys.length > 1 ) { return parent; }
        return parent.lists[childKeys[0]]
    };
    for ( const key of Object.keys(listTree) ) {
        promoteLonelySublist(listTree[key]);
    }
    const listEntries = createListEntries('root', listTree);
    for ( const listEntry of beforeListEntries ) {
        listEntry.remove();
    }

    updateNodes(listEntries);

    if ( listEntries.parentElement === null ) {
        qs$('#lists').append(listEntries);
    }

    renderTotalRuleCounts();
}

/******************************************************************************/

const searchFilterLists = ( ) => {
    const pattern = dom.prop('#findInLists', 'value') || '';
    dom.cl.toggle('#lists', 'searchMode', pattern !== '');
    const noMatch = qs$('#listsNoMatch');
    if ( pattern === '' ) {
        noMatch.hidden = true;
        return;
    }
    const re = searchRegExpOf(pattern);
    for ( const listEntry of qsa$('#lists [data-role="leaf"]') ) {
        if ( dom.cl.has(listEntry, 'fromAdmin') ) { continue; }
        const rulesetid = listEntry.dataset.rulesetid;
        const rulesetDetails = rulesetMap.get(rulesetid);
        if ( rulesetDetails === undefined ) { continue; }
        let haystack = perListHaystack.get(rulesetDetails);
        if ( haystack === undefined ) {
            haystack = [
                rulesetDetails.name,
                listEntry.dataset.nodeid,
                rulesetDetails.group || '',
                rulesetDetails.tags || '',
                descriptionOf(rulesetid),
            ].join(' ').trim();
            perListHaystack.set(rulesetDetails, haystack);
        }
        dom.cl.toggle(listEntry, 'searchMatch', re.test(haystack));
    }
    for ( const listEntry of qsa$('#lists .listEntry:not([data-role="leaf"])') ) {
        dom.cl.toggle(listEntry, 'searchMatch',
            qs$(listEntry, '.listEntries .listEntry.searchMatch') !== null
        );
    }
    // Nothing found: say so, and offer to clear the search
    const found = qs$('#lists [data-role="leaf"].searchMatch') !== null;
    noMatch.hidden = found;
    if ( found === false ) {
        dom.text('#listsNoMatchText',
            i18n$('listsNoMatch').replace('{{query}}', ( ) => pattern)
        );
    }
};

const clearSearch = ( ) => {
    dom.prop('#findInLists', 'value', '');
    searchFilterLists();
    qs$('#findInLists').focus();
};

const perListHaystack = new WeakMap();

/******************************************************************************/

const applyEnabledRulesets = (( ) => {
    const apply = async (final = false) => {
        dom.cl.add(dom.body, 'committing');

        const enabledRulesets = [];
        const rulesetEntries =
            qsa$('#lists [data-role="leaf"][data-rulesetid]');
        for ( const listEntry of rulesetEntries ) {
            const checked = qs$(listEntry, 'input[type="checkbox"]:checked') !== null;
            if ( checked === false ) { continue; }
            const { rulesetid } = listEntry.dataset;
            if ( dom.cl.has(listEntry, 'fromAdmin') ) { continue; }
            enabledRulesets.push(rulesetid);
        }

        dom.cl.remove('#lists .listEntry.toggled', 'toggled');

        const toRemove = Array.from(
            qsa$('#lists [data-role="leaf"][data-rulesetid][data-remove]')
        ).map(a => a.dataset.rulesetid);

        const modified = hashFromIterable(enabledRulesets) !==
            hashFromIterable(visuallyEnabledRulesets) ||
            final && toRemove.length;
        if ( modified ) {
            const msg = {
                what: 'applyRulesets',
                enabledRulesets,
            };
            if ( final ) {
                msg.toRemove = toRemove;
            }
            const result = await sendMessage(msg);
            dom.text('#dnrError', result?.error || '');
        }

        dom.cl.remove(dom.body, 'committing');
    };

    let timer;

    // A change still waiting for its timer must be sent now, or it is lost.
    // The final call also sends the removals of imported lists. It sends
    // nothing when nothing changed.
    self.addEventListener('beforeunload', ( ) => {
        self.clearTimeout(timer);
        timer = undefined;
        apply(true);
    });

    return function() {
        if ( timer !== undefined ) {
            self.clearTimeout(timer);
        }
        timer = self.setTimeout(( ) => {
            timer = undefined;
            if ( dom.cl.has(dom.body, 'committing') ) {
                applyEnabledRulesets();
            } else {
                apply();
            }
        }, 997);
    }
})();

/******************************************************************************/

// The form to add a list is opened by the button in the page head
function toggleImportForm(show) {
    const form = qs$('#importRulesetURL');
    form.hidden = show === false;
    dom.attr('#addListButton', 'aria-expanded', `${show}`);
    if ( show ) {
        qs$(form, 'input[type="url"]').focus();
    } else {
        // The focus was inside the form: bring it back to the button
        qs$('#addListButton').focus();
    }
}

async function importFromInput() {
    const input = qs$('.importRulesetURL input[type="url"]');
    const url = input.value;
    if ( isListURL(url) === false ) { return; }
    dom.cl.add(dom.body, 'committing');
    await sendMessage({ what: 'importFilterList', url });
    toggleImportForm(false);
    input.value = '';
    dom.cl.remove(dom.body, 'committing');
}

function removeImportedList(ev) {
    const listEntry = ev.target.closest('[data-role="leaf"]');
    dom.cl.add(listEntry, 'toggled');
    const input = qs$(listEntry, 'input[type="checkbox"]');
    listEntry.dataset.remove = JSON.stringify(input.checked);
    input.checked = false;
    input.setAttribute('disabled', '');
    updateNodes();
    renderTotalRuleCounts();
    applyEnabledRulesets();
}

function unremoveImportedList(ev) {
    const listEntry = ev.target.closest('[data-role="leaf"]');
    dom.cl.add(listEntry, 'toggled');
    const input = qs$(listEntry, 'input[type="checkbox"]');
    input.removeAttribute('disabled');
    input.checked = JSON.parse(listEntry.dataset.remove);
    delete listEntry.dataset.remove;
    updateNodes();
    renderTotalRuleCounts();
    applyEnabledRulesets();
}

/******************************************************************************/

async function start() {
    await renderFilterLists();

    dom.on('#findInLists', 'input', searchFilterLists);
    dom.on('#lists', 'change', '.listEntry input[type="checkbox"]', ev => {
        const input = ev.target;
        const listEntry = input.closest('.listEntry');
        if ( listEntry === null ) { return; }
        if ( listEntry.dataset.nodeid !== undefined ) {
            const checkAll = input.checked ||
                dom.cl.has(qs$(listEntry, ':scope > .detailbar .checkbox'), 'partial');
            for ( const subListEntry of qsa$(listEntry, ':scope > .listEntries .listEntry[data-rulesetid]') ) {
                dom.cl.add(subListEntry, 'toggled');
                const subInput = qs$(subListEntry, ':scope > .detailbar input');
                if ( subInput.disabled ) { continue; }
                dom.prop(subInput, 'checked', checkAll);
            }
        } else {
            dom.cl.add(listEntry, 'toggled');
        }
        updateNodes();
        renderTotalRuleCounts();
        applyEnabledRulesets();
    });
    dom.on('section[data-pane="rulesets"] button:has([data-i18n="addButton"])', 'click',
        ( ) => { importFromInput(); }
    );
    dom.on('#addListButton', 'click',
        ( ) => { toggleImportForm(qs$('#importRulesetURL').hidden); }
    );
    dom.on('#listsNoMatchClear', 'click', clearSearch);
    dom.on('#importRulesetURL', 'keydown', ev => {
        if ( ev.key !== 'Escape' ) { return; }
        ev.preventDefault();
        toggleImportForm(false);
    });
    dom.on('#lists', 'click', '[data-role="leaf"][data-imported] .doRemove',
        removeImportedList
    );
    dom.on('#lists', 'click', '[data-role="leaf"][data-imported] .undoRemove',
        unremoveImportedList
    );
}

dom.onFirstShown(start, qs$('section[data-pane="rulesets"]'));

