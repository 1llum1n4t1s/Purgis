# Components

### Power Button (signature)
The one hero. It is an 88px teal circle with a 36px power glyph in Teal Ink and an 8px Teal Halo ring, centred under the header, with the status line in Teal Text below it. When protection is off it turns Well-coloured with a Resting Grey glyph and no ring, the status line turns muted, and hover lifts it to Hover. Pressing it scales it to 0.96. Background, ring and scale ease over 200 to 250ms. The status line is a polite live region, so screen readers hear the change.

### Site Pill
The current host name in a fully rounded Surface pill with a hairline border, 14px/600, centred and ellipsized. The registrable domain is set in 700.

### Strength Control
One panel with a 12px/600 muted title, the control and a 12px muted hint.
- **MV3 (Purgis Lite):** a three-way segmented control (Basic, Optimal, Complete) on a Well track with 3px padding. The selected segment is a raised Segment Thumb with the Lift shadow and Teal Text. "Off" is not a fourth segment: the power button sets it. It behaves as a radio group: only the selected segment (or the first, when off) is a Tab stop, and arrow keys, Home and End move and apply the selection.
- **MV2 (Purgis):** five per-site switches (popups, large media, cosmetic filtering, remote fonts, JavaScript). Each is a 36px row with an icon, a caption and a 34 by 20px pill track. The track is Resting Grey when off and Purgis Teal when on, and the icon of an active switch turns Teal Text. Count badges sit on the icons. When protection is off, the whole list dims.

### Tool Strip
One row of equal-width tools, 56px tall, each an icon over a 12px caption. They have no fill at rest and a Hover fill on hover. Tools appear only where they work. Both editions use the same short captions: Pick, Zap and Report, plus Logger in MV2 and Undo pick and Rules in MV3 when available. Settings is not a tool: it is the cog icon button in the header.

### Stats Line (MV2 only)
One secondary row under the switches. Each stat is a 14px/600 tabular value over a 12px muted caption, side by side. MV3 shows no counts.

### Icon Button
A 34px square with 8px corners and a Muted Ink glyph. It takes a Hover fill and ink on hover. In MV2, the save, revert and reload rule buttons beside the power button use the same shape on Surface with a hairline border, and they appear only when needed.

### Block Page
One centred Lift card holding:
- a 72px Teal Halo warning badge
- the 17px headline
- the blocked URL and the matching filter in mono on Well
- the filter list, and the option not to warn again
- an action row above a hairline divider

**"Back" is the primary button** (Deep Teal, 40px, 8px corners, 600 weight) and leads the row. **"Proceed" is subdued** (the neutral Hover-coloured button) and sits at the far end. Both stack full-width on mobile. MV2 (`document-blocked.html`) and MV3 (`strictblock.html`) share this one stylesheet.

### Dashboard Tabs
A full-width Surface strip with a hairline bottom border. Tabs are 48px tall, 14px/600 and Muted Ink. Hover adds a hairline underline and ink. The selected tab has a 2px Purgis Teal underline and Teal Text. The strip has the same shape in both editions.

### Mode Card (MV3 settings)
A Surface card with 12px corners and a hairline border, holding a radio, a mode slider and a muted description. Hover darkens the border to Muted Ink. The checked card takes a Purgis Teal border with a matching 1px ring.

### Inputs
Selects and text, number, search and URL inputs on Surface with a hairline border, 30px minimum height, 8px side padding and the page font.

### Focus
Keyboard focus shows a 2px solid Focus outline offset by 2px. It applies to every element on pages that load `purgis-theme.css` (dashboards and block pages), and to buttons in the popups.

