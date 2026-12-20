# Colors

A cool, faintly green-tinted neutral range with one teal accent; every colour has a light value and a `-dark` sibling applied under `:root.dark`.

### Primary
- **Purgis Teal** (#0f8f86 / dark #2bb3a8): the fill of anything that is on. It colours the power button when protection is active, the on track of a site switch, the strength meter and the border of the selected filtering-mode card.
- **Teal Text** (#0a756e / dark #4cc9be): teal for words and small glyphs. It is used for the power status line ("Purgis is on for this site"), the selected segment label, the icon of an active site switch, the current sidebar item and the warning glyph on block pages.
- **Teal Ink** (#ffffff / dark #062320): the glyph colour on a Purgis Teal fill (the power icon), and in dark mode the knob of a dashboard switch that is on.
- **Teal Halo** (#d8efec / dark rgba(43, 179, 168, 0.16)): the soft 8px ring around the power button when on, the disc behind the block-page warning glyph, the fill of the current sidebar item and the text selection colour.
- **Deep Teal** (#0d6e67 / dark #4cc9be): the filled-control teal that upstream screens receive through the bridge ramp (`--primary-40` in light, `--primary-70` in dark). It fills the block page's "Back" button and the dashboard's checkboxes and switches, and carries `surface` ink (white in light, #212429 in dark). Links on upstream screens use the same ramp step. A custom accent the user picks in settings replaces this ramp, but not the `--p-*` teals.

### Danger and Warning
- **Danger Red** (`--p-danger`, #c23a30 / dark #ef6a5f): the label and icon of the dashboard's reset buttons, which stay on Surface with a hairline border, error text, invalid entries, and the solid "block" cells of the MV2 dynamic-filtering pane. It warns about destructive actions, errors and blocking and is not a second accent.
- **Danger Soft** (`--p-danger-soft`, #f6dcd9 / dark rgba(239, 106, 95, 0.2)): the fill of a "block" cell whose rule is inherited.
- **Warning** (`--p-warn`, #b45309 / dark #fbbf24): warning icons on dashboards, through upstream's `--info2-ink`. `purgis-theme.css` maps the four `--info*-ink` variables onto tokens so that these glyphs keep at least 3:1 in both modes.
- **Warning Ground and Ink** (`--p-warn-bg`, #fde68a / dark #4b3d12; `--p-warn-ink`, #3b2f05 / dark #fde9a6): the start-up warning row of the MV2 popup.

### Neutral
- **Mist Ground** (#f4f7f7 / dark Slate Ground #16181c): the page and popup background.
- **Surface** (#ffffff / dark #212429): cards, panels, the site pill, inputs and the dashboard sidebar.
- **Well** (#e9efee / dark #2a2e34): sunken areas inside a card, such as the segmented track, the URL and filter wells on block pages, and the off power button.
- **Hover** (#dfe7e6 / dark #343941): the hover fill of tools, icon buttons and switches, and the surface of neutral (non-preferred) buttons.
- **Segment Thumb** (#ffffff / dark #3d434c): the raised thumb of the selected segment.
- **Pine Ink** (#142322 / dark #f1f3f4): primary text.
- **Muted Ink** (#4f6260 / dark #a5adb3): panel titles, hints, captions of numbers, idle sidebar items and idle icon buttons.
- **Hairline** (rgba(20, 35, 34, 0.12) / dark rgba(255, 255, 255, 0.10)): the 1px borders of cards and panels, and dividers.
- **Resting Grey** (#7c8987 / dark #808990): the off state, used for the power glyph when protection is off and for the track of an off switch.
- **Strong Hairline** (`--p-line-strong`, rgba(20, 35, 34, 0.5) / dark rgba(255, 255, 255, 0.42)): the border of text inputs and the ring of a power button that is off, so the edge reaches 3:1 against its ground. Cards and dividers keep the plain Hairline.
- **Focus** (#0f8f86 / dark #4cc9be): the keyboard focus outline.

### Named Rules
**The Teal Means On Rule.** Teal marks state and action and nothing else: on, selected, the one primary action and links, plus the warning badge that identifies a Purgis block page. Idle, informational and decorative elements stay neutral, and switching protection off turns the hero grey.

**The Text Teal Rule.** Words and small glyphs in teal always use Teal Text (#0a756e light / #4cc9be dark). Purgis Teal (#0f8f86) is a fill tone for shapes, and Deep Teal fills buttons that carry text.

**The Both Modes Rule.** No colour ships without its `-dark` sibling. A screen follows the OS preference through the `.light` and `.dark` classes that `theme.js` sets on the root element; when the theme is "auto" it re-applies them as the OS scheme changes.

