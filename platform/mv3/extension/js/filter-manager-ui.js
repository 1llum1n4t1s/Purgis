/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2025-present Raymond Hill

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

import { browser, i18n, sendMessage } from './ext.js';
import { dom, qs$, qsa$ } from './dom.js';
import { downloadText, openFilePicker, readFileAsText } from './shared/file-io.js';
import { keepFocus, mergeEdits } from './merge-edits.js';
import { nodeFromTemplate } from './dashboard.js';
import punycode from './punycode.js';

/******************************************************************************/

const dataContainer = qs$('section[data-pane="filters"] .hostnames');

/******************************************************************************/

function getSFP() {
    if ( getSFP.sfp === undefined ) {
        getSFP.sfp = import('./static-filtering-parser.js');
    }
    return getSFP.sfp;
}

/******************************************************************************/

function isValidHostname(hostname) {
    try {
        const url = new URL(`https://${hostname}/`);
        return url.hostname === hostname;
    } catch {
    }
    return false;
}

/******************************************************************************/

function toPrettySelector(selector) {
    if ( selector === '' ) { return ''; }
    if ( selector.startsWith('{') === false ) { return selector; }
    try {
        return JSON.parse(selector).raw;
    } catch {
    }
    return selector;
}

/******************************************************************************/

function hostnameFromNode(node) {
    const li = node.closest('li.hostname[data-ugly]');
    if ( li === null ) { return; }
    return li.dataset.ugly || undefined;
}

function selectorFromNode(node) {
    const li = node.closest('li.selector[data-ugly]');
    if ( li === null ) { return; }
    return li.dataset.ugly || undefined;
}

function selectorsFromNode(node, all = false) {
    const li = node.closest('li.hostname');
    if ( li === null ) { return []; }
    const qsel = all
        ? 'li.selector[data-ugly]'
        : 'li.selector[data-ugly]:not(.removed)';
    return Array.from(qsa$(li, qsel))
        .map(a => a.dataset.ugly)
        .filter(a => Boolean(a));
}

/******************************************************************************/

async function removeSelectorsFromHostname(node) {
    const hostnameNode = node.closest('li.hostname');
    if ( hostnameNode === null ) { return; }
    const hostname = hostnameFromNode(hostnameNode);
    if ( hostname === undefined ) { return; }
    const selectors = Array.from(
        qsa$(hostnameNode, 'li.selector.removed:not([data-ugly=""])')
    ).map(a => a.dataset.ugly);
    if ( selectors.length === 0 ) { return; }
    dom.cl.add(dom.body, 'committing');
    updateContentEditability(false);
    await sendMessage({ what: 'removeCustomFilters', hostname, selectors });
    await debounceRenderCustomFilters();
    updateContentEditability(true);
    dom.cl.remove(dom.body, 'committing');
}

async function unremoveSelectorsFromHostname(node) {
    const hostnameNode = node.closest('li.hostname');
    if ( hostnameNode === null ) { return; }
    const hostname = hostnameFromNode(hostnameNode);
    if ( hostname === undefined ) { return; }
    const selectors = selectorsFromNode(hostnameNode);
    if ( selectors.length === 0 ) { return; }
    dom.cl.add(dom.body, 'committing');
    updateContentEditability(false);
    await sendMessage({ what: 'addCustomFilters', hostname, selectors });
    await debounceRenderCustomFilters();
    updateContentEditability(true);
    dom.cl.remove(dom.body, 'committing');
}

/******************************************************************************/

function dataFromDOM() {
    const data = new Map();
    for ( const hostnameNode of qsa$('li.hostname') ) {
        const hostname = hostnameFromNode(hostnameNode);
        if ( hostname === undefined ) { continue; }
        const selectors = [];
        for ( const selectorNode of qsa$(hostnameNode, 'li.selector') ) {
            const selector = selectorFromNode(selectorNode);
            if ( selector === undefined ) { continue; }
            selectors.push(selector);
        }
        data.set(hostname, selectors);
    }
    return data;
}

/******************************************************************************/

