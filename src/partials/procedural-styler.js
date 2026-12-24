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

// 手続き型フィルターに一致した要素へ、スタイル（既定は非表示）を付け外しする。先に
// procedural-selectors.js を埋め込んでおく。使う側はこのクラスを継承し、規則をページに
// 入れる insertStyleRule(ruleText) を用意する。
//
// スタイルごとに無作為な名前の属性（トークン）を決め、一致した要素に付ける。
// commonToken を渡すと、どのスタイルの要素にも付け、規則の先頭にも書く。

class ProceduralStyler {
    constructor(hideStyle, commonToken = undefined) {
        this.hideStyle = hideStyle;
        this.commonToken = commonToken;
        this.styleTokenMap = new Map();
        // トークン => そのトークンを付けた要素
        this.styledNodes = new Map();
    }

    // This allows to perform potentially expensive initialization steps
    // before the filters are ready to be applied.
    primeProceduralSelector(pselector) {
        if ( pselector.action === undefined ) {
            this.styleTokenFromStyle(this.hideStyle);
        } else if ( pselector.action[0] === 'style' ) {
            this.styleTokenFromStyle(pselector.action[1]);
        }
        return pselector;
    }

    styleTokenFromStyle(style) {
        if ( style === undefined ) { return; }
        let styleToken = this.styleTokenMap.get(style);
        if ( styleToken !== undefined ) { return styleToken; }
        styleToken = randomToken();
        this.styleTokenMap.set(style, styleToken);
        this.insertStyleRule(this.styleRuleFromToken(styleToken, style));
        return styleToken;
    }

    styleRuleFromToken(styleToken, style) {
        const common = this.commonToken ? `[${this.commonToken}]` : '';
        return `${common}[${styleToken}]\n{${style}}`;
    }

    // https://github.com/uBlockOrigin/uBlock-issues/issues/341
    //   Be ready to unhide nodes which no longer matches any of
    //   the procedural selectors.
    applyProceduralSelectors(pselectors) {
        const before = this.styledNodes;
        this.styledNodes = new Map();
        runProceduralSelectors(pselectors, (nodes, pselector) => {
            this.processNodes(nodes, pselector.action);
        });
        for ( const [ token, nodes ] of before ) {
            const current = this.styledNodes.get(token);
            for ( const node of nodes ) {
                if ( current?.has(node) ) { continue; }
                node.removeAttribute(token);
            }
        }
    }

    processNodes(nodes, action) {
        const op = action && action[0] || '';
        const arg = op !== '' ? action[1] : '';
        if ( op !== '' && op !== 'style' ) {
            return applyRemoveAction(nodes, op, arg);
        }
        this.addToken(nodes, this.styleTokenFromStyle(
            arg === '' ? this.hideStyle : arg
        ));
        if ( this.commonToken === undefined ) { return; }
        this.addToken(nodes, this.commonToken);
    }

    addToken(nodes, token) {
        let styled = this.styledNodes.get(token);
        if ( styled === undefined ) {
            this.styledNodes.set(token, styled = new Set());
        }
        for ( const node of nodes ) {
            // 同じ値でも書くと変更として扱われ、:watch-attr() が再評価を繰り返す
            if ( node.hasAttribute(token) === false ) {
                node.setAttribute(token, '');
            }
            styled.add(node);
        }
    }
}
