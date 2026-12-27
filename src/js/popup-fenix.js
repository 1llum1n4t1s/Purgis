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

import { dom, qs$, qsa$ } from './dom.js';
import { initPopupTabs, showPopupTabs } from './shared/popup-tabs.js';
import { isConfusableHostname, renderHostname } from './shared/hostname.js';
import { i18n$ } from './i18n.js';
import { initPopupLists } from './shared/popup-lists.js';
import { initPopupSettings } from './shared/popup-settings.js';
import punycode from '../lib/punycode.js';
import { renderBlockTotal } from './shared/popup-total.js';
import { renderPowerState } from './shared/popup-power.js';
import { setTheme } from './theme.js';

/******************************************************************************/

let popupFontSize = 'unset';
vAPI.localStorage.getItemAsync('popupFontSize').then(value => {
    if ( typeof value !== 'string' || value === 'unset' ) { return; }
    document.body.style.setProperty('--font-size', value);
    popupFontSize = value;
});

// https://github.com/chrisaljoudi/uBlock/issues/996
//   Experimental: mitigate glitchy popup UI: immediately set the firewall
//   pane visibility to its last known state. By default the pane is hidden.
vAPI.localStorage.getItemAsync('popupPanelSections').then(bits => {
    if ( typeof bits !== 'number' ) { return; }
    setSections(bits);
});

/******************************************************************************/

const messaging = vAPI.messaging;
const scopeToSrcHostnameMap = {
    '/': '*',
    '.': ''
};
const hostnameToSortableTokenMap = new Map();
const statsStr = i18n$('popupBlockedStats');
const domainsHitStr = i18n$('popupHitDomainCount');

let popupData = {};
let dfPaneBuilt = false;
let dfHotspots = null;
const allHostnameRows = [];
let cachedPopupHash = '';
let forceReloadFlag = 0;

/******************************************************************************/

const cachePopupData = function(data) {
    popupData = {};
    scopeToSrcHostnameMap['.'] = '';
    hostnameToSortableTokenMap.clear();

    if ( typeof data !== 'object' ) {
        return popupData;
    }
    popupData = data;
    popupData.cnameMap = new Map(popupData.cnameMap);
    scopeToSrcHostnameMap['.'] = popupData.pageHostname || '';
    const hostnameDict = popupData.hostnameDict;
    if ( typeof hostnameDict !== 'object' ) {
        return popupData;
    }
    for ( const hostname in hostnameDict ) {
        if ( Object.hasOwn(hostnameDict, hostname) === false ) { continue; }
        let domain = hostnameDict[hostname].domain;
        let prefix = hostname.slice(0, 0 - domain.length - 1);
        // Prefix with space char for 1st-party hostnames: this ensure these
        // will come first in list.
        if ( domain === popupData.pageDomain ) {
            domain = '\u0020';
        }
        hostnameToSortableTokenMap.set(
            hostname,
            domain + ' ' + prefix.split('.').reverse().join('.')
        );
    }
    return popupData;
};

/******************************************************************************/

const hashFromPopupData = function(reset = false) {
    // It makes no sense to offer to refresh the behind-the-scene scope
    if ( popupData.pageHostname === 'behind-the-scene' ) {
        dom.cl.remove(dom.body, 'needReload');
        return;
    }

    const hasher = [];
    const rules = popupData.firewallRules;
    for ( const key in rules ) {
        const rule = rules[key];
        if ( rule === undefined ) { continue; }
        hasher.push(rule);
    }
    hasher.sort();
    hasher.push(
        dom.cl.has('body', 'off'),
        dom.cl.has('#no-large-media', 'on'),
        dom.cl.has('#no-cosmetic-filtering', 'on'),
        dom.cl.has('#no-remote-fonts', 'on'),
        dom.cl.has('#no-scripting', 'on')
    );

    const hash = hasher.join('');
    if ( reset ) {
        cachedPopupHash = hash;
        forceReloadFlag = 0;
    }
    dom.cl.toggle(dom.body, 'needReload',
        hash !== cachedPopupHash || popupData.hasUnprocessedRequest === true
    );
};

/******************************************************************************/

// greater-than-zero test

const gtz = n => typeof n === 'number' && n > 0;

/******************************************************************************/

const formatNumber = function(count) {
    if ( typeof count !== 'number' ) { return ''; }
    if ( count < 1e6 ) { return count.toLocaleString(); }

    if (
        intlNumberFormat === undefined &&
        Intl.NumberFormat instanceof Function
    ) {
        const intl = new Intl.NumberFormat(undefined, {
            notation: 'compact',
            maximumSignificantDigits: 4
        });
        if (
            intl.resolvedOptions instanceof Function &&
            Object.hasOwn(intl.resolvedOptions(), 'notation')
        ) {
            intlNumberFormat = intl;
        }
    }

    if ( intlNumberFormat ) {
        return intlNumberFormat.format(count);
    }

    // https://github.com/uBlockOrigin/uBlock-issues/issues/1027#issuecomment-629696676
    //   For platforms which do not support proper number formatting, use
    //   a poor's man compact form, which unfortunately is not i18n-friendly.
    count /= 1000000;
    if ( count >= 100 ) {
        count = Math.floor(count * 10) / 10;
    } else if ( count > 10 ) {
        count = Math.floor(count * 100) / 100;
    } else {
        count = Math.floor(count * 1000) / 1000;
    }
    return (count).toLocaleString(undefined) + '\u2009M';
};

let intlNumberFormat;

/******************************************************************************/

const updateFirewallCellCount = function(cells, allowed, blocked) {
    for ( const cell of cells ) {
        if ( gtz(allowed) ) {
            dom.attr(cell, 'data-acount',
                Math.min(Math.ceil(Math.log(allowed + 1) / Math.LN10), 3)
            );
        } else {
            dom.attr(cell, 'data-acount', '0');
        }
        if ( gtz(blocked) ) {
            dom.attr(cell, 'data-bcount',
                Math.min(Math.ceil(Math.log(blocked + 1) / Math.LN10), 3)
            );
        } else {
            dom.attr(cell, 'data-bcount', '0');
        }
    }
};

/******************************************************************************/

const updateFirewallCellRule = function(cells, scope, des, type, rule) {
    const ruleParts = rule !== undefined ? rule.split(' ') : undefined;

    for ( const cell of cells ) {
        if ( ruleParts === undefined ) {
            dom.attr(cell, 'class', null);
            continue;
        }

        const action = updateFirewallCellRule.actionNames[ruleParts[3]];
        dom.attr(cell, 'class', `${action}Rule`);

        // Use dark shade visual cue if the rule is specific to the cell.
        if (
            (ruleParts[1] !== '*' || ruleParts[2] === type) &&
            (ruleParts[1] === des) &&
            (ruleParts[0] === scopeToSrcHostnameMap[scope])
            
        ) {
            dom.cl.add(cell, 'ownRule');
        }
    }
};

updateFirewallCellRule.actionNames = { '1': 'block', '2': 'allow', '3': 'noop' };

/******************************************************************************/

const updateAllFirewallCells = function(doRules = true, doCounts = true) {
    const { pageDomain } = popupData;
    const rowContainer = qs$('#firewall');
    const rows = qsa$(rowContainer, '#firewall > [data-des][data-type]');

    let a1pScript = 0, b1pScript = 0;
    let a3pScript = 0, b3pScript = 0;
    let a3pFrame = 0, b3pFrame = 0;

    for ( const row of rows ) {
        const des = dom.attr(row, 'data-des');
        const type = dom.attr(row, 'data-type');
        if ( doRules ) {
            updateFirewallCellRule(
                qsa$(row, ':scope > span[data-src="/"]'),
                '/',
                des,
                type,
                popupData.firewallRules[`/ ${des} ${type}`]
            );
        }
        const cells = qsa$(row, ':scope > span[data-src="."]');
        if ( doRules ) {
            updateFirewallCellRule(
                cells,
                '.',
                des,
                type,
                popupData.firewallRules[`. ${des} ${type}`]
            );
        }
        if ( des === '*' || type !== '*' ) { continue; }
        if ( doCounts === false ) { continue; }
        const hnDetails = popupData.hostnameDict[des];
        if ( hnDetails === undefined ) {
            updateFirewallCellCount(cells);
            continue;
        }
        const { allowed, blocked } = hnDetails.counts;
        updateFirewallCellCount([ cells[0] ], allowed.any, blocked.any);
        const { totals } = hnDetails;
        if ( totals !== undefined ) {
            updateFirewallCellCount([ cells[1] ], totals.allowed.any, totals.blocked.any);
        }
        if ( hnDetails.domain === pageDomain ) {
            a1pScript += allowed.script; b1pScript += blocked.script;
        } else {
            a3pScript += allowed.script; b3pScript += blocked.script;
            a3pFrame += allowed.frame; b3pFrame += blocked.frame;
        }
    }

    if ( doCounts ) {
        const fromType = type =>
            qsa$(`#firewall > [data-des="*"][data-type="${type}"] > [data-src="."]`);
        updateFirewallCellCount(fromType('1p-script'), a1pScript, b1pScript);
        updateFirewallCellCount(fromType('3p-script'), a3pScript, b3pScript);
        dom.cl.toggle(rowContainer, 'has3pScript', a3pScript !== 0 || b3pScript !== 0);
        updateFirewallCellCount(fromType('3p-frame'), a3pFrame, b3pFrame);
        dom.cl.toggle(rowContainer, 'has3pFrame', a3pFrame !== 0 || b3pFrame !== 0);
    }

    dom.cl.toggle(dom.body, 'needSave', popupData.matrixIsDirty === true);
    syncFirewallAccess();
};

