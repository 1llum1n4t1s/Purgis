/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2017-present Raymond Hill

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

import { hostnameCompare, isHnRegexOrPath } from './make-utils.js';
import { literalStrFromRegex } from './regex-analyzer.js';
import { safeReplace } from './safe-replace.js';

/******************************************************************************/

const resourceDetails = new Map();
const resourceAliases = new Map();
const worldTemplate = {
    args: new Map(),
    arglists: new Map([['',0]]),
    hostnames: new Map(),
    regexesOrPaths: new Map(),
    matches: new Set(),
    hasEntities: false,
    hasAncestors: false,
};
const worlds = {
    ISOLATED: structuredClone(worldTemplate),
    MAIN: structuredClone(worldTemplate),
};
const frameworkTemplate = {
    scriptletFunctions: new Map(),
    allFunctions: new Map(),
};
const worldFrameworks = {
    ISOLATED: structuredClone(frameworkTemplate),
    MAIN: structuredClone(frameworkTemplate),
};

/******************************************************************************/

function escapeForRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/******************************************************************************/

function compileRegexOrPathTarget(target) {
    const isRegex = target.charCodeAt(0) === 0x2F /* / */;
    if ( isRegex === false ) {
        const pathPos = target.indexOf('/');
        const hn = target.slice(0, pathPos);
        const pn = target.slice(pathPos);
        return {
            needle: hn,
            hn: `(?:^|\\.)${escapeForRegex(hn)}$`,
            pn: `^${escapeForRegex(pn)}`,
        };
    }
    const pathPos = target.indexOf('\\/');
    if ( pathPos !== -1 ) {
        const hnregex = `${target.slice(1, pathPos)}$`;
        return {
            needle: literalStrFromRegex(hnregex),
            hn: hnregex,
            pn: `^${target.slice(pathPos, -1)}`,
        };
    }
    const hnregex = target.slice(1, -1);
    return {
        needle: literalStrFromRegex(hnregex),
        hn: hnregex,
    };
}

/******************************************************************************/

// A single non-Latin1 character makes the browser store the whole script with
// two bytes per character, which is slower to load and parse.

function stringifyToASCII(data) {
    return JSON.stringify(data).replace(/[^\x00-\x7F]/g, c =>
        `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`
    );
}

// The most used arglists get the smallest indices, since the indices are
// repeated for each hostname. Index 0 is reserved for broad exclusions.

function renumberArglists(worldDetails) {
    const { arglists, hostnames, regexesOrPaths } = worldDetails;
    const counts = new Array(arglists.size).fill(0);
    for ( const targets of [ hostnames, regexesOrPaths ] ) {
        for ( const refs of targets.values() ) {
            for ( const ref of refs ) {
                counts[ref < 0 ? ~ref : ref] += 1;
            }
        }
    }
    const keys = Array.from(arglists.keys());
    const order = Array.from(keys.keys()).slice(1).sort((a, b) =>
        counts[b] - counts[a] || a - b
    );
    order.unshift(0);
    const newIndices = [];
    order.forEach((from, to) => { newIndices[from] = to; });
    return {
        arglists: order.map(i => keys[i]),
        serializeRefs: refs => Array.from(refs, ref =>
            ref < 0 ? ~newIndices[~ref] : newIndices[ref]
        ).join(','),
    };
}

// The hostnames are grouped by last label, then by refs, both of which are
// thus written only once. A section holds the hostnames of one label, without
// that label. When there are many, they are further divided by length, so that
// only a small part of the data is searched at runtime:
//
//   refs:  ` example www.example|1,2 other|3 . example|4 . `
//   index: ` com|0 net|34 `
//
// The keys of a divided section are as ` com/7|0 com/11|15 `.
//
// The label of the hostnames without a dot is `.`.
//
// Whitespace and `|` can't occur in the hostname of a URL, which can't start
// with a dot either: such entries can never match, and would break the format.

const MAX_SECTION_SIZE = 200;

