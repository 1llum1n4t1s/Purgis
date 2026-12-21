/*******************************************************************************

    Purgis Lite - a comprehensive, MV3-compliant content blocker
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

import { rulesetConfig, saveRulesetConfig } from './config.js';
import { matchesFromHostnames } from './utils.js';

/******************************************************************************/

// The script itself is shared with the MV2 edition:
// src/js/shared/prevent-notification-prompt.js

export async function registerPreventNotificationPrompt(context) {
    if ( rulesetConfig.notificationPromptDisabled !== true ) { return; }

    // Same reach as the pop-up blocker: sites in Optimal or Complete mode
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

    context.toAdd.push({
        id: 'prevent-notification-prompt',
        js: [ '/js/shared/prevent-notification-prompt.js' ],
        matches: matchesFromHostnames(matches),
        excludeMatches: matchesFromHostnames(excludeMatches),
        allFrames: true,
        matchOriginAsFallback: true,
        runAt: 'document_start',
        world: 'MAIN',
    });
}

/******************************************************************************/

export async function setNotificationPromptDisabled(state, force = false) {
    const newState = Boolean(state);
    if ( force === false ) {
        if ( newState === rulesetConfig.notificationPromptDisabled ) { return; }
    }
    rulesetConfig.notificationPromptDisabled = newState;
    await saveRulesetConfig();
}