/******************************************************************************/

// Keyboard and screen reader access to the dynamic filtering pane.
//
// The cells of the pane form a grid with a single tab stop (roving tabindex):
// the arrow keys, Home and End move between the cells which are shown. Enter
// or Space on a rule cell cycles through the rules of the cell: none, block,
// noop and, in god mode, allow. As with a click, Ctrl or Meta makes the
// change permanent. On a row label, Enter or Space opens or closes the row.

const firewallRuleNames = [
    [ 'blockRule', 'loggerStaticFilteringSentencePartBlock' ],
    [ 'allowRule', 'loggerStaticFilteringSentencePartAllow' ],
    [ 'noopRule', 'popupRuleNoop' ],
];

const isFirewallCellShown = cell =>
    cell.offsetParent !== null && cell.parentElement.offsetHeight > 5;

const firewallRowCells = row =>
    Array.from(qsa$(row, ':scope > span[role="button"]'))
        .filter(isFirewallCellShown);

const syncFirewallAccess = function() {
    const firewall = qs$('#firewall');
    const advanced = popupData.advancedUserEnabled === true;
    const isExpanded = dom.cl.has(firewall, 'expanded');
    for ( const row of qsa$(firewall, ':scope > div[data-des]') ) {
        const label = row.firstElementChild;
        const des = dom.attr(row, 'data-des');
        const isRoot = des === '*' && dom.attr(row, 'data-type') === '*';
        const isOpenable = isRoot || (
            dom.attr(row, 'data-type') === '*' &&
            dom.cl.has(row, 'isDomain') &&
            dom.cl.has(row, 'hasSubdomains')
        );
        if ( isOpenable ) {
            dom.attr(label, 'role', 'button');
            dom.attr(label, 'aria-expanded', String(
                isRoot
                    ? isExpanded
                    : isExpanded !== dom.cl.has(row, 'expandException')
            ));
        } else {
            dom.attr(label, 'role', null);
            dom.attr(label, 'aria-expanded', null);
            dom.attr(label, 'tabindex', null);
        }
        const rowName = (label.firstElementChild || label).textContent.trim();
        for ( const cell of qsa$(row, ':scope > span[data-src]') ) {
            if ( advanced === false ) {
                // The cells only show counts: nothing to operate
                dom.attr(cell, 'role', null);
                dom.attr(cell, 'aria-label', null);
                dom.attr(cell, 'tabindex', null);
                continue;
            }
            dom.attr(cell, 'role', 'button');
            let ruleName = 'popupRuleNone';
            for ( const [ cls, name ] of firewallRuleNames ) {
                if ( dom.cl.has(cell, cls) ) { ruleName = name; }
            }
            dom.attr(cell, 'aria-label', [
                rowName,
                i18n$(dom.attr(cell, 'data-src') === '/'
                    ? 'popupScopeGlobal'
                    : 'popupScopeLocal'
                ),
                i18n$(ruleName),
            ].join(', '));
        }
    }
    // A single tab stop: keep the current one if it is still shown
    const shown = Array.from(
        qsa$(firewall, ':scope > div[data-des] > span[role="button"]')
    ).filter(isFirewallCellShown);
    const stop = shown.find(cell => dom.attr(cell, 'tabindex') === '0') ||
        shown[0];
    for ( const cell of qsa$(firewall, ':scope > div[data-des] > span[role="button"]') ) {
        dom.attr(cell, 'tabindex', cell === stop ? '0' : '-1');
    }
};

// Rows are reused when the pane is built again, so the element which had the
// focus may now stand for another host. Remember the cell by what it stands
// for (host, type, scope), and find the same one again afterward.
const firewallCellKey = function() {
    const active = document.activeElement;
    const hasFocus = active instanceof Element &&
        active.matches('#firewall > div[data-des] > span[role="button"]');
    const cell = hasFocus
        ? active
        : qs$('#firewall > div[data-des] > span[role="button"][tabindex="0"]');
    if ( cell === null ) { return null; }
    const row = cell.parentElement;
    return {
        des: dom.attr(row, 'data-des'),
        type: dom.attr(row, 'data-type'),
        src: dom.attr(cell, 'data-src'),
        hasFocus,
    };
};

const restoreFirewallCell = function(key) {
    if ( key === null ) { return; }
    for ( const row of qsa$('#firewall > div[data-des]') ) {
        if ( dom.attr(row, 'data-des') !== key.des ) { continue; }
        if ( dom.attr(row, 'data-type') !== key.type ) { continue; }
        for ( const cell of firewallRowCells(row) ) {
            if ( dom.attr(cell, 'data-src') !== key.src ) { continue; }
            setFirewallTabStop(cell, key.hasFocus);
            return;
        }
    }
    // Not there any more: the first cell shown gets the tab stop and the focus
    const first = Array.from(
        qsa$('#firewall > div[data-des] > span[role="button"]')
    ).find(isFirewallCellShown);
    if ( first !== undefined ) { setFirewallTabStop(first, key.hasFocus); }
};

const setFirewallTabStop = function(cell, focus) {
    // Only the cells of the grid: the filter button and its choices are not
    for ( const other of qsa$('#firewall > div[data-des] > span[role="button"][tabindex="0"]') ) {
        dom.attr(other, 'tabindex', '-1');
    }
    dom.attr(cell, 'tabindex', '0');
    if ( focus ) { cell.focus(); }
};

const focusFirewallCell = cell => { setFirewallTabStop(cell, true); };

const adjacentFirewallCell = function(cell, step) {
    const row = cell.parentElement;
    const rows = Array.from(qsa$('#firewall > div[data-des]'))
        .filter(r => firewallRowCells(r).length !== 0);
    const dest = rows[rows.indexOf(row) + step];
    if ( dest === undefined ) { return null; }
    const cells = firewallRowCells(dest);
    const scope = dom.attr(cell, 'data-src');
    return cells.find(c => dom.attr(c, 'data-src') === scope) ||
        (scope === null ? cells[0] : cells[cells.length - 1]);
};

const activateFirewallCell = function(cell, ev) {
    const row = cell.parentElement;
    if ( row.matches('div[data-des]') === false ) {
        // The filter button opens the filter: go to its first choice
        if ( cell.parentElement.localName === 'section' ) {
            qs$('#firewall .filterExpressions span[data-expr]').focus();
        } else {
            cell.click();
        }
        return;
    }
    if ( cell.hasAttribute('data-src') === false ) {
        cell.click();
        return;
    }
    const own = dom.cl.has(cell, 'ownRule');
    let action = 1;
    if ( own && dom.cl.has(cell, 'blockRule') ) {
        action = 3;
    } else if ( own && dom.cl.has(cell, 'noopRule') ) {
        action = dom.cl.has(dom.body, 'godMode') ? 2 : 0;
    } else if ( own && dom.cl.has(cell, 'allowRule') ) {
        action = 0;
    }
    setFirewallRule(
        dom.attr(cell, 'data-src') === '/' ? '*' : popupData.pageHostname,
        dom.attr(row, 'data-des'),
        dom.attr(row, 'data-type'),
        action,
        ev.ctrlKey || ev.metaKey
    );
};