async function renderCustomFilters() {
    const data = await sendMessage({ what: 'getAllCustomFilters' });
    if ( Boolean(data) === false ) { return; }
    const nodeFromHostname = hostname => {
        const hostnameNode = nodeFromTemplate('customFiltersHostname');
        hostnameNode.dataset.ugly = hostname;
        const pretty = punycode.toUnicode(hostname);
        hostnameNode.dataset.pretty = pretty;
        const label = qs$(hostnameNode, 'span.hostname');
        dom.text(label, pretty);
        if ( hostname === '' ) {
            const text = i18n.getMessage('customFiltersAddSite');
            label.dataset.placeholder = text;
            label.setAttribute('role', 'textbox');
            label.setAttribute('aria-label', text);
        }
        return hostnameNode;
    };
    const nodeFromSelector = selector => {
        const selectorNode = nodeFromTemplate('customFiltersSelector');
        selectorNode.dataset.ugly = selector;
        const pretty = toPrettySelector(selector);
        selectorNode.dataset.pretty = pretty;
        const label = qs$(selectorNode, 'span.selector');
        dom.text(label, pretty);
        if ( selector === '' ) {
            const text = i18n.getMessage('customFiltersAddSelector');
            label.dataset.placeholder = text;
            label.setAttribute('role', 'textbox');
            label.setAttribute('aria-label', text);
        }
        return selectorNode;
    };
    // Changed elsewhere: do not lose what is being typed, see endEdit()
    if ( focusedEditableContent !== null ) {
        mustRenderCustomFilters = true;
        return;
    }
    mustRenderCustomFilters = false;
    const storedData = new Map(data);
    const domData = dataFromDOM();
    const hostnames = Array.from(
        new Set([
            ...Array.from(storedData.keys()),
            ...Array.from(domData.keys()),
        ])
    ).sort();
    const fragment = document.createDocumentFragment();
    for ( const hostname of hostnames ) {
        const hostnameNode = nodeFromHostname(hostname);
        const storedSelectors = new Set(storedData.get(hostname));
        const domSelectors = new Set(domData.get(hostname));
        const selectors = Array.from(
            new Set([
                ...Array.from(storedSelectors),
                ...Array.from(domSelectors),
            ])
        ).sort((a, b) => a < b ? -1 : 1);
        const ulSelectors = qs$(hostnameNode, '.selectors');
        for ( const selector of selectors ) {
            const selectorNode = nodeFromSelector(selector);
            if ( storedSelectors.has(selector) === false ) {
                dom.cl.add(selectorNode, 'removed');
            }
            ulSelectors.append(selectorNode);
        }
        if ( qs$(hostnameNode, ':has(li.selector)') ) {
            if ( qs$(hostnameNode, 'li.selector:not(.removed)') === null ) {
                dom.cl.add(hostnameNode, 'removed');
            }
        }
        const selectorNode = nodeFromSelector('');
        ulSelectors.append(selectorNode);
        fragment.append(hostnameNode);
    }
    const hostnameNode = nodeFromHostname('');
    fragment.append(hostnameNode);
    dom.remove('section[data-pane="filters"] .hostnames > .hostname');
    dataContainer.prepend(fragment);
}

async function debounceRenderCustomFilters() {
    let { debouncer } = debounceRenderCustomFilters;
    if ( debouncer === undefined ) {
        debouncer = debounceRenderCustomFilters.debouncer = Promise.withResolvers();
    }
    if ( debouncer.timer !== undefined ) {
        self.clearTimeout(debouncer.timer);
    }
    debouncer.timer = self.setTimeout(( ) => {
        const { resolve } = debounceRenderCustomFilters.debouncer;
        debounceRenderCustomFilters.debouncer = undefined;
        renderCustomFilters().then(resolve);
    }, 151);
    return debouncer.promise;
}
debounceRenderCustomFilters.debouncer = undefined;

/******************************************************************************/

function updateContentEditability(readWrite) {
    dom.cl.toggle(dom.body, 'readonly', readWrite === false);
    if ( readWrite === false ) {
        dom.attr('section[data-pane="filters"] [contenteditable]', 'contenteditable', 'false');
        return;
    }
    dom.attr('section[data-pane="filters"] li[data-ugly]:not(.removed) > div [contenteditable]',
        'contenteditable',
        'plaintext-only'
    );
    // No point editing a removed item
    dom.attr('section[data-pane="filters"] li[data-ugly].removed > div [contenteditable]',
        'contenteditable',
        'false'
    );
}

