/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2026-present Raymond Hill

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

import { rulesetConfig, saveRulesetConfig } from './config.js';
import { browser } from './ext.js';
import { getEnabledRulesetsDetails } from './ruleset-manager.js';
import { matchesFromHostnames } from './utils.js';
import { ubolLog } from './debug.js';

/******************************************************************************/

const popupFilesFromRulesets = rulesetsDetails =>
    rulesetsDetails.filter(a => a.popups !== undefined)
        .map(a => `/rulesets/scripting/popup/${a.id}.js`);

// https://github.com/uBlockOrigin/uBOL-home/issues/632

export async function registerPreventPopup(context) {
    if ( rulesetConfig.popupBlockMode !== true ) { return; }
    if ( popupFilesFromRulesets(context.rulesetsDetails).length === 0 ) { return; }

    const { none, basic, optimal, complete } = context.filteringModeDetails;
    let matches = [];
    let excludeMatches = [];
    if ( complete.has('all-urls') || optimal.has('all-urls') ) {
        matches = [ '*' ];
        excludeMatches = [ ...none, ...basic ];
    } else {
        matches = [ ...complete, ...optimal ];
    }
    if ( matches.length === 0 ) { return; }

    const directive = {
        id: 'prevent-popup',
        js: [ '/rulesets/scripting/popup-prefilter.js' ],
        matches: matchesFromHostnames(matches),
        excludeMatches: matchesFromHostnames(excludeMatches),
        runAt: 'document_start',
    };
    context.toAdd.push(directive);
}

/******************************************************************************/

export async function injectPreventPopup(tabId, frameId, url) {
    if ( rulesetConfig.popupBlockMode !== true ) { return; }
    const files = popupFilesFromRulesets(await getEnabledRulesetsDetails(true));
    if ( files.length === 0 ) { return; }
    const details = {
        target: { tabId, frameIds: [ frameId ] },
        injectImmediately: true,
    };
    const inject = ( ) => Promise.all([
        browser.scripting.executeScript({
            func: url => {
                self.preventPopupDetails = [];
                self.preventPopupTarget = new URL(url);
            },
            args: [ url ],
            ...details,
        }),
        browser.scripting.executeScript({
            files: [ ...files, '/js/scripting/prevent-popup.js' ],
            ...details,
        }),
    ]).then(([ target, popups ]) =>
        target[0]?.documentId === popups[0]?.documentId
    ).catch(reason => {
        ubolLog(`injectPreventPopup/${reason}`);
        return false;
    });
    for ( let i = 0; i < 3; i++ ) {
        if ( await inject() ) { return; }
    }
}

/******************************************************************************/

export async function setPopupBlockMode(state, force = false) {
    const newState = Boolean(state);
    if ( force === false ) {
        if ( newState === rulesetConfig.popupBlockMode ) { return; }
    }
    rulesetConfig.popupBlockMode = state;
    await saveRulesetConfig();
}
