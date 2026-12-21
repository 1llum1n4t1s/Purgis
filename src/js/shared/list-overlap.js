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

// How much of a filter list is already in another one, shared by both
// editions. A list is reduced to a signature: the sorted 32-bit hashes of its
// filters, each one cut down to what it matches (the options of a network
// filter are dropped, a cosmetic filter is kept whole). Comparing two
// signatures tells how much of the smaller list the larger one contains, which
// is the share of the smaller list that adds nothing when both are enabled.
// This works on the content of any list, whichever its name or origin.

// A list below this many filters says too little to be compared
export const minimumFilterCount = 50;

// The share of the smaller list found in the other one from which both are
// reported as overlapping
export const overlapThreshold = 0.5;

/******************************************************************************/

const reHostsEntry = /^(?:0\.0\.0\.0|127\.0\.0\.1)\s+([^\s#]+)/;
const reCosmetic = /^[^$/]*?(?:##|#@#|#\?#|#\$#|#%#)/;
const reNetworkOptions = /^[a-z0-9_~=,.|*:-]+$/i;

// What a line of a list stands for, or '' when it is not a filter
const keyOf = line => {
    line = line.trim();
    if ( line === '' ) { return ''; }
    const c = line.charCodeAt(0);
    // '!' comment, '[' header
    if ( c === 0x21 || c === 0x5B ) { return ''; }
    // '#' comment which is not a cosmetic filter
    if ( c === 0x23 && reCosmetic.test(line) === false ) { return ''; }
    const hosts = reHostsEntry.exec(line);
    if ( hosts !== null ) { return `||${hosts[1].toLowerCase()}^`; }
    if ( reCosmetic.test(line) ) { return line.toLowerCase(); }
    if ( line.startsWith('@@') ) { line = line.slice(2); }
    const i = line.lastIndexOf('$');
    if ( i > 0 && reNetworkOptions.test(line.slice(i + 1)) ) {
        line = line.slice(0, i);
    }
    return line.toLowerCase();
};

// FNV-1a, then a final mix to spread the low bits
const hashOf = s => {
    let h = 0x811C9DC5;
    for ( let i = 0; i < s.length; i++ ) {
        h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
    }
    h ^= h >>> 16;
    h = Math.imul(h, 0x85EBCA6B);
    h ^= h >>> 13;
    return h >>> 0;
};

/******************************************************************************/

// The signature of the text of a list: the sorted, distinct hashes
export const signatureOf = text => {
    const seen = new Set();
    for ( const line of String(text).split('\n') ) {
        const key = keyOf(line);
        if ( key === '' ) { continue; }
        seen.add(hashOf(key));
    }
    const hashes = Uint32Array.from(seen);
    hashes.sort();
    return hashes;
};

// The share (0 to 1) of the smaller signature found in the larger one
export const sharedShareOf = (a, b) => {
    const [ small, large ] = a.length <= b.length ? [ a, b ] : [ b, a ];
    if ( small.length === 0 ) { return 0; }
    let i = 0, j = 0, n = 0;
    while ( i < small.length && j < large.length ) {
        const x = small[i], y = large[j];
        if ( x === y ) { n += 1; i += 1; j += 1; }
        else if ( x < y ) { i += 1; }
        else { j += 1; }
    }
    return n / small.length;
};

/******************************************************************************/

// To keep a signature in the storage: a base64 string, and back
export const encodeSignature = hashes => {
    const bytes = new Uint8Array(hashes.buffer, hashes.byteOffset, hashes.byteLength);
    let binary = '';
    for ( let i = 0; i < bytes.length; i += 0x8000 ) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
};

export const decodeSignature = base64 => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for ( let i = 0; i < binary.length; i++ ) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new Uint32Array(bytes.buffer, 0, bytes.length >>> 2);
};

/******************************************************************************/

// The overlapping lists among signatures (a Map of id to signature): for each
// pair at or above the threshold, the id of the smaller list, the id of the
// larger one and the share of the smaller one found in the larger one
export const findOverlaps = signatures => {
    const ids = [ ...signatures.keys() ].filter(id =>
        signatures.get(id).length >= minimumFilterCount
    );
    const out = [];
    for ( let i = 0; i < ids.length; i++ ) {
        for ( let j = i + 1; j < ids.length; j++ ) {
            const a = signatures.get(ids[i]);
            const b = signatures.get(ids[j]);
            const share = sharedShareOf(a, b);
            if ( share < overlapThreshold ) { continue; }
            const [ small, large ] = a.length <= b.length
                ? [ ids[i], ids[j] ]
                : [ ids[j], ids[i] ];
            out.push({ small, large, share });
        }
    }
    return out;
};

// What to tell on each list: the strongest overlap of each one, as the smaller
// list ('small') or as the larger one ('large'). A Map of id to
// { role, other, percent }.
export const notesFromOverlaps = overlaps => {
    const notes = new Map();
    const put = (id, role, other, share) => {
        const had = notes.get(id);
        if ( had !== undefined && had.share >= share ) { return; }
        notes.set(id, {
            role,
            other,
            share,
            percent: Math.min(100, Math.floor(share * 100)),
        });
    };
    for ( const { small, large, share } of overlaps ) {
        put(small, 'small', large, share);
        put(large, 'large', small, share);
    }
    return notes;
};

// The sentence under a list: the messages 'listOverlapSmall' (most of this list
// is in the other one) and 'listOverlapLarge' (most of the other one is in this
// list), from `message`, a function of the name of a message
// The name goes in last and as it is: it may hold `$&` or `{{percent}}`
export const overlapText = (note, otherName, message) =>
    message(note.role === 'small' ? 'listOverlapSmall' : 'listOverlapLarge')
        .replace('{{percent}}', String(note.percent))
        .replace('{{name}}', ( ) => otherName);
