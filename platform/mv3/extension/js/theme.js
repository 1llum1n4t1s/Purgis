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


// Purgis: MV3 版の入口。テーマの反映は共有部品 shared/theme.js が行う。
// MV3 版にはテーマの設定がないため、OS の設定に従う。

import { setDeviceClasses, setTheme } from './shared/theme.js';

/******************************************************************************/

setTheme('auto');
setDeviceClasses({
    mobile: self.matchMedia('(hover: hover)').matches !== true,
});
