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

// The shell of the backup / restore / reset card of the settings page, shared
// by both editions: which button does what, how the file is picked, the
// confirmation before a destructive step and the busy state. The data itself
// (what is backed up, how a file is validated, the messages to the background)
// stays with each edition; it comes in as callbacks.
//
// This layer does not use vAPI, ext.js or messaging.

import { openFilePicker } from './file-io.js';

/******************************************************************************/

// Open the file dialog and resolve with the chosen File, or undefined when the
// dialog was cancelled or nothing usable was chosen.
export function pickFile(input) {
    return new Promise(resolve => {
        const settle = file => {
            input.onchange = input.oncancel = null;
            resolve(file);
        };
        input.onchange = ( ) => {
            const file = input.files[0];
            settle(file === undefined || file.name === '' ? undefined : file);
        };
        input.oncancel = ( ) => { settle(); };
        openFilePicker(input);
    });
}

// Show the busy state of the page (`body.busy`) while the task runs.
export async function withBusy(task) {
    document.body.classList.add('busy');
    try {
        return await task();
    } finally {
        document.body.classList.remove('busy');
    }
}

// What went wrong with a restore, under the card. No text hides the note.
export function showBackupNote(text = '') {
    const note = document.querySelector('#backupNote');
    note.textContent = text;
    note.hidden = text === '';
}

// Run the task only if the user agrees to the question.
export async function confirmThen(message, task) {
    if ( window.confirm(message) !== true ) { return; }
    return task();
}

/******************************************************************************/

// Wire the buttons of the card. A button is found by `data-backup-action`
// (`backup`, `restore` or `reset`) inside `root`.
//   filePicker:   the <input type="file"> of the restore step (default: the one
//                 in `root`)
//   busy:         show the busy state while a restore or a reset runs
//   resetConfirm: the question asked before a reset
//   onBackup():   save the backup
//   onRestore(file): restore from the chosen file. Reading and validating the
//                 file, and asking before applying it, are up to the caller
//                 (see confirmThen)
//   onReset():    reset to the defaults
export function bindBackupCard(root, {
    filePicker = root.querySelector('input[type="file"]'),
    busy = false,
    resetConfirm,
    onBackup,
    onRestore,
    onReset,
}) {
    const run = busy ? withBusy : task => task();
    const on = (action, handler) => {
        root.querySelector(`[data-backup-action="${action}"]`)
            .addEventListener('click', handler);
    };
    on('backup', ( ) => { onBackup(); });
    on('restore', async ( ) => {
        const file = await pickFile(filePicker);
        if ( file === undefined ) { return; }
        await run(( ) => onRestore(file));
    });
    on('reset', ( ) => {
        confirmThen(resetConfirm, ( ) => run(onReset));
    });
}

/******************************************************************************/
