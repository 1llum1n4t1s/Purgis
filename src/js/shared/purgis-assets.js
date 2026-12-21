/*******************************************************************************

    Purgis - a comprehensive, efficient content blocker
    Copyright (C) 2026-present Purgis contributors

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

*/

// Filter lists which Purgis offers in addition to the stock ones. They are
// downloaded when selected, in both editions.
//
// MV2: the `assets.json` of uBlock Origin is replaced by the upstream one
// whenever it updates, so the lists added here are merged to the registry each
// time it is loaded or updated.
//
// MV3: the lists are imported lists (the URL is the ruleset id) presented with
// the stock ones, see `ruleset-manager.js`. A static ruleset would have to be
// part of the package.
//
// None of them is enabled by default. They carry no `lang` either, which would
// have them enabled on first use for the users of that language.

const adguard = 'https://filters.adtidy.org/extension/ublock/filters';
const adguardSupport = 'https://github.com/AdguardTeam/AdguardFilters#adguard-filters';

export const purgisAssets = {
    // Same as in the upstream 'assets.json', which the MV3 edition lacks
    'adguard-generic': {
        content: 'filters',
        group: 'ads',
        off: true,
        title: 'AdGuard – Ads',
        tags: 'ads',
        contentURL: `${adguard}/2_without_easylist.txt`,
        supportURL: adguardSupport,
    },
    'adguard-search-ads': {
        content: 'filters',
        group: 'ads',
        off: true,
        title: 'AdGuard – Search Ads and Self-Promotion',
        tags: 'ads',
        contentURL: `${adguard}/10.txt`,
        supportURL: adguardSupport,
    },
    // Also the same as upstream (without its sub groups)
    'adguard-cookies': {
        content: 'filters',
        group: 'annoyances',
        off: true,
        title: 'AdGuard – Cookie Notices',
        tags: 'annoyances cookies',
        contentURL: `${adguard}/18.txt`,
        supportURL: adguardSupport,
    },
    'adguard-popup-overlays': {
        content: 'filters',
        group: 'annoyances',
        off: true,
        title: 'AdGuard – Popup Overlays',
        tags: 'annoyances',
        contentURL: `${adguard}/19.txt`,
        supportURL: adguardSupport,
    },
    'adguard-mobile-app-banners': {
        content: 'filters',
        group: 'annoyances',
        off: true,
        title: 'AdGuard – Mobile App Banners',
        tags: 'annoyances mobile',
        contentURL: `${adguard}/20.txt`,
        supportURL: adguardSupport,
    },
    'adguard-other-annoyances': {
        content: 'filters',
        group: 'annoyances',
        off: true,
        title: 'AdGuard – Other Annoyances',
        tags: 'annoyances',
        contentURL: `${adguard}/21.txt`,
        supportURL: adguardSupport,
    },
    'adguard-widgets': {
        content: 'filters',
        group: 'annoyances',
        off: true,
        title: 'AdGuard – Widgets',
        tags: 'annoyances',
        contentURL: `${adguard}/22.txt`,
        supportURL: adguardSupport,
    },
    'adguard-social': {
        content: 'filters',
        group: 'annoyances',
        off: true,
        title: 'AdGuard – Social Widgets',
        tags: 'annoyances social',
        contentURL: `${adguard}/4.txt`,
        supportURL: adguardSupport,
    },
    'fanboy-thirdparty_social': {
        content: 'filters',
        group: 'annoyances',
        off: true,
        title: 'Fanboy – Anti-Facebook',
        tags: 'privacy',
        contentURL: 'https://secure.fanboy.co.nz/fanboy-antifacebook.txt',
        supportURL: 'https://github.com/ryanbr/fanboy-adblock/issues',
    },
    'curben-phishing': {
        content: 'filters',
        group: 'malware',
        off: true,
        title: 'Phishing URL Blocklist',
        contentURL: 'https://malware-filter.gitlab.io/phishing-filter/phishing-filter-agh.txt',
        supportURL: 'https://gitlab.com/malware-filter/phishing-filter#phishing-url-blocklist',
    },
    'dpollock-0': {
        content: 'filters',
        group: 'multipurpose',
        off: true,
        title: 'Dan Pollock’s hosts file',
        tags: 'ads privacy security',
        updateAfter: 13,
        contentURL: 'https://someonewhocares.org/hosts/hosts',
        supportURL: 'https://someonewhocares.org/hosts/',
    },
    // Not in the upstream 'assets.json'
    'adguard-tracking-protection': {
        content: 'filters',
        group: 'privacy',
        off: true,
        title: 'AdGuard – Tracking Protection',
        tags: 'privacy',
        contentURL: `${adguard}/3_optimized.txt`,
        supportURL: adguardSupport,
    },
    'legitimate-url-shortener': {
        content: 'filters',
        group: 'privacy',
        off: true,
        title: 'Legitimate URL Shortener',
        // The list turns itself off in MV3 ('!#if !ext_ubol')
        mv3: false,
        tags: 'privacy',
        contentURL: 'https://raw.githubusercontent.com/DandelionSprout/adfilt/master/LegitimateURLShortener.txt',
        supportURL: 'https://github.com/DandelionSprout/adfilt',
    },
    'dandelion-annoyances': {
        content: 'filters',
        group: 'annoyances',
        off: true,
        title: 'Dandelion Sprout’s Annoyances List',
        tags: 'annoyances',
        contentURL: 'https://raw.githubusercontent.com/DandelionSprout/adfilt/master/AnnoyancesList',
        supportURL: 'https://github.com/DandelionSprout/adfilt',
    },
    'durablenapkin-scam': {
        content: 'filters',
        group: 'malware',
        off: true,
        title: 'Scam Blocklist by DurableNapkin',
        tags: 'security',
        contentURL: 'https://raw.githubusercontent.com/durablenapkin/scamblocklist/master/adguard.txt',
        supportURL: 'https://github.com/durablenapkin/scamblocklist',
    },
    'jpn-jpf-plus': {
        content: 'filters',
        group: 'regions',
        off: true,
        title: '🇯🇵jp: AdGuard Japanese filter Plus',
        tags: 'ads japanese 日本語',
        contentURL: 'https://yuki2718.github.io/adblock2/japanese/jpf-plus.txt',
        supportURL: 'https://github.com/Yuki2718/adblock2',
    },
    'jpn-mochi': {
        content: 'filters',
        group: 'regions',
        off: true,
        title: '🇯🇵jp: もちフィルタ',
        tags: 'ads japanese 日本語',
        contentURL: 'https://raw.githubusercontent.com/eEIi0A5L/adblock_filter/master/mochi_filter.txt',
        supportURL: 'https://eeii0a5l.github.io/mochifilter_homepage/mochi.html',
    },
    'jpn-tamago': {
        content: 'filters',
        group: 'regions',
        off: true,
        title: '🇯🇵jp: たまごフィルタ (mobile)',
        tags: 'ads japanese 日本語',
        contentURL: 'https://raw.githubusercontent.com/eEIi0A5L/adblock_filter/master/tamago_filter.txt',
        supportURL: 'https://eeii0a5l.github.io/mochifilter_homepage/tamago.html',
    },
    'jpn-tofukko': {
        content: 'filters',
        group: 'regions',
        off: true,
        title: '🇯🇵jp: 豆腐フィルタ',
        tags: 'ads japanese 日本語',
        contentURL: 'https://raw.githubusercontent.com/tofukko/filter/master/Adblock_Plus_list.txt',
        supportURL: 'https://github.com/tofukko/filter',
    },
    'jpn-kdroidwin': {
        content: 'filters',
        group: 'regions',
        off: true,
        title: '🇯🇵jp: uB-filter-by-kdroidwin',
        tags: 'ads japanese 日本語',
        contentURL: 'https://raw.githubusercontent.com/Kdroidwin/uB-filter-by-kdroidwin/refs/heads/main/uBlockorigin.txt',
        supportURL: 'https://github.com/Kdroidwin/uB-filter-by-kdroidwin',
    },
};
