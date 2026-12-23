/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2025-present Raymond Hill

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

import { createTouchHandler } from './shared/touch-tap.js';
import { dom } from './dom.js';
import { toolOverlay } from './tool-overlay-ui.js';

/******************************************************************************/

function onSvgClicked(ev) {
    // If zap mode, highlight element under mouse, this makes the zapper usable
    // on touch screens.
    toolOverlay.postMessage({
        what: 'zapElementAtPoint',
        mx: ev.clientX,
        my: ev.clientY,
        options: {
            stay: true,
            highlight: dom.cl.has(dom.root, 'mobile') &&
                ev.target !== toolOverlay.painter.islands,
        },
    });
}

/******************************************************************************/

const onSvgTouch = createTouchHandler({ onTap: onSvgClicked });

/******************************************************************************/

function onKeyPressed(ev) {
    // Delete
    if ( ev.key === 'Delete' || ev.key === 'Backspace' ) {
        toolOverlay.postMessage({
            what: 'zapElementAtPoint',
            options: { stay: true },
        });
        return;
    }
    // Esc
    if ( ev.key === 'Escape' || ev.which === 27 ) {
        quitZapper();
        return;
    }
}

/******************************************************************************/

function startZapper() {
    toolOverlay.postMessage({ what: 'startTool' });
    self.addEventListener('keydown', onKeyPressed, true);
    dom.on('svg#overlay', 'click', onSvgClicked);
    dom.on('svg#overlay', 'touchstart', onSvgTouch, { passive: true });
    dom.on('svg#overlay', 'touchend', onSvgTouch);
    dom.on('#quit', 'click', quitZapper );
    dom.on('#pick', 'click', resetZapper );
    toolOverlay.highlightElementUnderMouse(true);
}

function quitZapper() {
    self.removeEventListener('keydown', onKeyPressed, true);
    toolOverlay.stop();
}

function resetZapper() {
    toolOverlay.postMessage({ what: 'unhighlight' });
}

/******************************************************************************/

function onMessage(msg) {
    switch ( msg.what ) {
    case 'startTool':
        startZapper();
        break;
    default:
        break;
    }
}

/******************************************************************************/

// Wait for the content script to establish communication
toolOverlay.start(onMessage);

/******************************************************************************/