dom.on('#firewall', 'keydown', 'span[role="button"]', ev => {
    if ( ev.isComposing || ev.altKey ) { return; }
    const cell = ev.target;
    if ( ev.key === 'Enter' || ev.key === ' ' ) {
        ev.preventDefault();
        activateFirewallCell(cell, ev);
        return;
    }
    // The choices of the filter are one tab stop: arrow keys move among them
    if ( dom.attr(cell, 'data-expr') !== null ) {
        const chips = Array.from(qsa$('#firewall .filterExpressions span[data-expr]'));
        const i = chips.indexOf(cell);
        let chip;
        switch ( ev.key ) {
        case 'ArrowLeft':
        case 'ArrowUp':
            chip = chips[(i - 1 + chips.length) % chips.length];
            break;
        case 'ArrowRight':
        case 'ArrowDown':
            chip = chips[(i + 1) % chips.length];
            break;
        case 'Home':
            chip = chips[0];
            break;
        case 'End':
            chip = chips[chips.length - 1];
            break;
        default:
            return;
        }
        ev.preventDefault();
        for ( const other of chips ) {
            dom.attr(other, 'tabindex', other === chip ? '0' : '-1');
        }
        chip.focus();
        return;
    }
    const row = cell.parentElement;
    if ( row.matches('div[data-des]') === false ) { return; }
    const cells = firewallRowCells(row);
    const i = cells.indexOf(cell);
    let dest = null;
    switch ( ev.key ) {
    case 'ArrowLeft':
        dest = cells[i - 1];
        break;
    case 'ArrowRight':
        dest = cells[i + 1];
        break;
    case 'Home':
        dest = cells[0];
        break;
    case 'End':
        dest = cells[cells.length - 1];
        break;
    case 'ArrowUp':
        dest = adjacentFirewallCell(cell, -1);
        break;
    case 'ArrowDown':
        dest = adjacentFirewallCell(cell, 1);
        break;
    default:
        return;
    }
    ev.preventDefault();
    if ( dest ) { focusFirewallCell(dest); }
});

// The filter of rows: a button which opens the choices, which are toggles
{
    const funnel = qs$('#firewall > section > .fa-icon');
    dom.attr(funnel, 'role', 'button');
    dom.attr(funnel, 'tabindex', '0');
    dom.attr(funnel, 'aria-haspopup', 'true');
    dom.attr(funnel, 'aria-label', i18n$('logRequestsHeaderFilter'));
    // The choices are one tab stop (roving), whatever the number of choices
    let first = true;
    for ( const chip of qsa$('#firewall .filterExpressions span[data-expr]') ) {
        dom.attr(chip, 'role', 'button');
        dom.attr(chip, 'tabindex', first ? '0' : '-1');
        dom.attr(chip, 'aria-pressed', 'false');
        first = false;
    }
}

/******************************************************************************/

// Compute statistics useful only to firewall entries -- we need to call
// this only when overview pane needs to be rendered.

const expandHostnameStats = ( ) => {
    let dnDetails;
    for ( const des of allHostnameRows ) {
        const hnDetails = popupData.hostnameDict[des];
        const { domain, counts } = hnDetails;
        const isDomain = des === domain;
        const { allowed: hnAllowed, blocked: hnBlocked } = counts;
        if ( isDomain ) {
            dnDetails = hnDetails;
            dnDetails.totals = structuredClone(dnDetails.counts);
        } else {
            const { allowed: dnAllowed, blocked: dnBlocked } = dnDetails.totals;
            dnAllowed.any += hnAllowed.any;
            dnBlocked.any += hnBlocked.any;
        }
        hnDetails.hasScript = hnAllowed.script !== 0 || hnBlocked.script !== 0;
        dnDetails.hasScript = dnDetails.hasScript || hnDetails.hasScript;
        hnDetails.hasFrame = hnAllowed.frame !== 0 || hnBlocked.frame !== 0;
        dnDetails.hasFrame = dnDetails.hasFrame || hnDetails.hasFrame;
    }
};

/******************************************************************************/

const buildAllFirewallRows = function() {
    const focusedCell = firewallCellKey();

    // Do this before removing the rows
    if ( dfHotspots === null ) {
        dfHotspots = qs$('#actionSelector');
        dom.on(dfHotspots, 'click', setFirewallRuleHandler);
    }
    dfHotspots.remove();

    // This must be called before we create the rows.
    expandHostnameStats();

    // Update incrementally: reuse existing rows if possible.
    const rowContainer = qs$('#firewall');
    const toAppend = document.createDocumentFragment();
    const rowTemplate = qs$('#templates > div[data-des=""][data-type="*"]');
    const { cnameMap, hostnameDict, pageDomain, pageHostname } = popupData;

    let row = qs$(rowContainer, 'div[data-des="*"][data-type="3p-frame"] + div');

    for ( const des of allHostnameRows ) {
        if ( row === null ) {
            row = dom.clone(rowTemplate);
            toAppend.appendChild(row);
        }
        dom.attr(row, 'data-des', des);

        const hnDetails = hostnameDict[des] || {};
        const isDomain = des === hnDetails.domain;
        const prettyDomainName = des.includes('xn--')
            ? punycode.toUnicode(des)
            : des;
        const isPunycoded = prettyDomainName !== des;

        if ( isDomain && row.childElementCount < 4 ) {
            row.append(dom.clone(row.children[2]));
        } else if ( isDomain === false && row.childElementCount === 4 ) {
            row.children[3].remove();
        }

        const span = qs$(row, 'span:first-of-type');
        dom.text(qs$(span, ':scope > span > span'), prettyDomainName);

        const classList = row.classList;

        let desExtra = '';
        if ( classList.toggle('isCname', cnameMap.has(des)) ) {
            desExtra = punycode.toUnicode(cnameMap.get(des));
        } else if (
            isDomain && isPunycoded &&
            isConfusableHostname(prettyDomainName)
        ) {
            desExtra = des;
        }
        dom.text(qs$(span, 'sub'), desExtra);

        classList.toggle('isRootContext', des === pageHostname);
        classList.toggle('is3p', hnDetails.domain !== pageDomain);
        classList.toggle('isDomain', isDomain);
        classList.toggle('hasSubdomains', isDomain && hnDetails.hasSubdomains);
        classList.toggle('isSubdomain', !isDomain);
        const { counts } = hnDetails;
        classList.toggle('allowed', gtz(counts.allowed.any));
        classList.toggle('blocked', gtz(counts.blocked.any));
        const { totals } = hnDetails;
        classList.toggle('totalAllowed', gtz(totals && totals.allowed.any));
        classList.toggle('totalBlocked', gtz(totals && totals.blocked.any));
        classList.toggle('hasScript', hnDetails.hasScript === true);
        classList.toggle('hasFrame', hnDetails.hasFrame === true);
        classList.toggle('expandException', expandExceptions.has(hnDetails.domain));

        row = row.nextElementSibling;
    }

    // Remove unused trailing rows
    if ( row !== null ) {
        while ( row.nextElementSibling !== null ) {
            row.nextElementSibling.remove();
        }
        row.remove();
    }

    // Add new rows all at once
    if ( toAppend.childElementCount !== 0 ) {
        rowContainer.append(toAppend);
    }

    if ( dfPaneBuilt !== true && popupData.advancedUserEnabled ) {
        dom.on('#firewall', 'click', 'span[data-src]', unsetFirewallRuleHandler);
        dom.on('#firewall', 'mouseenter', 'span[data-src]', mouseenterCellHandler);
        dom.on('#firewall', 'mouseleave', 'span[data-src]', mouseleaveCellHandler);
        dfPaneBuilt = true;
    }

    updateAllFirewallCells();
    restoreFirewallCell(focusedCell);
};

/******************************************************************************/

const hostnameCompare = function(a, b) {
    let ha = a;
    if ( !reIP.test(ha) ) {
        ha = hostnameToSortableTokenMap.get(ha) || ' ';
    }
    let hb = b;
    if ( !reIP.test(hb) ) {
        hb = hostnameToSortableTokenMap.get(hb) || ' ';
    }
    const ca = ha.charCodeAt(0);
    const cb = hb.charCodeAt(0);
    return ca !== cb ? ca - cb : ha.localeCompare(hb);
};

const reIP = /(\d|\])$/;

/******************************************************************************/

function filterFirewallRows() {
    const firewallElem = qs$('#firewall');
    const elems = qsa$('#firewall .filterExpressions span[data-expr]');
    let not = false;
    for ( const elem of elems ) {
        const on = dom.cl.has(elem, 'on');
        dom.attr(elem, 'aria-pressed', String(on));
        switch ( elem.dataset.expr ) {
        case 'not':
            not = on;
            break;
        case 'blocked':
            dom.cl.toggle(firewallElem, 'showBlocked', !not && on);
            dom.cl.toggle(firewallElem, 'hideBlocked', not && on);
            break;
        case 'allowed':
            dom.cl.toggle(firewallElem, 'showAllowed', !not && on);
            dom.cl.toggle(firewallElem, 'hideAllowed', not && on);
            break;
        case 'script':
            dom.cl.toggle(firewallElem, 'show3pScript', !not && on);
            dom.cl.toggle(firewallElem, 'hide3pScript', not && on);
            break;
        case 'frame':
            dom.cl.toggle(firewallElem, 'show3pFrame', !not && on);
            dom.cl.toggle(firewallElem, 'hide3pFrame', not && on);
            break;
        default:
            break;
        }
    }
    syncFirewallAccess();
}

