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

// Keeps the settings of the devices of the user the same, through the sync
// storage of the browser. Used by the background of both editions.
//
// The settings are seen as items, `{ id: value }`: one per switch, filter list,
// site, etc. Each item has a record, `[ value, time, count, device ]`, a null
// value meaning that the item was deleted. The most recent record of an item
// wins, wherever the change was made.
//
// The edition provides an adapter, which knows what the items are:
//   read():     resolves to {
//                 items:  the current items,
//                 masked: id => whether the item can't be told or changed now
//               }
//   isFixed(id):        whether the item always exists, such as a switch. Such
//                       an item appears or disappears with a version of the
//                       extension, not because of the user
//   accepts(id, value): whether a value received can be applied
//   merge(id, local, remote): what to keep when a device joins with an item
//                       which differs, undefined to keep the remote one
//   apply(changes):     set the items of `{ id: value }`, null to delete
//   isExact(id):        whether the item must be as received once applied

/******************************************************************************/

export const SYNC_ENABLED_KEY = 'settingsSyncEnabled';
export const SYNC_STATUS_KEY = 'settingsSyncStatus';
export const SYNC_RETRY_KEY = 'settingsSyncRetry';
export const SYNC_STATE_KEY = 'settingsSyncState';

const PREFIX = 'purgis.sync.v1.';

// The browser allows 8192 bytes per item, key and quotes included
const MAX_CHUNK_SIZE = 7000;

const CAPTURE_DELAY = 300;
const UPLOAD_DELAY = 5000;
const RETRY_DELAY = 15000;
const MAX_RETRIES = 3;
const FAILURE_PAUSE = 10 * 60 * 1000;
const MAX_TIME = 8640000000000000;

/******************************************************************************/

const hasOwn = (o, k) => Object.hasOwn(o, k);

// The keys come from the user: no key must reach a prototype
const newMap = o => Object.assign(Object.create(null), o);

export const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const compareStrings = (a, b) => a < b ? -1 : a > b ? 1 : 0;

// Whether `a` is more recent than `b`. The devices must all pick the same one,
// even when the time is the same.
function isNewer(a, b) {
    if ( a[1] !== b[1] ) { return a[1] > b[1]; }
    if ( a[2] !== b[2] ) { return a[2] > b[2]; }
    if ( a[3] !== b[3] ) { return a[3] > b[3]; }
    return JSON.stringify(a[0]) > JSON.stringify(b[0]);
}

const isCount = a => Number.isSafeInteger(a) && a >= 0;

const isStamp = (time, count, device) =>
    isCount(time) && time <= MAX_TIME && isCount(count) &&
    typeof device === 'string' && /^\w{1,16}$/.test(device);

/******************************************************************************/

// The size once stored: the browser measures the JSON of the value, where
// Chromium also escapes `<`
function storedSize(c) {
    const code = c.codePointAt(0);
    if ( c === '"' || c === '\\' ) { return 2; }
    if ( code < 0x20 || c === '<' || code === 0x2028 || code === 0x2029 ) { return 6; }
    if ( code < 0x80 ) { return 1; }
    // An unpaired surrogate may be escaped
    if ( code >= 0xD800 && code <= 0xDFFF ) { return 6; }
    return code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
}

function splitText(text) {
    const chunks = [];
    let chunk = '';
    let size = 0;
    for ( const c of text ) {
        const n = storedSize(c);
        if ( size + n > MAX_CHUNK_SIZE ) {
            chunks.push(chunk);
            chunk = '';
            size = 0;
        }
        chunk += c;
        size += n;
    }
    chunks.push(chunk);
    return chunks;
}

// FNV-1a. To detect chunks which were not written together, nothing else.
function hashOf(text) {
    let hash = 0x811C9DC5;
    for ( let i = 0; i < text.length; i++ ) {
        hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
    }
    return `${text.length}.${(hash >>> 0).toString(36)}`;
}

