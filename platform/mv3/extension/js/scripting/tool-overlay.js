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

/* globals browser, chrome, createElementFromPoint, svgPathsFromElements, toolFrameCSS */

(function uBOLOverlay() {

/******************************************************************************/

// @include tool-overlay-page.js

/******************************************************************************/

if ( self.ubolOverlay ) {
    self.ubolOverlay.onMessage({ what: 'quitTool' });
    self.ubolOverlay = undefined;
}

self.ubolOverlay = {
    file: '',
    webext: typeof browser === 'object' ? browser : chrome,
    url: new URL(document.baseURI),
    port: null,
    highlightedElements: [],
    secretAttr: `z${(Math.PI * Math.random()).toString(36).slice(2)}`,

    start() {
        this.pickerCSS = toolFrameCSS(this.secretAttr);
        self.addEventListener('scroll', this.onViewportChanged, { passive: true });
        self.addEventListener('resize', this.onViewportChanged, { passive: true });
        self.addEventListener('keydown', this.onKeyPressed, true);
        return this.sendMessage({ what: 'insertCSS', css: this.pickerCSS });
    },

    stop() {
        if ( this.pickerCSS ) {
            this.sendMessage({ what: 'removeCSS', css: this.pickerCSS });
            this.pickerCSS = undefined;
        }
        self.removeEventListener('scroll', this.onViewportChanged, { passive: true });
        self.removeEventListener('resize', this.onViewportChanged, { passive: true });
        self.removeEventListener('keydown', this.onKeyPressed, true);
        if ( this.frameContainer ) {
            this.frameContainer.remove();
            this.frameContainer = null;
        }
        if ( this.frame ) {
            this.frame.remove();
            this.frame = null;
        }
        if ( this.port ) {
            this.port.close();
            this.port.onmessage = null;
            this.port.onmessageerror = null;
            this.port = null;
        }
        this.onmessage = null;
        self.ubolOverlay = undefined;
    },

    onViewportChanged() {
        self.ubolOverlay.highlightUpdate();
    },

    onKeyPressed(ev) {
        if ( ev.key !== 'Escape' && ev.which !== 27 ) { return; }
        ev.stopPropagation();
        ev.preventDefault();
        self.ubolOverlay.onMessage({ what: 'quitTool' });
    },

    async sendMessage(msg) {
        try {
            return this.webext.runtime.sendMessage(msg).catch(( ) => { });
        } catch {
        }
    },

    onMessage(wrapped) {
        // Response to script-initiated message?
        if ( typeof wrapped?.fromScriptId === 'number' ) {
            const resolve = this.pendingMessages.get(wrapped.fromScriptId);
            if ( resolve ) {
                this.pendingMessages.delete(wrapped.fromScriptId);
                resolve(wrapped.msg);
            }
            return;
        }
        const onmessage = this.onmessage;
        const msg = wrapped.msg || wrapped;
        let response;
        switch ( msg.what ) {
        case 'startTool':
            this.start().then(( ) => {
                if ( Boolean(this.frame) === false ) { return; }
                this.frame.style.visibility = '';
            });
            break;
        case 'quitTool':
            this.stop();
            break;
        case 'highlightElementAtPoint':
            this.highlightElementAtPoint(msg.mx, msg.my);
            break;
        case 'highlightFromSelector': {
            const { elems, error } = this.elementsFromSelector(msg.selector);
            this.highlightElements(elems);
            if ( msg.scrollTo && elems.length !== 0 ) {
                elems[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }
            response = { count: elems.length, error };
            break;
        }
        case 'unhighlight':
            this.unhighlight();
            break;
        }
        response = onmessage && onmessage(msg) || response;
        // Send response if this is frame-initiated message
        if ( wrapped?.fromFrameId && this.port ) {
            const { fromFrameId } = wrapped;
            if ( response instanceof Promise ) {
                response.then(response => {
                    if ( this.port === null ) { return; }
                    this.port.postMessage({ fromFrameId, msg: response });
                });
            } else {
                this.port.postMessage({ fromFrameId, msg: response });
            }
        }
    },
    postMessage(msg) {
        if ( this.port === null ) { return; }
        const wrapped = {
            fromScriptId: this.messageId++,
            msg,
        };
        return new Promise(resolve => {
            this.pendingMessages.set(wrapped.fromScriptId, resolve);
            this.port.postMessage(wrapped);
        });
    },
    messageId: 1,
    pendingMessages: new Map(),

    highlightUpdate() {
        this.port.postMessage(svgPathsFromElements(this.highlightedElements));
    },

    highlightElements(iter = []) {
        this.highlightedElements =
            Array.from(iter).filter(a =>
                a instanceof Element && a !== this.frame
            );
        this.highlightUpdate();
    },

    qsa(node, selector) {
        if ( node === null ) { return []; }
        if ( selector.startsWith('{') ) {
            if ( this.proceduralFiltererAPI === undefined ) {
                if ( self.ProceduralFiltererAPI === undefined ) { return []; }
                this.proceduralFiltererAPI = new self.ProceduralFiltererAPI();
            }
            return this.proceduralFiltererAPI.qsa(selector);
        }
        selector = selector.replace(/::[^:]+$/, '');
        try {
            const elems = node.querySelectorAll(selector);
            this.qsa.error = undefined;
            return elems;
        } catch (reason) {
            this.qsa.error = `${reason}`;
        }
        return [];
    },

    elementFromPoint: createElementFromPoint(( ) => self.ubolOverlay?.frame),

    elementsFromSelector(selector) {
        const elems = this.qsa(document, selector);
        return { elems, error: this.qsa.error };
    },

    highlightElementAtPoint(x, y) {
        const elem = self.ubolOverlay.elementFromPoint(x, y);
        this.highlightElements([ elem ]);
    },

    unhighlight() {
        this.highlightElements([]);
    },

    async install(file, onmessage) {
        this.file = file;
        const dynamicURL = new URL(this.webext.runtime.getURL(file));
        const toolOverlayPairing = await this.sendMessage({
            what: 'toolOverlayPairing',
            contentScript: true,
        });
        if ( Boolean(toolOverlayPairing?.password) === false ) { return; }
        const { promise, resolve } = Promise.withResolvers();
        const frame = document.createElement('iframe');
        const secretAttr = this.secretAttr;
        frame.setAttribute(secretAttr, '');
        frame.style.visibility = 'hidden';
        const onMessage = msg => {
            this.webext.runtime.onMessage.removeListener(onMessage);
            if ( msg?.what !== 'toolOverlayPairing' || msg?.succeed !== true ) {
                resolve(false);
                return stop();
            }
            frame.setAttribute('loaded', '');
            const channel = new MessageChannel();
            const port = channel.port1;
            port.onmessage = ev => {
                if ( Boolean(self.ubolOverlay) === false ) { return; }
                self.ubolOverlay.onMessage(ev.data || {});
            };
            port.onmessageerror = ( ) => {
                if ( Boolean(self.ubolOverlay) === false ) { return; }
                self.ubolOverlay.onMessage({ what: 'quitTool' });
            };
            const realURL = new URL(dynamicURL);
            realURL.hostname =
                self.ubolOverlay.webext.i18n.getMessage('@@extension_id');
            frame.contentWindow.postMessage(
                {
                    what: 'startOverlay',
                    password: toolOverlayPairing.password,
                    url: document.baseURI,
                    width: self.innerWidth,
                    height: self.innerHeight,
                },
                realURL.origin,
                [ channel.port2 ]
            );
            frame.contentWindow.focus();
            self.ubolOverlay.onmessage = onmessage;
            self.ubolOverlay.port = port;
            self.ubolOverlay.frame = frame;
            resolve(true);
        };
        this.webext.runtime.onMessage.addListener(onMessage);
        if ( dynamicURL.href.startsWith('safari-web-extension:') ) {
            document.documentElement.append(frame);
        } else {
            this.frameContainer = document.createElement('div');
            document.documentElement.append(this.frameContainer);
            const shadowRoot = this.frameContainer.attachShadow({
                mode: 'closed',
                delegatesFocus: true,
            });
            shadowRoot.append(frame);
        }
        frame.contentWindow.location = dynamicURL.href;
        return promise;
    },
};

/******************************************************************************/

})();


void 0;