function packHostnameRefs(hostnames) {
    const labels = new Map();
    for ( const [ hn, refs ] of hostnames ) {
        if ( /^\.|[\s|]/.test(hn) ) { continue; }
        const pos = hn.lastIndexOf('.');
        const label = pos === -1 ? '.' : hn.slice(pos + 1);
        const name = pos === -1 ? hn : hn.slice(0, pos);
        if ( labels.has(label) === false ) {
            labels.set(label, []);
        }
        labels.get(label).push({ name, refs });
    }
    let packed = ' ';
    let index = ' ';
    for ( const [ label, entries ] of labels ) {
        const sections = entries.length > MAX_SECTION_SIZE
            ? Map.groupBy(entries, a => `${label}/${a.name.length}`)
            : new Map([ [ label, entries ] ]);
        for ( const [ key, section ] of sections ) {
            index += `${key}|${packed.length - 1} `;
            for ( const [ refs, group ] of Map.groupBy(section, a => a.refs) ) {
                packed += `${group.map(a => a.name).join(' ')}|${refs} `;
            }
            packed += '. ';
        }
    }
    return { refs: stringifyToASCII(packed), index: stringifyToASCII(index) };
}

// Splitting one string at runtime is cheaper than evaluating a large array
// literal.

function packStrings(strings) {
    const separator = '\x7F';
    if ( strings.length === 0 || strings.some(a => a.includes(separator)) ) {
        return stringifyToASCII(strings);
    }
    return `${stringifyToASCII(strings.join(separator))}.split('\\x7F')`;
}

/******************************************************************************/

function createScriptletCoreCode(allFunctions, resourceEntry) {
    allFunctions.set(resourceEntry.name, resourceEntry.code);
    if ( Boolean(resourceEntry.dependencies?.length) === false ) { return; }
    const dependencies = resourceEntry.dependencies.slice();
    while ( dependencies.length !== 0 ) {
        const token = dependencies.shift();
        const details = resourceDetails.get(token);
        if ( details === undefined ) { continue; }
        if ( allFunctions.has(details.name) ) { continue; }
        allFunctions.set(details.name, details.code);
        if ( Array.isArray(details.dependencies) === false ) { continue; }
        dependencies.push(...details.dependencies);
    }
}

/******************************************************************************/

function compileBroadExclusion(details) {
    if ( Boolean(details.excludeMatches?.length) === false ) { return; }
    for ( const worldDetails of Object.values(worlds) ) {
        for ( const hn of details.excludeMatches ) {
            if ( isHnRegexOrPath(hn) ) {
                const refs = worldDetails.regexesOrPaths.get(hn) ?? new Set();
                if ( refs.size === 0 ) {
                    worldDetails.regexesOrPaths.set(hn, refs);
                }
                refs.add(0);
                continue;
            }
            const refs = worldDetails.hostnames.get(hn) ?? new Set();
            if ( refs.size === 0 ) {
                worldDetails.hostnames.set(hn, refs);
            }
            refs.add(0);
        }
    }
}

/******************************************************************************/

export function reset() {
    worlds.ISOLATED = structuredClone(worldTemplate);
    worlds.MAIN = structuredClone(worldTemplate);
}

export function resetFramework() {
    reset();
    worldFrameworks.ISOLATED = structuredClone(frameworkTemplate);
    worldFrameworks.MAIN = structuredClone(frameworkTemplate);
}

export function resetAll() {
    resetFramework();
    resourceDetails.clear();
    resourceAliases.clear();
}

/******************************************************************************/