// The records of the same kind are stored together: `<prefix><kind>` has the
// number of chunks, their hash and the first chunk, `<prefix><kind>.<n>` the
// next ones. The same records are always written the same way, so that a device
// which has nothing to add writes nothing.
export function packRecords(records) {
    const buckets = new Map();
    for ( const id of Object.keys(records).sort(compareStrings) ) {
        const pos = id.indexOf('/');
        const kind = pos === -1 ? id : id.slice(0, pos);
        const [ value, time, count, device ] = records[id];
        const groups = buckets.get(kind) ?? new Map();
        buckets.set(kind, groups);
        const stamp = `${time} ${count} ${device}`;
        const group = groups.get(stamp) ?? [ time, count, device, [] ];
        groups.set(stamp, group);
        group[3].push(pos === -1 ? '' : id.slice(pos+1), value);
    }
    const out = {};
    for ( const [ kind, groups ] of buckets ) {
        const text = JSON.stringify(Array.from(groups.keys())
            .sort(compareStrings)
            .map(a => groups.get(a))
        );
        const [ first, ...others ] = splitText(text);
        out[`${PREFIX}${kind}`] = [ others.length + 1, hashOf(text), first ];
        others.forEach((chunk, i) => {
            out[`${PREFIX}${kind}.${i+1}`] = chunk;
        });
    }
    return out;
}

export function unpackRecords(bin) {
    const records = newMap();
    let incomplete = false;
    for ( const [ key, header ] of Object.entries(bin) ) {
        if ( key.startsWith(PREFIX) === false ) { continue; }
        const kind = key.slice(PREFIX.length);
        if ( /^[a-z]+$/.test(kind) === false ) { continue; }
        if ( Array.isArray(header) === false ) { incomplete = true; continue; }
        const [ count, hash, first ] = header;
        let text = `${first}`;
        for ( let i = 1; i < count && i < 512; i++ ) {
            text += bin[`${key}.${i}`] ?? '';
        }
        let groups;
        if ( hashOf(text) === hash ) {
            try { groups = JSON.parse(text); } catch { }
        }
        if ( Array.isArray(groups) === false ) { incomplete = true; continue; }
        for ( const group of groups ) {
            if ( Array.isArray(group) === false ) { continue; }
            const [ time, counter, device, entries ] = group;
            if ( isStamp(time, counter, device) === false ) { continue; }
            if ( Array.isArray(entries) === false ) { continue; }
            for ( let i = 0; i + 1 < entries.length; i += 2 ) {
                const name = entries[i];
                if ( typeof name !== 'string' ) { continue; }
                const id = name === '' ? kind : `${kind}/${name}`;
                records[id] = [ entries[i+1], time, counter, device ];
            }
        }
    }
    return { records, incomplete };
}

/******************************************************************************/

// The lines of `local` which are not in `remote` are added after it
export function mergeLines(local, remote) {
    const before = remote ?? '';
    if ( local === before || local === '' ) { return before; }
    if ( before.trim() === '' ) { return local; }
    // The lines of a conditional block only make sense together
    if ( /^!#/m.test(local) ) {
        return before.includes(local) ? before : `${before}\n${local}`;
    }
    const known = new Set(before.split('\n').map(a => a.trim()));
    const added = local.split('\n').filter(a => known.has(a.trim()) === false);
    return added.length !== 0 ? `${before}\n${added.join('\n')}` : before;
}

/******************************************************************************/

// Some of the data is not there yet, or was written by two devices at once
class IncompleteError extends Error {}

// The sooner a device joined, the greater its name: of two values nobody changed,
// the one of the first device wins, see isNewer().
const newDevice = ( ) => {
    const time = Math.min(Math.max(Date.now(), 0), 36 ** 9 - 1);
    const random = self.crypto.getRandomValues(new Uint32Array(1))[0];
    return (36 ** 9 - 1 - time).toString(36).padStart(9, '0') +
        random.toString(36).padStart(7, '0');
};

export class SettingsSync {
    #adapter;
    #local;
    #sync;
    #version;
    #log;
    #onStatus;
    #enabled = false;
    // Changes whenever the synchronization is turned on or off
    #generation = 0;
    #state;
    #pending = new Set();
    #queue = Promise.resolve();
    #captureTimer;
    #syncTimer;
    #retries = 0;
    #suspended = false;

