# Components

### Power Button (signature)
The one hero: an 88px teal circle under the header that toggles protection, with a status line below it. Its states, the site pill and the blocked count are in [Popup status](popup-status.md).

### Strength Control
Purgis Lite has a two-way segmented control (Basic, Optimal) with a hint and a permission note; "Off" belongs to the power button. Purgis (MV2) has per-site switches in a closed "Fine-tune this site" disclosure. States, keyboard use and stored values are in [Strength control](strength-control.md).

### Tool Strip
One row of equal-width tools, at least 64px wide (so four fit even beside a vertical scrollbar) and 56px tall, each an icon over a 12px caption. They wrap to a second row rather than squeeze when the captions are long (five tools in MV3, or a long translation). They have no fill at rest and a Hover fill on hover. Tools appear only where they work. In MV2, with protection off or on a page Purgis does not work on, Pick, Zap and Report are hidden and only the logger is left. In MV3 the whole strip is hidden on pages that are not http(s), and stays when protection is off. Both editions use the same short captions: Pick, Zap and Report, plus Logger in MV2 and Undo pick and Rules in MV3 when available. Settings is not a tool: it is the cog icon button in the header.

### Popup Tabs
"This site", "Filter lists" and "Settings" sit below the header in both editions, and the popup always opens on the first. Tab behaviour and the two other tabs are in [Popup tabs](popup-tabs.md).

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