export function compile(rulesetId, details) {
    if ( details.args.length === 0 ) {
        return compileBroadExclusion(details);
    }
    if ( details.args[0].endsWith('.js') === false ) {
        details.args[0] += '.js';
    }
    if ( resourceAliases.has(details.args[0]) ) {
        details.args[0] = resourceAliases.get(details.args[0]);
    }
    const scriptletToken = details.args[0];
    const resourceEntry = resourceDetails.get(scriptletToken);
    if ( resourceEntry === undefined ) {
        console.log(`make-scriptlets.js / compile(): Can't find ${scriptletToken} scriptlet`);
        return;
    }
    if ( resourceEntry.requiresTrust && details.trustedSource !== true ) {
        console.log(`Rejecting +js(${details.args.join()}): ${rulesetId} is not trusted`);
        return;
    }
    const worldDetails = worlds[resourceEntry.world];
    const { allFunctions, scriptletFunctions } = worldFrameworks[resourceEntry.world];
    if ( scriptletFunctions.has(resourceEntry.name) === false ) {
        scriptletFunctions.set(resourceEntry.name, scriptletFunctions.size);
        createScriptletCoreCode(allFunctions, resourceEntry);
    }
    // Convert args to arg indices
    const arglist = details.args.slice();
    arglist[0] = scriptletFunctions.get(resourceEntry.name);
    for ( let i = 1; i < arglist.length; i++ ) {
        const arg = arglist[i];
        if ( worldDetails.args.has(arg) === false ) {
            worldDetails.args.set(arg, worldDetails.args.size);
        }
        arglist[i] = worldDetails.args.get(arg);
    }
    const arglistKey = JSON.stringify(arglist).slice(1, -1);
    if ( worldDetails.arglists.has(arglistKey) === false ) {
        worldDetails.arglists.set(arglistKey, worldDetails.arglists.size);
    }
    const arglistIndex = worldDetails.arglists.get(arglistKey);
    if ( details.matches ) {
        for ( const hn of details.matches ) {
            if ( isHnRegexOrPath(hn) ) {
                worldDetails.matches.clear();
                worldDetails.matches.add('*');
                if ( worldDetails.regexesOrPaths.has(hn) === false ) {
                    worldDetails.regexesOrPaths.set(hn, new Set());
                }
                worldDetails.regexesOrPaths.get(hn).add(arglistIndex);
                continue;
            }
            const isEntity = hn.endsWith('.*') || hn.endsWith('.*>>');
            worldDetails.hasEntities ||= isEntity;
            const isAncestor = hn.endsWith('>>')
            worldDetails.hasAncestors ||= isAncestor;
            if ( isEntity || isAncestor ) {
                worldDetails.matches.clear();
                worldDetails.matches.add('*');
            }
            if ( worldDetails.matches.has('*') === false ) {
                worldDetails.matches.add(hn);
            }
            if ( worldDetails.hostnames.has(hn) === false ) {
                worldDetails.hostnames.set(hn, new Set());
            }
            worldDetails.hostnames.get(hn).add(arglistIndex);
        }
    } else {
        worldDetails.matches.add('*');
    }
    if ( details.excludeMatches ) {
        for ( const hn of details.excludeMatches ) {
            if ( isHnRegexOrPath(hn) ) {
                if ( worldDetails.regexesOrPaths.has(hn) === false ) {
                    worldDetails.regexesOrPaths.set(hn, new Set());
                }
                worldDetails.regexesOrPaths.get(hn).add(~arglistIndex);
                continue;
            }
            if ( worldDetails.hostnames.has(hn) === false ) {
                worldDetails.hostnames.set(hn, new Set());
            }
            worldDetails.hostnames.get(hn).add(~arglistIndex);
        }
    }
}

/******************************************************************************/

export function commit(rulesetId, template, secret) {
    const stats = {};
    for ( const world of Object.keys(worlds) ) {
        const worldDetails = worlds[world];
        const { args } = worldDetails;
        const { arglists, serializeRefs } = renumberArglists(worldDetails);
        const hostnames = Array.from(worldDetails.hostnames).toSorted((a, b) =>
            hostnameCompare(a[0], b[0])
        ).map(a => [ a[0], serializeRefs(a[1]) ]);
        const scriptletFromRegexes = Array.from(worldDetails.regexesOrPaths)
            .map(a => [
                compileRegexOrPathTarget(a[0]),
                serializeRefs(a[1]),
            ]).flat();
        if ( hostnames.length === 0 && scriptletFromRegexes.length === 0 ) { continue; }
        let content = safeReplace(template, 'self.$scriptletSecret$', JSON.stringify(secret));
        content = safeReplace(content, 'self.$hasHostnames$', JSON.stringify(hostnames.length !== 0));
        // These include the targets of exceptions, unlike the flags of
        // `worldDetails` which tell where to inject.
        content = safeReplace(content, 'self.$hasEntities$', JSON.stringify(
            hostnames.some(a => a[0].endsWith('.*') || a[0].endsWith('.*>>'))
        ));
        content = safeReplace(content, 'self.$hasAncestors$', JSON.stringify(
            hostnames.some(a => a[0].endsWith('>>'))
        ));
        content = safeReplace(content, 'self.$hasRegexes$', JSON.stringify(scriptletFromRegexes.length !== 0));
        content = safeReplace(content,
            'self.$scriptletFromRegexes$',
            `/* ${worldDetails.regexesOrPaths.size} */ ${stringifyToASCII(scriptletFromRegexes)}`
        );
        const packedHostnames = packHostnameRefs(hostnames);
        content = safeReplace(content,
            'self.$scriptletHostnameRefs$',
            `/* ${hostnames.length} */ ${packedHostnames.refs}`
        );
        content = safeReplace(content,
            'self.$scriptletHostnameIndex$',
            packedHostnames.index
        );
        content = safeReplace(content,
            'self.$scriptletArglists$',
            `/* ${arglists.length} */ ${packStrings(arglists)}`
        );
        content = safeReplace(content,
            'self.$scriptletArgs$',
            `/* ${args.size} */ ${packStrings(Array.from(args.keys()))}`
        );
        content = safeReplace(content, /\$rulesetId\$/, rulesetId, 0);
        stats[world] = {
            code: content,
            hostnames: Array.from(worldDetails.matches).sort(),
            hasRegexes: scriptletFromRegexes.length !== 0,
            hasAncestors: worldDetails.hasAncestors,
            hasEntities: worldDetails.hasEntities,
        };
    }
    return stats;
}

