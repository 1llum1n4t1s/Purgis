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

// Purgis: MV2 版の入口。テーマの反映は共有部品 shared/theme.js が行い、
// ここでは設定の読み込みと、生成したスタイルシートの保存（メッセージ送信）だけを行う。

import {
    applyAccentStylesheet,
    buildAccentStylesheet,
    getActualTheme,
    setDeviceClasses,
    setTheme,
} from './shared/theme.js';

import { Hsluv } from '../lib/hsluv/hsluv.js';

/******************************************************************************/

function setAccentColor(
    accentEnabled,
    accentColor,
    propagate,
    stylesheet = ''
) {
    if ( accentEnabled && stylesheet === '' ) {
        stylesheet = buildAccentStylesheet(accentColor, new Hsluv());
        vAPI.messaging.send('dom', { what: 'uiAccentStylesheet', stylesheet });
    }
    applyAccentStylesheet(accentEnabled, stylesheet, propagate);
}

{
    // https://github.com/uBlockOrigin/uBlock-issues/issues/1044
    //   Offer the possibility to bypass uBO's default styling
    vAPI.messaging.send('dom', { what: 'uiStyles' }).then(response => {
        if ( typeof response !== 'object' || response === null ) { return; }
        setTheme(response.uiTheme);
        if ( response.uiAccentCustom ) {
            setAccentColor(
                true,
                response.uiAccentCustom0,
                false,
                response.uiAccentStylesheet
            );
        }
        if ( response.uiStyles !== 'unset' ) {
            document.body.style.cssText = response.uiStyles;
        }
    });

    setDeviceClasses({ mobile: vAPI.webextFlavor.soup.has('mobile') });
}

export {
    getActualTheme,
    setTheme,
    setAccentColor,
};
