/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2014-2018 Raymond Hill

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

/* global CodeMirror, uBlockDashboard */

import { dom, qs$ } from './dom.js';
import { downloadText, openFilePicker, readFileAsText } from './shared/file-io.js';
import { TrustedSiteParser } from './trusted-sites.js';
import { i18n$ } from './i18n.js';
import { onBroadcast } from './broadcast.js';
import { renderEntryRows } from './shared/entry-list.js';

/******************************************************************************/

const reComment = /^\s*#\s*/;

function directiveFromLine(line) {
    const match = reComment.exec(line);
    return match === null
        ? line.trim()
        : line.slice(match.index + match[0].length).trim();
}

/******************************************************************************/

const reRegex = /^\/.+\/$/;

// What the editor and the list make of one line: 'comment', 'error',
// 'keyword' (a built-in entry) or null (a plain entry).
function lineState(rawLine) {
    const line = rawLine.trim();
    if ( reComment.test(line) ) { return 'comment'; }
    if ( line.indexOf('/') === -1 ) {
        if ( TrustedSiteParser.isBadHostname(line) ) { return 'error'; }
        if ( whitelistDefaultSet.has(line.trim()) ) { return 'keyword'; }
        return null;
    }
    if ( reRegex.test(line) ) {
        try { new RegExp(line.slice(1, -1)); }
        catch { return 'error'; }
        return null;
    }
    if ( TrustedSiteParser.parseDirective(line) === undefined ) { return 'error'; }
    if ( whitelistDefaultSet.has(line.trim()) ) { return 'keyword'; }
    return null;
}

CodeMirror.defineMode("ubo-whitelist-directives", function() {
    return {
        token: function token(stream) {
            const state = lineState(stream.string);
            stream.skipToEnd();
            return state;
        }
    };
});

let whitelistDefaultSet = new Set();

/******************************************************************************/

const messaging = vAPI.messaging;
const noopFunc = function(){};

let cachedWhitelist = '';

const cmEditor = new CodeMirror(qs$('#whitelist'), {
    lineNumbers: true,
    lineWrapping: true,
    styleActiveLine: true,
});

uBlockDashboard.patchCodeMirrorEditor(cmEditor);

/******************************************************************************/

function getEditorText() {
    const text = cmEditor.getValue().trimEnd();
    return text === '' ? text : `${text}\n`;
}

function setEditorText(text) {
    cmEditor.setValue(`${text.trimEnd()}\n`);
}

/******************************************************************************/

function whitelistChanged() {
    // Not looked up in the editor's DOM: while the list view is shown, the
    // editor is hidden and does not draw its lines.
    let bad = false;
    for ( let i = 0, n = cmEditor.lineCount(); i < n; i++ ) {
        const line = cmEditor.getLine(i);
        if ( line.trim() === '' ) { continue; }
        if ( lineState(line) !== 'error' ) { continue; }
        bad = true;
        break;
    }
    const changedWhitelist = getEditorText().trim();
    const changed = changedWhitelist !== cachedWhitelist;
    qs$('#whitelistApply').disabled = !changed || bad;
    qs$('#whitelistRevert').disabled = !changed;
    CodeMirror.commands.save = changed && !bad ? applyChanges : noopFunc;
}

cmEditor.on('changes', whitelistChanged);

/******************************************************************************/

// The list view is a helper display of the editor text: one row per entry,
// and removing a row removes that line from the text. Nothing is stored
// separately, so applying, reverting and the unsaved-changes warning all work
// on the editor text as before.

let listViewShown = true;

// Says what just happened, for people who don't see the list change (a polite
// live region), and for the others as a short line under the list's controls
function announce(text, isError = false) {
    const status = qs$('#whitelistStatus');
    status.textContent = text;
    status.classList.toggle('warn', isError);
}