dom.on('#firewall .filterExpressions', 'click', 'span[data-expr]', ev => {
    const target = ev.target;
    dom.cl.toggle(target, 'on');
    switch ( target.dataset.expr ) {
    case 'blocked':
        if ( dom.cl.has(target, 'on') === false ) { break; }
        dom.cl.remove('#firewall .filterExpressions span[data-expr="allowed"]', 'on');
        break;
    case 'allowed':
        if ( dom.cl.has(target, 'on') === false ) { break; }
        dom.cl.remove('#firewall .filterExpressions span[data-expr="blocked"]', 'on');
        break;
    }
    filterFirewallRows();
    const elems = qsa$('#firewall .filterExpressions span[data-expr]');
    const filters = Array.from(elems) .map(el => dom.cl.has(el, 'on') ? '1' : '0');
    filters.unshift('00');
    vAPI.localStorage.setItem('firewallFilters', filters.join(' '));
});

{
    vAPI.localStorage.getItemAsync('firewallFilters').then(v => {
        if ( v === null ) { return; }
        const filters = v.split(' ');
        if ( filters.shift() !== '00' ) { return; }
        if ( filters.every(v => v === '0') ) { return; }
        const elems = qsa$('#firewall .filterExpressions span[data-expr]');
        for ( let i = 0; i < elems.length; i++ ) {
            if ( filters[i] === '0' ) { continue; }
            dom.cl.add(elems[i], 'on');
        }
        filterFirewallRows();
    });
}

/******************************************************************************/

const renderPrivacyExposure = function() {
    const allDomains = {};
    let allDomainCount = 0;
    let touchedDomainCount = 0;

    allHostnameRows.length = 0;

    // Sort hostnames. First-party hostnames must always appear at the top
    // of the list.
    const { hostnameDict } = popupData;
    const desHostnameDone = new Set();
    const keys = Object.keys(hostnameDict).sort(hostnameCompare);
    for ( const des of keys ) {
        // Specific-type rules -- these are built-in
        if ( des === '*' || desHostnameDone.has(des) ) { continue; }
        const hnDetails = hostnameDict[des];
        const { domain, counts } = hnDetails;
        if ( Object.hasOwn(allDomains, domain) === false ) {
            allDomains[domain] = false;
            allDomainCount += 1;
        }
        if ( gtz(counts.allowed.any) ) {
            if ( allDomains[domain] === false ) {
                allDomains[domain] = true;
                touchedDomainCount += 1;
            }
        }
        const dnDetails = hostnameDict[domain];
        if ( dnDetails !== undefined ) {
            if ( des !== domain ) {
                dnDetails.hasSubdomains = true;
            } else if ( dnDetails.hasSubdomains === undefined ) {
                dnDetails.hasSubdomains = false;
            }
        }
        allHostnameRows.push(des);
        desHostnameDone.add(des);
    }

    const summary = domainsHitStr
        .replace('{{count}}', touchedDomainCount.toLocaleString())
        .replace('{{total}}', allDomainCount.toLocaleString());
    dom.text('[data-i18n^="popupDomainsConnected"] + span', summary);
};

/******************************************************************************/

// The `on` class drives the styling; mirror it to aria-checked for the
// switch role.
const syncHnSwitchState = function(elem) {
    dom.attr(elem, 'aria-checked', dom.cl.has(elem, 'on') ? 'true' : 'false');
};

// Every switch reads as "on = the feature named on the switch is working".
// For four of them the stored `no-*` switch means the same thing (popups,
// large media, remote fonts and JavaScript are blocked while it is set). For
// `no-cosmetic-filtering` it is the opposite (element hiding is *off* while it
// is set), so that one is shown inverted. The `on` class therefore follows
// what the user sees, and the inversion is undone when the switch is toggled
// (see toggleHostnameSwitch) and when the tooltip is chosen (renderTooltips).
// Stored values and what is sent to the background do not change.
const hnSwitches = new Map([
    [ 'no-popups', { prop: 'noPopups', caption: 'popupNoPopups_v2' } ],
    [ 'no-large-media', { prop: 'noLargeMedia', caption: 'popupNoLargeMedia_v2' } ],
    [ 'no-cosmetic-filtering', { prop: 'noCosmeticFiltering', caption: 'popupNoCosmeticFiltering_v2', inverted: true } ],
    [ 'no-remote-fonts', { prop: 'noRemoteFonts', caption: 'popupNoRemoteFonts_v2' } ],
    [ 'no-scripting', { prop: 'noScripting', caption: 'popupNoScripting_v2' } ],
]);

const switchCountText = count =>
    count ? Math.min(count, 99).toLocaleString() : '';

const updateHnSwitches = function() {
    for ( const [ id, details ] of hnSwitches ) {
        const isSet = popupData[details.prop] === true;
        dom.cl.toggle(`#${id}`, 'on', details.inverted === true ? isSet === false : isSet);
    }
    for ( const elem of qsa$('.hnSwitch') ) {
        syncHnSwitchState(elem);
    }
};

/******************************************************************************/

// Picking, zapping and reporting work on the page only while protection is
// on: with it off, only the logger is left among the tools.
const renderPickTools = function(isOn) {
    const canPick = popupData.canElementPicker === true && isOn;
    dom.cl.toggle('#gotoZap', 'canPick', canPick);
    dom.cl.toggle('#gotoPick', 'canPick', canPick && !!popupData.userFiltersAreEnabled);
    dom.cl.toggle('#gotoReport', 'canPick', canPick);
};

// Assume everything has to be done incrementally.

// What was blocked so far. Administrators can disable the statistics.
const renderTotal = function() {
    const isDisabled = popupData.requestStatsDisabled ||
        (popupData.popupPanelDisabledSections & sectionStatsBit) !== 0;
    const blocked = isDisabled ? 0 : popupData.globalBlockedRequestCount;
    const total = popupData.globalAllowedRequestCount + blocked;
    renderBlockTotal(blocked, total === 0 || popupData.tooltipsDisabled ? '' : statsStr
        .replace('{{count}}', formatNumber(blocked))
        .replace('{{percent}}', formatNumber(Math.floor(blocked * 100 / total)))
    );
};

/******************************************************************************/

