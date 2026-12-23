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

/* globals createElementZapper */

(async ( ) => {

/******************************************************************************/

const ubolOverlay = self.ubolOverlay;
if ( ubolOverlay === undefined ) { return; }
if ( ubolOverlay.file === '/zapper-ui.html' ) { return; }

/******************************************************************************/

// @include zap-element.js

const zapElementAtPoint = createElementZapper({
    elementFromPoint: (x, y) => ubolOverlay.elementFromPoint(x, y),
    highlightElements: elems => { ubolOverlay.highlightElements(elems); },
    highlightElementAtPoint: (x, y) => { ubolOverlay.highlightElementAtPoint(x, y); },
    highlightedElement: ( ) => ubolOverlay.highlightedElements[0],
});

/******************************************************************************/

function onKeyPressed(ev) {
    if ( ev.key !== 'Delete' && ev.key !== 'Backspace' ) { return; }
    ev.stopPropagation();
    ev.preventDefault();
    zapElementAtPoint();
}

/******************************************************************************/

function startZapper() {
    self.addEventListener('keydown', onKeyPressed, true);
}

function quitZapper() {
    self.removeEventListener('keydown', onKeyPressed, true);
}

/******************************************************************************/

function onMessage(msg) {
    switch ( msg.what ) {
    case 'startTool':
        startZapper();
        break;
    case 'quitTool':
        quitZapper();
        break;
    case 'zapElementAtPoint':
        zapElementAtPoint(msg.mx, msg.my, msg.options);
        if ( msg.options.highlight !== true && msg.options.stay !== true ) {
            quitZapper();
        }
        break;
    default:
        break;
    }
}

/******************************************************************************/

await ubolOverlay.install('/zapper-ui.html', onMessage);

/******************************************************************************/

})();


void 0;
