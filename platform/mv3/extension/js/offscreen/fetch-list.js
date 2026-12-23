/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2022-present Raymond Hill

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

import * as sfp from '../static-filtering-parser.js';

import { detectListSyntax, envForListSyntax } from '../shared/list-syntax.js';

/******************************************************************************/

// A server which does not answer, or stops sending, must not hold the other
// lists. In seconds.
const FETCH_IDLE_LIMIT = 15;
const FETCH_TOTAL_LIMIT = 120;

// The browser limits the connections to a same server: a download may have to
// wait for others. How many times something was received, for each server.
const progressFromHost = new Map();

async function fetchText(url, progressFn) {
    if ( URL.canParse(url) === false ) {
        return { url, error: `Bad URL: "${url}"` };
    }
    // Count ticks rather than compare times: while another list is being
    // compiled nothing is read, this must not be held against the server
    const controller = new AbortController();
    const { host } = new URL(url);
    let progress = progressFromHost.get(host);
    let idle = 0;
    let total = 0;
    const timer = self.setInterval(( ) => {
        const before = progress;
        progress = progressFromHost.get(host);
        idle = progress === before ? idle + 1 : 0;
        total += 1;
        if ( idle < FETCH_IDLE_LIMIT && total < FETCH_TOTAL_LIMIT ) { return; }
        controller.abort();
    }, 1000);
    try {
        return await fetchTextUntil(url, controller.signal, ( ) => {
            progressFromHost.set(host, (progressFromHost.get(host) ?? 0) + 1);
            if ( progressFn ) { progressFn(); }
        });
    } finally {
        self.clearInterval(timer);
    }
}

async function fetchTextUntil(url, signal, progressFn) {
    const response = await fetch(url, { signal }).catch(( ) => { });
    if ( response?.ok !== true ) {
        return { url, error: `Fetching from "${url}" failed` };
    }
    progressFn();
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const parts = [];
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if ( done ) { break; }
            parts.push(decoder.decode(value, { stream: true }));
            progressFn();
        }
    } catch {
        return { url, error: `Fetching content from "${url}" failed` };
    }
    parts.push(decoder.decode());
    return { url, content: parts.join('') };
}

/******************************************************************************/

function isTrusted(context, asset, url) {
    if ( asset.trusted ) { return true; }
    if ( Array.isArray(context.trustedPrefixes) === false ) { return false; }
    for ( const prefix of context.trustedPrefixes ) {
        if ( url.startsWith(prefix) ) { return true; }
    }
    return false;
}

/******************************************************************************/

export async function fetchList(context, asset, progressFn) {
    // Mind commit if present
    const effectiveURL = url => {
        return asset.commit
            ? url.replace('{commit}',  asset.commit)
            : url;
    };

    // Remember fetched URLs
    const fetchedURLs = new Set();

    let env;

    // Fetch list and expand `!#include` directives
    let parts = asset.urls.map(url => ({ url: effectiveURL(url) }));
    while (  parts.every(v => typeof v === 'string') === false ) {
        const newParts = [];
        for ( const part of parts ) {
            if ( typeof part === 'string' ) {
                newParts.push(effectiveURL(part));
                continue;
            }
            if ( fetchedURLs.has(effectiveURL(part.url)) ) {
                newParts.push('');
                continue;
            }
            fetchedURLs.add(effectiveURL(part.url));
            if ( isTrusted(context, asset, part.url) && context.secret ) {
                newParts.push(`!#trusted on ${context.secret}`);
            }
            newParts.push(
                fetchText(effectiveURL(part.url), progressFn).then(details => {
                    const { url, error } = details;
                    if ( error !== undefined ) { return details; }
                    const content = details.content.trim();
                    // Such as an HTML page, which usually spans many lines
                    if ( content.startsWith('<') && content.endsWith('>') ) {
                        return { url, error: `Bad content: ${url}` };
                    }
                    return { url, content };
                })
            );
            if ( context.secret ) {
                newParts.push(`!#trusted off ${context.secret}`);
            }
        }
        parts = await Promise.all(newParts);
        if ( parts.some(v => typeof v === 'object' && v.error) ) { return; }
        // Evaluate `!#if` conditions as the software the list was written for
        if ( env === undefined ) {
            const main = parts.find(v => typeof v === 'object' && v.content);
            env = envForListSyntax(
                context.env,
                detectListSyntax(main?.content, main?.url)
            );
        }
        parts = sfp.utils.preparser.expandIncludes(parts, env);
    }
    const text = parts.join('\n');

    return text;
}

/******************************************************************************/