/******************************************************************************/

async function validateSelector(target, selector) {
    const sfp = await getSFP();
    const parser = new sfp.AstFilterParser({
        nativeCssHas: true,
        trustedSource: true,
    });
    parser.parse(`##${selector}`);
    let pretty, ugly;
    if ( parser.hasError() === false ) {
        if ( parser.isCosmeticFilter() ) {
            pretty = parser.getTypeString(sfp.NODE_TYPE_EXT_PATTERN_COSMETIC);
            ugly = parser.result.compiled;
        }
    }
    if ( Boolean(pretty) === false ) { return {}; }
    return { pretty, ugly };
}

/******************************************************************************/

async function onHostnameChanged(target, before, after) {
    const hostnameNode = target.closest('li.hostname');
    if ( hostnameNode === null ) { return; }
    if ( before === '' ) {
        const succeeded = await importFromText(after);
        if ( succeeded ) {
            return debounceRenderCustomFilters();
        }
    }

    after = after.replace('\n', '');

    const uglyAfter = punycode.toASCII(after);
    if ( isValidHostname(uglyAfter) === false ) {
        target.textContent = before;
        showRowError(hostnameNode, 'customFiltersInvalidHostname');
        return;
    }

    dom.cl.add(dom.body, 'committing');
    let selectors = selectorsFromNode(target);
    // Remove old hostname from storage
    if ( hostnameNode.dataset.ugly ) {
        // They may have been changed elsewhere since the list was rendered
        const removed = selectorsFromNode(target, true)
            .filter(a => selectors.includes(a) === false);
        const stored = await sendMessage({ what: 'getAllCustomFilters' });
        if ( Array.isArray(stored) === false ) {
            target.textContent = before;
            showRowError(hostnameNode, 'settingApplyFailed');
            dom.cl.remove(dom.body, 'committing');
            return;
        }
        selectors = (new Map(stored).get(hostnameNode.dataset.ugly) ?? [])
            .filter(a => removed.includes(a) === false);
        await sendMessage({ what: 'removeAllCustomFilters',
            hostname: hostnameNode.dataset.ugly,
        });
    }
    // Add selectors under new hostname to storage
    hostnameNode.dataset.ugly = uglyAfter;
    hostnameNode.dataset.pretty = after;
    await sendMessage({ what: 'addCustomFilters',
        hostname: hostnameFromNode(target),
        selectors,
    });
    await debounceRenderCustomFilters();
    dom.cl.remove(dom.body, 'committing');
}

async function onSelectorChanged(target, before, after) {
    after = after.replace('\n', '');

    const selectorNode = target.closest('li.selector');
    if ( selectorNode === null ) { return; }

    // Validate selector
    const { pretty, ugly } = await validateSelector(target, after);
    if ( Boolean(pretty) === false ) {
        target.textContent = before;
        showRowError(selectorNode, 'customFiltersInvalidSelector');
        return;
    }

    dom.cl.add(dom.body, 'committing');
    const hostname = hostnameFromNode(target);
    // Remove old selector from storage
    await sendMessage({ what: 'removeCustomFilters',
        hostname,
        selectors: [ selectorNode.dataset.ugly ],
    });
    // Add new selector to storage
    selectorNode.dataset.ugly = ugly;
    selectorNode.dataset.pretty = pretty;
    await sendMessage({ what: 'addCustomFilters',
        hostname,
        selectors: [ ugly ],
    });
    await debounceRenderCustomFilters();
    dom.cl.remove(dom.body, 'committing');
}

async function onTextChanged(target) {
    const itemNode = target.closest('[data-pretty]');
    if ( itemNode === null ) { return; }
    dom.cl.remove(itemNode, 'error');
    const before = itemNode.dataset.pretty;
    const after = target.textContent.trim();
    if ( after !== target.textContent ) {
        target.textContent = after;
    }
    if ( before !== '' && after === before ) { return; }
    if ( after === '' ) {
        target.textContent = before;
        return;
    }

    updateContentEditability(false);

    if ( target.matches('.hostname') ) {
        await onHostnameChanged(target, before, after);
    } else if ( target.matches('.selector') ) {
        await onSelectorChanged(target, before, after);
    }

    updateContentEditability(true);
}

/******************************************************************************/

