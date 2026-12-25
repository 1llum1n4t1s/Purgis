# Popup Status

The site name, the power button and the blocked count at the top of the popup in both editions. Other parts are in [Components](components.md).

## Power Button (signature)
The one hero. It is an 88px teal circle with a 36px power glyph in Teal Ink and an 8px Teal Halo ring, centred under the header, with the status line in Teal Text below it. When protection is off it turns Well-coloured with a Resting Grey glyph, the halo gives way to a 2px inset Strong Hairline ring, the status line turns muted, and hover lifts it to Hover. Pressing it scales it to 0.96. Background, ring and scale ease over 200 to 250ms. The status line is a polite live region, so screen readers hear the change, and the button is a toggle with `aria-pressed` and a fixed accessible name. On pages Purgis does not work on (a new tab, the browser's own pages) the button is disabled and the status says so, rather than claiming protection is off.

## Site Pill
The current host name in a fully rounded Surface pill with a hairline border, 14px/600, centred. The registrable domain is set in 700 and is never cut: a long host is ellipsized on the subdomain side. MV3 has no public suffix list, so it guesses the registrable domain from the last labels, for display only.

## Blocked Count
One centred 12px Muted Ink line with tabular numerals under the power status, in both editions: the number of requests blocked on this page. In MV3, `popup.js` reads it from the per-tab toolbar badge the browser keeps, so Purgis Lite needs no counter of its own; the line is hidden when the toolbar count setting is off. In MV2 it carries the percentage too and is shown by default. It is hidden when protection is off and on pages Purgis does not work on.
