/*******************************************************************************

    Purgis Lite - a comprehensive, efficient content blocker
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

// The lists, among the enabled ones, whose content mostly is in another
// enabled list. The signature of a stock list is made at build time (the text
// of the list is not in the package). The one of a list of the user is made
// from its text when asked for, and kept until the list is updated.

import {
    decodeSignature,
    encodeSignature,
    findOverlaps,
    signatureOf,
} from './shared/list-overlap.js';

import {
    localRead,
    localWrite,
} from './ext.js';

import { getEnabledRulesets } from './ruleset-manager.js';
import { getImportedLists } from './imported-lists.js';

/******************************************************************************/

const stockSignatures = new Map();

const getStockSignature = async id => {
    if ( stockSignatures.has(id) === false ) {
        const promise = fetch(`/rulesets/signature/${id}.bin`).then(response =>
            response.ok ? response.arrayBuffer() : undefined
        ).then(buffer =>
            buffer && new Uint32Array(buffer)
        ).catch(( ) => undefined);
        stockSignatures.set(id, promise);
    }
    return stockSignatures.get(id);
};

/******************************************************************************/

const storageKeyOf = id => `rulesets.imported.signature.${id}`;

const importedPromises = new Map();

const makeImportedSignature = async list => {
    const saved = await localRead(storageKeyOf(list.id));
    if ( saved?.updated === list.time.updated ) {
        return decodeSignature(saved.data);
    }
    const response = await fetch(list.id);
    if ( response.ok === false ) { return; }
    const signature = signatureOf(await response.text());
    await localWrite(storageKeyOf(list.id), {
        updated: list.time.updated,
        data: encodeSignature(signature),
    });
    return signature;
};

const getImportedSignature = list => {
    // Not compiled yet, there is nothing to compare
    if ( list.time.updated === 0 ) { return; }
    const key = `${list.id}\n${list.time.updated}`;
    if ( importedPromises.has(key) === false ) {
        const promise = makeImportedSignature(list).catch(( ) => undefined);
        importedPromises.set(key, promise);
        promise.then(result => {
            if ( result === undefined ) { importedPromises.delete(key); }
        });
    }
    return importedPromises.get(key);
};

export async function getListOverlaps() {
    const [ enabledIds, importedLists ] = await Promise.all([
        getEnabledRulesets(),
        getImportedLists(),
    ]);
    const imported = new Map(importedLists.map(a => [ a.id, a ]));
    const signatures = new Map();
    await Promise.all(enabledIds.map(async id => {
        const list = imported.get(id);
        const signature = list !== undefined
            ? await getImportedSignature(list)
            : await getStockSignature(id);
        if ( signature ) { signatures.set(id, signature); }
    }));
    return findOverlaps(signatures);
}