const renderPopup = function() {
    if ( popupData.tabTitle ) {
        document.title = popupData.appName + ' - ' + popupData.tabTitle;
    }

    showPopupTabs(popupData.noDashboard !== true);

    const { isTrustedSite } = popupData;

    dom.cl.toggle(dom.body, 'advancedUser', popupData.advancedUserEnabled === true);
    dom.cl.toggle(dom.body, 'needSave', popupData.matrixIsDirty === true);

    // Pages Purgis does not work on (a new tab, the browser's own pages) have
    // an internal or extension address: the power button and everything about
    // the site is left out instead of claiming that protection is off. Local
    // files are pages Purgis works on.
    const isWebPage = typeof popupData.rawURL === 'string' &&
        /^(?:https?|wss?|ftps?|file):/.test(popupData.rawURL);
    dom.cl.toggle(dom.body, 'nodata', isWebPage === false);
    renderPowerState(isTrustedSite !== true, isWebPage);

    // The hostname information below the power switch
    renderHostname(qs$('#hostname'), {
        hostname: popupData.pageHostname,
        domain: popupData.pageDomain,
        toUnicode: punycode.toUnicode,
    });
    // An empty pill would collapse: say what the page is, as Purgis Lite does
    // (the internal pseudo hostname, e.g. `newtab.chrome-scheme`, is not shown)
    {
        const hostnameElem = qs$('#hostname');
        const first = hostnameElem.firstElementChild;
        const last = hostnameElem.lastElementChild;
        if ( isWebPage === false ) {
            dom.text(first, i18n$('popupNoWebsite'));
            if ( last && last !== first ) { dom.text(last, ''); }
        } else if ( first && first.textContent === '' && (!last || last.textContent === '') ) {
            // No registrable domain: a local file shows its scheme, a host
            // such as `localhost` shows its whole name
            dom.text(first, /^file:/.test(popupData.rawURL)
                ? 'file://'
                : punycode.toUnicode(popupData.pageHostname || '')
            );
        }
    }

    renderPickTools(isTrustedSite !== true);

    let blocked, total;
    if ( popupData.pageCounts !== undefined ) {
        const counts = popupData.pageCounts;
        blocked = counts.blocked.any;
        total = blocked + counts.allowed.any;
    } else {
        blocked = 0;
        total = 0;
    }
    let text;
    if ( total === 0 ) {
        text = formatNumber(0);
    } else {
        text = statsStr.replace('{{count}}', formatNumber(blocked))
                       .replace('{{percent}}', formatNumber(Math.floor(blocked * 100 / total)));
    }
    // The same line as in Purgis Lite, shown whether or not the statistics
    // section is open. It is left out while protection is off.
    dom.text('#blockedCount .p-power-count-value', text);
    dom.attr('#blockedCount', 'hidden',
        isWebPage && isTrustedSite !== true ? null : ''
    );

    renderTotal();

    // This will collate all domains, touched or not
    renderPrivacyExposure();

    // Extra tools
    updateHnSwitches();

    // Report the counts as text at the end of each switch
    total = popupData.popupBlockedCount;
    dom.text('#no-popups .p-switch-count', switchCountText(total));

    total = popupData.largeMediaCount;
    dom.text('#no-large-media .p-switch-count', switchCountText(total));

    total = popupData.remoteFontCount;
    dom.text('#no-remote-fonts .p-switch-count', switchCountText(total));

    // Unprocessed request(s) warning
    dom.cl.toggle(dom.root, 'warn', popupData.hasUnprocessedRequest === true);

    dom.cl.toggle(dom.html, 'colorBlind', popupData.colorBlindFriendly === true);

    setGlobalExpand(popupData.firewallPaneMinimized === false, true);

    // Build dynamic filtering pane only if in use
    if ( (computedSections() & sectionFirewallBit) !== 0 ) {
        buildAllFirewallRows();
    }

    renderTooltips();

    // The tooltip of the power button says what a click does: there is none
    // to do on a page Purgis does not work on, and the status line says why
    if ( isWebPage === false ) {
        dom.attr('#switch', 'title', null);
    }
};

/******************************************************************************/

dom.on('.dismiss', 'click', ( ) => {
    // Clear the state at once: the notice to reload follows the same state
    popupData.hasUnprocessedRequest = false;
    dom.cl.remove(dom.root, 'warn');
    hashFromPopupData();
    messaging.send('popupPanel', {
        what: 'dismissUnprocessedRequest',
        tabId: popupData.tabId,
    });
});

/******************************************************************************/

// https://github.com/gorhill/uBlock/issues/2889
//   Use tooltip for ARIA purpose.

const renderTooltips = function(selector) {
    for ( const [ key, details ] of tooltipTargetSelectors ) {
        if ( selector !== undefined && key !== selector ) { continue; }
        const elem = qs$(key);
        if ( elem.hasAttribute('title') === false ) { continue; }
        // The tooltip says what a click does. For an inverted switch, the
        // "on" class means the opposite of the stored switch.
        const isOn = qs$(details.state) !== null;
        const text = i18n$(
            details.i18n +
            (isOn === (details.inverted === true) ? '1' : '2')
        );
        // A switch is named by its caption, and the power button by its fixed
        // label: assistive technology reads the state from aria-checked and
        // aria-pressed, so the tooltip, which says what a click does, must not
        // replace the name.
        if (
            dom.cl.has(elem, 'hnSwitch') === false &&
            elem.id !== 'switch'
        ) {
            dom.attr(elem, 'aria-label', text);
        }
        dom.attr(elem, 'title', text);
    }
};

const tooltipTargetSelectors = new Map([
    [
        '#switch',
        {
            state: 'body.off',
            i18n: 'popupPowerSwitchInfo',
        }
    ],
    [
        '#no-popups',
        {
            state: '#no-popups.on',
            i18n: 'popupTipNoPopups'
        }
    ],
    [
        '#no-large-media',
        {
            state: '#no-large-media.on',
            i18n: 'popupTipNoLargeMedia'
        }
    ],
    [
        '#no-cosmetic-filtering',
        {
            state: '#no-cosmetic-filtering.on',
            i18n: 'popupTipNoCosmeticFiltering',
            inverted: true,
        }
    ],
    [
        '#no-remote-fonts',
        {
            state: '#no-remote-fonts.on',
            i18n: 'popupTipNoRemoteFonts'
        }
    ],
    [
        '#no-scripting',
        {
            state: '#no-scripting.on',
            i18n: 'popupTipNoScripting'
        }
    ],
]);

/******************************************************************************/

// All rendering code which need to be executed only once.

let renderOnce = function() {
    renderOnce = function(){};

    if ( popupData.fontSize !== popupFontSize ) {
        popupFontSize = popupData.fontSize;
        if ( popupFontSize !== 'unset' ) {
            dom.body.style.setProperty('--font-size', popupFontSize);
            vAPI.localStorage.setItem('popupFontSize', popupFontSize);
        } else {
            dom.body.style.removeProperty('--font-size');
            vAPI.localStorage.removeItem('popupFontSize');
        }
    }

    dom.text('#version', popupData.appVersion);

    for ( const [ id, details ] of hnSwitches ) {
        dom.attr(`#${id}`, 'aria-label', i18n$(details.caption));
    }

    setSections(computedSections());

    if ( popupData.uiPopupConfig !== undefined ) {
        dom.attr(dom.body, 'data-ui', popupData.uiPopupConfig);
    }

    dom.cl.toggle(dom.body, 'no-tooltips', popupData.tooltipsDisabled === true);
    if ( popupData.tooltipsDisabled === true ) {
        dom.attr('[title]', 'title', null);
    }

    // https://github.com/uBlockOrigin/uBlock-issues/issues/22
    if ( popupData.advancedUserEnabled !== true ) {
        dom.attr('#firewall [title][data-src]', 'title', null);
    }

    // This must be done when the firewall is populated
    if ( popupData.popupPanelHeightMode === 1 ) {
        dom.cl.add(dom.body, 'vMin');
    }

    // Prevent non-advanced user opting into advanced user mode from harming
    // themselves by disabling by default features generally suitable to
    // filter list maintainers and actual advanced users.
    if ( popupData.godMode ) {
        dom.cl.add(dom.body, 'godMode');
    }
};

/******************************************************************************/

const renderPopupLazy = (( ) => {
    let mustRenderCosmeticFilteringBadge = true;

    // https://github.com/uBlockOrigin/uBlock-issues/issues/756
    //   Launch potentially expensive hidden elements-counting scriptlet on
    //   demand only.
    {
        const sw = qs$('#no-cosmetic-filtering');
        const badge = qs$(sw, ':scope .p-switch-count');
        dom.text(badge, '\u22EF');

        const render = ( ) => {
            if ( mustRenderCosmeticFilteringBadge === false ) { return; }
            mustRenderCosmeticFilteringBadge = false;
            if ( dom.cl.has(sw, 'hnSwitchBusy') ) { return; }
            dom.cl.add(sw, 'hnSwitchBusy');
            messaging.send('popupPanel', {
                what: 'getHiddenElementCount',
                tabId: popupData.tabId,
            }).then(count => {
                let text;
                if ( (count || 0) === 0 ) {
                    text = '';
                } else if ( count === -1 ) {
                    text = '?';
                } else {
                    text = Math.min(count, 99).toLocaleString();
                }
                dom.text(badge, text);
                dom.cl.remove(sw, 'hnSwitchBusy');
            });
        };

        // The count is also read for keyboard users, who never hover
        dom.on(sw, 'mouseenter', render, { passive: true });
        dom.on(sw, 'focus', render, { passive: true });
    }

    return async function() {
        const count = await messaging.send('popupPanel', {
            what: 'getScriptCount',
            tabId: popupData.tabId,
        });
        dom.text('#no-scripting .p-switch-count', switchCountText(count || 0));
        mustRenderCosmeticFilteringBadge = true;
    };
})();

/******************************************************************************/

const toggleTrustSwitch = function(ev) {
    if ( !popupData || !popupData.pageURL ) { return; }
    // Flip the state: a page which was off is now on
    const isOn = dom.cl.has(dom.body, 'off');
    renderPowerState(isOn);
    dom.attr('#blockedCount', 'hidden', isOn ? null : '');
    renderPickTools(isOn);
    messaging.send('popupPanel', {
        what: 'toggleTrustedStatus',
        url: popupData.pageURL,
        scope: ev.ctrlKey || ev.metaKey ? 'page' : '',
        state: isOn === false,
        tabId: popupData.tabId,
    });
    renderTooltips('#switch');
    hashFromPopupData();
};

