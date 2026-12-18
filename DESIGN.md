---
name: Purgis
description: A wide-spectrum content blocker whose screens answer one question at a glance, is this site protected and how hard.
colors:
  ground: "#f4f7f7"
  ground-dark: "#16181c"
  surface: "#ffffff"
  surface-dark: "#212429"
  well: "#e9efee"
  well-dark: "#2a2e34"
  hover: "#dfe7e6"
  hover-dark: "#343941"
  segment-thumb: "#ffffff"
  segment-thumb-dark: "#3d434c"
  ink: "#142322"
  ink-dark: "#f1f3f4"
  ink-muted: "#4f6260"
  ink-muted-dark: "#a5adb3"
  hairline: "rgba(20, 35, 34, 0.12)"
  hairline-dark: "rgba(255, 255, 255, 0.10)"
  teal: "#0f8f86"
  teal-dark: "#2bb3a8"
  teal-text: "#0a756e"
  teal-text-dark: "#4cc9be"
  teal-ink: "#ffffff"
  teal-ink-dark: "#062320"
  teal-halo: "#d8efec"
  teal-halo-dark: "rgba(43, 179, 168, 0.16)"
  teal-deep: "#0d6e67"
  teal-deep-dark: "#4cc9be"
  off-grey: "#7c8987"
  off-grey-dark: "#6c747b"
  focus: "#0f8f86"
  focus-dark: "#4cc9be"
typography:
  headline:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.5
  title:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  numeral:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    fontFeature: "\"tnum\""
  label:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.5
  small:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "\"Yu Gothic UI\", \"Hiragino Sans\", \"Hiragino Kaku Gothic ProN\", \"Meiryo\", system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.3
  mono:
    fontFamily: "ui-monospace, \"Cascadia Mono\", Consolas, monospace"
rounded:
  radius: "12px"
  radius-sm: "8px"
  pill: "999px"
  circle: "50%"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "24px"
components:
  power-button:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.teal-ink}"
    rounded: "{rounded.circle}"
    size: "88px"
  power-button-off:
    backgroundColor: "{colors.well}"
    textColor: "{colors.off-grey}"
    rounded: "{rounded.circle}"
    size: "88px"
  power-button-off-hover:
    backgroundColor: "{colors.hover}"
  power-status:
    textColor: "{colors.teal-text}"
    typography: "{typography.title}"
  power-status-off:
    textColor: "{colors.ink-muted}"
  site-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    padding: "5px 12px"
  icon-button:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.radius-sm}"
    size: "34px"
  icon-button-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.ink}"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.radius}"
    padding: "12px 16px 16px"
  panel-title:
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
  segmented:
    backgroundColor: "{colors.well}"
    rounded: "{rounded.radius-sm}"
    padding: "3px"
  segmented-option:
    textColor: "{colors.ink-muted}"
    typography: "{typography.title}"
    height: "34px"
    padding: "4px 8px"
  segmented-option-selected:
    backgroundColor: "{colors.segment-thumb}"
    textColor: "{colors.teal-text}"
  tool:
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.radius-sm}"
    height: "56px"
    padding: "8px 4px"
  tool-hover:
    backgroundColor: "{colors.hover}"
  site-switch:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.radius-sm}"
    height: "36px"
    padding: "4px 8px"
  toggle:
    backgroundColor: "{colors.off-grey}"
    rounded: "{rounded.pill}"
    width: "34px"
    height: "20px"
  toggle-on:
    backgroundColor: "{colors.teal}"
  stat-value:
    textColor: "{colors.ink}"
    typography: "{typography.numeral}"
  stat-caption:
    textColor: "{colors.ink-muted}"
    typography: "{typography.small}"
  blocked-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.radius}"
    padding: "24px"
    width: "640px"
  warning-badge:
    backgroundColor: "{colors.teal-halo}"
    textColor: "{colors.teal-text}"
    rounded: "{rounded.circle}"
    size: "72px"
  button-primary:
    backgroundColor: "{colors.teal-deep}"
    textColor: "{colors.surface}"
    typography: "{typography.title}"
    rounded: "{rounded.radius-sm}"
    height: "40px"
    padding: "0 16px"
  button-primary-dark:
    backgroundColor: "{colors.teal-deep-dark}"
    textColor: "{colors.surface-dark}"
  button-subdued:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.radius-sm}"
    height: "40px"
    padding: "0 16px"
  dashboard-tab:
    textColor: "{colors.ink-muted}"
    typography: "{typography.title}"
    height: "48px"
    padding: "2px 12px 0"
  dashboard-tab-hover:
    textColor: "{colors.ink}"
  dashboard-tab-selected:
    textColor: "{colors.teal-text}"
  mode-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.radius}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    height: "30px"
    padding: "2px 8px"
