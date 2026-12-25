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

import {
    modesFromText,
    textFromModes,
} from './mode-parser.js';
import { i18n$ } from './i18n.js';
import { sendMessage } from './ext.js';

/******************************************************************************/

function applyEdits(base, edited, current) {
    // Same normalization as for the edited text
    [ base, current ] = [ base, current ].map(a =>
        modesFromText(textFromModes(a)).modes
    );
    const isEdited = new Set();
    for ( const mode of Object.keys(edited) ) {
        const before = new Set(base[mode]);
        const after = new Set(edited[mode]);
        for ( const hn of before ) {
            if ( after.has(hn) === false ) { isEdited.add(hn); }
        }
        for ( const hn of after ) {
            if ( before.has(hn) === false ) { isEdited.add(hn); }
        }
    }
    return Object.fromEntries(Object.keys(edited).map(mode => [ mode, [
        ...current[mode].filter(hn => isEdited.has(hn) === false),
        ...edited[mode].filter(hn => isEdited.has(hn)),
    ]]));
}

/******************************************************************************/

export class ModeEditor {
    constructor(editor) {
        this.editor = editor;
        this.bc = null;
    }

    on() {
        if ( this.bc !== null ) { return; }
        this.bc = new self.BroadcastChannel('uBOL');
        this.bc.onmessage = ev => {
            const message = ev.data;
            if ( message instanceof Object === false ) { return; }
            if ( message.filteringModeDetails === undefined ) { return; }
            // Do not lose ongoing edits, see saveEditorText()
            if ( this.editor.editorTextChanged() ) { return; }
            const text = textFromModes(message.filteringModeDetails);
            this.editor.setEditorText(text, true);
            this.base = message.filteringModeDetails;
        };
    }

    off() {
        if ( this.bc === null ) { return; }
        this.bc.onmessage = null;
        this.bc = null;
    }

    async getText() {
        this.base = await sendMessage({ what: 'getFilteringModeDetails' });
        return textFromModes(this.base);
    }

    onReverted(editor) {
        this.base = modesFromText(editor.lastSavedText).modes;
    }

    async saveEditorText(editor) {
        const before = editor.getEditorText();
        const { modes: edited } = modesFromText(before);
        if ( edited instanceof Object === false ) { return; }
        const current = await sendMessage({ what: 'getFilteringModeDetails' });
        if ( current === undefined || current.error ) { return false; }
        // Only what was edited is changed: the modes may have been changed
        // elsewhere in the meantime
        const modes = applyEdits(this.base, edited, current);
        const modesAfter = await sendMessage({ what: 'setFilteringModeDetails', modes });
        // On failure, keep what is in the editor, still to be saved
        if ( modesAfter === undefined || modesAfter.error ) { return false; }
        // Another editor was selected in the meantime
        if ( editor.editor !== this ) { return; }
        const text = textFromModes(modesAfter);
        if ( editor.getEditorText() !== before ) {
            // What was typed since then is still to be saved
            this.base = edited;
            editor.lastSavedText = editor.normalizeEditorText(text);
            return true;
        }
        this.base = modesAfter;
        editor.setEditorText(text, true);
        return true;
    }

    updateView(editor, firstLine, lastLine) {
        const { doc } = editor.view.state;
        const text = doc.sliceString(firstLine.from, lastLine.to);
        const { bad } = modesFromText(text, true);
        if ( Array.isArray(bad) && bad.length !== 0 ) {
            self.cm6.lineErrorAdd(editor.view, bad.map(i => i + firstLine.number));
        }
    }

    newlineAssistant = {
        'no filtering:': '  - ',
        'basic:': '  - ',
        'optimal:': '  - ',
        'complete:': '  - ',
        [`${i18n$('filteringMode0Name')}:`]: '  - ',
        [`${i18n$('filteringMode1Name')}:`]: '  - ',
        [`${i18n$('filteringMode2Name')}:`]: '  - ',
        [`${i18n$('filteringMode3Name')}:`]: '  - ',
    };

    ioAccept = '.json,application/json';
};