/******************************************************************************/

const gotoZap = function() {
    messaging.send('popupPanel', {
        what: 'launchElementPicker',
        tabId: popupData.tabId,
        zap: true,
    });

    vAPI.closePopup();
};

/******************************************************************************/

const gotoPick = function() {
    messaging.send('popupPanel', {
        what: 'launchElementPicker',
        tabId: popupData.tabId,
    });

    vAPI.closePopup();
};

/******************************************************************************/

const gotoReport = function() {
    const popupPanel = {
        blocked: popupData.pageCounts.blocked.any,
    };
    const reportedStates = [
        { name: 'enabled', prop: 'isTrustedSite', expected: false },
        { name: 'no-cosmetic-filtering', prop: 'noCosmeticFiltering', expected: false },
        { name: 'no-large-media', prop: 'noLargeMedia', expected: false },
        { name: 'no-popups', prop: 'noPopups', expected: false },
        { name: 'no-remote-fonts', prop: 'noRemoteFonts', expected: false },
        { name: 'no-scripting', prop: 'noScripting', expected: false },
        { name: 'can-element-picker', prop: 'canElementPicker', expected: true },
    ];
    for ( const { name, prop, expected } of reportedStates ) {
        if ( popupData[prop] === expected ) { continue; }
        popupPanel[name] = !expected;
    }
    if ( hostnameToSortableTokenMap.size !== 0 ) {
        const network = {};
        const hostnames =
            Array.from(hostnameToSortableTokenMap.keys()).sort(hostnameCompare);
        for ( const hostname of hostnames ) {
            const entry = popupData.hostnameDict[hostname];
            const count = entry.counts.blocked.any;
            if ( count === 0 ) { continue; }
            const domain = entry.domain;
            if ( network[domain] === undefined ) {
                network[domain] = 0;
            }
            network[domain] += count;
        }
        if ( Object.keys(network).length !== 0 ) {
            popupPanel.network = network;
        }
    }
    messaging.send('popupPanel', {
        what: 'launchReporter',
        tabId: popupData.tabId,
        pageURL: popupData.rawURL,
        popupPanel,
    });

    vAPI.closePopup();
};

/******************************************************************************/

const gotoURL = function(ev) {
    if ( this.hasAttribute('href') === false ) { return; }

    ev.preventDefault();

    let url = dom.attr(ev.target, 'href');
    if (
        url === 'logger-ui.html#_' &&
        typeof popupData.tabId === 'number'
    ) {
        url += '+' + popupData.tabId;
    }

    messaging.send('popupPanel', {
        what: 'gotoURL',
        details: {
            url: url,
            select: true,
            index: -1,
            shiftKey: ev.shiftKey
        },
    });

    vAPI.closePopup();
};

/******************************************************************************/

// The popup panel is made of sections. Visibility of sections can
// be toggled on/off.

const maxNumberOfSections = 6;
const sectionFirewallBit = 0b10000;

const computedSections = ( ) =>
    popupData.popupPanelSections &
   ~popupData.popupPanelDisabledSections |
    popupData.popupPanelLockedSections;

const sectionBitsFromAttribute = function() {
    const attr = document.body.dataset.more;
    if ( attr === '' ) { return 0; }
    let bits = 0;
    for ( const c of attr ) {
        bits |= 1 << (c.charCodeAt(0) - 97);
    }
    return bits;
};

const sectionBitsToAttribute = function(bits) {
    const attr = [];
    for ( let i = 0; i < maxNumberOfSections; i++ ) {
        const bit = 1 << i;
        if ( (bits & bit) === 0 ) { continue; }
        attr.push(String.fromCharCode(97 + i));
    }
    return attr.join('');
};

// Sections which have no element in the panel are always on: toggling them
// would make the toggle buttons appear to do nothing.
const unusedSectionBits = (( ) => {
    let bits = 0;
    for ( let i = 0; i < maxNumberOfSections; i++ ) {
        const c = String.fromCharCode(97 + i);
        if ( qs$(`[data-more="${c}"]`) !== null ) { continue; }
        bits |= 1 << i;
    }
    return bits;
})();

// Each of the two buttons below the panel opens or closes one section: the
// statistics (`d`) and the dynamic filtering pane (`e`). A button is hidden
// when the section is disabled or locked by the administrator.
const sectionStatsBit = 0b01000;

const setSections = function(bits) {
    const disabled = popupData.popupPanelDisabledSections || 0;
    const locked = popupData.popupPanelLockedSections || 0;
    const shown = bits | unusedSectionBits;
    document.body.dataset.more = sectionBitsToAttribute(shown);
    for ( const [ selector, bit ] of [
        [ '#statsToggle', sectionStatsBit ],
        [ '#firewallToggle', sectionFirewallBit ],
    ] ) {
        const canToggle = (disabled & bit) === 0 && (locked & bit) === 0;
        dom.attr(selector, 'hidden', canToggle ? null : '');
        dom.attr(selector, 'aria-expanded', (shown & bit) !== 0 ? 'true' : 'false');
    }
    // Which cells of the dynamic filtering pane are shown has changed
    if ( popupData.hostnameDict !== undefined ) {
        syncFirewallAccess();
    }
};

const toggleSection = function(bit) {
    const offbits = ~(popupData.popupPanelDisabledSections || 0);
    const onbits = (popupData.popupPanelLockedSections || 0) | unusedSectionBits;
    const currentBits = sectionBitsFromAttribute();
    const newBits = (currentBits ^ bit) & offbits | onbits;
    if ( newBits === currentBits ) { return; }

    setSections(newBits);

    popupData.popupPanelSections = newBits;
    messaging.send('popupPanel', {
        what: 'userSettings',
        name: 'popupPanelSections',
        value: newBits,
    });

    // https://github.com/chrisaljoudi/uBlock/issues/996
    //   Remember the last state of the firewall pane. This allows to
    //   configure the popup size early next time it is opened, which means a
    //   less glitchy popup at open time.
    vAPI.localStorage.setItem('popupPanelSections', newBits);

    // Dynamic filtering pane may not have been built yet
    if ( (newBits & sectionFirewallBit) !== 0 && dfPaneBuilt === false ) {
        buildAllFirewallRows();
    }
};

dom.on('#statsToggle', 'click', ( ) => { toggleSection(sectionStatsBit); });
dom.on('#firewallToggle', 'click', ( ) => { toggleSection(sectionFirewallBit); });

/******************************************************************************/

const mouseenterCellHandler = function(ev) {
    const target = ev.target;
    if ( dom.cl.has(target, 'ownRule') ) { return; }
    target.appendChild(dfHotspots);
};

const mouseleaveCellHandler = function() {
    dfHotspots.remove();
};

/******************************************************************************/

const setFirewallRule = async function(src, des, type, action, persist) {
    // This can happen on pages where uBlock does not work
    if (
        typeof popupData.pageHostname !== 'string' ||
        popupData.pageHostname === ''
    ) {
        return;
    }

    const response = await messaging.send('popupPanel', {
        what: 'toggleFirewallRule',
        tabId: popupData.tabId,
        pageHostname: popupData.pageHostname,
        srcHostname: src,
        desHostname: des,
        requestType: type,
        action: action,
        persist: persist,
    });

    // Remove action widget if an own rule has been set, this allows to click
    // again immediately to remove the rule.
    if ( action !== 0 ) {
        dfHotspots.remove();
    }

    cachePopupData(response);
    updateAllFirewallCells(true, false);
    hashFromPopupData();
};

/******************************************************************************/

const unsetFirewallRuleHandler = function(ev) {
    const cell = ev.target;
    const row = cell.closest('[data-des]');
    setFirewallRule(
        dom.attr(cell, 'data-src') === '/' ? '*' : popupData.pageHostname,
        dom.attr(row, 'data-des'),
        dom.attr(row, 'data-type'),
        0,
        ev.ctrlKey || ev.metaKey
    );
    cell.appendChild(dfHotspots);
};

/******************************************************************************/

const setFirewallRuleHandler = function(ev) {
    const hotspot = ev.target;
    const cell = hotspot.closest('[data-src]');
    if ( cell === null ) { return; }
    const row = cell.closest('[data-des]');
    let action = 0;
    if ( hotspot.id === 'dynaAllow' ) {
        action = 2;
    } else if ( hotspot.id === 'dynaNoop' ) {
        action = 3;
    } else {
        action = 1;
    }
    setFirewallRule(
        dom.attr(cell, 'data-src') === '/' ? '*' : popupData.pageHostname,
        dom.attr(row, 'data-des'),
        dom.attr(row, 'data-type'),
        action,
        ev.ctrlKey || ev.metaKey
    );
    dfHotspots.remove();
};