// The entries of the text that are for the user to see: not the comments, and
// not the built-in ones (the pages of the browser), which the user can't take
// out of the list
function entriesOfText(lines) {
    const entries = [];
    for ( const [ i, rawLine ] of lines.entries() ) {
        const line = rawLine.trim();
        if ( line === '' ) { continue; }
        const state = lineState(line);
        if ( state === 'comment' || state === 'keyword' ) { continue; }
        entries.push({ directive: line, line: i, state });
    }
    return entries;
}

function editorLines() {
    const lines = [];
    for ( let i = 0, n = cmEditor.lineCount(); i < n; i++ ) {
        lines.push(cmEditor.getLine(i));
    }
    return lines;
}

// Add a line at the end of the text
function appendLine(directive) {
    const lastLine = cmEditor.lastLine();
    const lastText = cmEditor.getLine(lastLine);
    if ( lastText.trim() === '' ) {
        cmEditor.replaceRange(`${directive}\n`,
            { line: lastLine, ch: 0 },
            { line: lastLine, ch: lastText.length }
        );
    } else {
        cmEditor.replaceRange(`\n${directive}\n`, { line: lastLine, ch: lastText.length });
    }
}

// The list shows what is in the text now. What the user took out since the
// last save stays in its place, struck through and with a button to take it
// back, until the changes are applied: nothing is lost from sight.
function renderList() {
    const removeStr = i18n$('whitelistEntryRemove');
    const removeLabelStr = i18n$('whitelistEntryRemoveLabel');
    const invalidStr = i18n$('whitelistEntryInvalid');
    const pendingStr = i18n$('whitelistEntryPending');
    const newStr = i18n$('whitelistEntryNew');
    const undoStr = i18n$('customFilterUndoLabel');
    const undoLabelStr = i18n$('whitelistEntryUndoLabel');

    const present = new Map();
    for ( const entry of entriesOfText(editorLines()) ) {
        const entries = present.get(entry.directive);
        if ( entries === undefined ) {
            present.set(entry.directive, [ entry ]);
        } else {
            entries.push(entry);
        }
    }
    const saved = entriesOfText(cachedWhitelist.split('\n'));

    const rows = [];
    for ( const { directive } of saved ) {
        const entry = present.get(directive)?.shift();
        if ( entry === undefined ) {
            rows.push({
                name: directive,
                note: pendingStr,
                pending: true,
                data: { ghost: '1', directive, before: '-1' },
                actionLabel: undoStr,
                actionAriaLabel: undoLabelStr.replace('{{name}}', ( ) => directive),
            });
            continue;
        }
        rows.push({
            name: directive,
            note: entry.state === 'error' ? invalidStr : undefined,
            invalid: entry.state === 'error',
            data: { line: `${entry.line}`, directive },
            actionLabel: removeStr,
            actionAriaLabel: removeLabelStr.replace('{{name}}', ( ) => directive),
        });
    }
    // What was added since the last save comes last
    for ( const entries of present.values() ) {
        for ( const entry of entries ) {
            rows.push({
                name: entry.directive,
                note: entry.state === 'error' ? invalidStr : newStr,
                invalid: entry.state === 'error',
                data: { line: `${entry.line}`, directive: entry.directive },
                actionLabel: removeStr,
                actionAriaLabel: removeLabelStr.replace('{{name}}', ( ) => entry.directive),
            });
        }
    }
    // A row that is back goes before the next row that is in the text
    let before = '-1';
    for ( let i = rows.length - 1; i >= 0; i-- ) {
        const row = rows[i];
        if ( row.data.ghost === undefined ) {
            before = row.data.line;
        } else {
            row.data.before = before;
        }
    }
    // The keyboard position is kept after a row was removed
    const count = renderEntryRows(qs$('#whitelistEntries'), rows, {
        fallbackFocus: qs$('#whitelistList'),
    });
    qs$('#whitelistEmpty').hidden = count !== 0;
}

