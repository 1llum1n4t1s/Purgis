# Popup Status

The site name, the power button and the blocked count at the top of the popup in both editions. Other parts are in [Components](components.md).

## Power Button (signature)
The one hero. It is an 88px teal circle with a 36px power glyph in Teal Ink and an 8px Teal Halo ring, centred under the header, with the status line in Teal Text below it. When protection is off it turns Well-coloured with a Resting Grey glyph, the halo gives way to a 2px inset Strong Hairline ring, the status line turns muted, and hover lifts it to Hover. Pressing it scales it to 0.96. Background, ring and scale ease over 200 to 250ms. The status line is a polite live region, so screen readers hear the change, and the button is a toggle with `aria-pressed` and a fixed accessible name. On pages Purgis does not work on (a new tab, the browser's own pages) the button is disabled and the status says so, rather than claiming protection is off.

## Site Pill
The current host name in a fully rounded Surface pill with a hairline border, 14px/600, centred. The registrable domain is set in 700 and is never cut: a long host is ellipsized on the subdomain side. MV3 has no public suffix list, so it guesses the registrable domain from the last labels, for display only.

## Blocked Count
One centred 12px Muted Ink line with tabular numerals under the power status, in both editions: the number of requests blocked on this page. In MV3, `popup.js` reads it from the per-tab toolbar badge the browser keeps, so this line needs no counter of its own; it is hidden when the toolbar count setting is off. In MV2 it carries the percentage too and is shown by default. It is hidden when protection is off and on pages Purgis does not work on.

## Total
A card under the tool strip in both editions with two figures over all sites: the requests blocked so far and the data saved, each a 17px/600 tabular value over a 12px muted caption. It is one row on purpose, without a title: the MV3 popup must stay within the 600px the browser allows. It is hidden at zero, and does not depend on the current page, on protection being off or on the toolbar count setting. In MV2 an administrator hides it by disabling the statistics (`requestStatsDisabled` or the statistics section), and the tooltip of the count carries the percentage.

- **Data saved is an estimate**, always shown with "≈" and two digits: what was blocked was never downloaded, so its size is unknown. It is the count times one constant in `src/js/shared/popup-total.js`, where its measurement is described. Raise it only with a new measurement.
- **Counting in MV3** (`block-stats.js`): the browser remembers matched rules for 5 minutes only, so an alarm reads them every 4 minutes, and the popup when it opens. Up to 4 minutes are lost when the browser is closed or the clock is set back. Only rules that prevent a download count (`rulesets/countable-rules.json`, made at build time by `tools/mv3-countable-rules.mjs`). Private windows are included, as the browser does not tell them apart once a page is closed. The card is hidden where the browser lacks the API (Firefox) or behaves differently (Safari).
