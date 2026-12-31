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

// Purgis: MV2 版と MV3 版で共通の、テーマ（ライト／ダーク・端末種別の
// クラス）を画面へ反映する UI 部品。
//
// この層は拡張機能 API（vAPI・ext.js）とメッセージ送信を使わない。
// 設定の読み込みは版ごとの theme.js が行う。

/******************************************************************************/

// 'auto' を OS の設定に従って 'light' か 'dark' に解決する。
export function getActualTheme(nominalTheme) {
    let theme = nominalTheme || 'light';
    if ( nominalTheme === 'auto' ) {
        if ( typeof self.matchMedia === 'function' ) {
            const mql = self.matchMedia('(prefers-color-scheme: dark)');
            theme = mql instanceof Object && mql.matches === true
                ? 'dark'
                : 'light';
        } else {
            theme = 'light';
        }
    }
    return theme;
}

// 自分の window から、propagate なら同一オリジンの親 window まで順に処理する。
function forEachWindow(propagate, fn) {
    let w = self;
    for (;;) {
        fn(w);
        if ( propagate === false ) { break; }
        if ( w === w.parent ) { break; }
        w = w.parent;
        try { void w.document; } catch { break; }
    }
}

// 「自動」のとき OS の切り替えに追随する。選ばれたテーマは各 window の
// ルート要素（data-ui-theme）に持たせる。親 window のクラスを iframe から
// 付け替えることがあるため、モジュール変数ではなく DOM を正とする。
// https://github.com/uBlockOrigin/uBlock-issues/issues/4261
let listeningToColorScheme = false;

function listenToColorScheme() {
    if ( listeningToColorScheme ) { return; }
    listeningToColorScheme = true;
    if ( typeof self.matchMedia !== 'function' ) { return; }
    const mql = self.matchMedia('(prefers-color-scheme: dark)');
    if ( typeof mql?.addEventListener !== 'function' ) { return; }
    mql.addEventListener('change', ( ) => {
        const root = self.document.documentElement;
        if ( root.dataset.uiTheme !== 'auto' ) { return; }
        setTheme('auto');
    });
}

// ルート要素に light / dark クラスを付ける。
export function setTheme(theme, propagate = false) {
    listenToColorScheme();
    const isDark = getActualTheme(theme) === 'dark';
    forEachWindow(propagate, w => {
        const root = w.document.documentElement;
        root.dataset.uiTheme = theme || 'light';
        root.classList.toggle('dark', isDark);
        root.classList.toggle('light', isDark === false);
    });
}

// ルート要素に端末種別（mobile / desktop）と高解像度（hidpi）のクラスを付ける。
export function setDeviceClasses({ mobile }) {
    const rootcl = document.documentElement.classList;
    rootcl.toggle('mobile', mobile === true);
    rootcl.toggle('desktop', mobile !== true);
    if ( typeof self.matchMedia === 'function' ) {
        rootcl.toggle('hidpi', self.matchMedia('(min-resolution: 150dpi)').matches);
    }
}

/******************************************************************************/