---

# Design System: Purgis

## Overview

**Creative North Star: "The Quiet Switch"**

Purgis looks like the familiar ad-blocker, done carefully. Every surface answers one question first, whether Purgis is protecting this site and how hard, and answers it with one large control rather than a panel of numbers. The popup leads with the site name, then a big round power button in teal (grey when off), then the strength control, then one quiet row of tools. Everything else sits one deliberate step away in the dashboard.

The world is deliberately the category standard: a near-white, faintly teal-tinted ground in light mode and a dark slate ground in dark mode, both following the OS. Surfaces are calm and flat, one card level deep, with 12px corners and hairline borders. A single brand teal carries meaning, and the type is the system's Japanese UI sans with no display face. It must hold its own next to Ghostery, AdGuard and Bitwarden on craft, without borrowing their looks.

The system rejects the uBlock Origin dashboard-in-a-popup, with its rows of counts and buttons that leave the user unsure where to look. It also rejects per-category pie and donut charts, decoration that competes with the on/off state, and orange as a brand colour.

**Key Characteristics:**
- One hero control per surface: the power button in the popup, the safe "Back" button on block pages.
- Teal means on: one accent, reserved for state, links and the primary action.
- Flat, one-level cards with 12px corners, hairline borders and tonal wells inside.
- One system Japanese UI sans, three sizes (12, 14, 17px), hierarchy by weight.
- OS light and dark, both fully specified for every colour.
- The same layout, words and captions in both editions (Purgis and Purgis Lite).

## Colors

A cool, faintly green-tinted neutral range with one teal accent; every colour has a light value and a `-dark` sibling applied under `:root.dark`.

