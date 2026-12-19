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
import { openFilePicker, readFileAsText } from './shared/file-io.js';
import { TrustedSiteParser } from './trusted-sites.js';
import { i18n$ } from './i18n.js';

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

function renderList() {
    const entries = qs$('#whitelistEntries');
    const focused = entries.contains(document.activeElement)
        ? Array.from(entries.children).indexOf(document.activeElement.closest('li'))
        : -1;
    const removeStr = i18n$('whitelistEntryRemove');
    const removeLabelStr = i18n$('whitelistEntryRemoveLabel');
    const invalidStr = i18n$('whitelistEntryInvalid');
    const fragment = document.createDocumentFragment();
    for ( let i = 0, n = cmEditor.lineCount(); i < n; i++ ) {
        const line = cmEditor.getLine(i).trim();
        if ( line === '' ) { continue; }
        const state = lineState(line);
        if ( state === 'comment' ) { continue; }
        const li = document.createElement('li');
        li.dataset.line = `${i}`;
        li.dataset.directive = line;
        const name = document.createElement('span');
        name.className = 'entryName';
        name.textContent = line;
        li.append(name);
        if ( state === 'error' ) {
            li.classList.add('invalid');
            const note = document.createElement('span');
            note.className = 'entryNote';
            note.textContent = invalidStr;
            li.append(note);
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'entryRemove';
        button.textContent = removeStr;
        button.setAttribute('aria-label', removeLabelStr.replace('{{name}}', line));
        li.append(button);
        fragment.append(li);
    }
    entries.replaceChildren(fragment);
    qs$('#whitelistEmpty').hidden = entries.childElementCount !== 0;
    // Keep the keyboard position after a row was removed
    if ( focused !== -1 ) {
        const rows = entries.children;
        const row = rows[Math.min(focused, rows.length - 1)];
        const target = row ? qs$(row, '.entryRemove') : qs$('#whitelistList');
        target.focus();
    }
}

function removeListEntry(ev) {
    const button = ev.target.closest('.entryRemove');
    if ( button === null ) { return; }
    const li = button.closest('li');
    const lineNo = parseInt(li.dataset.line, 10);
    // The text may have changed since the list was drawn
    if ( cmEditor.getLine(lineNo)?.trim() !== li.dataset.directive ) {
        renderList();
        return;
    }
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

function showView(list) {
    listViewShown = list;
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
    vAPI.download({
        'url': `data:text/plain;charset=utf-8,${encodeURIComponent(val + '\n')}`,
        'filename': filename
    });
}

/******************************************************************************/

async function applyChanges() {
    cachedWhitelist = getEditorText().trim();
    await messaging.send('dashboard', {
        what: 'setWhitelist',
        whitelist: cachedWhitelist,
    });
    renderWhitelist();
}

function revertChanges() {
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

renderWhitelist(true);

/******************************************************************************/
