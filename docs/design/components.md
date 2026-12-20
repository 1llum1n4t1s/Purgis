# Components

### Power Button (signature)
The one hero. It is an 88px teal circle with a 36px power glyph in Teal Ink and an 8px Teal Halo ring, centred under the header, with the status line in Teal Text below it. When protection is off it turns Well-coloured with a Resting Grey glyph, the halo gives way to a 2px inset Strong Hairline ring, the status line turns muted, and hover lifts it to Hover. Pressing it scales it to 0.96. Background, ring and scale ease over 200 to 250ms. The status line is a polite live region, so screen readers hear the change, and the button is a toggle with `aria-pressed` and a fixed accessible name. On pages Purgis does not work on (a new tab, the browser's own pages) the button is disabled and the status says so, rather than claiming protection is off.

### Site Pill
The current host name in a fully rounded Surface pill with a hairline border, 14px/600, centred. The registrable domain is set in 700 and is never cut: a long host is ellipsized on the subdomain side. MV3 has no public suffix list, so it guesses the registrable domain from the last labels, for display only.

### Strength Control
- **MV3 (Purgis Lite):** one panel with a 12px/600 muted title and a two-way segmented control (Basic, Optimal) on a Well track with 3px padding. The selected segment is a raised Segment Thumb with the Lift shadow, a 2px Teal ring, Teal Text and a check mark, so the choice does not rest on colour alone. A 12px muted hint under the control says what the selected mode does ("Basic: stops ads and trackers, no permission needed"; "Optimal: also hides ads on the page, using the read permission for this site"). When the read permission for the site is still missing, the Optimal segment carries a lock mark and a note says that pressing it asks for the permission; the note changes if the browser refused it. A site already set to Complete shows no selected segment and the hint says it runs in Complete; pressing Optimal moves it to Optimal. "Off" is not a third segment: the power button sets it. Only the selected segment (the first, when off, and Optimal at Complete) is a Tab stop. Arrow keys, Home and End move the focus and Space or Enter applies it, because applying Optimal can open a browser permission dialog.
- **MV2 (Purgis):** the per-site switches sit in a closed disclosure ("Fine-tune this site", a bordered button row; it is closed every time the popup opens). Inside, "On by default" holds Hide ad spaces and "Block only when needed" holds Block pop-ups, Block large media, Block web fonts and Block JavaScript (with a note that some pages stop working). A switch is on when what its caption says is in effect. The stored `no-cosmetic-filtering` value means the opposite of "Hide ad spaces", so `popup-fenix.js` inverts that one for display only and the stored value stays compatible with upstream. Each is a 36px row with an icon, a caption, an optional 12px count and a 34 by 20px pill track. The track is Resting Grey when off and Purgis Teal when on, and the icon of an active switch turns Teal Text. A change to a switch is stored at once, whether it is made in the popup or with a keyboard command (toggle cosmetic filtering, toggle JavaScript); only the dynamic-filtering rules stay temporary until saved. The relax-blocking-mode command stays a temporary change as upstream does. When protection is off, the groups dim.

### Tool Strip
One row of equal-width tools, at least 72px wide and 56px tall, each an icon over a 12px caption. They wrap to a second row rather than squeeze when the captions are long (five tools in MV3, or a long translation). They have no fill at rest and a Hover fill on hover. Tools appear only where they work. Both editions use the same short captions: Pick, Zap and Report, plus Logger in MV2 and Undo pick and Rules in MV3 when available. Settings is not a tool: it is the cog icon button in the header.

### Blocked Count
One centred 12px Muted Ink line with tabular numerals under the power status, in both editions: the number of requests blocked on this page. In MV3, `popup.js` reads it from the per-tab toolbar badge the browser keeps, so Purgis Lite needs no counter of its own; the line is hidden when the toolbar count setting is off. In MV2 it carries the percentage too and is shown by default. It is hidden when protection is off and on pages Purgis does not work on.

### Stats Line (MV2 only)
One secondary row, opened by the "Statistics" button under the main column. Each stat is a 14px/600 tabular value over a 12px muted caption, side by side, followed by the version.

### Section Buttons (MV2 only)
Two text buttons side by side under the main column, "Statistics" and "Connection rules". Each opens or closes one section (the stats line, or the dynamic-filtering pane beside the column) and says which with `aria-expanded` and a turning chevron. A button is hidden when an administrator disabled or locked its section.

### Text Button
A 32px-tall button on Well with a hairline border, 8px corners and a 12px/600 caption, optionally led by an icon. It is used wherever an action would otherwise be a bare icon or a text link: reload, save and revert in MV2.

### Notice (MV2 only)
At the top of the scrolling column, not in the sticky part, so that two notices never eat the room for the content. A bordered Surface row with a 12px sentence and its Text Buttons, shown only when needed: "Reload the page to apply your changes" with Reload, and "These changes are not saved" with Save and Revert (for the temporary dynamic-filtering rules). The start-up warning is the same row in the Warning colours (`--p-warn-bg`, `--p-warn-ink`) with its own Reload button and a dismiss cross.

### Icon Button
A 34px square with 8px corners and a Muted Ink glyph. It takes a Hover fill and ink on hover. It is for a single well-known action with a tooltip and an accessible name, such as the cog in the header; actions that change state are Text Buttons.

### Dynamic-Filtering Cells (MV2 only)
The rule cells of the pane beside the column are tinted with the same tokens as the rest of the popup: Teal for allow, Danger for block and Well Hover for no-operation, soft when inherited and solid when set on that cell. The colour-blind setting keeps the upstream palette. The cells form one keyboard grid with a single tab stop: the arrow keys, Home and End move, and Enter or Space cycles the rule (none, block, no-operation, and allow in god mode), with Ctrl or Meta to make it permanent. Each cell's accessible name is the row, the scope (all sites, this site) and the rule. The filter button before the grid opens its six choices, which are one more tab stop moved with the arrow keys.

### Block Page
One centred Lift card holding:
- a 72px Teal Halo warning badge
- the 17px headline
- the blocked URL in mono on Well
- one plain-language sentence with the reason, naming the filter list when it is known
- in MV2, the matching filter and links to its lists, folded under "Technical details"
- the option not to warn again
- an action row above a hairline divider

**"Back" is the primary button** (Deep Teal, 40px, 8px corners, 600 weight) and leads the row; "Close" takes its place and style when there is no page to go back to. **"Proceed" is subdued** (the neutral Hover-coloured button) and sits at the far end. Both stack full-width on mobile. MV2 (`document-blocked.html`) and MV3 (`strictblock.html`) share this one stylesheet.

### Dashboard Parts
The sidebar, page head, setting cards and rows, filter list cards, editor frame and MV3 mode cards are in [Dashboard components](../agents/dashboard-components.md). On/off settings are switches; filter lists keep checkboxes.

### Inputs
Selects and text, number, search and URL inputs on Surface with a Strong Hairline border, 30px minimum height, 8px side padding and the page font.

### Focus
Keyboard focus shows a 2px solid Focus outline offset by 2px. It applies to every element on pages that load `purgis-theme.css` (dashboards and block pages), and to buttons in the popups.