/******************************************************************************/

const reloadTab = function(bypassCache = false) {
    // Preemptively clear the unprocessed-requests status since we know for sure
    // the page is being reloaded in this code path.
    // Clear the state at once, so that neither the warning nor the notice to
    // reload shows for a moment after the button was pressed.
    if ( popupData.hasUnprocessedRequest === true )  {
        popupData.hasUnprocessedRequest = false;
        dom.cl.remove(dom.root, 'warn');
        messaging.send('popupPanel', {
            what: 'dismissUnprocessedRequest',
            tabId: popupData.tabId,
        });
    }

    messaging.send('popupPanel', {
        what: 'reloadTab',
        tabId: popupData.tabId,
        url: popupData.rawURL,
        select: vAPI.webextFlavor.soup.has('mobile'),
        bypassCache: bypassCache || forceReloadFlag !== 0,
    });

    // Polling will take care of refreshing the popup content
    // https://github.com/chrisaljoudi/uBlock/issues/748
    //   User forces a reload, assume the popup has to be updated regardless
    //   if there were changes or not.
    popupData.contentLastModified = -1;

    // Reset popup state hash to current state.
    hashFromPopupData(true);
};

// Both the reload notice and the unprocessed-request warning have a button
dom.on('[data-reload]', 'click', ev => {
    reloadTab(ev.ctrlKey || ev.metaKey || ev.shiftKey);
});

// https://github.com/uBlockOrigin/uBlock-issues/issues/672
dom.on(document, 'keydown', ev => {
    if ( ev.isComposing ) { return; }
    let bypassCache = false;
    switch ( ev.key ) {
    case 'F5':
        bypassCache = ev.ctrlKey || ev.metaKey || ev.shiftKey;
        break;
    case 'r':
        if ( (ev.ctrlKey || ev.metaKey) !== true ) { return; }
        break;
    case 'R':
        if ( (ev.ctrlKey || ev.metaKey) !== true ) { return; }
        bypassCache = true;
        break;
    default:
        return;
    }
    reloadTab(bypassCache);
    ev.preventDefault();
    ev.stopPropagation();
}, { capture: true });

/******************************************************************************/

const expandExceptions = new Set();

vAPI.localStorage.getItemAsync('popupExpandExceptions').then(exceptions => {
    try {
        if ( Array.isArray(exceptions) === false ) { return; }
        for ( const exception of exceptions ) {
            expandExceptions.add(exception);
        }
    }
    catch {
    }
});

const saveExpandExceptions = function() {
    vAPI.localStorage.setItem(
        'popupExpandExceptions',
        Array.from(expandExceptions)
    );
};

const setGlobalExpand = function(state, internal = false) {
    dom.cl.remove('.expandException', 'expandException');
    if ( state ) {
        dom.cl.add('#firewall', 'expanded');
    } else {
        dom.cl.remove('#firewall', 'expanded');
    }
    syncFirewallAccess();
    if ( internal ) { return; }
    popupData.firewallPaneMinimized = !state;
    expandExceptions.clear();
    saveExpandExceptions();
    messaging.send('popupPanel', {
        what: 'userSettings',
        name: 'firewallPaneMinimized',
        value: popupData.firewallPaneMinimized,
    });
};

const setSpecificExpand = function(domain, state, internal = false) {
    const elems = qsa$(`[data-des="${domain}"],[data-des$=".${domain}"]`);
    if ( state ) {
        dom.cl.add(elems, 'expandException');
    } else {
        dom.cl.remove(elems, 'expandException');
    }
    syncFirewallAccess();
    if ( internal ) { return; }
    if ( state ) {
        expandExceptions.add(domain);
    } else {
        expandExceptions.delete(domain);
    }
    saveExpandExceptions();
};

dom.on('[data-i18n="popupAnyRulePrompt"]', 'click', ev => {
    // Special display mode: in its own tab/window, with no vertical restraint.
    // Useful to take snapshots of the whole list of domains -- example:
    //   https://github.com/gorhill/uBlock/issues/736#issuecomment-178879944
    if ( ev.shiftKey && ev.ctrlKey ) {
        messaging.send('popupPanel', {
            what: 'gotoURL',
            details: {
                url: `popup-fenix.html?tabId=${popupData.tabId}&intab=1`,
                select: true,
                index: -1,
            },
        });
        vAPI.closePopup();
        return;
    }

    setGlobalExpand(dom.cl.has('#firewall', 'expanded') === false);
});

dom.on('#firewall', 'click', '.isDomain[data-type="*"] > span:first-of-type', ev => {
    const div = ev.target.closest('[data-des]');
    if ( div === null ) { return; }
    setSpecificExpand(
        dom.attr(div, 'data-des'),
        dom.cl.has(div, 'expandException') === false
    );
});

/******************************************************************************/

const saveFirewallRules = function() {
    messaging.send('popupPanel', {
        what: 'saveFirewallRules',
        srcHostname: popupData.pageHostname,
        desHostnames: popupData.hostnameDict,
    });
    dom.cl.remove(dom.body, 'needSave');
};

/******************************************************************************/

const revertFirewallRules = async function() {
    dom.cl.remove(dom.body, 'needSave');
    const response = await messaging.send('popupPanel', {
        what: 'revertFirewallRules',
        srcHostname: popupData.pageHostname,
        desHostnames: popupData.hostnameDict,
        tabId: popupData.tabId,
    });
    cachePopupData(response);
    updateAllFirewallCells(true, false);
    updateHnSwitches();
    hashFromPopupData();
};

/******************************************************************************/

const toggleHostnameSwitch = async function(ev) {
    const target = ev.currentTarget;
    const switchName = dom.attr(target, 'id');
    if ( !switchName ) { return; }
    // For touch displays, process click only if the switch is not "busy".
    if (
        vAPI.webextFlavor.soup.has('mobile') &&
        dom.cl.has(target, 'hnSwitchBusy')
    ) {
        return;
    }
    dom.cl.toggle(target, 'on');
    syncHnSwitchState(target);
    renderTooltips(`#${switchName}`);

    const response = await messaging.send('popupPanel', {
        what: 'toggleHostnameSwitch',
        name: switchName,
        hostname: popupData.pageHostname,
        // Undo the inversion done for display (see `hnSwitches`)
        state: hnSwitches.get(switchName)?.inverted === true
            ? dom.cl.has(target, 'on') === false
            : dom.cl.has(target, 'on'),
        tabId: popupData.tabId,
        // A change to a per-site switch is kept: what the switch shows is
        // what is stored, with no hidden "session only" state.
        persist: true,
    });

    if ( switchName === 'no-scripting' ) {
        forceReloadFlag ^= 1;
    }

    cachePopupData(response);
    hashFromPopupData();

    dom.cl.toggle(dom.body, 'needSave', popupData.matrixIsDirty === true);
};

/*******************************************************************************

    Double tap ctrl key: toggle god mode

*/

// https://github.com/uBlockOrigin/uBlock-issues/issues/2145
//   Ignore events from auto-repeating keys

{
    let eventCount = 0;
    let eventTime = 0;

    dom.on(document, 'keydown', ev => {
        if ( ev.key !== 'Control' ) {
            eventCount = 0;
            return;
        }
        if ( ev.repeat ) { return; }
        const now = Date.now();
        if ( (now - eventTime) >= 500 ) {
            eventCount = 0;
        }
        eventCount += 1;
        eventTime = now;
        if ( eventCount < 2 ) { return; }
        eventCount = 0;
        dom.cl.toggle(dom.body, 'godMode');
    });
}


/******************************************************************************/

// Poll for changes.
//
// I couldn't find a better way to be notified of changes which can affect
// popup content, as the messaging API doesn't support firing events accurately
// from the main extension process to a specific auxiliary extension process:
//
// - broadcasting() is not an option given there could be a lot of tabs opened,
//   and maybe even many frames within these tabs, i.e. unacceptable overhead
//   regardless of whether the popup is opened or not.
//
// - Modifying the messaging API is not an option, as this would require
//   revisiting all platform-specific code to support targeted broadcasting,
//   which who knows could be not so trivial for some platforms.
//
// A well done polling is a better anyways IMO, I prefer that data is pulled
// on demand rather than forcing the main process to assume a client may need
// it and thus having to push it all the time unconditionally.