// A change which can't be taken is undone; say why, under the row, until the
// next edit of that row
function showRowError(itemNode, messageId) {
    clearRowError(itemNode);
    const error = document.createElement('div');
    error.className = 'rowError';
    error.setAttribute('role', 'alert');
    error.textContent = i18n.getMessage(messageId);
    itemNode.querySelector(':scope > div').after(error);
}

function clearRowError(itemNode) {
    itemNode.querySelector(':scope > .rowError')?.remove();
}

function startEdit(ev) {
    focusedEditableContent = ev.target;
    const itemNode = ev.target.closest('li[data-pretty]');
    if ( itemNode !== null ) { clearRowError(itemNode); }
}

async function endEdit(ev) {
    const { target } = ev;
    focusedEditableContent = null;
    if ( target.textContent !== target.dataset.pretty ) {
        await onTextChanged(target);
    }
    if ( mustRenderCustomFilters ) {
        debounceRenderCustomFilters();
    }
}

function commitEdit(ev) {
    const { target } = ev;
    if ( target === focusedEditableContent ) {
        if ( ev.inputType === 'insertLineBreak' ) {
            target.blur();
        } else {
            validateEdit(ev);
        }
        return;
    }
    onTextChanged(target);
}

function validateEdit(ev) {
    const { target } = ev;
    const itemNode = target.closest('[data-pretty]');
    if ( itemNode === null ) { return; }
    const after = target.textContent.trim().replace('\n', '');
    if ( after === '' ) { return; }
    const before = itemNode.dataset.ugly;
    if ( target.matches('.selector') ) {
        validateSelector(target, after).then(({ pretty }) => {
            if ( focusedEditableContent !== target ) { return; }
            dom.cl.toggle(itemNode, 'error', after !== '' && Boolean(pretty) === false);
        });
    } else if ( target.matches('.hostname') ) {
        dom.cl.toggle(itemNode, 'error',
            before !== '' && isValidHostname(punycode.toASCII(after)) === false
        );
    }
}

let focusedEditableContent = null;
let mustRenderCustomFilters = false;

/******************************************************************************/

function onCopyClicked(ev) {
    const { target } = ev;
    const selectorNode = target.closest('li.selector:not(.removed):not([data-ugly=""])');
    const hostnameNode = target.closest('li.hostname:not(.removed):not([data-ugly=""])');
    const hostname = hostnameFromNode(hostnameNode);
    if ( Boolean(hostname) === false ) { return; }
    const selectorNodes = [];
    let copyNode;
    if ( selectorNode ) {
        selectorNodes.push(selectorNode);
        copyNode = selectorNode;
    } else {
        selectorNodes.push(...qsa$(hostnameNode, 'li.selector:not(.removed):not([data-ugly=""])'));
        copyNode = hostnameNode;
    }
    const text = [];
    for ( const node of selectorNodes ) {
        const selector = node.dataset.pretty;
        if ( Boolean(selector) === false ) { continue; }
        text.push(`${hostname}##${selector}`);
    }
    if ( text.length === 0 ) { return; }
    text.push('\n');
    const item = new ClipboardItem({ 'text/plain': text.join('\n') });
    navigator.clipboard.write([ item ]);
    const copyNodes = qsa$(copyNode, '.copy');
    dom.cl.add(copyNodes, 'copied');
    self.setTimeout(( ) => { dom.cl.remove(copyNodes, 'copied'); }, 1000);
}

function onTrashClicked(ev) {
    const { target } = ev;
    const selectorNode = target.closest('li.selector');
    const hostnameNode = target.closest('li.hostname');
    if ( selectorNode ) {
        dom.cl.add(selectorNode, 'removed');
        if ( qs$(hostnameNode, 'li.selector:not([data-ugly=""]):not(.removed)') === null ) {
            dom.cl.add(hostnameNode, 'removed');
        }
    } else if ( qs$(hostnameNode, 'li.selector:not([data-ugly=""])') ) {
        dom.cl.add(qsa$(hostnameNode, 'li.selector:not([data-ugly=""])'), 'removed');
        dom.cl.add(hostnameNode, 'removed');
    } else {
        hostnameNode.remove();
    }
    removeSelectorsFromHostname(hostnameNode);
}

