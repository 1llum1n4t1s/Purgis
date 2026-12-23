/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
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

// 要素を選ぶ・消す道具のうち、ページ側で動く共通処理。道具の画面は、ページに重ねた
// iframe の中にある。
//   MV2 版: src/js/scriptlets/epicker.js
//   MV3 版: platform/mv3/extension/js/scripting/tool-overlay.js

const getElementBoundingClientRect = function(elem) {
    let rect = typeof elem.getBoundingClientRect === 'function'
        ? elem.getBoundingClientRect()
        : { height: 0, left: 0, top: 0, width: 0 };

    // https://github.com/gorhill/uBlock/issues/1024
    // Try not returning an empty bounding rect.
    if ( rect.width !== 0 && rect.height !== 0 ) {
        return rect;
    }
    if ( elem.shadowRoot instanceof DocumentFragment ) {
        return getElementBoundingClientRect(elem.shadowRoot);
    }

    let left = rect.left,
        right = left + rect.width,
        top = rect.top,
        bottom = top + rect.height;

    for ( const child of elem.children ) {
        rect = getElementBoundingClientRect(child);
        if ( rect.width === 0 || rect.height === 0 ) { continue; }
        if ( rect.left < left ) { left = rect.left; }
        if ( rect.right > right ) { right = rect.right; }
        if ( rect.top < top ) { top = rect.top; }
        if ( rect.bottom > bottom ) { bottom = rect.bottom; }
    }

    return {
        bottom,
        height: bottom - top,
        left,
        right,
        top,
        width: right - left
    };
};

/******************************************************************************/

// 強調する枠の形。道具の画面（shared/tool-overlay-frame.js）が受け取って描く。

const svgPathsFromElements = elems => {
    const ow = self.innerWidth;
    const oh = self.innerHeight;
    const islands = [];
    for ( const elem of elems ) {
        const rect = getElementBoundingClientRect(elem);
        // Ignore offscreen areas
        if ( rect.left > ow || rect.top > oh ) { continue; }
        if ( rect.left + rect.width < 0 ) { continue; }
        if ( rect.top + rect.height < 0 ) { continue; }
        islands.push(
            `M${rect.left} ${rect.top}h${rect.width}v${rect.height}h-${rect.width}z`
        );
    }
    return {
        what: 'svgPaths',
        ocean: `M0 0h${ow}v${oh}h-${ow}z`,
        islands: islands.join(''),
    };
};

/******************************************************************************/

// 座標を省くと、直前に指した位置で調べ直す。ignore は、選べない要素に true を返す。

const createElementFromPoint = (getFrame, ignore = ( ) => false) => {
    let lastX, lastY;
    return (x, y) => {
        if ( x !== undefined ) {
            lastX = x; lastY = y;
        } else if ( lastX !== undefined ) {
            x = lastX; y = lastY;
        } else {
            return null;
        }
        const frame = getFrame();
        if ( Boolean(frame) === false ) { return null; }
        frame.setAttribute('clicked', '');
        let elem = document.elementFromPoint(x, y);
        if (
            elem === null || /* to skip following tests */
            elem === document.body ||
            elem === document.documentElement ||
            ignore(elem)
        ) {
            elem = null;
        }
        // https://github.com/uBlockOrigin/uBlock-issues/issues/380
        frame.removeAttribute('clicked');
        return elem;
    };
};

/******************************************************************************/

// ページの CSS に崩されないよう、iframe の見た目を固定する。

const toolFrameCSS = attr => {
    const declarations = [
        'background: transparent',
        'border: 0',
        'border-radius: 0',
        'box-shadow: none',
        'color-scheme: light dark',
        'cursor: crosshair',
        'display: block',
        'filter: none',
        'height: 100vh',
        '    height: 100svh',
        'left: 0',
        'margin: 0',
        'max-height: none',
        'max-width: none',
        'min-height: unset',
        'min-width: unset',
        'opacity: 1',
        'outline: 0',
        'padding: 0',
        'pointer-events: auto',
        'position: fixed',
        'top: 0',
        'transform: none',
        'visibility: hidden',
        'width: 100%',
        'z-index: 2147483647',
        ''
    ].join(' !important;\n');
    return [
        `[${attr}] {\n${declarations}\n}`,
        `[${attr}][loaded] { visibility: visible !important; }`,
        `[${attr}][clicked] { cursor: crosshair !important; pointer-events: none !important; }`,
    ].join('\n');
};
