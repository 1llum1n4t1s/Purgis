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

import {
    createHoverTracker,
    createOverlayPainter,
    makeMovable,
} from './shared/tool-overlay-frame.js';
import { dom, qs$ } from './dom.js';
import { sendMessage } from './ext.js';

/******************************************************************************/

export const toolOverlay = {
    url: new URL('about:blank'),
    painter: createOverlayPainter(qs$('svg#overlay')),
    port: null,

    start(onmessage) {
        const toolOverlayPairingPromise = this.sendMessage({ what: 'toolOverlayPairing' });
        this.onmessage = onmessage;
        const onload = async ev => {
            const msg = ev.data || {};
            if ( msg.what !== 'startOverlay' ) { return; }
            const toolOverlayPairing = await toolOverlayPairingPromise;
            if ( Boolean(toolOverlayPairing?.password) === false ) { return; }
            if ( msg.password !== toolOverlayPairing.password ) { return; }
            if ( Array.isArray(ev.ports) === false ) { return; }
            if ( ev.ports.length === 0 ) { return; }
            toolOverlay.port = ev.ports[0];
            toolOverlay.port.onmessage = ev => {
                this.onMessage(ev.data || {});
            };
            toolOverlay.port.onmessageerror = ( ) => {
                this.onmessage({ what: 'stopTool' });
            };
            const handle = qs$('aside #move');
            if ( handle !== null ) {
                makeMovable(handle.closest('aside'), handle);
            }
            this.onMessage({ what: 'startTool',
                url: msg.url,
                width: msg.width,
                height: msg.height,
            });
            dom.cl.remove(dom.body, 'loading');
        };
        globalThis.addEventListener('message',
            ev => { onload(ev); },
            { once: true }
        );
    },

    stop() {
        this.highlightElementUnderMouse(false);
        if ( this.port ) {
            this.port.postMessage({ what: 'quitTool' });
            this.port.onmessage = null;
            this.port.onmessageerror = null;
            this.port = null;
        }
    },

    onMessage(wrapped) {
        // Response to frame-initiated message?
        if ( typeof wrapped?.fromFrameId === 'number' ) {
            const resolve = this.pendingMessages.get(wrapped.fromFrameId);
            if ( resolve ) {
                this.pendingMessages.delete(wrapped.fromFrameId);
                resolve(wrapped.msg);
            }
            return;
        }
        const msg = wrapped.msg || wrapped;
        switch ( msg.what ) {
        case 'startTool': {
            this.url.href = msg.url;
            this.painter.reset(msg.width, msg.height);
            break;
        }
        case 'svgPaths':
            this.painter.paint(msg);
            break;
        default:
            break;
        }
        const response = this.onmessage && this.onmessage(msg) || undefined;
        // Send response if this is script-initiated message
        if ( wrapped?.fromScriptId && this.port ) {
            const { fromScriptId } = wrapped;
            if ( response instanceof Promise ) {
                response.then(response => {
                    if ( this.port === null ) { return; }
                    this.port.postMessage({ fromScriptId, msg: response });
                });
            } else {
                this.port.postMessage({ fromScriptId, msg: response });
            }
        }
    },
    postMessage(msg) {
        if ( this.port === null ) { return; }
        const wrapped = {
            fromFrameId: this.messageId++,
            msg,
        };
        return new Promise(resolve => {
            this.pendingMessages.set(wrapped.fromFrameId, resolve);
            this.port.postMessage(wrapped);
        });
    },
    messageId: 1,
    pendingMessages: new Map(),

    sendMessage(msg) {
        return sendMessage(msg);
    },

    highlightElementUnderMouse(state) {
        if ( dom.cl.has(dom.root, 'mobile') ) { return; }
        this.trackHover(state);
    },
    trackHover: createHoverTracker((mx, my) => {
        if ( toolOverlay.port === null ) { return; }
        toolOverlay.port.postMessage({ what: 'highlightElementAtPoint', mx, my });
    }),
};

/******************************************************************************/
