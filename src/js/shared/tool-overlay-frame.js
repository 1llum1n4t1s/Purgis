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

// 要素を選ぶ・消す道具の画面（ページに重ねた iframe の中）の共通部品。ページ側とのやり取りは
// 各版の入口 JS が行う。ページ側の共通処理は src/partials/tool-overlay-page.js にある。

/******************************************************************************/

// 強調の描画。svg は、覆い（1つ目の path）と強調する枠（2つ目の path）を持つ。

export function createOverlayPainter(svg) {
    const [ ocean, islands ] = svg.children;
    return {
        // 強調する枠の上のクリックかどうか、枠があるかどうかを、各版の画面が調べる
        islands,
        hasIslands: ( ) => (islands.getAttribute('d') || 'M0 0') !== 'M0 0',
        reset(width, height) {
            ocean.setAttribute('d', `M0 0h${width}v${height}h-${width}z`);
        },
        paint(paths) {
            ocean.setAttribute('d', paths.ocean + paths.islands);
            islands.setAttribute('d', paths.islands || 'M0 0');
        },
    };
}

/******************************************************************************/

// マウスの位置を、描画の間隔に合わせて onPoint(x, y) へ伝える。返す関数で開始・停止する。

export function createHoverTracker(onPoint) {
    let on = false;
    let timer;
    let x = 0, y = 0;
    const onTimer = ( ) => {
        timer = undefined;
        onPoint(x, y);
    };
    const onHover = ev => {
        x = ev.clientX;
        y = ev.clientY;
        timer ??= self.requestAnimationFrame(onTimer);
    };
    return state => {
        if ( state === on ) { return; }
        on = state;
        if ( on ) {
            document.addEventListener('mousemove', onHover, { passive: true });
            return;
        }
        document.removeEventListener('mousemove', onHover, { passive: true });
        if ( timer === undefined ) { return; }
        self.cancelAnimationFrame(timer);
        timer = undefined;
    };
}

/******************************************************************************/

// 取っ手（handle）のドラッグで panel を動かす。画面の大きさが変わってもはみ出しにくいよう、
// 近い側の端からの距離で置く。

export function makeMovable(panel, handle) {
    let x0 = 0, y0 = 0;
    let x1 = 0, y1 = 0;
    let cx0 = 0, cy0 = 0;
    let w = 0, h = 0;
    let timer;

    const place = (center, size, rootSize, near, far) => {
        const atNear = center < rootSize / 2;
        const distance = (atNear ? center : rootSize - center) - size / 2;
        panel.style.setProperty(atNear ? near : far, `${Math.max(distance, 2)}px`);
        panel.style.removeProperty(atNear ? far : near);
    };

    const move = ( ) => {
        timer = undefined;
        const root = document.documentElement;
        place(cx0 + x1 - x0, w, root.clientWidth, 'left', 'right');
        place(cy0 + y1 - y0, h, root.clientHeight, 'top', 'bottom');
    };

    const onMove = ev => {
        x1 = ev.pageX;
        y1 = ev.pageY;
        timer ??= self.requestAnimationFrame(move);
    };

    // 指やボタンを離したときも、操作が打ち切られたときも届く
    const onEnd = ( ) => {
        panel.classList.remove('moving');
        handle.removeEventListener('pointermove', onMove);
    };

    handle.addEventListener('pointerdown', ev => {
        if ( panel.classList.contains('moving') ) { return; }
        handle.setPointerCapture(ev.pointerId);
        x0 = ev.pageX;
        y0 = ev.pageY;
        const rect = panel.getBoundingClientRect();
        w = rect.width;
        h = rect.height;
        cx0 = rect.x + w / 2;
        cy0 = rect.y + h / 2;
        panel.classList.add('moving');
        handle.addEventListener('pointermove', onMove, { passive: true });
        handle.addEventListener('lostpointercapture', onEnd, { once: true });
        ev.stopPropagation();
        ev.preventDefault();
    });

    // ドラッグを画面のスクロールとして扱わせない
    handle.addEventListener('touchstart', ev => {
        ev.stopPropagation();
        ev.preventDefault();
    }, { passive: false });
}
