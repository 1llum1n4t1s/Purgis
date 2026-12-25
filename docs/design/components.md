# Components

### Power Button (signature)
The one hero. It is an 88px teal circle with a 36px power glyph in Teal Ink and an 8px Teal Halo ring, centred under the header, with the status line in Teal Text below it. When protection is off it turns Well-coloured with a Resting Grey glyph, the halo gives way to a 2px inset Strong Hairline ring, the status line turns muted, and hover lifts it to Hover. Pressing it scales it to 0.96. Background, ring and scale ease over 200 to 250ms. The status line is a polite live region, so screen readers hear the change, and the button is a toggle with `aria-pressed` and a fixed accessible name. On pages Purgis does not work on (a new tab, the browser's own pages) the button is disabled and the status says so, rather than claiming protection is off.

### Site Pill
The current host name in a fully rounded Surface pill with a hairline border, 14px/600, centred. The registrable domain is set in 700 and is never cut: a long host is ellipsized on the subdomain side. MV3 has no public suffix list, so it guesses the registrable domain from the last labels, for display only.

### Strength Control
Purgis Lite has a two-way segmented control (Basic, Optimal) with a hint and a permission note; "Off" belongs to the power button. Purgis (MV2) has per-site switches in a closed "Fine-tune this site" disclosure. States, keyboard use and stored values are in [Strength control](strength-control.md).

### Tool Strip
One row of equal-width tools, at least 64px wide (so four fit even beside a vertical scrollbar) and 56px tall, each an icon over a 12px caption. They wrap to a second row rather than squeeze when the captions are long (five tools in MV3, or a long translation). They have no fill at rest and a Hover fill on hover. Tools appear only where they work. In MV2, with protection off or on a page Purgis does not work on, Pick, Zap and Report are hidden and only the logger is left. In MV3 the whole strip is hidden on pages that are not http(s), and stays when protection is off. Both editions use the same short captions: Pick, Zap and Report, plus Logger in MV2 and Undo pick and Rules in MV3 when available. Settings is not a tool: it is the cog icon button in the header.

### Blocked Count
One centred 12px Muted Ink line with tabular numerals under the power status, in both editions: the number of requests blocked on this page. In MV3, `popup.js` reads it from the per-tab toolbar badge the browser keeps, so Purgis Lite needs no counter of its own; the line is hidden when the toolbar count setting is off. In MV2 it carries the percentage too and is shown by default. It is hidden when protection is off and on pages Purgis does not work on.

### Popup Tabs
Three tabs below the header, in both editions: "This site", "Filter lists" and "Settings". The selected one has a 2px Accent underline and Accent text. The popup always opens on the first tab. The power button, the tools and the notices of the page are in the first tab; what applies to all sites is in the other two, which are also there on pages Purgis does not work on. The MV2 connection rules only show with the first tab. Arrow keys, Home and End move between the tabs. The row of tabs is hidden where the administrator disabled the dashboard. In both of the other tabs the rows scroll inside of one panel (316px), and the notes and the "Reload the page" notice come below it, so that no row moves under the pointer.

### Filter Lists Tab
A search field and one switch per list. The lists which are on come first without a heading, the others follow under the group names of the dashboard. A row stays where it is after it was switched, so that the next click does not land on another list.

A switch applies at once, with a small spinner until it is in effect, and falls back when it was refused. The page is not reloaded by itself, since several lists may be switched in a row. The background applies the changes one after the other, starting from what is on at that time (`setRulesetState` and `changeRulesets` in MV3, `setFilterListState` in MV2), so that neither quick clicks, a closed popup nor an open dashboard lose one. The user's own filters are not in it: they have their own page.

### Settings Tab
The settings of the dashboard which are a switch or a choice, under the same names and groups; the explanations are tooltips. A setting which can't be used says why below its row. What needs more room, a file or a warning stays in the dashboard, which the button at the bottom opens: site lists, backup, and in MV2 the accent colour and the defaults of the per-site switches.

### MV2 Popup Parts
The stats line, the "Statistics" and "Connection rules" section buttons, the reload and unsaved-changes notices, and the dynamic-filtering cells with their keyboard grid are in [MV2 popup parts](mv2-popup-parts.md).

### Text Button
A 32px-tall button on Well with a hairline border, 8px corners and a 12px/600 caption, optionally led by an icon. It is used wherever an action would otherwise be a bare icon or a text link: reload in both editions, save and revert in MV2.

### Icon Button
A 34px square with 8px corners and a Muted Ink glyph. It takes a Hover fill and ink on hover. It is for a single well-known action with a tooltip and an accessible name, such as the cog in the header; actions that change state are Text Buttons.

### Block Page
One centred Lift card, shared by both editions, that says what was blocked and why. "Back" is the primary button and "Proceed" is subdued. Contents and button rules are in [Block page](block-page.md).

### Dashboard Parts
The sidebar, page head, setting cards and rows, filter list cards, editor frame and MV3 mode cards are in [Dashboard components](../agents/dashboard-components.md). On/off settings are switches; filter lists keep checkboxes there, as their groups can be partly on.

### Inputs
Selects and text, number, search and URL inputs on Surface with a Strong Hairline border, 30px minimum height, 8px side padding and the page font.

### Focus
Keyboard focus shows a 2px solid Focus outline offset by 2px. It applies to every element on pages that load `purgis-theme.css` (dashboards and block pages), and to buttons in the popups.