const pollForContentChange = (( ) => {
    const pollCallback = async function() {
        const response = await messaging.send('popupPanel', {
            what: 'hasPopupContentChanged',
            tabId: popupData.tabId,
            contentLastModified: popupData.contentLastModified,
        });
        if ( response ) {
            await getPopupData(popupData.tabId);
            return;
        }
        poll();
    };

    const pollTimer = vAPI.defer.create(pollCallback);

    const poll = function() {
        pollTimer.on(1500);
    };

    return poll;
})();

/******************************************************************************/

const getPopupData = async function(tabId, first = false) {
    const response = await messaging.send('popupPanel', {
        what: 'getPopupData',
        tabId,
    });

    cachePopupData(response);
    renderOnce();
    renderPopup();
    renderPopupLazy(); // low priority rendering
    hashFromPopupData(first);
    pollForContentChange();
};

/******************************************************************************/

// Popup DOM is assumed to be loaded at this point -- because this script
// is loaded after everything else.

{
    // Extract the tab id of the page for this popup. If there's no tab id
    // specified in the query string, it will default to current tab.
    const selfURL = new URL(self.location.href);
    const tabId = parseInt(selfURL.searchParams.get('tabId'), 10) || null;

    const nextFrames = async n => {
        for ( let i = 0; i < n; i++ ) {
            await new Promise(resolve => {
                self.requestAnimationFrame(( ) => { resolve(); });
            });
        }
    };

    const setOrientation = async ( ) => {
        if ( dom.cl.has(dom.root, 'mobile') ) {
            dom.cl.remove(dom.root, 'desktop');
            dom.cl.add(dom.root, 'portrait');
            return;
        }
        if ( selfURL.searchParams.get('portrait') !== null ) {
            dom.cl.remove(dom.root, 'desktop');
            dom.cl.add(dom.root, 'portrait');
            return;
        }
        if ( popupData.popupPanelOrientation === 'landscape' ) { return; }
        if ( popupData.popupPanelOrientation === 'portrait' ) {
            dom.cl.remove(dom.root, 'desktop');
            dom.cl.add(dom.root, 'portrait');
            return;
        }
        if ( dom.cl.has(dom.root, 'desktop') === false ) { return; }
        await nextFrames(8);
        const main = qs$('#main');
        const firewall = qs$('#firewall');
        const minWidth = (main.offsetWidth + firewall.offsetWidth) / 1.1;
        if ( window.innerWidth < minWidth ) {
            dom.cl.add(dom.root, 'portrait');
        }
    };

    // The purpose of the following code is to reset to a vertical layout
    // should the viewport not be enough wide to accommodate the horizontal
    // layout.
    // To avoid querying a spurious viewport width -- it happens sometimes,
    // somehow -- we delay layout-changing operations to the next paint
    // frames.
    // Force a layout recalculation by querying the body width. To be
    // honest, I have no clue if this makes a difference in the end.
    //   https://gist.github.com/paulirish/5d52fb081b3570c81e3a
    // Use a tolerance proportional to the sum of the width of the panes
    // when testing against viewport width.
    const checkViewport = async function() {
        await setOrientation();
        if ( dom.cl.has(dom.root, 'portrait') ) {
            const panes = qs$('#panes');
            const sticky = qs$('#sticky');
            const stickyParent = sticky.parentElement;
            if ( stickyParent !== panes ) {
                panes.prepend(sticky);
            }
        }
        if ( selfURL.searchParams.get('intab') !== null ) {
            dom.cl.add(dom.root, 'intab');
        }
        await nextFrames(1);
        dom.cl.remove(dom.body, 'loading');
    };

    getPopupData(tabId, true).then(( ) => {
        if ( document.readyState !== 'complete' ) {
            dom.on(self, 'load', ( ) => { checkViewport(); }, { once: true });
        } else {
            checkViewport();
        }
    });
}

/******************************************************************************/

const canReload = ( ) => dom.cl.has(dom.body, 'nodata') === false;

const showLists = initPopupLists({
    load: ( ) => messaging.send('popupPanel', { what: 'getPopupLists' }),
    toggle: (key, state) => messaging.send('popupPanel', {
        what: 'setFilterListState',
        key,
        state,
    }),
    canReload,
    reload: ( ) => { reloadTab(); },
});

/******************************************************************************/

const browserSettingNames = new Set([
    'prefetchingDisabled',
    'hyperlinkAuditingDisabled',
    'webrtcIPAddressHidden',
]);

async function loadSettings() {
    const [ settings, local ] = await Promise.all([
        messaging.send('dashboard', { what: 'userSettings' }),
        messaging.send('dashboard', { what: 'getLocalData' }),
    ]);
    const itemOf = (key, labelKey, details = {}) => ({
        key,
        label: i18n$(labelKey),
        value: settings[key] === true,
        disabled: settings[key] === undefined ||
            browserSettingNames.has(key) && local.privacySettingsSupported === false ||
            key === 'cloudStorageEnabled' && local.cloudStorageSupported === false,
        ...details,
        note: details.note && i18n$(details.note),
    });
    const privacy = [
        itemOf('prefetchingDisabled', 'settingsPrefetchingDisabledPrompt', {
            note: 'settingsPrefetchingDisabledNote',
        }),
        itemOf('hyperlinkAuditingDisabled', 'settingsHyperlinkAuditingDisabledPrompt', {
            note: 'settingsHyperlinkAuditingDisabledNote',
        }),
        itemOf('notificationPromptDisabled', 'settingsNotificationPromptDisabledPrompt', {
            note: 'settingsNotificationPromptDisabledNote',
            reload: true,
        }),
        itemOf('noCSPReports', 'settingsNoCSPReportsPrompt', {
            note: 'settingsNoCSPReportsNote',
        }),
        itemOf('cnameUncloakEnabled', 'settingsUncloakCnamePrompt', {
            note: 'settingsUncloakCnameNote',
            reload: true,
        }),
    ];
    if ( settings.canLeakLocalIPAddresses === true ) {
        privacy.splice(3, 0, itemOf('webrtcIPAddressHidden', 'settingsWebRTCIPAddressHiddenPrompt', {
            note: 'settingsWebRTCIPAddressHiddenNote',
        }));
    }
    return [
        { title: i18n$('settingsBehavior'), items: [
            itemOf('collapseBlocked', 'settingsCollapseBlockedPrompt', {
                note: 'settingsCollapseBlockedNote',
                reload: true,
            }),
            itemOf('showIconBadge', 'settingsIconBadgePrompt'),
            itemOf('contextMenuEnabled', 'settingsContextMenuPrompt', {
                note: 'settingsContextMenuNote',
            }),
            itemOf('cloudStorageEnabled', 'settingsCloudStorageEnabledPrompt', {
                note: 'settingsCloudStorageNote',
            }),
        ] },
        { title: i18n$('3pGroupPrivacy'), items: privacy },
        { title: i18n$('settingsAppearance'), items: [
            {
                key: 'uiTheme',
                label: i18n$('settingsThemeLabel'),
                value: settings.uiTheme,
                choices: [
                    { value: 'auto', label: i18n$('settingsThemeAuto') },
                    { value: 'light', label: i18n$('settingsThemeLight') },
                    { value: 'dark', label: i18n$('settingsThemeDark') },
                ],
            },
            itemOf('colorBlindFriendly', 'settingsColorBlindPrompt'),
            itemOf('tooltipsDisabled', 'settingsTooltipsPrompt'),
        ] },
        { title: i18n$('settingsAdvanced'), items: [
            itemOf('advancedUserEnabled', 'settingsAdvancedUserPrompt', {
                note: 'settingsAdvancedUserNote',
            }),
        ] },
    ];
}

const showSettings = initPopupSettings({
    load: loadSettings,
    set: async (name, value) => {
        await messaging.send('dashboard', { what: 'userSettings', name, value });
        if ( name === 'uiTheme' ) { setTheme(value); }
        // The first tab depends on some of the settings
        await getPopupData(popupData.tabId);
    },
    canReload,
    reload: ( ) => { reloadTab(); },
    openMore: ( ) => { qs$('.p-header > a[href="dashboard.html"]').click(); },
});

initPopupTabs({
    filterLists: showLists,
    popupSettings: showSettings,
});

/******************************************************************************/

dom.on('#switch', 'click', toggleTrustSwitch);
dom.on('#gotoZap', 'click', gotoZap);
dom.on('#gotoPick', 'click', gotoPick);
dom.on('#gotoReport', 'click', gotoReport);
dom.on('.hnSwitch', 'click', ev => { toggleHostnameSwitch(ev); });
dom.on('#saveRules', 'click', saveFirewallRules);
dom.on('#revertRules', 'click', ( ) => { revertFirewallRules(); });
dom.on('a[href]', 'click', gotoURL);

/******************************************************************************/