function removeListEntry(ev) {
    const button = ev.target.closest('.entryAction');
    if ( button === null ) { return; }
    const li = button.closest('li');
    if ( li.dataset.ghost !== undefined ) {
        // Take back what was to be removed
        const before = parseInt(li.dataset.before, 10);
        if ( before >= 0 && before <= cmEditor.lastLine() ) {
            cmEditor.replaceRange(`${li.dataset.directive}\n`, { line: before, ch: 0 });
        } else {
            appendLine(li.dataset.directive);
        }
        announce(i18n$('whitelistAnnounceUndone').replace('{{name}}', ( ) => li.dataset.directive));
        return;
    }
    const lineNo = parseInt(li.dataset.line, 10);
    // The text may have changed since the list was drawn
    if ( cmEditor.getLine(lineNo)?.trim() !== li.dataset.directive ) {
        renderList();
        return;
    }
    announce(i18n$('whitelistAnnounceRemoved').replace('{{name}}', ( ) => li.dataset.directive));
    const lastLine = cmEditor.lastLine();
    if ( lineNo < lastLine ) {
        cmEditor.replaceRange('', { line: lineNo, ch: 0 }, { line: lineNo + 1, ch: 0 });
    } else if ( lineNo > 0 ) {
        cmEditor.replaceRange('',
            { line: lineNo - 1, ch: cmEditor.getLine(lineNo - 1).length },
            { line: lineNo, ch: cmEditor.getLine(lineNo).length }
        );
    } else {
        cmEditor.replaceRange('', { line: 0, ch: 0 }, { line: 0, ch: cmEditor.getLine(0).length });
    }
}

function addListEntry(ev) {
    ev.preventDefault();
    const input = qs$('#whitelistAddInput');
    const directive = input.value.trim();
    if ( directive === '' ) {
        input.focus();
        return;
    }
    const state = lineState(directive);
    if ( state === 'error' || state === 'comment' || state === 'keyword' ) {
        input.setAttribute('aria-invalid', 'true');
        announce(i18n$('whitelistAddInvalid'), true);
        input.focus();
        return;
    }
    if ( entriesOfText(editorLines()).some(a => a.directive === directive) ) {
        input.setAttribute('aria-invalid', 'true');
        announce(i18n$('whitelistAddDuplicate').replace('{{name}}', ( ) => directive), true);
        input.focus();
        return;
    }
    appendLine(directive);
    input.removeAttribute('aria-invalid');
    input.value = '';
    announce(i18n$('whitelistAnnounceAdded').replace('{{name}}', ( ) => directive));
    input.focus();
}

function showView(list) {
    listViewShown = list;
    qs$('#whitelistAdd').hidden = list === false;
    qs$('#whitelistList').hidden = list === false;
    qs$('#whitelist').hidden = list;
    qs$('#whitelistViewList').setAttribute('aria-pressed', `${list}`);
    qs$('#whitelistViewText').setAttribute('aria-pressed', `${list === false}`);
    if ( list ) {
        renderList();
    } else {
        cmEditor.refresh();
        cmEditor.focus();
    }
}

cmEditor.on('changes', ( ) => {
    if ( listViewShown ) { renderList(); }
});

/******************************************************************************/

async function renderWhitelist(first = false) {
    const details = await messaging.send('dashboard', {
        what: 'getWhitelist',
    });
    if ( first ) {
        whitelistDefaultSet = new Set(details.whitelistDefault);
    }
    const toAdd = new Set(whitelistDefaultSet);
    for ( const line of details.whitelist ) {
        const directive = directiveFromLine(line);
        if ( whitelistDefaultSet.has(directive) === false ) { continue; }
        toAdd.delete(directive);
        if ( toAdd.size === 0 ) { break; }
    }
    if ( toAdd.size !== 0 ) {
        details.whitelist.push(...Array.from(toAdd).map(a => `# ${a}`));
    }
    details.whitelist.sort((a, b) => {
        const ad = directiveFromLine(a);
        const bd = directiveFromLine(b);
        const abuiltin = whitelistDefaultSet.has(ad);
        if ( abuiltin !== whitelistDefaultSet.has(bd) ) {
            return abuiltin ? -1 : 1;
        }
        return ad.localeCompare(bd);
    });
    const whitelistStr = details.whitelist.join('\n').trim();
    cachedWhitelist = whitelistStr;
    setEditorText(whitelistStr);
    if ( first ) {
        cmEditor.clearHistory();
    }
}

