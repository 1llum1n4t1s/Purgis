/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2015-present Raymond Hill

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

import { dom, qs$ } from './dom.js';
import { i18n, i18n$ } from './i18n.js';
import {
    renderBlockReason,
    renderBlockedURL,
    setupDisableWarning,
    setupLeaveButtons,
    setupURLParams,
    urlToFragment,
} from './shared/blocked-page.js';
import { faIconsInit } from './fa-icons.js';

/******************************************************************************/

const messaging = vAPI.messaging;
const details = {};

if ( self !== self.top ) {
    throw new URIError('Not allowed');
}

{
    const matches = /details=([^&]+)/.exec(window.location.search);
    if ( matches !== null ) {
        Object.assign(details, JSON.parse(decodeURIComponent(matches[1])));
    }
}

/******************************************************************************/

renderBlockedURL(details.url);

/******************************************************************************/

const lookupFilterLists = async ( ) => {
    const response = await messaging.send('documentBlocked', {
        what: 'listsFromNetFilter',
        rawFilter: details.fs,
    });
    if ( response instanceof Object === false ) { return; }
    let lists;
    for ( const rawFilter in response ) {
        if ( Object.hasOwn(response, rawFilter) ) {
            lists = response[rawFilter];
            break;
        }
    }
    return lists;
};

/******************************************************************************/

if ( typeof details.to === 'string' && details.to.length !== 0 ) {
    const fragment = new DocumentFragment();
    const text = i18n$('docblockedRedirectPrompt');
    const linkPlaceholder = '{{url}}';
    let pos = text.indexOf(linkPlaceholder);
    if ( pos !== -1 ) {
        const link = document.createElement('a');
        link.href = details.to;
        dom.cl.add(link, 'code');
        link.append(urlToFragment(details.to)); 
        fragment.append(
            text.slice(0, pos),
            link,
            text.slice(pos + linkPlaceholder.length)
        );
        qs$('#urlskip').append(fragment);
        dom.attr('#urlskip', 'hidden', null);
    }
}

/******************************************************************************/

// URL のパラメータ表示（共通部品）。展開状態は MV2 版だけ保存する。
{
    const hasParams = setupURLParams(details.url, {
        noParamsLabel: i18n$('docblockedNoParamsPrompt'),
        onToggle: expanded => {
            vAPI.localStorage.setItem(
                'document-blocked-expand-url',
                expanded.toString()
            );
        },
    });
    if ( hasParams ) {
        vAPI.localStorage.getItemAsync('document-blocked-expand-url').then(value => {
            dom.cl.toggle('#theURL', 'collapsed', value !== 'true' && value !== true);
        });
    }
}

/******************************************************************************/

setupLeaveButtons({
    onClose: ( ) => {
        messaging.send('documentBlocked', {
            what: 'closeThisTab',
        });
    },
});

/******************************************************************************/

const proceedToURL = function() {
    window.location.replace(details.url);
};

const proceedTemporary = async function() {
    await messaging.send('documentBlocked', {
        what: 'temporarilyWhitelistDocument',
        hostname: details.hn,
    });
    proceedToURL();
};

const proceedPermanent = async function() {
    await messaging.send('documentBlocked', {
        what: 'toggleHostnameSwitch',
        name: 'no-strict-blocking',
        hostname: details.hn,
        deep: true,
        state: true,
        persist: true,
    });
    proceedToURL();
};

setupDisableWarning();

dom.on('#proceed', 'click', ( ) => {
    if ( qs$('#disableWarning').checked ) {
        proceedPermanent();
    } else {
        proceedTemporary();
    }
});

lookupFilterLists().then((lists = []) => {
    // フィルターの書式は「技術的な詳細」に畳み、理由は人の言葉の1文で先に見せる。
    const why = qs$('template.why').content.cloneNode(true);
    i18n.render(why);
    dom.text(qs$(why, '.why'), details.fs);
    qs$('#why').append(why);
    renderBlockReason({
        listNames: lists.map(list => i18n.patchUnicodeFlags(list.title)),
        listSentence: i18n$('blockedReasonList'),
        genericSentence: i18n$('blockedReasonGeneric'),
    });
    // フィルターの $reason= かリストの区分（悪質・トラッカーなど）があれば、理由の文に続けて出す。
    let reason = details.reason;
    if ( Boolean(reason) === false ) {
        reason = lists.reduce((a, b) => a || b.reason, undefined);
    }
    if ( reason ) {
        const msg = i18n$(`docblockedReason${reason.charAt(0).toUpperCase()}${reason.slice(1)}`);
        if ( msg ) { reason = msg; }
        const extra = document.createElement('span');
        extra.textContent = ` ${reason}`;
        qs$('#reason').append(extra);
        qs$('#reason').hidden = false;
    }
    dom.cl.remove(dom.body, 'loading');

    if ( lists.length === 0 ) { return; }

    const whyExtra = qs$('template.why-extra').content.cloneNode(true);
    i18n.render(whyExtra);

    const listTemplate = qs$('template.filterList');
    const parent = qs$(whyExtra, '.why-extra');
    let separator = '';
    for ( const list of lists ) {
        const listElem = listTemplate.content.cloneNode(true);
        const sourceElem = qs$(listElem, '.filterListSource');
        sourceElem.href += encodeURIComponent(list.assetKey);
        sourceElem.append(i18n.patchUnicodeFlags(list.title));
        if ( typeof list.supportURL === 'string' && list.supportURL !== '' ) {
            const supportElem = qs$(listElem, '.filterListSupport');
            dom.attr(supportElem, 'href', list.supportURL);
            dom.cl.remove(supportElem, 'hidden');
        }
        parent.append(separator, listElem);
        separator = '\u00A0\u2022\u00A0';
    }
    faIconsInit(whyExtra);
    qs$('#why .why').after(whyExtra);
});

/******************************************************************************/
