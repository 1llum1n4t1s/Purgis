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

// Filter lists written for AdGuard and filter lists written for uBlock Origin
// share most of their syntax, which the filter parser reads in the same way.
// What differs is the `!#if` conditions: a list shipping both an AdGuard and a
// uBlock Origin version of the same filter picks one with `adguard` or
// `ext_ublock`. Evaluating the conditions as the software the list was
// written for keeps the filters of the other flavor out.

/******************************************************************************/

// Syntax found only in AdGuard lists
const adguardMarkers = [
    /#@?%#/g,                                       // JS rules, scriptlet()
    /#@?\$\??#/g,                                   // CSS injection
    /^\[\$[^\]\n]*\]/gm,                            // cosmetic rule modifiers
    /^[^#!\n]*\$@?\$/gm,                            // HTML filtering
    /\$(?:~?[a-z0-9-]+(?:=[^,\s$]*)?,)*(?:stealth|cookie|network|app|hls|jsonprune|extension)(?:[=,\s]|$)/gm,
    /^! (?:Title|Description|Homepage): .*\badguard\b/gim,
];

// Syntax found only in uBlock Origin lists
const uboMarkers = [
    /#@?#\+js\(/g,                                  // scriptlet injection
    /#@?#\^/g,                                      // HTML filtering
    /:(?:style|xpath|remove|watch-attr|min-text-length)\(/g,
    /\$(?:~?[a-z0-9-]+(?:=[^,\s$]*)?,)*(?:1p|3p|xhr|ghide|ehide|shide|redirect-rule|strict1p|strict3p|cname|urlskip|uritransform|ipaddress|from|to)(?:[=,\s]|$)/gm,
    /^!#if +!?(?:ext_ublock|ext_ubol|cap_)/gm,
];

const count = (text, regexes) => {
    let n = 0;
    for ( const re of regexes ) {
        re.lastIndex = 0;
        n += text.match(re)?.length ?? 0;
    }
    return n;
};

/******************************************************************************/

// Returns 'adguard' or 'ubo'. When in doubt, 'ubo'.

export function detectListSyntax(text, url = '') {
    // AdGuard serves a version of its lists made for uBlock Origin
    if ( /\/extension\/ublock\//.test(url) ) { return 'ubo'; }
    if ( typeof text !== 'string' || text === '' ) { return 'ubo'; }
    // The list has a version for uBlock Origin: use it
    if ( /^!#if\b.*\bext_ublock\b/m.test(text) ) { return 'ubo'; }
    // What is specific to AdGuard must not weigh in the choice of a flavor
    text = text.replace(/^!#if +adguard\b[^\n]*\n[\s\S]*?^!#(?:else|endif)\b/gm, '');
    const adguard = count(text, adguardMarkers);
    if ( adguard < 5 ) { return 'ubo'; }
    return adguard > count(text, uboMarkers) ? 'adguard' : 'ubo';
}

/******************************************************************************/

// The environment tokens for evaluating `!#if` conditions

export function envForListSyntax(env, syntax) {
    if ( syntax !== 'adguard' ) { return env; }
    return env.filter(a => a !== 'ublock').concat('adguard');
}