    // `local` and `sync` are areas of the storage of the browser
    constructor({ adapter, local, sync, version, log, onStatus }) {
        this.#adapter = adapter;
        this.#local = local;
        this.#sync = sync;
        this.#version = version;
        this.#log = log ?? (( ) => { });
        this.#onStatus = onStatus ?? (( ) => { });
    }

    // To be called first, the other methods wait for it. `ready` resolves once
    // the settings can be read, to whether the browser just started: what
    // changed in the meantime, here and on the other devices, is then looked
    // for. Otherwise only a service worker was started again.
    start(ready) {
        return this.#enqueue(async ( ) => {
            const newSession = await ready;
            const bin = await this.#local.get([
                SYNC_ENABLED_KEY, SYNC_STATE_KEY, SYNC_STATUS_KEY,
            ]);
            this.#restore(bin[SYNC_STATE_KEY]);
            if ( bin[SYNC_ENABLED_KEY] !== true ) {
                if ( this.#state.joined === false ) { return; }
                // Turned off while the service worker was not running
                this.#reset();
                await this.#save();
                return this.#setStatus('off');
            }
            this.#enabled = true;
            if ( this.#state.joined === false ) {
                await this.#setStatus('working');
                return this.#schedule(0);
            }
            const updated = this.#state.version !== this.#version;
            if ( newSession || updated ) {
                await this.#capture(Date.now(), updated);
                return this.#schedule(0);
            }
            if ( this.#state.dirty === false && this.#pending.size === 0 ) { return; }
            const { state, time } = bin[SYNC_STATUS_KEY] ?? {};
            const elapsed = Date.now() - time;
            if ( state === 'error' || state === 'full' ) {
                if ( elapsed >= 0 && elapsed < FAILURE_PAUSE ) { return; }
            }
            this.#schedule(0);
        });
    }

    // To be called with the new value of SYNC_ENABLED_KEY
    toggle(enabled) {
        this.#generation += 1;
        clearTimeout(this.#syncTimer);
        return this.#enqueue(async ( ) => {
            if ( enabled === this.#enabled ) { return; }
            this.#enabled = enabled;
            this.#retries = 0;
            this.#reset();
            await this.#save();
            await this.#setStatus(enabled ? 'working' : 'off');
            if ( enabled ) { this.#schedule(0); }
        });
    }

    // Some settings may have changed on this device
    onLocalChange() {
        if ( this.#captureTimer !== undefined ) { return; }
        this.#captureTimer = setTimeout(( ) => {
            this.#captureTimer = undefined;
            const time = Date.now();
            this.#enqueue(async ( ) => {
                if ( this.#enabled === false || this.#state.joined === false ) { return; }
                if ( this.#state.version !== this.#version ) { return; }
                await this.#capture(time);
                if ( this.#state.dirty || this.#pending.size !== 0 ) {
                    this.#schedule(UPLOAD_DELAY);
                }
            });
        }, CAPTURE_DELAY);
    }

    // `changes` as reported by the browser for the sync storage
    onRemoteChange(changes) {
        if ( Object.keys(changes).some(a => a.startsWith(PREFIX)) === false ) { return; }
        // Not known yet when the change is what started the extension
        this.#enqueue(( ) => {
            if ( this.#enabled ) { this.#schedule(1000 + Math.random() * 2000); }
        });
    }

    // Asked by the user: also try again what could not be applied
    retry() {
        return this.#enqueue(( ) => {
            if ( this.#enabled === false ) { return; }
            const { records, view } = this.#state;
            for ( const id in records ) {
                if ( hasOwn(view, id) === false ) { continue; }
                if ( sameValue(view[id], records[id][0]) ) { continue; }
                this.#pending.add(id);
            }
            this.#retries = 0;
            this.#schedule(0);
        });
    }

    // Do nothing anymore, until the extension is restarted. Resolves once what
    // was being done is over.
    suspend() {
        this.#generation += 1;
        return this.#enqueue(( ) => { this.#suspended = true; });
    }

    /**************************************************************************/

    #enqueue(op) {
        const result = this.#queue.then(( ) => {
            if ( this.#suspended === false ) { return op(); }
        }).catch(reason => {
            this.#log(`SettingsSync/${reason}`);
        });
        this.#queue = result;
        return result;
    }

    #schedule(delay) {
        clearTimeout(this.#syncTimer);
        this.#syncTimer = setTimeout(( ) => {
            this.#enqueue(( ) => this.#synchronize().catch(
                reason => this.#onFailure(reason)
            ));
        }, delay);
    }

    async #onFailure(reason) {
        this.#log(`SettingsSync/${reason}`);
        if ( this.#enabled === false ) { return; }
        const retrying = this.#retries < MAX_RETRIES;
        this.#retries += 1;
        if ( retrying ) { this.#schedule(RETRY_DELAY); }
        if ( reason instanceof IncompleteError ) { return; }
        const text = `${reason}`;
        const isFull = /quota/i.test(text) && /WRITE_OPERATIONS/.test(text) === false;
        await this.#setStatus(isFull ? 'full' : 'error');
    }

    async #setStatus(state) {
        const status = { state, time: Date.now() };
        await this.#local.set({ [SYNC_STATUS_KEY]: status });
        this.#onStatus(status);
    }

    /**************************************************************************/

    #reset() {
        // The device keeps its clock
        Object.assign(this.#state, {
            records: newMap(),
            // The items as they were when last looked at: a difference is a
            // change made by the user. null: known not to exist.
            view: newMap(),
            joined: false,
            dirty: false,
            // The items being changed by apply()
            applying: [],
            version: this.#version,
        });
        this.#pending.clear();
    }

    #restore(saved) {
        this.#state = { device: newDevice(), clock: [ 0, 0 ] };
        this.#reset();
        if ( saved instanceof Object === false ) { return; }
        const { device, clock } = saved;
        if ( Array.isArray(clock) === false ) { return; }
        if ( isStamp(clock[0], clock[1], device) === false ) { return; }
        Object.assign(this.#state, { device, clock });
        if ( saved.joined !== true ) { return; }
        this.#state.joined = true;
        this.#state.dirty = saved.dirty === true;
        this.#state.applying = saved.applying ?? [];
        this.#state.version = saved.version;
        this.#state.records = newMap(saved.records);
        this.#state.view = newMap(saved.view);
        this.#pending = new Set(saved.pending);
    }

    #save() {
        return this.#local.set({
            [SYNC_STATE_KEY]: {
                ...this.#state,
                records: { ...this.#state.records },
                view: { ...this.#state.view },
                pending: Array.from(this.#pending),
            },
        });
    }

    // Always after what was seen from the other devices, even when the clock of
    // this device is late
    #nextStamp(now) {
        const [ time, count ] = this.#state.clock;
        this.#state.clock = now > time ? [ now, 0 ] : [ time, count + 1 ];
        return [ ...this.#state.clock, this.#state.device ];
    }

    #observe(record) {
        const [ time, count ] = this.#state.clock;
        if ( record[1] < time ) { return; }
        if ( record[1] === time && record[2] <= count ) { return; }
        this.#state.clock = [ record[1], record[2] ];
    }

    /**************************************************************************/

    // Record what changed on this device since the last time
    async #capture(now, updated = false) {
        const { items, masked } = await this.#adapter.read();
        const { records, view } = this.#state;
        let stamp;
        const record = (id, value) => {
            stamp ??= this.#nextStamp(now);
            records[id] = [ value, ...stamp ];
            this.#pending.delete(id);
            this.#state.dirty = true;
        };
        let modified = updated;
        // Interrupted while applying: what differs was not changed by the user
        for ( const id of this.#state.applying ) {
            if ( masked(id) || hasOwn(records, id) === false ) { continue; }
            view[id] = hasOwn(items, id) ? items[id] : null;
            if ( sameValue(view[id], records[id][0]) ) { continue; }
            this.#pending.add(id);
        }
        if ( this.#state.applying.length !== 0 ) {
            this.#state.applying = [];
            modified = true;
        }
        const ids = new Set([
            ...Object.keys(view),
            ...Object.keys(items),
            // Received while they could not be applied
            ...Object.keys(records),
        ]);
        for ( const id of ids ) {
            const fixed = this.#adapter.isFixed(id);
            const exists = hasOwn(items, id);
            if ( masked(id) || fixed && exists === false ) {
                // Applied when the item is available again
                if ( hasOwn(view, id) ) {
                    delete view[id];
                    modified = true;
                }
                continue;
            }
            const value = exists ? items[id] : null;
            const known = hasOwn(view, id);
            if ( known && sameValue(view[id], value) ) { continue; }
            view[id] = value;
            modified = true;
            const last = records[id];
            if ( last !== undefined && sameValue(last[0], value) ) {
                this.#pending.delete(id);
                continue;
            }
            if ( known === false ) {
                if ( last !== undefined ) {
                    this.#pending.add(id);
                } else if ( fixed === false ) {
                    record(id, value);
                }
                continue;
            }
            // Changed by the new version, not by the user: what a user chose
            // has priority, here or on another device
            if ( updated && fixed ) {
                if ( last !== undefined && last[1] !== 0 ) {
                    this.#pending.add(id);
                } else {
                    records[id] = [ value, 0, (last?.[2] ?? 0) + 1, this.#state.device ];
                    this.#pending.delete(id);
                    this.#state.dirty = true;
                }
                continue;
            }
            record(id, value);
        }
        this.#state.version = this.#version;
        if ( modified ) { await this.#save(); }
        return masked;
    }

    // First time: what the other devices have in common comes first, the
    // settings of this device are added to it
    async #join(remote) {
        const { items, masked } = await this.#adapter.read();
        this.#reset();
        this.#state.device = newDevice();
        const { records, view } = this.#state;
        for ( const id in remote ) {
            records[id] = remote[id];
            this.#observe(remote[id]);
        }
        let stamp;
        for ( const [ id, value ] of Object.entries(items) ) {
            if ( masked(id) ) { continue; }
            view[id] = value;
            const last = records[id];
            if ( last === undefined ) {
                // No idea of when it was set: any change has priority
                records[id] = [ value, 0, 0, this.#state.device ];
                continue;
            }
            const merged = this.#adapter.accepts(id, last[0])
                ? this.#adapter.merge(id, value, last[0])
                : undefined;
            if ( merged === undefined || sameValue(merged, last[0]) ) { continue; }
            stamp ??= this.#nextStamp(Date.now());
            records[id] = [ merged, ...stamp ];
        }
        for ( const id in records ) {
            if ( masked(id) ) { continue; }
            if ( hasOwn(view, id) === false ) {
                if ( this.#adapter.isFixed(id) ) { continue; }
                view[id] = null;
            }
            if ( sameValue(view[id], records[id][0]) ) { continue; }
            this.#pending.add(id);
        }
        this.#state.joined = true;
    }

    #merge(remote, masked) {
        const { records, view } = this.#state;
        for ( const id in remote ) {
            this.#observe(remote[id]);
        }
        let stamp;
        for ( const id in remote ) {
            let record = remote[id];
            const last = records[id];
            // Two devices joined before seeing each other: neither value was
            // changed since, so this is still the first time
            const merged = last?.[1] === 0 && record[1] === 0 &&
                hasOwn(view, id) && view[id] !== null &&
                sameValue(last[0], record[0]) === false &&
                this.#adapter.accepts(id, record[0])
                ? this.#adapter.merge(id, view[id], record[0])
                : undefined;
            if ( merged !== undefined ) {
                stamp ??= this.#nextStamp(Date.now());
                record = [ merged, ...stamp ];
            } else if ( last !== undefined && isNewer(record, last) === false ) {
                continue;
            }
            records[id] = record;
            // Known not to exist: if it does later, the user added it
            if (
                hasOwn(view, id) === false && masked(id) === false &&
                this.#adapter.isFixed(id) === false
            ) {
                view[id] = null;
            }
            const current = hasOwn(view, id) ? view[id] : null;
            if ( sameValue(current, record[0]) ) {
                this.#pending.delete(id);
            } else {
                this.#pending.add(id);
            }
        }
    }

    async #apply() {
        if ( this.#pending.size === 0 ) { return; }
        const { records, view } = this.#state;
        const before = await this.#adapter.read();
        const changes = newMap();
        for ( const id of this.#pending ) {
            const value = records[id]?.[0];
            if ( value === undefined ) { continue; }
            if ( this.#adapter.accepts(id, value) === false ) { continue; }
            // Applied once available, see #capture()
            if ( before.masked(id) ) { continue; }
            const exists = hasOwn(before.items, id);
            if ( exists === false && this.#adapter.isFixed(id) ) { continue; }
            // Just changed by the user
            const current = exists ? before.items[id] : null;
            if ( hasOwn(view, id) && sameValue(view[id], current) === false ) { continue; }
            view[id] = current;
            if ( sameValue(current, value) ) { continue; }
            changes[id] = value;
        }
        const ids = Object.keys(changes);
        if ( ids.length === 0 ) {
            this.#pending.clear();
            return;
        }
        // Still pending if interrupted
        this.#state.applying = ids;
        await this.#save();
        await this.#adapter.apply(changes).catch(reason => {
            this.#log(`SettingsSync/apply/${reason}`);
        });
        this.#pending.clear();
        this.#state.applying = [];
        const { items } = await this.#adapter.read();
        for ( const id of ids ) {
            view[id] = hasOwn(items, id) ? items[id] : null;
            if ( sameValue(view[id], changes[id]) ) { continue; }
            this.#log(`SettingsSync/not applied: ${id}`);
        }
    }

    // Whether all the settings are as received
    #isExact() {
        const { records, view } = this.#state;
        return Object.keys(records).every(id =>
            hasOwn(view, id) === false ||
            sameValue(view[id], records[id][0]) ||
            this.#adapter.isExact(id) === false ||
            this.#adapter.accepts(id, records[id][0]) === false
        );
    }

    async #synchronize() {
        if ( this.#enabled === false ) { return; }
        const generation = this.#generation;
        const isStale = ( ) => generation !== this.#generation;
        const bin = await this.#sync.get(null);
        const { records, incomplete } = unpackRecords(bin);
        // Most likely about to be complete. If not, the devices write their
        // records again, and nothing is lost.
        if ( incomplete && this.#retries < MAX_RETRIES ) {
            throw new IncompleteError('Incomplete data');
        }
        if ( isStale() ) { return; }
        if ( this.#state.joined ) {
            const masked = await this.#capture(Date.now());
            this.#merge(records, masked);
        } else {
            await this.#join(records);
        }
        await this.#save();
        if ( isStale() ) { return; }
        if ( this.#pending.size !== 0 ) { await this.#setStatus('working'); }
        await this.#apply();
        await this.#save();
        if ( isStale() ) { return; }

        const packed = packRecords(this.#state.records);
        const toSet = {};
        for ( const [ key, value ] of Object.entries(packed) ) {
            if ( sameValue(bin[key], value) ) { continue; }
            toSet[key] = value;
        }
        // The chunks no longer used, of the kinds just written
        const toRemove = Object.keys(bin).filter(key => {
            if ( key.startsWith(PREFIX) === false ) { return false; }
            const pos = key.indexOf('.', PREFIX.length);
            return pos !== -1 && hasOwn(packed, key) === false &&
                hasOwn(packed, key.slice(0, pos));
        });
        if ( Object.keys(toSet).length !== 0 ) {
            await this.#sync.set(toSet).catch(async reason => {
                if ( toRemove.length === 0 ) { throw reason; }
                // There may be room without the former chunks
                await this.#sync.remove(toRemove);
                toRemove.length = 0;
                return this.#sync.set(toSet);
            });
        }
        if ( toRemove.length !== 0 ) {
            await this.#sync.remove(toRemove);
        }
        this.#state.dirty = false;
        this.#retries = 0;
        await this.#save();
        if ( isStale() ) { return; }
        await this.#setStatus(this.#isExact() ? 'ready' : 'partial');
    }
}

/******************************************************************************/
