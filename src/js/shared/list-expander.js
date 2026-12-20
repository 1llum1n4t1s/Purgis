/*******************************************************************************

    Purgis - an efficient blocker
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

// フィルターリストの開閉ボタンに、名前と開閉の状態を付けて読み上げソフトへ伝える。
// 開閉そのものは各版のスクリプトが .expandable のクラスで行う。
export function watchListExpanders(root, isExpanded) {
    const sync = entry => {
        const button = entry.querySelector(
            ':scope > .listExpander, :scope > .detailbar > .listExpander'
        );
        if ( button === null ) { return; }
        button.setAttribute('aria-expanded', `${isExpanded(entry)}`);
        if ( button.hasAttribute('aria-labelledby') ) { return; }
        const name = entry.querySelector(':scope > .detailbar .listname');
        if ( name === null ) { return; }
        button.setAttribute('aria-label', name.textContent.trim());
    };
    const syncAll = node => {
        if ( node.nodeType !== 1 ) { return; }
        if ( node.matches('.expandable') ) { sync(node); }
        for ( const entry of node.querySelectorAll('.expandable') ) {
            sync(entry);
        }
    };
    new MutationObserver(mutations => {
        for ( const { type, target, addedNodes } of mutations ) {
            if ( type === 'childList' ) {
                for ( const node of addedNodes ) { syncAll(node); }
            } else if ( target === root ) {
                // The page changed how the groups are shown (a search)
                syncAll(root);
            } else if ( target.matches('.expandable') ) {
                sync(target);
            }
        }
    }).observe(root, {
        attributes: true,
        attributeFilter: [ 'class' ],
        childList: true,
        subtree: true,
    });
    syncAll(root);
}