/******************************************************************************/

function handleImportFilePicker() {
    const file = this.files[0];
    if ( file === undefined || file.name === '' ) { return; }
    if ( file.type.indexOf('text') !== 0 ) { return; }
    readFileAsText(file).then(text => {
        if ( text === undefined ) { return; }
        const content = uBlockDashboard.mergeNewLines(
            getEditorText().trim(),
            text.trim()
        );
        setEditorText(content);
    });
}

/******************************************************************************/

function startImportFilePicker() {
    openFilePicker(qs$('#importFilePicker'));
}

/******************************************************************************/

function exportWhitelistToFile() {
    const val = getEditorText();
    if ( val === '' ) { return; }
    const filename =
        i18n$('whitelistExportFilename')
            .replace('{{datetime}}', uBlockDashboard.dateNowToSensibleString())
            .replace(/ +/g, '_');
    downloadText(val + '\n', { filename });
}

/******************************************************************************/

async function applyChanges() {
    cachedWhitelist = getEditorText().trim();
    await messaging.send('dashboard', {
        what: 'setWhitelist',
        whitelist: cachedWhitelist,
    });
    // What was announced ("will be added/removed...") is no longer pending
    announce('');
    renderWhitelist();
}

function revertChanges() {
    announce('');
    setEditorText(cachedWhitelist);
}

/******************************************************************************/

function getCloudData() {
    return getEditorText();
}

function setCloudData(data, append) {
    if ( typeof data !== 'string' ) { return; }
    if ( append ) {
        data = uBlockDashboard.mergeNewLines(getEditorText().trim(), data);
    }
    setEditorText(data.trim());
}

self.cloud.onPush = getCloudData;
self.cloud.onPull = setCloudData;

/******************************************************************************/

self.wikilink = 'https://github.com/gorhill/uBlock/wiki/Dashboard:-Trusted-sites';

self.hasUnsavedData = function() {
    return getEditorText().trim() !== cachedWhitelist;
};

/******************************************************************************/

dom.on('#importWhitelistFromFile', 'click', startImportFilePicker);
dom.on('#importFilePicker', 'change', handleImportFilePicker);
dom.on('#exportWhitelistToFile', 'click', exportWhitelistToFile);
dom.on('#whitelistApply', 'click', ( ) => { applyChanges(); });
dom.on('#whitelistRevert', 'click', revertChanges);
dom.on('#whitelistViewList', 'click', ( ) => { showView(true); });
dom.on('#whitelistViewText', 'click', ( ) => { showView(false); });
dom.on('#whitelistEntries', 'click', removeListEntry);
dom.on('#whitelistAddForm', 'submit', addListEntry);
dom.on('#whitelistAddInput', 'input', ( ) => {
    qs$('#whitelistAddInput').removeAttribute('aria-invalid');
});

renderWhitelist(true);

// Changed by another device: what is being edited is kept, on top of the change
onBroadcast(async msg => {
    if ( msg.what !== 'settingsSynced' ) { return; }
    const linesOf = text => new Set(text.split('\n').map(a => a.trim()));
    const before = linesOf(cachedWhitelist);
    const edited = linesOf(getEditorText());
    await renderWhitelist();
    const isAdded = a => edited.has(a) && before.has(a) === false;
    const isRemoved = a => edited.has(a) === false && before.has(a);
    const saved = cachedWhitelist.split('\n');
    const merged = saved.filter(a => isRemoved(a.trim()) === false).concat(
        Array.from(edited).filter(a => isAdded(a) && saved.includes(a) === false)
    );
    if ( merged.join('\n') === saved.join('\n') ) { return; }
    setEditorText(merged.join('\n'));
});

/******************************************************************************/