function onUndoClicked(ev) {
    const { target } = ev;
    const selectorNode = target.closest('li.selector');
    const hostnameNode = target.closest('li.hostname');
    if ( selectorNode ) {
        dom.cl.remove(selectorNode, 'removed');
        dom.cl.remove(hostnameNode, 'removed');
    } else {
        dom.cl.remove(qsa$(hostnameNode, 'li.selector.removed'), 'removed');
    }
    dom.cl.remove(hostnameNode, 'removed');
    unremoveSelectorsFromHostname(target);
}

/******************************************************************************/

async function importFromText(text) {
    const sfp = await getSFP();
    const parser = new sfp.AstFilterParser({
        nativeCssHas: true,
        trustedSource: true,
    });
    const lines = text.split(/\n/);
    const hostnameToSelectorsMap = new Map();

    for ( const line of lines ) {
        parser.parse(line);
        if ( parser.hasError() ) { continue; }
        if ( parser.hasOptions() === false ) { continue; }
        if ( parser.isException() ) { continue; }
        let selector;
        if ( parser.isCosmeticFilter() ) {
            selector = parser.result.compiled;
        }
        if ( Boolean(selector) === false ) { continue; }
        const hostnames = new Set();
        for ( const { hn, not, bad } of parser.getExtFilterDomainIterator() ) {
            if ( bad ) { continue; }
            if ( hn.includes('/') ) { continue; }
            if ( hn.includes('*') ) { continue; }
            if ( not ) { hostnames.length = 0; break; }
            hostnames.add(hn);
        }
        for ( const hn of hostnames ) {
            const selectors = hostnameToSelectorsMap.get(hn) || new Set();
            if ( selectors.size === 0 ) {
                hostnameToSelectorsMap.set(hn, selectors)
            }
            selectors.add(selector);
        }
    }

    // The number of filters taken (0 if none of the lines was usable)
    if ( hostnameToSelectorsMap.size === 0 ) { return 0; }

    updateContentEditability(false);

    let count = 0;
    const promises = [];
    for ( const [ hostname, selectors ] of hostnameToSelectorsMap ) {
        count += selectors.size;
        promises.push(
            sendMessage({ what: 'addCustomFilters',
                hostname,
                selectors: Array.from(selectors),
            })
        );
    }
    await Promise.all(promises);
    await debounceRenderCustomFilters();

    updateContentEditability(true);

    return count;
}

/******************************************************************************/

// Tell how an import went, under the import card (which may be closed by then)
function showImportResult(count) {
    const note = qs$('#customFiltersImportNote');
    const failed = count === 0;
    note.textContent = failed
        ? i18n.getMessage('customFiltersImportNone')
        : i18n.getMessage('customFiltersImportDone').replace('{{count}}', `${count}`);
    dom.cl.toggle(note, 'warn', failed);
    note.hidden = false;
}

async function importFromTextarea() {
    const textarea = qs$('section[data-pane="filters"] .importFromText textarea');
    const count = await importFromText(textarea.value);
    showImportResult(count);
    // Nothing usable: keep the text so that it can be fixed
    if ( count === 0 ) { return; }
    dom.prop('section[data-pane="filters"] details', 'open', false);
    textarea.value = '';
}

/******************************************************************************/

function importFromFile() {
    const input = qs$('section[data-pane="filters"] input[type="file"]');
    input.onchange = ev => {
        input.onchange = null;
        const file = ev.target.files[0];
        if ( file === undefined || file.name === '' ) { return; }
        readFileAsText(file).then(text => {
            if ( text === undefined ) {
                showImportResult(0);
                return;
            }
            return importFromText(text).then(showImportResult);
        });
    };
    openFilePicker(input);
    dom.prop('section[data-pane="filters"] details', 'open', false);
}

/******************************************************************************/

function exportToFile() {
    const lines = [];
    for ( const hostnameNode of qsa$('.hostnames li.hostname') ) {
        const hostname = punycode.toUnicode(hostnameFromNode(hostnameNode) || '');
        if ( hostname === '' ) { continue; }
        const selectors = selectorsFromNode(hostnameNode);
        for ( const selector of selectors ) {
            lines.push(`${hostname}##${toPrettySelector(selector)}`);
        }
        lines.push('');
    }
    const text = lines.join('\n').trim();
    if ( text.length === 0 ) { return; }
    downloadText(text + '\n', { filename: 'my-ubol-filters.txt' });
    dom.prop('section[data-pane="filters"] details', 'open', false);
}

