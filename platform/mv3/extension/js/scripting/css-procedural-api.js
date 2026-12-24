/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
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

/* globals PSelectorRoot, ProceduralStyler, cssRuleFromProcedural */

// Important!
// Isolate from global scope
(function uBOL_cssProceduralAPI() {

if ( self.ProceduralFiltererAPI !== undefined ) {
    if ( self.ProceduralFiltererAPI instanceof Promise === false ) { return; }
}

/******************************************************************************/

const chrome = self.chrome ?? self.browser;

// eslint-disable-next-line no-unused-vars -- 埋め込む procedural-styler.js が使う
const randomToken = ( ) => {
    const n = Math.random();
    return String.fromCharCode(n * 25 + 97) +
        Math.floor(
            (0.25 + n * 0.75) * Number.MAX_SAFE_INTEGER
        ).toString(36).slice(-8);
};

/******************************************************************************/

// @include procedural-selectors.js

/******************************************************************************/

// @include procedural-styler.js

/******************************************************************************/

class ProceduralFilterer extends ProceduralStyler {
    constructor() {
        super('display:none!important;');
        this.selectors = [];
        this.timer = undefined;
    }

    async reset() {
        if ( this.timer ) {
            self.cancelAnimationFrame(this.timer);
            this.timer = undefined;
        }
        for ( const pselector of this.selectors.values() ) {
            pselector.destructor();
        }
        this.selectors.length = 0;
        const promises = [];
        for ( const [ style, token ] of this.styleTokenMap ) {
            for ( const elem of this.styledNodes.get(token) ?? [] ) {
                elem.removeAttribute(token);
            }
            const css = this.styleRuleFromToken(token, style);
            promises.push(
                chrome.runtime.sendMessage({ what: 'removeCSS', css }).catch(( ) => { })
            );
        }
        this.styleTokenMap.clear();
        this.styledNodes.clear();
        return Promise.all(promises);
    }

    addSelectors(selectors) {
        for ( const selector of selectors ) {
            const pselector = new PSelectorRoot(this, selector);
            this.primeProceduralSelector(pselector);
            this.selectors.push(pselector);
        }
    }

    uBOL_commit() {
        if ( this.timer !== undefined ) {
            self.cancelAnimationFrame(this.timer);
            this.timer = undefined;
        }

        this.applyProceduralSelectors(this.selectors);
    }

    insertStyleRule(ruleText) {
        self.cssAPI.insert(ruleText);
    }

    onSelectorStateChanged() {
        this.uBOL_DOMChanged();
    }

    uBOL_DOMChanged() {
        if ( this.timer !== undefined ) { return; }
        this.timer = self.requestAnimationFrame(( ) => {
            this.timer = undefined;
            this.uBOL_commit();
        });
    }
}

/******************************************************************************/

// @include css-rule-from-procedural.js

/******************************************************************************/

self.ProceduralFiltererAPI = class {
    constructor() {
        this.cssSheets = new Set();
        this.proceduralFilterer = null;
        this.domObserver = null;
    }

    async reset() {
        if ( this.domObserver ) {
            this.domObserver.takeRecords();
            this.domObserver.disconnect();
            this.domObserver = null;
        }
        const promises = [];
        if ( this.proceduralFilterer ) {
            promises.push(this.proceduralFilterer.reset());
            this.proceduralFilterer = null;
        }
        for ( const css of this.cssSheets ) {
            promises.push(
                chrome.runtime.sendMessage({ what: 'removeCSS', css }).catch(( ) => { })
            );
        }
        this.cssSheets.clear();
        await Promise.all(promises);
    }

    addDeclaratives(selectors) {
        const sheetText = [];
        for ( const details of selectors ) {
            const ruleText = cssRuleFromProcedural(details);
            if ( ruleText === undefined ) { continue; }
            sheetText.push(ruleText);
        }
        if ( sheetText.length === 0 ) { return; }
        const cssSheet = sheetText.join('\n');
        if ( this.cssSheets.has(cssSheet) ) { return; }
        this.cssSheets.add(cssSheet);
        self.cssAPI.insert(cssSheet);
    }

    addProcedurals(selectors) {
        if ( this.proceduralFilterer === null ) {
            this.proceduralFilterer = new ProceduralFilterer();
        }
        if ( this.domObserver === null ) {
            this.domObserver = new MutationObserver(mutations => {
                this.onDOMChanged(mutations);
            });
            this.domObserver.observe(document, { childList: true, subtree: true });
        }
        this.proceduralFilterer.addSelectors(selectors);
        this.proceduralFilterer.uBOL_commit();
    }

    qsa(selector) {
        const o = JSON.parse(selector);
        if ( o.cssable && o.tasks === undefined ) {
            const selector = o.selector.replace(/::[a-z()-]+$/, '');
            return Array.from(document.querySelectorAll(selector));
        }
        const pselector = new PSelectorRoot(null, o);
        return pselector.exec();
    }

    onDOMChanged(mutations) {
        for ( const mutation of mutations ) {
            for ( const added of mutation.addedNodes ) {
                if ( added.nodeType !== 1 ) { continue; }
                return this.proceduralFilterer.uBOL_DOMChanged();
            }
            for ( const removed of mutation.removedNodes ) {
                if ( removed.nodeType !== 1 ) { continue; }
                return this.proceduralFilterer.uBOL_DOMChanged();
            }
        }
    }
};

/******************************************************************************/

})();

void 0;