### Primary
- **Purgis Teal** (#0f8f86 / dark #2bb3a8): the fill of anything that is on. It colours the power button when protection is active, the on track of a site switch, the underline of the selected dashboard tab and the border of the selected filtering-mode card.
- **Teal Text** (#0a756e / dark #4cc9be): teal for words and small glyphs. It is used for the power status line ("Purgis is on for this site"), the selected segment label, the icon of an active site switch, the selected tab label and the warning glyph on block pages.
- **Teal Ink** (#ffffff / dark #062320): the glyph colour on a Purgis Teal fill (the power icon).
- **Teal Halo** (#d8efec / dark rgba(43, 179, 168, 0.16)): the soft 8px ring around the power button when on, the disc behind the block-page warning glyph and the text selection colour.
- **Deep Teal** (#0d6e67 / dark #4cc9be): the filled-control teal that upstream screens receive through the bridge ramp (`--primary-40` in light, `--primary-70` in dark). It fills the block page's "Back" button and the dashboard's checkboxes and mode sliders, and carries `surface` ink (white in light, #212429 in dark). Links on upstream screens use the same ramp step. A custom accent the user picks in settings replaces this ramp, but not the `--p-*` teals.

### Neutral
- **Mist Ground** (#f4f7f7 / dark Slate Ground #16181c): the page and popup background.
- **Surface** (#ffffff / dark #212429): cards, panels, the site pill, inputs and the dashboard tab strip.
- **Well** (#e9efee / dark #2a2e34): sunken areas inside a card, such as the segmented track, the URL and filter wells on block pages, and the off power button.
- **Hover** (#dfe7e6 / dark #343941): the hover fill of tools, icon buttons and switches, and the surface of neutral (non-preferred) buttons.
- **Segment Thumb** (#ffffff / dark #3d434c): the raised thumb of the selected segment.
- **Pine Ink** (#142322 / dark #f1f3f4): primary text.
- **Muted Ink** (#4f6260 / dark #a5adb3): panel titles, hints, captions of numbers, idle tabs and idle icon buttons.
- **Hairline** (rgba(20, 35, 34, 0.12) / dark rgba(255, 255, 255, 0.10)): every 1px border and divider.
- **Resting Grey** (#7c8987 / dark #6c747b): the off state, used for the power glyph when protection is off and for the track of an off switch.
- **Focus** (#0f8f86 / dark #4cc9be): the keyboard focus outline.

### Named Rules
**The Teal Means On Rule.** Teal marks state and action and nothing else: on, selected, the one primary action and links, plus the warning badge that identifies a Purgis block page. Idle, informational and decorative elements stay neutral, and switching protection off turns the hero grey.

**The Text Teal Rule.** Words and small glyphs in teal always use Teal Text (#0a756e light / #4cc9be dark). Purgis Teal (#0f8f86) is a fill tone for shapes, and Deep Teal fills buttons that carry text.

**The Both Modes Rule.** No colour ships without its `-dark` sibling. A screen follows the OS preference through the `.light` and `.dark` classes that `theme.js` sets on the root element.

## Typography

**UI Font:** "Yu Gothic UI", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Meiryo", system-ui, sans-serif. It is the operating system's own Japanese UI sans, so it is bundled-free, crisp at small sizes and written for Japanese first.
**Mono Font:** ui-monospace, "Cascadia Mono", Consolas, monospace. It is used only for URLs and filter text on block pages.

### Hierarchy
- **Headline** (700, 17px, 1.5): the one-sentence lead on a block page ("Purgis has prevented the following page from loading:").
- **Title** (600, 14px, 1.5): the site pill, the power status line, segment labels, dashboard tabs and button labels.
- **Body** (400, 14px, 1.5): running text and site-switch captions. 14px is the popup base size, and MV2 lets the user override it with its popup font-size setting.
- **Numeral** (600, 14px, tabular numerals): changing counts in the MV2 stats line, so digits do not jitter. The count badges on switch icons use the same tabular numerals at 9px.
- **Label** (600, 12px, 1.5): panel titles that name the control below them.
- **Small** (400, 12px, 1.5): hints under a control, captions of numbers and the version line.
- **Caption** (400, 12px, 1.3): the short captions under tool icons.

### Named Rules
**The One Family Rule.** One family at three text sizes (12, 14, 17px), with 9px reserved for count badges. Hierarchy comes from weight (400, 600, 700) and colour (ink against muted ink), never from a display face or remote font.

## Layout

The popup is a single 340px column in both editions. The header holds the icon, the site pill and a cog button, with 12px gaps and 12px by 16px padding. The main column stacks the power area, one panel and the tool strip with 12px gaps and 16px side padding. The MV3 popup fits without scrolling. The MV2 popup keeps the header, power button and status sticky at the top. Its "More" and "Less" buttons reveal the stats, version and the power-user firewall pane, which opens beside the 340px column.

Spacing follows a 4px base: 4, 8, 12, 16 and 24px (`--p-space-1` to `--p-space-5`). Gaps between siblings are mostly 12px. Card padding is 12 to 16px in the popup and 24px on block pages (16px on mobile).

Dashboard pages use a centred content column of `min(640px, 100%)`. The tab strip spans the full width while its tabs align with the content column. Block pages centre one card of `min(100%, 640px)` with top padding of `clamp(16px, 8vh, 72px)`. The MV3 settings mode cards sit three across and stack to one column at 480px and below. Touch devices get the upstream `:root.mobile` adjustments.

## Elevation & Depth

Popups and dashboards are flat. Panels are separated by a surface tone and a hairline border, not by shadows. Depth is limited to the two tokens below, plus two small cues: the knob of an MV2 switch has a small drop shadow, and the checked mode card has a 1px teal ring.

**Shadow Vocabulary**
- **Lift** (`0 1px 2px rgba(20, 35, 34, 0.06), 0 4px 12px rgba(20, 35, 34, 0.06)`; dark `0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 16px rgba(0, 0, 0, 0.25)`): the block-page card and the selected segment thumb.
- **Halo** (`0 0 0 8px` Teal Halo): the ring around the power button when it is on. It fades to transparent when off.

### Named Rules
**The One Card Rule.** Cards are one level deep: a panel, a block-page card or a mode card never sits inside another card. Grouping inside a card uses tonal wells (Well colour, 8px corners), not bordered boxes. The one exception is the URL breakdown on block pages, which hangs from its well as a single shape.

## Shapes

- **Cards and panels:** 12px corners (`--p-radius`) with a 1px hairline border.
- **Controls:** 8px corners (`--p-radius-sm`) on tools, icon buttons, switches, wells, segmented tracks and block-page buttons. Segments inside a track and dashboard inputs currently use a 6px corner, a literal value outside the token scale.
- **Pills:** fully rounded (999px) for the site pill, switch tracks and count badges.
- **Circles:** the power button (88px) and the block-page warning badge (72px, 56px on mobile).
- **Tabs:** square, marked by a 2px bottom border instead of a fill.

## Components

### Power Button (signature)
The one hero. It is an 88px teal circle with a 36px power glyph in Teal Ink and an 8px Teal Halo ring, centred under the header, with the status line in Teal Text below it. When protection is off it turns Well-coloured with a Resting Grey glyph and no ring, the status line turns muted, and hover lifts it to Hover. Pressing it scales it to 0.96. Background, ring and scale ease over 200 to 250ms. The status line is a polite live region, so screen readers hear the change.

### Site Pill
The current host name in a fully rounded Surface pill with a hairline border, 14px/600, centred and ellipsized. The registrable domain is set in 700.

### Strength Control
One panel with a 12px/600 muted title, the control and a 12px muted hint.
- **MV3 (Purgis Lite):** a three-way segmented control (Basic, Optimal, Complete) on a Well track with 3px padding. The selected segment is a raised Segment Thumb with the Lift shadow and Teal Text. "Off" is not a fourth segment: the power button sets it.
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

## Do's and Don'ts

### Do:
- **Do** give each surface one hero answer: the 88px power button in the popup, and the "Back" button on block pages.
- **Do** take every colour, radius, space and font from `src/css/purgis-tokens.css` (`--p-*`). Dashboards and block pages receive the same values through `src/css/purgis-theme.css`, which maps the upstream theme variables and the teal `--primary-*` ramp. The popups load only the tokens, so upstream variables there are not bridged.
- **Do** define a light value and a `-dark` sibling for every new colour.
- **Do** keep the tool strip to one row of icon-over-caption tools with the same short captions in both editions.
- **Do** keep counts, where an edition has them, in one secondary line of 14px/600 tabular values over 12px muted captions.
- **Do** make the safe action primary on block pages: "Back" in Deep Teal leads, and "Proceed" stays on the neutral button surface at the far end.
- **Do** use the same concepts, words and layout in Purgis and Purgis Lite, and differ only where the engines differ (MV3 segmented strength against MV2 per-site switches and stats).
- **Do** add new Purgis strings to `src/_locales/*/messages.json` before the `"dummy"` entry.
- **Do** keep layouts loose enough for longer translations: equal-width tools shrink with `minmax(0, 1fr)`, and the site pill ellipsizes.

### Don't:
- **Don't** put a dashboard in the popup: no rows of numbers and buttons like uBlock Origin's popup.
- **Don't** add per-category pie or donut charts, or per-category counts. Neither edition has that data.
- **Don't** use teal for idle or decorative elements or for plain information that is not a link, and don't introduce a second brand accent (orange is not part of the identity).
- **Don't** nest a card inside a card. Group with wells instead.
- **Don't** load remote fonts or add a display face. Use the system UI stack only.
- **Don't** claim Purgis is lighter or faster, or show speed or memory numbers, until they are measured.