/******************************************************************************/

export function commitFramework(beginTemplate, endTemplate, secret) {
    const stats = {};
    for ( const world of Object.keys(worldFrameworks) ) {
        const { scriptletFunctions, allFunctions } = worldFrameworks[world];
        let beginCode = safeReplace(beginTemplate, 'self.$scriptletSecret$', JSON.stringify(secret));
        beginCode = safeReplace(beginCode, 'self.$scriptletFunctionRefs$',
            `/* ${scriptletFunctions.size} */ [${Array.from(scriptletFunctions.keys()).join(',')}]`
        );
        beginCode = safeReplace(beginCode, 'self.$scriptletFunctions$',
            Array.from(allFunctions.values()).sort((a, b) => {
                if ( a.startsWith('function zeta_') ) {
                    if ( b.startsWith('function zeta_') ) {
                        const amatch = /[^ ]+\n/.exec(a);
                        const bmatch = /[^ ]+\n/.exec(b);
                        return amatch[0].localeCompare(bmatch[0]);
                    }
                }
                return a.localeCompare(b);
            }).join('\n\n')
        );
        let endCode = safeReplace(endTemplate, 'self.$scriptletSecret$', JSON.stringify(secret));
        stats[world] = { beginCode, endCode };
    }
    return stats;
}

/******************************************************************************/

export function importScriptlet(details) {
    const funcBody = details.code.replace(/\/\*.+?\*\//gs, '').trim();
    const funcName = `zeta_${globalThis.crypto.randomUUID().replaceAll('-', '')}`;
    const { name } = details;
    const code = /^function\s+[^(]+\(.*?\)\s*\{.*\}$/s.test(funcBody)
        ? `function ${funcName}(...args) { // ${name}\n(${funcBody})(...args)\n}`
        : `function ${funcName}() { // ${name}\n${funcBody}\n}`;
    const entry = { name: funcName, code, world: details.world ?? 'MAIN',
        requiresTrust: details.requiresTrust === true,
    };
    if ( Array.isArray(details.dependencies) ) {
        entry.dependencies = [ ...details.dependencies ];
    }
    resourceDetails.set(name, entry);
    if ( Array.isArray(details.aliases) ) {
        for ( const alias of details.aliases ) {
            resourceAliases.set(alias, funcName);
        }
    } else if ( typeof details.alias === 'string' ) {
        resourceAliases.set(details.alias, funcName);
    } else if ( Array.isArray(details.alias) ) {
        for ( const alias of details.alias ) {
            resourceAliases.set(alias, funcName);
        }
    }
}

/******************************************************************************/

export function init(scriptlets) {
    for ( const scriptlet of scriptlets ) {
        const { name, aliases, fn } = scriptlet;
        const entry = {
            name: fn.name,
            code: fn.toString(),
            world: scriptlet.world || 'MAIN',
            dependencies: scriptlet.dependencies,
            requiresTrust: scriptlet.requiresTrust === true,
        };
        resourceDetails.set(name, entry);
        if ( Array.isArray(aliases) === false ) { continue; }
        for ( const alias of aliases ) {
            resourceAliases.set(alias, name);
        }
    }
}

/******************************************************************************/
