# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences with equal weight:

- **Everyday users** install Purgis and mostly leave it alone. They open the popup to see that it is working, turn blocking off for a site, or get past a block page.
- **Power users** (people who would otherwise use uBlock Origin) tune filter lists, write their own filters and rules, and use the logger and element picker.

The default view must serve the everyday user. Power-user controls stay available without getting in the everyday user's way.

## Product Purpose

Purgis is a wide-spectrum content blocker for browsers. It blocks ads, trackers, coin miners, popups, anti-blockers and malware sites, using the EasyList filter syntax and its extensions. Success means pages load cleaner and faster while the user rarely has to think about the extension.

## Positioning

Purgis is a fork of uBlock Origin that aims to be:

- **Lighter than uBlock Origin.** This is a goal, not a measured claim yet (see Evidence on Hand).
- **Easier to use.** Screens and wording are understandable without knowing filter syntax.
- **Made for Japanese-speaking users.** Japanese wording and the realities of Japanese sites come first, while the other locales stay supported.
- **One look across both editions.** The Chrome edition (MV3) and the Firefox edition (MV2) share the same appearance and interaction model.

## Operating Context

The UI lives inside the browser as extension surfaces:

- the toolbar popup, which is small and opened briefly while browsing
- the dashboard and settings pages
- the block pages that appear in place of a blocked site
- the element picker and zapper overlays drawn on top of web pages
- the logger and developer tools, for power users

The popup is used on whatever page the user is on. The pages behind it can be light or dark, so the popup must follow the OS light and dark preference.

## Capabilities and Constraints

There are two editions, built separately:

| Edition | Name | Browsers | Source |
| --- | --- | --- | --- |
| MV2 | Purgis | Firefox, Thunderbird, Opera | `src/`, `platform/` |
| MV3 | Purgis Lite | Chrome, Edge, Firefox, Safari | `platform/mv3/` |

The editions have different capabilities:

- MV2 has dynamic filtering, the logger, cloud storage and custom filter lists.
- MV3 has filtering modes per site, built on declarativeNetRequest.

Shared UI parts live in `src/js/shared/*.js` and the shared CSS files:

- `src/css/dashboard-base.css`
- `src/css/purgis-dashboard.css`
- `src/css/popup-common.css`
- `src/css/blocked-page-common.css`

Shared parts must not call extension APIs or send messages. Each edition's entry script does that. A browser cannot switch editions at runtime, so the two editions are built separately.

Fixed constraints:

- **Extension pages**: content security policy applies, no remote fonts or scripts, and everything is bundled.
- **Localization**: 70 or more locales through `_locales` and `data-i18n` attributes. Translated strings vary in length.
- **Compatibility**: internal identifiers kept for uBlock Origin compatibility (`µBlock`, `uBO`, the backup format, filter syntax names) are not renamed.
- **License**: GPL-3.0, inherited from uBlock Origin. Copyright headers stay.

## Brand Commitments

- **Name**: Purgis for the MV2 edition, Purgis Lite for the MV3 edition. The name is Latin-derived.
- **Icon**: a teal crystal icon in `src/img/icon_*.png`, with `-off` and `-loading` variants. The MV3 edition copies it at build time. Orange is not part of the identity.
- **Attribution**: the fork must keep crediting uBlock Origin. The default filter lists are third-party and keep their own licenses.
- **Readability reference**: the owner finds Ghostery's popup the easiest to read. It sets the bar for clarity, but Purgis does not copy Ghostery's look, layout or assets.
- **Visual direction**: the owner chose the category standard on purpose: the familiar ad-blocker popup (dark ground, a clear on/off control, the filtering strength as the hero), executed at full craft rather than an invented world. No per-category pie or donut charts: neither edition has per-category counts, and the owner does not want them. Quality bar: it must hold its own next to Ghostery, AdGuard and Bitwarden (craft level only; their looks are not copied).
- **Main failure to avoid**: too much information. A screen that shows rows of numbers and buttons, as uBlock Origin's popup does, so that the user cannot tell where to look, is the wrong result.

## Evidence on Hand

- **Assets**: the icon set in `src/img/`, and the existing localized strings in `src/_locales` and `platform/mv3/extension/_locales`.
- **Speed**: there is no benchmark yet showing that Purgis is lighter than uBlock Origin. Do not state speed or memory numbers in the UI or store copy until they are measured. The popup shows an estimate of the data saved, derived from a measurement and marked with "≈"; it is not a claim about speed.
- **Social proof**: there are no testimonials, user counts or press. Do not invent any.

## Product Principles

1. **Quiet by default.** The everyday user should see status and one obvious action, not a control panel.
2. **Depth on demand.** Power-user tools stay complete but sit one deliberate step away.
3. **One product, two engines.** The same concepts, words and layout in both editions. Differences appear only where the engines truly differ.
4. **Light in weight.** Every added script, image or font has to justify its cost in load time and memory.
5. **Japanese first, global always.** Wording is written well in Japanese first, and layouts survive longer translations.

## Accessibility & Inclusion

- Keyboard-operable popup and dashboard.
- Follows the OS light and dark preference.
- Works at the browser's zoom and font-size settings. MV2 also has its own popup font-size option.
- No required standard has been set yet.
