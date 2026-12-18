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

// Purgis: MV2 版と MV3 版のダッシュボードで共通の、ファイルの読み込み・保存の UI 部品。
// 各画面にあった「input[type=file] を開く」「FileReader でテキストとして読む」
// 「data: URL のリンクで保存する」処理をここへ集めた。
//
// この層は拡張機能 API（vAPI・ext.js）とメッセージ送信を使わない。
// 読み込んだ内容の検証と反映は呼び出し側が行う。

/******************************************************************************/

// ファイル選択ダイアログを開く。
// 値を空にしておくと、前回と同じファイルを選んでも change イベントが発生する。
export function openFilePicker(input) {
    input.value = '';
    input.click();
}

// ファイルをテキストとして読む。読めなかったときは undefined で解決する。
export function readFileAsText(file) {
    return new Promise(resolve => {
        const fr = new FileReader();
        fr.onload = ( ) => {
            fr.onload = fr.onerror = null;
            resolve(typeof fr.result === 'string' ? fr.result : undefined);
        };
        fr.onerror = ( ) => {
            fr.onload = fr.onerror = null;
            resolve();
        };
        fr.readAsText(file);
    });
}

// テキストを data: URL のリンク経由でファイルとして保存する。
//   mime: data: URL の MIME タイプ
//   type: リンクの type 属性（省略時は mime と同じ）
export function downloadText(text, { filename = '', mime = 'text/plain', type } = {}) {
    const a = document.createElement('a');
    a.href = `data:${mime};charset=utf-8,${encodeURIComponent(text)}`;
    a.setAttribute('download', filename);
    a.setAttribute('type', type || mime);
    a.click();
}

/******************************************************************************/