/******************************************************************************/

async function startsSandboxEditor() {
    if ( startsSandboxEditor.editor ) { return; }

    const { FilterEditor } = await import('./filter-editor.js');

    const SandboxFilterEditor = class extends FilterEditor {
        // Saved here or elsewhere: what is being edited is kept
        onSaved(filters) {
            // The filters are put back when they can't be saved
            if ( this.saving ) { return; }
            const saved = this.normalizeContent(filters);
            const base = this.lastSavedText;
            if ( saved === base ) { return this.updateViewAsync(); }
            const edited = this.contentChanged();
            this.lastSavedText = saved;
            if ( edited ) {
                const text = this.view.state.doc.toString();
                this.view.dispatch({ changes: mergeEdits(base, text, saved) });
            } else {
                keepFocus(( ) => { this.setContent(saved); });
            }
            this.updateViewAsync();
        }
        async saveContent() {
            if ( this.contentChanged() === false ) { return; }
            const note = qs$('#sandboxNote');
            note.hidden = true;
            const text = this.getContent();
            this.saving = true;
            const response = await sendMessage({ what: 'setSandboxFilters', text })
                .finally(( ) => { this.saving = false; });
            // On failure, what is in the editor is still to be saved
            if ( response?.error ) {
                const saved = response.saved === true;
                note.textContent = i18n.getMessage(saved
                    ? 'filtersSavedNotApplied'
                    : 'settingApplyFailed'
                );
                note.hidden = false;
                if ( saved === false ) { return; }
            }
            // What was typed since then is still to be saved
            this.lastSavedText = this.normalizeContent(text);
            this.onSaved(await sendMessage({ what: 'getSandboxFilters' }));
        }
        revertContent() {
            if ( this.contentChanged() ) {
                qs$('#sandboxNote').hidden = true;
            }
            super.revertContent();
        }
        async loadContent() {
            const text = await sendMessage({ what: 'getSandboxFilters' });
            await super.loadContent(text);
        }
    }

    startsSandboxEditor.editor = new SandboxFilterEditor(qs$('#sandboxEditor .cm-container'));
    await startsSandboxEditor.editor.loadContent();
}

/******************************************************************************/

async function start() {
    renderCustomFilters();

    dom.on(dataContainer, 'focusin', 'section[data-pane="filters"] [contenteditable]', startEdit);
    dom.on(dataContainer, 'focusout', 'section[data-pane="filters"] [contenteditable]', endEdit);
    dom.on(dataContainer, 'input', 'section[data-pane="filters"] [contenteditable]', commitEdit);
    dom.on(dataContainer, 'click', 'section[data-pane="filters"] .copy', onCopyClicked);
    dom.on(dataContainer, 'click', 'section[data-pane="filters"] .remove', onTrashClicked);
    dom.on(dataContainer, 'click', 'section[data-pane="filters"] .undo', onUndoClicked);
    // The handlers are on the buttons themselves, not on the text inside, so
    // that the padding of a button and the keyboard work as well
    dom.on('section[data-pane="filters"] button:has([data-i18n="addButton"])', 'click', importFromTextarea);
    dom.on('section[data-pane="filters"] button:has([data-i18n="importAndAppendButton"])', 'click', importFromFile);
    dom.on('section[data-pane="filters"] button:has([data-i18n="exportButton"])', 'click', exportToFile);

    browser.storage.local.onChanged.addListener((changes, area) => {
        if ( dom.cl.has(dom.body, 'committing') ) { return; }
        if ( area !== undefined && area !== 'local' ) { return; }
        if ( Object.keys(changes).some(a => a.startsWith('site.')) ) {
            debounceRenderCustomFilters();
        }
        if ( changes.sandboxFilters ) {
            startsSandboxEditor.editor?.onSaved(changes.sandboxFilters.newValue);
        }
    });

    dom.onFirstShown(startsSandboxEditor, qs$('section[data-pane="filters"] aside#sandboxEditor'));
}

/******************************************************************************/

// Update pane on-demand
dom.onFirstShown(start, qs$('section[data-pane="filters"]'));
